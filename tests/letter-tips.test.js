import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIPS, BUILD, CHO, JUNG, JONG, composeHangul, decomposeHangul, hangulLayout } from '../site/js/letter-tips.js';
import { SCRIPTS } from '../site/js/scripts.js';
import { readingOf } from '../site/js/reading.js';

test('どの文字の種類にもコツがあり、ハングルは字の成り立ち・パッチム・音の変化まで', () => {
  for (const s of SCRIPTS) {
    const tips = TIPS[s.id];
    assert.ok(Array.isArray(tips) && tips.length >= 3, s.id);
    for (const t of tips) {
      assert.ok(t.title && t.text && t.ex.length >= 1, `${s.id} ${t.title}`);
      for (const [text, kana] of t.ex) {
        assert.ok(text, `${s.id} ${t.title}`);
        assert.ok(kana || readingOf(text, s.lang), `${s.id} ${text}: 読み方がない`);
      }
    }
  }
  assert.equal(Object.keys(TIPS).length, SCRIPTS.length, 'ない文字の種類のコツがない');
  const titles = TIPS.hangul.map((t) => t.title).join(' ');
  for (const w of ['組み立て', '口の形', 'パッチム', '音の変化①', '音の変化②', '音の変化③']) assert.ok(titles.includes(w), w);
});

test('音の変化の例は、読み方の自動変換でも規則どおりに読める', () => {
  assert.equal(readingOf('한국어', 'ko'), 'ハングゴ'); // 連音化
  assert.equal(readingOf('국물', 'ko'), 'クンムル'); // 鼻音化
  assert.equal(readingOf('좋다', 'ko'), 'チョタ'); // 激音化
});

test('ハングルの組み立てと分解（Unicode の規則）', () => {
  assert.equal(CHO.length, 19); assert.equal(JUNG.length, 21); assert.equal(JONG.length, 28);
  assert.equal(composeHangul('ㄱ', 'ㅏ'), '가');
  assert.equal(composeHangul('ㅎ', 'ㅏ', 'ㄴ'), '한');
  assert.equal(composeHangul('ㄱ', 'ㅜ', 'ㄱ'), '국');
  assert.equal(composeHangul('ㅎ', 'ㅣ', 'ㅎ'), '힣');
  assert.equal(composeHangul('ㅏ', 'ㄱ'), '', '順番がちがう部品は作らない');
  assert.equal(composeHangul('x', 'ㅏ'), '');
  assert.deepEqual(decomposeHangul('한'), { cho: 'ㅎ', jung: 'ㅏ', jong: 'ㄴ' });
  assert.deepEqual(decomposeHangul('가'), { cho: 'ㄱ', jung: 'ㅏ', jong: '' });
  assert.equal(decomposeHangul('A'), null);
  assert.equal(decomposeHangul('한국'), null);
  for (const c of BUILD.cho) for (const v of BUILD.jung) for (const t of BUILD.jong) {
    const ch = composeHangul(c, v, t);
    assert.deepEqual(decomposeHangul(ch), { cho: c, jung: v, jong: t });
  }
});

test('母音の形で置き場所が決まる', () => {
  assert.match(hangulLayout('ㅏ'), /左右型/);
  assert.match(hangulLayout('ㅗ'), /上下型/);
  assert.match(hangulLayout('ㅘ'), /組み合わせ型/);
  assert.match(hangulLayout('ㅏ', 'ㄴ'), /パッチム/);
});
