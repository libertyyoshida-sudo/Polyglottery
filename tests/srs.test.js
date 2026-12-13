import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newCard, review, pickDue, isMastered, DAY_MS, MASTERED_INTERVAL_DAYS } from '../site/js/srs.js';

const T0 = Date.UTC(2026, 0, 1);

test('新規カードは即時に期限', () => {
  assert.equal(newCard(T0).due, T0);
});

test('good を重ねると間隔が 1 → 3 → 伸びる', () => {
  let c = review(newCard(T0), 'good', T0);
  assert.equal(c.interval, 1);
  c = review(c, 'good', c.due);
  assert.equal(c.interval, 3);
  c = review(c, 'good', c.due);
  assert.ok(c.interval > 3);
});

test('again は10分後に戻し、ease は下限1.3を割らない', () => {
  let c = newCard(T0);
  for (let i = 0; i < 20; i++) c = review(c, 'again', T0);
  assert.equal(c.ease, 1.3);
  assert.equal(c.interval, 0);
  assert.equal(c.due, T0 + 10 * 60 * 1000);
  assert.equal(c.lapses, 20);
});

test('easy は good より長い間隔', () => {
  const g = review(newCard(T0), 'good', T0);
  const e = review(newCard(T0), 'easy', T0);
  assert.ok(e.interval > g.interval);
});

test('review は入力を変更しない', () => {
  const c = Object.freeze(newCard(T0));
  assert.doesNotThrow(() => review(c, 'hard', T0));
});

test('未知の評価はエラー', () => {
  assert.throws(() => review(newCard(T0), 'perfect', T0));
});

test('pickDue: 期限切れを古い順、続いて新規を上限つきで', () => {
  const states = {
    a: { ...newCard(T0), due: T0 - 2 * DAY_MS },
    b: { ...newCard(T0), due: T0 - DAY_MS },
    c: { ...newCard(T0), due: T0 + DAY_MS },
  };
  const ids = ['c', 'b', 'a', 'n1', 'n2', 'n3'];
  assert.deepEqual(pickDue(ids, states, T0, { newLimit: 2 }), ['a', 'b', 'n1', 'n2']);
  assert.deepEqual(pickDue(ids, states, T0, { newLimit: 2, max: 3 }), ['a', 'b', 'n1']);
});

test('isMastered は間隔21日以上', () => {
  assert.equal(isMastered({ ...newCard(T0), interval: MASTERED_INTERVAL_DAYS }), true);
  assert.equal(isMastered({ ...newCard(T0), interval: MASTERED_INTERVAL_DAYS - 1 }), false);
  assert.equal(isMastered(undefined), false);
});
