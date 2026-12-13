// なかま（キャラクター）。すべてオリジナル。
// 出身や職業でキャラを立て、国や民族のステレオタイプ（服装・食べ物の決めつけ）は使わない。
//
// 声: ブラウザ内蔵の音声合成で、voices の先頭から使える声を選ぶ。
// 「訛り」は、その言語の声に英文を読ませて簡易再現する（例: 日本語の声 × 英文 = 日本語訛りの英語）。
// 本番ではネイティブ話者の録音に置き換える（docs/decisions.md ADR-007）。

/**
 * @typedef {{
 *   id: string, name: string, lang: 'en'|'es'|'id', city: string, accent: string,
 *   kind: 'native'|'second'|'katakana', voices: string[], rate?: number, pitch?: number,
 *   intro: string, hello: string, color: string, skin: string, hair: string,
 *   hairStyle: 'short'|'long'|'bun'|'curly'|'bob'|'spiky'|'wrap', extra?: 'glasses'|'earring'|'cap'|'freckles',
 *   starter?: boolean
 * }} Character
 */

/** @type {Character[]} */
export const CHARACTERS = [
  // ---- 英語: やさしい入口 ----
  { id: 'kanako', name: 'カナコ', lang: 'en', city: '東京', accent: 'カタカナ英語', kind: 'katakana', voices: ['ja-JP'], rate: 0.95,
    intro: '元・英語ぎらいの高校の先生。カタカナから一緒に始めよう！', hello: 'ハロー！アイム・カナコ。',
    color: '#ff8a5b', skin: '#f6d3b8', hair: '#2b2118', hairStyle: 'bob', extra: 'glasses', starter: true },
  { id: 'hiro', name: 'ヒロ', lang: 'en', city: '大阪', accent: '日本語訛りの英語', kind: 'second', voices: ['ja-JP'], rate: 0.95,
    intro: '海外営業10年。発音より「通じる」が大事やで。', hello: "Hi, I'm Hiro from Osaka. Nice to meet you!",
    color: '#4f8cff', skin: '#efc9a8', hair: '#1c1c1c', hairStyle: 'spiky', starter: true },
  // ---- 英語: ネイティブ ----
  { id: 'jake', name: 'ジェイク', lang: 'en', city: 'シカゴ', accent: 'アメリカ英語', kind: 'native', voices: ['en-US'],
    intro: 'バスケとピザが好きな大学院生。ゆっくり話すよ。', hello: "Hey! I'm Jake from Chicago.",
    color: '#22b07d', skin: '#f2c9a0', hair: '#8a5a2b', hairStyle: 'short', extra: 'cap', starter: true },
  { id: 'olivia', name: 'オリビア', lang: 'en', city: 'ロンドン', accent: 'イギリス英語', kind: 'native', voices: ['en-GB'],
    intro: '博物館で働くガイド。紅茶よりコーヒー派。', hello: "Hello, I'm Olivia from London. Lovely to meet you.",
    color: '#9b6bff', skin: '#f7d7c4', hair: '#c2803c', hairStyle: 'long', extra: 'freckles', starter: true },
  { id: 'priya', name: 'プリヤ', lang: 'en', city: 'ベンガルール', accent: 'インド英語', kind: 'native', voices: ['en-IN', 'hi-IN'],
    intro: 'ITエンジニア。世界で一番話されている英語のひとつだよ。', hello: "Hi, I'm Priya from Bengaluru.",
    color: '#ff5d8f', skin: '#b9825a', hair: '#1a1410', hairStyle: 'long', extra: 'earring' },
  { id: 'weiling', name: 'ウェイリン', lang: 'en', city: 'シンガポール', accent: 'シンガポール英語', kind: 'native', voices: ['en-SG', 'ms-MY', 'en-GB'],
    intro: '屋台めぐりが趣味の会計士。語尾の「lah」に注目！', hello: "Hi, I'm Wei Ling from Singapore.",
    color: '#ff7a45', skin: '#f1cfae', hair: '#191919', hairStyle: 'bun' },
  // ---- 英語: 英語が母語ではない話し手 ----
  { id: 'mei', name: 'メイ', lang: 'en', city: '上海', accent: '中国語訛りの英語', kind: 'second', voices: ['zh-CN', 'zh-TW', 'zh-HK'],
    intro: '貿易会社のマネージャー。英語は仕事の道具！', hello: "Hello, I'm Mei from Shanghai.",
    color: '#e5484d', skin: '#f3d2b5', hair: '#111111', hairStyle: 'bob' },
  { id: 'minjun', name: 'ミンジュン', lang: 'en', city: 'ソウル', accent: '韓国語訛りの英語', kind: 'second', voices: ['ko-KR'],
    intro: 'ゲーム会社のデザイナー。海外の同僚と毎日英語。', hello: "Hi, I'm Minjun from Seoul.",
    color: '#3fb6c6', skin: '#f2d3b6', hair: '#2a2a2a', hairStyle: 'short', extra: 'glasses' },
  { id: 'carlos', name: 'カルロス', lang: 'en', city: 'メキシコシティ', accent: 'スペイン語訛りの英語', kind: 'second', voices: ['es-MX', 'es-US', 'es-ES'],
    intro: '料理人。英語とスペイン語、両方教えられるよ。', hello: "Hello! I'm Carlos from Mexico City.",
    color: '#f2a20c', skin: '#c99068', hair: '#2b1b10', hairStyle: 'curly' },
  { id: 'camille', name: 'カミーユ', lang: 'en', city: 'パリ', accent: 'フランス語訛りの英語', kind: 'second', voices: ['fr-FR', 'fr-CA'],
    intro: '建築を学ぶ学生。h を発音しないのはご愛嬌。', hello: "Hello, I'm Camille from Paris.",
    color: '#5b6cff', skin: '#f5d6c0', hair: '#5a3a22', hairStyle: 'bun' },
  { id: 'lukas', name: 'ルーカス', lang: 'en', city: 'ベルリン', accent: 'ドイツ語訛りの英語', kind: 'second', voices: ['de-DE', 'de-AT'],
    intro: '自転車で通勤するエンジニア。はっきり話すタイプ。', hello: "Hello, I'm Lukas from Berlin.",
    color: '#2f9e44', skin: '#f6d8c2', hair: '#d9b36c', hairStyle: 'short' },
  { id: 'linh', name: 'リン', lang: 'en', city: 'ハノイ', accent: 'ベトナム語訛りの英語', kind: 'second', voices: ['vi-VN'],
    intro: 'ツアーガイド。毎日いろんな国の人と英語で話すよ。', hello: "Hi, I'm Linh from Hanoi.",
    color: '#12b886', skin: '#eac6a4', hair: '#151515', hairStyle: 'long' },
  { id: 'omar', name: 'オマル', lang: 'en', city: 'ドバイ', accent: 'アラビア語訛りの英語', kind: 'second', voices: ['ar-SA', 'ar-AE', 'ar-EG'],
    intro: '空港で働く整備士。世界中の英語を聞き分けるプロ。', hello: "Hello, I'm Omar from Dubai.",
    color: '#d9480f', skin: '#c08a62', hair: '#1b1b1b', hairStyle: 'curly' },
  { id: 'ana', name: 'アナ', lang: 'en', city: 'サンパウロ', accent: 'ポルトガル語訛りの英語', kind: 'second', voices: ['pt-BR', 'pt-PT'],
    intro: 'ダンス講師。リズムで覚えるのが得意！', hello: "Hi! I'm Ana from São Paulo.",
    color: '#f06595', skin: '#b67b55', hair: '#2a160c', hairStyle: 'curly', extra: 'earring' },
  { id: 'dewi', name: 'デウィ', lang: 'en', city: 'ジャカルタ', accent: 'インドネシア語訛りの英語', kind: 'second', voices: ['id-ID'],
    intro: '看護師。インドネシア語も教えられるよ。', hello: "Hello, I'm Dewi from Jakarta.",
    color: '#ae3ec9', skin: '#c99a72', hair: '#141414', hairStyle: 'wrap' },
  // ---- スペイン語 ----
  { id: 'lucia', name: 'ルシア', lang: 'es', city: 'マドリード', accent: 'スペインのスペイン語', kind: 'native', voices: ['es-ES'],
    intro: '美術館のガイド。ゆっくり、はっきり話すね。', hello: '¡Hola! Soy Lucía, de Madrid.',
    color: '#fa5252', skin: '#f1cba9', hair: '#3b2414', hairStyle: 'long', starter: true },
  { id: 'diego', name: 'ディエゴ', lang: 'es', city: 'メキシコシティ', accent: 'メキシコのスペイン語', kind: 'native', voices: ['es-MX', 'es-US', 'es-ES'],
    intro: 'サッカー好きの大学生。中南米の発音はこっち！', hello: '¡Hola! Soy Diego, de la Ciudad de México.',
    color: '#40c057', skin: '#c99068', hair: '#1d130c', hairStyle: 'spiky', extra: 'cap' },
  // ---- インドネシア語 ----
  { id: 'putri', name: 'プトリ', lang: 'id', city: 'ジャカルタ', accent: 'ジャカルタのインドネシア語', kind: 'native', voices: ['id-ID'],
    intro: 'カフェを経営中。インドネシア語は発音がやさしいよ。', hello: 'Halo! Saya Putri dari Jakarta.',
    color: '#f59f00', skin: '#c99a72', hair: '#121212', hairStyle: 'long', starter: true },
  { id: 'budi', name: 'ブディ', lang: 'id', city: 'バリ', accent: 'バリのインドネシア語', kind: 'native', voices: ['id-ID'], rate: 0.9, pitch: 0.85,
    intro: 'サーフィンの先生。のんびり話すよ。', hello: 'Halo! Saya Budi dari Bali.',
    color: '#1c7ed6', skin: '#b88358', hair: '#151515', hairStyle: 'short' },
];

