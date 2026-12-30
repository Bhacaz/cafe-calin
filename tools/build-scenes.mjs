#!/usr/bin/env node
/**
 * Génère les 16 illustrations SVG « cozy game » du Café Câlin.
 * Usage : node tools/build-scenes.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, '..', 'assets', 'images', 'coffee');

const INK = '#4A2C21';

/* --------------------------------------------------------------------------
   Petits utilitaires de dessin
   -------------------------------------------------------------------------- */
const f = (n) => Number(Number(n).toFixed(2));

const DIMENSIONS = ['temp', 'art', 'cream'];
const CATALOG = {
  temp: [
    { id: 'hot', label: 'Chaud' },
    { id: 'iced', label: 'Glacé' },
  ],
  art: [
    { id: 'heart', label: 'Cœur' },
    { id: 'leaf', label: 'Feuille' },
  ],
  cream: [
    { id: 'mint', label: 'Menthe' },
    { id: 'vanilla', label: 'Vanille' },
    { id: 'baileys', label: 'Baileys' },
    { id: 'erable', label: "Liqueur à la crème et sirop d'érable" },
  ],
};

// L'univers (et donc le décor de l'illustration) découle de la saveur choisie.
const WORLD_BY_CREAM = {
  mint: 'noel',
  vanilla: 'vanilla',
  baileys: 'baileys',
  erable: 'erable',
};

function sparkle(x, y, R, fill = '#FFF8EC', { rot = 0, opacity = 1, stroke = null, sw = 4 } = {}) {
  const c = f(R * 0.16);
  const d = `M 0 ${-R} Q ${c} ${-c} ${R} 0 Q ${c} ${c} 0 ${R} Q ${-c} ${c} ${-R} 0 Q ${-c} ${-c} 0 ${-R} Z`;
  const strokeAttr = stroke ? ` stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"` : '';
  return `<path d="${d}" fill="${fill}"${strokeAttr} opacity="${opacity}" transform="translate(${f(x)} ${f(y)}) rotate(${rot})"/>`;
}

function heart(x, y, size, fill, { stroke = null, sw = 5, rot = 0, opacity = 1 } = {}) {
  const k = size / 24;
  const strokeAttr = stroke ? ` stroke="${stroke}" stroke-width="${f(sw / k)}" stroke-linejoin="round"` : '';
  return `<path d="M 0 10 C -2.4 7.2 -12 2 -12 -4 C -12 -8.4 -8.8 -11 -5.2 -11 C -2.6 -11 -0.8 -9.6 0 -7.8 C 0.8 -9.6 2.6 -11 5.2 -11 C 8.8 -11 12 -8.4 12 -4 C 12 2 2.4 7.2 0 10 Z" fill="${fill}"${strokeAttr} opacity="${opacity}" transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(k)})"/>`;
}

function leaf(x, y, size, rot, fill, { stroke = INK, sw = 6, veinColor = '#5B8B63', veins = true, opacity = 1 } = {}) {
  const k = size / 72;
  const w = (v) => f(v / k);
  const vein = veins
    ? `<g fill="none" stroke="${veinColor}" stroke-linecap="round" stroke-linejoin="round">
        <path d="M 0 29 L 0 -31" stroke-width="${w(5)}"/>
        <path d="M 0 17 Q -10 11 -16 3 M 0 17 Q 10 11 16 3 M 0 3 Q -12 -3 -18 -11 M 0 3 Q 12 -3 18 -11 M 0 -11 Q -10 -16 -14 -23 M 0 -11 Q 10 -16 14 -23" stroke-width="${w(4)}"/>
      </g>`
    : '';
  return `<g opacity="${opacity}" transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(k)})">
    <path d="M 0 34 C -30 22 -38 -10 0 -38 C 38 -10 30 22 0 34 Z" fill="${fill}" stroke="${stroke}" stroke-width="${w(sw)}" stroke-linejoin="round"/>
    ${vein}
  </g>`;
}

function cloud(x, y, s = 1, fill = '#FFF7F1', opacity = 0.9) {
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s)})" fill="${fill}" opacity="${opacity}">
    <ellipse cx="0" cy="10" rx="78" ry="28"/>
    <circle cx="-44" cy="0" r="29"/>
    <circle cx="4" cy="-13" r="39"/>
    <circle cx="48" cy="3" r="27"/>
  </g>`;
}

function daisy(x, y, size, rot = 0, { petal = '#FFFDF6', center = '#F5D46B', sw = 5.5 } = {}) {
  const k = size / 78;
  let petals = '';
  for (let i = 0; i < 8; i += 1) {
    petals += `<ellipse cx="0" cy="-22" rx="9.5" ry="17" fill="${petal}" stroke="${INK}" stroke-width="${f(sw / k)}" transform="rotate(${i * 45})"/>`;
  }
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(k, 4)})">
    ${petals}
    <circle r="11.5" fill="${center}" stroke="${INK}" stroke-width="${f(sw / k)}"/>
    <circle cx="-4" cy="-4" r="3" fill="#FFF8E4" opacity=".6"/>
  </g>`;
}

function daisyOnStem(x, baseY, size, rot = 0, lean = 0) {
  const topX = x + lean;
  const topY = baseY - 58;
  return `<g>
    <path d="M ${f(x)} ${f(baseY)} C ${f(x - 6)} ${f(baseY - 22)} ${f(topX + 6)} ${f(baseY - 38)} ${f(topX)} ${f(topY + 14)}" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/>
    <path d="M ${f(x)} ${f(baseY)} C ${f(x - 6)} ${f(baseY - 22)} ${f(topX + 6)} ${f(baseY - 38)} ${f(topX)} ${f(topY + 14)}" fill="none" stroke="#6E9D6C" stroke-width="5.5" stroke-linecap="round"/>
    ${leaf(x - 10, baseY - 30, 36, -58, '#8FBE88', { stroke: INK, sw: 5, veinColor: '#4F7C58' })}
    ${leaf(x + 12, baseY - 22, 30, 52, '#9AC792', { stroke: INK, sw: 5, veinColor: '#4F7C58' })}
    ${daisy(topX, topY, size, rot)}
  </g>`;
}

function dot(x, y, r, fill, opacity = 1) {
  return `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${fill}" opacity="${opacity}"/>`;
}

function sun(x, y, r = 58) {
  let rays = '';
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const x1 = x + Math.cos(a) * (r + 15);
    const y1 = y + Math.sin(a) * (r + 15);
    const x2 = x + Math.cos(a) * (r + 31);
    const y2 = y + Math.sin(a) * (r + 31);
    rays += `<path d="M ${f(x1)} ${f(y1)} L ${f(x2)} ${f(y2)}" stroke="#E9BC66" stroke-width="10" stroke-linecap="round"/>`;
  }
  return `<g>
    <circle cx="${x}" cy="${y}" r="${r + 72}" fill="#F9E7B4" opacity=".3"/>
    ${rays}
    <circle cx="${x}" cy="${y}" r="${r}" fill="#F8DF9D" stroke="${INK}" stroke-width="8"/>
    <path d="M ${x - 24} ${y - 18} C ${x - 18} ${y - 32} ${x - 2} ${y - 38} ${x + 12} ${y - 36}" fill="none" stroke="#FFF6D8" stroke-width="8" stroke-linecap="round" opacity=".8"/>
  </g>`;
}

/* --------------------------------------------------------------------------
   Maison vanille : orchidée, pâtisserie, macarons
   -------------------------------------------------------------------------- */
function orchid(x, y, size = 140, rot = 0) {
  const k = size / 200;
  const sw = 8 / k;
  let outer = '';
  let inner = '';
  for (let i = 0; i < 5; i += 1) {
    outer += `<ellipse cx="0" cy="-54" rx="34" ry="48" fill="#FFF9EC" stroke="${INK}" stroke-width="${f(sw)}" transform="rotate(${i * 72})"/>`;
    inner += `<ellipse cx="0" cy="-30" rx="17" ry="26" fill="#FBE3AE" stroke="${INK}" stroke-width="${f(sw * 0.7)}" transform="rotate(${i * 72 + 36})"/>`;
  }
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(k, 4)})">
    ${outer}
    ${inner}
    <circle r="19" fill="#EDBE62" stroke="${INK}" stroke-width="${f(sw * 0.85)}"/>
    <circle cx="-6" cy="-6" r="5" fill="#FFF8E4" opacity=".8"/>
  </g>`;
}

function macaron(x, y, s = 1, rot = 0, shell = '#F7DFB4', filling = '#FFF4DF') {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(s, 4)})">
    <ellipse cx="0" cy="5" rx="36" ry="8" fill="rgba(74,44,33,.12)"/>
    <path d="M -34 -2 C -34 -18 -22 -26 0 -26 C 22 -26 34 -18 34 -2 C 34 9 18 11 0 11 C -18 11 -34 9 -34 -2 Z" fill="${shell}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
    <rect x="-32" y="-34" width="64" height="15" rx="7.5" fill="${filling}" stroke="${INK}" stroke-width="6.5"/>
    <path d="M -34 -30 C -34 -52 -20 -64 0 -64 C 20 -64 34 -52 34 -30 C 34 -21 20 -19 0 -19 C -20 -19 -34 -21 -34 -30 Z" fill="${shell}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M -20 -50 C -14 -57 -4 -59 6 -58" fill="none" stroke="#FFFFFF" stroke-width="5.5" stroke-linecap="round" opacity=".55"/>
    <circle cx="-10" cy="-38" r="2" fill="#8E5E3F" opacity=".38"/>
    <circle cx="10" cy="-42" r="1.8" fill="#8E5E3F" opacity=".38"/>
    <circle cx="22" cy="-34" r="1.6" fill="#8E5E3F" opacity=".38"/>
  </g>`;
}

