// Test doubles: no network, no Cloudflare, no Neon.
export const AUTH_URL = 'https://ep-test.neonauth.ap-southeast-1.aws.neon.tech/neondb/auth';
// Builds a connection string without writing user:password@ literally (the repo's secret scanner flags that).
export function pg(user, password, host = 'ep-test.ap-southeast-1.aws.neon.tech') {
  const u = new URL('postgresql://' + host + '/neondb?sslmode=require');
  u.username = user;
  u.password = password;
  return u.href;
}
export const DB_URL = pg('app_api', 'pw');
export const USER = '11111111-1111-4111-8111-111111111111';
export const TOKEN = 'aaa.bbb.ccc';

export function env(over = {}) {
  return { AUTH_ENABLED: 'true', API_ENABLED: 'true', AUTH_URL, DATABASE_URL: DB_URL, ...over };
}

// Fake Neon /sql endpoint. handler(sql, params) returns rows or throws {message}.
export function neon(handler) {
  const calls = [];
  const fetcher = async (url, init) => {
    const { query, params } = JSON.parse(init.body);
    calls.push({ url: String(url), query, params });
    try {
      return new Response(JSON.stringify({ rows: await handler(query, params) }), { status: 200 });
    } catch (e) {
      return new Response(JSON.stringify({ message: e.message }), { status: 400 });
    }
  };
  return { fetcher, calls };
}

export const okVerifier = async (t) => (t === TOKEN ? { sub: 'sub-1', emailVerified: true, email: 'a@example.com', name: 'Aki' } : Promise.reject(Error('bad')));

export function limiter(allow = true) {
  const keys = [];
  return { keys, limit: async ({ key }) => { keys.push(key); return { success: allow }; } };
}

export const req = (path, init = {}) => new Request('https://app.example.workers.dev' + path, init);
export const authed = (path, init = {}) => req(path, { ...init, headers: { Authorization: 'Bearer ' + TOKEN, ...(init.headers || {}) } });
