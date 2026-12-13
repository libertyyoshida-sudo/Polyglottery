#!/usr/bin/env node
// なかまの顔イラスト（SVG）を characters.js の設定から生成する。依存パッケージなし。
// すべてこのスクリプトが描くオリジナル図形で、既存の作品・実在の人物は参照しない。
// 使い方: node scripts/gen-portraits.mjs  → site/img/chars/<id>.svg を上書き
import { writeFileSync, mkdirSync } from 'node:fs';
import { CHARACTERS } from '../site/js/characters.js';

const INK = '#3a2a22';

/** #rrggbb を明るく(+)/暗く(-) */
export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.max(0, Math.min(255, Math.round(amt >= 0 ? c + (255 - c) * amt : c * (1 + amt))));
  const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

const st = (w = 2.2) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const stroke = st();

const HAIR_BACK = {
  long: (c) => `<path d="M50 96C46 44 154 44 150 96L158 182C142 190 128 184 124 172L124 120H76L76 172C72 184 58 190 42 182Z" fill="${c}" ${stroke}/>`,
  bob: (c) => `<path d="M52 98C48 50 152 50 148 98L152 142C140 150 128 148 124 140L124 112H76L76 140C72 148 60 150 48 142Z" fill="${c}" ${stroke}/>`,
  wrap: (c) => `<path d="M44 112C38 34 162 34 156 112L166 190H34Z" fill="${c}" ${stroke}/>`,
  curly: (c) => [[60, 70], [140, 70], [52, 96], [148, 96], [56, 122], [144, 122]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="18" fill="${c}" ${stroke}/>`).join(''),
};

const HAIR_FRONT = {
  short: (c) => `<path d="M58 100C50 58 82 42 104 44C132 46 152 64 142 100C138 84 126 72 112 70C100 80 78 82 64 80C61 87 59 93 58 100Z" fill="${c}" ${stroke}/>`,
  spiky: (c) => `<path d="M58 100L54 70L66 76L66 52L80 64L88 40L100 58L112 38L120 60L134 50L134 74L148 70L142 100C138 86 128 76 114 74C100 82 80 84 64 82Z" fill="${c}" ${stroke}/>`,
  long: (c) => `<path d="M58 102C54 62 82 50 100 50C124 50 148 64 142 102C132 82 116 74 100 72C88 82 72 90 58 102Z" fill="${c}" ${stroke}/>`,
  bob: (c) => `<path d="M58 98C56 58 144 58 142 98C134 86 120 80 100 80C84 80 66 86 58 98Z" fill="${c}" ${stroke}/>`,
  bun: (c) => `<circle cx="100" cy="36" r="17" fill="${c}" ${stroke}/><path d="M58 100C52 60 82 48 100 48C124 48 150 62 142 100C136 84 120 74 100 74C84 76 68 84 58 100Z" fill="${c}" ${stroke}/>`,
  curly: (c) => [[66, 62], [82, 50], [100, 46], [118, 50], [134, 62], [60, 80], [140, 80], [74, 70], [126, 70], [100, 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="15" fill="${c}" ${stroke}/>`).join(''),
  wrap: (c) => `<path d="M60 104C58 64 142 64 140 104" fill="none" stroke="${shade(c, -0.25)}" stroke-width="7" stroke-linecap="round"/>`,
};

function eyes(type) {
  if (type === 'smile') {
    return `<path d="M72 102Q80 94 88 102M112 102Q120 94 128 102" fill="none" ${st(3)}/>`;
  }
  return [80, 120].map((x) => `<ellipse cx="${x}" cy="101" rx="7.5" ry="8.5" fill="#fff" ${stroke}/><circle cx="${x}" cy="102" r="4.6" fill="${INK}"/><circle cx="${x + 1.8}" cy="99.6" r="1.6" fill="#fff"/>`).join('');
}

