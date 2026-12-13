import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCRIPTS, findLetter, startOf, strokeTimeline, fitBox, overlapsEarlier } from '../site/js/scripts.js';

test('文字の種類: ハングル・デーヴァナーガリー・ベンガル・ミャンマー・キリル・ギリシャ・タイ・アラビア・ヘブライ・シンハラ', () => {
  assert.deepEqual(SCRIPTS.map((s) => s.id), ['hangul', 'devanagari', 'bengali', 'myanmar', 'cyrillic', 'greek', 'thai', 'arabic', 'hebrew', 'sinhala']);
  const count = (id) => SCRIPTS.find((s) => s.id === id).letters.length;
  assert.equal(count('hangul'), 24, '基本の子音14＋母音10');
  assert.equal(count('cyrillic'), 33, 'ロシア語の33文字');
  assert.equal(count('greek'), 24);
  assert.equal(count('arabic'), 28);
  assert.equal(count('hebrew'), 22);
  for (const s of SCRIPTS) {
    assert.ok(s.name && s.intro && s.lang && /^[a-z]{2}-[A-Z]{2}$/.test(s.speech), s.id);
    assert.ok(s.letters.length >= 6, s.id);
    assert.equal(new Set(s.letters.map((l) => l.ch)).size, s.letters.length, `${s.id} の文字が重複`);
  }
});

test('どの文字にも 名前・音・読み・ひとこと・書き順（正しい形の path）がある', () => {
  // 使ってよい命令（絶対座標の M L H V Q A）と数だけ。字句に分けて確かめる（正規表現の入れ子の繰り返しを避ける）
  const tokensOk = (d) => /^M/.test(d) && d.split(/[\s,]+/).filter(Boolean).every((t) => /^[MLHVQA]?-?\d+(\.\d+)?$/.test(t));
  for (const s of SCRIPTS) {
    for (const l of s.letters) {
      const where = `${s.id} ${l.ch}`;
      assert.ok(l.name && l.sound && l.kana && l.note && l.say, where);
      assert.ok(l.strokes.length >= 1 && l.strokes.length <= 6, where);
      for (const d of l.strokes) {
        assert.ok(tokensOk(d), `${where}: ${d}`);
        const p = startOf(d);
        assert.ok(p && p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 100, `${where}: 書きはじめがマスの中`);
      }
    }
  }
});

test('URLから来る値を検証する（存在しない・プロトタイプのキー・範囲外は文字なし）', () => {
  assert.equal(findLetter('__proto__', 0), null);
  assert.equal(findLetter('constructor', 0), null);
  assert.equal(findLetter('nope', 0), null);
  assert.equal(findLetter('hangul', '99').letter, null);
  assert.equal(findLetter('hangul', '-1').letter, null);
  assert.equal(findLetter('hangul', '1.5').letter, null);
  assert.equal(findLetter('hangul', '0').letter.ch, 'ㄱ');
  assert.equal(findLetter('thai', 0).letter.ch, 'ก');
  assert.equal(findLetter('cyrillic', 32).letter.ch, 'Я');
  assert.equal(findLetter('cyrillic', 33).letter, null);
});

test('書き順の時間割は1画ずつ順に進み、ゆっくりは遅い', () => {
  const fast = strokeTimeline(3);
  const slow = strokeTimeline(3, true);
  assert.equal(fast.length, 3);
  for (let i = 1; i < 3; i++) assert.ok(fast[i].delay >= fast[i - 1].delay + fast[i - 1].dur);
  assert.ok(slow[2].delay > fast[2].delay && slow[0].dur > fast[0].dur);
});

test('通り道を文字の形に合わせる変換（縦線・横線だけでも倍率が決まる）', () => {
  const f = fitBox({ x: 20, y: 20, width: 60, height: 60 }, { x: 35, y: 30, width: 30, height: 30 });
  assert.equal(f.sx, 0.5); assert.equal(f.sy, 0.5);
  assert.equal(20 * f.sx + f.tx, 35); assert.equal(20 * f.sy + f.ty, 30);
  const v = fitBox({ x: 50, y: 12, width: 0, height: 76 }, { x: 48, y: 20, width: 4, height: 38 });
  assert.equal(v.sx, v.sy, '縦線だけのときは同じ倍率');
  const dot = fitBox({ x: 50, y: 50, width: 0, height: 0 }, { x: 0, y: 0, width: 10, height: 10 });
  assert.equal(dot.sx, 1);
});

test('同じ場所から書きはじめる画の番号は重ならないようにずらす対象になる', () => {
  const pts = [{ x: 28, y: 26 }, { x: 28, y: 26 }, { x: 70, y: 20 }, null];
  assert.equal(overlapsEarlier(pts, 0), false);
  assert.equal(overlapsEarlier(pts, 1), true);
  assert.equal(overlapsEarlier(pts, 2), false);
  assert.equal(overlapsEarlier(pts, 3), false);
});
