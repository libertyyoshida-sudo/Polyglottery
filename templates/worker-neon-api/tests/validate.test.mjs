import test from 'node:test';
import assert from 'node:assert/strict';
import { T, valid, req, opt } from '../src/validate.mjs';

test('valid: required, optional and unknown keys', () => {
  const shape = { a: req(T.int(0, 5)), b: opt(T.text(3)) };
  assert.equal(valid(shape, { a: 1 }), true);
  assert.equal(valid(shape, { a: 1, b: 'abc' }), true);
  assert.equal(valid(shape, {}), false);
  assert.equal(valid(shape, { a: 1, c: 1 }), false, 'unknown keys are rejected');
  assert.equal(valid(shape, { a: 9 }), false);
  assert.equal(valid(shape, []), false);
  assert.equal(valid(shape, JSON.parse('{"a":1,"__proto__":{"x":1}}')), false);
});

test('T: text refuses control characters, day/time parse', () => {
  assert.equal(T.text(10)('ok'), true);
  assert.equal(T.text(10)('a\u0000b'), false);
  assert.equal(T.nonEmpty(5)('  '), false);
  assert.equal(T.day('2026-12-13'), true);
  assert.equal(T.day('2026-13-40'), false);
  assert.equal(T.time('2026-12-13T02:00:00Z'), true);
  assert.equal(T.lang('en'), true);
  assert.equal(T.lang('EN'), false);
  assert.equal(T.array(2, T.int(0, 1))([0, 1, 1]), false);
});
