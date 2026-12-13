// 数字・お金・計算の読み方（純粋関数）。モック用・未監修。
// 0〜99,999（1万円台のお金を十分にカバー）の整数、円の金額、四則演算、分数、小数、パーセントを、
// 各言語の「読み方（つづり）」にする。読み方のカタカナ・ピンインは reading.js が付ける。

export const NUMBER_LANGS = ['en', 'es', 'id', 'zh', 'hi', 'fr', 'bn', 'pt', 'de', 'ko', 'my'];
export const MAX_NUMBER = 99999;

// ---- 言語ごとの整数 ----

const EN1 = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const EN10 = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
function en(n) {
  const u100 = (x) => (x < 20 ? EN1[x] : EN10[Math.floor(x / 10)] + (x % 10 ? `-${EN1[x % 10]}` : ''));
  const u1000 = (x) => (x >= 100 ? `${EN1[Math.floor(x / 100)]} hundred${x % 100 ? ` ${u100(x % 100)}` : ''}` : u100(x));
  if (n < 1000) return u1000(n);
  return `${u1000(Math.floor(n / 1000))} thousand${n % 1000 ? ` ${u1000(n % 1000)}` : ''}`;
}

const ES1 = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve',
  'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
const ES10 = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
const ES100 = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
/** 名詞（mil・yenes）の前で uno → un、veintiuno → veintiún */
const esApocope = (w) => w.replace(/veintiuno$/, 'veintiún').replace(/(^|\s)uno$/, '$1un');
function es(n) {
  const u100 = (x) => (x < 30 ? ES1[x] : ES10[Math.floor(x / 10)] + (x % 10 ? ` y ${ES1[x % 10]}` : ''));
  const u1000 = (x) => (x === 100 ? 'cien' : x > 100 ? `${ES100[Math.floor(x / 100)]}${x % 100 ? ` ${u100(x % 100)}` : ''}` : u100(x));
  if (n < 1000) return u1000(n);
  const th = Math.floor(n / 1000), r = n % 1000;
  const head = th === 1 ? 'mil' : `${esApocope(u1000(th))} mil`;
  return r ? `${head} ${u1000(r)}` : head;
}

const FR1 = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
const FR10 = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'];
function fr(n) {
  const u100 = (x, end) => {
    if (x < 20) return FR1[x];
    const t = Math.floor(x / 10), u = x % 10;
    if (t <= 6) return FR10[t] + (u === 1 ? ' et un' : u ? `-${FR1[u]}` : '');
    if (t === 7) return `soixante${u === 1 ? ' et onze' : `-${FR1[10 + u]}`}`;
    if (t === 8) return u ? `quatre-vingt-${FR1[u]}` : (end ? 'quatre-vingts' : 'quatre-vingt');
    return `quatre-vingt-${FR1[10 + u]}`;
  };
  const u1000 = (x, end) => {
    if (x < 100) return u100(x, end);
    const h = Math.floor(x / 100), r = x % 100;
    const c = h === 1 ? 'cent' : `${FR1[h]} cent${!r && end ? 's' : ''}`;
    return r ? `${c} ${u100(r, end)}` : c;
  };
  if (n < 1000) return u1000(n, true);
  const th = Math.floor(n / 1000), r = n % 1000;
  const head = th === 1 ? 'mille' : `${u1000(th, false)} mille`;
  return r ? `${head} ${u1000(r, true)}` : head;
}

const DE1 = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
const DE10 = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];
function de(n) {
  const unit = (x) => (x === 1 ? 'ein' : DE1[x]);
  const u100 = (x) => (x < 20 ? DE1[x] : `${x % 10 ? `${unit(x % 10)}und` : ''}${DE10[Math.floor(x / 10)]}`);
  const u1000 = (x) => (x >= 100 ? `${x >= 200 ? DE1[Math.floor(x / 100)] : ''}hundert${x % 100 ? u100(x % 100) : ''}` : u100(x));
  if (n < 1000) return u1000(n);
  const th = Math.floor(n / 1000), r = n % 1000;
  const head = th === 1 ? 'tausend' : `${u1000(th).replace(/eins$/, 'ein')}tausend`;
  return r ? head + u1000(r) : head;
}

