// Generic API dispatcher. Each app only edits src/routes.mjs.
// Order: same-origin only -> route -> sign-in -> per-user rate limit -> shape check -> DB function or handler.
import { json, readJson } from './http.mjs';
import { valid, T } from './validate.mjs';
import { errorStatus } from './db.mjs';

export function compile(routes) {
  return routes.map((r) => ({
    ...r,
    re: new RegExp('^' + r.path.replace(/:[a-z]+/gi, '([0-9a-f-]{36}|[a-z0-9_-]{1,64})') + '$', 'i'),
  }));
}

export async function handleApi(request, { routes, resolve, query, env = {} }) {
  // Cross-origin callers are refused outright (stripSameOrigin already removed our own Origin).
  if (request.headers.get('Origin') !== null) return json(403, { error: 'origin_not_allowed' });
  const url = new URL(request.url);
  const matches = routes.filter((r) => r.re.test(url.pathname));
  if (!matches.length) return json(404, { error: 'not_found' });
  const route = matches.find((r) => r.method === request.method);
  if (!route) return json(405, { error: 'method_not_allowed' });

  let user;
  try { user = await resolve(request); } catch { return json(503, { error: 'api_unavailable' }); }
  if (!user || !T.uuid(user.id)) return json(401, { error: 'authentication_required' });

  if (env.API_LIMIT) {
    const { success } = await env.API_LIMIT.limit({ key: 'u:' + user.id });
    if (!success) return json(429, { error: 'rate_limited' }, { 'Retry-After': '60' });
  }

  const q = Object.fromEntries(url.searchParams);
  if (!valid(route.query || {}, q)) return json(400, { error: 'invalid_query' });
  let body = {};
  if (route.body) {
    const r = await readJson(request, route.maxBody);
    if (r.error) return json(r.status, { error: r.error });
    if (!valid(route.body, r.data)) return json(400, { error: 'invalid_body' });
    body = r.data;
  }
  const params = route.re.exec(url.pathname).slice(1);

  try {
    if (route.handler) {
      const out = await route.handler({ user, body, query: q, params, env, db: query });
      return out instanceof Response ? out : json(route.status || 200, out);
    }
    const rows = await query('SELECT ' + route.sql + ' AS r', [user.id, ...params, ...(route.args ? route.args(body, q) : [])]);
    let out = rows?.[0]?.r;
    if (typeof out === 'string') out = JSON.parse(out);
    if (out === undefined || out === null) throw Error('invalid result');
    return json(route.status || 200, out);
  } catch (e) {
    const status = errorStatus(e?.code);
    return status ? json(status, { error: e.code }) : json(503, { error: 'api_unavailable' });
  }
}
