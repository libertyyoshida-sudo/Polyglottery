// 会話のコア99フレーズ（モック用・未監修）。
// 対象: 中学から英語を学び、読み書き・文法・試験は得意だが会話はしてこなかった日本人。
// 方針:
//  - 学校で習った文法（be動詞・一般動詞・疑問詞・can・過去形…）をそのまま使う文だけにする。新しい文法は増やさない
//  - 単語ではなく「音のかたまり（チャンク）」で覚える。chunks の区切りごとに音がつながる
//  - 質問と答えを組（replies）にして、会話のキャッチボールで練習する
//  - 意味IDは全言語共通。英語で覚えた99の「言いたいこと」を、そのまま他の言語に広げる
//
// 行の形: [id, ステージ, 日本語, 英語, チャンク('|'区切り), 実際の音（カタカナ目安）, 音のコツ, 学校で習った文法, 答えの組, スペイン語, インドネシア語]

import { TL } from './tl/index.js';

export const STAGES = [
  { n: 1, title: 'あいさつ・あいづち・困ったとき', goal: '会話を始めて、止まらずに続ける' },
  { n: 2, title: '基本動詞で自分のことを言う', goal: 'be・like・have・want・go・can で自己紹介' },
  { n: 3, title: '疑問文で相手に聞く', goal: 'Do you / What / Where / How で質問する' },
  { n: 4, title: 'お願い・誘う・答える', goal: 'Can I / Could you / Let\'s で頼む・誘う' },
  { n: 5, title: '会話をつなぐ・広げる', goal: 'あいづちと感想でキャッチボールを続ける' },
];

