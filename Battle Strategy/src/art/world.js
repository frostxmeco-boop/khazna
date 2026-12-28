// خلفيات البيئات والحصون، مرسومة بالكود.
import { PEOPLES } from '../data/campaign.js';
import { rng } from '../sim/battle.js';
export const VH = 540, GROUND = 420;
const B = {
  oasis:    { sky: ['#5f93b0', '#cfd3b4', '#f1cf96'], sun: '#fff0c2', far: '#c99d70', mid: '#a97c4f', gnd: ['#d9b37a', '#b48650'], palms: 14, water: 1 },
  desert:   { sky: ['#a45c3b', '#e39a5b', '#f8d08c'], sun: '#fff1bd', far: '#a8623f', mid: '#8b4d2e', gnd: ['#d99a5c', '#a9683a'], palms: 2, mesa: 1 },
  river:    { sky: ['#6b8f9e', '#c3c9ae', '#ecd7a4'], sun: '#fff3cd', far: '#8d9b7c', mid: '#6f7b4f', gnd: ['#b39d66', '#83703f'], palms: 18, ford: 1 },
  hills:    { sky: ['#5e8bb4', '#a9c6cf', '#f0dfb6'], sun: '#fff6d8', far: '#8598a0', mid: '#76845a', gnd: ['#b9a672', '#837246'], palms: 0, cypress: 13 },
  nile:     { sky: ['#4b6b93', '#d59a78', '#f7cd8d'], sun: '#ffe3a6', far: '#b98563', mid: '#77804a', gnd: ['#c9a667', '#91713d'], palms: 16, ford: 1, water: 1 },
  mountain: { sky: ['#42597c', '#93a7bb', '#e4d5c8'], sun: '#fff4e3', far: '#66788f', mid: '#59615c', gnd: ['#b7ab98', '#7c7263'], palms: 0, cypress: 6, snow: 1 },
};
const mkCanvas = (scene, key, w, h, draw) => { if (scene.textures.exists(key)) return key; const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); scene.textures.addCanvas(key, cv); return key; };
function ridge(c, w, base, amp, col, R, step = 60, snow) {
  const pts = []; for (let x = -step; x <= w + step; x += step) pts.push([x, base - R() * amp]);
  c.fillStyle = col; c.beginPath(); c.moveTo(-step, VH); pts.forEach(p => c.lineTo(...p)); c.lineTo(w + step, VH); c.fill();
  if (snow) for (let i = 1; i < pts.length - 1; i++) { const [x, y] = pts[i]; if (y > base - amp * .5 || y > pts[i - 1][1] || y > pts[i + 1][1]) continue; const l = pts[i - 1], r = pts[i + 1], t = .35; c.fillStyle = '#eef2f5'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (l[0] - x) * t, y + (l[1] - y) * t); c.lineTo(x - step * .08, y + 13); c.lineTo(x + step * .06, y + 9); c.lineTo(x + (r[0] - x) * t, y + (r[1] - y) * t); c.fill(); }
}
function dunes(c, w, base, amp, col, R) { c.fillStyle = col; c.beginPath(); c.moveTo(0, VH); c.lineTo(0, base); let x = 0; while (x < w) { const s = 130 + R() * 170; c.quadraticCurveTo(x + s * .55, base - amp * (.6 + R() * .8), x + s, base - R() * 12); x += s; } c.lineTo(w, VH); c.fill(); }
export function palm(c, x, y, s, R) {
  const bend = (R() - .5) * 26 * s, h = 88 * s; c.strokeStyle = '#6d4c30'; c.lineWidth = 7 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - h * .6, x + bend, y - h); c.stroke();
  for (let i = 0; i < 10; i++) { const a = -Math.PI * (i / 9) * 1.25 + .4, L = (36 + R() * 10) * s, ex = x + bend + Math.cos(a) * L, ey = y - h + Math.sin(a) * L * .65 + 14 * s; c.strokeStyle = i % 2 ? '#56703a' : '#3f5a30'; c.lineWidth = 4.5 * s; c.beginPath(); c.moveTo(x + bend, y - h); c.quadraticCurveTo(x + bend + Math.cos(a) * L * .6, y - h + Math.sin(a) * L - 5 * s, ex, ey); c.stroke(); }
  c.fillStyle = '#a5612a'; c.beginPath(); c.ellipse(x + bend + 5 * s, y - h + 10 * s, 5 * s, 8 * s, 0, 0, 7); c.fill();
}
function town(c, w, y, col, R, dome) { for (let x = 40; x < w; x += 24 + R() * 46) { if (R() < .3) { x += 120 * R(); continue; } const bw = 26 + R() * 40, bh = 18 + R() * 42; c.fillStyle = col; c.fillRect(x, y - bh, bw, bh + 30); for (let i = 0; i < bw - 4; i += 9) c.fillRect(x + i, y - bh - 5, 5, 6); if (dome && R() < .3) { c.beginPath(); c.arc(x + bw / 2, y - bh, bw * .32, Math.PI, 0); c.fill(); } c.fillStyle = 'rgba(40,20,10,.35)'; for (let i = 6; i < bw - 7; i += 13) c.fillRect(x + i, y - bh + 10, 4, 8); } }

