// 料金プランと、AI会話のコスト見積もり（純粋関数）。
// 価格は仮。AIの単価は Cloudflare Workers AI の公開価格（2026-12 時点）をもとにした目安で、
// 本番の課金・上限はバックエンド（private）が決める。フロントは表示とモックのお試し回数だけを扱う。
// 詳しくは docs/pricing.md と docs/decisions.md ADR-012。

/**
 * @typedef {{
 *   id: 'free'|'voice'|'ai'|'live', name: string, priceJpy: number, tagline: string,
 *   voice: string, aiTurnsPerDay: number, liveSessionsPerMonth: number,
 *   login: boolean, features: string[]
 * }} Plan
 */

/** @type {Plan[]} */
export const PLANS = [
  {
    id: 'free', name: 'フリー', priceJpy: 0, tagline: 'まずはここから。ずっと無料。',
    voice: '端末の音声合成', aiTurnsPerDay: 5, liveSessionsPerMonth: 0, login: false,
    features: ['99フレーズ × 11言語', 'なかま・くじ・スタンプ', 'AI会話のお試し 1日5往復（ログインすると使える）'],
  },
  {
    id: 'voice', name: 'ボイス', priceJpy: 480, tagline: 'きれいな固定音声で、オフラインでも。',
    voice: 'あらかじめ作った機械音声（全フレーズ・全なかま）', aiTurnsPerDay: 5, liveSessionsPerMonth: 0, login: true,
    features: ['フリーのすべて', 'どの端末でも同じ聞きやすい音声', '音声をダウンロードしてオフライン練習', '学習データのバックアップと端末間の同期'],
  },
  {
    id: 'ai', name: 'AI会話', priceJpy: 1480, tagline: 'AIのなかまと、毎日おしゃべり。',
    voice: 'AIの音声＋固定音声', aiTurnsPerDay: 60, liveSessionsPerMonth: 0, login: true,
    features: ['ボイスのすべて', 'AIのなかまと会話 1日60往復（約30分）', '話した英語の聞き取りと、やさしい言い直し', 'アウトプットの添削'],
  },
  {
    id: 'live', name: 'リアル会話', priceJpy: 5980, tagline: '本物の人と話して、通じる体験を。',
    voice: '人の声（講師）＋AI', aiTurnsPerDay: 60, liveSessionsPerMonth: 4, login: true,
    features: ['AI会話のすべて', '人との会話 月4回（1回25分）。いろいろな国の講師から選べる', '追加1回 1,500円', '会話のあとにふり返りメモ'],
  },
];

export const PLAN_BY_ID = Object.fromEntries(PLANS.map((p) => [p.id, p]));

// ---- AIのコスト見積もり（Cloudflare Workers AI。1 neuron = 単価の単位） ----

/** 1日の無料枠（Free/Paid 共通、UTC 0時にリセット）と、超過分の単価 */
export const WORKERS_AI = { freeNeuronsPerDay: 10_000, usdPer1kNeurons: 0.011 };

/** モデルごとの neurons（テキストは100万トークンあたり、音声は1分あたり） */
export const RATES = {
  'llama-3.1-8b-instruct-fp8-fast': { in: 4119, out: 34868 },
  'qwen3-30b-a3b-fp8': { in: 4625, out: 30475 },
  'llama-3.3-70b-instruct-fp8-fast': { in: 26668, out: 204805 },
  'whisper-large-v3-turbo': { perMin: 46.63 },
  melotts: { perMin: 18.63 },
};

/**
 * AI会話1往復の neurons。
 * @param {{ model?: string, inTokens?: number, outTokens?: number, sttSec?: number, ttsSec?: number }} t
 *   sttSec: 話した音声の秒数（文字起こし）、ttsSec: AIの返事を読み上げる秒数（0なら端末の音声合成で読む）
 */
export function neuronsPerTurn({ model = 'llama-3.1-8b-instruct-fp8-fast', inTokens = 600, outTokens = 80, sttSec = 0, ttsSec = 0 } = {}) {
  const r = RATES[model];
  if (!r || !('in' in r)) throw new Error(`unknown model: ${model}`);
  const text = (inTokens * r.in + outTokens * r.out) / 1e6;
  const audio = (sttSec / 60) * RATES['whisper-large-v3-turbo'].perMin + (ttsSec / 60) * RATES.melotts.perMin;
  return text + audio;
}

/** neurons → 米ドル（無料枠を超えた分の単価で） */
export const usdOf = (neurons) => (neurons / 1000) * WORKERS_AI.usdPer1kNeurons;

/**
 * 無料枠でまかなえる「お試し」の人数。
 * @param {{ perTurn: number, turnsPerUser: number, share?: number }} o share: 無料枠のうちお試しに回す割合
 */
export function freeTrialCapacity({ perTurn, turnsPerUser, share = 0.8 }) {
  const turns = Math.floor((WORKERS_AI.freeNeuronsPerDay * share) / perTurn);
  return { turns, users: Math.floor(turns / turnsPerUser) };
}

// ---- モックのお試し回数（端末内。本番はサーバーで数える） ----

/**
 * 今日の残り回数。日付が変わったら上限に戻る。
 * @param {{ day: string, used: number } | null} trial @param {string} day YYYY-MM-DD @param {number} limit
 */
export function trialLeft(trial, day, limit) {
  if (!trial || trial.day !== day) return limit;
  return Math.max(0, limit - trial.used);
}

/** 1回使う。残りがなければ null */
export function useTrial(trial, day, limit) {
  if (trialLeft(trial, day, limit) <= 0) return null;
  const used = trial && trial.day === day ? trial.used + 1 : 1;
  return { day, used };
}

/** 「1,480円/月」「無料」 */
export const priceLabel = (p) => (p.priceJpy === 0 ? '無料' : `${p.priceJpy.toLocaleString('ja-JP')}円/月`);
