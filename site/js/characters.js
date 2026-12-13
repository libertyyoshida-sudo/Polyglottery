// なかま（キャラクター）。すべてオリジナル。
// 出身や職業でキャラを立て、国や民族のステレオタイプ（服装・食べ物の決めつけ）は使わない。
//
// 声: ブラウザ内蔵の音声合成で、voices の先頭から使える声を選ぶ。
// 「訛り」は、その言語の声に英文を読ませて簡易再現する（例: 日本語の声 × 英文 = 日本語訛りの英語）。
// 本番ではネイティブ話者の録音に置き換える（docs/decisions.md ADR-007）。
//
// 英語のなかまには、聞き取りの手がかりとして次の3つを付ける（docs/decisions.md ADR-011）。
//  - age: 年代（20 = 20代）。同じ地域でも、年配ほど地域の訛りが残り、若い人ほど音を省略・短縮しやすい
//  - strength: 訛りの強さ 1〜3（教科書の英語からの離れ具合）
//  - linking: 音のつながり・速さ 1〜3。音声合成では読み上げ速度で近づける（speechRate）
// 地域のことばは、その地域で実際に使う言い回し（y'all, aye, wee, mate など）だけを使い、からかう書き方はしない。

/**
 * @typedef {{
 *   id: string, name: string, lang: string, city: string, accent: string,
 *   kind: 'native'|'official'|'second'|'katakana', voices: string[], rate?: number, pitch?: number,
 *   age?: number, strength?: 1|2|3, linking?: 1|2|3,
 *   intro: string, hello: string, color: string, skin: string, hair: string,
 *   hairStyle: 'short'|'long'|'bun'|'curly'|'bob'|'spiky'|'wrap', extra?: 'glasses'|'earring'|'cap'|'freckles',
 *   outfit: string, eyes: 'open'|'smile', catchphrase: [string, string],
 *   starter?: boolean
 * }} Character
 */

