// ミャンマー語（ビルマ文字）→ カタカナ（純粋関数・目安）。
// 音節を「頭子音＋介音（ျ ြ ွ ှ）＋母音記号＋末子音（်）＋声調」に分けてカタカナにする。
//  - 声調は書き分けない。きしみ声（့）と、記号のない短い a だけ短く、ほかは ー で伸ばす
//  - 末子音は実際の音に: က် エッ / င် イン / တ်・ပ် アッ / န်・မ်・ံ アン / ယ် エー など
//  - ပါ・တယ်・ကောင်း など、語のあとに付く音節は濁る（မင်္ဂလာပါ → ミンガラーバー）
//  - 綴りどおりに読まない語は表で直す（ကျွန်တော် → チャノー）
import { kanaOf } from './reading-indic.js';

const C = {
  က: 'k', ခ: 'k', ဂ: 'g', ဃ: 'g', င: 'ng', စ: 's', ဆ: 's', ဇ: 'z', ဈ: 'z', ဉ: 'ny', ည: 'ny', ဋ: 't', ဌ: 't', ဍ: 'd', ဎ: 'd', ဏ: 'n',
  တ: 't', ထ: 't', ဒ: 'd', ဓ: 'd', န: 'n', ပ: 'p', ဖ: 'p', ဗ: 'b', ဘ: 'b', မ: 'm', ယ: 'y', ရ: 'y', လ: 'r', ဝ: 'w', သ: 't',
  ဟ: 'h', ဠ: 'r', အ: '',
};
/** 末子音の種類 */
const FINAL = { က: 'k', င: 'ng', စ: 'c', ည: 'nye', ဉ: 'ny', တ: 't', ဋ: 't', န: 'n', ဏ: 'n', ပ: 'p', မ: 'm', ယ: 'y', 'ံ': 'm' };
const INDEP = { ဣ: 'ိ', ဤ: 'ီ', ဥ: 'ု', ဦ: 'ူ', ဧ: 'ေ', ဩ: 'ော', ဪ: 'ော်' };
const SIGNS = 'ါာိီုူေဲ';
const MEDIAL = 'ျြွှ';
const ASAT = '်', STACK = '္';
const isCons = (ch) => C[ch] !== undefined;

/** 綴りどおりに読まない語 */
const WORDS = { 'ကျွန်တော်': 'チャノー', 'ကျွန်တော့်': 'チャノ', 'ကျွန်မ': 'チャマ', 'ခင်ဗျား': 'カミャー', 'ဟုတ်ကဲ့': 'ホウッケ', 'ဖြည်း': 'ピェー' };
/** 前に音節があると濁る、語のあとに付く音節 */
const VOICED = new Set(['ပါ', 'တယ်', 'တာ', 'ပဲ', 'ပေး', 'ကို', 'ကောင်း', 'တော့', 'ပြီ', 'ပေါ့', 'ခဲ့', 'ချင်', 'ကြ', 'တဲ့', 'ကြီး', 'တွေ', 'ပေါ်', 'ခု', 'တုန်း', 'ကြည့်']);
const VOICE = { k: 'g', c: 'j', t: 'd', p: 'b', s: 'z', py: 'by', ky: 'gy' };

/** 文字の並び → 音節（と、そのほかの文字）の並び */
function syllables(text) {
  const out = [];
  const chars = [...text.normalize('NFC')];
  let cur = null;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const word = Object.keys(WORDS).find((w) => chars.slice(i, i + [...w].length).join('') === w);
    if (word && !(chars[i + [...word].length] && (chars[i + [...word].length] === ASAT || chars[i + [...word].length] === STACK))) {
      cur = null;
      out.push({ fixed: WORDS[word], raw: word });
      i += [...word].length - 1;
      continue;
    }
    if (isCons(ch)) {
      if (ch === 'င' && chars[i + 1] === ASAT && chars[i + 2] === STACK && cur) { // キンズィ（င်္）: 前の音節の ン
        cur.final = 'ng'; cur.raw += ch + ASAT + STACK; i += 2; continue;
      }
      if (chars[i + 1] === '့' && chars[i + 2] === ASAT && cur) { // ည့် のように ့ が ် の前に来る
        cur.final = FINAL[ch] ?? 't'; cur.tone = '့'; cur.raw += ch + '့' + ASAT; i += 2; continue;
      }
      if ((chars[i + 1] === ASAT || chars[i + 1] === STACK) && cur) {
        cur.final = FINAL[ch] ?? 't'; cur.raw += ch + chars[i + 1]; i += 1;
        if (chars[i] === STACK) cur.stack = true;
        continue;
      }
      cur = { onset: ch, med: '', signs: '', final: '', tone: '', raw: ch };
      out.push(cur);
    } else if (INDEP[ch] !== undefined) {
      cur = { onset: 'အ', med: '', signs: INDEP[ch], final: '', tone: '', raw: ch };
      out.push(cur);
    } else if (cur && MEDIAL.includes(ch)) { cur.med += ch; cur.raw += ch; }
    else if (cur && SIGNS.includes(ch)) { cur.signs += ch; cur.raw += ch; }
    else if (cur && ch === 'ံ') { cur.final = 'm'; cur.raw += ch; }
    else if (cur && (ch === '့' || ch === 'း')) { cur.tone = ch; cur.raw += ch; }
    else if (cur && ch === ASAT) { cur.raw += ch; } // ော် など母音のあとの ်
    else { cur = null; out.push({ other: ch === '။' ? '。' : ch === '၊' ? '、' : ch }); }
  }
  return out;
}

