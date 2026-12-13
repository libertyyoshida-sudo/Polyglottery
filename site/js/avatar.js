// なかまの顔イラスト。画像は scripts/gen-portraits.mjs が生成したオリジナルのSVG（site/img/chars/）。
/**
 * @param {import('./characters.js').Character} ch
 * @param {{ size?: number, locked?: boolean }} opts
 */
export function avatar(ch, { size = 64, locked = false } = {}) {
  const img = document.createElement('img');
  img.className = 'avatar';
  img.src = locked ? 'img/chars/locked.svg' : `img/chars/${ch.id}.svg`;
  img.width = size;
  img.height = size;
  img.alt = locked ? 'まだ出会っていないなかま' : `${ch.name}（${ch.accent}）`;
  img.decoding = 'async';
  return img;
}