function candyCane(x, y, s = 1, rot = 0, flip = false, pattern = 'caneRed') {
  const d = 'M 0 0 L 0 -250 C 0 -328 54 -366 110 -366 C 170 -366 206 -322 206 -270 C 206 -224 170 -194 128 -194 C 108 -194 94 -207 94 -228';
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${flip ? -s : s} ${s})">
    <path d="${d}" fill="none" stroke="${INK}" stroke-width="58" stroke-linecap="round"/>
    <path d="${d}" fill="none" stroke="url(#${pattern})" stroke-width="40" stroke-linecap="round"/>
    <path d="M -10 -40 L -10 -230 C -10 -292 26 -330 72 -340" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" opacity=".45"/>
  </g>`;
}

function peppermint(x, y, r, rot = 0, color = '#D9574F') {
  const sw = Math.max(6, r * 0.17);
  const wedge = `M 0 0 C ${f(r * 0.18)} ${f(-r * 0.55)} ${f(r * 0.72)} ${f(-r * 0.62)} ${f(r * 0.92)} ${f(-r * 0.05)} C ${f(r * 0.6)} ${f(-r * 0.25)} ${f(r * 0.26)} ${f(-r * 0.16)} 0 0 Z`;
  let wedges = '';
  for (let i = 0; i < 6; i += 1) {
    wedges += `<path d="${wedge}" fill="${color}" transform="rotate(${i * 60})"/>`;
  }
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot})">
    <circle r="${r}" fill="#FFF8F0"/>
    ${wedges}
    <circle r="${f(r * 0.14)}" fill="#FFF8F0"/>
    <path d="M ${f(-r * 0.58)} ${f(-r * 0.34)} A ${f(r * 0.8)} ${f(r * 0.8)} 0 0 1 ${f(-r * 0.2)} ${f(-r * 0.74)}" fill="none" stroke="#FFFFFF" stroke-width="${f(r * 0.11)}" stroke-linecap="round" opacity=".72"/>
    <circle r="${r}" fill="none" stroke="${INK}" stroke-width="${f(sw)}"/>
  </g>`;
}

function snowflake(x, y, r, { color = '#FFFFFF', opacity = 0.95, rot = 0, sw = 4.5 } = {}) {
  let lines = '';
  for (let i = 0; i < 6; i += 1) {
    const a = (Math.PI / 3) * i;
    const x1 = Math.cos(a) * r * 0.22;
    const y1 = Math.sin(a) * r * 0.22;
    const x2 = Math.cos(a) * r;
    const y2 = Math.sin(a) * r;
    lines += `<path d="M ${f(x1)} ${f(y1)} L ${f(x2)} ${f(y2)}"/>`;
    const bx = Math.cos(a) * r * 0.64;
    const by = Math.sin(a) * r * 0.64;
    for (const sign of [-1, 1]) {
      const e = a + sign * 0.72;
      const ex = bx + Math.cos(e) * r * 0.3;
      const ey = by + Math.sin(e) * r * 0.3;
      lines += `<path d="M ${f(bx)} ${f(by)} L ${f(ex)} ${f(ey)}"/>`;
    }
  }
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot})" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" opacity="${opacity}">${lines}</g>`;
}

function lightString(x1, y1, cx, cy, x2, y2, count, colors) {
  let out = `<path d="M ${f(x1)} ${f(y1)} Q ${f(cx)} ${f(cy)} ${f(x2)} ${f(y2)}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" opacity=".75"/>`;
  for (let i = 0; i < count; i += 1) {
    const t = (i + 0.5) / count;
    const u = 1 - t;
    const x = u * u * x1 + 2 * u * t * cx + t * t * x2;
    const y = u * u * y1 + 2 * u * t * cy + t * t * y2;
    const color = colors[i % colors.length];
    out += `<rect x="${f(x - 4.5)}" y="${f(y - 2)}" width="9" height="9" rx="3" fill="${INK}"/>`;
    out += `<circle cx="${f(x)}" cy="${f(y + 13)}" r="12" fill="${color}" stroke="${INK}" stroke-width="6"/>`;
    out += `<circle cx="${f(x - 4)}" cy="${f(y + 9)}" r="3" fill="#FFFFFF" opacity=".6"/>`;
  }
  return out;
}

function pine(x, y, s = 1, rot = 0) {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(s, 4)})">
    <rect x="-11" y="-34" width="22" height="38" rx="6" fill="#B9855B" stroke="${INK}" stroke-width="8"/>
    <path d="M 0 -124 L 66 -20 C 48 -8 26 -6 0 -6 C -26 -6 -48 -8 -66 -20 Z" fill="#3B795E" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M 0 -184 L 48 -92 C 34 -82 18 -80 0 -80 C -18 -80 -34 -82 -48 -92 Z" fill="#458669" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M 0 -236 L 32 -164 C 22 -156 10 -154 0 -154 C -10 -154 -22 -156 -32 -164 Z" fill="#4E9274" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M 0 -250 C 12 -240 17 -224 8 -214 C 2 -220 -4 -220 -10 -214 C -17 -224 -12 -240 0 -250 Z" fill="#FFFDF8" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M -66 -22 C -48 -36 -30 -32 -16 -24 C -4 -36 18 -36 30 -22 C 44 -30 58 -26 68 -16 C 46 -2 20 3 0 3 C -28 3 -52 -6 -66 -22 Z" fill="#FFFDF9" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>
  </g>`;
}

function vanillaShop(x, y, s = 1, rot = 0) {
  let awning = '';
  for (let i = 0; i < 5; i += 1) {
    const sx = -75 + i * 30;
    const fill = i % 2 === 0 ? '#FFF8EA' : '#E0B078';
    awning += `<path d="M ${sx} -104 L ${sx + 30} -104 L ${sx + 30} -82 C ${sx + 30} -72 ${sx + 22} -67 ${sx + 15} -67 C ${sx + 8} -67 ${sx} -72 ${sx} -82 Z" fill="${fill}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`;
  }
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(s, 4)})">
    <rect x="34" y="-160" width="24" height="46" rx="7" fill="#EBC58E" stroke="${INK}" stroke-width="8"/>
    <path d="M -94 -102 L 0 -158 L 94 -102 Z" fill="#E2B27B" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M -46 -118 L -18 -136" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity=".45"/>
    <rect x="-72" y="-100" width="144" height="100" rx="14" fill="#FFF9EC" stroke="${INK}" stroke-width="9"/>
    ${awning}
    <rect x="-56" y="-62" width="54" height="40" rx="8" fill="#F9E3B8" stroke="${INK}" stroke-width="8"/>
    <path d="M -50 -30 C -46 -44 -36 -44 -32 -30 Z M -32 -30 C -28 -42 -18 -42 -14 -30 Z" fill="#E7BC85" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <rect x="-60" y="-26" width="62" height="12" rx="6" fill="#E0B078" stroke="${INK}" stroke-width="7"/>
    ${orchid(-46, -35, 22, -10)}
    ${orchid(-22, -37, 24, 8)}
    <path d="M 12 -2 L 12 -62 C 12 -78 52 -78 52 -62 L 52 -2 Z" fill="#C98F5C" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>
    <circle cx="42" cy="-30" r="4.5" fill="#F6D58C" stroke="${INK}" stroke-width="3"/>
    <circle cx="0" cy="-176" r="23" fill="#FFF9EC" stroke="${INK}" stroke-width="8"/>
    ${orchid(0, -176, 28, 0)}
  </g>`;
}

function baileysBottle(x, y, s = 1, rot = 0) {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(s, 4)})">
    <path d="M -46 -30 L -46 -150 C -46 -190 -20 -208 -14 -232 L -14 -290 L 14 -290 L 14 -232 C 20 -208 46 -190 46 -150 L 46 -30 C 46 -10 32 0 22 0 L -22 0 C -32 0 -46 -10 -46 -30 Z" fill="#5A3825" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <rect x="-18" y="-322" width="36" height="40" rx="8" fill="#D9A85A" stroke="${INK}" stroke-width="8"/>
    <path d="M -34 -152 C -38 -110 -38 -72 -34 -42" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" opacity=".24"/>
    <rect x="-34" y="-154" width="68" height="94" rx="14" fill="#FFF5E2" stroke="${INK}" stroke-width="7"/>
    <rect x="-26" y="-146" width="52" height="78" rx="10" fill="none" stroke="#C08A50" stroke-width="4"/>
    ${heart(0, -108, 28, '#8B5A2B')}
    <path d="M -14 -80 L 14 -80" fill="none" stroke="#B27A46" stroke-width="5" stroke-linecap="round"/>
    <path d="M -7 -69 L 7 -69" fill="none" stroke="#D2A16C" stroke-width="4" stroke-linecap="round"/>
  </g>`;
}

