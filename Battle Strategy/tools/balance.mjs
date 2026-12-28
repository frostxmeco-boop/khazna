// لاعب آلي متوسط يختبر صعوبة كل مرحلة: node tools/balance.mjs
import { Battle } from '../src/sim/battle.js';
import { LEVELS, COMMANDERS, META, META_MAX } from '../src/data/campaign.js';
import { addMods, rng } from '../src/sim/battle.js';
import { ROSTER } from '../src/data/units.js';
const N = +process.argv[2] || 24;
function play(level, li, seed, skill) {
  const mods = {}; for (const m of META) for (let i = 0; i < Math.min(META_MAX, Math.floor(li * .55)); i++) addMods(mods, m.mods);
  const b = new Battle({ level, mods, commander: COMMANDERS[seed % 3], seed }), R = rng(seed + 99); let t = 0;
  while (!b.result && b.time < 900) {
    b.step(); if (b.pendingBoon) b.pickBoon(Math.floor(R() * 3));
    if ((t += 1 / 30) < (skill ? .5 : 1.4)) continue; t = 0;
    const S = b.sides[0]; if (b.canAdvance(0)) b.advance(0);
    if (!S.cds.volley && b.units.filter(u => u.side).length > 3) b.order('volley');
    if (!S.cds.rally && b.units.some(u => u.state === 'fight')) b.order('rally');
    if (!S.cds.skill) b.order('skill');
    const own = b.count(0);
    if (skill && own > 3) { if (S.up.market < 3) b.upgrade(0, 'market'); else if (S.up.farm < 3) b.upgrade(0, 'farm'); }
    const foes = b.units.filter(u => u.side), c = r => foes.filter(u => r.includes(u.role)).length;
    let role = null;
    if (skill) { const cv = c(['cav', 'heavy']), ar = c(['arch', 'naft', 'treb']), nf = c(['inf', 'spear']); role = cv > ar && cv >= nf * .6 ? 'spear' : ar > nf ? 'cav' : R() < .45 ? 'arch' : 'inf'; }
    let slot = role ? ROSTER[S.era].findIndex(u => u.role === role) : Math.floor(R() * 5); if (slot < 0) slot = Math.floor(R() * 5);
    b.train(0, slot);
  }
  return b;
}
const row = (L, li, skill) => { let w = 0, st = 0, tm = 0, era = 0, dr = 0; for (let s = 1; s <= N; s++) { const b = play(L, li, s * 7, skill); if (b.result === 'win') { w++; st += b.score(); } if (!b.result) dr++; tm += b.time; era += b.sides[0].era + 1; }
  return [skill ? 'good' : 'random', String(li + 1).padStart(2), `win ${Math.round(w / N * 100)}%`.padEnd(9), `draw ${dr}`.padEnd(8), `stars ${(st / (w || 1)).toFixed(1)}`, `min ${(tm / N / 60).toFixed(1)}`, `era ${(era / N).toFixed(1)}`].join('  '); };
// كل عملية فرعية تأخذ حصة من المراحل، فتعمل كلها على التوازي.
const jobs = [0, 1].flatMap(k => LEVELS.map((_, i) => [i, k]));
if (process.env.PART) { const [p, n] = process.env.PART.split('/').map(Number); jobs.forEach(([i, k], j) => { if (j % n === p) console.log(j + '|' + row(LEVELS[i], i, k)); }); }
else {
  const { spawn } = await import('node:child_process'), { cpus } = await import('node:os'), n = Math.max(1, Math.min(8, cpus().length)), out = [];
  await Promise.all([...Array(n).keys()].map(p => new Promise((ok, no) => { let t = ''; const c = spawn(process.execPath, [process.argv[1], String(N)], { env: { ...process.env, PART: `${p}/${n}` }, stdio: ['ignore', 'pipe', 'inherit'] }); c.stdout.on('data', d => t += d); c.on('close', x => { if (x) return no(new Error('exit ' + x)); for (const l of t.trim().split('\n')) { const i = l.indexOf('|'); out[+l.slice(0, i)] = l.slice(i + 1); } ok(); }); })));
  console.log(out.join('\n'));
}
