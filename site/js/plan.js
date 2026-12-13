// 今日のメニュー編成・連続日数・推定カバー率（純粋関数）

/** @typedef {'srs'|'input'|'shadow'|'output'} StepKind */

export const STEP_LABELS = {
  srs: 'SRS復習',
  input: '多聴・多読',
  shadow: 'シャドーイング',
  output: 'アウトプット',
};

/** 5・15・25分から4ステップを自動編成する */
export function buildMenu(minutes) {
  switch (minutes) {
    case 5:
      return [{ kind: 'srs', minutes: 5 }];
    case 15:
      return [
        { kind: 'srs', minutes: 5 },
        { kind: 'input', minutes: 5 },
        { kind: 'shadow', minutes: 5 },
      ];
    case 25:
      return [
        { kind: 'srs', minutes: 5 },
        { kind: 'input', minutes: 10 },
        { kind: 'shadow', minutes: 5 },
        { kind: 'output', minutes: 5 },
      ];
    default:
      throw new Error(`unsupported minutes: ${minutes}`);
  }
}

/** ローカル日付キー YYYY-MM-DD */
export function dayKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * 連続日数。今日まだ学習していなくても昨日まで続いていれば途切れない。
 * 最小5分ルール: 5分メニューの完了でも1日として数える（呼び出し側で記録）。
 * @param {string[]} days 学習した日のキー @param {Date} today
 */
export function streak(days, today) {
  const set = new Set(days);
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!set.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let n = 0;
  while (set.has(dayKey(cursor))) {
    n += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return n;
}

// Nation (2006) の話し言葉カバー率を折れ線で近似した目安（語族数 → カバー率）
const COVERAGE_POINTS = [
  [0, 0],
  [1000, 0.81],
  [2000, 0.89],
  [6000, 0.98],
];

/** 習得語数から日常会話の推定カバー率（0〜1）を返す。目安値。 */
export function estimatedCoverage(words) {
  if (!(words > 0)) return 0;
  for (let i = 1; i < COVERAGE_POINTS.length; i++) {
    const [x1, y1] = COVERAGE_POINTS[i];
    if (words <= x1) {
      const [x0, y0] = COVERAGE_POINTS[i - 1];
      return y0 + ((words - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return COVERAGE_POINTS[COVERAGE_POINTS.length - 1][1];
}
