import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { CHARACTERS, CHARACTER_BY_ID, STARTER_IDS, DEFAULT_PARTNER, KIND_LABELS, pickVoice, listeningLevel, speechRate, speechPitch } from '../site/js/characters.js';
import { PASSAGES } from '../site/js/data.js';
import { PHRASES } from '../site/js/phrases.js';
import { LANG_CODES } from '../site/js/languages.js';

test('キャラIDは一意で、必須項目がそろう', () => {
  assert.equal(new Set(CHARACTERS.map((c) => c.id)).size, CHARACTERS.length);
  for (const c of CHARACTERS) {
    assert.match(c.id, /^[a-z]+$/);
    for (const k of ['name', 'city', 'accent', 'intro', 'hello', 'color', 'skin', 'hair', 'outfit', 'eyes']) assert.ok(c[k], `${c.id}.${k}`);
    assert.equal(c.catchphrase.length, 2, `${c.id} の決めぜりふは [英語, 日本語]`);
    assert.ok(existsSync(new URL(`../site/img/chars/${c.id}.svg`, import.meta.url)), `${c.id} の顔イラストがある`);
    assert.ok(LANG_CODES.includes(c.lang), `${c.id} の言語`);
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

test('どの言語にも最初から話せるパートナーがいる', () => {
  for (const code of LANG_CODES) assert.ok(DEFAULT_PARTNER[code], code);
});

test('とにかく話して通じる「日本語まじりの英語」のなかまがいる（実在の人物ではないオリジナル）', () => {
  const c = CHARACTERS.find((x) => x.accent === '日本語まじりの英語');
  assert.ok(c && c.kind === 'katakana' && c.starter);
});

test('最初のパートナーは最初から出会っているキャラで、言語が一致', () => {
  for (const [lang, id] of Object.entries(DEFAULT_PARTNER)) {
    assert.ok(STARTER_IDS.includes(id));
    assert.equal(CHARACTER_BY_ID[id].lang, lang);
  }
});

test('カタカナ英語キャラ用に、全フレーズと多読素材にカタカナの音がある', () => {
  for (const p of PHRASES) assert.ok(/[ァ-ヶー]/.test(p.sound), p.id);
  assert.equal(PASSAGES.enKana.length, PASSAGES.en.length);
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

const EN = CHARACTERS.filter((c) => c.lang === 'en');

test('英語のなかまは 年代・訛りの強さ・音のつながり を持つ', () => {
  for (const c of EN) {
    assert.ok(Number.isInteger(c.age) && c.age >= 10 && c.age <= 90 && c.age % 10 === 0, `${c.id}.age`);
    for (const k of ['strength', 'linking']) assert.ok([1, 2, 3].includes(c[k]), `${c.id}.${k}`);
    assert.ok(KIND_LABELS[c.kind], `${c.id}.kind`);
  }
  assert.ok(EN.filter((c) => c.strength === 3).length >= 8, '訛りの強いなかまが十分いる');
});

test('英語が公用語の国の英語が7か国以上ある', () => {
  const accents = EN.filter((c) => c.kind === 'official').map((c) => c.accent);
  for (const a of ['インド英語', 'シンガポール英語', 'ナイジェリア英語', 'ケニア英語', '南アフリカ英語', 'フィリピン英語', 'ジャマイカ英語']) assert.ok(accents.includes(a), a);
});

test('母語の英語は、同じ国の中で地域と年代のちがいがある（米・英・豪）', () => {
  for (const tag of ['en-US', 'en-GB', 'en-AU']) {
    const list = EN.filter((c) => c.kind === 'native' && c.voices[0] === tag);
    assert.ok(new Set(list.map((c) => c.city)).size >= 2, `${tag} の地域`);
    assert.ok(list.some((c) => c.age <= 20) && list.some((c) => c.age >= 60), `${tag} の若者と年配`);
    assert.ok(new Set(list.map((c) => c.strength)).size >= 2, `${tag} の訛りの強さに幅`);
  }
});

test('声の速さはつながりの強さに合わせる（指定があればそれ）、年配は少し低め', () => {
  assert.ok(speechRate({ linking: 3 }) > speechRate({ linking: 2 }));
  assert.ok(speechRate({ linking: 2 }) > speechRate({ linking: 1 }));
  assert.equal(speechRate({ linking: 3, rate: 0.95 }), 0.95);
  assert.equal(speechRate({}), 1);
  assert.ok(speechPitch({ age: 70 }) < speechPitch({ age: 20 }));
  assert.equal(speechPitch({ age: 70, pitch: 1.1 }), 1.1);
  assert.equal(listeningLevel({ strength: 3, linking: 3 }), 6);
});
