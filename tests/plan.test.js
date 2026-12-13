import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildMenu, streak, dayKey, estimatedCoverage } from '../site/js/plan.js';

test('メニューは指定分数ちょうどで、必ずSRSから始まる', () => {
  for (const m of [5, 15, 25]) {
    const steps = buildMenu(m);
    assert.equal(steps.reduce((s, x) => s + x.minutes, 0), m);
    assert.equal(steps[0].kind, 'srs');
  }
  assert.deepEqual(buildMenu(25).map((s) => s.kind), ['srs', 'input', 'shadow', 'output']);
  assert.throws(() => buildMenu(10));
});

test('連続日数: 今日未学習でも昨日まで続いていれば維持', () => {
  const today = new Date(2026, 11, 12);
  const d = (n) => dayKey(new Date(2026, 11, 12 - n));
  assert.equal(streak([d(0), d(1), d(2)], today), 3);
  assert.equal(streak([d(1), d(2)], today), 2);
  assert.equal(streak([d(2), d(3)], today), 0);
  assert.equal(streak([], today), 0);
});

test('連続日数: 月をまたいでも数える', () => {
  assert.equal(streak(['2026-11-30', '2026-12-01'], new Date(2026, 11, 1)), 2);
});

test('推定カバー率: Nation (2006) の目安点を通り単調増加', () => {
  assert.equal(estimatedCoverage(0), 0);
  assert.equal(estimatedCoverage(-5), 0);
  assert.equal(estimatedCoverage(NaN), 0);
  assert.ok(Math.abs(estimatedCoverage(1000) - 0.81) < 1e-9);
  assert.ok(Math.abs(estimatedCoverage(2000) - 0.89) < 1e-9);
  assert.equal(estimatedCoverage(100000), 0.98);
  let prev = 0;
  for (let w = 0; w <= 7000; w += 250) {
    const c = estimatedCoverage(w);
    assert.ok(c >= prev);
    prev = c;
  }
});