const ROWS = [
  // ---- ステージ1: あいさつ・あいづち・困ったとき ----
  ['hello', 1, 'やあ、元気？', 'Hi! How are you?', 'Hi!|How are you?', 'ハイ！ ハワユ？', 'How are you は3語で1つの音「ハワユ」', '疑問詞 How（中1）', ['fine'], '¡Hola! ¿Cómo estás?', 'Halo! Apa kabar?'],
  ['fine', 1, '元気だよ。あなたは？', "I'm good. And you?", "I'm good.|And you?", 'アイム グッ。 アンジュー？', 'And you は「アンジュー」とつながる', 'be動詞（中1）', [], 'Bien. ¿Y tú?', 'Baik. Kamu?'],
  ['thanks', 1, 'ありがとう。', 'Thank you.', 'Thank you.', 'センキュー', 'th は舌先を軽くかむ', '決まり文句', ['welcome'], 'Gracias.', 'Terima kasih.'],
  ['welcome', 1, 'どういたしまして。', "You're welcome.", "You're|welcome.", 'ヨア ウェルカム', '', '決まり文句', [], 'De nada.', 'Sama-sama.'],
  ['sorry', 1, 'ごめんなさい。', "I'm sorry.", "I'm sorry.", 'アイム ソーリー', '', 'be動詞（中1）', ['no-problem'], 'Lo siento.', 'Maaf.'],
  ['no-problem', 1, '大丈夫だよ。', 'No problem.', 'No problem.', 'ノウ プロブレム', '', '決まり文句', [], 'No pasa nada.', 'Tidak apa-apa.'],
  ['excuse', 1, 'すみません（呼びかけ）。', 'Excuse me.', 'Excuse me.', 'スキューズミー', '最初の Ex はほとんど聞こえない', '決まり文句', [], 'Perdón.', 'Permisi.'],
  ['yes-please', 1, 'はい、お願いします。', 'Yes, please.', 'Yes, please.', 'イエス プリーズ', '', '決まり文句', [], 'Sí, por favor.', 'Ya, mau.'],
  ['no-thanks', 1, 'いいえ、結構です。', 'No, thank you.', 'No,|thank you.', 'ノウ センキュー', '', '決まり文句', [], 'No, gracias.', 'Tidak, terima kasih.'],
  ['really', 1, '本当？', 'Really?', 'Really?', 'リアリー？', '語尾を上げるだけで質問になる', '決まり文句', [], '¿En serio?', 'Serius?'],
  ['i-see', 1, 'なるほど。', 'I see.', 'I see.', 'アイ スィー', '聞いているよ、の合図。たくさん使ってOK', '一般動詞（中1）', [], 'Ya veo.', 'Oh, begitu.'],
  ['me-too', 1, '私も。', 'Me too.', 'Me too.', 'ミー トゥー', '', '決まり文句', [], 'Yo también.', 'Saya juga.'],
  ['dont-understand', 1, 'わかりません。', "I don't understand.", "I don't|understand.", 'アイドン アンダスタン', "don't の t、understand の d はほぼ消える", '否定文（中1）', [], 'No entiendo.', 'Saya tidak mengerti.'],
  ['say-again', 1, 'もう一度言ってくれますか？', 'Could you say that again?', 'Could you|say that|again?', 'クッジュー セイザッ アゲン？', 'Could you は「クッジュー」。d と y が混ざる', 'Could you〜（丁寧な依頼）', [], '¿Puede repetirlo?', 'Bisa diulang?'],
  ['slowly', 1, 'ゆっくり話してくれますか？', 'Could you speak slowly?', 'Could you|speak slowly?', 'クッジュー スピーク スロウリー？', '', 'Could you〜（丁寧な依頼）', [], '¿Puede hablar más despacio?', 'Bisa bicara pelan-pelan?'],
  ['what-mean', 1, 'どういう意味？', 'What do you mean?', 'What do you|mean?', 'ワダユ ミーン？', 'What do you は「ワダユ」の1つの音', '疑問詞 What（中1）', [], '¿Qué quieres decir?', 'Maksudnya apa?'],
  ['how-say', 1, 'これは英語で何て言うの？', 'How do you say this in English?', 'How do you|say this|in English?', 'ハウダユ セイディス イニングリッシュ？', 'in English は「イニングリッシュ」とつながる', '疑問詞 How（中1）', [], '¿Cómo se dice esto en español?', 'Apa bahasa Indonesianya?'],
  ['good-morning', 1, 'おはよう。', 'Good morning!', 'Good morning!', 'グッモーニン！', 'Good の d と morning の g は消える', '決まり文句', ['good-morning'], '¡Buenos días!', 'Selamat pagi!'],
  ['see-you', 1, 'またね。', 'See you later!', 'See you|later!', 'シーユー レイラー！', 'later の t は軽いラ行の音（アメリカ）', '決まり文句', ['take-care'], '¡Hasta luego!', 'Sampai nanti!'],
  ['nice-meet', 1, 'はじめまして。', 'Nice to meet you.', 'Nice to|meet you.', 'ナイストゥ ミーチュー', 'meet you は「ミーチュー」', '不定詞（中2）', ['nice-meet'], 'Mucho gusto.', 'Senang berkenalan.'],

  // ---- ステージ2: 基本動詞で自分のことを言う ----
  ['my-name', 2, '私はケンです。', "I'm Ken.", "I'm Ken.", 'アイム ケン', '', 'be動詞（中1）', [], 'Soy Ken.', 'Saya Ken.'],
  ['from-japan', 2, '日本出身です。', "I'm from Japan.", "I'm from|Japan.", 'アイム フロム ジャパン', '', 'be動詞（中1）', [], 'Soy de Japón.', 'Saya dari Jepang.'],
  ['live-in', 2, '東京に住んでいます。', 'I live in Tokyo.', 'I live in|Tokyo.', 'アイ リヴィン トーキョー', 'live in は「リヴィン」とつながる', '一般動詞（中1）', [], 'Vivo en Tokio.', 'Saya tinggal di Tokyo.'],
  ['work-at', 2, 'オフィスで働いています。', 'I work in an office.', 'I work in an|office.', 'アイ ワーキンナン オフィス', 'work in an は「ワーキンナン」と全部つながる', '一般動詞（中1）', [], 'Trabajo en una oficina.', 'Saya bekerja di kantor.'],
  ['student', 2, '学生です。', "I'm a student.", "I'm a|student.", 'アイマ ステューデン', "I'm a は「アイマ」", 'be動詞（中1）', [], 'Soy estudiante.', 'Saya pelajar.'],
  ['like-coffee', 2, 'コーヒーが好きです。', 'I like coffee.', 'I like|coffee.', 'アイ ライク コーフィー', '', '一般動詞（中1）', [], 'Me gusta el café.', 'Saya suka kopi.'],
  ['love-it', 2, 'それ大好き！', 'I love it!', 'I love it!', 'アイ ラヴィッ！', 'love it は「ラヴィッ」。最後の t は止めるだけ', '一般動詞（中1）', [], '¡Me encanta!', 'Saya suka sekali!'],
  ['dont-like', 2, 'それはあまり好きじゃない。', "I don't really like it.", "I don't|really|like it.", 'アイドン リアリー ライキッ', 'like it は「ライキッ」', '否定文（中1）', [], 'No me gusta mucho.', 'Saya kurang suka.'],
  ['have-question', 2, '質問があります。', 'I have a question.', 'I have a|question.', 'アイ ハヴァ クエスチョン', 'have a は「ハヴァ」', '一般動詞（中1）', [], 'Tengo una pregunta.', 'Saya punya pertanyaan.'],
  ['have-brother', 2, '兄弟が一人います。', 'I have a brother.', 'I have a|brother.', 'アイ ハヴァ ブラザー', '', '一般動詞（中1）', [], 'Tengo un hermano.', 'Saya punya satu saudara laki-laki.'],
  ['want-water', 2, '水がほしいです。', 'I want some water.', 'I want some|water.', 'アイ ウォンサム ウォーラー', 'want の t は消え、water の t は軽いラ行（アメリカ）', '一般動詞（中1）', [], 'Quiero agua.', 'Saya mau air.'],
  ['want-to-go', 2, '行きたいです。', 'I want to go.', 'I want to|go.', 'アイ ワナ ゴウ', 'want to は会話では「ワナ（wanna）」', '不定詞（中2）', [], 'Quiero ir.', 'Saya mau pergi.'],
  ['going-to', 2, '映画を見に行くつもりです。', "I'm going to see a movie.", "I'm going to|see a movie.", 'アイム ガナ スィーア ムーヴィー', 'going to は会話では「ガナ（gonna）」', 'be going to（中2）', [], 'Voy a ver una película.', 'Saya mau nonton film.'],
  ['can-speak', 2, '英語を少し話せます。', 'I can speak a little English.', 'I can speak a|little|English.', 'アイ キャン スピーカ リロ イングリッシュ', 'speak a は「スピーカ」、little は「リロ」に近い', '助動詞 can（中1）', [], 'Hablo un poco de español.', 'Saya bisa sedikit bahasa Indonesia.'],
  ['cant', 2, 'それはできません。', "I can't do it.", "I can't|do it.", 'アイ キャーン ドゥーイッ', "can't の t は消える。「キャーン」と長めに言うと can と区別できる", '助動詞 can（中1）', [], 'No puedo.', 'Saya tidak bisa.'],
  ['need-help', 2, '助けが必要です。', 'I need help.', 'I need|help.', 'アイ ニー ヘルプ', 'need の d はほぼ消える', '一般動詞（中1）', [], 'Necesito ayuda.', 'Saya perlu bantuan.'],
  ['think-so', 2, 'そう思います。', 'I think so.', 'I think so.', 'アイ スィンク ソウ', '', '一般動詞（中1）', [], 'Creo que sí.', 'Saya rasa begitu.'],
  ['dont-think', 2, 'そうは思わないな。', "I don't think so.", "I don't|think so.", 'アイドン スィンク ソウ', '', '否定文（中1）', [], 'Creo que no.', 'Saya rasa tidak.'],
  ['got-it', 2, 'わかった！（了解）', 'I got it.', 'I got it.', 'アイ ガリッ', 'got it は「ガリッ」（アメリカ）', '過去形（中1-2）', [], '¡Entendido!', 'Oke, saya paham.'],
  ['dont-know', 2, '知らないです。', "I don't know.", "I don't know.", 'アイ ドンノウ', '「ダノウ（dunno）」と聞こえることも', '否定文（中1）', [], 'No sé.', 'Saya tidak tahu.'],

  // ---- ステージ3: 疑問文で相手に聞く ----
  ['whats-name', 3, 'お名前は？', "What's your name?", "What's your|name?", 'ワッチャ ネイム？', "What's your は「ワッチャ」", '疑問詞 What（中1）', ['my-name'], '¿Cómo te llamas?', 'Siapa namamu?'],
  ['where-from', 3, 'どこの出身？', 'Where are you from?', 'Where are you|from?', 'ウェアラユ フロム？', 'Where are は「ウェアラ」', '疑問詞 Where（中1）', ['from-japan'], '¿De dónde eres?', 'Kamu dari mana?'],
  ['where-live', 3, 'どこに住んでるの？', 'Where do you live?', 'Where do you|live?', 'ウェアドゥユ リヴ？', '', '疑問詞 Where（中1）', ['live-in'], '¿Dónde vives?', 'Kamu tinggal di mana?'],
  ['what-do', 3, 'お仕事は何を？', 'What do you do?', 'What do you|do?', 'ワダユ ドゥー？', '仕事をたずねる定番の言い方', '疑問詞 What（中1）', ['work-at', 'student'], '¿A qué te dedicas?', 'Kamu kerja apa?'],
  ['do-you-like', 3, 'コーヒーは好き？', 'Do you like coffee?', 'Do you|like coffee?', 'ドゥユ ライク コーフィー？', 'Do you は弱く短く「ドゥユ」', '疑問文 Do you（中1）', ['like-coffee', 'dont-like'], '¿Te gusta el café?', 'Kamu suka kopi?'],
  ['what-music', 3, 'どんな音楽が好き？', 'What kind of music do you like?', 'What kind of|music|do you like?', 'ワッカインダ ミューズィック ドゥユ ライク？', 'kind of は「カインダ」', '疑問詞 What（中1）', ['love-it'], '¿Qué música te gusta?', 'Kamu suka musik apa?'],
  ['do-you-have', 3, 'ペン持ってる？', 'Do you have a pen?', 'Do you|have a pen?', 'ドゥユ ハヴァ ペン？', '', '疑問文 Do you（中1）', ['here-you-are'], '¿Tienes un bolígrafo?', 'Kamu punya pulpen?'],
  ['have-time', 3, '今、時間ある？', 'Do you have time now?', 'Do you have|time now?', 'ドゥユハヴ タイム ナウ？', '', '疑問文 Do you（中1）', ['sure', 'sorry-busy'], '¿Tienes tiempo ahora?', 'Kamu ada waktu sekarang?'],
  ['are-you-ok', 3, '大丈夫？', 'Are you OK?', 'Are you|OK?', 'アーユー オウケイ？', '', 'be動詞の疑問文（中1）', ['no-problem'], '¿Estás bien?', 'Kamu tidak apa-apa?'],
  ['is-this', 3, 'これ、あなたの？', 'Is this yours?', 'Is this|yours?', 'イズィス ヨアーズ？', 'Is this は「イズィス」', 'be動詞の疑問文（中1）', [], '¿Es tuyo?', 'Ini punyamu?'],
  ['what-this', 3, 'これは何？', "What's this?", "What's this?", 'ワッツ ディス？', '', '疑問詞 What（中1）', [], '¿Qué es esto?', 'Ini apa?'],
  ['where-station', 3, '駅はどこですか？', "Where's the station?", "Where's the|station?", 'ウェアズァ ステイション？', "Where's the は「ウェアズァ」", '疑問詞 Where（中1）', [], '¿Dónde está la estación?', 'Di mana stasiunnya?'],
  ['restroom', 3, 'トイレはどこですか？', "Where's the restroom?", "Where's the|restroom?", 'ウェアズァ レストルーム？', '', '疑問詞 Where（中1）', [], '¿Dónde está el baño?', 'Di mana toiletnya?'],
  ['how-much', 3, 'いくらですか？', 'How much is it?', 'How much|is it?', 'ハウマッチ イズィッ？', 'is it は「イズィッ」', '疑問詞 How much（中1）', [], '¿Cuánto cuesta?', 'Berapa harganya?'],
  ['what-time', 3, '今何時？', 'What time is it?', 'What time|is it?', 'ワッタイム イズィッ？', 'What time は t が1つになって「ワッタイム」', '疑問詞 What time（中1）', [], '¿Qué hora es?', 'Jam berapa sekarang?'],
  ['when-birthday', 3, '誕生日はいつ？', "When's your birthday?", "When's your|birthday?", 'ウェンズョア バースデイ？', '', '疑問詞 When（中1）', [], '¿Cuándo es tu cumpleaños?', 'Kapan ulang tahunmu?'],
  ['how-was', 3, '週末はどうだった？', 'How was your weekend?', 'How was your|weekend?', 'ハウワズョア ウィーケン？', 'weekend の d はほぼ消える', '過去形（中1-2）', ['it-was-great'], '¿Qué tal tu fin de semana?', 'Bagaimana akhir pekanmu?'],
  ['what-did', 3, '何をしたの？', 'What did you do?', 'What did you|do?', 'ワッディジュ ドゥー？', 'did you は「ディジュ」', '過去形の疑問文（中1-2）', [], '¿Qué hiciste?', 'Apa yang kamu lakukan?'],
  ['have-you-been', 3, '日本に来たことある？', 'Have you been to Japan?', 'Have you been|to Japan?', 'ハヴュ ビーン トゥ ジャパン？', 'Have you は「ハヴュ」', '現在完了（中3）', [], '¿Has estado en Japón?', 'Pernah ke Jepang?'],
  ['can-you', 3, '泳げる？', 'Can you swim?', 'Can you|swim?', 'キャニュー スウィム？', 'Can you は「キャニュー」', '助動詞 can の疑問文（中1）', [], '¿Sabes nadar?', 'Kamu bisa berenang?'],
  ['why', 3, 'どうして？', 'Why?', 'Why?', 'ワイ？', '', '疑問詞 Why（中2）', [], '¿Por qué?', 'Kenapa?'],
  ['how-about-you', 3, 'あなたは？', 'How about you?', 'How about|you?', 'ハウアバウチュー？', 'about you は「アバウチュー」', '決まり文句', ['me-too'], '¿Y tú?', 'Kalau kamu?'],
  ['which-one', 3, 'どっちがいい？', 'Which one do you want?', 'Which one|do you want?', 'ウィッチワン ドゥユ ウォン？', '', '疑問詞 Which（中1）', [], '¿Cuál quieres?', 'Mau yang mana?'],
  ['whats-wrong', 3, 'どうしたの？', "What's wrong?", "What's wrong?", 'ワッツ ロング？', '', '疑問詞 What（中1）', [], '¿Qué pasa?', 'Ada apa?'],
  ['recommend', 3, 'おすすめは何？', 'What do you recommend?', 'What do you|recommend?', 'ワダユ レコメン？', '', '疑問詞 What（中1）', [], '¿Qué me recomiendas?', 'Rekomendasinya apa?'],

  // ---- ステージ4: お願い・誘う・答える ----
  ['can-i-have', 4, 'これをもらえますか？', 'Can I have this one?', 'Can I|have this one?', 'キャナイ ハヴ ディスワン？', 'Can I は「キャナイ」', '助動詞 can（中1）', ['here-you-are'], '¿Me da este?', 'Boleh minta yang ini?'],
  ['id-like', 4, 'コーヒーをお願いします。', "I'd like a coffee, please.", "I'd like a|coffee,|please.", 'アイライカ コーフィー プリーズ', 'like a は「ライカ」', 'would like（中2）', [], 'Un café, por favor.', 'Saya pesan kopi satu.'],
  ['can-i-try', 4, '試着してもいい？', 'Can I try it on?', 'Can I|try it on?', 'キャナイ トライイロン？', 'try it on は「トライイロン」と全部つながる', '助動詞 can（中1）', ['go-ahead'], '¿Me lo puedo probar?', 'Boleh saya coba?'],
  ['can-sit', 4, 'ここに座ってもいい？', 'Can I sit here?', 'Can I|sit here?', 'キャナイ スィッ ヒア？', '', '助動詞 can（中1）', ['sure', 'go-ahead'], '¿Me puedo sentar aquí?', 'Boleh saya duduk di sini?'],
  ['help-me', 4, '手伝ってくれる？', 'Could you help me?', 'Could you|help me?', 'クッジュー ヘルプミー？', '', 'Could you〜（丁寧な依頼）', ['sure'], '¿Me puedes ayudar?', 'Bisa bantu saya?'],
  ['take-picture', 4, '写真を撮ってもらえますか？', 'Could you take a picture?', 'Could you|take a picture?', 'クッジュー テイカ ピクチャー？', 'take a は「テイカ」', 'Could you〜（丁寧な依頼）', ['sure'], '¿Puede sacarnos una foto?', 'Bisa tolong fotokan?'],
  ['lets-go', 4, '行こう！', "Let's go!", "Let's go!", 'レッツ ゴウ！', '', "Let's（中1）", ['sounds-good'], '¡Vamos!', 'Ayo pergi!'],
  ['lets-eat', 4, '何か食べよう。', "Let's get something to eat.", "Let's get|something|to eat.", 'レッツ ゲッサムスィン トゥイー', 'get something は「ゲッサムスィン」', "Let's（中1）", ['sounds-good'], 'Vamos a comer algo.', 'Ayo makan.'],
  ['how-about', 4, '明日はどう？', 'How about tomorrow?', 'How about|tomorrow?', 'ハウアバウ トゥモロウ？', 'about の t は止めるだけ', '決まり文句', ['sounds-good', 'sorry-busy'], '¿Qué tal mañana?', 'Bagaimana kalau besok?'],
  ['sure', 4, 'もちろん！', 'Sure!', 'Sure!', 'シュア！', '', '決まり文句', [], '¡Claro!', 'Tentu!'],
  ['sounds-good', 4, 'いいね！', 'Sounds good!', 'Sounds good!', 'サウンズ グッ！', '', '決まり文句', [], '¡Suena bien!', 'Oke, boleh!'],
  ['sorry-busy', 4, 'ごめん、今忙しい。', "Sorry, I'm busy now.", "Sorry,|I'm busy now.", 'ソーリー アイム ビズィ ナウ', '', 'be動詞（中1）', [], 'Lo siento, estoy ocupado.', 'Maaf, saya lagi sibuk.'],
  ['here-you-are', 4, 'はい、どうぞ。', 'Here you are.', 'Here you|are.', 'ヒアユー アー', '', '決まり文句', ['thanks'], 'Aquí tienes.', 'Ini.'],
  ['go-ahead', 4, 'どうぞ（ご自由に）。', 'Go ahead.', 'Go ahead.', 'ゴウアヘッ', 'Go ahead は「ゴウアヘッ」と1つの音', '決まり文句', ['thanks'], 'Adelante.', 'Silakan.'],
  ['just-moment', 4, 'ちょっと待って。', 'Just a moment.', 'Just a|moment.', 'ジャスタ モウメン', 'Just a は「ジャスタ」', '決まり文句', [], 'Un momento.', 'Sebentar.'],
  ['check-please', 4, 'お会計お願いします。', 'Check, please.', 'Check,|please.', 'チェック プリーズ', '', '決まり文句', [], 'La cuenta, por favor.', 'Minta bon, ya.'],
  ['take-this', 4, 'これにします。', "I'll take this one.", "I'll take|this one.", 'アイル テイク ディスワン', '', '未来 will（中2）', [], 'Me llevo este.', 'Saya ambil yang ini.'],
  ['delicious', 4, 'おいしい！', 'This is delicious!', 'This is|delicious!', 'ディスィズ デリシャス！', 'This is は「ディスィズ」', 'be動詞（中1）', [], '¡Está delicioso!', 'Enak sekali!'],
  ['call-me', 4, 'ケンって呼んでね。', 'Please call me Ken.', 'Please|call me Ken.', 'プリーズ コーミー ケン', 'call me は「コーミー」', '命令文（中1）', [], 'Llámame Ken.', 'Panggil saya Ken.'],
  ['talk-later', 4, 'また後で話そう。', "Let's talk later.", "Let's talk|later.", 'レッツ トーク レイラー', '', "Let's（中1）", ['see-you'], 'Hablamos luego.', 'Nanti kita ngobrol lagi.'],

  // ---- ステージ5: 会話をつなぐ・広げる ----
  ['it-was-great', 5, '最高だった！', 'It was great!', 'It was|great!', 'イッワズ グレイッ！', 'It was は「イッワズ」', '過去形（中1-2）', ['sounds-fun'], '¡Estuvo genial!', 'Seru sekali!'],
  ['sounds-fun', 5, '楽しそう！', 'That sounds fun!', 'That sounds|fun!', 'ザッサウンズ ファン！', 'That sounds は「ザッサウンズ」', '一般動詞（中1）', [], '¡Qué divertido!', 'Kedengarannya seru!'],
  ['thats-right', 5, 'その通り！', "That's right!", "That's right!", 'ザッツ ライッ！', '', 'be動詞（中1）', [], '¡Exacto!', 'Betul!'],
  ['i-mean', 5, 'つまり…', 'I mean...', 'I mean...', 'アイ ミーン…', '言い直すときの合図。考える時間も作れる', '一般動詞（中1）', [], 'O sea...', 'Maksud saya...'],
  ['let-me-think', 5, 'えーと、考えさせて。', 'Let me think.', 'Let me|think.', 'レッミー スィンク', 'Let me は「レッミー（lemme）」', '命令文（中1）', [], 'Déjame pensar.', 'Sebentar, saya pikir dulu.'],
  ['what-think', 5, 'どう思う？', 'What do you think?', 'What do you|think?', 'ワダユ スィンク？', '', '疑問詞 What（中1）', ['i-agree', 'dont-think'], '¿Qué piensas?', 'Menurutmu bagaimana?'],
  ['tell-me-more', 5, 'もっと聞かせて！', 'Tell me more!', 'Tell me|more!', 'テルミー モア！', '', '命令文（中1）', [], '¡Cuéntame más!', 'Cerita lagi, dong!'],
  ['sounds-like', 5, '楽しかったみたいだね。', 'Sounds like you had fun.', 'Sounds like|you had fun.', 'サウンズライク ユーハッ ファン', 'had の d は止めるだけ', '過去形（中1-2）', [], 'Parece que te divertiste.', 'Sepertinya kamu senang.'],
  ['no-way', 5, 'まさか！', 'No way!', 'No way!', 'ノウ ウェイ！', '', '決まり文句', [], '¡No me digas!', 'Masa?'],
  ['good-idea', 5, 'いい考えだね。', "That's a good idea.", "That's a|good idea.", 'ザッツァ グッダイディア', 'good idea は「グッダイディア」', 'be動詞（中1）', [], 'Buena idea.', 'Ide bagus.'],
  ['i-agree', 5, '賛成です。', 'I agree.', 'I agree.', 'アイ アグリー', '', '一般動詞（中1）', [], 'Estoy de acuerdo.', 'Saya setuju.'],
  ['by-the-way', 5, 'ところで…', 'By the way...', 'By the way...', 'バイザウェイ', '話題を変える合図', '決まり文句', [], 'Por cierto...', 'Ngomong-ngomong...'],
  ['nice-talking', 5, '話せて楽しかった。', 'Nice talking to you.', 'Nice talking|to you.', 'ナイス トーキン トゥユ', 'talking の g は消える', '動名詞（中2）', ['see-you'], 'Me encantó hablar contigo.', 'Senang ngobrol denganmu.'],
  ['take-care', 5, '気をつけてね。', 'Take care!', 'Take care!', 'テイケア！', 'k が2つ続くので1つにして「テイケア」', '命令文（中1）', [], '¡Cuídate!', 'Hati-hati, ya!'],
];

