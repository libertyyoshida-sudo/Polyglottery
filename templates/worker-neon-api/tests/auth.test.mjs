import test from 'node:test';
import assert from 'node:assert/strict';
import { authConfig, readSession, createResolver } from '../src/auth.mjs';
import { AUTH_URL, TOKEN, okVerifier, req } from './helpers.mjs';

test('authConfig derives issuer, audience, JWKS and proxy prefix from AUTH_URL', () => {
  const c = authConfig({ AUTH_URL });
  assert.equal(c.issuer, 'https://ep-test.neonauth.ap-southeast-1.aws.neon.tech');
  assert.equal(c.audience, c.issuer);
  assert.equal(c.jwksUrl, AUTH_URL + '/.well-known/jwks.json');
  assert.equal(c.prefix, '/neondb/auth/');
  assert.deepEqual(c.algorithms, ['EdDSA']);
});

test('authConfig refuses non-Neon, non-https or odd algorithms', () => {
  assert.equal(authConfig({ AUTH_URL: 'http://ep.neon.tech/neondb/auth' }), null);
  assert.equal(authConfig({ AUTH_URL: 'https://evil.example.com/neondb/auth' }), null);
  assert.equal(authConfig({ AUTH_URL, AUTH_ALGORITHMS: 'none' }), null);
  assert.equal(authConfig({}), null);
});

const bearer = (t) => req('/v1/me', { headers: { Authorization: 'Bearer ' + t } });

test('readSession needs a verified email and a non-banned account', async () => {
  assert.deepEqual(await readSession(bearer(TOKEN), okVerifier), { subject: 'sub-1', email: 'a@example.com', name: 'Aki' });
  assert.equal(await readSession(req('/v1/me'), okVerifier), null);
  assert.equal(await readSession(bearer('not-a-jwt'), okVerifier), null);
  assert.equal(await readSession(bearer(TOKEN), async () => ({ sub: 's', emailVerified: false })), null);
  assert.equal(await readSession(bearer(TOKEN), async () => ({ sub: 's', emailVerified: true, banned: true })), null);
  assert.equal(await readSession(bearer('x.y.z'), okVerifier), null, 'verifier errors mean signed out');
});

test('createResolver ignores roles in the token and provisions by subject', async () => {
  const calls = [];
  const query = async (sql, p) => { calls.push(p); return [{ id: 'u-1' }]; };
  const verify = async () => ({ sub: 'sub-9', emailVerified: true, role: 'admin' });
  assert.deepEqual(await createResolver({ verify, query })(bearer(TOKEN)), { id: 'u-1' });
  assert.deepEqual(calls[0], ['neon-auth', 'sub-9', '', '']);
});
