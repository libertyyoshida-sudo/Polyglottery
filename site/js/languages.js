// 学べる言語と、その順番のおすすめ（純粋関数）。
// 英語は全員の土台なので常に最初。2言語目からは次の3つの観点で点数をつけて並べる。
//  - 話者の多さ（母語＋第二言語。Ethnologue 2025 前後の公開値をもとにした目安・百万人）
//  - 日本語との近さ（語順・助詞・漢字/漢字語・発音。0〜3）
//  - 英語へのプラス（英語と共通の語彙・語順・文字。学校英語の弱点を補えるか。0〜3）
// 点数は企画上の目安で、学習効果を保証するものではない（docs/decisions.md ADR-010）。

/**
 * @typedef {{
 *   code: string, label: string, speech: string, speakers: number,
 *   ja: number, en: number, jaWhy: string, enWhy: string, note?: string
 * }} LangInfo
 */

/** @type {LangInfo[]} */
export const LANG_INFO = [
  { code: 'en', label: '英語', speech: 'en-US', speakers: 1500, ja: 1, en: 3,
    jaWhy: '中学から習った単語と文法がそのまま使える。', enWhy: '世界でいちばん通じる共通語。' },
  { code: 'zh', label: '中国語', speech: 'zh-CN', speakers: 1180, ja: 2, en: 1,
    jaWhy: '漢字で意味が読める。声調（音の高低）は新しく覚える。', enWhy: '語順が英語と同じ「主語＋動詞＋目的語」。' },
  { code: 'hi', label: 'ヒンディー語', speech: 'hi-IN', speakers: 610, ja: 2, en: 1,
    jaWhy: '語順が日本語と同じで、助詞のような後置詞がある。文字は新しい。', enWhy: '話者の多くが英語も使う。インド英語の聞き取りに強くなる。' },
  { code: 'es', label: 'スペイン語', speech: 'es-ES', speakers: 560, ja: 2, en: 2,
    jaWhy: '母音が5つで、ほぼローマ字読み。日本人に発音しやすい。', enWhy: '英語の難しい単語（ラテン語由来）と同じ形が多い。' },
  { code: 'fr', label: 'フランス語', speech: 'fr-FR', speakers: 310, ja: 0, en: 3,
    jaWhy: '鼻母音やつづりと音のずれがあり、日本人には難しめ。', enWhy: '英語の語彙の約3割がフランス語由来。ビジネス・学術の単語が一気にわかる。' },
  { code: 'bn', label: 'ベンガル語', speech: 'bn-BD', speakers: 280, ja: 2, en: 1,
    jaWhy: '語順が日本語と同じで、後置詞がある。文字は新しい。', enWhy: 'バングラデシュ・インド東部の英語に触れる機会が増える。',
    note: '声が入っていない端末があります。' },
  { code: 'pt', label: 'ポルトガル語', speech: 'pt-BR', speakers: 265, ja: 1, en: 2,
    jaWhy: '母音は日本語に近いが、鼻にかかる音がある。日系の人が多い国の言葉。', enWhy: 'スペイン語と同じく、英語のラテン語由来の単語と共通点が多い。' },
  { code: 'id', label: 'インドネシア語', speech: 'id-ID', speakers: 250, ja: 2, en: 2,
    jaWhy: 'ほぼローマ字読み。時制や活用がなく文法がシンプル。', enWhy: 'アルファベットで、語順は英語と同じ。英語からの借用語も多い。' },
  { code: 'de', label: 'ドイツ語', speech: 'de-DE', speakers: 135, ja: 1, en: 3,
    jaWhy: 'ほぼローマ字読み。動詞が文の最後に来る文もある。', enWhy: '英語の兄弟。have・come・house など英語の基本語の元がわかる。' },
  { code: 'ko', label: '韓国語', speech: 'ko-KR', speakers: 82, ja: 3, en: 0,
    jaWhy: '語順も助詞もほぼ日本語と同じ。漢字語が多く、いちばん近い言語。', enWhy: '英語との共通点は少ない（外来語くらい）。' },
  { code: 'my', label: 'ミャンマー語', speech: 'my-MM', speakers: 43, ja: 2, en: 0,
    jaWhy: '語順が日本語と同じで、助詞もある。文字と声調は新しい。', enWhy: '英語との共通点は少ない。',
    note: '声が入っていない端末が多く、文字で練習します。' },
];

export const LANG_BY_CODE = Object.fromEntries(LANG_INFO.map((l) => [l.code, l]));
export const LANG_CODES = LANG_INFO.map((l) => l.code);

/** おすすめの観点。重みは [話者の多さ, 日本語との近さ, 英語へのプラス] */
export const FOCUSES = {
  balance: { label: 'バランス', hint: '3つの観点を同じ重さで', w: [1, 1, 1] },
  speakers: { label: '話者が多い', hint: '世界で通じる人数を重視', w: [3, 0.5, 0.5] },
  japanese: { label: '日本語に近い', hint: '早く話せるようになる言語から', w: [0.5, 3, 0.5] },
  english: { label: '英語にプラス', hint: '英語の語彙や語順がわかる言語から', w: [0.5, 0.5, 3] },
};

/** 話者数を0〜3点に（対数。4000万人で0点、15億人で3点） */
export function speakerScore(millions) {
  const s = (3 * Math.log(millions / 40)) / Math.log(1500 / 40);
  return Math.max(0, Math.min(3, s));
}

/**
 * 英語のあとに学ぶ言語の順番。
 * @param {keyof typeof FOCUSES} focus
 * @returns {{ code: string, score: number }[]} 点数の高い順（同点は話者の多い順）
 */
export function rankLanguages(focus = 'balance') {
  const [ws, wj, we] = (FOCUSES[focus] || FOCUSES.balance).w;
  return LANG_INFO.filter((l) => l.code !== 'en')
    .map((l) => ({ code: l.code, score: ws * speakerScore(l.speakers) + wj * l.ja + we * l.en, speakers: l.speakers }))
    .sort((a, b) => b.score - a.score || b.speakers - a.speakers)
    .map(({ code, score }) => ({ code, score: Math.round(score * 10) / 10 }));
}

/** 「約12億人」「8200万人」のような表記 */
export function speakersLabel(millions) {
  if (millions >= 100) return `約${Math.round(millions / 10) / 10}億人`.replace('.0億', '億');
  return `約${millions * 100}万人`;
}
