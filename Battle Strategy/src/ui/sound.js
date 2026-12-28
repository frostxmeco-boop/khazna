// أصوات مولّدة بالكود، بلا ملفات.
let ctx, out, noise, last = {}; export const sound = { on: true };
export function unlock() { if (ctx) { ctx.resume?.(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); out = ctx.createGain(); out.gain.value = .3; const cp = ctx.createDynamicsCompressor(); out.connect(cp); cp.connect(ctx.destination); noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
const tone = (f, t, type, v, to, at = 0) => { const o = ctx.createOscillator(), g = ctx.createGain(), n = ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, n); if (to) o.frequency.exponentialRampToValueAtTime(to, n + t); g.gain.setValueAtTime(.0001, n); g.gain.linearRampToValueAtTime(v, n + .012); g.gain.exponentialRampToValueAtTime(.0001, n + t); o.connect(g); g.connect(out); o.start(n); o.stop(n + t + .02); };
const hiss = (f, t, v, q = 1, at = 0) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), n = ctx.currentTime + at; s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0001, n + t); s.connect(b); b.connect(g); g.connect(out); s.start(n, Math.random() * .5, t); };
const S = {
  hit: () => { hiss(2600 + Math.random() * 1800, .09, .3, 5); tone(1500 + Math.random() * 900, .07, 'triangle', .07); },
  shot: () => hiss(1300, .12, .2, 2), boom: () => { hiss(180, .5, 1.1, .7); tone(95, .4, 'sine', .7, 38); }, base: () => { hiss(300, .2, .6, 1); tone(90, .15, 'square', .12, 60); },
  coin: () => { tone(1100, .1, 'triangle', .16); tone(1650, .16, 'triangle', .14, 0, .06); }, tap: () => tone(420, .06, 'triangle', .2, 300), no: () => tone(160, .13, 'square', .09, 120),
  charge: () => { for (let i = 0; i < 4; i++) tone(110, .07, 'sine', .4, 55, i * .07); },
  horn: () => { tone(196, .5, 'sawtooth', .13); tone(294, .8, 'sawtooth', .13, 0, .3); },
  win: () => [294, 349, 440, 587].forEach((f, i) => tone(f, .55, 'triangle', .28, 0, i * .16)), lose: () => [294, 277, 220, 147].forEach((f, i) => tone(f, .6, 'triangle', .24, 0, i * .22)),
};
const gap = { hit: .06, shot: .07, base: .15, boom: .08, charge: .3 };
export function play(n) { if (!ctx || !sound.on) return; const t = ctx.currentTime; if (t - (last[n] ?? -9) < (gap[n] || .03)) return; last[n] = t; S[n]?.(); }
