import { test } from 'node:test';
import assert from 'node:assert/strict';
import { levelInfo, addXp, todayProgress, weekStrip, drawCharacter, cheer, DAILY_GOAL_XP } from '../site/js/game.js';
import { emptyState } from '../site/js/store.js';

test('レベル: Lv2=50XP, Lv3=150XP、進捗は次レベルまでの割合', () => {
  assert.deepEqual(levelInfo(0), { level: 1, into: 0, need: 50 });
  assert.equal(levelInfo(49).level, 1);
  assert.deepEqual(levelInfo(50), { level: 2, into: 0, need: 100 });
  assert.equal(levelInfo(150).level, 3);
  assert.equal(levelInfo(-10).level, 1);
  assert.equal(levelInfo(NaN).level, 1);
});

test('XP加算は日別にも記録し、60日より古い日は消す', () => {
  const s = emptyState();
  for (let i = 0; i < 70; i++) addXp(s, 1, new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10));
  assert.equal(s.xp, 70);
  assert.equal(Object.keys(s.xpByDay).length, 60);
  assert.equal(addXp(s, -5, '2026-12-12'), 0);
  assert.equal(addXp(s, 10.7, '2026-12-12'), 10);
  assert.equal(s.xpByDay['2026-12-12'], 10);
});

test('今日の目標: 目標XPで達成、割合は1で頭打ち', () => {
  const s = emptyState();
  addXp(s, DAILY_GOAL_XP * 2, '2026-12-12');
  assert.deepEqual(todayProgress(s, '2026-12-12'), { xp: DAILY_GOAL_XP * 2, goal: DAILY_GOAL_XP, ratio: 1, done: true });
  assert.equal(todayProgress(s, '2026-12-13').done, false);
});

test('スタンプ帳: 今日を右端に7日、学習日に印', () => {
  const strip = weekStrip(['2026-12-10', '2026-12-12'], new Date(2026, 11, 12));
  assert.equal(strip.length, 7);
  assert.equal(strip[6].key, '2026-12-12');
  assert.equal(strip[6].today, true);
  assert.equal(strip[6].label, '土');
  assert.deepEqual(strip.filter((d) => d.done).map((d) => d.key), ['2026-12-10', '2026-12-12']);
});

test('くじ: 未所持から選び、全員そろったら null', () => {
  assert.equal(drawCharacter(['a', 'b', 'c'], ['a'], () => 0), 'b');
  assert.equal(drawCharacter(['a', 'b', 'c'], ['a'], () => 0.9999), 'c');
  assert.equal(drawCharacter(['a', 'b'], ['a', 'b'], () => 0.5), null);
});

test('励ましは易しい英語と日本語訳の組で、うまくいったときだけ決めぜりふが出る', () => {
  const ch = { catchphrase: ['Brilliant!', '素晴らしい！'] };
  for (const r of ['again', 'hard', 'good', 'easy', 'done', 'unknown']) {
    const [en, ja] = cheer(ch, r, () => 0.5);
    assert.match(en, /^[\x20-\x7E¡¿áéíóúñ’]+$/, `英語のみ: ${en}`);
    assert.ok(ja.length > 0);
  }
  assert.deepEqual(cheer(ch, 'good', () => 0.1), ch.catchphrase);
  assert.notDeepEqual(cheer(ch, 'again', () => 0.1), ch.catchphrase, '間違えたときは決めぜりふで流さない');
  assert.ok(cheer(null, 'good', () => 0.1)[0].length > 0);
});
