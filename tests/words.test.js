import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORDS, SIGNS, SIGN_KINDS, buildSteps } from '../site/js/words.js';
import { SCRIPTS } from '../site/js/scripts.js';
import { readingOf } from '../site/js/reading.js';

test('どの文字の種類にも、組み立てる単語と看板の表示がある（読み方・意味つき）', () => {
  for (const s of SCRIPTS) {
    const words = WORDS[s.id], signs = SIGNS[s.id];
    assert.ok(words.length >= 3, `${s.id} 単語`);
    assert.ok(signs.length >= 4, `${s.id} 看板`);
    for (const x of [...words, ...signs]) {
      assert.ok(x.text && x.meaning, `${s.id} ${x.text}`);
      assert.ok(x.kana || readingOf(x.text, s.lang), `${s.id} ${x.text}: 読み方がない`);
    }
    for (const w of words) assert.ok(w.note, `${s.id} ${w.text}: ひとことがない`);
    for (const g of signs) assert.ok(SIGN_KINDS.includes(g.kind), `${s.id} ${g.text}: 種類 ${g.kind}`);
    assert.ok(signs.some((g) => g.kind === 'exit' || g.kind === 'closed'), `${s.id}: 出口か閉店の表示`);
    assert.ok(signs.some((g) => g.kind === 'menu'), `${s.id}: メニュー`);
  }
  assert.equal(Object.keys(WORDS).length, SCRIPTS.length);
  assert.equal(Object.keys(SIGNS).length, SCRIPTS.length);
});

test('ハングルは 子音 → 母音 → パッチム の順に組み立てる', () => {
  assert.deepEqual(buildSteps('한국', 'hangul'), ['ㅎ', '하', '한', '한ㄱ', '한구', '한국']);
  assert.deepEqual(buildSteps('서울', 'hangul'), ['ㅅ', '서', '서ㅇ', '서우', '서울']);
});

test('ほかの文字は1文字ずつ足していき、最後は完成形', () => {
  assert.deepEqual(buildSteps('سلام', 'arabic'), ['س', 'سل', 'سلا', 'سلام']);
  assert.deepEqual(buildSteps('ab c', 'cyrillic'), ['a', 'ab', 'ab c']);
  for (const s of SCRIPTS) for (const w of WORDS[s.id]) {
    const st = buildSteps(w.text, s.id);
    assert.equal(st[st.length - 1], w.text);
    assert.ok(st.length <= 14, `${w.text} は長すぎる`);
  }
});
