// ヒンディー語（デーヴァナーガリー）・ベンガル語（ベンガル文字）→ カタカナ（純粋関数・目安）。
// 文字を「子音のかたまり＋母音」に分け、書いても読まない母音（ヒンディー語の a、ベンガル語の o）を
// 規則で落としてから、カタカナにする。
//  - 語末のかくれ母音は読まない（ナマステ・ダンニャワード）
//  - 母音＋子音1つ＋[かくれ母音]＋子音1つ＋母音 の [ ] は読まない（मतलब → マトラブ、করতা → カルター）
//  - 同じ子音が続くと ッ、鼻音が子音の前に来ると ン
//  - ベンガル語の য-phala（্য）は語頭で エ、語中で子音を重ねる（ধন্যবাদ → ドンノバド）

/** 子音 × 母音（a i u e o）のカタカナ */
const ROW = {
  '': ['ア', 'イ', 'ウ', 'エ', 'オ'], k: ['カ', 'キ', 'ク', 'ケ', 'コ'], g: ['ガ', 'ギ', 'グ', 'ゲ', 'ゴ'],
  c: ['チャ', 'チ', 'チュ', 'チェ', 'チョ'], j: ['ジャ', 'ジ', 'ジュ', 'ジェ', 'ジョ'],
  t: ['タ', 'ティ', 'トゥ', 'テ', 'ト'], d: ['ダ', 'ディ', 'ドゥ', 'デ', 'ド'], n: ['ナ', 'ニ', 'ヌ', 'ネ', 'ノ'],
  p: ['パ', 'ピ', 'プ', 'ペ', 'ポ'], f: ['ファ', 'フィ', 'フ', 'フェ', 'フォ'], b: ['バ', 'ビ', 'ブ', 'ベ', 'ボ'],
  m: ['マ', 'ミ', 'ム', 'メ', 'モ'], y: ['ヤ', 'イ', 'ユ', 'イェ', 'ヨ'], r: ['ラ', 'リ', 'ル', 'レ', 'ロ'], l: ['ラ', 'リ', 'ル', 'レ', 'ロ'],
  w: ['ワ', 'ウィ', 'ウ', 'ウェ', 'ウォ'], s: ['サ', 'スィ', 'ス', 'セ', 'ソ'], sh: ['シャ', 'シ', 'シュ', 'シェ', 'ショ'],
  h: ['ハ', 'ヒ', 'フ', 'ヘ', 'ホ'], z: ['ザ', 'ズィ', 'ズ', 'ゼ', 'ゾ'], ng: ['ンガ', 'ンギ', 'ング', 'ンゲ', 'ンゴ'],
  ny: ['ニャ', 'ニ', 'ニュ', 'ニェ', 'ニョ'],
  ky: ['キャ', 'キ', 'キュ', 'キェ', 'キョ'], gy: ['ギャ', 'ギ', 'ギュ', 'ギェ', 'ギョ'], py: ['ピャ', 'ピ', 'ピュ', 'ピェ', 'ピョ'],
  by: ['ビャ', 'ビ', 'ビュ', 'ビェ', 'ビョ'], my: ['ミャ', 'ミ', 'ミュ', 'ミェ', 'ミョ'], ry: ['リャ', 'リ', 'リュ', 'リェ', 'リョ'],
  hy: ['ヒャ', 'ヒ', 'ヒュ', 'ヒェ', 'ヒョ'],
};
/** 母音が付かない子音 */
const CODA = { k: 'ク', g: 'グ', c: 'チ', j: 'ジ', t: 'ト', d: 'ド', n: 'ン', p: 'プ', f: 'フ', b: 'ブ', m: 'ム', y: 'イ', r: 'ル', l: 'ル', w: 'ウ', s: 'ス', sh: 'シュ', h: 'フ', z: 'ズ', ng: 'ン', ny: 'ン' };
const VI = { a: 0, i: 1, u: 2, e: 3, o: 4 };

/** 子音の行と母音（a i u e o）からカタカナ */
export const kanaOf = (row, v) => (ROW[row] || ROW[''])[VI[v] ?? 0];
export const codaOf = (c) => CODA[c] ?? '';