export function portrait(ch) {
  const bg = shade(ch.color, 0.55);
  const skinShade = shade(ch.skin, -0.12);
  // wrap はスカーフ。髪ではなくキャラの色で塗る
  const hairFill = ch.hairStyle === 'wrap' ? shade(ch.color, -0.1) : ch.hair;
  const back = HAIR_BACK[ch.hairStyle] ? HAIR_BACK[ch.hairStyle](hairFill) : '';
  const front = (HAIR_FRONT[ch.hairStyle] || HAIR_FRONT.short)(hairFill);
  const ears = ch.hairStyle === 'wrap' ? '' : `<ellipse cx="59" cy="106" rx="8" ry="11" fill="${ch.skin}" ${stroke}/><ellipse cx="141" cy="106" rx="8" ry="11" fill="${ch.skin}" ${stroke}/>`;
  const extra = {
    glasses: `<g fill="none" ${st(2.6)}><circle cx="80" cy="101" r="12"/><circle cx="120" cy="101" r="12"/><path d="M92 100h16M68 99l-9-3M132 99l9-3"/></g>`,
    earring: `<circle cx="57" cy="120" r="4" fill="#f4c430" ${st(1.5)}/><circle cx="143" cy="120" r="4" fill="#f4c430" ${st(1.5)}/>`,
    cap: `<path d="M56 84C56 42 144 42 144 84Z" fill="${shade(ch.outfit, -0.2)}" ${stroke}/><path d="M100 82H170Q170 94 150 94H100Z" fill="${shade(ch.outfit, -0.35)}" ${stroke}/>`,
    freckles: [[74, 114], [79, 117], [84, 114], [116, 114], [121, 117], [126, 114]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="#b5651d"/>`).join(''),
  }[ch.extra] || '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-label="${ch.name}">
<defs><filter id="paper"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0.3  0 0 0 0 0.2  0 0 0 0 0.1  0 0 0 0.09 0"/></filter></defs>
<rect width="200" height="200" fill="${bg}"/>
<circle cx="160" cy="40" r="46" fill="${shade(ch.color, 0.35)}" opacity="0.6"/>
${back}
<path d="M28 200C32 164 62 150 100 150C138 150 168 164 172 200Z" fill="${ch.outfit}" ${stroke}/>
<path d="M84 150L100 174L116 150" fill="${shade(ch.outfit, ch.outfit === '#ffffff' ? -0.08 : 0.75)}" ${stroke}/>
<path d="M88 126V154Q100 162 112 154V126Z" fill="${skinShade}" ${stroke}/>
${ears}
<path d="M60 98C60 58 140 58 140 98C140 132 122 152 100 152C78 152 60 132 60 98Z" fill="${ch.skin}" ${stroke}/>
${front}
<path d="M70 88Q80 82 90 87M110 87Q120 82 130 88" fill="none" stroke="${shade(ch.hair, -0.1)}" stroke-width="3.4" stroke-linecap="round"/>
${eyes(ch.eyes)}
<path d="M100 106Q96 116 102 118" fill="none" ${st(1.8)}/>
<ellipse cx="72" cy="118" rx="8" ry="5" fill="#ff7b8a" opacity="0.35"/><ellipse cx="128" cy="118" rx="8" ry="5" fill="#ff7b8a" opacity="0.35"/>
<path d="M82 124Q100 146 118 124Z" fill="#7a2833" ${stroke}/>
<path d="M85 125Q100 129 115 125L114 129Q100 132 86 129Z" fill="#fff"/>
<ellipse cx="100" cy="137" rx="8" ry="4" fill="#e66a7a"/>
${extra}
<rect width="200" height="200" filter="url(#paper)"/>
</svg>
`;
}

export function lockedPortrait() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-label="まだ出会っていないなかま">
<rect width="200" height="200" fill="#e7e2da"/>
<path d="M28 200C32 164 62 150 100 150C138 150 168 164 172 200Z" fill="#cfc8bd"/>
<path d="M60 98C60 50 140 50 140 98C140 132 122 152 100 152C78 152 60 132 60 98Z" fill="#cfc8bd"/>
<text x="100" y="118" text-anchor="middle" font-family="sans-serif" font-size="56" font-weight="700" fill="#ffffff">?</text>
</svg>
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = new URL('../site/img/chars/', import.meta.url).pathname;
  mkdirSync(dir, { recursive: true });
  for (const ch of CHARACTERS) writeFileSync(`${dir}${ch.id}.svg`, portrait(ch));
  writeFileSync(`${dir}locked.svg`, lockedPortrait());
  console.log(`gen-portraits: ${CHARACTERS.length + 1} 枚を書き出しました`);
}
