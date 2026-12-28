// رسم الجنود بالكود: كل وحدة 8 إطارات (0-5 مشي، 6-7 ضربة). تُستبدل لاحقًا بصور نهائية بالمفاتيح نفسها.
import { PEOPLES } from '../data/campaign.js';
export const FW = 150, FH = 130, FRAMES = 8;
const TAU = Math.PI * 2, STEEL = '#c3c8c9', IRON = '#7d8487', WOOD = '#7a5230', LEATHER = '#5d3d25';

const poly = (c, pts, f) => { c.fillStyle = f; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
const line = (c, pts, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
const oval = (c, x, y, rx, ry, f, rot = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };

function shield(c, x, y, P, era, big) {
  const s = big ? 1.15 : 1;
  if (era === 3) { poly(c, [[x - 9 * s, y - 14], [x + 9 * s, y - 14], [x + 7 * s, y + 6], [x, y + 20 * s], [x - 7 * s, y + 6]], P.dark); poly(c, [[x - 6 * s, y - 11], [x + 6 * s, y - 11], [x + 4.5 * s, y + 5], [x, y + 14 * s], [x - 4.5 * s, y + 5]], P.main); line(c, [[x, y - 10], [x, y + 11]], P.trim, 2); return; }
  const ry = P.shield === 'oval' ? 17 : 12;
  oval(c, x, y, 11 * s, ry * s, era ? P.dark : LEATHER); oval(c, x, y, 8.5 * s, (ry - 2.5) * s, P.main);
  c.strokeStyle = P.trim; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y, 5.5 * s, (ry - 6) * s, 0, 0, TAU); c.stroke();
  oval(c, x, y, 3, 3, era ? STEEL : P.trim);
}

function head(c, x, y, P, era, armored) {
  oval(c, x, y, 7, 8, P.skin); poly(c, [[x - 5, y + 2], [x + 7, y + 1], [x + 5, y + 10], [x, y + 11]], '#2b1d14'); oval(c, x + 4, y - 1, 1.1, 1.3, '#1a120c');
  if (armored || era >= 2 && P.hat !== 'turban') {
    if (era >= 1) { poly(c, [[x - 8, y - 2], [x - 3, y - 1], [x - 2, y + 11], [x - 10, y + 12]], IRON); }
    poly(c, [[x - 8, y - 1], [x - 7, y - 8], [x, y - 17], [x + 7, y - 8], [x + 8, y - 1]], STEEL); line(c, [[x - 8, y - 2], [x + 8, y - 2]], P.trim, 2.4); line(c, [[x + 5, y - 2], [x + 6, y + 4]], IRON, 1.6);
    if (P.hat === 'crest') { c.fillStyle = P.main; c.beginPath(); c.arc(x - 1, y - 11, 10, Math.PI, TAU * .98); c.fill(); }
    else if (P.hat === 'plume') line(c, [[x, y - 17], [x - 5, y - 24], [x - 12, y - 23]], P.main, 3.5);
    else line(c, [[x, y - 17], [x, y - 21]], P.trim, 2);
    return;
  }
  if (P.hat === 'cone') { poly(c, [[x - 8, y - 3], [x + 8, y - 3], [x + 1, y - 18]], P.main); line(c, [[x - 8, y - 3], [x + 8, y - 3]], P.trim, 3); }
  else if (P.hat === 'cap' || P.hat === 'plume') { c.fillStyle = P.main; c.beginPath(); c.arc(x, y - 3, 8, Math.PI, TAU); c.fill(); line(c, [[x - 8, y - 3], [x + 8, y - 3]], P.trim, 2.6); }
  else if (P.hat === 'crest') { c.fillStyle = IRON; c.beginPath(); c.arc(x, y - 2, 8.5, Math.PI, TAU); c.fill(); line(c, [[x - 8, y - 2], [x + 8, y - 2]], P.trim, 2.4); }
  else {
    if (P.hat === 'wrap') poly(c, [[x - 8, y - 5], [x - 2, y - 4], [x - 5, y + 12], [x - 13, y + 11]], P.trim);
    oval(c, x, y - 7, 9.5, 6, P.trim); c.strokeStyle = 'rgba(80,50,20,.45)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - 8, y - 6); c.quadraticCurveTo(x, y - 12, x + 8, y - 7); c.moveTo(x - 7, y - 3); c.quadraticCurveTo(x + 1, y - 8, x + 9, y - 5); c.stroke();
  }
}

function torso(c, x, y, P, era, armored, seated) {
  const h = seated ? 25 : 34;
  poly(c, [[x - 8, y], [x + 8, y], [x + 11, y + h], [x - 12, y + h]], P.main);
  poly(c, [[x - 8, y], [x - 2, y], [x - 5, y + h], [x - 12, y + h]], P.dark);
  if (armored) {
    const top = [[x - 9, y - 1], [x + 9, y - 1], [x + 9, y + 20], [x - 9, y + 20]];
    c.save(); c.beginPath(); top.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.closePath(); c.fillStyle = armored > 1 ? '#9aa1a3' : '#858c8f'; c.fill(); c.clip();
    if (armored > 1) { for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { c.fillStyle = (i + j) % 2 ? '#b9bfc0' : '#828a8d'; c.fillRect(x - 9 + i * 3.4, y - 1 + j * 4.6, 2.7, 4); } line(c, [[x - 9, y + 7], [x + 9, y + 7]], P.trim, 1); }
    else { c.fillStyle = '#b5bbbd'; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) c.fillRect(x - 9 + i * 2.4 + (j % 2), y + j * 2.6, 1.1, 1.1); }
    c.restore();
  }
  line(c, [[x - 10, y + 20], [x + 9, y + 20]], P.trim, 2.6);
  line(c, [[x - 12, y + h], [x + 11, y + h]], P.trim, 1.6);
}