const LANG = {
  hi: {
    word: /[ऀ-ॣ०-ॿ‌‍]+/gu,
    inherent: 'a', long: true,
    cons: {
      क: 'k', ख: 'k', ग: 'g', घ: 'g', ङ: 'ng', च: 'c', छ: 'c', ज: 'j', झ: 'j', ञ: 'ny', ट: 't', ठ: 't', ड: 'd', ढ: 'd', ण: 'n',
      त: 't', थ: 't', द: 'd', ध: 'd', न: 'n', प: 'p', फ: 'p', ब: 'b', भ: 'b', म: 'm', य: 'y', र: 'r', ल: 'l', व: 'w',
      श: 'sh', ष: 'sh', स: 's', ह: 'h', क़: 'k', ख़: 'k', ग़: 'g', ज़: 'z', ड़: 'r', ढ़: 'r', फ़: 'f', य़: 'y',
    },
    nukta: { k: 'k', g: 'g', j: 'z', d: 'r', p: 'f' },
    // 母音記号と独立母音 → [母音, 長い]
    signs: { 'ा': 'aa', 'ि': 'i', 'ी': 'ii', 'ु': 'u', 'ू': 'uu', 'ृ': 'ri', 'ॅ': 'ee', 'े': 'ee', 'ै': 'ee', 'ॉ': 'oo', 'ो': 'oo', 'ौ': 'oo' },
    vowels: { अ: 'a', आ: 'aa', इ: 'i', ई: 'ii', उ: 'u', ऊ: 'uu', ऋ: 'ri', ऍ: 'ee', ए: 'ee', ऐ: 'ee', ऑ: 'oo', ओ: 'oo', औ: 'oo' },
    virama: '्', nasal: 'ंँ', nuktaMark: '़',
  },
  bn: {
    word: /[ঀ-৿‌‍]+/gu,
    inherent: 'o', long: false,
    cons: {
      ক: 'k', খ: 'k', গ: 'g', ঘ: 'g', ঙ: 'ng', চ: 'c', ছ: 'c', জ: 'j', ঝ: 'j', ঞ: 'n', ট: 't', ঠ: 't', ড: 'd', ঢ: 'd', ণ: 'n',
      ত: 't', থ: 't', দ: 'd', ধ: 'd', ন: 'n', প: 'p', ফ: 'f', ব: 'b', ভ: 'b', ম: 'm', য: 'j', র: 'r', ল: 'l',
      শ: 'sh', ষ: 'sh', স: 'S', হ: 'h', ড়: 'r', ঢ়: 'r', য়: 'y', ৎ: 't',
    },
    nukta: { d: 'r', j: 'y' },
    signs: { 'া': 'a', 'ি': 'i', 'ী': 'i', 'ু': 'u', 'ূ': 'u', 'ৃ': 'ri', 'ে': 'e', 'ৈ': 'oi', 'ো': 'o', 'ৌ': 'ou' },
    vowels: { অ: 'o', আ: 'a', ই: 'i', ঈ: 'i', উ: 'u', ঊ: 'u', ঋ: 'ri', এ: 'e', ঐ: 'oi', ও: 'o', ঔ: 'ou' },
    virama: '্', nasal: 'ংঁ', nuktaMark: '়',
  },
};

/** 1語を「子音のかたまり＋母音」の並びに分ける */
function parseWord(word, L) {
  const units = [];
  let joining = false; // ヴィラーマのあと: 次の子音はかたまりに入る
  for (const ch of word.normalize('NFC')) {
    const last = units[units.length - 1];
    if (L.cons[ch] !== undefined) {
      let c = L.cons[ch];
      if (ch === 'ৎ') { units.push({ cons: ['t'], v: null, nasal: false }); joining = false; continue; }
      if (joining && last) {
        // ベンガル語: য・ব がかたまりの2つ目に来たら「重ねる」印
        if (L === LANG.bn && (ch === 'য' || ch === 'ব') && last.cons.length) c = ch === 'য' ? 'Y' : 'W';
        last.cons.push(c); last.v = L.inherent; last.inh = true;
      } else units.push({ cons: [c], v: L.inherent, inh: true, nasal: false });
      joining = false;
    } else if (L.signs[ch] !== undefined && last) {
      last.v = L.signs[ch]; last.inh = false; joining = false;
    } else if (L.vowels[ch] !== undefined) {
      units.push({ cons: [], v: L.vowels[ch], inh: false, nasal: false }); joining = false;
    } else if (ch === L.virama && last) {
      last.v = null; last.inh = false; joining = true;
    } else if (L.nasal.includes(ch) && last) {
      last.nasal = true;
    } else if (ch === L.nuktaMark && last && last.cons.length) {
      const i = last.cons.length - 1;
      last.cons[i] = L.nukta[last.cons[i]] ?? last.cons[i];
    }
  }
  return units;
}

