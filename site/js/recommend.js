// 「次に何を練習するか」のおすすめ（純粋関数）。
// 学校英語で身についた読み書き・文法の力を土台にして、「音」と「会話のキャッチボール」を足していく。
import { PHRASES, PHRASE_BY_ID, STAGES } from './phrases.js';
import { isMastered } from './srs.js';
import { rankLanguages, LANG_BY_CODE } from './languages.js';

/** 学習者タイプ。かんたん診断の答えから決める */
export const PROFILES = {
  school: {
    label: '学校英語タイプ',
    summary: '読み書き・文法はできる。会話の練習はしてこなかった。',
    plan: '知っている文法の文を「音のかたまり」で覚え直します。読めるので、まず文字で意味をつかみ、すぐ音に移ります。',
    startStage: 1,
    newPerDay: 6,
  },
  fresh: {
    label: 'ゼロから・久しぶりタイプ',
    summary: '英語はほとんど覚えていない、またはかなり久しぶり。',
    plan: '赤ちゃんと同じく、聞いてまねるところから。1日3フレーズを何度もくり返します。',
    startStage: 1,
    newPerDay: 3,
  },
  talker: {
    label: '少し話せるタイプ',
    summary: '簡単な会話ならできる。',
    plan: 'あいさつは飛ばして、質問と答えのキャッチボールから始めます。',
    startStage: 3,
    newPerDay: 8,
  },
};

/**
 * かんたん診断。
 * @param {{ years: 'none'|'school'|'long', read: boolean, speak: boolean }} a
 *   years: 英語を学んだ年数（none=ほぼなし, school=中高で学んだ, long=今も使う）
 *   read: 「How was your weekend?」を見て意味がすぐわかるか
 *   speak: その質問に、その場で英語で答えられるか
 * @returns {keyof typeof PROFILES}
 */
export function diagnose({ years, read, speak }) {
  if (speak && read) return 'talker';
  if (years === 'none' || !read) return 'fresh';
  return 'school';
}

const learned = (s) => !!s && s.reps > 0;

/**
 * 次に練習するフレーズ。
 * 1. 期限が来た復習（古い順）
 * 2. 新しいフレーズをステージ順に。質問を入れたら、その答えも一緒に入れて「キャッチボール」で覚える
 * @param {Record<string, any>} states そのユーザーの言語のカード状態
 * @param {keyof typeof PROFILES} profile
 * @param {number} now
 * @param {{ max?: number }} opts
 * @returns {string[]} フレーズID
 */
export function nextPhrases(states, profile, now, { max = 12 } = {}) {
  const prof = PROFILES[profile] || PROFILES.school;
  const due = PHRASES.filter((p) => states[p.id] && states[p.id].due <= now)
    .sort((a, b) => states[a.id].due - states[b.id].due)
    .map((p) => p.id);
  const fresh = [];
  const pool = PHRASES.filter((p) => !states[p.id]).sort((a, b) => {
    // 開始ステージより前は後回し（話せる人はあいさつを飛ばす）
    const ra = a.stage < prof.startStage ? 10 + a.stage : a.stage;
    const rb = b.stage < prof.startStage ? 10 + b.stage : b.stage;
    return ra - rb || a.order - b.order;
  });
  for (const p of pool) {
    if (fresh.length >= prof.newPerDay) break;
    if (fresh.includes(p.id)) continue;
    fresh.push(p.id);
    for (const r of p.replies) {
      if (fresh.length < prof.newPerDay + 1 && !states[r] && !fresh.includes(r) && PHRASE_BY_ID[r]) fresh.push(r);
    }
  }
  return [...due, ...fresh].slice(0, max);
}

/** ステージごとの進み具合 */
export function stageProgress(states) {
  return STAGES.map((s) => {
    const list = PHRASES.filter((p) => p.stage === s.n);
    return {
      ...s,
      total: list.length,
      learned: list.filter((p) => learned(states[p.id])).length,
      mastered: list.filter((p) => isMastered(states[p.id])).length,
    };
  });
}

/** その言語で、覚えたフレーズ数（1回以上練習）と定着数 */
export function langProgress(states) {
  const l = PHRASES.filter((p) => learned(states[p.id])).length;
  const m = PHRASES.filter((p) => isMastered(states[p.id])).length;
  return { learned: l, mastered: m, total: PHRASES.length };
}

// 言語を広げる順番: 英語で土台を作り、そのあとは languages.js の点数順（観点はユーザーが選べる）
const NEXT_AT = 60; // 99のうち60（ステージ1〜3にあたる量）を覚えたら次の言語へ

/** 英語を先頭にした、学ぶ順番 */
export function languageOrder(focus = 'balance') {
  return ['en', ...rankLanguages(focus).map((r) => r.code)];
}

/**
 * どの言語をどの役割で練習するか。
 * @param {Record<string, Record<string, any>>} cardsByLang
 * @param {string} [focus] 順番の観点（FOCUSES のキー）
 * @returns {{ lang: string, role: 'main'|'keep'|'next', reason: string }[]}
 */
export function recommendLanguages(cardsByLang, focus = 'balance') {
  const order = languageOrder(focus);
  const out = [];
  for (let i = 0; i < order.length; i++) {
    const lang = order[i];
    const { learned: n } = langProgress(cardsByLang[lang] || {});
    if (n < NEXT_AT) {
      out.push({
        lang,
        role: 'main',
        reason: i === 0
          ? '学校で習った単語と文法がそのまま使えるので、まず英語で「会話の型」を作ります。'
          : `英語で覚えた99の「言いたいこと」を、そのまま入れ替えて覚えます。${LANG_BY_CODE[lang].jaWhy}`,
      });
      const next = order[i + 1];
      if (next) out.push({ lang: next, role: 'next', reason: `メイン言語で${NEXT_AT}フレーズ覚えたら始めます（あと${NEXT_AT - n}）。${LANG_BY_CODE[next].enWhy}` });
      break;
    }
    out.push({ lang, role: 'keep', reason: '1日5分の復習で維持します。' });
  }
  return out;
}
