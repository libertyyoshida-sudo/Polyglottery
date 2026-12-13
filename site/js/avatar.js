// なかまのアバター（SVGをDOM APIで組み立てる。外部画像・innerHTML は使わない）
const NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

const HAIR = {
  short: (c) => [el('path', { d: 'M18 34c0-12 7-19 14-19s14 7 14 19c-3-6-8-9-14-9s-11 3-14 9z', fill: c })],
  spiky: (c) => [el('path', { d: 'M17 33l2-10 4 4 3-9 4 6 4-8 3 8 4-6 2 8 3-3 1 10c-4-5-9-8-15-8s-11 3-15 8z', fill: c })],
  long: (c) => [
    el('path', { d: 'M15 50V32c0-11 8-18 17-18s17 7 17 18v18h-6V33c-3-4-7-7-11-7s-8 3-11 7v17z', fill: c }),
  ],
  bob: (c) => [el('path', { d: 'M16 42V31c0-10 7-17 16-17s16 7 16 17v11h-5v-9c-2-4-6-8-11-8s-9 4-11 8v9z', fill: c })],
  bun: (c) => [
    el('circle', { cx: 32, cy: 12, r: 6, fill: c }),
    el('path', { d: 'M18 34c0-11 6-18 14-18s14 7 14 18c-4-5-9-8-14-8s-10 3-14 8z', fill: c }),
  ],
  curly: (c) => [
    ...[[20, 26], [26, 19], [33, 17], [40, 19], [45, 26], [18, 33], [46, 33]].map(([cx, cy]) => el('circle', { cx, cy, r: 6, fill: c })),
  ],
  wrap: (c) => [el('path', { d: 'M13 54V32c0-12 9-20 19-20s19 8 19 20v22h-7V35c-2-5-7-9-12-9s-10 4-12 9v19z', fill: c })],
};

/**
 * @param {import('./characters.js').Character} ch
 * @param {{ size?: number, locked?: boolean, mood?: 'smile'|'wow' }} opts
 */
export function avatar(ch, { size = 64, locked = false, mood = 'smile' } = {}) {
  const svg = el('svg', { viewBox: '0 0 64 64', width: size, height: size, class: 'avatar', role: 'img', 'aria-label': locked ? 'まだ出会っていないなかま' : `${ch.name}（${ch.accent}）` });
  svg.append(el('circle', { cx: 32, cy: 32, r: 32, fill: locked ? '#cfd3dc' : ch.color }));
  if (locked) {
    svg.append(el('circle', { cx: 32, cy: 30, r: 13, fill: '#aeb4c0' }), el('path', { d: 'M12 60c3-11 11-16 20-16s17 5 20 16z', fill: '#aeb4c0' }));
    const q = el('text', { x: 32, y: 36, 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 700, fill: '#ffffff' });
    q.textContent = '?';
    svg.append(q);
    return svg;
  }
  // からだ
  svg.append(el('path', { d: 'M12 62c3-12 11-17 20-17s17 5 20 17z', fill: '#ffffff', opacity: 0.9 }));
  // 後ろ髪（ロング系）
  const hair = (HAIR[ch.hairStyle] || HAIR.short)(ch.hair);
  if (ch.hairStyle === 'long' || ch.hairStyle === 'wrap') svg.append(...hair);
  // 顔
  svg.append(el('ellipse', { cx: 32, cy: 33, rx: 13, ry: 14, fill: ch.skin }));
  if (ch.hairStyle !== 'long' && ch.hairStyle !== 'wrap') svg.append(...hair);
  else svg.append(el('path', { d: 'M19 30c2-7 7-11 13-11s11 4 13 11c-4-3-8-4-13-4s-9 1-13 4z', fill: ch.hair }));
  // 目・口・ほお
  svg.append(el('circle', { cx: 27, cy: 34, r: 1.8, fill: '#1d2433' }), el('circle', { cx: 37, cy: 34, r: 1.8, fill: '#1d2433' }));
  svg.append(el('circle', { cx: 23.5, cy: 39, r: 2.2, fill: '#ff8fa3', opacity: 0.45 }), el('circle', { cx: 40.5, cy: 39, r: 2.2, fill: '#ff8fa3', opacity: 0.45 }));
  svg.append(mood === 'wow'
    ? el('ellipse', { cx: 32, cy: 41, rx: 2.6, ry: 3, fill: '#8a2b3a' })
    : el('path', { d: 'M28 40q4 4 8 0', stroke: '#8a2b3a', 'stroke-width': 1.8, fill: 'none', 'stroke-linecap': 'round' }));
  // 小物
  if (ch.extra === 'glasses') {
    svg.append(el('circle', { cx: 27, cy: 34, r: 4, fill: 'none', stroke: '#1d2433', 'stroke-width': 1.3 }),
      el('circle', { cx: 37, cy: 34, r: 4, fill: 'none', stroke: '#1d2433', 'stroke-width': 1.3 }),
      el('path', { d: 'M31 34h2', stroke: '#1d2433', 'stroke-width': 1.3 }));
  } else if (ch.extra === 'earring') {
    svg.append(el('circle', { cx: 19.5, cy: 40, r: 1.6, fill: '#ffd43b' }), el('circle', { cx: 44.5, cy: 40, r: 1.6, fill: '#ffd43b' }));
  } else if (ch.extra === 'cap') {
    svg.append(el('path', { d: 'M18 27c1-8 7-12 14-12s13 4 14 12z', fill: '#1d2433' }), el('path', { d: 'M40 26h12c0 2-2 3-4 3h-8z', fill: '#1d2433' }));
  } else if (ch.extra === 'freckles') {
    for (const [cx, cy] of [[24, 38], [26, 39.5], [38, 39.5], [40, 38]]) svg.append(el('circle', { cx, cy, r: 0.7, fill: '#b5651d' }));
  }
  return svg;
}
