// محاكاة المعركة بلا أي رسم، لتعمل في المتصفح وفي اختبارات التوازن.
import { ERAS, ROLES, ROSTER, UPGRADES } from '../data/units.js';
import { BOONS } from '../data/campaign.js';

export const FIELD = 2200, BASE_X = 150, STEP = 1 / 30, CAP = 26;
const FORD = [FIELD / 2 - 130, FIELD / 2 + 130];
const MOUNTED = { cav: 1, heavy: 1 };

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

export function addMods(into, m) {
  for (const k in m) {
    if (typeof m[k] === 'object') { into[k] ??= {}; for (const r in m[k]) into[k][r] = (into[k][r] || 0) + m[k][r]; }
    else into[k] = (into[k] || 0) + m[k];
  }
  return into;
}

export class Battle {
  constructor({ level, mods = {}, commander, seed = 1, endless = false }) {
    this.level = level; this.commander = commander; this.endless = endless;
    this.rand = rng(seed); this.time = 0; this.units = []; this.shots = []; this.events = [];
    this.nextId = 1; this.result = null; this.wave = 1; this.kills = 0;
    this.pendingBoon = null; this.stakes = 0;
    const mk = (hp, m, tower) => ({ gold: 120, food: 80, xp: 0, era: 0, up: { market: 0, farm: 0, wall: 0, tower }, queue: [], prog: 0, mods: m, hp, max: hp, towerCd: 0, rally: 0, stance: 'go', cds: { volley: 0, rally: 0, skill: 0 } });
    const m = addMods({}, mods); if (commander) addMods(m, commander.mods);
    this.sides = [mk(1600 * (1 + (m.base || 0)), m, 0), mk(level.hp, {}, level.tower || 0)];
    this.power = 1;
    this.ai = { t: 2, want: null };
  }
  emit(type, d) { this.events.push({ type, ...d }); }

  goldRate(s) { const S = this.sides[s]; return (7 + S.up.market * 2.6) * Math.pow(ERAS[S.era].cost, .85) * (1 + (S.mods.gold || 0)) * (s ? this.level.income * this.power : 1); }
  foodRate(s) { const S = this.sides[s]; return (3.6 + S.up.farm * 1.5) * Math.pow(ERAS[S.era].cost, .85) * (1 + (S.mods.food || 0)) * (s ? this.level.income * this.power : 1); }
  price(s, slot) { const S = this.sides[s], r = ROLES[ROSTER[S.era][slot].role], c = ERAS[S.era].cost; return { gold: Math.round(r.gold * c / 5) * 5, food: Math.round(r.food * c / 5) * 5 }; }
  upPrice(s, id) { const S = this.sides[s]; return Math.round(UPGRADES[id].cost * Math.pow(1.6, S.up[id] - (s ? (this.level.tower || 0) * (id === 'tower') : 0)) / 5) * 5; }
  count(s) { return this.units.reduce((n, u) => n + (u.side === s), 0) + this.sides[s].queue.length; }

  train(s, slot) {
    const S = this.sides[s], p = this.price(s, slot);
    if (S.gold < p.gold || S.food < p.food || this.count(s) >= CAP || S.queue.length >= 6) return false;
    S.gold -= p.gold; S.food -= p.food;
    S.queue.push({ role: ROSTER[S.era][slot].role, era: S.era, value: p.gold + p.food });
    return true;
  }
  upgrade(s, id) {
    const S = this.sides[s], c = this.upPrice(s, id);
    if (S.up[id] >= UPGRADES[id].max || S.gold < c) return false;
    S.gold -= c; S.up[id]++;
    if (id === 'wall') { const add = S.max * .22; S.max += add; S.hp = Math.min(S.max, S.hp + add * 1.4); }
    this.emit('upgrade', { side: s, id }); return true;
  }
  canAdvance(s) { const S = this.sides[s]; return S.era < 3 && S.xp >= ERAS[S.era + 1].xp && (!s || S.era < this.level.maxEra); }
  advance(s) {
    if (!this.canAdvance(s)) return false;
    const S = this.sides[s]; S.era++;
    S.max *= 1.35; S.hp = Math.min(S.max, S.hp + S.max * .3);
    this.emit('era', { side: s, era: S.era });
    if (!s) this.offerBoons();
    return true;
  }
  offerBoons() {
    const pool = BOONS.slice(); this.pendingBoon = [];
    while (this.pendingBoon.length < 3) this.pendingBoon.push(pool.splice(Math.floor(this.rand() * pool.length), 1)[0]);
  }
  pickBoon(i) {
    const b = this.pendingBoon?.[i]; if (!b) return;
    const S = this.sides[0]; addMods(S.mods, b.mods);
    if (b.heal) S.hp = Math.min(S.max, S.hp + S.max * b.heal);
    this.pendingBoon = null;
  }

