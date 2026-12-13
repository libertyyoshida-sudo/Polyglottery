import test from 'node:test';
import assert from 'node:assert/strict';
import { authProxy, stripSameOrigin } from '../src/auth-proxy.mjs';
import { authConfig } from '../src/auth.mjs';
import { AUTH_URL, req } from './helpers.mjs';

const cfg = authConfig({ AUTH_URL });

test('proxy forwards only allowed headers and strips cookie Domain', async () => {
  let seen;
  const fetcher = async (url, init) => {
    seen = { url: String(url), headers: init.headers };
    const h = new Headers({ 'content-type': 'application/json', 'x-internal': '1' });
    h.append('Set-Cookie', '__Secure-session=abc; Domain=neon.tech; Path=/; HttpOnly; Secure; SameSite=Lax');
    return new Response('{}', { status: 200, headers: h });
  };
  const r = await authProxy(req('/neondb/auth/get-session?x=1', { headers: { Cookie: 'a=b', Authorization: 'Bearer leak', Origin: 'https://app.example.workers.dev' } }), cfg, fetcher);
  assert.equal(seen.url, 'https://ep-test.neonauth.ap-southeast-1.aws.neon.tech/neondb/auth/get-session?x=1');
  assert.equal(seen.headers.get('cookie'), 'a=b');
  assert.equal(seen.headers.get('authorization'), null);
  assert.equal(r.headers.get('x-internal'), null);
  assert.ok(!/domain=/i.test(r.headers.get('set-cookie')));
});

test('proxy refuses other origins and methods', async () => {
  const f = async () => assert.fail('must not call upstream');
  assert.equal((await authProxy(req('/neondb/auth/sign-in/social', { method: 'POST', headers: { Origin: 'https://evil.example' } }), cfg, f)).status, 403);
  assert.equal((await authProxy(req('/neondb/auth/x', { method: 'DELETE' }), cfg, f)).status, 405);
});

test('stripSameOrigin removes only our own Origin', () => {
  assert.equal(stripSameOrigin(req('/v1/me', { headers: { Origin: 'https://app.example.workers.dev' } })).headers.get('Origin'), null);
  assert.equal(stripSameOrigin(req('/v1/me', { headers: { Origin: 'https://evil.example' } })).headers.get('Origin'), 'https://evil.example');
});
