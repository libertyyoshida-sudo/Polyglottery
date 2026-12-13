// 読めない文字の言語に「読み方」を付ける（純粋関数）。
//  - 韓国語: ハングルをカタカナにする。文字どおりではなく、実際に聞こえる音に近づける
//    （連音化・鼻音化・激音化・ㅎの弱化と脱落・流音化・口蓋音化・濃音）。あくまで目安
//  - 中国語: ピンイン（声調記号つき）。文ごとに手で付けた表（tl/zh-pinyin.js）を引く
//  - 英語: 発音記号と、音のつながりを反映したカタカナ。文ごとに手で付けた表（tl/en-reading.js）を引く
//  - ヒンディー語・ベンガル語: カタカナ（reading-indic.js）、ミャンマー語: カタカナ（reading-my.js）
import { PINYIN } from './tl/zh-pinyin.js';
import { indicToKana } from './reading-indic.js';
import { burmeseToKana } from './reading-my.js';
import { EN_READING } from './tl/en-reading.js';
import { PHRASES, buildUp } from './phrases.js';

// ---- 韓国語 → カタカナ ----

const ONSETS = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
const VOWELS = ['a', 'e', 'ya', 'ye', 'o', 'e', 'yo', 'ye', 'o', 'wa', 'we', 'we', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'u', 'ui', 'i'];
const CODAS = ['', 'g', 'kk', 'gs', 'n', 'nj', 'nh', 'd', 'l', 'lg', 'lm', 'lb', 'ls', 'lt', 'lp', 'lh', 'm', 'b', 'bs', 's', 'ss', 'ng', 'j', 'ch', 'k', 't', 'p', 'h'];

/** 次の音節が母音（ㅇ）で始まるとき、パッチムがどう移るか: [残るパッチム, 次の頭子音] */
const LIAISON = {
  g: ['', 'g'], kk: ['', 'kk'], gs: ['g', 'ss'], n: ['', 'n'], nj: ['n', 'j'], nh: ['', 'n'], d: ['', 'd'],
  l: ['', 'r'], lg: ['l', 'g'], lm: ['l', 'm'], lb: ['l', 'b'], ls: ['l', 'ss'], lt: ['l', 't'], lp: ['l', 'p'], lh: ['', 'r'],
  m: ['', 'm'], b: ['', 'b'], bs: ['b', 'ss'], s: ['', 's'], ss: ['', 'ss'], j: ['', 'j'], ch: ['', 'ch'], k: ['', 'k'], t: ['', 't'], p: ['', 'p'], h: ['', ''],
};

/** パッチムの代表音（K T P L M N NG） */
function codaClass(c) {
  if (!c) return '';
  if (['g', 'kk', 'gs', 'lg', 'k'].includes(c)) return 'K';
  if (['n', 'nj', 'nh'].includes(c)) return 'N';
  if (['d', 's', 'ss', 'j', 'ch', 't', 'h'].includes(c)) return 'T';
  if (['l', 'lb', 'ls', 'lt', 'lh'].includes(c)) return 'L';
  if (['m', 'lm'].includes(c)) return 'M';
  if (['b', 'bs', 'lp', 'p'].includes(c)) return 'P';
  return 'NG';
}

const ROW = {
  '': ['ア', 'イ', 'ウ', 'エ', 'オ'], k: ['カ', 'キ', 'ク', 'ケ', 'コ'], g: ['ガ', 'ギ', 'グ', 'ゲ', 'ゴ'],
  n: ['ナ', 'ニ', 'ヌ', 'ネ', 'ノ'], t: ['タ', 'ティ', 'トゥ', 'テ', 'ト'], d: ['ダ', 'ディ', 'ドゥ', 'デ', 'ド'],
  r: ['ラ', 'リ', 'ル', 'レ', 'ロ'], m: ['マ', 'ミ', 'ム', 'メ', 'モ'], p: ['パ', 'ピ', 'プ', 'ペ', 'ポ'], b: ['バ', 'ビ', 'ブ', 'ベ', 'ボ'],
  s: ['サ', 'シ', 'ス', 'セ', 'ソ'], ch: ['チャ', 'チ', 'チュ', 'チェ', 'チョ'], j: ['ジャ', 'ジ', 'ジュ', 'ジェ', 'ジョ'], h: ['ハ', 'ヒ', 'フ', 'ヘ', 'ホ'],
};
const IDX = { a: 0, i: 1, u: 2, e: 3, o: 4 };
const SMALL_Y = { a: 'ャ', u: 'ュ', o: 'ョ' };
const SMALL_W = { a: 'ァ', i: 'ィ', e: 'ェ', o: 'ォ' };

