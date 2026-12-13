import test from 'node:test';
import assert from 'node:assert/strict';
import { createQuery, dbHealth } from '../src/db.mjs';
import { DB_URL, neon, pg } from './helpers.mjs';

test('createQuery accepts only the app_api role on a neon.tech host', () => {
  assert.throws(() => createQuery(pg('neondb_owner', 'pw')));
  assert.throws(() => createQuery(pg('app_api', 'pw', 'evil.example.com')));
  assert.throws(() => createQuery(pg('app_api', '')), 'password required');
  assert.doesNotThrow(() => createQuery(DB_URL));
});

test('createQuery keeps api.fail codes and hides others', async () => {
  const { fetcher } = neon((sql) => { throw Error(sql.includes('x') ? 'forbidden' : 'syntax error at or near'); });
  const q = createQuery(DB_URL, fetcher);
  await assert.rejects(q('x'), (e) => e.code === 'forbidden');
  await assert.rejects(q('y'), (e) => e.code === undefined);
});

test('dbHealth never echoes the password', async () => {
  assert.equal((await dbHealth('')).db, 'not_configured');
  const bad = await dbHealth(pg('neondb_owner', 'secret'));
  assert.equal(bad.db, 'config_invalid');
  assert.ok(!JSON.stringify(bad).includes('secret'));
  const { fetcher } = neon(() => [{ ok: 1 }]);
  assert.deepEqual(await dbHealth(DB_URL, fetcher), { db: 'ok' });
  const { fetcher: f2 } = neon(() => { throw Error('password authentication failed ' + pg('app_api', 'pw')); });
  const r = await dbHealth(DB_URL, f2);
  assert.equal(r.db, 'error');
  assert.ok(!r.message.includes('pw@'));
});