function baileysBar(x, y, s = 1, rot = 0) {
  let awning = '';
  for (let i = 0; i < 5; i += 1) {
    const sx = -75 + i * 30;
    const fill = i % 2 === 0 ? '#FFF3DC' : '#9A6A3E';
    awning += `<path d="M ${sx} -104 L ${sx + 30} -104 L ${sx + 30} -82 C ${sx + 30} -72 ${sx + 22} -67 ${sx + 15} -67 C ${sx + 8} -67 ${sx} -72 ${sx} -82 Z" fill="${fill}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`;
  }
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(s, 4)})">
    <rect x="34" y="-160" width="24" height="46" rx="7" fill="#B47A43" stroke="${INK}" stroke-width="8"/>
    <path d="M -94 -102 L 0 -158 L 94 -102 Z" fill="#7B4C2B" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M -46 -118 L -18 -136" fill="none" stroke="#FFF4DC" stroke-width="6" stroke-linecap="round" opacity=".45"/>
    <rect x="-72" y="-100" width="144" height="100" rx="14" fill="#FFF5E4" stroke="${INK}" stroke-width="9"/>
    ${awning}
    <rect x="-56" y="-62" width="54" height="40" rx="8" fill="#EBCFA6" stroke="${INK}" stroke-width="8"/>
    <path d="M -45 -42 L -15 -42 L -15 -32 C -15 -23 -21 -17 -30 -17 C -39 -17 -45 -23 -45 -32 Z" fill="#FFF8EC" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M -15 -39 C -4 -39 -4 -25 -15 -25" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
    <path d="M -36 -49 C -39 -54 -33 -56 -36 -62 M -24 -49 C -27 -54 -21 -56 -24 -62" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" opacity=".65"/>
    <rect x="-60" y="-26" width="62" height="12" rx="6" fill="#9A6A3E" stroke="${INK}" stroke-width="7"/>
    <path d="M 12 -2 L 12 -62 C 12 -78 52 -78 52 -62 L 52 -2 Z" fill="#6B4226" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>
    <circle cx="42" cy="-30" r="4.5" fill="#F6D58C" stroke="${INK}" stroke-width="3"/>
    <circle cx="0" cy="-176" r="23" fill="#FFF5E2" stroke="${INK}" stroke-width="8"/>
    ${coffeeBean(0, -176, 27, -12, '#6B4226')}
  </g>`;
}

/* --------------------------------------------------------------------------
   Cabane à sucre : rouge carotte, sirop d'érable et tire d'érable
   -------------------------------------------------------------------------- */
function mapleLeaf(x, y, size, rot = 0, fill = '#DF5B2A', { stroke = INK, sw = 6, veins = true, veinColor = '#8E2F16', opacity = 1 } = {}) {
  const s = size * 0.00028949;
  const w = (v) => f(v / s);
  const vein = veins
    ? `<g fill="none" stroke="${veinColor}" stroke-linecap="round" stroke-linejoin="round" opacity=".58">
        <path d="M 0 1050 L 0 -1830" stroke-width="${w(4.2)}"/>
        <path d="M 0 180 L -650 -1190 M 0 180 L 650 -1190" stroke-width="${w(3.5)}"/>
        <path d="M 0 520 L -1530 -230 M 0 520 L 1530 -230" stroke-width="${w(3.5)}"/>
        <path d="M 0 1040 L -860 1000 M 0 1040 L 860 1000" stroke-width="${w(3.2)}"/>
      </g>`
    : '';
  return `<g opacity="${opacity}" transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(s, 6)})">
    <g transform="translate(0 -15)">
      <path d="m-90 2030 45-863a95 95 0 0 0-111-98l-859 151 116-320a65 65 0 0 0-20-73l-941-762 212-99a65 65 0 0 0 34-79l-186-572 542 115a65 65 0 0 0 73-38l105-247 423 454a65 65 0 0 0 111-57l-204-1052 327 189a65 65 0 0 0 91-27l332-652 332 652a65 65 0 0 0 91 27l327-189-204 1052a65 65 0 0 0 111 57l423-454 105 247a65 65 0 0 0 73 38l542-115-186 572a65 65 0 0 0 34 79l212 99-941 762a65 65 0 0 0-20 73l116 320-859-151a95 95 0 0 0-111 98l45 863z" fill="${fill}" stroke="${stroke}" stroke-width="${w(sw)}" stroke-linejoin="round"/>
      <path d="M -770 -400 C -950 -650 -1010 -850 -1080 -1130 M -1160 80 C -1350 -100 -1450 -300 -1530 -520" fill="none" stroke="#FFF4DC" stroke-width="${w(5.5)}" stroke-linecap="round" opacity=".32"/>
      ${vein}
    </g>
  </g>`;
}

function mapleTree(x, y, s = 1, rot = 0, crown = '#DF5B2A') {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(s, 4)})">
    <rect x="-12" y="-74" width="24" height="78" rx="8" fill="#9A4F38" stroke="${INK}" stroke-width="8"/>
    <path d="M -62 -74 C -84 -102 -66 -142 -32 -142 C -28 -176 14 -194 40 -170 C 72 -178 96 -146 78 -120 C 104 -98 90 -58 58 -60 C 44 -32 4 -26 -18 -46 C -40 -30 -72 -48 -62 -74 Z" fill="${crown}" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M -32 -146 C -16 -160 12 -166 32 -158" fill="none" stroke="#FFF2D4" stroke-width="7" stroke-linecap="round" opacity=".35"/>
    <path d="M -40 -92 C -26 -102 -8 -104 8 -98 M 24 -120 C 36 -112 44 -100 46 -88" fill="none" stroke="#8E2F16" stroke-width="5" stroke-linecap="round" opacity=".35"/>
  </g>`;
}

function mapleJug(x, y, s = 1, rot = 0) {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(s, 4)})">
    <ellipse cx="0" cy="4" rx="58" ry="14" fill="rgba(60,35,25,.14)"/>
    <path d="M -44 -132 C -78 -136 -86 -62 -46 -56" fill="none" stroke="${INK}" stroke-width="27" stroke-linecap="round"/>
    <path d="M -44 -132 C -78 -136 -86 -62 -46 -56" fill="none" stroke="#E06A32" stroke-width="14" stroke-linecap="round"/>
    <path d="M -38 -168 L 38 -168 L 44 -158 L 44 -30 C 44 -12 34 -2 20 -2 L -20 -2 C -34 -2 -44 -12 -44 -30 L -44 -158 Z" fill="#D25122" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M -30 -150 L -30 -34 C -30 -22 -24 -14 -14 -12" fill="none" stroke="#F6D59C" stroke-width="8" stroke-linecap="round" opacity=".55"/>
    <rect x="-26" y="-188" width="52" height="28" rx="9" fill="#993716" stroke="${INK}" stroke-width="8"/>
    <path d="M -38 -168 L 38 -168" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
    <rect x="-32" y="-132" width="64" height="80" rx="10" fill="#FFF7E6" stroke="${INK}" stroke-width="7"/>
    <rect x="-24" y="-124" width="48" height="64" rx="7" fill="none" stroke="#D25122" stroke-width="4"/>
    ${mapleLeaf(0, -94, 34, 0, '#DF5B2A', { sw: 5 })}
    <path d="M -12 -64 L 12 -64" stroke="#BE3E1A" stroke-width="5" stroke-linecap="round"/>
  </g>`;
}

function sugarShack(x, y, s = 1, rot = 0) {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(s, 4)})">
    <rect x="38" y="-176" width="26" height="56" rx="6" fill="#8E5A3C" stroke="${INK}" stroke-width="8"/>
    <path d="M 32 -176 C 28 -196 42 -206 48 -222 C 60 -202 68 -190 58 -176 Z" fill="#FFF7EA" stroke="${INK}" stroke-width="6" stroke-linejoin="round" opacity=".9"/>
    <path d="M -100 -108 L 0 -168 L 100 -108 Z" fill="#C84626" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M -52 -124 L -20 -144" fill="none" stroke="#FFF4DC" stroke-width="6" stroke-linecap="round" opacity=".4"/>
    <rect x="-76" y="-108" width="152" height="108" rx="10" fill="#F1B58C" stroke="${INK}" stroke-width="9"/>
    <path d="M -76 -78 L 76 -78 M -76 -50 L 76 -50" stroke="#B77B47" stroke-width="6" opacity=".55"/>
    <rect x="-48" y="-52" width="46" height="52" rx="5" fill="#993716" stroke="${INK}" stroke-width="8"/>
    <rect x="18" y="-62" width="44" height="34" rx="6" fill="#FFF1CC" stroke="${INK}" stroke-width="7"/>
    <path d="M 40 -62 L 40 -28 M 18 -45 L 62 -45" stroke="${INK}" stroke-width="5"/>
    <rect x="-72" y="-120" width="144" height="20" rx="8" fill="#7A4524" stroke="${INK}" stroke-width="8"/>
    <circle cx="0" cy="-184" r="25" fill="#FFF7E6" stroke="${INK}" stroke-width="8"/>
    ${mapleLeaf(0, -184, 38, 0, '#DF5B2A', { sw: 4.5 })}
    ${mapleLeaf(-92, -22, 34, -28, '#C63F20', { sw: 5 })}
    ${mapleLeaf(95, -16, 30, 24, '#EF8236', { sw: 5 })}
  </g>`;
}

function mapleTaffy(x, y, s = 1, rot = 0) {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(s, 4)})">
    <rect x="-6" y="-18" width="12" height="58" rx="6" fill="#F4DDB8" stroke="${INK}" stroke-width="6"/>
    <path d="M 0 -86 C 26 -86 38 -62 30 -42 C 24 -27 7 -24 0 -10 C -7 -24 -24 -27 -30 -42 C -38 -62 -26 -86 0 -86 Z" fill="#D25122" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M -12 -66 C -6 -76 6 -78 14 -72" fill="none" stroke="#F6D59C" stroke-width="6" stroke-linecap="round" opacity=".7"/>
  </g>`;
}

/* --------------------------------------------------------------------------
   Jardin
   -------------------------------------------------------------------------- */
function butterfly(x, y, s = 0.6, rot = 0) {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot}) scale(${f(s, 4)})">
    <path d="M 0 0 C -40 -52 -86 -34 -72 2 C -62 28 -24 20 0 0 Z" fill="#F8D78B" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M 0 0 C 40 -52 86 -34 72 2 C 62 28 24 20 0 0 Z" fill="#F6B7A6" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M 0 4 C -38 2 -64 24 -46 42 C -30 56 -8 32 0 8 Z" fill="#F6B7A6" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M 0 4 C 38 2 64 24 46 42 C 30 56 8 32 0 8 Z" fill="#F8D78B" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
    <circle cx="-43" cy="-16" r="8" fill="#FFF8EC" opacity=".75"/>
    <circle cx="43" cy="-16" r="8" fill="#FFF8EC" opacity=".75"/>
    <ellipse cx="0" cy="8" rx="7" ry="24" fill="${INK}"/>
    <path d="M -3 -12 C -12 -30 -22 -34 -27 -29 M 3 -12 C 12 -30 22 -34 27 -29" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="-28" cy="-30" r="3.5" fill="${INK}"/>
    <circle cx="28" cy="-30" r="3.5" fill="${INK}"/>
  </g>`;
}

function mintSprig(x, y, s = 1, rot = 0, flip = false) {
  const d = 'M 0 0 C -16 -80 18 -160 -6 -262';
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${flip ? -s : s} ${s})">
    <path d="${d}" fill="none" stroke="${INK}" stroke-width="24" stroke-linecap="round"/>
    <path d="${d}" fill="none" stroke="#7FAD79" stroke-width="11" stroke-linecap="round"/>
    ${leaf(16, -66, 96, 42, '#93C08B', { stroke: INK, sw: 8, veinColor: '#4F7C58' })}
    ${leaf(-8, -100, 90, -46, '#82B37E', { stroke: INK, sw: 8, veinColor: '#4F7C58' })}
    ${leaf(14, -144, 86, 32, '#9AC792', { stroke: INK, sw: 8, veinColor: '#4F7C58' })}
    ${leaf(-4, -178, 80, -40, '#86B781', { stroke: INK, sw: 8, veinColor: '#4F7C58' })}
    ${leaf(0, -218, 72, 16, '#93C08B', { stroke: INK, sw: 8, veinColor: '#4F7C58' })}
    ${leaf(-8, -266, 66, -6, '#9AC792', { stroke: INK, sw: 8, veinColor: '#4F7C58' })}
  </g>`;
}

function wateringCan(x, y, s = 0.8, flip = false) {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(0) scale(${flip ? -s : s} ${s})">
    <path d="M -46 -82 C -112 -98 -118 -28 -54 -18" fill="none" stroke="${INK}" stroke-width="27" stroke-linecap="round"/>
    <path d="M -46 -82 C -112 -98 -118 -28 -54 -18" fill="none" stroke="#9EC7C2" stroke-width="13" stroke-linecap="round"/>
    <path d="M 44 -54 L 112 -102" fill="none" stroke="${INK}" stroke-width="29" stroke-linecap="round"/>
    <path d="M 44 -54 L 112 -102" fill="none" stroke="#9EC7C2" stroke-width="14" stroke-linecap="round"/>
    <ellipse cx="115" cy="-104" rx="25" ry="16" fill="#85B7B2" stroke="${INK}" stroke-width="8" transform="rotate(33 115 -104)"/>
    <g fill="${INK}" opacity=".55" transform="rotate(33 115 -104)">
      <circle cx="115" cy="-110" r="2.6"/><circle cx="107" cy="-103" r="2.6"/><circle cx="123" cy="-103" r="2.6"/><circle cx="115" cy="-97" r="2.6"/>
    </g>
    <path d="M -58 -94 C -58 -104 -50 -108 -40 -108 L 40 -108 C 50 -108 58 -104 58 -94 L 56 -24 C 56 -8 44 2 28 2 L -28 2 C -44 2 -56 -8 -56 -24 Z" fill="url(#canGrad)" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M -26 -108 C -22 -142 26 -142 30 -108" fill="none" stroke="${INK}" stroke-width="25" stroke-linecap="round"/>
    <path d="M -26 -108 C -22 -142 26 -142 30 -108" fill="none" stroke="#A8CEC9" stroke-width="12" stroke-linecap="round"/>
    <path d="M -40 -86 C -42 -72 -42 -58 -40 -46" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" opacity=".45"/>
    ${daisy(2, -52, 46, -6)}
  </g>`;
}