export const CHARACTER_BY_ID = Object.fromEntries(CHARACTERS.map((c) => [c.id, c]));

export const STARTER_IDS = CHARACTERS.filter((c) => c.starter).map((c) => c.id);

export const DEFAULT_PARTNER = { en: 'kanako', es: 'lucia', id: 'putri' };

export const KIND_LABELS = { katakana: 'はじめの一歩', native: '母語の英語', second: '第二言語の英語' };

const norm = (tag) => String(tag || '').replace('_', '-').toLowerCase();

/**
 * 端末の声の一覧から、希望の言語タグ順に最適な声を選ぶ（純粋関数）。
 * 端末内で合成する声（localService）を優先し、送信が起きうるネットワーク音声は後回しにする。
 * @param {{ lang: string, localService?: boolean }[]} voices
 * @param {string[]} prefs 例: ['en-IN', 'hi-IN']
 * @returns {{ voice: any, lang: string, exact: boolean } | null}
 */
export function pickVoice(voices, prefs) {
  const byLocal = (list) => [...list].sort((a, b) => Number(!!b.localService) - Number(!!a.localService));
  for (const pref of prefs) {
    const hit = byLocal(voices.filter((v) => norm(v.lang) === norm(pref)));
    if (hit.length) return { voice: hit[0], lang: pref, exact: pref === prefs[0] };
  }
  for (const pref of prefs) {
    const base = norm(pref).split('-')[0];
    const hit = byLocal(voices.filter((v) => norm(v.lang).split('-')[0] === base));
    if (hit.length) return { voice: hit[0], lang: hit[0].lang, exact: false };
  }
  return null;
}
