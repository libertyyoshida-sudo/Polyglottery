import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hangulToKana, readingOf } from '../site/js/reading.js';
import { PHRASES, chunksOf, buildUp } from '../site/js/phrases.js';
import { EN_READING } from '../site/js/tl/en-reading.js';
import { PASSAGES } from '../site/js/data.js';
import { PINYIN } from '../site/js/tl/zh-pinyin.js';
import { TL } from '../site/js/tl/index.js';
import { SCENE_PACKS } from '../site/js/scenes.js';
import { CHARACTER_BY_ID } from '../site/js/characters.js';

test('韓国語: 基本の読み', () => {
  assert.equal(hangulToKana('안녕하세요'), 'アンニョンハセヨ');
  assert.equal(hangulToKana('고마워요'), 'コマウォヨ');
  assert.equal(hangulToKana('상추'), 'サンチュ');
  assert.equal(hangulToKana('어서 오세요! 몇 분이세요?'), 'オソ オセヨ! ミョッ プニセヨ?');
});

test('韓国語: 音のつながりの規則', () => {
  assert.equal(hangulToKana('있어요'), 'イッソヨ', '連音化（ㅆ）');
  assert.equal(hangulToKana('일본에서'), 'イルボネソ', '連音化');
  assert.equal(hangulToKana('감사합니다'), 'カムサハムニダ', '鼻音化');
  assert.equal(hangulToKana('먹는'), 'モンヌン', '鼻音化');
  assert.equal(hangulToKana('좋아요'), 'チョアヨ', 'ㅎの脱落');
  assert.equal(hangulToKana('좋다'), 'チョタ', '激音化');
  assert.equal(hangulToKana('축하해요'), 'チュカヘヨ', '激音化');
  assert.equal(hangulToKana('괜찮아요'), 'クェンチャナヨ', '二重パッチム＋ㅎ');
  assert.equal(hangulToKana('없어요'), 'オプソヨ', '二重パッチム');
  assert.equal(hangulToKana('몰라요'), 'モルラヨ', '流音');
  assert.equal(hangulToKana('신라'), 'シルラ', '流音化');
  assert.equal(hangulToKana('할까요'), 'ハルッカヨ', '濃音');
  assert.equal(hangulToKana('뭐예요'), 'ムォエヨ');
  assert.equal(hangulToKana('천천히'), 'チョンチョニ', 'ㅎの弱化');
  assert.equal(hangulToKana('미안해요'), 'ミアネヨ', 'ㅎの弱化');
  assert.equal(hangulToKana('같이'), 'カチ', '口蓋音化');
  assert.equal(hangulToKana('학교'), 'ハッキョ', '促音');
  assert.equal(hangulToKana('죄송합니다'), 'チェソンハムニダ');
  assert.equal(hangulToKana('잘 지내요'), 'チャル ジネヨ', '語をまたいで濁る');
  assert.equal(hangulToKana('물 좀 주세요'), 'ムル ジョム ジュセヨ');
});

/** 中国語の文に含まれるすべての文 */
function allChinese() {
  const set = new Set([...Object.values(TL.zh.TEXT), ...TL.zh.PASSAGE]);
  for (const p of SCENE_PACKS) for (const sc of p.scenes) for (const ph of sc.phrases) set.add(ph.zh);
  return [...set];
}

test('中国語: すべての文にピンインがあり、漢字（と数字）と音節の数が合う', () => {
  for (const zh of allChinese()) {
    const py = readingOf(zh, 'zh');
    assert.ok(py, `ピンインがない: ${zh}`);
    const latin = zh.match(/[A-Za-z][A-Za-z-]*/g) || [];
    const chars = [...zh].filter((c) => /[一-鿿0-9]/.test(c)).length;
    const tokens = py.split(/[\s,.!?…]+/).filter(Boolean).filter((t) => !latin.includes(t));
    // 儿化（nǎr・zhèr・huìr）は2文字で1音節
    const syllables = tokens.reduce((n, t) => n + (/r$/.test(t) && t.length > 2 ? 2 : 1), 0);
    assert.equal(syllables, chars, `${zh} → ${py}`);
    assert.match(py, /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/, `声調記号: ${zh}`);
  }
  assert.ok(PINYIN[CHARACTER_BY_ID.xiaoyu.hello], 'なかまのあいさつにも');
});

test('読み方を付けない言語・表にない文は空', () => {
  assert.equal(readingOf('Hello', 'en'), '');
  assert.equal(readingOf('Hola', 'es'), '');
  assert.equal(readingOf('知らない文', 'zh'), '');
});

test('韓国語の文すべてにカタカナの読みが付き、ハングルが残らない', () => {
  const ko = [...Object.values(TL.ko.TEXT), ...TL.ko.PASSAGE];
  for (const p of SCENE_PACKS) for (const sc of p.scenes) for (const ph of sc.phrases) ko.push(ph.ko);
  for (const t of ko) {
    const r = readingOf(t, 'ko');
    assert.ok(r && !/[가-힣]/.test(r), t);
  }
});

test('中国語: 練習で積み上げる途中の文にもピンインが付く', () => {
  assert.equal(readingOf('你好吗？', 'zh'), 'Nǐ hǎo ma?');
  assert.equal(readingOf('嗨！ 你好吗？', 'zh'), 'Hāi! Nǐ hǎo ma?');
  for (const p of PHRASES) {
    for (const line of buildUp(chunksOf(p, 'zh'))) {
      assert.ok(readingOf(line, 'zh'), `${p.id}: ${line}`);
    }
  }
});