function mintPot(x, y, s = 0.92, rot = 0) {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot}) scale(${f(s, 4)})">
    <path d="M -6 -58 C -20 -96 -34 -112 -36 -146 M 6 -58 C 16 -100 30 -122 30 -162 M 0 -58 C 2 -112 -4 -142 4 -174" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/>
    <path d="M -6 -58 C -20 -96 -34 -112 -36 -146 M 6 -58 C 16 -100 30 -122 30 -162 M 0 -58 C 2 -112 -4 -142 4 -174" fill="none" stroke="#7FAD79" stroke-width="6" stroke-linecap="round"/>
    ${leaf(-44, -144, 66, -44, '#82B37E', { stroke: INK, sw: 7.5, veinColor: '#4F7C58' })}
    ${leaf(34, -134, 70, 42, '#9AC792', { stroke: INK, sw: 7.5, veinColor: '#4F7C58' })}
    ${leaf(-12, -160, 58, -18, '#8FBE88', { stroke: INK, sw: 7.5, veinColor: '#4F7C58' })}
    ${leaf(12, -190, 60, 20, '#93C08B', { stroke: INK, sw: 7.5, veinColor: '#4F7C58' })}
    ${leaf(2, -212, 54, -4, '#9AC792', { stroke: INK, sw: 7.5, veinColor: '#4F7C58' })}
    <ellipse cx="0" cy="-60" rx="48" ry="9" fill="#7D5239"/>
    <path d="M -50 -44 L 50 -44 L 39 -8 Q 35 2 24 2 L -24 2 Q -35 2 -39 -8 Z" fill="url(#potGrad)" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M -36 -34 L -28 -10" fill="none" stroke="#F4C0A2" stroke-width="8" stroke-linecap="round" opacity=".7"/>
    ${heart(2, -21, 22, '#FFF3E3', { opacity: 0.86 })}
    <rect x="-58" y="-68" width="116" height="25" rx="12.5" fill="#E7A07C" stroke="${INK}" stroke-width="9"/>
    <path d="M -38 -59 C -22 -63 22 -63 38 -59" fill="none" stroke="#F7C2A6" stroke-width="5" stroke-linecap="round" opacity=".75"/>
  </g>`;
}

/* --------------------------------------------------------------------------
   Garnitures du café
   -------------------------------------------------------------------------- */
function vanillaFlower(x, y, size, rot = 0) {
  const k = size / 46;
  let petals = '';
  for (let i = 0; i < 5; i += 1) {
    petals += `<ellipse cx="0" cy="-15" rx="9.5" ry="14" fill="#FFF8E4" stroke="${INK}" stroke-width="${f(4.6 / k)}" transform="rotate(${i * 72})"/>`;
  }
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(k, 4)})">
    ${petals}
    <circle r="8" fill="#F4D27A" stroke="${INK}" stroke-width="${f(4.4 / k)}"/>
    <circle cx="-2.5" cy="-2.5" r="2.2" fill="#FFF8E4" opacity=".8"/>
  </g>`;
}

function vanillaPod(x, y, s = 0.8, rot = 0) {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(s, 4)})">
    <path d="M 0 4 C 26 -22 76 -18 116 18 C 92 14 64 14 40 20 C 20 25 6 18 0 4 Z" fill="#6F4731" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M 16 0 C 40 -12 72 -10 99 8" fill="none" stroke="#A67A57" stroke-width="5" stroke-linecap="round" opacity=".9"/>
    <path d="M 34 12 C 54 6 74 8 91 14" fill="none" stroke="#3E2518" stroke-width="3.4" stroke-linecap="round" opacity=".55"/>
    <circle cx="58" cy="2" r="2.4" fill="#3E2518" opacity=".5"/>
    <circle cx="76" cy="6" r="2" fill="#3E2518" opacity=".5"/>
  </g>`;
}

function coffeeBean(x, y, size = 30, rot = 0, fill = '#6B4226') {
  const k = size / 30;
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot}) scale(${f(k, 4)})">
    <ellipse cx="0" cy="0" rx="13" ry="19" fill="${fill}" stroke="${INK}" stroke-width="${f(5 / k)}" transform="rotate(-18)"/>
    <path d="M -5 -14 C 4 -6 -4 6 5 14" fill="none" stroke="#E8C59A" stroke-width="${f(3.6 / k)}" stroke-linecap="round" transform="rotate(-18)"/>
  </g>`;
}

function chocolateTruffle(x, y, s = 1, rot = 0, fill = '#5E3A24') {
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(s, 4)})">
    <ellipse cx="0" cy="22" rx="32" ry="9" fill="rgba(40,20,10,.16)"/>
    <path d="M -30 -4 C -30 -26 -16 -38 0 -38 C 16 -38 30 -26 30 -4 C 30 16 17 26 0 26 C -17 26 -30 16 -30 -4 Z" fill="${fill}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M -18 -22 C -10 -30 4 -32 14 -27" fill="none" stroke="#C99A67" stroke-width="5" stroke-linecap="round" opacity=".75"/>
    <path d="M -18 -12 C -10 -21 -2 -21 4 -12 C 10 -3 18 -5 22 -13" fill="none" stroke="#F3D7B0" stroke-width="4" stroke-linecap="round" opacity=".65"/>
    <path d="M -22 3 C -12 12 10 12 22 0 C 12 19 -12 21 -22 3 Z" fill="#7A4C2C" opacity=".45"/>
  </g>`;
}

function dollop(x, y, s, cream, rot = 0) {
  const mint = cream === 'mint';
  const baileys = cream === 'baileys';
  const erable = cream === 'erable';
  const fill = mint
    ? 'url(#mintGrad)'
    : baileys
      ? 'url(#baileysGrad)'
      : erable
        ? 'url(#erableGrad)'
        : 'url(#vanillaGrad)';
  const backLeaves = mint
    ? `${leaf(-34, -20, 46, -58, '#7FB37B', { stroke: INK, sw: 6, veinColor: '#4F7C58' })}${leaf(36, -20, 42, 48, '#8FBE88', { stroke: INK, sw: 6, veinColor: '#4F7C58' })}`
    : baileys
      ? `${coffeeBean(-38, -18, 34, -28, '#6B4226')}${coffeeBean(38, -18, 32, 32, '#7A4B2A')}`
      : erable
        ? `${mapleLeaf(-38, -20, 40, -24, '#DF5B2A')}${mapleLeaf(38, -20, 36, 26, '#C63F20')}`
        : vanillaFlower(-40, -18, 38, -18);
  const speckColor = baileys ? '#6B4226' : erable ? '#BE3E1A' : '#8E5E3F';
  const specks = mint
    ? ''
    : [
        [-30, -2, 2.4], [-14, -10, 2], [8, -12, 2.3], [28, -4, 2.2], [18, 3, 1.9], [-4, 2, 1.8],
        [-18, -22, 2.1], [-6, -30, 2.4], [8, -24, 1.9], [16, -38, 2.2], [4, -42, 1.7], [-10, -40, 1.9],
        [30, -16, 1.8], [-30, -16, 1.7],
      ]
        .map(([sx, sy, sr]) => `<circle cx="${sx}" cy="${sy}" r="${sr}" fill="${speckColor}" opacity=".85"/>`)
        .join('');
  const frontLeaves = mint
    ? `${leaf(-26, 4, 36, -72, '#8FBE88', { stroke: INK, sw: 5.5, veinColor: '#4F7C58' })}${leaf(26, 6, 32, 62, '#7FB37B', { stroke: INK, sw: 5.5, veinColor: '#4F7C58' })}`
    : baileys
      ? `<path d="M -28 3 C -14 -3 2 7 16 1 C 24 -2 30 -1 34 -4" fill="none" stroke="#8B5A2B" stroke-width="5" stroke-linecap="round" opacity=".8"/>`
      : erable
        ? `<path d="M -28 3 C -14 -3 2 7 16 1 C 24 -2 30 -1 34 -4" fill="none" stroke="#D25122" stroke-width="5" stroke-linecap="round" opacity=".85"/>`
        : '';
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot}) scale(${f(s, 4)})">
    ${backLeaves}
    <path d="M -44 6 C -48 -10 -31 -21 -15 -18 C -7 -25 9 -25 16 -18 C 33 -21 48 -10 44 6 C 32 14 -32 14 -44 6 Z" fill="${fill}" stroke="${INK}" stroke-width="6.5" stroke-linejoin="round"/>
    <path d="M -29 -10 C -32 -24 -17 -34 -4 -29 C 5 -36 22 -30 26 -16 C 28 -4 14 3 0 2 C -15 3 -27 -1 -29 -10 Z" fill="${fill}" stroke="${INK}" stroke-width="6.5" stroke-linejoin="round"/>
    <path d="M -16 -25 C -21 -38 -8 -50 6 -47 C 19 -46 26 -34 18 -25 C 13 -19 5 -20 2 -26 C -3 -21 -11 -20 -16 -25 Z" fill="${fill}" stroke="${INK}" stroke-width="6.5" stroke-linejoin="round"/>
    ${specks}
    <path d="M -33 0 C -32 -7 -25 -11 -18 -11" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity=".5"/>
    <path d="M -7 -39 C -2 -44 6 -45 11 -41" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity=".7"/>
    ${frontLeaves}
  </g>`;
}

