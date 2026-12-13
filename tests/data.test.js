import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LANGS, PASSAGES, OUTPUT_PROMPTS } from '../site/js/data.js';

test('多読素材は日本語訳・カタカナ読みと行数が一致', () => {
  for (const lang of Object.keys(LANGS)) assert.equal(PASSAGES[lang].length, PASSAGES.ja.length);
  assert.equal(PASSAGES.enKana.length, PASSAGES.en.length);
  assert.ok(OUTPUT_PROMPTS.length > 0);
});