test('ヒンディー語・ベンガル語: かくれ母音を落とし、同じ子音の重なりは ッ', () => {
  assert.equal(readingOf('नमस्ते! आप कैसे हैं?', 'hi'), 'ナマステー! アープ ケーセー ヘーン?');
  assert.equal(readingOf('धन्यवाद।', 'hi'), 'ダンニャワード。');
  assert.equal(readingOf('आपका मतलब क्या है?', 'hi'), 'アープカー マトラブ キャー ヘー?');
  assert.equal(readingOf('अच्छा।', 'hi'), 'アッチャー。');
  assert.equal(readingOf('मैं एक दफ़्तर में काम करता हूँ।', 'hi'), 'メーン エーク ダフタル メーン カーム カルター フーン。');
  assert.equal(readingOf('কেমন আছেন?', 'bn'), 'ケモン アチェン?');
  assert.equal(readingOf('ধন্যবাদ।', 'bn'), 'ドンノバド。');
  assert.equal(readingOf('সমস্যা নেই।', 'bn'), 'ショモッシャ ネイ。');
  assert.equal(readingOf('আমি বুঝতে পারছি না।', 'bn'), 'アミ ブジテ パルチ ナ。');
  assert.equal(readingOf('একটু আস্তে বলবেন?', 'bn'), 'エクトゥ アステ ボルベン?');
  // 動詞の過去・未来の形は語末を オ と読む。র と ল は別の音なので ッ にしない
  assert.equal(readingOf('খুব ভালো ছিল!', 'bn'), 'クブ バロ チロ!');
  assert.equal(readingOf('আমি এটা নেব।', 'bn'), 'アミ エタ ネボ。');
  assert.equal(readingOf('ভালো লাগল।', 'bn'), 'バロ ラグロ。');
  assert.equal(readingOf('আপনি কী করলেন?', 'bn'), 'アプニ キ コルレン?');
});

test('ミャンマー語: 末子音・介音・語のあとの濁り', () => {
  assert.equal(readingOf('မင်္ဂလာပါ။ နေကောင်းလား။', 'my'), 'ミンガラーバー。 ネーガウンラー。');
  assert.equal(readingOf('ကျေးဇူးတင်ပါတယ်။', 'my'), 'チェーズーティンバーデー。');
  assert.equal(readingOf('နားမလည်ပါဘူး။', 'my'), 'ナーマレーバーブー。');
  assert.equal(readingOf('ကျွန်တော်လည်းပဲ။', 'my'), 'チャノーレーベー。');
  assert.equal(readingOf('ဝတ်ကြည့်လို့ ရမလား။', 'my'), 'ワッチロ ヤマラー。');
  assert.equal(readingOf('ဖြည်းဖြည်း ပြောပေးပါလား။', 'my'), 'ピェーピェー ピョーベーバーラー。');
});

test('ヒンディー語・ベンガル語・ミャンマー語: すべての文に読み方があり、元の文字が残らない', () => {
  const script = { hi: /[ऀ-ॣ०-ॿ]/u, bn: /[ঀ-৿]/u, my: /[က-႟]/u };
  for (const lang of ['hi', 'bn', 'my']) {
    for (const text of [...Object.values(TL[lang].TEXT), ...TL[lang].PASSAGE]) {
      const r = readingOf(text, lang);
      assert.ok(r, `${lang}: ${text}`);
      assert.ok(!script[lang].test(r) && !r.includes('undefined'), `${lang}: ${text} → ${r}`);
      for (const line of buildUp(text.split(' '))) assert.ok(readingOf(line, lang), `${lang}: ${line}`);
    }
  }
});

test('英語: 発音記号と、音のつながりを反映したカタカナの2行', () => {
  assert.equal(readingOf('How do you say this in English?', 'en'), '/haʊɾəjə seɪ ðɪs ɪ‿ˈnɪŋɡlɪʃ/\nハウダユ セイディス イニングリッシュ？');
  assert.equal(readingOf('in English?', 'en'), '/ɪ‿ˈnɪŋɡlɪʃ/\nイニングリッシュ？');
  assert.equal(readingOf('I got it.', 'en'), '/aɪ ˈɡɑ‿ɾɪ(t)/\nアイ ガリッ');
});

test('英語: 99フレーズ・会話集・多読のすべてに読み方があり、かたまりの数が合う', () => {
  for (const p of PHRASES) {
    const e = EN_READING[p.en];
    assert.ok(e, p.en);
    assert.equal(p.chunks.join(' '), p.en, `チャンクと文: ${p.id}`);
    assert.equal(e[0].split(' | ').length, p.chunks.length, `発音記号のかたまり: ${p.en}`);
    assert.equal(e[1].split(' | ').length, p.chunks.length, `カタカナのかたまり: ${p.en}`);
    for (const line of buildUp(p.chunks)) assert.match(readingOf(line, 'en'), /^\/.+\/\n.+$/u, line);
  }
  const lines = [...PASSAGES.en];
  for (const pk of SCENE_PACKS) for (const sc of pk.scenes) for (const ph of sc.phrases) lines.push(ph.en);
  for (const en of lines) {
    const r = readingOf(en, 'en');
    assert.match(r, /^\/[^|a-zA-Z]*[a-zæðŋɑɔəɚɛɪʃʊʌʒθ][^|]*\/\n[^|a-zA-Z]+$/u, `${en} → ${r}`);
  }
});