function garnishFront(cream) {
  if (cream === 'mint') {
    return `<g>
      <path d="M 326 758 C 340 752 354 754 368 764" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
      <path d="M 326 758 C 340 752 354 754 368 764" fill="none" stroke="#6FA471" stroke-width="5" stroke-linecap="round"/>
      ${leaf(334, 746, 48, -42, '#8FBE88', { stroke: INK, sw: 5.5, veinColor: '#4F7C58' })}
      ${leaf(366, 760, 40, 46, '#9AC792', { stroke: INK, sw: 5.5, veinColor: '#4F7C58' })}
      ${peppermint(310, 772, 23, 12, '#D9574F')}
    </g>`;
  }
  if (cream === 'vanilla') {
    return `<g>
      ${vanillaPod(306, 744, 0.86, 0)}
      ${vanillaFlower(303, 730, 46, -12)}
    </g>`;
  }
  if (cream === 'erable') {
    return `<g>
      ${mapleLeaf(310, 742, 60, -24, '#DF5B2A', { sw: 5.5 })}
      ${mapleLeaf(350, 760, 47, 30, '#C63F20', { sw: 5.5 })}
      ${mapleLeaf(316, 778, 38, 8, '#EF8236', { sw: 5.5 })}
    </g>`;
  }
  return `<g>
    ${coffeeBean(308, 746, 38, -24, '#6B4226')}
    ${coffeeBean(342, 756, 34, 28, '#7A4B2A')}
    ${chocolateTruffle(314, 774, 0.44, 8, '#5E3A24')}
  </g>`;
}

/* --------------------------------------------------------------------------
   Le héros : tasse fumante ou verre glacé
   -------------------------------------------------------------------------- */
function cupFace(cx, cy, s = 1) {
  return `<g transform="translate(${cx} ${cy}) scale(${s})">
    <ellipse cx="-62" cy="17" rx="15" ry="9" fill="#E98E84" opacity=".5"/>
    <ellipse cx="62" cy="17" rx="15" ry="9" fill="#E98E84" opacity=".5"/>
    <path d="M -44 -5 C -36 -20 -24 -20 -16 -5" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
    <path d="M 16 -5 C 24 -20 36 -20 44 -5" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
    <path d="M -11 10 C -4 22 4 22 11 10" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
  </g>`;
}

function steam() {
  const paths = [
    'M 448 414 C 414 380 470 358 446 320 C 430 298 448 284 456 268',
    'M 505 404 C 470 366 536 340 506 296 C 488 270 510 252 514 230',
    'M 560 414 C 530 382 586 358 562 322 C 548 302 564 288 574 272',
  ];
  return `<g fill="none" stroke-linecap="round">
    ${paths.map((d) => `<path d="${d}" stroke="rgba(74,44,33,.15)" stroke-width="25"/>`).join('')}
    ${paths.map((d) => `<path d="${d}" stroke="#FFFDF8" stroke-width="15"/>`).join('')}
  </g>
  ${heart(480, 264, 22, '#F7A8A0', { stroke: INK, sw: 4, rot: -12 })}
  `;
}

function surfaceContents(o, cx, cy, rx, ry) {
  const coffeePath = `M ${f(cx - rx * 0.9)} ${f(cy + ry * 0.42)} C ${f(cx - rx * 0.62)} ${f(cy + ry * 0.86)} ${f(cx + rx * 0.62)} ${f(cy + ry * 0.86)} ${f(cx + rx * 0.9)} ${f(cy + ry * 0.42)}`;
  const highlightPath = `M ${f(cx - rx * 0.78)} ${f(cy + ry * 0.44)} C ${f(cx - rx * 0.5)} ${f(cy + ry * 0.74)} ${f(cx + rx * 0.5)} ${f(cy + ry * 0.74)} ${f(cx + rx * 0.78)} ${f(cy + ry * 0.44)}`;
  const mint = o.cream === 'mint';
  const baileys = o.cream === 'baileys';
  const erable = o.cream === 'erable';
  const ribbon = mint
    ? `<path d="${coffeePath}" fill="none" stroke="#B4E0B6" stroke-width="21" stroke-linecap="round"/>
       <path d="${coffeePath}" fill="none" stroke="#E1F4DE" stroke-width="6" stroke-linecap="round" opacity=".9" transform="translate(0 -3)"/>`
    : baileys
      ? `<path d="${coffeePath}" fill="none" stroke="#D9A066" stroke-width="21" stroke-linecap="round"/>
         <path d="${coffeePath}" fill="none" stroke="#F6DFC0" stroke-width="6" stroke-linecap="round" opacity=".9" transform="translate(0 -3)"/>
         ${[[-82, 0.54], [-56, 0.68], [-24, 0.73], [10, 0.73], [44, 0.67], [76, 0.55], [-40, 0.6], [28, 0.61], [58, 0.5]]
           .map(([dx, dy]) => `<circle cx="${f(cx + (dx / 100) * rx)}" cy="${f(cy + dy * ry)}" r="2.8" fill="#6B4226" opacity=".8"/>`)
           .join('')}`
      : erable
        ? `<path d="${coffeePath}" fill="none" stroke="#D25122" stroke-width="21" stroke-linecap="round"/>
           <path d="${coffeePath}" fill="none" stroke="#F6C97B" stroke-width="6" stroke-linecap="round" opacity=".9" transform="translate(0 -3)"/>
           ${[[-82, 0.54], [-56, 0.68], [-24, 0.73], [10, 0.73], [44, 0.67], [76, 0.55], [-40, 0.6], [28, 0.61], [58, 0.5]]
             .map(([dx, dy]) => `<circle cx="${f(cx + (dx / 100) * rx)}" cy="${f(cy + dy * ry)}" r="2.8" fill="#BE3E1A" opacity=".8"/>`)
             .join('')}`
        : `<path d="${coffeePath}" fill="none" stroke="#FFF0D5" stroke-width="21" stroke-linecap="round"/>
           <path d="${highlightPath}" fill="none" stroke="#FFFBEF" stroke-width="6" stroke-linecap="round" opacity=".9"/>
           ${[[-86, 0.52], [-62, 0.66], [-30, 0.72], [6, 0.74], [40, 0.7], [72, 0.6], [92, 0.46], [-50, 0.58], [24, 0.62], [58, 0.52]]
             .map(([dx, dy]) => `<circle cx="${f(cx + (dx / 100) * rx)}" cy="${f(cy + dy * ry)}" r="2.8" fill="#8E5E3F" opacity=".8"/>`)
             .join('')}`;

  const art =
    o.art === 'heart'
      ? `${heart(cx + 1, cy + 5, o.temp === 'hot' ? 94 : 82, 'rgba(105,60,35,.28)', { rot: -4 })}
         ${heart(cx, cy, o.temp === 'hot' ? 94 : 82, '#FFFBF4', { stroke: '#8C583A', sw: 5, rot: -4 })}`
      : `${leaf(cx + 2, cy + 5, o.temp === 'hot' ? 86 : 76, -18, 'rgba(105,60,35,.28)', { veins: false })}
         ${leaf(cx, cy, o.temp === 'hot' ? 86 : 76, -18, '#FFFBF4', { stroke: '#8C583A', sw: 5, veinColor: '#AE784F', veins: true })}`;

  return `<g clip-path="url(#surfaceClip)">
    <path d="M ${f(cx - rx * 0.78)} ${f(cy - ry * 0.1)} C ${f(cx - rx * 0.5)} ${f(cy - ry * 0.62)} ${f(cx + rx * 0.1)} ${f(cy - ry * 0.72)} ${f(cx + rx * 0.56)} ${f(cy - ry * 0.44)}" fill="none" stroke="#F7E5CF" stroke-width="10" stroke-linecap="round" opacity=".45"/>
    ${ribbon}
    ${art}
    ${dot(cx - 66, cy - 22, 4.5, '#FFF6E6', 0.7)}
    ${dot(cx + 74, cy + 16, 3.5, '#FFF6E6', 0.6)}
  </g>`;
}

function heroHot(o) {
  const isVanilla = o.world === 'vanilla';
  const isBaileys = o.world === 'baileys';
  const isErable = o.world === 'erable';
  const ring = isErable ? '#BE3E1A' : isBaileys ? '#B47A43' : isVanilla ? '#D9A45E' : '#D9574F';
  const handleInner = isErable ? '#F0D2A4' : isBaileys ? '#EBD2AE' : isVanilla ? '#EFD1A4' : '#CDE7D9';
  return `
    <!-- ombre, soucoupe -->
    <ellipse cx="500" cy="746" rx="236" ry="52" fill="rgba(66,32,20,.16)"/>
    <ellipse cx="500" cy="724" rx="228" ry="62" fill="#FFF8EF" stroke="${INK}" stroke-width="10"/>
    <ellipse cx="500" cy="724" rx="203" ry="50" fill="none" stroke="${ring}" stroke-width="6.5" stroke-linecap="round" stroke-dasharray="1 20" opacity=".9"/>
    <ellipse cx="500" cy="716" rx="160" ry="40" fill="#F3E0D2"/>
    ${steam()}
    <!-- anse -->
    <path d="M 636 518 C 724 492 752 590 660 632" fill="none" stroke="${INK}" stroke-width="48" stroke-linecap="round"/>
    <path d="M 636 518 C 724 492 752 590 660 632" fill="none" stroke="${handleInner}" stroke-width="27" stroke-linecap="round"/>
    <!-- corps -->
    <path d="M 345 474 C 345 580 364 664 404 696 C 448 722 552 722 596 696 C 636 664 655 580 655 474 Z" fill="url(#cupGrad)" stroke="${INK}" stroke-width="11" stroke-linejoin="round"/>
    <!-- rebord + café -->
    <ellipse cx="500" cy="470" rx="155" ry="61" fill="#FFFBF6" stroke="${INK}" stroke-width="11"/>
    <ellipse cx="500" cy="473" rx="131" ry="47" fill="url(#foamGrad)" stroke="${INK}" stroke-width="7"/>
    ${surfaceContents(o, 500, 473, 131, 47)}
    ${cupFace(500, 606, 1)}
    ${dollop(384, 450, 0.95, o.cream)}
    ${garnishFront(o.cream)}
  `;
}

