import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NUMBER_LANGS, numberWords, yenWords, mathWords, fractionWords, decimalWords, percentWords, parseAmount, formatNumber } from '../site/js/numbers.js';
import { LANG_CODES } from '../site/js/languages.js';
import { readingOf } from '../site/js/reading.js';

test('アプリのすべての言語で数を読める', () => {
  assert.deepEqual([...NUMBER_LANGS].sort(), [...LANG_CODES].sort());
  for (const lang of NUMBER_LANGS) {
    for (const n of [0, 1, 7, 10, 11, 15, 20, 21, 47, 80, 99, 100, 101, 110, 999, 1000, 1001, 1980, 9999, 10000, 12800, 19800, 20000, 99999]) {
      const w = numberWords(n, lang);
      assert.ok(w && !/undefined|NaN/.test(w), `${lang} ${n}: ${w}`);
    }
    assert.equal(numberWords(100000, lang), '');
    assert.equal(numberWords(-1, lang), '');
    assert.equal(numberWords(1.5, lang), '');
  }
});

test('言語ごとの読み方（よく間違える形）', () => {
  assert.equal(numberWords(12800, 'en'), 'twelve thousand eight hundred');
  assert.equal(numberWords(21, 'es'), 'veintiuno');
  assert.equal(yenWords(21000, 'es'), 'veintiún mil yenes');
  assert.equal(numberWords(100, 'es'), 'cien');
  assert.equal(numberWords(71, 'fr'), 'soixante et onze');
  assert.equal(numberWords(80, 'fr'), 'quatre-vingts');
  assert.equal(numberWords(80000, 'fr'), 'quatre-vingt mille');
  assert.equal(numberWords(200, 'fr'), 'deux cents');
  assert.equal(numberWords(201, 'fr'), 'deux cent un');
  assert.equal(numberWords(21, 'de'), 'einundzwanzig');
  assert.equal(numberWords(12800, 'de'), 'zwölftausendachthundert');
  assert.equal(yenWords(1, 'de'), 'ein Yen');
  assert.equal(numberWords(12800, 'pt'), 'doze mil e oitocentos');
  assert.equal(numberWords(1234, 'pt'), 'mil duzentos e trinta e quatro');
  assert.equal(numberWords(1100, 'id'), 'seribu seratus');
  assert.equal(numberWords(11, 'id'), 'sebelas');
  assert.equal(numberWords(12800, 'zh'), '一万两千八百');
  assert.equal(numberWords(1005, 'zh'), '一千零五');
  assert.equal(numberWords(15, 'zh'), '十五');
  assert.equal(numberWords(110, 'zh'), '一百一十');
  assert.equal(numberWords(12800, 'ko'), '만 이천팔백');
  assert.equal(numberWords(10, 'ko'), '십');
  assert.equal(numberWords(12800, 'hi'), 'बारह हज़ार आठ सौ');
  assert.equal(numberWords(49, 'hi'), 'उनचास');
  assert.equal(numberWords(12800, 'bn'), 'বারো হাজার আটশো');
  assert.equal(numberWords(25, 'my'), 'နှစ်ဆယ့်ငါး');
  assert.equal(numberWords(12800, 'my'), 'တစ်သောင်း နှစ်ထောင့်ရှစ်ရာ');
});

test('ヒンディー語・ベンガル語は1〜99の表がそろっている（不規則なので）', () => {
  const hi = new Set(), bn = new Set();
  for (let n = 0; n < 100; n++) { hi.add(numberWords(n, 'hi')); bn.add(numberWords(n, 'bn')); }
  assert.equal(hi.size, 100);
  assert.equal(bn.size, 100);
});

test('お金（1万円台）・計算・分数・小数・パーセント', () => {
  assert.equal(yenWords(12800, 'en'), 'twelve thousand eight hundred yen');
  assert.equal(yenWords(12800, 'zh'), '一万两千八百日元');
  assert.equal(yenWords(12800, 'ko'), '만 이천팔백 엔');
  assert.equal(mathWords(3, '+', 4, 'en').words, 'three plus four equals seven');
  assert.equal(mathWords(6, '×', 7, 'zh').words, '六乘以七等于四十二');
  assert.equal(mathWords(3, '+', 4, 'ko').words, '삼 더하기 사는 칠');
  assert.equal(mathWords(10, '-', 3, 'ko').words, '십 빼기 삼은 칠');
  assert.equal(mathWords(20, '÷', 4, 'en').expr, '20 ÷ 4 = 5');
  assert.equal(mathWords(7, '÷', 2, 'en'), null, '割り切れない');
  assert.equal(mathWords(3, '-', 7, 'en'), null, 'マイナスにならない');
  assert.equal(fractionWords(3, 4, 'en'), 'three quarters');
  assert.equal(fractionWords(1, 3, 'en'), 'one third');
  assert.equal(fractionWords(2, 3, 'fr'), 'deux tiers');
  assert.equal(fractionWords(3, 4, 'zh'), '四分之三');
  assert.equal(fractionWords(3, 4, 'ko'), '사분의 삼');
  assert.equal(fractionWords(1, 4, 'id'), 'seperempat');
  assert.equal(fractionWords(4, 3, 'en'), '');
  assert.equal(decimalWords('3.14', 'en'), 'three point one four');
  assert.equal(decimalWords('3.14', 'es'), 'tres coma catorce');
  assert.equal(decimalWords('0.05', 'fr'), 'zéro virgule zéro cinq');
  assert.equal(decimalWords('3.14', 'zh'), '三点一四');
  assert.equal(decimalWords('abc', 'en'), '');
  assert.equal(percentWords(25, 'en'), 'twenty-five percent');
  assert.equal(percentWords(25, 'zh'), '百分之二十五');
  assert.equal(percentWords(101, 'en'), '');
  for (const lang of NUMBER_LANGS) {
    for (const s of [yenWords(19800, lang), mathWords(6, '×', 7, lang)?.words, fractionWords(3, 4, lang), decimalWords('0.5', lang), percentWords(50, lang)]) {
      assert.ok(s && !/undefined|NaN/.test(s), `${lang}: ${s}`);
    }
  }
});

test('中国語・韓国語・ヒンディー語などの数にも読み方が付く', () => {
  assert.equal(readingOf('一万两千八百日元', 'zh'), 'yí wàn liǎng qiān bā bǎi rì yuán');
  assert.equal(readingOf('一千零五', 'zh'), 'yì qiān líng wǔ');
  assert.equal(readingOf('三点一四', 'zh'), 'sān diǎn yī sì');
  for (const lang of ['zh', 'ko', 'hi', 'bn', 'my']) {
    for (const s of [yenWords(12800, lang), mathWords(3, '+', 4, lang).words, fractionWords(3, 4, lang), decimalWords('3.14', lang), percentWords(25, lang)]) {
      assert.ok(readingOf(s, lang), `${lang}: ${s}`);
    }
  }
});

test('入力欄の値は 0〜99,999 の整数だけ受け付ける', () => {
  assert.equal(parseAmount('12,800'), 12800);
  assert.equal(parseAmount('12800円'), 12800);
  assert.equal(parseAmount('１２８００'), 12800);
  assert.equal(parseAmount(' 0 '), 0);
  for (const bad of ['', '100000', '-5', '1.5', '12,80', 'abc', '<b>1</b>', '1e3', null]) assert.equal(parseAmount(bad), null, String(bad));
  assert.equal(formatNumber(12800), '12,800');
});