const PT1 = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
const PT10 = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const PT100 = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
function pt(n) {
  const u100 = (x) => (x < 20 ? PT1[x] : PT10[Math.floor(x / 10)] + (x % 10 ? ` e ${PT1[x % 10]}` : ''));
  const u1000 = (x) => (x === 100 ? 'cem' : x > 100 ? `${PT100[Math.floor(x / 100)]}${x % 100 ? ` e ${u100(x % 100)}` : ''}` : u100(x));
  if (n < 1000) return u1000(n);
  const th = Math.floor(n / 1000), r = n % 1000;
  const head = th === 1 ? 'mil' : `${u1000(th)} mil`;
  if (!r) return head;
  return `${head}${r < 100 || r % 100 === 0 ? ' e' : ''} ${u1000(r)}`;
}

const ID1 = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan'];
function id(n) {
  const u100 = (x) => {
    if (x < 10) return ID1[x];
    if (x === 10) return 'sepuluh';
    if (x === 11) return 'sebelas';
    if (x < 20) return `${ID1[x - 10]} belas`;
    return `${ID1[Math.floor(x / 10)]} puluh${x % 10 ? ` ${ID1[x % 10]}` : ''}`;
  };
  const u1000 = (x) => (x >= 100 ? `${x < 200 ? 'seratus' : `${ID1[Math.floor(x / 100)]} ratus`}${x % 100 ? ` ${u100(x % 100)}` : ''}` : u100(x));
  if (n < 1000) return u1000(n);
  const th = Math.floor(n / 1000), r = n % 1000;
  const head = th === 1 ? 'seribu' : `${u1000(th)} ribu`;
  return r ? `${head} ${u1000(r)}` : head;
}

const ZH = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
function zh(n) {
  if (n === 0) return '零';
  const places = [[10000, '万'], [1000, '千'], [100, '百'], [10, '十'], [1, '']];
  let out = '', zero = false, started = false;
  for (const [p, unit] of places) {
    const d = Math.floor(n / p) % 10;
    if (d === 0) { if (started) zero = true; continue; }
    if (zero) { out += '零'; zero = false; }
    let ch = ZH[d];
    if (d === 2 && p >= 100) ch = '两';
    if (d === 1 && p === 10 && !started) ch = ''; // 十二（一十二 とは言わない）
    out += ch + unit;
    started = true;
  }
  return out;
}

const KO = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
function ko(n) {
  if (n === 0) return '영';
  const part = (x) => [[1000, '천'], [100, '백'], [10, '십'], [1, '']].map(([p, u]) => {
    const d = Math.floor(x / p) % 10;
    if (!d) return '';
    return (d === 1 && p > 1 ? '' : KO[d]) + u;
  }).join('');
  const man = Math.floor(n / 10000), r = n % 10000;
  const head = man ? `${man === 1 ? '' : KO[man]}만` : '';
  return [head, r ? part(r) : ''].filter(Boolean).join(' ');
}

const HI = ('शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस '
  + 'बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस '
  + 'चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरेपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ '
  + 'साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उनासी '
  + 'अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानबे बानबे तिरानबे चौरानबे पचानबे छियानबे सत्तानबे अट्ठानबे निन्यानबे').split(' ');
function hi(n) {
  const th = Math.floor(n / 1000), h = Math.floor(n / 100) % 10, r = n % 100;
  return [th ? `${HI[th]} हज़ार` : '', h ? `${HI[h]} सौ` : '', r || !n ? HI[r] : ''].filter(Boolean).join(' ');
}