function sword(c, x, y, a, era) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = STEEL; c.fillRect(4, -1.6, 27, 3.2); poly(c, [[31, -1.6], [35, 0], [31, 1.6]], STEEL); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(4, -1.4, 26, 1); c.fillStyle = era ? '#c59a3c' : IRON; c.fillRect(2, -5, 3, 10); c.fillStyle = LEATHER; c.fillRect(-5, -1.7, 7, 3.4); c.restore(); }
function spear(c, x, y, a, L, P) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = WOOD; c.fillRect(-L * .4, -1.4, L, 2.8); poly(c, [[L * .6, -3.6], [L * .6 + 13, 0], [L * .6, 3.6]], STEEL); if (P) poly(c, [[L * .6 - 3, 1], [L * .6 - 17, 3], [L * .6 - 15, 11], [L * .6 - 3, 8]], P.main); c.restore(); }
function bow(c, x, y, pull, era) {
  if (era === 3) { c.save(); c.translate(x, y); c.fillStyle = WOOD; c.fillRect(-14, -2, 30, 5); line(c, [[12, -13], [16, 0], [12, 13]], LEATHER, 3.4); line(c, [[12, -13], [pull ? -4 : 9, 0], [12, 13]], '#eee3c8', 1); c.restore(); return; }
  const s = era ? 1.1 : .95; c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = LEATHER; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-3, -21); c.quadraticCurveTo(13, -13, 7, 0); c.quadraticCurveTo(13, 13, -3, 21); c.stroke(); const b = pull ? -13 : -3; line(c, [[-3, -21], [b, 0], [-3, 21]], '#eee3c8', 1); if (pull) { line(c, [[b, 0], [14, 0]], WOOD, 1.8); poly(c, [[14, -2.5], [20, 0], [14, 2.5]], STEEL); } c.restore();
}

function legs(c, x, y, f, moving) {
  for (const k of [1, 0]) { const a = moving ? Math.sin(f / 6 * TAU + k * Math.PI) * 9 : (k ? -5 : 6), lift = moving ? Math.max(0, Math.cos(f / 6 * TAU + k * Math.PI)) * 4 : 0, col = k ? '#4a3a2a' : '#6a5540'; line(c, [[x + (k ? -3 : 3), y], [x + a * .6, y + 9 - lift * .5], [x + a, y + 19 - lift]], col, 6); line(c, [[x + a - 1, y + 20 - lift], [x + a + 6, y + 20 - lift]], LEATHER, 4); }
}