  spawn(s, role, era, value = 0, x) {
    const r = ROLES[role], S = this.sides[s], P = ERAS[era].power * (s ? Math.pow(this.power, .5) : 1);
    const hp = r.hp * P * (1 + (S.mods.hp?.[role] || 0));
    const u = { id: this.nextId++, side: s, role, era, r, x: x ?? (s ? FIELD - BASE_X : BASE_X), row: this.nextId % 3, hp, max: hp, dmg: r.dmg * P, cd: this.rand() * .3, run: 0, value, state: 'walk', burn: 0, burnT: 0, atk: 0 };
    this.units.push(u); this.emit('spawn', { u }); return u;
  }

  order(id) {
    const S = this.sides[0], cdr = 1 / (1 + (S.mods.cdr || 0));
    if (S.cds[id] > 0) return false;
    const P = ERAS[S.era].power, foes = this.units.filter(u => u.side === 1);
    if (id === 'volley') {
      if (!foes.length) return false;
      const lead = foes.reduce((a, b) => a.x < b.x ? a : b).x;
      for (let i = 0; i < 16; i++) this.shots.push({ kind: 'rain', side: 0, x: lead + (this.rand() * 260 - 40), t: .35 + i * .05 + this.rand() * .1, T: .5, dmg: 20 * P, splash: 34 });
      S.cds.volley = 42 * cdr;
    } else if (id === 'rally') {
      S.rally = 8; for (const u of this.units) if (!u.side) u.hp = Math.min(u.max, u.hp + u.max * .2);
      S.cds.rally = 50 * cdr;
    } else {
      const k = this.commander.skill;
      if (k.id === 'riders') for (let i = 0; i < 3; i++) this.spawn(0, S.era === 3 ? 'heavy' : 'cav', S.era, 0, BASE_X + i * 30);
      if (k.id === 'stakes') this.stakes = 7;
      if (k.id === 'repair') { S.hp = Math.min(S.max, S.hp + S.max * .3); for (const u of foes) if (u.x < 620) { u.x += 130; this.hurt(u, 40 * P, null); } }
      S.cds.skill = k.cd * cdr;
    }
    this.emit('order', { id, skill: id === 'skill' ? this.commander.skill.id : null });
    return true;
  }

  hurt(u, d, from, ranged) {
    if (u.hp <= 0) return;
    if (ranged && u.r.block) d *= 1 - u.r.block;
    if (u.r.armor) d *= 1 - u.r.armor;
    u.hp -= d; this.emit('hit', { u, d, ranged });
    if (u.hp <= 0) {
      const w = 1 - u.side, W = this.sides[w];
      const g = Math.round(u.value * .42 * (1 + (W.mods.loot || 0)));
      W.gold += g; W.xp += u.value * .8; this.sides[u.side].xp += u.value * .35;
      if (!w) this.kills++;
      this.emit('death', { u, g });
    }
  }
  hurtBase(s, d) {
    const S = this.sides[s]; if (S.hp <= 0) return;
    S.hp -= d; this.emit('base', { side: s, d });
    this.sides[1 - s].xp += d * .12;
    if (S.hp > 0) return;
    if (s && this.endless) {
      this.wave++; this.power *= 1.22; S.max *= 1.25; S.hp = S.max;
      this.units = this.units.filter(u => u.side === 0); for (const u of this.units) u.x = Math.min(u.x, 900);
      this.shots = []; this.sides[0].gold += 150 * this.wave;
      this.emit('wave', { wave: this.wave }); this.offerBoons();
    } else { S.hp = 0; this.result = s ? 'win' : 'lose'; this.emit('end', { result: this.result }); }
  }
  mulFor(u, tgt) {
    const S = this.sides[u.side]; let m = 1 + (S.mods.dmg?.[u.role] || 0);
    if (S.rally > 0) m *= 1.35;
    return tgt ? m * (u.r.vs?.[tgt.role] || 1) : m * (u.r.baseMul || 1) * (1 + (S.mods.siege || 0));
  }

