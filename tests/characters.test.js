import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { CHARACTERS, CHARACTER_BY_ID, STARTER_IDS, DEFAULT_PARTNER, pickVoice } from '../site/js/characters.js';
import { itemsFor, PASSAGES } from '../site/js/data.js';

test('キャラIDは一意で、必須項目がそろう', () => {
  assert.equal(new Set(CHARACTERS.map((c) => c.id)).size, CHARACTERS.length);
  for (const c of CHARACTERS) {
    assert.match(c.id, /^[a-z]+$/);
    for (const k of ['name', 'city', 'accent', 'intro', 'hello', 'color', 'skin', 'hair', 'outfit', 'eyes']) assert.ok(c[k], `${c.id}.${k}`);
    assert.equal(c.catchphrase.length, 2, `${c.id} の決めぜりふは [英語, 日本語]`);
    assert.ok(existsSync(new URL(`../site/img/chars/${c.id}.svg`, import.meta.url)), `${c.id} の顔イラストがある`);
    assert.ok(['en', 'es', 'id'].includes(c.lang));
    assert.ok(c.voices.length > 0);
  }
});

test('英語は指定のアクセントをすべて含む', () => {
  const accents = CHARACTERS.filter((c) => c.lang === 'en').map((c) => c.accent);
  for (const a of ['カタカナ英語', '日本語訛りの英語', '中国語訛りの英語', 'インド英語', 'アメリカ英語', 'イギリス英語', 'シンガポール英語']) {
    assert.ok(accents.includes(a), a);
  }
  assert.ok(CHARACTERS.filter((c) => c.kind === 'second').length >= 8, '英語が母語ではない話し手が十分いる');
});

test('最初のパートナーは最初から出会っているキャラで、言語が一致', () => {
  for (const [lang, id] of Object.entries(DEFAULT_PARTNER)) {
    assert.ok(STARTER_IDS.includes(id));
    assert.equal(CHARACTER_BY_ID[id].lang, lang);
  }
});

test('英語の全項目と多読素材にカタカナ読みがある', () => {
  for (const i of itemsFor('en')) assert.ok(i.kana && /[ァ-ヶー]/.test(i.kana), i.id);
  assert.equal(PASSAGES.enKana.length, PASSAGES.en.length);
  assert.equal(itemsFor('es')[0].kana, undefined);
});

test('pickVoice: 完全一致 → 端末内の声を優先 → 同じ言語の別地域 → null', () => {
  const voices = [
    { name: 'net', lang: 'en-IN', localService: false },
    { name: 'local', lang: 'en_IN', localService: true },
    { name: 'gb', lang: 'en-GB', localService: true },
    { name: 'ja', lang: 'ja-JP', localService: true },
  ];
  assert.equal(pickVoice(voices, ['en-IN']).voice.name, 'local');
  assert.equal(pickVoice(voices, ['en-SG', 'en-GB']).voice.name, 'gb');
  assert.equal(pickVoice(voices, ['en-SG', 'en-GB']).exact, false);
  assert.equal(pickVoice(voices, ['en-AU']).voice.lang.startsWith('en'), true);
  assert.equal(pickVoice(voices, ['ko-KR']), null);
});

test('顔イラストは生成スクリプトの出力と一致する（手で直さず node scripts/gen-portraits.mjs で作る）', async () => {
  const { readFileSync } = await import('node:fs');
  const { portrait, lockedPortrait } = await import('../scripts/gen-portraits.mjs');
  for (const c of CHARACTERS) {
    assert.equal(readFileSync(new URL(`../site/img/chars/${c.id}.svg`, import.meta.url), 'utf8'), portrait(c), c.id);
  }
  assert.equal(readFileSync(new URL('../site/img/chars/locked.svg', import.meta.url), 'utf8'), lockedPortrait());
});