const BN = ('শূন্য এক দুই তিন চার পাঁচ ছয় সাত আট নয় দশ এগারো বারো তেরো চোদ্দ পনেরো ষোলো সতেরো আঠারো উনিশ '
  + 'বিশ একুশ বাইশ তেইশ চব্বিশ পঁচিশ ছাব্বিশ সাতাশ আটাশ ঊনত্রিশ ত্রিশ একত্রিশ বত্রিশ তেত্রিশ চৌত্রিশ পঁয়ত্রিশ ছত্রিশ সাঁইত্রিশ আটত্রিশ ঊনচল্লিশ '
  + 'চল্লিশ একচল্লিশ বিয়াল্লিশ তেতাল্লিশ চুয়াল্লিশ পঁয়তাল্লিশ ছেচল্লিশ সাতচল্লিশ আটচল্লিশ ঊনপঞ্চাশ পঞ্চাশ একান্ন বাহান্ন তিপ্পান্ন চুয়ান্ন পঞ্চান্ন ছাপ্পান্ন সাতান্ন আটান্ন ঊনষাট '
  + 'ষাট একষট্টি বাষট্টি তেষট্টি চৌষট্টি পঁয়ষট্টি ছেষট্টি সাতষট্টি আটষট্টি ঊনসত্তর সত্তর একাত্তর বাহাত্তর তিয়াত্তর চুয়াত্তর পঁচাত্তর ছিয়াত্তর সাতাত্তর আটাত্তর ঊনআশি '
  + 'আশি একাশি বিরাশি তিরাশি চুরাশি পঁচাশি ছিয়াশি সাতাশি অষ্টাশি ঊননব্বই নব্বই একানব্বই বিরানব্বই তিরানব্বই চুরানব্বই পঁচানব্বই ছিয়ানব্বই সাতানব্বই আটানব্বই নিরানব্বই').split(' ');
const BN100 = ['', 'একশো', 'দুশো', 'তিনশো', 'চারশো', 'পাঁচশো', 'ছয়শো', 'সাতশো', 'আটশো', 'নয়শো'];
function bn(n) {
  const th = Math.floor(n / 1000), h = Math.floor(n / 100) % 10, r = n % 100;
  return [th ? `${BN[th]} হাজার` : '', BN100[h], r || !n ? BN[r] : ''].filter(Boolean).join(' ');
}

const MY = ['သုည', 'တစ်', 'နှစ်', 'သုံး', 'လေး', 'ငါး', 'ခြောက်', 'ခုနစ်', 'ရှစ်', 'ကိုး'];
/** 位の言葉。あとに数が続くときは きしみ声の形（ဆယ့်・ရာ့・ထောင့်）になる */
const MY_PLACE = [[10000, 'သောင်း', 'သောင်း'], [1000, 'ထောင်', 'ထောင့်'], [100, 'ရာ', 'ရာ့'], [10, 'ဆယ်', 'ဆယ့်']];
function my(n) {
  if (n === 0) return MY[0];
  let out = '';
  let rest = n;
  for (const [p, plain, linked] of MY_PLACE) {
    const d = Math.floor(rest / p);
    if (!d) continue;
    rest %= p;
    out += MY[d] + (rest ? linked : plain);
    if (p === 10000 && rest) out += ' ';
  }
  return out + (rest ? MY[rest] : '');
}

const INT = { en, es, fr, de, pt, id, zh, ko, hi, bn, my };

/** 0〜99,999 の整数の読み方。範囲外は空文字 */
export function numberWords(n, lang) {
  if (!Number.isInteger(n) || n < 0 || n > MAX_NUMBER || !INT[lang]) return '';
  return INT[lang](n);
}

/** 円の金額の読み方（12,800円 など） */
export function yenWords(n, lang) {
  const w = numberWords(n, lang);
  if (!w) return '';
  switch (lang) {
    case 'en': return `${w} yen`;
    case 'es': return n === 1 ? 'un yen' : `${esApocope(w)} yenes`;
    case 'fr': return `${w} ${n > 1 ? 'yens' : 'yen'}`;
    case 'de': return `${w.replace(/eins$/, 'ein')} Yen`;
    case 'pt': return n === 1 ? 'um iene' : `${w} ienes`;
    case 'id': return `${w} yen`;
    case 'zh': return `${w}日元`;
    case 'ko': return `${w} 엔`;
    case 'hi': return `${w} येन`;
    case 'bn': return `${w} ইয়েন`;
    case 'my': return `${w} ယန်း`;
    default: return '';
  }
}