/** 子音（カタカナの行）＋母音 → カタカナ */
function kana(c, v) {
  const row = ROW[c];
  if (IDX[v] !== undefined) return row[IDX[v]];
  if (v === 'ui') return c ? row[1] : 'ウィ';
  if (v[0] === 'y') {
    const base = v[1];
    if (base === 'e') return c ? row[3] : 'イェ';
    if (!c) return { a: 'ヤ', u: 'ユ', o: 'ヨ' }[base];
    if (c === 'ch' || c === 'j') return row[IDX[base]];
    return row[1].replace(/ィ$/, '') + SMALL_Y[base];
  }
  // w で始まる母音（ㅘ ㅝ ㅙ ㅞ ㅚ ㅟ）
  const base = v[1];
  if (!c) return { a: 'ワ', i: 'ウィ', e: 'ウェ', o: 'ウォ' }[base];
  if (base === 'e' && ['ch', 'j', 's', 'b', 'p', 'pp', 'm'].includes(c)) return row[3]; // 죄송 → チェソン、뵙겠습니다 → ペプケッスムニダ
  const u = row[2];
  return (c === 'h' ? 'フ' : u) + SMALL_W[base];
}

const isHangul = (ch) => ch >= '가' && ch <= '힣';

/**
 * ひとつの語（スペースや記号で区切られたハングルの並び）をカタカナに。
 * linked: 前の語と切れ目なく続けて読むとき（前の語が母音・ㄴㅁㅇㄹで終わり、間がスペースだけ）。
 * そのときは語の頭の ㄱㄷㅂㅈ も濁る（잘 지내요 → チャル ジネヨ）
 */
function wordToKana(word, linked = false) {
  const syl = [...word].map((ch) => {
    const code = ch.charCodeAt(0) - 0xac00;
    return { on: ONSETS[Math.floor(code / 588)], v: VOWELS[Math.floor((code % 588) / 28)], co: CODAS[code % 28] };
  });
  // 1) 連音化: パッチムが次の母音に移る（ㄷ・ㅌ ＋ 이 は 지・치 になる: 같이 → 가치）
  for (let i = 0; i < syl.length - 1; i++) {
    const a = syl[i], b = syl[i + 1];
    if (a.co && a.co !== 'ng' && b.on === '') {
      [a.co, b.on] = LIAISON[a.co];
      if (b.v === 'i' && (b.on === 'd' || b.on === 't')) b.on = b.on === 'd' ? 'j' : 'ch';
    }
    // ㅎの弱化: ㄴ・ㅁ・ㄹ のあとの ㅎ はほとんど聞こえず、パッチムが次に移る（천천히 → 천처니、말해 → 마래）
    if (b.on === 'h' && ['n', 'm', 'l'].includes(a.co)) [a.co, b.on] = ['', a.co === 'l' ? 'r' : a.co];
  }
  // 2) 代表音にしてから、となり合う音の規則
  for (const s of syl) s.cc = codaClass(s.co);
  for (let i = 0; i < syl.length - 1; i++) {
    const a = syl[i], b = syl[i + 1];
    const hFinal = ['h', 'nh', 'lh'].includes(a.co);
    if (hFinal && ['g', 'd', 'j'].includes(b.on)) { // 激音化（좋다 → 조타）
      b.on = { g: 'k', d: 't', j: 'ch' }[b.on];
      a.cc = a.co === 'h' ? '' : a.cc;
      continue;
    }
    if (['K', 'T', 'P'].includes(a.cc) && b.on === 'h') { // 激音化（축하 → 추카）
      b.on = { K: 'k', T: 't', P: 'p' }[a.cc];
      a.cc = '';
      continue;
    }
    if (b.on === 'r' && a.cc && a.cc !== 'L' && a.cc !== 'N') b.on = 'n'; // ㄹ → ㄴ
    if (a.cc === 'N' && b.on === 'r') a.cc = 'L'; // 流音化（신라 → 실라）
    if (a.cc === 'L' && b.on === 'n') b.on = 'r';
    if (['n', 'm'].includes(b.on) && ['K', 'T', 'P'].includes(a.cc)) a.cc = { K: 'NG', T: 'N', P: 'M' }[a.cc]; // 鼻音化
  }
  // 3) カタカナにする
  let out = '';
  syl.forEach((s, i) => {
    const prev = syl[i - 1];
    const afterObstruent = prev && ['K', 'T', 'P'].includes(prev.cc);
    let c = s.on;
    let tsu = '';
    if (['g', 'd', 'b', 'j'].includes(c) && ((i === 0 && !linked) || afterObstruent)) c = { g: 'k', d: 't', b: 'p', j: 'ch' }[c];
    if (['kk', 'tt', 'pp', 'ss', 'jj'].includes(c)) {
      if (i > 0 && !afterObstruent) tsu = 'ッ'; // 할까요 → ハルッカヨ
      c = { kk: 'k', tt: 't', pp: 'p', ss: 's', jj: 'ch' }[c];
    }
    // 語の途中の 예 は「エ」に近い（뭐예요 → ムォエヨ）
    const k = i > 0 && c === '' && s.v === 'ye' ? 'エ' : kana(c, s.v);
    // 次が同じ口の形の音なら、パッチムは小さい「ッ」に聞こえる（학교 → ハッキョ、입구 → イック）
    const next = syl[i + 1];
    const doubled = next && ((s.cc === 'K' && ['g', 'k', 'kk'].includes(next.on)) || (s.cc === 'P' && ['b', 'p', 'pp'].includes(next.on)));
    out += tsu + k + (doubled ? 'ッ' : ({ K: 'ク', T: 'ッ', P: 'プ', L: 'ル', M: 'ム', N: 'ン', NG: 'ン' }[s.cc] || ''));
  });
  return { kana: out, softEnd: !['K', 'T', 'P'].includes(syl[syl.length - 1].cc) };
}

