// Entry point. One Worker serves the frontend (./public), the Neon Auth proxy and the API on ONE origin.
//   /<db>/auth/*  -> Neon Auth (Google sign-in etc.), first-party cookies
//   /v1/health    -> setup diagnostics, no sign-in
//   /v1/*         -> API (src/routes.mjs)
//   everything else -> static frontend
// Kill switches: AUTH_ENABLED / API_ENABLED = "false" in wrangler.toml, then deploy.
import { json, withPageHeaders } from './http.mjs';
import { authConfig, remoteVerifier, createResolver } from './auth.mjs';
import { authProxy, stripSameOrigin } from './auth-proxy.mjs';
import { createQuery, dbHealth } from './db.mjs';
import { compile, handleApi } from './api.mjs';
import { ROUTES } from './routes.mjs';

const routes = compile(ROUTES);
let verifierCache = null; // reuse the JWKS cache across requests in the same isolate

export function createWorker({ routes: rs = routes, verifier = null, fetcher = globalThis.fetch } = {}) {
  return {
    async fetch(request, env) {
      const url = new URL(request.url);
      const path = url.pathname;
      const cfg = authConfig(env);

      if (path === '/v1/health' && request.method === 'GET') {
        return json(200, {
          auth: env.AUTH_ENABLED === 'true' && !!cfg, api: env.API_ENABLED === 'true', ai: env.AI_ENABLED === 'true' && !!env.AI,
          rateLimit: !!env.API_LIMIT && !!env.AUTH_LIMIT, ...(await dbHealth(env.DATABASE_URL, fetcher)),
        });
      }

      if (cfg && path.startsWith(cfg.prefix)) {
        if (env.AUTH_ENABLED !== 'true') return json(503, { error: 'auth_not_enabled' });
        if (request.method === 'POST' && env.AUTH_LIMIT) {
          const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
          const { success } = await env.AUTH_LIMIT.limit({ key: 'ip:' + ip });
          if (!success) return json(429, { error: 'rate_limited' }, { 'Retry-After': '60' });
        }
        return authProxy(request, cfg, fetcher);
      }

      if (path.startsWith('/v1/')) {
        if (env.AUTH_ENABLED !== 'true' || env.API_ENABLED !== 'true' || !cfg) return json(503, { error: 'api_not_enabled' });
        let query;
        try { query = createQuery(env.DATABASE_URL, fetcher); } catch { return json(503, { error: 'api_unavailable' }); }
        const verify = verifier ?? (verifierCache ??= remoteVerifier(cfg));
        return handleApi(stripSameOrigin(request), { routes: rs, resolve: createResolver({ verify, query }), query, env });
      }

      if (!env.ASSETS) return json(404, { error: 'not_found' });
      return withPageHeaders(await env.ASSETS.fetch(request), env.PAGE_CSP);
    },
  };
}

export default createWorker();