export function backdrop(scene, biome, seed) {
  const b = B[biome], id = biome + seed, R = rng(seed * 31 + 7), k = n => `bg_${id}_${n}`;
  mkCanvas(scene, k('sky'), 960, VH, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, GROUND); b.sky.forEach((s, i) => g.addColorStop(i / 2, s)); c.fillStyle = g; c.fillRect(0, 0, w, h); const sx = 680, sy = 175, r = c.createRadialGradient(sx, sy, 8, sx, sy, 230); r.addColorStop(0, b.sun); r.addColorStop(.12, b.sun + 'cc'); r.addColorStop(1, b.sun + '00'); c.fillStyle = r; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.13)'; for (let i = 0; i < 16; i++) { c.beginPath(); c.ellipse(R() * w, 40 + R() * 170, 50 + R() * 120, 4 + R() * 9, 0, 0, 7); c.fill(); } });
  mkCanvas(scene, k('far'), 1500, VH, (c, w) => { if (b.mesa) { c.fillStyle = b.far; for (let x = 0; x < w; x += 190 + R() * 140) { const mw = 90 + R() * 130, mh = 60 + R() * 90; c.beginPath(); c.moveTo(x - 22, 380); c.lineTo(x + 8, 380 - mh); c.lineTo(x + mw - 8, 380 - mh); c.lineTo(x + mw + 22, 380); c.fill(); } dunes(c, w, 372, 26, b.far, R); } else if (biome === 'mountain' || biome === 'hills') ridge(c, w, 372, biome === 'mountain' ? 230 : 110, b.far, R, biome === 'mountain' ? 85 : 110, b.snow); else dunes(c, w, 360, 55, b.far, R); const g = c.createLinearGradient(0, 240, 0, 420); g.addColorStop(0, b.sky[2] + '00'); g.addColorStop(1, b.sky[2] + 'bb'); c.globalCompositeOperation = 'source-atop'; c.fillStyle = g; c.fillRect(0, 0, w, VH); });
  mkCanvas(scene, k('mid'), 2000, VH, (c, w) => { town(c, w, 392, b.mid, R, biome === 'mountain' || biome === 'river'); dunes(c, w, 398, 18, b.mid, R); if (b.water) { const g = c.createLinearGradient(0, 396, 0, 420); g.addColorStop(0, '#8fb3a9'); g.addColorStop(1, '#4d7b7c'); c.fillStyle = g; c.fillRect(0, 398, w, 30); c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 60; i++) c.fillRect(R() * w, 400 + R() * 18, 14 + R() * 30, 1.2); } for (let i = 0; i < (b.cypress || 0) * 2; i++) { const x = R() * w, h = 34 + R() * 34; c.fillStyle = i % 2 ? '#3d4d30' : '#4b5c38'; c.beginPath(); c.ellipse(x, 402 - h / 2, 6 + h * .07, h / 2, 0, 0, 7); c.fill(); } for (let i = 0; i < b.palms; i++) palm(c, R() * w, 404, .5 + R() * .4, R); });
  mkCanvas(scene, k('gnd'), 2200, VH - GROUND + 20, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, b.gnd[0]); g.addColorStop(1, b.gnd[1]); c.fillStyle = g; c.beginPath(); c.moveTo(0, h); c.lineTo(0, 8); for (let x = 0; x <= w; x += 40) c.lineTo(x, 5 + R() * 5); c.lineTo(w, h); c.fill();
    if (b.ford) { const x = w / 2, q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#7fa9a5'); q.addColorStop(1, '#3f6d72'); c.fillStyle = q; c.beginPath(); c.moveTo(x - 120, 7); c.lineTo(x + 120, 7); c.lineTo(x + 175, h); c.lineTo(x - 175, h); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 34; i++) c.fillRect(x - 120 + R() * 220, 14 + R() * (h - 20), 12 + R() * 26, 1.4); }
    for (let i = 0; i < 260; i++) { const x = R() * w, y = 16 + R() * (h - 16); if (b.ford && Math.abs(x - w / 2) < 185) continue; c.fillStyle = R() < .5 ? 'rgba(60,30,10,.20)' : 'rgba(255,240,200,.22)'; c.beginPath(); c.ellipse(x, y, 2 + R() * 9, 1 + R() * 2, 0, 0, 7); c.fill(); }
    for (let i = 0; i < 46; i++) { const x = R() * w, y = 14 + R() * (h - 20); if (b.ford && Math.abs(x - w / 2) < 185) continue; if (b.snow) { c.fillStyle = 'rgba(244,247,250,.8)'; c.beginPath(); c.ellipse(x, y, 16 + R() * 40, 3 + R() * 4, 0, 0, 7); c.fill(); } else { c.strokeStyle = b.mesa ? '#7b5a33' : '#6c7340'; c.lineWidth = 1.5; for (let j = -2; j < 3; j++) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + j * 3.4, y - 7 - R() * 5); c.stroke(); } } } });
  return { sky: k('sky'), far: k('far'), mid: k('mid'), gnd: k('gnd') };
}

