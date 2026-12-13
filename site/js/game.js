// 続けたくなる仕組み（XP・レベル・毎日の目標・週のスタンプ・くじ）。純粋関数のみ。
// 罰（ハートが減る等）は使わず、「少しでもやれば報われる」設計にする。
import { dayKey } from './plan.js';

export const XP = { again: 2, hard: 5, good: 10, easy: 10, step: 15, loop: 30 };
export const DAILY_GOAL_XP = 60; // 15分メニューでおおむね届く量
export const TICKETS_MAX = 99;

/** レベルL到達に必要な累計XP: 50 × L(L-1)/2（Lv2=50, Lv3=150, Lv4=300…） */
export function levelInfo(xp) {
  const total = Math.max(0, Math.floor(Number(xp) || 0));
  let level = 1;
  while (total >= (50 * (level + 1) * level) / 2) level += 1;
  const base = (50 * level * (level - 1)) / 2;
  const next = (50 * (level + 1) * level) / 2;
  return { level, into: total - base, need: next - base };
}

/** XPを加算する（state を直接更新し、加算量を返す）。日別XPは直近60日だけ残す。 */
export function addXp(state, amount, day) {
  const n = Math.max(0, Math.floor(amount));
  state.xp += n;
  state.xpByDay[day] = (state.xpByDay[day] || 0) + n;
  const keys = Object.keys(state.xpByDay).sort();
  for (const k of keys.slice(0, Math.max(0, keys.length - 60))) delete state.xpByDay[k];
  return n;
}

export function todayProgress(state, day) {
  const xp = state.xpByDay[day] || 0;
  return { xp, goal: DAILY_GOAL_XP, ratio: Math.min(1, xp / DAILY_GOAL_XP), done: xp >= DAILY_GOAL_XP };
}

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

/** 今日を右端にした直近7日のスタンプ帳 */
export function weekStrip(days, today) {
  const set = new Set(days);
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    out.push({ key: dayKey(d), label: WEEKDAYS[d.getDay()], done: set.has(dayKey(d)), today: i === 0 });
  }
  return out;
}

/**
 * くじ: まだ出会っていないなかまから1人を選ぶ。全員と出会っていたら null（ボーナスXPに替える）。
 * @param {string[]} allIds @param {string[]} unlocked @param {() => number} rng 0以上1未満
 */
export function drawCharacter(allIds, unlocked, rng) {
  const have = new Set(unlocked);
  const pool = allIds.filter((id) => !have.has(id));
  if (!pool.length) return null;
  return pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
}

// 励ましは易しい英語＋日本語訳。誰が言っても自然な言い回しだけを使う
const CHEERS = {
  again: [['No worries! Try again.', 'だいじょうぶ、もう一回！'], ['Mistakes help you learn.', '間違いは学びのもと。'], ["You're getting closer!", '近づいてるよ！']],
  hard: [['Nice try!', 'いい挑戦！'], ['Almost there!', 'あと少し！'], ['Keep going!', 'その調子で続けよう！']],
  good: [['Great job!', 'よくできたね！'], ['Nice!', 'いいね！'], ['You got it!', 'わかったね！'], ['Well done!', 'お見事！']],
  easy: [['Perfect!', '完ぺき！'], ['Too easy for you!', '余裕だね！'], ['Amazing!', 'すごい！']],
  done: [['You did it!', 'やりきったね！'], ['See you tomorrow!', 'また明日ね！'], ["I'm proud of you!", 'えらい！']],
};

const pick = (list, rng) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];

/**
 * キャラの励まし [英語, 日本語]。うまくいったときは3回に1回、キャラの決めぜりふ。
 * @param {{ catchphrase?: [string, string] }} ch @param {string} rating @param {() => number} rng
 */
export function cheer(ch, rating, rng) {
  const list = CHEERS[rating] || CHEERS.good;
  if ((rating === 'good' || rating === 'easy' || rating === 'done') && ch && ch.catchphrase && rng() < 1 / 3) return ch.catchphrase;
  return pick(list, rng);
}
