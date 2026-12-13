// 学習データ（モック用サンプル）。
// 意味ID（日本語）→ 言語別の表現、という3階層設計の最小版。
// 本番データはネイティブ監修を経てバックエンドから配信する（docs/architecture.md）。

export const LANGS = /** @type {const} */ ({
  en: { label: '英語', speech: 'en-US' },
  es: { label: 'スペイン語', speech: 'es-ES' },
  id: { label: 'インドネシア語', speech: 'id-ID' },
});

// 単語・フレーズは phrases.js（99フレーズ）に集約。ここは多読素材と出題のみ。

// 理解できるインプット（既知語中心の短文）。日本語訳つき。
export const PASSAGES = {
  ja: ['こんにちは！', '私の名前はケンです。', '日本から来ました。', '今日はカフェに行きます。', 'コーヒーが好きです。', 'おいしい！'],
  en: ['Hello!', 'My name is Ken.', "I'm from Japan.", 'Today I go to a café.', 'I like coffee.', "It's delicious!"],
  es: ['¡Hola!', 'Me llamo Ken.', 'Soy de Japón.', 'Hoy voy a un café.', 'Me gusta el café.', '¡Está rico!'],
  id: ['Halo!', 'Nama saya Ken.', 'Saya dari Jepang.', 'Hari ini saya pergi ke kafe.', 'Saya suka kopi.', 'Enak sekali!'],
  enKana: ['ハロー！', 'マイ・ネーム・イズ・ケン。', 'アイム・フロム・ジャパン。', 'トゥデイ・アイ・ゴー・トゥ・ア・カフェ。', 'アイ・ライク・コーヒー。', 'イッツ・デリシャス！'],
};

export const OUTPUT_PROMPTS = [
  '今日あったことを3文で言ってみよう。',
  '自己紹介を3文で言ってみよう（名前・出身・好きなもの）。',
  '明日の予定を3文で言ってみよう。',
];