  step(dt = STEP) {
    if (this.result || this.pendingBoon) return;
    this.time += dt;
    for (let s = 0; s < 2; s++) {
      const S = this.sides[s];
      S.gold += this.goldRate(s) * dt; S.food += this.foodRate(s) * dt; S.xp += 2.2 * dt * (s ? this.level.income : 1);
      S.rally = Math.max(0, S.rally - dt);
      for (const k in S.cds) S.cds[k] = Math.max(0, S.cds[k] - dt);
      if (S.queue.length) {
        S.prog += dt * (1 + (S.mods.train || 0)) / ROLES[S.queue[0].role].train;
        if (S.prog >= 1) { S.prog = 0; const q = S.queue.shift(); this.spawn(s, q.role, q.era, q.value); }
      }
      if (S.up.tower && (S.towerCd -= dt) <= 0) {
        const bx = s ? FIELD - BASE_X : BASE_X; let best = null, bd = 380;
        for (const u of this.units) if (u.side !== s && Math.abs(u.x - bx) < bd) { bd = Math.abs(u.x - bx); best = u; }
        if (best) { S.towerCd = 1.5 / (1 + S.up.tower * .25); this.shots.push({ kind: 'arrow', side: s, x0: bx, high: true, x: best.x, tgt: best, t: .45, T: .45, dmg: (9 + S.up.tower * 5) * ERAS[S.era].power * (1 + (S.mods.tower || 0)) }); }
      }
    }
    this.stakes = Math.max(0, this.stakes - dt);
    this.think(dt);
    this.units.sort((a, b) => a.x - b.x);
    const minFoe = this.units.find(u => u.side === 1), maxOwn = this.units.findLast(u => u.side === 0);
    for (const u of this.units) if (u.hp > 0) this.act(u, dt, u.side ? maxOwn : minFoe);
    for (const p of this.shots) {
      if ((p.t -= dt) > 0) continue;
      p.done = true;
      if (p.splash) {
        this.emit('boom', { x: p.x, kind: p.kind });
        for (const v of this.units) if (v.side !== p.side && Math.abs(v.x - p.x) < p.splash) { this.hurt(v, p.dmg, null, p.kind !== 'pot'); if (p.burn) { v.burn = p.burn; v.burnT = 3; } }
        if (p.base) this.hurtBase(1 - p.side, p.baseDmg);
      } else if (p.base) this.hurtBase(1 - p.side, p.baseDmg);
      else if (p.tgt?.hp > 0) this.hurt(p.tgt, p.dmg, null, true);
    }
    this.shots = this.shots.filter(p => !p.done);
    this.units = this.units.filter(u => u.hp > 0);
  }

