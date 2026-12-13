import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hangulToKana, readingOf } from '../site/js/reading.js';
import { PHRASES, chunksOf, buildUp } from '../site/js/phrases.js';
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

test('読み方を付けない言語は空', () => {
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