/** ベンガル語で語末のかくれ母音を「オ」と読む語（動詞の過去・未来の形など） */
const BN_FINAL_O = new Set(['ছিল', 'লাগল', 'কাটল', 'পারব', 'নেব', 'দেব', 'করব', 'বলব', 'যাব', 'খাব', 'হল', 'গেল', 'এল', 'করল', 'বলল', 'দেখল', 'পেল', 'থাকব']);

/** 読まないかくれ母音を落とす */
function dropSchwa(units, lang, word) {
  const n = units.length;
  if (n > 1 && !(lang === 'bn' && BN_FINAL_O.has(word))) {
    const end = units[n - 1];
    if (end.inh && !end.nasal && (lang === 'hi' || end.cons.length === 1)) end.v = null;
  }
  for (let i = n - 2; i >= 1; i--) {
    const u = units[i], prev = units[i - 1], next = units[i + 1];
    if (u.inh && u.v && !u.nasal && u.cons.length === 1 && prev.v && next.cons.length === 1 && next.v) u.v = null;
  }
}

const NASAL = new Set(['n', 'ng', 'ny']);
const YOON = new Set(['k', 'g', 'p', 'b', 'm', 'r', 'h']);

/** 1語 → カタカナ */
function wordToKana(word, lang) {
  const L = LANG[lang];
  const units = parseWord(word, L);
  dropSchwa(units, lang, word.normalize('NFC'));
  if (lang === 'bn') {
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      // স は t・k・p・f の前（স্ত・স্ক など）で s、ほかは sh
      u.cons = u.cons.map((c, j) => (c === 'S' ? (/^[tkpf]$/.test(u.cons[j + 1] ?? '') ? 's' : 'sh') : c));
      // আরও のように かくれ母音のあとの ও は1つの オ
      const nx = units[i + 1];
      if (u.inh && u.v === 'o' && nx && !nx.cons.length && nx.v === 'o') units.splice(i + 1, 1);
    }
  }
  // まず「母音の付かない子音」と「かな」の並びにしてから、ッ・ン を決める
  const segs = [];
  units.forEach((u, idx) => {
    const cons = u.cons.slice();
    let v = u.v;
    // ベンガル語の য-phala・ব-phala: 語頭では母音を エ に（য）または読まない（ব）、語中では前の子音を重ねる
    for (let j = 1; j < cons.length; j++) {
      if (cons[j] !== 'Y' && cons[j] !== 'W') continue;
      if (idx === 0) {
        if (cons[j] === 'Y' && (v === 'a' || u.inh)) v = 'e';
        cons.splice(j, 1); j--;
      } else cons[j] = cons[j - 1];
    }
    if (v === null) {
      for (const c of cons) segs.push({ coda: c });
      if (u.nasal) segs.push({ kana: 'ン', c0: '' });
      return;
    }
    let row = cons.length ? cons.pop() : '';
    let c0 = row;
    // かたまりの最後が y なら拗音（क्या → キャー、धन्यवाद → ダンニャ）
    if (row === 'y' && cons.length) {
      const prev = cons[cons.length - 1];
      if (prev === 'n') { row = 'ny'; c0 = 'ny'; } else if (YOON.has(prev)) { cons.pop(); c0 = prev; row = `${prev}y`; }
    }
    for (const c of cons) segs.push({ coda: c });
    // ベンガル語の য়ে（হয়ে）は「エ」
    if (lang === 'bn' && row === 'y' && v === 'e' && !cons.length) row = '';
    let kana = v === 'ri' ? `${row ? codaOf(row) : ''}リ` : kanaOf(row, v[0]);
    if (L.long && v.length === 2 && v[0] === v[1]) kana += 'ー';
    else if (v === 'oi') kana += 'イ';
    else if (v === 'ou') kana += 'ウ';
    if (u.nasal) kana += 'ン';
    segs.push({ kana, c0 });
  });
  return segs.map((s, i) => {
    if (s.kana !== undefined) return s.kana;
    const c = s.coda, nx = segs[i + 1];
    const nc = nx ? (nx.coda ?? nx.c0) : null;
    if (NASAL.has(c) || (c === 'm' && /^[pbm]/.test(nc ?? ''))) return 'ン';
    if (nc === c) return 'ッ';
    return codaOf(c);
  }).join('');
}

/** ヒンディー語・ベンガル語の文 → カタカナ。ダンダ（।）は句点に */
export function indicToKana(text, lang) {
  const L = LANG[lang];
  if (!L) return '';
  return text.replace(L.word, (w) => wordToKana(w, lang)).replace(/[।॥]/g, '。');
}