/**
 * @typedef {{ id: string, stage: number, order: number, ja: string, en: string, chunks: string[], sound: string, tip: string,
 *   grammar: string, replies: string[], es: string, id_: string }} Phrase
 */

/** @type {Phrase[]} */
export const PHRASES = ROWS.map((r, i) => ({
  id: r[0], stage: r[1], order: i, ja: r[2], en: r[3], chunks: r[4].split('|'), sound: r[5], tip: r[6], grammar: r[7], replies: r[8], es: r[9], id_: r[10],
}));

export const PHRASE_BY_ID = Object.fromEntries(PHRASES.map((p) => [p.id, p]));

/** 質問フレーズ → その質問をする組（答えから見た「相手の質問」） */
export const ASKED_BY = (() => {
  const m = {};
  for (const p of PHRASES) for (const r of p.replies) (m[r] ||= []).push(p.id);
  return m;
})();

/** 言語ごとの文。英語以外は意味IDを共有した訳（チャンク・音のメモは英語のみ） */
export function textOf(p, lang) {
  if (lang === 'en') return p.en;
  if (lang === 'es') return p.es;
  if (lang === 'id') return p.id_;
  return (TL[lang] && TL[lang].TEXT[p.id]) || p.en;
}

/**
 * うしろから積み上げ（バックビルドアップ）。最後のかたまりから1つずつ足していく。
 * 例: ['Can I', 'have this one?'] → ['have this one?', 'Can I have this one?']
 */
export function buildUp(chunks) {
  const out = [];
  for (let i = chunks.length - 1; i >= 0; i--) out.push(chunks.slice(i).join(' '));
  return out;
}

/**
 * 英語以外は単語を2つずつ後ろからまとめて、積み上げ用のかたまりにする。
 * 中国語のように単語の間にスペースがない言語は、読点・句点のあとで区切る。
 */
export function chunksOf(p, lang) {
  if (lang === 'en') return p.chunks;
  const text = textOf(p, lang);
  if (!text.includes(' ')) return text.split(/(?<=[，。？！、])/).filter(Boolean);
  const words = text.split(' ');
  const out = [];
  for (let end = words.length; end > 0; end -= 2) out.unshift(words.slice(Math.max(0, end - 2), end).join(' '));
  return out;
}

/** 音のつながりを見せる表記（かたまりの中のスペースを ‿ に） */
export function linked(chunk) {
  return chunk.replace(/ /g, '‿');
}
