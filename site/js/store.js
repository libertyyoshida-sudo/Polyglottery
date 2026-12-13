// 端末内保存（localStorage）。ログイン不要モックのため、データはこの端末から外に出ない。
// 読み込み時は形を検証し、壊れたデータや想定外の値は捨てて初期状態に戻す。
import { CHARACTER_BY_ID, STARTER_IDS, DEFAULT_PARTNER } from './characters.js';
import { LANG_CODES, FOCUSES } from './languages.js';

export const STORAGE_KEY = 'polyglottery:v1';

export function emptyState() {
  return {
    version: 1,
    lang: 'en',
    cards: Object.fromEntries(LANG_CODES.map((c) => [c, {}])),
    days: [],
    notes: [],
    xp: 0,
    xpByDay: {},
    tickets: 0,
    unlocked: [...STARTER_IDS],
    partner: { ...DEFAULT_PARTNER },
    profile: null, // かんたん診断の結果（'school' | 'fresh' | 'talker'）
    showReading: true, // 韓国語のカタカナ・中国語のピンインを表示するか
    trial: null, // AI会話お試しの回数（モック）。{ day: 'YYYY-MM-DD', used: number }
    langFocus: 'balance', // 言語の順番のおすすめで重視する観点（languages.js の FOCUSES）
  };
}

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isDay = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
const clampInt = (v, min, max) => (isNum(v) ? Math.min(max, Math.max(min, Math.floor(v))) : min);

function validCard(c) {
  return c && isNum(c.due) && isNum(c.interval) && isNum(c.ease) && isNum(c.reps) && isNum(c.lapses);
}

/** 信頼できない入力（保存データ）を検証して正規化する */
export function parseState(raw) {
  const base = emptyState();
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return base;
  }
  if (!data || data.version !== 1) return base;
  if (LANG_CODES.includes(data.lang)) base.lang = data.lang;
  for (const lang of LANG_CODES) {
    const src = data.cards && data.cards[lang];
    if (!src || typeof src !== 'object') continue;
    for (const [id, c] of Object.entries(src)) {
      if (/^[a-z0-9-]{1,40}$/.test(id) && validCard(c)) base.cards[lang][id] = c;
    }
  }
  if (Array.isArray(data.days)) base.days = data.days.filter(isDay).slice(-400);
  if (Array.isArray(data.notes)) {
    base.notes = data.notes
      .filter((n) => n && typeof n.text === 'string' && typeof n.day === 'string')
      .map((n) => ({ day: n.day.slice(0, 10), lang: String(n.lang).slice(0, 2), text: n.text.slice(0, 2000) }))
      .slice(-50);
  }
  base.xp = clampInt(data.xp, 0, 10_000_000);
  if (data.xpByDay && typeof data.xpByDay === 'object') {
    for (const [d, v] of Object.entries(data.xpByDay)) if (isDay(d) && isNum(v)) base.xpByDay[d] = clampInt(v, 0, 100_000);
  }
  base.tickets = clampInt(data.tickets, 0, 99);
  if (Array.isArray(data.unlocked)) {
    const ids = data.unlocked.filter((id) => typeof id === 'string' && Object.hasOwn(CHARACTER_BY_ID, id));
    base.unlocked = [...new Set([...STARTER_IDS, ...ids])];
  }
  if (data.partner && typeof data.partner === 'object') {
    for (const lang of LANG_CODES) {
      const id = data.partner[lang];
      const c = typeof id === 'string' && Object.hasOwn(CHARACTER_BY_ID, id) ? CHARACTER_BY_ID[id] : null;
      if (c && c.lang === lang && base.unlocked.includes(id)) base.partner[lang] = id;
    }
  }
  if (['school', 'fresh', 'talker'].includes(data.profile)) base.profile = data.profile;
  if (typeof data.showReading === 'boolean') base.showReading = data.showReading;
  if (data.trial && isDay(data.trial.day) && isNum(data.trial.used)) base.trial = { day: data.trial.day, used: clampInt(data.trial.used, 0, 1000) };
  if (typeof data.langFocus === 'string' && Object.hasOwn(FOCUSES, data.langFocus)) base.langFocus = data.langFocus;
  return base;
}

export function load(storage) {
  try {
    return parseState(storage.getItem(STORAGE_KEY));
  } catch {
    return emptyState();
  }
}

export function save(storage, state) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 容量超過・プライベートモード等。モックでは黙って継続する。
  }
}