// الحصن يتغير مع العصر: طين، ثم آجر، ثم حجر، ثم قلعة.
export function fortress(scene, people, era) {
  const P = PEOPLES[people], M = [['#b98c60', '#8f6641'], ['#c08a5c', '#8a5a38'], ['#cbb48c', '#94805a'], ['#bcb19a', '#807662']][era];
  return mkCanvas(scene, `fort_${people}_${era}`, 520, 640, (c) => {
    c.scale(2, 2); const R = rng(era * 9 + people.length), g = 312;
    const wall = (x, w, h, col = M[0]) => { const y = g - h, q = c.createLinearGradient(x, 0, x + w, 0); q.addColorStop(0, col); q.addColorStop(1, M[1]); c.fillStyle = q; c.fillRect(x, y, w, h); for (let i = 0; i < w - 3; i += 13) { c.fillRect(x + i, y - 9, 8, 10); } c.fillStyle = 'rgba(50,25,8,.17)'; if (era) for (let j = 8; j < h; j += era > 1 ? 12 : 7) for (let i = (j / 6 | 0) % 2 * 9; i < w; i += era > 1 ? 21 : 13) { if (R() < .6) c.fillRect(x + i, y + j, era > 1 ? 18 : 10, 1.3); } else for (let i = 0; i < 26; i++) c.fillRect(x + R() * (w - 12), y + R() * h, 5 + R() * 9, 1.6); };
    wall(30, 200, 92 + era * 10); wall(18, 54, 138 + era * 18); wall(186, 56, 128 + era * 16);
    if (era) wall(98, 64, 158 + era * 24);
    if (era === 0) { c.strokeStyle = '#6d4c30'; c.lineWidth = 4; for (let i = 26; i < 70; i += 11) { c.beginPath(); c.moveTo(i, g - 118); c.lineTo(i, g - 110); c.stroke(); } palm(c, 128, g - 88, .85, R); }
    if (era >= 2) for (const [x, h] of [[45, 138 + era * 18], [214, 128 + era * 16]]) { c.fillStyle = M[1]; c.fillRect(x - 32, g - h + 14, 64, 5); }
    for (const [x, y] of [[45, 100], [214, 92], [45, 60], ...(era ? [[130, 150], [130, 118]] : [])]) { c.fillStyle = '#2c1a0e'; c.fillRect(x - 3, g - y - era * 9, 6, 16); }
    c.fillStyle = M[1]; c.fillRect(103, g - 72, 54, 72); c.fillStyle = '#3a2413'; c.beginPath(); if (era) { c.moveTo(110, g); c.lineTo(110, g - 40); c.quadraticCurveTo(112, g - 60, 130, g - 66); c.quadraticCurveTo(148, g - 60, 150, g - 40); c.lineTo(150, g); } else c.rect(111, g - 56, 38, 56); c.fill(); c.strokeStyle = '#6d4a2a'; c.lineWidth = 3; for (let i = 116; i < 150; i += 9) { c.beginPath(); c.moveTo(i, g); c.lineTo(i, g - 44); c.stroke(); } c.fillStyle = P.trim; c.fillRect(103, g - 75, 54, 4);
    for (const x of [82, 172]) { c.fillStyle = P.main; c.beginPath(); c.moveTo(x - 8, g - 86); c.lineTo(x + 8, g - 86); c.lineTo(x + 8, g - 42); c.lineTo(x, g - 34); c.lineTo(x - 8, g - 42); c.fill(); c.fillStyle = P.trim; c.fillRect(x - 8, g - 80, 16, 3); c.fillRect(x - 8, g - 50, 16, 2); }
  });
}
export function basics(scene) {
  const dot = (k, r, stops) => mkCanvas(scene, k, r * 2, r * 2, c => { const g = c.createRadialGradient(r, r, 0, r, r, r); stops.forEach(([a, b]) => g.addColorStop(a, b)); c.fillStyle = g; c.fillRect(0, 0, r * 2, r * 2); });
  dot('dust', 16, [[0, 'rgba(225,190,140,.75)'], [1, 'rgba(225,190,140,0)']]); dot('fire', 16, [[0, '#fff6c0'], [.35, '#ffae2b'], [.7, 'rgba(214,62,16,.7)'], [1, 'rgba(120,20,0,0)']]); dot('spark', 8, [[0, '#fff'], [.4, '#ffe39a'], [1, 'rgba(255,200,80,0)']]);
  mkCanvas(scene, 'arrow', 44, 8, c => { c.fillStyle = '#5d3d25'; c.fillRect(4, 3, 32, 2); c.fillStyle = '#dfe3e4'; c.beginPath(); c.moveTo(34, 0); c.lineTo(44, 4); c.lineTo(34, 8); c.fill(); c.fillStyle = '#efe2c4'; c.fillRect(0, 1, 9, 6); });
  mkCanvas(scene, 'stone', 26, 26, c => { c.fillStyle = '#77716a'; c.beginPath(); c.arc(13, 13, 12, 0, 7); c.fill(); c.fillStyle = '#a49d92'; c.beginPath(); c.arc(9, 9, 6, 0, 7); c.fill(); });
  mkCanvas(scene, 'pot', 22, 28, c => { c.fillStyle = '#b5622f'; c.beginPath(); c.ellipse(11, 18, 9, 10, 0, 0, 7); c.fill(); c.fillStyle = '#ffb52e'; c.beginPath(); c.moveTo(6, 9); c.lineTo(11, 0); c.lineTo(16, 9); c.fill(); });
  mkCanvas(scene, 'flag', 8, 100, c => { c.fillStyle = '#5b3c22'; c.fillRect(2, 0, 4, 100); });
  mkCanvas(scene, 'camel', 220, 170, c => { c.scale(2, 2); const k = '#b0824f'; c.strokeStyle = k; c.lineCap = 'round'; c.lineWidth = 5; for (const x of [30, 38, 66, 74]) { c.beginPath(); c.moveTo(x, 48); c.lineTo(x + 1, 80); c.stroke(); } c.fillStyle = k; c.beginPath(); c.ellipse(52, 44, 28, 12, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(50, 32, 13, 13, 0, 0, 7); c.fill(); c.lineWidth = 9; c.beginPath(); c.moveTo(76, 42); c.quadraticCurveTo(94, 48, 92, 20); c.stroke(); c.beginPath(); c.ellipse(97, 17, 10, 5.5, .2, 0, 7); c.fill(); c.fillStyle = '#8a3b2a'; c.fillRect(32, 26, 36, 22); c.fillStyle = '#e2b94f'; c.fillRect(32, 31, 36, 3); c.fillRect(32, 41, 36, 3); c.fillStyle = '#6b4728'; c.fillRect(38, 14, 24, 13); c.fillStyle = '#e2b94f'; c.fillRect(48, 17, 5, 6); });
}