  act(u, dt, front) {
    const S = this.sides[u.side], dir = u.side ? -1 : 1, r = u.r, tr = this.level.trait;
    if (u.burnT > 0) { u.burnT -= dt; this.hurt(u, u.burn * dt * 1.0, null); if (u.hp <= 0) return; }
    if (S.mods.regen) u.hp = Math.min(u.max, u.hp + u.max * S.mods.regen * dt);
    u.cd -= dt * (S.rally > 0 ? 1.3 : 1); u.atk = Math.max(0, u.atk - dt);
    let range = r.range;
    if (r.shot) range *= 1 + (S.mods.range || 0) + (u.role === 'arch' && tr === 'hills' ? .15 : 0);
    // أقرب عدو
    let tgt = null, bd = 1e9;
    if (front && u.role !== 'ram') for (const v of this.units) if (v.side !== u.side && v.hp > 0) { const d = Math.abs(v.x - u.x); if (d < bd && d >= (r.minRange || 0)) { bd = d; tgt = v; } }
    const foeBase = u.side ? BASE_X + 40 : FIELD - BASE_X - 40, dBase = (foeBase - u.x) * dir;
    const canU = tgt && bd <= range, canB = !canU && dBase <= range;
    if (canU || canB) {
      u.state = 'fight';
      if (u.cd <= 0) {
        u.cd = r.cd; u.atk = .35;
        let d = u.dmg * this.mulFor(u, canU ? tgt : null);
        if (r.charge && u.run > 130 && canU) { const braced = tgt.r.brace; d *= braced ? 1 : r.charge; this.emit('charge', { u: tgt, braced }); }
        u.run = 0;
        if (r.shot) {
          const T = r.shot === 'stone' ? 1.1 : r.shot === 'pot' ? .7 : .5, x = canU ? tgt.x : foeBase;
          this.shots.push({ kind: r.shot, side: u.side, x0: u.x, row: u.row, x, tgt: canU ? tgt : null, base: canB, baseDmg: d, t: T, T, dmg: canU ? d : 0, splash: r.splash, burn: r.burn ? r.burn * ERAS[u.era].power * (1 + (S.mods.dmg?.naft || 0)) : 0 });
        } else if (canU) this.hurt(tgt, d, u); else this.hurtBase(1 - u.side, d);
      }
      return;
    }
    // حركة
    const hold = u.side === 0 && S.stance === 'hold', line = 560 - (r.shot ? 130 : 0) - (u.id % 4) * 26;
    let want = dir;
    if (hold) { if (u.x > line + 12) want = -1; else if (u.x > line - 8) want = 0; }
    if (want === dir) for (const v of this.units) if (v !== u && v.side === u.side && v.row === u.row && v.state !== 'walk') { const g = (v.x - u.x) * dir; if (g > 0 && g < (MOUNTED[u.role] ? 42 : 28)) { want = 0; break; } }
    if (!want) { u.state = 'idle'; return; }
    let sp = r.speed * (S.rally > 0 ? 1.3 : 1);
    if (tr === 'sand' && MOUNTED[u.role]) sp *= .85;
    if (tr === 'snow') sp *= .88;
    if (tr === 'ford' && u.x > FORD[0] && u.x < FORD[1]) sp *= .55;
    if (u.side && this.stakes > 0) { sp *= .4; this.hurt(u, 5 * ERAS[this.sides[0].era].power * dt, null); }
    u.state = 'walk'; u.x += want * sp * dt; u.run = want === dir ? u.run + sp * dt : 0; u.back = want !== dir;
  }

  think(dt) {
    const A = this.ai, S = this.sides[1];
    if ((A.t -= dt) > 0) return;
    A.t = .7 + this.rand() * .5;
    if (this.canAdvance(1)) this.advance(1);
    const L = this.level, n = this.count(1);
    if (!A.want) {
      if (n > 3 && this.rand() < .16) { const ids = ['market', 'farm', 'wall', 'tower'].filter(i => S.up[i] < 4); A.want = { up: ids[Math.floor(this.rand() * ids.length)] }; if (!A.want.up) A.want = null; }
      else {
        const mine = this.units.filter(u => u.side === 0), has = r => mine.filter(u => r.includes(u.role)).length;
        const w = ROSTER[S.era].map(({ role }) => {
          let v = L.w[role] || (role === 'ram' ? .25 : .5);
          if (role === 'spear') v += has(['cav', 'heavy']) * .7;
          if (role === 'cav') v += has(['arch', 'naft', 'treb']) * .5;
          if (role === 'inf') v += has(['spear']) * .3;
          return v;
        });
        let t = this.rand() * w.reduce((a, b) => a + b, 0), i = 0; while ((t -= w[i]) > 0 && i < 4) i++;
        A.want = { slot: i, era: S.era };
      }
    }
    if (!A.want) return;
    if (A.want.up) { if (this.upgrade(1, A.want.up) || this.rand() < .15) A.want = null; }
    else if (this.train(1, A.want.slot) || this.rand() < .04) A.want = null;
  }
  score() { const S = this.sides[0]; return 1 + (S.hp / S.max > .6) + (this.time <= this.level.par); }
}
