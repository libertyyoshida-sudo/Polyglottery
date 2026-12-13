// AI会話お試しのモック用「台本」（純粋データ・純粋関数）。
// フェーズ1は外部通信をしないので、AIの返事はここに書いた台本から出す。
// 本番は、バックエンドがAIに同じ役割（やさしい英語で、短く、質問を1つ返す）を与えて、その場で返事を作る。
// 文は99フレーズと同じく、学校で習った文法の範囲にする。

/**
 * @typedef {{ en: string, ja: string, next: string }} Choice
 * @typedef {{ ai: [string, string], choices: Choice[], end?: boolean }} Node
 * @typedef {{ id: string, title: string, goal: string, start: string, nodes: Record<string, Node> }} Scenario
 */

/** @type {Scenario[]} */
export const SCENARIOS = [
  {
    id: 'weekend', title: '週末どうだった？', goal: '過去形で、したことを1つ言う', start: 'q1',
    nodes: {
      q1: { ai: ['Hi! How was your weekend?', 'やあ！週末はどうだった？'], choices: [
        { en: 'It was great!', ja: '最高だった！', next: 'great' },
        { en: 'It was OK.', ja: 'まあまあ。', next: 'ok' },
        { en: 'I was busy.', ja: '忙しかった。', next: 'busy' },
      ] },
      great: { ai: ['Nice! What did you do?', 'いいね！何をしたの？'], choices: [
        { en: 'I saw a movie.', ja: '映画を見たよ。', next: 'movie' },
        { en: 'I went shopping.', ja: '買い物に行ったよ。', next: 'shop' },
      ] },
      ok: { ai: ['I see. Did you do anything fun?', 'なるほど。何か楽しいことした？'], choices: [
        { en: 'I saw a movie.', ja: '映画を見たよ。', next: 'movie' },
        { en: 'Not really. I stayed home.', ja: 'あんまり。家にいたよ。', next: 'home' },
      ] },
      busy: { ai: ['Oh, that sounds tiring. Were you working?', 'それは疲れたね。仕事だったの？'], choices: [
        { en: 'Yes, I was.', ja: 'うん、そう。', next: 'home' },
        { en: 'No, I cleaned my room.', ja: 'ううん、部屋を掃除してた。', next: 'home' },
      ] },
      movie: { ai: ['Cool! Was it good?', 'いいね！おもしろかった？'], choices: [
        { en: 'Yes! I loved it.', ja: 'うん！すごくよかった。', next: 'end' },
        { en: 'It was so-so.', ja: 'まあまあだった。', next: 'end' },
      ] },
      shop: { ai: ['Fun! What did you buy?', '楽しそう！何を買ったの？'], choices: [
        { en: 'I bought a new bag.', ja: '新しいかばんを買ったよ。', next: 'end' },
        { en: 'Nothing. I just looked.', ja: '何も。見てただけ。', next: 'end' },
      ] },
      home: { ai: ['Sometimes a quiet weekend is nice. How about you next weekend?', '静かな週末もいいよね。次の週末は？'], choices: [
        { en: "I'm going to see my friends.", ja: '友だちに会うつもり。', next: 'end' },
        { en: "I don't know yet.", ja: 'まだわからない。', next: 'end' },
      ] },
      end: { ai: ['Sounds good! Nice talking to you.', 'いいね！話せて楽しかったよ。'], choices: [], end: true },
    },
  },
  {
    id: 'cafe', title: 'カフェで注文', goal: 'Can I / I\'d like で頼む', start: 'q1',
    nodes: {
      q1: { ai: ['Hi there! What can I get for you?', 'いらっしゃいませ！ご注文は？'], choices: [
        { en: "I'd like a coffee, please.", ja: 'コーヒーをお願いします。', next: 'size' },
        { en: 'What do you recommend?', ja: 'おすすめは何ですか？', next: 'rec' },
      ] },
      rec: { ai: ['Our iced tea is really popular today.', '今日はアイスティーがとても人気ですよ。'], choices: [
        { en: "OK, I'll take that.", ja: 'じゃあ、それにします。', next: 'size' },
        { en: "I'd like a coffee, please.", ja: 'コーヒーをお願いします。', next: 'size' },
      ] },
      size: { ai: ['Sure. Small or large?', 'かしこまりました。SとL、どちらにしますか？'], choices: [
        { en: 'Small, please.', ja: 'Sでお願いします。', next: 'here' },
        { en: 'Large, please.', ja: 'Lでお願いします。', next: 'here' },
      ] },
      here: { ai: ['For here or to go?', '店内ですか、お持ち帰りですか？'], choices: [
        { en: 'For here, please.', ja: '店内で。', next: 'end' },
        { en: 'To go, please.', ja: '持ち帰りで。', next: 'end' },
      ] },
      end: { ai: ["Great. That's four dollars. Have a nice day!", 'ありがとうございます。4ドルです。よい一日を！'], choices: [], end: true },
    },
  },
];

export const SCENARIO_BY_ID = Object.fromEntries(SCENARIOS.map((s) => [s.id, s]));

/** 台本の次の場面。選んだ答えから決まる。存在しない場合は null */
export function nextNode(scenario, nodeId, choiceIndex) {
  const node = scenario.nodes[nodeId];
  const c = node && node.choices[choiceIndex];
  return c && scenario.nodes[c.next] ? c.next : null;
}
