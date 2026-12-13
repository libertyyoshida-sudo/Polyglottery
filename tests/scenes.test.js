import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCENE_PACKS, SCENE_LANGS, findScene, sceneLang, sceneCount } from '../site/js/scenes.js';
import { LANG_CODES } from '../site/js/languages.js';

test('日常編・旅行編・バイト編があり、バイト編に焼肉屋・ホテル・旅館・飲食店がある', () => {
  assert.deepEqual(SCENE_PACKS.map((p) => p.id), ['daily', 'travel', 'job']);
  const job = SCENE_PACKS.find((p) => p.id === 'job').scenes.map((s) => s.id);
  for (const id of ['yakiniku', 'hotel-front', 'ryokan', 'restaurant-staff']) assert.ok(job.includes(id), id);
  assert.ok(sceneCount() >= 70);
});

test('どのフレーズにも 日本語・英語・韓国語・中国語 がそろい、IDは場面の中で一意', () => {
  for (const code of SCENE_LANGS) assert.ok(LANG_CODES.includes(code));
  for (const pack of SCENE_PACKS) {
    for (const sc of pack.scenes) {
      assert.ok(SCENE_LANGS.includes(sc.lang) && sc.tip && sc.title, sc.id);
      assert.equal(new Set(sc.phrases.map((p) => p.id)).size, sc.phrases.length, sc.id);
      for (const ph of sc.phrases) {
        assert.match(ph.id, /^[a-z0-9-]+$/);
        assert.ok(['me', 'them'].includes(ph.who), `${sc.id}.${ph.id}`);
        for (const k of ['ja', ...SCENE_LANGS]) assert.ok(ph[k] && ph[k].trim(), `${sc.id}.${ph.id}.${k}`);
        assert.notEqual(ph.ko, ph.en);
        assert.match(ph.ko, /[가-힣]/, `${sc.id}.${ph.id} の韓国語`);
        assert.match(ph.zh, /[一-鿿]/, `${sc.id}.${ph.id} の中国語`);
      }
    }
  }
});

test('バイト編は、お客さんから聞く文（them）も練習できる', () => {
  for (const sc of SCENE_PACKS.find((p) => p.id === 'job').scenes) {
    assert.ok(sc.phrases.some((p) => p.who === 'them'), sc.id);
    assert.ok(sc.phrases.filter((p) => p.who === 'me').length >= 5, sc.id);
  }
});

test('焼肉屋は韓国語から。選んだ言語（英・韓・中）があればそちらを使う', () => {
  const { scene } = findScene('job', 'yakiniku');
  assert.equal(sceneLang(scene, null), 'ko');
  assert.equal(sceneLang(scene, 'fr'), 'ko');
  assert.equal(sceneLang(scene, 'zh'), 'zh');
  assert.equal(sceneLang(scene, 'en'), 'en');
});

test('URLから来る値: 存在しない・プロトタイプのキーは null', () => {
  assert.equal(findScene('travel', 'nope'), null);
  assert.equal(findScene('__proto__', 'x'), null);
  assert.equal(findScene('constructor', 'x'), null);
  assert.ok(findScene('travel', 'hotel-guest'));
});

test('日常編に 自己紹介・世間話・道案内・毎日の暮らし・いつも使うひとこと がある', () => {
  const daily = SCENE_PACKS.find((p) => p.id === 'daily').scenes.map((s) => s.id);
  assert.deepEqual(daily, ['self-intro', 'small-talk', 'directions', 'daily-life', 'handy']);
  assert.ok(sceneCount() >= 110);
});
