import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PHRASES, PHRASE_BY_ID, STAGES, buildUp, linked, textOf, chunksOf } from '../site/js/phrases.js';
import { diagnose, nextPhrases, stageProgress, recommendLanguages, PROFILES } from '../site/js/recommend.js';
import { newCard, review, DAY_MS } from '../site/js/srs.js';

test('ちょうど99フレーズ、IDは一意、全ステージにある', () => {
  assert.equal(PHRASES.length, 99);
  assert.equal(new Set(PHRASES.map((p) => p.id)).size, 99);
  for (const s of STAGES) assert.ok(PHRASES.some((p) => p.stage === s.n), `stage ${s.n}`);
});

test('各フレーズに 日本語・英語・音・学校文法・スペイン語・インドネシア語 がそろう', () => {
  for (const p of PHRASES) {
    for (const k of ['ja', 'en', 'sound', 'grammar', 'es', 'id_']) assert.ok(p[k] && p[k].trim(), `${p.id}.${k}`);
    assert.match(p.id, /^[a-z0-9-]{1,40}$/);
    assert.match(p.sound, /[ァ-ヶー]/, `${p.id} の音はカタカナ目安`);
  }
});

test('チャンクをつなぐと英文に戻る（音のかたまりで区切っているだけ）', () => {
  for (const p of PHRASES) assert.equal(p.chunks.join(' '), p.en, p.id);
});

test('答えの組は存在するフレーズを指す', () => {
  for (const p of PHRASES) for (const r of p.replies) assert.ok(PHRASE_BY_ID[r], `${p.id} → ${r}`);
  assert.ok(PHRASES.filter((p) => p.replies.length).length >= 25, 'キャッチボールの組が十分ある');
});

test('うしろから積み上げ', () => {
  assert.deepEqual(buildUp(['Can I', 'have this one?']), ['have this one?', 'Can I have this one?']);
  assert.deepEqual(buildUp(['Really?']), ['Really?']);
  assert.equal(linked('I have a'), 'I‿have‿a');
  assert.equal(textOf(PHRASE_BY_ID.thanks, 'es'), 'Gracias.');
  assert.equal(textOf(PHRASE_BY_ID.thanks, 'id'), 'Terima kasih.');
});

test('診断: 学校英語タイプ・ゼロから・少し話せる', () => {
  assert.equal(diagnose({ years: 'school', read: true, speak: false }), 'school');
  assert.equal(diagnose({ years: 'none', read: false, speak: false }), 'fresh');
  assert.equal(diagnose({ years: 'school', read: false, speak: false }), 'fresh');
  assert.equal(diagnose({ years: 'long', read: true, speak: true }), 'talker');
});

const T0 = Date.UTC(2026, 0, 1);

test('おすすめ: 最初はステージ1から、質問と答えを組で入れる', () => {
  const ids = nextPhrases({}, 'school', T0);
  assert.equal(ids[0], 'hello');
  assert.equal(ids[1], 'fine', '質問の直後に答え');
  assert.ok(ids.length <= PROFILES.school.newPerDay + 1);
  assert.ok(ids.every((id) => PHRASE_BY_ID[id].stage === 1));
});

test('おすすめ: 少し話せる人はステージ3の質問から', () => {
  const ids = nextPhrases({}, 'talker', T0);
  assert.equal(PHRASE_BY_ID[ids[0]].stage, 3);
  assert.ok(ids.includes('whats-name') && ids.includes('my-name'), '答え（ステージ2）も一緒に');
});

test('おすすめ: 期限の来た復習が先、ゼロからの人は新しいのを少なめに', () => {
  const states = { thanks: { ...review(newCard(T0), 'good', T0) } };
  const later = T0 + 2 * DAY_MS;
  const ids = nextPhrases(states, 'fresh', later);
  assert.equal(ids[0], 'thanks');
  assert.ok(ids.length <= 1 + PROFILES.fresh.newPerDay + 1);
});

test('ステージの進み具合', () => {
  const states = { hello: review(newCard(T0), 'good', T0) };
  const s1 = stageProgress(states)[0];
  assert.equal(s1.learned, 1);
  assert.equal(s1.total, PHRASES.filter((p) => p.stage === 1).length);
});

test('言語のおすすめ: 英語で60覚えたらインドネシア語へ、英語は維持', () => {
  assert.deepEqual(recommendLanguages({}).map((r) => [r.lang, r.role]), [['en', 'main'], ['id', 'next']]);
  const en = Object.fromEntries(PHRASES.slice(0, 60).map((p) => [p.id, review(newCard(T0), 'good', T0)]));
  assert.deepEqual(recommendLanguages({ en }).map((r) => [r.lang, r.role]), [['en', 'keep'], ['id', 'main'], ['es', 'next']]);
});

test('英語以外のかたまりは単語2つずつ、つなぐと元の文', () => {
  const p = PHRASE_BY_ID['say-again'];
  assert.deepEqual(chunksOf(p, 'en'), p.chunks);
  for (const lang of ['es', 'id']) for (const q of PHRASES) assert.equal(chunksOf(q, lang).join(' '), textOf(q, lang));
  assert.deepEqual(chunksOf(PHRASE_BY_ID['how-say'], 'id'), ['Apa', 'bahasa Indonesianya?']);
});
