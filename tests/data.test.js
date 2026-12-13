import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LANGS, itemsFor, ITEM_COUNT, PASSAGES, PATTERNS } from '../site/js/data.js';

test('全言語で項目が揃い、意味IDが一意', () => {
  for (const lang of Object.keys(LANGS)) {
    const items = itemsFor(lang);
    assert.equal(items.length, ITEM_COUNT);
    assert.equal(new Set(items.map((i) => i.id)).size, ITEM_COUNT);
    for (const i of items) {
      assert.match(i.id, /^[a-z0-9-]{1,40}$/);
      assert.ok(i.text.trim() && i.ja.trim());
    }
  }
  assert.throws(() => itemsFor('xx'));
});

test('多読素材と型は日本語訳と行数が一致', () => {
  for (const lang of Object.keys(LANGS)) {
    assert.equal(PASSAGES[lang].length, PASSAGES.ja.length);
    for (const p of PATTERNS) assert.ok(p[lang].includes('___'));
  }
});
