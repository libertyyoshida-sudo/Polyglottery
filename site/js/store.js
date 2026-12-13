// 端末内保存（localStorage）。ログイン不要モックのため、データはこの端末から外に出ない。
// 読み込み時は形を検証し、壊れたデータや想定外の値は捨てて初期状態に戻す。

export const STORAGE_KEY = 'polyglottery:v1';

export function emptyState() {
  return { version: 1, lang: 'en', cards: { en: {}, es: {}, id: {} }, days: [], notes: [] };
}

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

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
  if (['en', 'es', 'id'].includes(data.lang)) base.lang = data.lang;
  for (const lang of ['en', 'es', 'id']) {
    const src = data.cards && data.cards[lang];
    if (!src || typeof src !== 'object') continue;
    for (const [id, c] of Object.entries(src)) {
      if (/^[a-z0-9-]{1,40}$/.test(id) && validCard(c)) base.cards[lang][id] = c;
    }
  }
  if (Array.isArray(data.days)) {
    base.days = data.days.filter((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(-400);
  }
  if (Array.isArray(data.notes)) {
    base.notes = data.notes
      .filter((n) => n && typeof n.text === 'string' && typeof n.day === 'string')
      .map((n) => ({ day: n.day.slice(0, 10), lang: String(n.lang).slice(0, 2), text: n.text.slice(0, 2000) }))
      .slice(-50);
  }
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