const OPS = {
  en: { '+': 'plus', '-': 'minus', '×': 'times', '÷': 'divided by', '=': 'equals' },
  es: { '+': 'más', '-': 'menos', '×': 'por', '÷': 'entre', '=': 'es igual a' },
  fr: { '+': 'plus', '-': 'moins', '×': 'fois', '÷': 'divisé par', '=': 'égale' },
  de: { '+': 'plus', '-': 'minus', '×': 'mal', '÷': 'geteilt durch', '=': 'ist gleich' },
  pt: { '+': 'mais', '-': 'menos', '×': 'vezes', '÷': 'dividido por', '=': 'é igual a' },
  id: { '+': 'tambah', '-': 'kurang', '×': 'kali', '÷': 'bagi', '=': 'sama dengan' },
  zh: { '+': '加', '-': '减', '×': '乘以', '÷': '除以', '=': '等于' },
  ko: { '+': '더하기', '-': '빼기', '×': '곱하기', '÷': '나누기', '=': '' },
  hi: { '+': 'जमा', '-': 'घटा', '×': 'गुणा', '÷': 'भाग', '=': 'बराबर' },
  bn: { '+': 'যোগ', '-': 'বিয়োগ', '×': 'গুণ', '÷': 'ভাগ', '=': 'সমান' },
  my: { '+': 'ပေါင်း', '-': 'နုတ်', '×': 'မြှောက်', '÷': 'စား', '=': 'ညီ' },
};

/** 韓国語の助詞 은/는（前の音節にパッチムがあれば 은） */
const koTopic = (w) => {
  const last = w.charCodeAt(w.length - 1) - 0xac00;
  return w + (last >= 0 && last < 11172 && last % 28 ? '은' : '는');
};

/**
 * 四則演算の式と読み方。答えは計算して出す。割り算は割り切れるときだけ、引き算は答えが0以上のときだけ
 * @returns {{ expr: string, words: string } | null}
 */
export function mathWords(a, op, b, lang) {
  const calc = { '+': a + b, '-': a - b, '×': a * b, '÷': b && a % b === 0 ? a / b : NaN }[op];
  if (!OPS[lang] || !Number.isInteger(calc) || calc < 0) return null;
  const [wa, wb, wc] = [a, b, calc].map((x) => numberWords(x, lang));
  if (!wa || !wb || !wc) return null;
  const o = OPS[lang];
  let words;
  if (lang === 'zh') words = `${wa}${o[op]}${wb}${o['=']}${wc}`;
  else if (lang === 'ko') words = `${wa} ${o[op]} ${koTopic(wb)} ${wc}`;
  else words = `${wa} ${o[op]} ${wb} ${o['=']} ${wc}`;
  return { expr: `${a} ${op} ${b} = ${calc}`, words };
}

const DEN = {
  en: [null, null, ['half', 'halves'], ['third', 'thirds'], ['quarter', 'quarters'], ['fifth', 'fifths'], ['sixth', 'sixths'], ['seventh', 'sevenths'], ['eighth', 'eighths'], ['ninth', 'ninths'], ['tenth', 'tenths']],
  es: [null, null, ['medio', 'medios'], ['tercio', 'tercios'], ['cuarto', 'cuartos'], ['quinto', 'quintos'], ['sexto', 'sextos'], ['séptimo', 'séptimos'], ['octavo', 'octavos'], ['noveno', 'novenos'], ['décimo', 'décimos']],
  fr: [null, null, ['demi', 'demis'], ['tiers', 'tiers'], ['quart', 'quarts'], ['cinquième', 'cinquièmes'], ['sixième', 'sixièmes'], ['septième', 'septièmes'], ['huitième', 'huitièmes'], ['neuvième', 'neuvièmes'], ['dixième', 'dixièmes']],
  de: [null, null, ['halb', 'halbe'], ['Drittel', 'Drittel'], ['Viertel', 'Viertel'], ['Fünftel', 'Fünftel'], ['Sechstel', 'Sechstel'], ['Siebtel', 'Siebtel'], ['Achtel', 'Achtel'], ['Neuntel', 'Neuntel'], ['Zehntel', 'Zehntel']],
  pt: [null, null, ['meio', 'meios'], ['terço', 'terços'], ['quarto', 'quartos'], ['quinto', 'quintos'], ['sexto', 'sextos'], ['sétimo', 'sétimos'], ['oitavo', 'oitavos'], ['nono', 'nonos'], ['décimo', 'décimos']],
};

