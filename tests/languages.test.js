import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LANG_INFO, LANG_CODES, FOCUSES, rankLanguages, speakerScore, speakersLabel } from '../site/js/languages.js';
import { LANGS, PASSAGES } from '../site/js/data.js';
import { PHRASES, PHRASE_BY_ID, textOf, chunksOf } from '../site/js/phrases.js';
import { TL } from '../site/js/tl/index.js';
import { languageOrder } from '../site/js/recommend.js';

test('言語の情報: コードは一意、点数は0〜3、理由がそろう', () => {
  assert.equal(new Set(LANG_CODES).size, LANG_CODES.length);
  assert.ok(LANG_CODES.length >= 11);
  for (const l of LANG_INFO) {
    assert.match(l.code, /^[a-z]{2}$/);
    for (const k of ['ja', 'en']) assert.ok(Number.isInteger(l[k]) && l[k] >= 0 && l[k] <= 3, `${l.code}.${k}`);
    assert.ok(l.speakers > 0 && l.jaWhy && l.enWhy && l.label && l.speech, l.code);
  }
  assert.deepEqual(Object.keys(LANGS), LANG_CODES);
});

test('すべての言語で99フレーズの訳と多読素材がそろう（余分なキーもない）', () => {
  const ids = PHRASES.map((p) => p.id).sort();
  for (const [code, m] of Object.entries(TL)) {
    assert.ok(LANG_CODES.includes(code), code);
    assert.deepEqual(Object.keys(m.TEXT).sort(), ids, `${code} のキー`);
    for (const [id, t] of Object.entries(m.TEXT)) assert.ok(t.trim() && t !== PHRASE_BY_ID[id].en, `${code}.${id}`);
  }
  for (const code of LANG_CODES) {
    assert.equal(PASSAGES[code].length, PASSAGES.ja.length, code);
    for (const p of PHRASES) assert.ok(textOf(p, code).trim(), `${code}.${p.id}`);
  }
});

test('かたまり: スペースのない言語は句読点で区切り、記号だけのかたまりを作らない', () => {
  assert.deepEqual(chunksOf(PHRASE_BY_ID.hello, 'zh'), ['嗨！', '你好吗？']);
  for (const code of LANG_CODES) {
    for (const p of PHRASES) {
      const chunks = chunksOf(p, code);
      assert.equal(chunks.join(code === 'zh' ? '' : ' '), textOf(p, code), `${code}.${p.id}`);
      for (const c of chunks) assert.ok(!/^[\s?!.,。？！]*$/.test(c), `${code}.${p.id}: 「${c}」`);
    }
  }
});

test('話者数の点数は対数で0〜3、表示は億/万人', () => {
  assert.equal(speakerScore(1500), 3);
  assert.equal(speakerScore(10), 0);
  assert.ok(speakerScore(600) > speakerScore(100));
  assert.equal(speakersLabel(1180), '約11.8億人');
  assert.equal(speakersLabel(82), '約8200万人');
});

test('順番のおすすめ: 英語は常に先頭、観点で1位が変わる', () => {
  for (const f of Object.keys(FOCUSES)) {
    const order = languageOrder(f);
    assert.equal(order[0], 'en');
    assert.equal(new Set(order).size, LANG_CODES.length);
  }
  assert.equal(rankLanguages('speakers')[0].code, 'zh', '話者が多い → 中国語');
  assert.equal(rankLanguages('japanese')[0].code, 'ko', '日本語に近い → 韓国語');
  assert.ok(['de', 'fr'].includes(rankLanguages('english')[0].code), '英語にプラス → ドイツ語かフランス語');
  assert.equal(rankLanguages('unknown')[0].code, rankLanguages('balance')[0].code, '不明な観点はバランス');
});
