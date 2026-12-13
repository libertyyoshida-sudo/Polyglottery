// 学習データ（モック用サンプル）。
// 意味ID（日本語）→ 言語別の表現、という3階層設計の最小版。
// 本番データはネイティブ監修を経てバックエンドから配信する（docs/architecture.md）。

export const LANGS = /** @type {const} */ ({
  en: { label: '英語', speech: 'en-US' },
  es: { label: 'スペイン語', speech: 'es-ES' },
  id: { label: 'インドネシア語', speech: 'id-ID' },
});

// [意味ID, 日本語, 英語, スペイン語, インドネシア語]
const ROWS = [
  ['hello', 'こんにちは', 'Hello!', '¡Hola!', 'Halo!'],
  ['thanks', 'ありがとう', 'Thank you.', 'Gracias.', 'Terima kasih.'],
  ['excuse', 'すみません（呼びかけ）', 'Excuse me.', 'Perdón.', 'Permisi.'],
  ['yes', 'はい', 'Yes.', 'Sí.', 'Ya.'],
  ['no', 'いいえ', 'No.', 'No.', 'Tidak.'],
  ['how-much', 'いくらですか？', 'How much is it?', '¿Cuánto cuesta?', 'Berapa harganya?'],
  ['where-station', '駅はどこですか？', 'Where is the station?', '¿Dónde está la estación?', 'Di mana stasiunnya?'],
  ['dont-understand', 'わかりません。', "I don't understand.", 'No entiendo.', 'Saya tidak mengerti.'],
  ['say-again', 'もう一度言ってください。', 'Could you say that again?', '¿Puede repetirlo?', 'Bisa diulang?'],
  ['want-water', '水がほしいです。', "I'd like some water.", 'Quiero agua.', 'Saya mau air.'],
  ['eat', 'ご飯を食べます。', 'I eat rice.', 'Como arroz.', 'Saya makan nasi.'],
  ['go-work', '仕事に行きます。', 'I go to work.', 'Voy al trabajo.', 'Saya pergi ke kantor.'],
  ['hot-today', '今日は暑いです。', "It's hot today.", 'Hoy hace calor.', 'Hari ini panas.'],
  ['see-tomorrow', 'また明日。', 'See you tomorrow.', 'Hasta mañana.', 'Sampai besok.'],
  ['good', 'これはいいですね。', 'This is good.', 'Esto es bueno.', 'Ini bagus.'],
  ['like-coffee', 'コーヒーが好きです。', 'I like coffee.', 'Me gusta el café.', 'Saya suka kopi.'],
  ['can-sit', 'ここに座ってもいいですか？', 'Can I sit here?', '¿Puedo sentarme aquí?', 'Boleh saya duduk di sini?'],
  ['my-name', '私の名前はケンです。', 'My name is Ken.', 'Me llamo Ken.', 'Nama saya Ken.'],
  ['from-japan', '日本から来ました。', "I'm from Japan.", 'Soy de Japón.', 'Saya dari Jepang.'],
  ['delicious', 'おいしい！', "It's delicious!", '¡Está rico!', 'Enak sekali!'],
  ['help-me', '手伝ってもらえますか？', 'Can you help me?', '¿Me puede ayudar?', 'Bisa bantu saya?'],
  ['restroom', 'トイレはどこですか？', 'Where is the restroom?', '¿Dónde está el baño?', 'Di mana toiletnya?'],
  ['numbers', '1、2、3', 'One, two, three.', 'Uno, dos, tres.', 'Satu, dua, tiga.'],
  ['think-so', 'そう思います。', 'I think so.', 'Creo que sí.', 'Saya rasa begitu.'],
];

// 英語のカタカナ読み（カタカナ英語キャラ用の「はじめの一歩」。正しい発音への橋渡しとして使う）
export const EN_KANA = {
  'hello': 'ハロー！',
  'thanks': 'サンキュー。',
  'excuse': 'エクスキューズ・ミー。',
  'yes': 'イエス。',
  'no': 'ノー。',
  'how-much': 'ハウ・マッチ・イズ・イット？',
  'where-station': 'ウェア・イズ・ザ・ステーション？',
  'dont-understand': 'アイ・ドント・アンダースタンド。',
  'say-again': 'クッジュー・セイ・ザット・アゲイン？',
  'want-water': 'アイド・ライク・サム・ウォーター。',
  'eat': 'アイ・イート・ライス。',
  'go-work': 'アイ・ゴー・トゥ・ワーク。',
  'hot-today': 'イッツ・ホット・トゥデイ。',
  'see-tomorrow': 'シー・ユー・トゥモロー。',
  'good': 'ディス・イズ・グッド。',
  'like-coffee': 'アイ・ライク・コーヒー。',
  'can-sit': 'キャナイ・シット・ヒア？',
  'my-name': 'マイ・ネーム・イズ・ケン。',
  'from-japan': 'アイム・フロム・ジャパン。',
  'delicious': 'イッツ・デリシャス！',
  'help-me': 'キャン・ユー・ヘルプ・ミー？',
  'restroom': 'ウェア・イズ・ザ・レストルーム？',
  'numbers': 'ワン、ツー、スリー。',
  'think-so': 'アイ・シンク・ソー。',
};

/** @returns {{ id: string, ja: string, text: string, kana?: string }[]} */
export function itemsFor(lang) {
  const col = { en: 2, es: 3, id: 4 }[lang];
  if (!col) throw new Error(`unsupported lang: ${lang}`);
  return ROWS.map((r) => ({ id: r[0], ja: r[1], text: r[col], ...(lang === 'en' ? { kana: EN_KANA[r[0]] } : {}) }));
}

export const ITEM_COUNT = ROWS.length;

// 理解できるインプット（既知語中心の短文）。日本語訳つき。
export const PASSAGES = {
  ja: ['こんにちは！', '私の名前はケンです。', '日本から来ました。', '今日はカフェに行きます。', 'コーヒーが好きです。', 'おいしい！'],
  en: ['Hello!', 'My name is Ken.', "I'm from Japan.", 'Today I go to a café.', 'I like coffee.', "It's delicious!"],
  es: ['¡Hola!', 'Me llamo Ken.', 'Soy de Japón.', 'Hoy voy a un café.', 'Me gusta el café.', '¡Está rico!'],
  id: ['Halo!', 'Nama saya Ken.', 'Saya dari Jepang.', 'Hari ini saya pergi ke kafe.', 'Saya suka kopi.', 'Enak sekali!'],
  enKana: ['ハロー！', 'マイ・ネーム・イズ・ケン。', 'アイム・フロム・ジャパン。', 'トゥデイ・アイ・ゴー・トゥ・ア・カフェ。', 'アイ・ライク・コーヒー。', 'イッツ・デリシャス！'],
};

// 差し替えで使い回すフレーズの「型」
export const PATTERNS = [
  { ja: '〜がほしいです', en: "I'd like ___.", es: 'Quiero ___.', id: 'Saya mau ___.' },
  { ja: '〜はどこですか？', en: 'Where is ___?', es: '¿Dónde está ___?', id: 'Di mana ___?' },
  { ja: '〜してもいいですか？', en: 'Can I ___?', es: '¿Puedo ___?', id: 'Boleh saya ___?' },
  { ja: '〜が好きです', en: 'I like ___.', es: 'Me gusta ___.', id: 'Saya suka ___.' },
];

export const OUTPUT_PROMPTS = [
  '今日あったことを3文で言ってみよう。',
  '自己紹介を3文で言ってみよう（名前・出身・好きなもの）。',
  '明日の予定を3文で言ってみよう。',
];