function iceCube(x, y, size, rot) {
  const h = size / 2;
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot})" opacity=".92">
    <rect x="${-h}" y="${-h}" width="${size}" height="${size}" rx="${f(size * 0.2)}" fill="#FFFFFF" fill-opacity=".28" stroke="#FFF9F0" stroke-width="6"/>
    <path d="M ${f(-h * 0.55)} ${f(-h * 0.3)} L ${f(-h * 0.55)} ${f(h * 0.5)} L ${f(h * 0.3)} ${f(h * 0.5)}" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>
  </g>`;
}

function heroIced(o) {
  const isVanilla = o.world === 'vanilla';
  const isBaileys = o.world === 'baileys';
  const isErable = o.world === 'erable';
  const coasterFill = isErable ? '#BE3E1A' : isBaileys ? '#7C4E2E' : isVanilla ? '#EBC38E' : '#3F7A60';
  const ring = '#FFF8EA';
  return `
    <ellipse cx="500" cy="758" rx="214" ry="46" fill="rgba(66,32,20,.16)"/>
    <ellipse cx="500" cy="736" rx="205" ry="56" fill="${coasterFill}" stroke="${INK}" stroke-width="10"/>
    <ellipse cx="500" cy="736" rx="176" ry="42" fill="none" stroke="${ring}" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 18" opacity=".85"/>
    <!-- paille -->
    <path d="M 558 470 L 612 240" fill="none" stroke="${INK}" stroke-width="45" stroke-linecap="round"/>
    <path d="M 558 470 L 612 240" fill="none" stroke="url(#strawStripe)" stroke-width="27" stroke-linecap="round"/>
    <!-- boisson -->
    <g clip-path="url(#glassClip)">
      <rect x="330" y="380" width="340" height="380" fill="url(#milkGrad)"/>
      <path d="M 330 578 C 400 548 600 548 670 578 L 670 760 L 330 760 Z" fill="url(#coffeeGrad)"/>
      <path d="M 334 578 C 404 550 596 550 666 578" fill="none" stroke="#8C5637" stroke-width="6" opacity=".28"/>
      <path d="M 380 568 C 430 548 560 552 624 574" fill="none" stroke="#FFF6E8" stroke-width="14" stroke-linecap="round" opacity=".6"/>
      <path d="M 400 548 C 450 536 530 540 596 552" fill="none" stroke="#FFF6E8" stroke-width="8" stroke-linecap="round" opacity=".45"/>
      ${iceCube(450, 608, 56, -14)}
      ${iceCube(552, 622, 50, 12)}
      ${iceCube(588, 574, 36, -8)}
      <path d="M 380 432 C 382 500 390 572 404 636" fill="none" stroke="#FFFFFF" stroke-width="14" stroke-linecap="round" opacity=".55"/>
    </g>
    <!-- contour du verre -->
    <path d="M 352 402 C 356 520 372 634 394 694 C 432 726 568 726 606 694 C 628 634 644 520 648 402" fill="none" stroke="${INK}" stroke-width="11" stroke-linejoin="round"/>
    <!-- rebord + mousse -->
    <ellipse cx="500" cy="402" rx="148" ry="52" fill="#FFFBF6" stroke="${INK}" stroke-width="11"/>
    <ellipse cx="500" cy="405" rx="128" ry="42" fill="url(#foamGrad)" stroke="${INK}" stroke-width="7"/>
    ${surfaceContents(o, 500, 405, 128, 42)}
    <!-- frimousse -->
    ${cupFace(500, 508, 0.95)}
    <!-- reflets et gouttelettes -->
    <path d="M 374 446 C 378 510 386 574 399 636" fill="none" stroke="#FFFFFF" stroke-width="11" stroke-linecap="round" opacity=".65"/>
    <path d="M 630 472 C 625 538 618 592 609 632" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" opacity=".35"/>
    <circle cx="636" cy="548" r="7" fill="#EDF7F4" stroke="#8FBDB5" stroke-width="3.5"/>
    <circle cx="630" cy="590" r="5" fill="#EDF7F4" stroke="#8FBDB5" stroke-width="3.5"/>
    <circle cx="366" cy="522" r="6" fill="#EDF7F4" stroke="#8FBDB5" stroke-width="3.5"/>
    ${dollop(384, 391, 0.86, o.cream)}
    ${garnishFront(o.cream)}
    ${sparkle(336, 334, 14, '#FFFDF8')}
    ${sparkle(678, 350, 10, '#FFFDF8')}
  `;
}

/* --------------------------------------------------------------------------
   Décor : Maison vanille (pâtisserie crémeuse, orchidées et macarons)
   -------------------------------------------------------------------------- */
function vanillaWorld(o) {
  const skirt = 'M 62 694 C 56 760 64 818 52 852 C 84 894 136 896 166 858 C 202 902 258 904 286 862 C 322 908 382 908 412 864 C 448 912 512 912 544 864 C 578 908 640 908 668 862 C 704 904 762 902 796 858 C 830 898 888 894 948 850 C 936 810 944 752 938 694 Z';
  return `
    <rect width="1000" height="1000" fill="url(#skyGrad)"/>
    ${cloud(170, 154, 0.95, '#FFFBF2', 0.92)}
    ${cloud(752, 112, 0.78, '#FFFBF2', 0.82)}

    <!-- collines crème et caramel -->
    <path d="M -30 522 C 110 412 285 405 432 482 C 560 405 730 388 862 452 C 930 426 990 448 1030 492 L 1030 1030 L -30 1030 Z" fill="#F8E2BC" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M 568 574 C 664 468 834 436 1030 496 L 1030 680 L 540 680 Z" fill="#EBC58E" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M -30 606 C 96 506 280 500 452 568 L 452 680 L -30 680 Z" fill="#FCEAC9" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>

    <!-- pâtisserie Maison vanille -->
    ${vanillaShop(194, 524, 0.86, -2)}

    <!-- orchidée vanille géante -->
    <path d="M 926 660 C 902 566 952 470 904 390 C 880 346 862 318 856 276" fill="none" stroke="${INK}" stroke-width="26" stroke-linecap="round"/>
    <path d="M 926 660 C 902 566 952 470 904 390 C 880 346 862 318 856 276" fill="none" stroke="#7FAE79" stroke-width="13" stroke-linecap="round"/>
    <path d="M 900 402 C 880 372 812 368 794 394" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round"/>
    <path d="M 900 402 C 880 372 812 368 794 394" fill="none" stroke="#7FAE79" stroke-width="10" stroke-linecap="round"/>
    ${leaf(932, 548, 102, 44, '#8FBE88', { stroke: INK, sw: 8, veinColor: '#4F7C58' })}
    ${leaf(872, 498, 86, -44, '#9AC792', { stroke: INK, sw: 8, veinColor: '#4F7C58' })}
    ${leaf(946, 448, 78, 36, '#84B57F', { stroke: INK, sw: 8, veinColor: '#4F7C58' })}
    ${orchid(854, 270, 148, -8)}
    ${orchid(934, 384, 104, 12)}
    ${orchid(798, 392, 88, -16)}

    <!-- quelques étincelles -->
    ${sparkle(320, 226, 18, '#FFFBF0')}
    ${sparkle(552, 188, 11, '#FFFBF0')}
    ${sparkle(748, 170, 13, '#FFFBF0')}

    <!-- nappe caramel et crème -->
    <path d="${skirt}" fill="url(#skirtGrad)" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>
    <path d="${skirt}" fill="url(#dotsPattern)" opacity=".85"/>
    <path d="${skirt}" fill="none" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>
    <ellipse cx="500" cy="690" rx="440" ry="162" fill="#FFF8EC"/>
    <ellipse cx="500" cy="690" rx="440" ry="162" fill="url(#clothPattern)"/>
    <ellipse cx="500" cy="690" rx="440" ry="162" fill="none" stroke="${INK}" stroke-width="10"/>
    <path d="M 132 640 C 250 576 390 550 540 550" fill="none" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round" opacity=".6"/>

    <!-- héros -->
    ${o.temp === 'hot' ? heroHot(o) : heroIced(o)}

    <!-- assiette de macarons -->
    <ellipse cx="812" cy="770" rx="82" ry="24" fill="rgba(80,50,25,.12)"/>
    <ellipse cx="812" cy="762" rx="82" ry="24" fill="#FFFBF3" stroke="${INK}" stroke-width="8"/>
    <ellipse cx="812" cy="762" rx="57" ry="14" fill="none" stroke="rgba(74,44,33,.18)" stroke-width="4"/>
    ${macaron(806, 724, 0.66, -4, '#F6D5A6', '#FFF2DC')}
    ${macaron(790, 748, 0.9, -8, '#F7DFB4', '#FFF4DF')}
    ${macaron(842, 758, 0.72, 10, '#EBC18B', '#F8E7CB')}

    <!-- perles de sucre -->
    ${dot(285, 806, 5, '#FFFBF0', 0.9)}
    ${dot(662, 812, 4.5, '#EBC18B', 0.9)}
    ${dot(610, 790, 4, '#FFFBF0', 0.85)}
  `;
}

/* --------------------------------------------------------------------------
   Décor : Noël menthe et canne de bonbons
   -------------------------------------------------------------------------- */
function noelWorld(o) {
  const skirt = 'M 62 694 C 56 760 64 818 52 852 C 84 894 136 896 166 858 C 202 902 258 904 286 862 C 322 908 382 908 412 864 C 448 912 512 912 544 864 C 578 908 640 908 668 862 C 704 904 762 902 796 858 C 830 898 888 894 948 850 C 936 810 944 752 938 694 Z';
  return `
    <rect width="1000" height="1000" fill="url(#skyGrad)"/>

    <!-- guirlande lumineuse -->
    ${lightString(-10, 58, 245, 188, 500, 96, 6, ['#D9574F', '#F6D27A', '#7FBFA0', '#FFF8EC', '#D9574F', '#F6D27A'])}
    ${lightString(500, 96, 760, 188, 1010, 56, 6, ['#7FBFA0', '#D9574F', '#F6D27A', '#FFF8EC', '#7FBFA0', '#D9574F'])}

    <!-- flocons de neige -->
    ${snowflake(88, 252, 20, { rot: 10, opacity: 0.95 })}
    ${snowflake(316, 214, 13, { rot: -8, opacity: 0.85, sw: 4 })}
    ${snowflake(604, 214, 15, { rot: 18, opacity: 0.9, sw: 4 })}
    ${snowflake(940, 232, 18, { rot: -12, opacity: 0.92 })}
    ${snowflake(722, 302, 10, { rot: 5, opacity: 0.75, sw: 3.5 })}
    ${dot(456, 240, 4, '#FFFFFF', 0.8)}
    ${dot(848, 324, 4, '#FFFFFF', 0.8)}
    ${dot(224, 304, 3.5, '#FFFFFF', 0.75)}

    <!-- collines enneigées -->
    <path d="M -30 520 C 120 420 290 426 440 486 C 590 416 760 400 1030 490 L 1030 1030 L -30 1030 Z" fill="#E3EFE8" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M -30 604 C 96 514 280 504 452 568 L 452 680 L -30 680 Z" fill="#F8FBF8" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M 548 574 C 664 480 834 454 1030 508 L 1030 680 L 520 680 Z" fill="#D5E7DD" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>

    <!-- sapins enneigés -->
    ${pine(142, 590, 0.92, -2)}
    ${pine(258, 598, 0.66, 4)}

    <!-- forêt de cannes de bonbons -->
    ${candyCane(790, 614, 0.6, -6, true, 'caneGreen')}
    ${candyCane(884, 618, 1.0, 0, true, 'caneRed')}
    ${peppermint(934, 578, 30, 12, '#D9574F')}

    <!-- nappe vert sapin -->
    <path d="${skirt}" fill="url(#skirtGrad)" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>
    <path d="${skirt}" fill="url(#dotsPattern)" opacity=".85"/>
    <path d="${skirt}" fill="none" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>
    <ellipse cx="500" cy="690" rx="440" ry="162" fill="#FFF9F2"/>
    <ellipse cx="500" cy="690" rx="440" ry="162" fill="url(#clothPattern)"/>
    <ellipse cx="500" cy="690" rx="440" ry="162" fill="none" stroke="${INK}" stroke-width="10"/>
    <path d="M 132 640 C 250 576 390 550 540 550" fill="none" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round" opacity=".6"/>

    <!-- napperon -->
    <ellipse cx="500" cy="727" rx="262" ry="78" fill="#FFF9F2" stroke="${INK}" stroke-width="8"/>
    <ellipse cx="500" cy="727" rx="235" ry="64" fill="none" stroke="#D9574F" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 16"/>

    <!-- héros -->
    ${o.temp === 'hot' ? heroHot(o) : heroIced(o)}

    <!-- assiette de bonbons -->
    <ellipse cx="812" cy="770" rx="82" ry="24" fill="rgba(60,35,25,.12)"/>
    <ellipse cx="812" cy="762" rx="82" ry="24" fill="#FFFBF4" stroke="${INK}" stroke-width="8"/>
    <ellipse cx="812" cy="762" rx="57" ry="14" fill="none" stroke="rgba(74,44,33,.18)" stroke-width="4"/>
    ${candyCane(770, 762, 0.24, 70, false, 'caneRed')}
    ${peppermint(790, 742, 34, 10, '#D9574F')}
    ${peppermint(844, 756, 24, -25, '#3F8A6A')}

    <!-- éclats de sucre -->
    ${dot(285, 806, 5, '#FFFFFF', 0.9)}
    ${dot(662, 812, 4.5, '#C9E3D4', 0.95)}
    ${dot(610, 790, 4, '#FFFFFF', 0.85)}
  `;
}

/* --------------------------------------------------------------------------
   Décor : Bar à Baileys (soirée café, chocolat et liqueur crémeuse)
   -------------------------------------------------------------------------- */
function baileysWorld(o) {
  const skirt = 'M 62 694 C 56 760 64 818 52 852 C 84 894 136 896 166 858 C 202 902 258 904 286 862 C 322 908 382 908 412 864 C 448 912 512 912 544 864 C 578 908 640 908 668 862 C 704 904 762 902 796 858 C 830 898 888 894 948 850 C 936 810 944 752 938 694 Z';
  return `
    <rect width="1000" height="1000" fill="url(#skyGrad)"/>

    <!-- guirlande lumineuse chaude -->
    ${lightString(-10, 58, 245, 188, 500, 96, 6, ['#E8B96F', '#FFF4DC', '#C98C4E', '#FFF4DC', '#E8B96F', '#C98C4E'])}
    ${lightString(500, 96, 760, 188, 1010, 56, 6, ['#C98C4E', '#FFF4DC', '#E8B96F', '#FFF4DC', '#C98C4E', '#E8B96F'])}

    <!-- étincelles et grains de café dans le ciel -->
    ${sparkle(108, 256, 16, '#FFF7E8')}
    ${sparkle(330, 218, 11, '#FFF7E8')}
    ${sparkle(604, 226, 13, '#FFF7E8')}
    ${sparkle(938, 244, 15, '#FFF7E8')}
    ${coffeeBean(742, 300, 30, 22, '#7A4B2A')}
    ${dot(456, 250, 4, '#FFF7E8', 0.8)}
    ${dot(842, 336, 4, '#FFF7E8', 0.8)}

    <!-- collines café et caramel -->
    <path d="M -30 522 C 110 412 285 405 432 482 C 560 405 730 388 862 452 C 930 426 990 448 1030 492 L 1030 1030 L -30 1030 Z" fill="#E8C398" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M 568 574 C 664 468 834 436 1030 496 L 1030 680 L 540 680 Z" fill="#D5A26E" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M -30 606 C 96 506 280 500 452 568 L 452 680 L -30 680 Z" fill="#F3DDBB" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>

    <!-- bar à Baileys -->
    ${baileysBar(188, 524, 0.84, -2)}

    <!-- grande bouteille de Baileys et grains de café -->
    ${baileysBottle(858, 646, 1.04, 4)}
    ${coffeeBean(766, 620, 46, -28, '#6B4226')}
    ${coffeeBean(806, 654, 38, 34, '#7A4B2A')}

    <!-- nappe chocolat et crème -->
    <path d="${skirt}" fill="url(#skirtGrad)" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>
    <path d="${skirt}" fill="url(#dotsPattern)" opacity=".8"/>
    <path d="${skirt}" fill="none" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>
    <ellipse cx="500" cy="690" rx="440" ry="162" fill="#FFF8EC"/>
    <ellipse cx="500" cy="690" rx="440" ry="162" fill="url(#clothPattern)"/>
    <ellipse cx="500" cy="690" rx="440" ry="162" fill="none" stroke="${INK}" stroke-width="10"/>
    <path d="M 132 640 C 250 576 390 550 540 550" fill="none" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round" opacity=".6"/>

    <!-- héros -->
    ${o.temp === 'hot' ? heroHot(o) : heroIced(o)}

    <!-- assiette de truffes au chocolat -->
    <ellipse cx="812" cy="770" rx="82" ry="24" fill="rgba(60,35,25,.12)"/>
    <ellipse cx="812" cy="762" rx="82" ry="24" fill="#FFFBF3" stroke="${INK}" stroke-width="8"/>
    <ellipse cx="812" cy="762" rx="57" ry="14" fill="none" stroke="rgba(74,44,33,.18)" stroke-width="4"/>
    ${chocolateTruffle(804, 728, 0.66, -4, '#5E3A24')}
    ${chocolateTruffle(788, 748, 0.88, -6, '#6B4226')}
    ${chocolateTruffle(842, 756, 0.68, 10, '#84532F')}

    <!-- miettes de cacao -->
    ${dot(285, 806, 5, '#8B5A2B', 0.8)}
    ${dot(662, 812, 4.5, '#D9A066', 0.9)}
    ${dot(610, 790, 4, '#6B4226', 0.8)}
  `;
}

/* --------------------------------------------------------------------------
   Décor : Cabane à sucre (érablière, rouge carotte et tire d'érable)
   -------------------------------------------------------------------------- */
function erableWorld(o) {
  const skirt = 'M 62 694 C 56 760 64 818 52 852 C 84 894 136 896 166 858 C 202 902 258 904 286 862 C 322 908 382 908 412 864 C 448 912 512 912 544 864 C 578 908 640 908 668 862 C 704 904 762 902 796 858 C 830 898 888 894 948 850 C 936 810 944 752 938 694 Z';
  return `
    <rect width="1000" height="1000" fill="url(#skyGrad)"/>

    <!-- guirlande lumineuse rouge carotte -->
    ${lightString(-10, 58, 245, 188, 500, 96, 6, ['#DF5B2A', '#FFF4DC', '#EF8236', '#FFF4DC', '#C63F20', '#EF8236'])}
    ${lightString(500, 96, 760, 188, 1010, 56, 6, ['#EF8236', '#FFF4DC', '#DF5B2A', '#FFF4DC', '#C63F20', '#EF8236'])}

    <!-- feuilles d'érable dans le ciel -->
    ${mapleLeaf(108, 252, 38, -24, '#DF5B2A', { opacity: 0.95 })}
    ${mapleLeaf(330, 214, 28, 18, '#EF8236', { opacity: 0.9 })}
    ${mapleLeaf(604, 226, 32, -12, '#C63F20', { opacity: 0.92 })}
    ${mapleLeaf(938, 240, 36, 28, '#DF5B2A', { opacity: 0.92 })}
    ${sparkle(458, 166, 13, '#FFF7E8')}
    ${dot(456, 278, 4, '#FFF7E8', 0.8)}
    ${dot(842, 332, 4, '#FFF7E8', 0.8)}

    <!-- collines rouge carotte et or -->
    <path d="M -30 522 C 110 412 285 405 432 482 C 560 405 730 388 862 452 C 930 426 990 448 1030 492 L 1030 1030 L -30 1030 Z" fill="#F3B68C" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M 568 574 C 664 468 834 436 1030 496 L 1030 680 L 540 680 Z" fill="#E6976A" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M -30 606 C 96 506 280 500 452 568 L 452 680 L -30 680 Z" fill="#FBD9BE" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>

    <!-- érables et cabane à sucre -->
    ${mapleTree(78, 604, 0.8, -3, '#DF5B2A')}
    ${mapleTree(296, 612, 0.6, 3, '#EF8236')}
    ${sugarShack(188, 524, 0.84, -2)}

    <!-- cruche de sirop d'érable -->
    ${mapleJug(858, 646, 1.04, 4)}
    ${mapleLeaf(762, 628, 44, -28, '#C63F20', { sw: 5.5 })}
    ${mapleLeaf(804, 660, 36, 34, '#EF8236', { sw: 5.5 })}

    <!-- nappe rouge carotte et crème -->
    <path d="${skirt}" fill="url(#skirtGrad)" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>
    <path d="${skirt}" fill="url(#dotsPattern)" opacity=".8"/>
    <path d="${skirt}" fill="none" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>
    <ellipse cx="500" cy="690" rx="440" ry="162" fill="#FFF8EC"/>
    <ellipse cx="500" cy="690" rx="440" ry="162" fill="url(#clothPattern)"/>
    <ellipse cx="500" cy="690" rx="440" ry="162" fill="none" stroke="${INK}" stroke-width="10"/>
    <path d="M 132 640 C 250 576 390 550 540 550" fill="none" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round" opacity=".6"/>

    <!-- héros -->
    ${o.temp === 'hot' ? heroHot(o) : heroIced(o)}

    <!-- assiette de tire d'érable -->
    <ellipse cx="812" cy="770" rx="82" ry="24" fill="rgba(60,35,25,.12)"/>
    <ellipse cx="812" cy="762" rx="82" ry="24" fill="#FFFBF3" stroke="${INK}" stroke-width="8"/>
    <ellipse cx="812" cy="762" rx="57" ry="14" fill="none" stroke="rgba(74,44,33,.18)" stroke-width="4"/>
    ${mapleLeaf(812, 742, 36, 18, '#EF8236', { sw: 5 })}
    ${mapleTaffy(792, 750, 0.78, -12)}
    ${mapleTaffy(842, 756, 0.7, 10)}

    <!-- éclats de sucre d'érable -->
    ${dot(285, 806, 5, '#D25122', 0.85)}
    ${dot(662, 812, 4.5, '#EF8236', 0.9)}
    ${dot(610, 790, 4, '#BE3E1A', 0.8)}
  `;
}

/* --------------------------------------------------------------------------
   Définitions & assemblage
   -------------------------------------------------------------------------- */
function defs(o) {
  const isVanilla = o.world === 'vanilla';
  const isBaileys = o.world === 'baileys';
  const isErable = o.world === 'erable';
  const surfaceEllipse =
    o.temp === 'hot'
      ? '<ellipse cx="500" cy="473" rx="131" ry="47"/>'
      : '<ellipse cx="500" cy="405" rx="128" ry="42"/>';
  const glassClip =
    o.temp === 'iced'
      ? '<clipPath id="glassClip"><path d="M 352 402 C 356 520 372 634 394 694 C 432 726 568 726 606 694 C 628 634 644 520 648 402 Z"/></clipPath>'
      : '';
  const tableClip = '';

  return `<defs>
    <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
      ${
        isErable
          ? '<stop offset="0" stop-color="#FFF2E4"/><stop offset=".55" stop-color="#FBD3B4"/><stop offset="1" stop-color="#F2A26C"/>'
          : isBaileys
            ? '<stop offset="0" stop-color="#FBEBD5"/><stop offset=".55" stop-color="#F0CFA3"/><stop offset="1" stop-color="#D8A672"/>'
            : isVanilla
              ? '<stop offset="0" stop-color="#FFF5DF"/><stop offset=".55" stop-color="#FBE6C4"/><stop offset="1" stop-color="#F7D9AE"/>'
              : '<stop offset="0" stop-color="#E9F4EF"/><stop offset=".55" stop-color="#F5F0E9"/><stop offset="1" stop-color="#F8E5DF"/>'
      }
    </linearGradient>
    <linearGradient id="cupGrad" x1="0" y1="0" x2="0" y2="1">
      ${
        isErable
          ? '<stop offset="0" stop-color="#FFFAF2"/><stop offset="1" stop-color="#F4C49E"/>'
          : isBaileys
            ? '<stop offset="0" stop-color="#FFFBF2"/><stop offset="1" stop-color="#EBD3B0"/>'
            : isVanilla
              ? '<stop offset="0" stop-color="#FFFCF5"/><stop offset="1" stop-color="#F4DDB8"/>'
              : '<stop offset="0" stop-color="#FFFCF6"/><stop offset="1" stop-color="#DDEFE4"/>'
      }
    </linearGradient>
    <linearGradient id="foamGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#F2D6B5"/><stop offset="1" stop-color="#DFB58A"/>
    </linearGradient>
    <linearGradient id="coffeeGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#C68B5F"/><stop offset="1" stop-color="#A46741"/>
    </linearGradient>
    <linearGradient id="milkGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FCF1DF"/><stop offset="1" stop-color="#EDD7B7"/>
    </linearGradient>
    <linearGradient id="mintGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#D1EFCF"/><stop offset="1" stop-color="#9FD2A3"/>
    </linearGradient>
    <linearGradient id="vanillaGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFFAED"/><stop offset="1" stop-color="#F3E0BF"/>
    </linearGradient>
    <linearGradient id="baileysGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFF3DC"/><stop offset="1" stop-color="#DDB27C"/>
    </linearGradient>
    <linearGradient id="erableGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFF3E6"/><stop offset="1" stop-color="#EE9B66"/>
    </linearGradient>
    <linearGradient id="skirtGrad" x1="0" y1="0" x2="0" y2="1">
      ${isErable ? '<stop offset="0" stop-color="#C75627"/><stop offset="1" stop-color="#993716"/>' : isBaileys ? '<stop offset="0" stop-color="#9A6A3F"/><stop offset="1" stop-color="#6B4226"/>' : isVanilla ? '<stop offset="0" stop-color="#F7E2BC"/><stop offset="1" stop-color="#EAC28A"/>' : '<stop offset="0" stop-color="#4B866A"/><stop offset="1" stop-color="#2F6A50"/>'}
    </linearGradient>
    <linearGradient id="woodGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#F1CD9F"/><stop offset="1" stop-color="#DDAE7D"/>
    </linearGradient>
    <linearGradient id="potGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#E7A07C"/><stop offset="1" stop-color="#D18563"/>
    </linearGradient>
    <linearGradient id="canGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#B9DBD6"/><stop offset="1" stop-color="#93C0BB"/>
    </linearGradient>
    <pattern id="strawStripe" width="32" height="32" patternUnits="userSpaceOnUse" patternTransform="rotate(24)">
      <rect width="32" height="32" fill="#FFF8F0"/><rect width="16" height="32" fill="${isErable ? '#BE3E1A' : isBaileys ? '#8B5A2B' : isVanilla ? '#D9A35B' : '#D9574F'}"/>
    </pattern>
    <pattern id="clothPattern" width="76" height="76" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)">
      <rect width="38" height="76" fill="${isErable ? '#D25122' : isBaileys ? '#B27B4A' : isVanilla ? '#DA9E5F' : '#D96B63'}" opacity=".14"/><rect width="76" height="38" fill="${isErable ? '#D25122' : isBaileys ? '#B27B4A' : isVanilla ? '#DA9E5F' : '#D96B63'}" opacity=".14"/>
    </pattern>
    <pattern id="caneRed" width="46" height="46" patternUnits="userSpaceOnUse" patternTransform="rotate(34)">
      <rect width="46" height="46" fill="#FFF8F0"/><rect width="23" height="46" fill="#DD5A52"/>
    </pattern>
    <pattern id="caneGreen" width="46" height="46" patternUnits="userSpaceOnUse" patternTransform="rotate(34)">
      <rect width="46" height="46" fill="#FFF8F0"/><rect width="23" height="46" fill="#3F8A6A"/>
    </pattern>
    <pattern id="dotsPattern" width="48" height="48" patternUnits="userSpaceOnUse">
      <circle cx="12" cy="12" r="5" fill="#FFF8F0" opacity=".55"/><circle cx="36" cy="36" r="5" fill="#FFF8F0" opacity=".55"/>
    </pattern>
    <clipPath id="surfaceClip">${surfaceEllipse}</clipPath>
    ${glassClip}
    ${tableClip}
  </defs>`;
}

function buildScene(o) {
  const worldLabels = {
    noel: 'dans un décor de Noël',
    vanilla: 'dans une maison vanille',
    baileys: 'dans un bar à Baileys',
    erable: 'dans une cabane à sucre',
  };
  const labels = {
    temp: CATALOG.temp.find((item) => item.id === o.temp).label.toLowerCase(),
    art: o.art === 'heart' ? 'de cœur' : 'de feuille',
    cream: CATALOG.cream.find((item) => item.id === o.cream).label.toLowerCase(),
    world: worldLabels[o.world],
  };
  const title = `Café ${labels.temp} au dessin ${labels.art}, saveur ${labels.cream}, ${labels.world}`;
  const inner =
    o.world === 'vanilla'
      ? vanillaWorld(o)
      : o.world === 'baileys'
        ? baileysWorld(o)
        : o.world === 'erable'
          ? erableWorld(o)
          : noelWorld(o);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000" role="img" aria-labelledby="sceneTitle">
  <title id="sceneTitle">${title}</title>
${defs(o)}
${inner}
</svg>
`;
}