function horse(c, x, y, f, moving, coat, P, barding) {
  const ph = f / 6 * TAU, far = '#00000055';
  const leg = (lx, k, dim) => { const a = moving ? Math.sin(ph + k) * 15 : 0, l = moving ? Math.max(0, Math.cos(ph + k)) * 8 : 0; line(c, [[lx, y + 8], [lx + a * .5 + 1, y + 21 - l * .4], [lx + a, y + 35 - l]], coat, 6); if (dim) line(c, [[lx, y + 8], [lx + a * .5 + 1, y + 21 - l * .4], [lx + a, y + 35 - l]], far, 6); line(c, [[lx + a, y + 35.5 - l], [lx + a + 4, y + 36 - l]], '#221811', 4.5); };
  leg(x - 19, 1.2, 1); leg(x + 17, 3.8, 1);
  c.strokeStyle = '#2a1c12'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 28, y - 6); c.quadraticCurveTo(x - 43, y - 4 + (moving ? Math.sin(ph) * 4 : 0), x - 39, y + 16); c.stroke();
  oval(c, x - 1, y, 30, 14, coat); oval(c, x - 18, y - 1, 13, 14, coat); oval(c, x + 17, y, 13, 14, coat);
  poly(c, [[x + 12, y - 10], [x + 30, y - 36], [x + 41, y - 30], [x + 29, y + 5]], coat);
  poly(c, [[x + 27, y - 38], [x + 38, y - 40], [x + 54, y - 23], [x + 49, y - 17], [x + 34, y - 23]], coat); poly(c, [[x + 29, y - 38], [x + 31, y - 47], [x + 36, y - 39]], coat);
  c.strokeStyle = '#2a1c12'; c.lineWidth = 5; c.beginPath(); c.moveTo(x + 27, y - 38); c.quadraticCurveTo(x + 14, y - 25, x + 11, y - 10); c.stroke(); oval(c, x + 38, y - 31, 1.6, 1.8, '#120b06');
  c.fillStyle = 'rgba(255,255,255,.10)'; c.beginPath(); c.ellipse(x - 2, y - 7, 26, 5, 0, 0, TAU); c.fill();
  if (barding) {
    const B = barding > 1;
    c.save(); c.beginPath(); if (B) { c.moveTo(x - 32, y - 8); c.lineTo(x + 28, y - 10); c.lineTo(x + 33, y + 19); c.lineTo(x - 33, y + 19); } else { c.moveTo(x + 4, y - 11); c.lineTo(x + 28, y - 26); c.lineTo(x + 38, y - 14); c.lineTo(x + 32, y + 13); c.lineTo(x + 4, y + 13); } c.closePath(); c.fillStyle = B ? P.main : '#838b8e'; c.fill(); c.clip();
    if (B) { c.fillStyle = P.dark; for (let i = -34; i < 34; i += 14) c.fillRect(x + i, y - 12, 6, 36); c.fillStyle = P.trim; c.fillRect(x - 36, y + 15, 72, 4); } else for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { c.fillStyle = (i + j) % 2 ? '#b9bfc0' : '#737b7e'; c.fillRect(x + 4 + i * 4, y - 26 + j * 4.6, 3.2, 4); }
    c.restore(); poly(c, [[x + 33, y - 39], [x + 40, y - 38], [x + 52, y - 24], [x + 46, y - 24]], STEEL);
  } else poly(c, [[x - 14, y - 14], [x + 10, y - 14], [x + 12, y + 7], [x - 16, y + 7]], P.dark);
  line(c, [[x + 48, y - 21], [x + 22, y - 18], [x + 6, y - 20]], LEATHER, 1.6); leg(x - 14, 4.3); leg(x + 22, .7);
}