/** @type {Character[]} */
export const CHARACTERS = [
  // ---- 英語: やさしい入口 ----
  { id: 'kanako', name: 'カナコ', lang: 'en', city: '東京', accent: 'カタカナ英語', kind: 'katakana', age: 40, strength: 1, linking: 1, voices: ['ja-JP'], rate: 0.95,
    intro: '元・英語ぎらいの高校の先生。カタカナから一緒に始めよう！', hello: 'ハロー！アイム・カナコ。',
    color: '#ff8a5b', skin: '#f6d3b8', hair: '#2b2118', hairStyle: 'bob', outfit: '#f4f1ea', eyes: 'open', catchphrase: ['Nice job!（ナイス・ジョブ！）', 'よくできたね！'], extra: 'glasses', starter: true },
  { id: 'hiro', name: 'ヒロ', lang: 'en', city: '大阪', accent: '日本語訛りの英語', kind: 'second', age: 40, strength: 2, linking: 1, voices: ['ja-JP'], rate: 0.95,
    intro: '海外営業10年。発音より「通じる」が大事やで。', hello: "Hi, I'm Hiro from Osaka. Nice to meet you!",
    color: '#4f8cff', skin: '#efc9a8', hair: '#1c1c1c', hairStyle: 'spiky', outfit: '#2f4b7c', eyes: 'smile', catchphrase: ['Good, good! You can speak!', 'いいね！話せてるよ！'], starter: true },
  { id: 'daichi', name: 'ダイチ', lang: 'en', city: '福岡', accent: '日本語まじりの英語', kind: 'katakana', age: 50, strength: 3, linking: 1, voices: ['ja-JP'], rate: 1.05,
    intro: '商店街の八百屋さん。単語と身ぶりで海外のお客さんと毎日しゃべってる。文法より「とにかく話す」！', hello: 'ハロー！アイム・ダイチ。トマト、ベリー・フレッシュ！',
    color: '#ffb000', skin: '#e9bf98', hair: '#231a12', hairStyle: 'spiky', outfit: '#2b8a3e', eyes: 'smile', catchphrase: ['Word, word, OK! You talk, you win!（ワード・ワード・OK！ユー・トーク・ユー・ウィン！）', '単語だけでOK！しゃべった人の勝ち！'], extra: 'cap', starter: true },
  // ---- 英語: ネイティブ ----
  { id: 'jake', name: 'ジェイク', lang: 'en', city: 'シカゴ', accent: 'アメリカ英語', kind: 'native', age: 20, strength: 1, linking: 2, voices: ['en-US'],
    intro: 'バスケとピザが好きな大学院生。ゆっくり話すよ。', hello: "Hey! I'm Jake from Chicago.",
    color: '#22b07d', skin: '#f2c9a0', hair: '#8a5a2b', hairStyle: 'short', outfit: '#e8f0ff', eyes: 'open', catchphrase: ['Slam dunk! Great job!', 'ダンク級！最高！'], extra: 'cap', starter: true },
  { id: 'olivia', name: 'オリビア', lang: 'en', city: 'ロンドン', accent: 'イギリス英語', kind: 'native', age: 30, strength: 1, linking: 2, voices: ['en-GB'],
    intro: '博物館で働くガイド。紅茶よりコーヒー派。', hello: "Hello, I'm Olivia from London. Lovely to meet you.",
    color: '#9b6bff', skin: '#f7d7c4', hair: '#c2803c', hairStyle: 'long', outfit: '#3d5a80', eyes: 'open', catchphrase: ['Brilliant!', '素晴らしい！'], extra: 'freckles', starter: true },
  { id: 'priya', name: 'プリヤ', lang: 'en', city: 'ベンガルール', accent: 'インド英語', kind: 'official', age: 20, strength: 2, linking: 2, voices: ['en-IN', 'hi-IN'],
    intro: 'ITエンジニア。世界で一番話されている英語のひとつだよ。', hello: "Hi, I'm Priya from Bengaluru.",
    color: '#ff5d8f', skin: '#b9825a', hair: '#1a1410', hairStyle: 'long', outfit: '#7b2d5b', eyes: 'open', catchphrase: ['Superb! Keep going!', '最高！その調子！'], extra: 'earring' },
  { id: 'weiling', name: 'ウェイリン', lang: 'en', city: 'シンガポール', accent: 'シンガポール英語', kind: 'official', age: 30, strength: 2, linking: 3, voices: ['en-SG', 'ms-MY', 'en-GB'],
    intro: '屋台めぐりが趣味の会計士。語尾の「lah」に注目！', hello: "Hi, I'm Wei Ling from Singapore.",
    color: '#ff7a45', skin: '#f1cfae', hair: '#191919', hairStyle: 'bun', outfit: '#f7c59f', eyes: 'smile', catchphrase: ['Can one! You can do it!', 'できるできる！'] },
  // ---- 英語: 英語が母語ではない話し手 ----
  { id: 'mei', name: 'メイ', lang: 'en', city: '上海', accent: '中国語訛りの英語', kind: 'second', age: 20, strength: 2, linking: 1, voices: ['zh-CN', 'zh-TW', 'zh-HK'],
    intro: '貿易会社のマネージャー。英語は仕事の道具！', hello: "Hello, I'm Mei from Shanghai.",
    color: '#e5484d', skin: '#f3d2b5', hair: '#111111', hairStyle: 'bob', outfit: '#ffffff', eyes: 'open', catchphrase: ['Jiayou! Keep going!', 'がんばれ！'] },
  { id: 'minjun', name: 'ミンジュン', lang: 'en', city: 'ソウル', accent: '韓国語訛りの英語', kind: 'second', age: 20, strength: 2, linking: 1, voices: ['ko-KR'],
    intro: 'ゲーム会社のデザイナー。海外の同僚と毎日英語。', hello: "Hi, I'm Minjun from Seoul.",
    color: '#3fb6c6', skin: '#f2d3b6', hair: '#2a2a2a', hairStyle: 'short', outfit: '#2b2d42', eyes: 'smile', catchphrase: ['Daebak! Amazing!', 'すごい！'], extra: 'glasses' },
  { id: 'carlos', name: 'カルロス', lang: 'en', city: 'メキシコシティ', accent: 'スペイン語訛りの英語', kind: 'second', age: 30, strength: 2, linking: 2, voices: ['es-MX', 'es-US', 'es-ES'],
    intro: '料理人。英語とスペイン語、両方教えられるよ。', hello: "Hello! I'm Carlos from Mexico City.",
    color: '#f2a20c', skin: '#c99068', hair: '#2b1b10', hairStyle: 'curly', outfit: '#e85d04', eyes: 'open', catchphrase: ['¡Bravo! Great job!', 'ブラボー！'] },
  { id: 'camille', name: 'カミーユ', lang: 'en', city: 'パリ', accent: 'フランス語訛りの英語', kind: 'second', age: 30, strength: 2, linking: 2, voices: ['fr-FR', 'fr-CA'],
    intro: '建築を学ぶ学生。h を発音しないのはご愛嬌。', hello: "Hello, I'm Camille from Paris.",
    color: '#5b6cff', skin: '#f5d6c0', hair: '#5a3a22', hairStyle: 'bun', outfit: '#a3c4f3', eyes: 'open', catchphrase: ['Magnifique! Very good!', '素敵！'] },
  { id: 'lukas', name: 'ルーカス', lang: 'en', city: 'ベルリン', accent: 'ドイツ語訛りの英語', kind: 'second', age: 40, strength: 1, linking: 1, voices: ['de-DE', 'de-AT'],
    intro: '自転車で通勤するエンジニア。はっきり話すタイプ。', hello: "Hello, I'm Lukas from Berlin.",
    color: '#2f9e44', skin: '#f6d8c2', hair: '#d9b36c', hairStyle: 'short', outfit: '#386641', eyes: 'open', catchphrase: ['Sehr gut! Very good!', 'とても良い！'] },
  { id: 'linh', name: 'リン', lang: 'en', city: 'ハノイ', accent: 'ベトナム語訛りの英語', kind: 'second', age: 20, strength: 2, linking: 1, voices: ['vi-VN'],
    intro: 'ツアーガイド。毎日いろんな国の人と英語で話すよ。', hello: "Hi, I'm Linh from Hanoi.",
    color: '#12b886', skin: '#eac6a4', hair: '#151515', hairStyle: 'long', outfit: '#f6bd60', eyes: 'smile', catchphrase: ['Good job! Keep it up!', 'いいね！続けよう！'] },
  { id: 'omar', name: 'オマル', lang: 'en', city: 'ドバイ', accent: 'アラビア語訛りの英語', kind: 'second', age: 40, strength: 2, linking: 2, voices: ['ar-SA', 'ar-AE', 'ar-EG'],
    intro: '空港で働く整備士。世界中の英語を聞き分けるプロ。', hello: "Hello, I'm Omar from Dubai.",
    color: '#d9480f', skin: '#c08a62', hair: '#1b1b1b', hairStyle: 'curly', outfit: '#264653', eyes: 'open', catchphrase: ['Excellent! Well done!', '見事！'] },
  { id: 'ana', name: 'アナ', lang: 'en', city: 'サンパウロ', accent: 'ポルトガル語訛りの英語', kind: 'second', age: 20, strength: 2, linking: 2, voices: ['pt-BR', 'pt-PT'],
    intro: 'ダンス講師。リズムで覚えるのが得意！', hello: "Hi! I'm Ana from São Paulo.",
    color: '#f06595', skin: '#b67b55', hair: '#2a160c', hairStyle: 'curly', outfit: '#ffcad4', eyes: 'open', catchphrase: ['Wow, beautiful!', 'わあ、きれい！'], extra: 'earring' },
  { id: 'dewi', name: 'デウィ', lang: 'en', city: 'ジャカルタ', accent: 'インドネシア語訛りの英語', kind: 'second', age: 30, strength: 2, linking: 1, voices: ['id-ID'],
    intro: '看護師。インドネシア語も教えられるよ。', hello: "Hello, I'm Dewi from Jakarta.",
    color: '#ae3ec9', skin: '#c99a72', hair: '#141414', hairStyle: 'wrap', outfit: '#ffffff', eyes: 'smile', catchphrase: ['Bagus! Very good!', 'いいね！'] },
  // ---- 英語: 英語が公用語の国 ----
  { id: 'tunde', name: 'トゥンデ', lang: 'en', city: 'ラゴス（ナイジェリア）', accent: 'ナイジェリア英語', kind: 'official', age: 40, strength: 3, linking: 2, voices: ['en-NG', 'en-GB'],
    intro: '中学校の数学の先生。ナイジェリアでは英語が共通語。リズムが独特だよ。', hello: "Good morning o! I'm Tunde from Lagos. How now?",
    color: '#2b8a3e', skin: '#6b4430', hair: '#0e0a08', hairStyle: 'short', outfit: '#e9ecef', eyes: 'smile', catchphrase: ['Well done o! You try!', 'よくやった！がんばったね！'], extra: 'glasses' },
  { id: 'wanjiru', name: 'ワンジル', lang: 'en', city: 'ナイロビ（ケニア）', accent: 'ケニア英語', kind: 'official', age: 30, strength: 2, linking: 1, voices: ['en-KE', 'sw-KE', 'en-GB'],
    intro: '動物病院の獣医。1音ずつはっきり話すから、聞き取りやすいよ。', hello: "Hello! I'm Wanjiru from Nairobi. Karibu, you are welcome!",
    color: '#f08c00', skin: '#5e3b28', hair: '#0f0b09', hairStyle: 'curly', outfit: '#1864ab', eyes: 'open', catchphrase: ['Sawa sawa! Very good!', 'いいね、ばっちり！'] },
  { id: 'thabo', name: 'タボ', lang: 'en', city: 'ヨハネスブルグ（南アフリカ）', accent: '南アフリカ英語', kind: 'official', age: 20, strength: 2, linking: 3, voices: ['en-ZA', 'en-GB'],
    intro: '音楽プロデューサー。英語のほかに3つの言葉を話すよ。', hello: "Howzit! I'm Thabo from Joburg. Lekker to meet you!",
    color: '#9c36b5', skin: '#7a4b32', hair: '#100c0a', hairStyle: 'short', outfit: '#ffd43b', eyes: 'smile', catchphrase: ['Sharp sharp! Nice one!', 'いいね！'], extra: 'cap' },
  { id: 'joy', name: 'ジョイ', lang: 'en', city: 'セブ（フィリピン）', accent: 'フィリピン英語', kind: 'official', age: 30, strength: 2, linking: 2, voices: ['en-PH', 'fil-PH', 'en-US'],
    intro: '高校の英語の先生。フィリピンでは授業も英語。日本人の生徒も多いよ。', hello: "Hi po! I'm Joy from Cebu. Nice to meet you!",
    color: '#e64980', skin: '#c68d64', hair: '#141010', hairStyle: 'long', outfit: '#ffffff', eyes: 'smile', catchphrase: ['Galing! Very good!', 'すごい、上手！'] },
  { id: 'kofi', name: 'コフィ', lang: 'en', city: 'アクラ（ガーナ）', accent: 'ガーナ英語', kind: 'official', age: 60, strength: 3, linking: 1, voices: ['en-GH', 'en-NG', 'en-GB'],
    intro: '元・郵便局長。ゆっくり、ていねいなイギリス寄りの英語を話すよ。', hello: "Good afternoon, my friend. I am Kofi, from Accra. You are most welcome.",
    color: '#5c940d', skin: '#5a3826', hair: '#b8b8b8', hairStyle: 'short', outfit: '#495057', eyes: 'open', catchphrase: ['Ayekoo! Well done!', 'お見事！'], extra: 'glasses' },
  { id: 'shanice', name: 'シャニース', lang: 'en', city: 'キングストン（ジャマイカ）', accent: 'ジャマイカ英語', kind: 'official', age: 20, strength: 3, linking: 3, voices: ['en-JM', 'en-GB'],
    intro: '建築を学ぶ大学生。友だちとはもっと速く話すけど、今日は少しゆっくりね。', hello: "Wah gwaan! I'm Shanice from Kingston. Nice fi meet yuh!",
    color: '#fab005', skin: '#6e4530', hair: '#0f0b09', hairStyle: 'curly', outfit: '#2b8a3e', eyes: 'smile', catchphrase: ['Big up yuhself! Great job!', 'すごいよ、自分をほめて！'], extra: 'earring' },
  { id: 'ayesha', name: 'アイシャ', lang: 'en', city: 'ラホール（パキスタン）', accent: 'パキスタン英語', kind: 'official', age: 50, strength: 2, linking: 2, voices: ['en-PK', 'ur-PK', 'en-IN'],
    intro: '銀行員。仕事のメールも会議も英語。r の音をしっかり巻くよ。', hello: "Hello! I'm Ayesha from Lahore. Very nice to meet you.",
    color: '#0b7285', skin: '#c08a62', hair: '#1a1210', hairStyle: 'long', outfit: '#d0bfff', eyes: 'open', catchphrase: ['Shabash! Very good!', 'よくやったね！'] },
  // ---- 英語: 母語の英語（地域と年代のちがい） ----
  { id: 'darlene', name: 'ダーリーン', lang: 'en', city: 'アラバマ州モービル（アメリカ南部）', accent: 'アメリカ南部英語', kind: 'native', age: 70, strength: 3, linking: 2, voices: ['en-US'],
    intro: '元・図書館司書。母音をのばす南部の話し方。孫にも「ゆっくりね」と言われるの。', hello: "Hey y'all! I'm Darlene from Mobile, Alabama. Thank you kindly for comin' by.",
    color: '#d6336c', skin: '#f3d6c4', hair: '#d8d8d8', hairStyle: 'bob', outfit: '#a5d8ff', eyes: 'smile', catchphrase: ["Well, I'll be! Good job, sugar!", 'まあ、すごい！よくできたね！'], extra: 'glasses' },
  { id: 'marcus', name: 'マーカス', lang: 'en', city: 'ニューヨーク', accent: 'ニューヨーク英語（若者）', kind: 'native', age: 20, strength: 2, linking: 3, voices: ['en-US'],
    intro: 'ブルックリンのバリスタ。早口で、gonna・wanna はあたりまえ。', hello: "Yo, what's up? I'm Marcus. Wanna grab a coffee?",
    color: '#364fc7', skin: '#7c4f36', hair: '#0f0b09', hairStyle: 'short', outfit: '#ff922b', eyes: 'smile', catchphrase: ["Let's go! You killed it!", 'やったね！最高だった！'], extra: 'cap' },
  { id: 'chloe', name: 'クロエ', lang: 'en', city: 'トロント（カナダ）', accent: 'カナダ英語', kind: 'native', age: 30, strength: 1, linking: 2, voices: ['en-CA', 'en-US'],
    intro: 'アイスホッケーの実況アナウンサー。はっきり話すから、最初の母語話者におすすめ。', hello: "Hi there! I'm Chloe from Toronto. Nice to meet you, eh?",
    color: '#e03131', skin: '#f6d8c2', hair: '#8a5a2b', hairStyle: 'long', outfit: '#f1f3f5', eyes: 'open', catchphrase: ['Way to go!', 'その調子！'] },
  { id: 'margaret', name: 'マーガレット', lang: 'en', city: 'オックスフォード（イギリス）', accent: 'イギリス英語（年配・ていねい）', kind: 'native', age: 70, strength: 1, linking: 1, voices: ['en-GB'],
    intro: '元・高校の歴史の先生。一語一語ていねいに話す、昔ながらの話し方よ。', hello: "Good afternoon. I'm Margaret, from Oxford. How do you do?",
    color: '#7048e8', skin: '#f5dccb', hair: '#e0e0e0', hairStyle: 'bun', outfit: '#5f3dc4', eyes: 'open', catchphrase: ['Splendid! Well done.', 'すばらしい、お見事。'], extra: 'glasses' },
  { id: 'ryan', name: 'ライアン', lang: 'en', city: 'ニューカッスル（イングランド北東部）', accent: 'ニューカッスル英語', kind: 'native', age: 20, strength: 3, linking: 3, voices: ['en-GB'],
    intro: 'サッカークラブの職員。地元の友だちと話すと、ロンドンの人も聞き返すくらい。', hello: "Alreet! I'm Ryan from Newcastle. Howay, let's have a chat!",
    color: '#1c1c1c', skin: '#f1c9ad', hair: '#6b4a2b', hairStyle: 'spiky', outfit: '#ced4da', eyes: 'smile', catchphrase: ['Canny good, that!', 'めっちゃいいね！'] },
  { id: 'callum', name: 'カラム', lang: 'en', city: 'グラスゴー（スコットランド）', accent: 'スコットランド英語', kind: 'native', age: 50, strength: 3, linking: 3, voices: ['en-GB'], pitch: 0.9,
    intro: '造船所のエンジニア。r を巻いて、母音が短い。慣れればあったかい英語だよ。', hello: "Aye, hello there! I'm Callum fae Glasgow. Nice tae meet ye.",
    color: '#1971c2', skin: '#f2cdb4', hair: '#b5532a', hairStyle: 'short', outfit: '#2f9e44', eyes: 'open', catchphrase: ["That's pure brilliant, so it is!", '本当にすばらしい！'], extra: 'freckles' },
  { id: 'siobhan', name: 'シボーン', lang: 'en', city: 'コーク（アイルランド）', accent: 'アイルランド英語', kind: 'native', age: 60, strength: 3, linking: 2, voices: ['en-IE', 'en-GB'],
    intro: '町の本屋さん。歌うように上がり下がりする話し方。お茶でも飲みながら話そう。', hello: "Hiya! I'm Siobhan from Cork. Ah sure, come in and sit down.",
    color: '#2f9e44', skin: '#f5d6c6', hair: '#c9c9c9', hairStyle: 'curly', outfit: '#862e9c', eyes: 'smile', catchphrase: ["Ah, that's grand! Well done!", 'うん、上出来！'] },
  { id: 'liam', name: 'リアム', lang: 'en', city: 'シドニー（オーストラリア）', accent: 'オーストラリア英語（若者）', kind: 'native', age: 20, strength: 2, linking: 3, voices: ['en-AU'],
    intro: 'ライフセーバー。語尾が上がって、言葉を短くするのがオーストラリア流。', hello: "G'day! I'm Liam from Sydney. How ya goin'?",
    color: '#0ca678', skin: '#e8b893', hair: '#e0b04a', hairStyle: 'spiky', outfit: '#ffd43b', eyes: 'smile', catchphrase: ['Good on ya, mate!', 'よくやったな！'] },
  { id: 'graham', name: 'グレアム', lang: 'en', city: 'クイーンズランド州の田舎町（オーストラリア）', accent: 'オーストラリア英語（年配・地方）', kind: 'native', age: 60, strength: 3, linking: 2, voices: ['en-AU'], pitch: 0.88,
    intro: '退職した小学校の校長先生。母音が広くて、のんびり話すよ。', hello: "G'day, mate. I'm Graham. Reckon we'll have a good yarn, eh?",
    color: '#a0522d', skin: '#e9b48f', hair: '#d0d0d0', hairStyle: 'short', outfit: '#74b816', eyes: 'open', catchphrase: ['Fair dinkum, well done!', '本当に、お見事！'], extra: 'cap' },
  { id: 'aroha', name: 'アロハ', lang: 'en', city: 'オークランド（ニュージーランド）', accent: 'ニュージーランド英語', kind: 'native', age: 30, strength: 2, linking: 2, voices: ['en-NZ', 'en-AU'],
    intro: '海の生き物の研究者。i の音が「ウ」に近く聞こえるのがニュージーランドの特徴。', hello: "Kia ora! I'm Aroha from Auckland. Sweet as, let's practise!",
    color: '#1098ad', skin: '#b07b55', hair: '#1a1410', hairStyle: 'long', outfit: '#ffffff', eyes: 'smile', catchphrase: ['Choice! Ka pai!', 'いいね、最高！'] },
  // ---- スペイン語 ----
  { id: 'lucia', name: 'ルシア', lang: 'es', city: 'マドリード', accent: 'スペインのスペイン語', kind: 'native', voices: ['es-ES'],
    intro: '美術館のガイド。ゆっくり、はっきり話すね。', hello: '¡Hola! Soy Lucía, de Madrid.',
    color: '#fa5252', skin: '#f1cba9', hair: '#3b2414', hairStyle: 'long', outfit: '#283618', eyes: 'open', catchphrase: ['¡Muy bien! Very good!', 'とても上手！'], starter: true },
  { id: 'diego', name: 'ディエゴ', lang: 'es', city: 'メキシコシティ', accent: 'メキシコのスペイン語', kind: 'native', voices: ['es-MX', 'es-US', 'es-ES'],
    intro: 'サッカー好きの大学生。中南米の発音はこっち！', hello: '¡Hola! Soy Diego, de la Ciudad de México.',
    color: '#40c057', skin: '#c99068', hair: '#1d130c', hairStyle: 'short', outfit: '#023e8a', eyes: 'open', catchphrase: ['¡Excelente! Excellent!', '最高！'], extra: 'cap' },
  // ---- インドネシア語 ----
  { id: 'putri', name: 'プトリ', lang: 'id', city: 'ジャカルタ', accent: 'ジャカルタのインドネシア語', kind: 'native', voices: ['id-ID'],
    intro: 'カフェを経営中。インドネシア語は発音がやさしいよ。', hello: 'Halo! Saya Putri dari Jakarta.',
    color: '#f59f00', skin: '#c99a72', hair: '#121212', hairStyle: 'long', outfit: '#ffffff', eyes: 'smile', catchphrase: ['Bagus sekali! Very nice!', 'とってもいい！'], starter: true },
  { id: 'budi', name: 'ブディ', lang: 'id', city: 'バリ', accent: 'バリのインドネシア語', kind: 'native', voices: ['id-ID'], rate: 0.9, pitch: 0.85,
    intro: 'サーフィンの先生。のんびり話すよ。', hello: 'Halo! Saya Budi dari Bali.',
    color: '#1c7ed6', skin: '#b88358', hair: '#151515', hairStyle: 'short', outfit: '#2a9d8f', eyes: 'smile', catchphrase: ['Santai! Take it easy, you are doing great!', 'のんびりいこう、いい感じ！'] },
  // ---- 中国語 ----
  { id: 'xiaoyu', name: 'シャオユー', lang: 'zh', city: '成都', accent: '標準中国語（普通话）', kind: 'native', voices: ['zh-CN', 'zh-TW'],
    intro: 'ゲーム会社のプログラマー。漢字が読める日本人は有利だよ！', hello: '你好！我是小雨，来自成都。',
    color: '#e8590c', skin: '#f3d2b3', hair: '#1a1410', hairStyle: 'bob', outfit: '#364fc7', eyes: 'open', catchphrase: ['很好！Very good!', 'すごくいい！'], starter: true },
  // ---- ヒンディー語 ----
  { id: 'arjun', name: 'アルジュン', lang: 'hi', city: 'ジャイプル', accent: 'ヒンディー語', kind: 'native', voices: ['hi-IN'],
    intro: '写真家。語順は日本語と同じだから、思ったより話しやすいよ。', hello: 'नमस्ते! मैं अर्जुन हूँ, जयपुर से।',
    color: '#c2255c', skin: '#a8774f', hair: '#120d0a', hairStyle: 'short', outfit: '#f8f9fa', eyes: 'smile', catchphrase: ['बहुत बढ़िया! Very good!', 'とってもいい！'], extra: 'glasses', starter: true },
  // ---- フランス語 ----
  { id: 'theo', name: 'テオ', lang: 'fr', city: 'リヨン', accent: 'フランスのフランス語', kind: 'native', voices: ['fr-FR', 'fr-CA'],
    intro: '自転車の整備士。英語の単語の多くはフランス語から来てるんだ。', hello: 'Salut ! Je suis Théo, de Lyon.',
    color: '#1971c2', skin: '#f2cfb4', hair: '#5c3b1e', hairStyle: 'curly', outfit: '#495057', eyes: 'open', catchphrase: ['Super ! Great job!', '最高！'], starter: true },
  // ---- ベンガル語 ----
  { id: 'rumi', name: 'ルミ', lang: 'bn', city: 'ダッカ', accent: 'ベンガル語', kind: 'native', voices: ['bn-BD', 'bn-IN'],
    intro: '小学校の先生。詩と歌が大好き。ゆっくり教えるね。', hello: 'হ্যালো! আমি রুমি, ঢাকা থেকে।',
    color: '#2f9e44', skin: '#9c6b47', hair: '#100c0a', hairStyle: 'long', outfit: '#fcc419', eyes: 'smile', catchphrase: ['খুব ভালো! Very good!', 'とても上手！'], starter: true },
  // ---- ポルトガル語 ----
  { id: 'rafael', name: 'ラファエル', lang: 'pt', city: 'サルヴァドール', accent: 'ブラジルのポルトガル語', kind: 'native', voices: ['pt-BR', 'pt-PT'],
    intro: 'アプリ開発者。日系の友だちが多くて、日本が大好き。', hello: 'Oi! Eu sou o Rafael, de Salvador.',
    color: '#0ca678', skin: '#8d5a3b', hair: '#0f0b08', hairStyle: 'short', outfit: '#ffd43b', eyes: 'open', catchphrase: ['Muito bem! Very good!', 'すごくいい！'], starter: true },
  // ---- ドイツ語 ----
  { id: 'lena', name: 'レナ', lang: 'de', city: 'ハンブルク', accent: 'ドイツのドイツ語', kind: 'native', voices: ['de-DE', 'de-AT'],
    intro: '港で働く通訳。ドイツ語は英語の兄弟だよ。', hello: 'Hallo! Ich bin Lena aus Hamburg.',
    color: '#7048e8', skin: '#f5d6c0', hair: '#d9a441', hairStyle: 'bun', outfit: '#1d3557', eyes: 'open', catchphrase: ['Sehr gut! Very good!', 'とてもいい！'], starter: true },
  // ---- 韓国語 ----
  { id: 'jiwoo', name: 'ジウ', lang: 'ko', city: '釜山', accent: '韓国語', kind: 'native', voices: ['ko-KR'],
    intro: '水族館の飼育員。語順も助詞も日本語とそっくりだよ。', hello: '안녕하세요! 저는 지우예요. 부산에서 왔어요.',
    color: '#15aabf', skin: '#f4d4b8', hair: '#221a14', hairStyle: 'short', outfit: '#e64980', eyes: 'smile', catchphrase: ['잘했어요! Good job!', 'よくできました！'], starter: true },
  // ---- ミャンマー語 ----
  { id: 'thiri', name: 'ティリ', lang: 'my', city: 'ヤンゴン', accent: 'ミャンマー語', kind: 'native', voices: ['my-MM'],
    intro: '薬剤師。語順は日本語と同じ。文字はゆっくり覚えよう。', hello: 'မင်္ဂလာပါ။ ကျွန်မ သီရိ ပါ။',
    color: '#d6336c', skin: '#c08a62', hair: '#130e0b', hairStyle: 'bun', outfit: '#74c0fc', eyes: 'open', catchphrase: ['တော်တယ်! Very good!', '上手！'], extra: 'earring', starter: true },
];

