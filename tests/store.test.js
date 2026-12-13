import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseState, emptyState, load, save, STORAGE_KEY } from '../site/js/store.js';

test('壊れたJSON・別バージョンは初期状態', () => {
  assert.deepEqual(parseState('{not json'), emptyState());
  assert.deepEqual(parseState(null), emptyState());
  assert.deepEqual(parseState(JSON.stringify({ version: 2 })), emptyState());
});

test('不正な値は捨て、正しい値は残す', () => {
  const good = { due: 1, interval: 3, ease: 2.5, reps: 2, lapses: 0 };
  const raw = JSON.stringify({
    version: 1,
    lang: 'xx',
    cards: { en: { hello: good, '<img>': good, bad: { due: 'x' } }, es: 'nope' },
    days: ['2026-12-12', 'DROP TABLE', 42],
    notes: [{ day: '2026-12-12', lang: 'en', text: 'a'.repeat(5000) }, { text: 1 }],
  });
  const s = parseState(raw);
  assert.equal(s.lang, 'en');
  assert.deepEqual(Object.keys(s.cards.en), ['hello']);
  assert.deepEqual(s.cards.es, {});
  assert.deepEqual(s.days, ['2026-12-12']);
  assert.equal(s.notes.length, 1);
  assert.equal(s.notes[0].text.length, 2000);
});

test('__proto__ を含むデータで汚染されない', () => {
  const raw = '{"version":1,"cards":{"en":{"__proto__":{"due":1,"interval":1,"ease":2,"reps":1,"lapses":0}}}}';
  const s = parseState(raw);
  assert.equal({}.due, undefined);
  assert.equal(Object.keys(s.cards.en).length, 0);
});

test('save → load の往復', () => {
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const s = emptyState();
  s.lang = 'id';
  s.days.push('2026-12-12');
  save(storage, s);
  assert.ok(mem.has(STORAGE_KEY));
  assert.deepEqual(load(storage), s);
});

test('ストレージ例外でも落ちない', () => {
  const broken = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('full'); } };
  assert.deepEqual(load(broken), emptyState());
  assert.doesNotThrow(() => save(broken, emptyState()));
});

test('ゲーム要素: 不正なキャラ・言語違いのパートナー・範囲外の値は直す', () => {
  const raw = JSON.stringify({
    version: 1,
    xp: -5,
    tickets: 1e9,
    xpByDay: { '2026-12-12': 30, bad: 3 },
    unlocked: ['priya', 'nobody', '__proto__'],
    partner: { en: 'lucia', es: 'diego', id: 'putri' },
  });
  const s = parseState(raw);
  assert.equal(s.xp, 0);
  assert.equal(s.tickets, 99);
  assert.deepEqual(s.xpByDay, { '2026-12-12': 30 });
  assert.ok(s.unlocked.includes('priya'));
  assert.ok(!s.unlocked.includes('nobody'));
  assert.ok(s.unlocked.includes('kanako'), '最初のなかまは常にいる');
  assert.equal(s.partner.en, 'kanako', '言語が違うキャラはパートナーにできない');
  assert.equal(s.partner.es, 'lucia', '未所持のキャラはパートナーにできない');
});

test('診断結果は決まった値だけ受け付ける', () => {
  assert.equal(parseState(JSON.stringify({ version: 1, profile: 'school' })).profile, 'school');
  assert.equal(parseState(JSON.stringify({ version: 1, profile: '<script>' })).profile, null);
});

test('言語の順番の観点は決まった値だけ受け付け、新しい言語のカードも読み込む', () => {
  const card = { due: 1, interval: 1, ease: 2.5, reps: 1, lapses: 0 };
  const s = parseState(JSON.stringify({ version: 1, lang: 'ko', langFocus: 'japanese', cards: { ko: { hello: card } } }));
  assert.equal(s.lang, 'ko');
  assert.equal(s.langFocus, 'japanese');
  assert.deepEqual(s.cards.ko.hello, card);
  assert.ok(s.cards.my && s.partner.my === 'thiri');
  assert.equal(parseState(JSON.stringify({ version: 1, langFocus: '__proto__', lang: 'xx' })).langFocus, 'balance');
  assert.equal(parseState(JSON.stringify({ version: 1, lang: 'xx' })).lang, 'en');
});

test('AI会話お試しの回数は形を検証して読み込む', () => {
  assert.deepEqual(parseState(JSON.stringify({ version: 1, trial: { day: '2026-12-13', used: 3 } })).trial, { day: '2026-12-13', used: 3 });
  assert.deepEqual(parseState(JSON.stringify({ version: 1, trial: { day: '2026-12-13', used: 1e9 } })).trial, { day: '2026-12-13', used: 1000 });
  assert.equal(parseState(JSON.stringify({ version: 1, trial: { day: 'x', used: 1 } })).trial, null);
  assert.equal(parseState(JSON.stringify({ version: 1, trial: 'a' })).trial, null);
});

test('読み方の表示設定は真偽値だけ受け付ける（既定は表示）', () => {
  assert.equal(parseState(JSON.stringify({ version: 1 })).showReading, true);
  assert.equal(parseState(JSON.stringify({ version: 1, showReading: false })).showReading, false);
  assert.equal(parseState(JSON.stringify({ version: 1, showReading: 'no' })).showReading, true);
});