export function drawUnit(c, people, role, era, f) {
  const P = PEOPLES[people], atk = f >= 6, k = f === 7 ? 1 : 0, mv = !atk, x = 62, g = 122, bob = mv ? Math.abs(Math.sin(f / 6 * TAU)) * 1.6 : 0;
  oval(c, x + 4, g + 1, role === 'cav' || role === 'heavy' || role === 'ram' || role === 'treb' ? 42 : 18, 4.5, 'rgba(30,15,5,.28)');
  if (role === 'cav' || role === 'heavy') {
    const y = g - 37 - bob * 1.6 - k * 2, heavy = role === 'heavy', coat = heavy ? '#4a3223' : ['#8d5a34', '#a8713f', '#6b4128', '#3a2a22'][era];
    horse(c, x, y, f, mv, coat, P, heavy ? (era >= 2 ? 2 : 1) : 0);
    const rx = x - 3, ry = y - 39; torso(c, rx, ry, P, era, heavy ? 2 : era ? 1 : 0, true);
    line(c, [[rx + 2, y - 15], [rx + 11, y - 4], [rx + 8, y + 8]], P.dark, 6.5); line(c, [[rx + 7, y + 9], [rx + 14, y + 9]], LEATHER, 4);
    head(c, rx + 1, ry - 9, P, era, heavy || era > 0);
    if (heavy || era !== 0) spear(c, rx + 11 + k * 15, ry + 14, atk ? .08 : -.45, heavy ? 82 : 70, heavy ? P : null); else sword(c, rx + 12 + k * 4, ry + 12, atk ? (k ? .5 : -1.4) : -.8, era);
    line(c, [[rx, ry + 6], [rx + 11 + k * 11, ry + 13]], P.main, 6); oval(c, rx + 12 + k * 11, ry + 13, 3.2, 3.2, P.skin); shield(c, rx - 3, ry + 14, P, era); return;
  }
  if (role === 'ram') {
    const y = g - 14, sh = k * 14; for (const w of [-34, 0, 32]) { oval(c, x + w, y + 5, 9, 9, '#3f2a19'); oval(c, x + w, y + 5, 5, 5, WOOD); c.save(); c.translate(x + w, y + 5); c.rotate(f / 6 * TAU); line(c, [[-8, 0], [8, 0]], '#2a1a0e', 2); line(c, [[0, -8], [0, 8]], '#2a1a0e', 2); c.restore(); }
    c.fillStyle = '#6b4728'; c.fillRect(x - 46, y - 8, 90, 7); c.fillStyle = '#8f623a'; c.fillRect(x - 50 + sh, y - 25, 100, 10); poly(c, [[x + 48 + sh, y - 29], [x + 64 + sh, y - 25], [x + 64 + sh, y - 15], [x + 48 + sh, y - 11]], IRON);
    for (const w of [-36, 30]) line(c, [[x + w, y - 6], [x + w, y - 52]], WOOD, 5); poly(c, [[x - 52, y - 48], [x, y - 74], [x + 50, y - 48], [x + 44, y - 40], [x, y - 64], [x - 46, y - 40]], '#7d5634'); poly(c, [[x - 46, y - 44], [x, y - 68], [x + 44, y - 44]], P.main); line(c, [[x - 46, y - 44], [x + 44, y - 44]], P.trim, 2.5); return;
  }
  if (role === 'treb') {
    const y = g - 6; c.fillStyle = '#5d3f25'; c.fillRect(x - 46, y - 6, 92, 7); line(c, [[x - 30, y - 5], [x, y - 66], [x + 30, y - 5]], '#7a5230', 6); line(c, [[x - 18, y - 28], [x + 18, y - 28]], '#7a5230', 4);
    c.save(); c.translate(x, y - 66); c.rotate(atk ? (k ? -.7 : .35) : .55); c.fillStyle = '#93683f'; c.fillRect(-52, -3, 78, 6); c.restore();
    const a = atk ? (k ? -.7 : .35) : .55, hx = x + Math.cos(a) * 24, hy = y - 66 + Math.sin(a) * 24; c.fillStyle = '#4c5154'; c.fillRect(hx - 11, hy, 22, 20); line(c, [[hx - 11, hy + 1], [hx + 11, hy + 1]], P.trim, 2); if (!k) { const tx = x - Math.cos(a) * 52, ty = y - 66 - Math.sin(a) * 52; oval(c, tx, ty + 7, 6, 6, '#8b8578'); } poly(c, [[x, y - 88], [x + 20, y - 83], [x, y - 77]], P.main); line(c, [[x, y - 68], [x, y - 89]], WOOD, 2); return;
  }
  const y = g - 54 - bob, lean = k * 5, armored = era === 0 ? 0 : era === 1 ? (role === 'arch' ? 0 : 1) : role === 'arch' || role === 'naft' ? (era === 3 ? 1 : 0) : 2, X = x + lean;
  legs(c, x, g - 22, f, mv); torso(c, X, y, P, era, armored); head(c, X + 1, y - 9, P, era, armored);
  if (role === 'inf') { sword(c, X + 13 + k * 5, y + 12 - (atk && !k ? 8 : 0), atk ? (k ? .45 : -1.7) : -1, era); line(c, [[X + 2, y + 5], [X + 13 + k * 5, y + 12 - (atk && !k ? 8 : 0)]], P.main, 6.5); shield(c, X + 1, y + 19, P, era, true); }
  if (role === 'spear') { const p = k * 16; spear(c, X + 9 + p, y + 13, atk ? .04 : -1.05, 78 + era * 6, null); line(c, [[X, y + 5], [X + 9 + p, y + 13]], P.main, 6.5); oval(c, X + 10 + p, y + 13, 3.2, 3.2, P.skin); shield(c, X - 1, y + 20, P, era); }
  if (role === 'arch') { c.save(); c.translate(X - 9, y + 8); c.rotate(-.35); c.fillStyle = LEATHER; c.fillRect(-4, -8, 8, 22); for (let i = 0; i < 3; i++) line(c, [[-2 + i * 2, -8], [-2 + i * 2, -14]], P.trim, 1.6); c.restore(); bow(c, X + 19, y + 9, atk && !k, era); line(c, [[X + 2, y + 5], [X + 21, y + 9]], P.main, 5.5); if (atk && !k) line(c, [[X - 2, y + 5], [X - 6, y + 11], [X + 7, y + 9]], P.dark, 5); }
  if (role === 'naft') { const ax = k ? X + 21 : atk ? X - 8 : X + 14, ay = k ? y + 6 : atk ? y - 14 : y + 14; line(c, [[X + 1, y + 5], [ax, ay]], P.main, 6.5); if (!k) { oval(c, ax, ay - 5, 6, 7, '#b5622f'); c.fillStyle = '#5b2e14'; c.fillRect(ax - 2.5, ay - 15, 5, 5); poly(c, [[ax - 4, ay - 14], [ax, ay - 25], [ax + 4, ay - 14]], '#ffb52e'); poly(c, [[ax - 2, ay - 14], [ax, ay - 20], [ax + 2, ay - 14]], '#fff1b0'); } oval(c, X - 9, y + 23, 5, 6, '#8e4a22'); }
}

export function unitTexture(scene, people, role, era) {
  const key = `u_${people}_${role}_${era}`;
  if (!scene.textures.exists(key)) {
    const cv = document.createElement('canvas'), S = 2; cv.width = FW * FRAMES * S; cv.height = FH * S; const c = cv.getContext('2d'); c.scale(S, S);
    for (let f = 0; f < FRAMES; f++) { c.save(); c.beginPath(); c.rect(f * FW, 0, FW, FH); c.clip(); c.translate(f * FW, 0); drawUnit(c, people, role, era, f); c.restore(); }
    const t = scene.textures.addCanvas(key, cv); for (let f = 0; f < FRAMES; f++) t.add(f, 0, f * FW * S, 0, FW * S, FH * S);
  }
  return key;
}
export function iconURL(people, role, era) {
  const cv = document.createElement('canvas'); cv.width = 200; cv.height = 176; const c = cv.getContext('2d'); const big = ['cav', 'heavy', 'ram', 'treb'].includes(role), z = big ? 1.42 : 2; c.scale(z, z); c.translate(big ? -1 : -16, big ? 0 : 88 - 126); drawUnit(c, people, role, era, 1); return cv.toDataURL();
}
