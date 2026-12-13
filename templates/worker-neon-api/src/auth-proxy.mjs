// Same-origin reverse proxy for Neon Auth: the browser talks to <your origin>/<db>/auth/*,
// so session cookies are first-party (no custom domain needed, works with Safari ITP).
// Origin is forwarded unchanged so Neon Auth's trusted-domain check (CSRF) stays in force.
import { json } from './http.mjs';

const FORWARD = ['content-type', 'cookie', 'origin', 'accept', 'accept-language', 'user-agent', 'referer'];
const RETURN = ['content-type', 'set-auth-jwt', 'set-auth-token', 'location'];

export async function authProxy(request, config, fetcher = fetch) {
  const url = new URL(request.url);
  if (!url.pathname.startsWith(config.prefix)) return json(404, { error: 'not_found' });
  const origin = request.headers.get('Origin');
  if (origin !== null && origin !== url.origin) return json(403, { error: 'origin_not_allowed' });
  if (request.method !== 'GET' && request.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  const headers = new Headers();
  for (const k of FORWARD) { const v = request.headers.get(k); if (v !== null) headers.set(k, v); }
  const ip = request.headers.get('CF-Connecting-IP');
  if (ip) headers.set('X-Forwarded-For', ip);
  let upstream;
  try {
    upstream = await fetcher(new URL(url.pathname + url.search, config.issuer), {
      method: request.method, headers, redirect: 'manual',
      body: request.method === 'POST' ? await request.arrayBuffer() : undefined,
    });
  } catch { return json(502, { error: 'auth_unavailable' }); }
  const out = new Headers({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  for (const k of RETURN) { const v = upstream.headers.get(k); if (v !== null) out.set(k, v); }
  // Drop Domain= so cookies bind to this origin only.
  for (const c of upstream.headers.getSetCookie?.() ?? []) out.append('Set-Cookie', c.replace(/;\s*domain=[^;]*/gi, ''));
  return new Response(upstream.body, { status: upstream.status, headers: out });
}

// A same-origin fetch from our own page carries Origin; remove it so the API's
// "no cross-origin callers" rule can be a simple "Origin must be absent".
export function stripSameOrigin(request) {
  if (request.headers.get('Origin') !== new URL(request.url).origin) return request;
  const headers = new Headers(request.headers);
  headers.delete('Origin');
  return new Request(request, { headers });
}