/** 頭子音と介音 → 子音の行 */
function rowOf(s) {
  let r = C[s.onset];
  const y = s.med.includes('ျ') || s.med.includes('ြ');
  const h = s.med.includes('ှ');
  if (y) r = { k: 'c', g: 'j', p: 'py', b: 'by', m: 'my', r: 'ry', h: 'sh' }[r] ?? (r ? r : 'y');
  if (h) r = { y: 'sh', r: 'r', ry: 'sh' }[r] ?? r;
  return r;
}

/** 母音記号＋末子音 → [母音（a i u e o）, あとに付ける音] */
function rhymeOf(s) {
  const g = s.signs, f = s.final, w = s.med.includes('ွ');
  const creaky = s.tone === '့';
  const long = creaky ? '' : 'ー';
  const v = g.includes('ေ') && (g.includes('ာ') || g.includes('ါ')) ? 'O'
    : g.includes('ိ') && g.includes('ု') ? 'Q'
      : g.includes('ာ') || g.includes('ါ') ? 'a' : g.includes('ိ') || g.includes('ီ') ? 'i'
        : g.includes('ု') || g.includes('ူ') ? 'u' : g.includes('ေ') ? 'e' : g.includes('ဲ') ? 'E' : '';
  const stop = f === 'k' || f === 'c' || f === 't' || f === 'p';
  if (!f) {
    if (v === '') return ['a', s.tone === 'း' ? 'ー' : ''];
    return [{ a: 'a', i: 'i', u: 'u', e: 'e', E: 'e', O: 'o', Q: 'o' }[v], long];
  }
  if (w && v === '') return ['u', stop ? 'ッ' : 'ン'];
  if (v === 'i') return ['e', stop ? 'イッ' : 'イン'];
  if (v === 'u') return ['o', stop ? 'ウッ' : 'ウン'];
  if (v === 'O') return ['a', stop ? 'ウッ' : 'ウン'];
  if (v === 'Q') return ['a', stop ? 'イッ' : 'イン'];
  return {
    k: ['e', 'ッ'], ng: ['i', 'ン'], c: ['i', 'ッ'], nye: [/[ျြ]/.test(s.med) ? 'i' : 'e', long], ny: ['i', 'ン'],
    t: ['a', 'ッ'], n: ['a', 'ン'], p: ['a', 'ッ'], m: ['a', 'ン'], y: ['e', long],
  }[f] ?? ['a', ''];
}

/** ミャンマー語の文 → カタカナ */
export function burmeseToKana(text) {
  let out = '';
  let prev = null; // 同じかたまり（スペースまで）の前の音節
  for (const s of syllables(text)) {
    if (s.other !== undefined) { out += s.other; prev = null; continue; }
    if (s.fixed) { out += s.fixed; prev = { glottal: false }; continue; }
    let row = rowOf(s);
    const [v, rest] = rhymeOf(s);
    const base = s.raw.replace(/[့း]$/u, '');
    if (prev && !prev.glottal && (VOICED.has(s.raw) || VOICED.has(base)) && VOICE[row]) row = VOICE[row];
    let kana;
    if (s.med.includes('ွ') && !s.final) kana = kanaOf(row, 'u') + { a: 'ワ', i: 'イ', u: '', e: 'エ', o: 'オ' }[v];
    else kana = kanaOf(row, v);
    out += kana + rest;
    prev = { glottal: rest.endsWith('ッ') };
  }
  return out;
}