/** 韓国語の文 → カタカナの読み方（記号とスペースはそのまま） */
export function hangulToKana(text) {
  let out = '';
  let word = '';
  let soft = false; // 直前の語が、次の語を濁らせる終わり方をしたか
  let gap = ''; // 直前の語からここまでの文字
  const flush = () => {
    const r = wordToKana(word, soft && gap === ' ');
    out += r.kana;
    soft = r.softEnd;
    gap = '';
    word = '';
  };
  for (const ch of text) {
    if (isHangul(ch)) { word += ch; continue; }
    if (word) flush();
    gap += ch;
    out += ch;
  }
  if (word) flush();
  return out;
}

/**
 * 読み方。読み方を付ける言語でなければ空文字。
 * @param {string} text @param {string} lang
 */
export function readingOf(text, lang) {
  if (lang === 'ko') return /[가-힣]/.test(text) ? hangulToKana(text) : '';
  if (lang === 'zh') return pinyinOf(text);
  if (lang === 'en') return englishOf(text);
  if (lang === 'hi') return /[\u0900-\u097F]/.test(text) ? indicToKana(text, 'hi') : '';
  if (lang === 'bn') return /[\u0980-\u09FF]/.test(text) ? indicToKana(text, 'bn') : '';
  if (lang === 'my') return /[\u1000-\u109F]/.test(text) ? burmeseToKana(text) : '';
  return '';
}

/**
 * 英語の読み方。「/発音記号/」と「カタカナ」を改行でつなぐ。
 * 表にない文は、99フレーズを後ろから積み上げた途中の文なら、その分のかたまりだけを返す。
 */
function englishOf(text) {
  const t = text.trim();
  const pick = (entry, n) => {
    const part = (s) => s.split(' | ').slice(-n).join(' ');
    return `/${part(entry[0])}/\n${part(entry[1])}`;
  };
  if (EN_READING[t]) return pick(EN_READING[t], Infinity);
  for (const p of PHRASES) {
    const i = buildUp(p.chunks).indexOf(t);
    if (i >= 0 && EN_READING[p.en]) return pick(EN_READING[p.en], i + 1);
  }
  return '';
}

const NUM_PY = { 零: 'líng', 一: 'yī', 二: 'èr', 两: 'liǎng', 三: 'sān', 四: 'sì', 五: 'wǔ', 六: 'liù', 七: 'qī', 八: 'bā', 九: 'jiǔ', 十: 'shí', 百: 'bǎi', 千: 'qiān', 万: 'wàn',
  点: 'diǎn', 分: 'fēn', 之: 'zhī', 加: 'jiā', 减: 'jiǎn', 乘: 'chéng', 以: 'yǐ', 除: 'chú', 等: 'děng', 于: 'yú', 日: 'rì', 元: 'yuán' };
/** 数・計算の中国語（numbers.js が作る文）のピンイン。一 は 百・千 の前で yì、万 の前で yí */
function numberPinyin(t) {
  const chars = [...t];
  return chars.map((c, i) => {
    if (c === '一' && (chars[i + 1] === '百' || chars[i + 1] === '千')) return 'yì';
    if (c === '一' && chars[i + 1] === '万') return 'yí';
    return NUM_PY[c];
  }).join(' ');
}

const ZH_CLAUSE = /(?<=[，。？！、])/;
const PY_CLAUSE = /(?<=[,.?!])\s+/;

/**
 * 中国語のピンイン。表にない文（練習で後ろから積み上げた途中の文など）は、
 * 表の文の末尾の句と一致すれば、その句のピンインだけを返す。
 */
function pinyinOf(text) {
  const t = text.replace(/\s+/g, '');
  if (PINYIN[t]) return PINYIN[t];
  if (/^[零一二两三四五六七八九十百千万点分之加减乘以除等于日元]+$/u.test(t)) return numberPinyin(t);
  const n = t.split(ZH_CLAUSE).filter(Boolean).length;
  for (const [k, v] of Object.entries(PINYIN)) {
    if (!k.endsWith(t)) continue;
    const kc = k.split(ZH_CLAUSE).filter(Boolean);
    const vc = v.split(PY_CLAUSE);
    if (kc.length !== vc.length || kc.slice(-n).join('') !== t) continue;
    const py = vc.slice(-n).join(' ');
    return py.charAt(0).toUpperCase() + py.slice(1);
  }
  return '';
}

/** 読み方を付ける言語 */
export const READING_LANGS = { en: '発音記号・カタカナ', ko: 'カタカナ（目安）', zh: 'ピンイン', hi: 'カタカナ（目安）', bn: 'カタカナ（目安）', my: 'カタカナ（目安）' };