/* --------------------------------------------------------------------------
   Génération des 16 scènes (l'univers découle de la saveur)
   -------------------------------------------------------------------------- */
if (fs.existsSync(OUT_DIR)) {
  for (const file of fs.readdirSync(OUT_DIR)) {
    if (/\.(svg|webp|jpg|png)$/i.test(file)) {
      fs.unlinkSync(path.join(OUT_DIR, file));
    }
  }
} else {
  fs.mkdirSync(OUT_DIR, { recursive: true });
}

const scenes = {};
for (const temp of CATALOG.temp) {
  for (const art of CATALOG.art) {
    for (const cream of CATALOG.cream) {
      const o = { temp: temp.id, art: art.id, cream: cream.id, world: WORLD_BY_CREAM[cream.id] };
      const key = DIMENSIONS.map((d) => o[d]).join('-');
      const svg = buildScene(o);
      scenes[key] = svg;
      fs.writeFileSync(path.join(OUT_DIR, `${key}.svg`), svg, 'utf8');
    }
  }
}

// Version embarquée (data URI) pour que la carte de partage fonctionne aussi
// quand index.html est ouvert directement en file://, sans serveur.
const embedded = {};
for (const [key, svg] of Object.entries(scenes)) {
  embedded[key] = `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
}
const dataFile = path.join(__dirname, '..', 'assets', 'coffee-data.js');
fs.writeFileSync(
  dataFile,
  `/* Généré par tools/build-scenes.mjs — ne pas modifier à la main. */\nwindow.CAFE_IMAGE_DATA = ${JSON.stringify(embedded)};\n`,
  'utf8'
);

console.log(
  `✓ ${Object.keys(scenes).length} illustrations SVG générées dans ${path.relative(process.cwd(), OUT_DIR)} (+ assets/coffee-data.js)`
);