/** 分数 a/b の読み方（分母は 2〜10、分子は分母より小さい） */
export function fractionWords(a, b, lang) {
  if (!Number.isInteger(a) || !Number.isInteger(b) || b < 2 || b > 10 || a < 1 || a >= b) return '';
  const wa = numberWords(a, lang), wb = numberWords(b, lang);
  if (DEN[lang]) {
    const [one, many] = DEN[lang][b];
    const head = { en: 'one', es: 'un', fr: 'un', de: 'ein', pt: 'um' }[lang];
    return `${a === 1 ? head : wa} ${a === 1 ? one : many}`;
  }
  switch (lang) {
    case 'id': {
      if (b === 2) return 'setengah';
      const den = b === 4 ? 'empat' : wb;
      return a === 1 ? `seper${den}` : `${wa} per${den}`;
    }
    case 'zh': return `${wb}分之${wa}`;
    case 'ko': return `${wb}분의 ${wa}`;
    case 'hi': {
      if (b === 2) return 'आधा';
      if (b === 3) return `${wa} तिहाई`;
      if (b === 4) return `${wa} चौथाई`;
      return `${wa} बटा ${wb}`;
    }
    case 'bn': return b === 2 ? 'অর্ধেক' : `${wb} ভাগের ${wa}`;
    case 'my': return b === 2 ? 'တစ်ဝက်' : `${wb}ပုံ ${wa}ပုံ`;
    default: return '';
  }
}

/** 小数（"3.14" のような文字列）の読み方。小数点以下は1けたずつ読む言語と、数として読む言語がある */
export function decimalWords(text, lang) {
  const m = /^(\d{1,5})\.(\d{1,3})$/.exec(String(text));
  if (!m || !INT[lang]) return '';
  const whole = numberWords(Number(m[1]), lang);
  const digits = [...m[2]].map((d) => numberWords(Number(d), lang));
  const frac = m[2].startsWith('0') || m[2].length === 1 ? digits.join(' ') : numberWords(Number(m[2]), lang);
  switch (lang) {
    case 'en': return `${whole} point ${digits.join(' ')}`;
    case 'de': return `${whole} Komma ${digits.join(' ')}`;
    case 'id': return `${whole} koma ${digits.join(' ')}`;
    case 'es': return `${whole} coma ${frac}`;
    case 'fr': return `${whole} virgule ${frac}`;
    case 'pt': return `${whole} vírgula ${frac}`;
    case 'zh': return `${whole}点${digits.join('')}`;
    case 'ko': return `${whole} 점 ${digits.join('')}`;
    case 'hi': return `${whole} दशमलव ${digits.join(' ')}`;
    case 'bn': return `${whole} দশমিক ${digits.join(' ')}`;
    case 'my': return `${whole} ဒသမ ${digits.join(' ')}`;
    default: return '';
  }
}

/** パーセントの読み方（0〜100） */
export function percentWords(n, lang) {
  if (!Number.isInteger(n) || n < 0 || n > 100) return '';
  const w = numberWords(n, lang);
  return {
    en: `${w} percent`, es: `${w} por ciento`, fr: `${w} pour cent`, de: `${w} Prozent`, pt: `${w} por cento`, id: `${w} persen`,
    zh: `百分之${w}`, ko: `${w} 퍼센트`, hi: `${w} प्रतिशत`, bn: `${w} শতাংশ`, my: `${w} ရာခိုင်နှုန်း`,
  }[lang] ?? '';
}

/**
 * 入力欄の値（「12,800」「12800円」など）を 0〜99,999 の整数にする。だめなら null。
 * 数字・カンマ・全角数字・末尾の「円」だけを受け付ける
 */
export function parseAmount(input) {
  const s = String(input ?? '').trim().replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/円$/, '');
  if (!/^\d{1,3}(,\d{3})*$|^\d{1,5}$/.test(s)) return null;
  const n = Number(s.replace(/,/g, ''));
  return Number.isInteger(n) && n >= 0 && n <= MAX_NUMBER ? n : null;
}

/** 数字の書き方（12,800 のようにカンマ区切り） */
export const formatNumber = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
