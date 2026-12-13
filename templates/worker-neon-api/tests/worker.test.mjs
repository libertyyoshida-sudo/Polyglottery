import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorker } from '../src/worker.mjs';
import { env, neon, okVerifier, limiter, req, authed, USER } from './helpers.mjs';

function setup(handler = (sql) => (sql.includes('provision') ? [{ id: USER }] : [{ r: { ok: true, sql } }])) {
  const db = neon(handler);
  return { db, worker: createWorker({ verifier: okVerifier, fetcher: db.fetcher }) };
}

test('health reports flags and DB state without signing in', async () => {
  const { worker } = setup(() => [{ ok: 1 }]);
  const body = await (await worker.fetch(req('/v1/health'), env())).json();
  assert.equal(body.db, 'ok');
  assert.equal(body.auth, true);
  assert.equal(body.rateLimit, false);
});

test('kill switch: API_ENABLED=false answers 503 before touching the DB', async () => {
  const { worker, db } = setup();
  const r = await worker.fetch(authed('/v1/me'), env({ API_ENABLED: 'false' }));
  assert.equal(r.status, 503);
  assert.equal(db.calls.length, 0);
});

test('signed-out callers get 401, cross-origin callers 403', async () => {
  const { worker } = setup();
  assert.equal((await worker.fetch(req('/v1/me'), env())).status, 401);
  assert.equal((await worker.fetch(authed('/v1/me', { headers: { Origin: 'https://evil.example' } }), env())).status, 403);
});

test('GET /v1/me calls api.me with the id from the token, never from the request', async () => {
  const { worker, db } = setup();
  const r = await worker.fetch(authed('/v1/me?id=someone-else'), env());
  assert.equal(r.status, 400, 'unknown query keys are refused');
  const ok = await worker.fetch(authed('/v1/me', { headers: { Origin: 'https://app.example.workers.dev' } }), env());
  assert.equal(ok.status, 200);
  const call = db.calls.at(-1);
  assert.match(call.query, /api\.me\(\$1::uuid\)/);
  assert.deepEqual(call.params, [USER]);
});

test('body validation and size limits', async () => {
  const { worker } = setup();
  const post = (body, type = 'application/json') => authed('/v1/me/delete', { method: 'POST', headers: { 'Content-Type': type }, body });
  assert.equal((await worker.fetch(post('{"confirm":false}'), env())).status, 400);
  assert.equal((await worker.fetch(post('{"confirm":true}', 'text/plain'), env())).status, 415);
  assert.equal((await worker.fetch(post('{"confirm":true,"pad":"' + 'x'.repeat(20000) + '"}'), env())).status, 413);
  assert.equal((await worker.fetch(post('{"confirm":true}'), env())).status, 200);
});

test('DB error codes map to HTTP statuses, others to 503', async () => {
  const { worker } = setup((sql) => { if (sql.includes('provision')) return [{ id: USER }]; throw Error(sql.includes('api.me') ? 'forbidden' : 'boom'); });
  assert.equal((await worker.fetch(authed('/v1/me'), env())).status, 403);
  assert.equal((await worker.fetch(authed('/v1/me/export'), env())).status, 503);
});

test('rate limits: per user on the API, per IP on auth POSTs', async () => {
  const { worker } = setup();
  const api = limiter(false);
  assert.equal((await worker.fetch(authed('/v1/me'), env({ API_LIMIT: api }))).status, 429);
  assert.deepEqual(api.keys, ['u:' + USER]);
  const auth = limiter(false);
  const r = await worker.fetch(req('/neondb/auth/sign-in/social', { method: 'POST', headers: { 'CF-Connecting-IP': '203.0.113.5' } }), env({ AUTH_LIMIT: auth }));
  assert.equal(r.status, 429);
  assert.deepEqual(auth.keys, ['ip:203.0.113.5']);
});

test('auth proxy is closed while AUTH_ENABLED is not "true"', async () => {
  const { worker } = setup();
  assert.equal((await worker.fetch(req('/neondb/auth/get-session'), env({ AUTH_ENABLED: 'false' }))).status, 503);
});

test('everything else is the static frontend with security headers', async () => {
  const { worker } = setup();
  const ASSETS = { fetch: async () => new Response('<!doctype html>', { headers: { 'Content-Type': 'text/html' } }) };
  const r = await worker.fetch(req('/'), env({ ASSETS, PAGE_CSP: "default-src 'self'" }));
  assert.equal(r.headers.get('X-Frame-Options'), 'DENY');
  assert.equal(r.headers.get('Content-Security-Policy'), "default-src 'self'");
});