export const CHARACTER_BY_ID = Object.fromEntries(CHARACTERS.map((c) => [c.id, c]));

export const STARTER_IDS = CHARACTERS.filter((c) => c.starter).map((c) => c.id);

export const DEFAULT_PARTNER = { en: 'kanako', es: 'lucia', id: 'putri', zh: 'xiaoyu', hi: 'arjun', fr: 'theo', bn: 'rumi', pt: 'rafael', de: 'lena', ko: 'jiwoo', my: 'thiri' };

export const KIND_LABELS = {
  katakana: 'はじめの一歩（カタカナ・日本語英語）',
  official: '英語が公用語の国の英語',
  native: '母語の英語（地域と年代のちがい）',
  second: '第二言語の英語',
};

/** 聞き取りの難しさ（訛りの強さ＋音のつながり）。2がいちばんやさしく、6がいちばん手ごわい */
export const listeningLevel = (ch) => (ch.strength || 1) + (ch.linking || 1);

/** 読み上げ速度。指定があればそれ、なければ音のつながりの強さから（強いほど速い） */
export function speechRate(ch) {
  if (typeof ch.rate === 'number') return ch.rate;
  return { 1: 0.9, 2: 1, 3: 1.12 }[ch.linking] || 1;
}

/** 声の高さ。指定がなければ、60代以上は少し低め */
export function speechPitch(ch) {
  if (typeof ch.pitch === 'number') return ch.pitch;
  return ch.age >= 60 ? 0.92 : 1;
}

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
