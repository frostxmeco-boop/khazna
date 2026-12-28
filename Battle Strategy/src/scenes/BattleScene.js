import Phaser from 'phaser';
import { Battle, FIELD, BASE_X, STEP } from '../sim/battle.js';
import { backdrop, fortress, basics, VH, GROUND } from '../art/world.js';
import { unitTexture, FW, FH } from '../art/units.js';
import { play } from '../ui/sound.js';

const VIEW = 410, TOP = VH - VIEW - 10; // الجزء الظاهر من ارتفاع العالم
const FONT = '"El Messiri", "Noto Naskh Arabic", Tahoma, sans-serif';
export class BattleScene extends Phaser.Scene {
  constructor() { super('battle'); }
  init(d) { this.cfg = d; }
  create() {
    const { level, hooks } = this.cfg; this.hooks = hooks; this.sim = new Battle(this.cfg);
    this.views = new Map(); this.shotViews = new Map(); this.acc = 0; this.speed = 1; this.paused = false; this.caravanT = 16; this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    basics(this); this.bg = backdrop(this, level.biome, level.seed);
    this.cam = this.cameras.main; this.cam.setOrigin(0, 0);
    this.sky = this.add.image(0, 0, this.bg.sky).setOrigin(0).setScrollFactor(0);
    this.far = this.add.image(0, 0, this.bg.far).setOrigin(0).setScrollFactor(.25, 1);
    this.mid = this.add.image(0, 0, this.bg.mid).setOrigin(0).setScrollFactor(.55, 1);
    this.add.image(0, GROUND - 14, this.bg.gnd).setOrigin(0).setDepth(1);
    this.forts = [0, 1].map(s => this.add.image(s ? FIELD - 105 : 105, GROUND + 22, fortress(this, this.people(s), 0)).setOrigin(.5, 312 / 320).setScale(.5 * 1.12).setFlipX(!!s).setDepth(2));
    this.flags = [0, 1].map(s => this.add.graphics().setDepth(1.9));
    this.bars = this.add.graphics().setDepth(900);
    this.parts = {
      dust: this.add.particles(0, 0, 'dust', { emitting: false, lifespan: 600, speedX: { min: -30, max: 30 }, speedY: { min: -26, max: -4 }, scale: { start: .5, end: 1.3 }, alpha: { start: .6, end: 0 } }).setDepth(850),
      fire: this.add.particles(0, 0, 'fire', { emitting: false, lifespan: 620, speedX: { min: -50, max: 50 }, speedY: { min: -90, max: -20 }, scale: { start: 1, end: .1 }, alpha: { start: .95, end: 0 } }).setDepth(860),
      spark: this.add.particles(0, 0, 'spark', { emitting: false, lifespan: 260, speed: { min: 40, max: 150 }, scale: { start: .8, end: 0 } }).setDepth(870),
    };
    this.camX = 0; this.follow = true; let drag = null;
    this.input.on('pointerdown', p => { drag = { x: p.x, c: this.camX, moved: false }; });
    this.input.on('pointermove', p => { if (!drag || !p.isDown) return; const d = (p.x - drag.x) / this.cam.zoom; if (Math.abs(d) > 6) { drag.moved = true; this.follow = false; } if (drag.moved) this.camX = drag.c - d; });
    this.input.on('pointerup', p => { if (drag && !drag.moved) this.tap(p); drag = null; });
    this.keys = this.input.keyboard?.addKeys('LEFT,RIGHT');
    this.scale.on('resize', this.layout, this); this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
    this.layout(); hooks.ready(this);
  }
  people(s) { return s ? this.cfg.level.people : 'player'; }
  layout() { const z = this.scale.height / VIEW; this.cam.setZoom(z); this.vw = this.scale.width / z; this.sky.setPosition(0, -70).setDisplaySize(Math.max(960, this.vw), VH); this.far.setScale(Math.max(1, (this.vw + (FIELD - this.vw) * .25) / 1500), 1); this.mid.setScale(Math.max(1, (this.vw + (FIELD - this.vw) * .55) / 2000), 1); }
  tap(p) { const x = p.x / this.cam.zoom + this.camX, y = p.y / this.cam.zoom + TOP; const c = this.caravan; if (c && Math.abs(x - c.x) < 75 && Math.abs(y - (c.y - 45)) < 75) { const g = Math.round(35 * Math.pow(this.sim.goldRate(0) / 7, 1)); this.sim.sides[0].gold += g; this.pop(c.x, c.y - 80, `+${g} ذهب`, '#ffe08a', 24); this.parts.spark.emitParticleAt(c.x, c.y - 50, 14); play('coin'); c.destroy(); this.caravan = null; } }
  pop(x, y, text, color, size = 16) { if (this.pops > 26) return; this.pops = (this.pops || 0) + 1; const t = this.add.text(x, y, text, { fontFamily: FONT, fontSize: size * 2, color, stroke: '#2a160a', strokeThickness: 7, rtl: /[\u0600-\u06ff]/.test(text) }).setScale(.5).setOrigin(.5).setDepth(1000); this.tweens.add({ targets: t, y: y - 38, alpha: 0, duration: 900, ease: 'Quad.out', onComplete: () => { t.destroy(); this.pops--; } }); }

  update(_, ms) {
    const dt = Math.min(ms, 100) / 1000, sim = this.sim, stopped = this.paused || sim.pendingBoon || sim.result;
    if (!stopped) { this.acc += dt * this.speed; while (this.acc >= STEP && !sim.pendingBoon && !sim.result) { sim.step(); this.acc -= STEP; } }
    for (const e of sim.events) this.react(e); sim.events.length = 0;
    this.moveCam(dt); this.sync(stopped ? 0 : dt * this.speed); if (!stopped) this.runCaravan(dt * this.speed); this.hooks.tick(sim);
  }
  moveCam(dt) {
    const k = this.keys; if (k?.LEFT.isDown) { this.camX -= 800 * dt; this.follow = false; } if (k?.RIGHT.isDown) { this.camX += 800 * dt; this.follow = false; }
    if (this.follow) { let m = 0; for (const u of this.sim.units) if (!u.side && u.x > m) m = u.x; const want = m ? m - this.vw * .5 : 0; this.camX += (want - this.camX) * Math.min(1, dt * 1.8); }
    this.camX = Phaser.Math.Clamp(this.camX, 0, Math.max(0, FIELD - this.vw)); this.cam.setScroll(this.camX, TOP);
  }
  runCaravan(dt) {
    if (this.caravan) { this.caravan.x += 62 * dt; this.caravan.y = GROUND + 6 + Math.sin(this.caravan.x / 9) * 1.5; if (this.caravan.x > this.cx1) { this.caravan.destroy(); this.caravan = null; } return; }
    if ((this.caravanT -= dt) > 0) return; this.caravanT = 24 + Math.random() * 16; const x = this.camX - 60; this.cx1 = this.camX + this.vw + 260; this.caravan = this.add.image(x, GROUND + 6, 'camel').setOrigin(.5, 1).setScale(.58).setDepth(1.5); this.hooks.toast('قافلة تعبر الميدان: المسها لتأخذ نصيبك من الذهب');
  }

  react(e) {
    const near = x => x > this.camX - 80 && x < this.camX + this.vw + 80;
    if (e.type === 'hit') { const v = this.views.get(e.u.id); if (v && e.d > 1) { v.flash = .09; if (near(e.u.x)) { play(e.ranged ? 'shot' : 'hit'); this.parts.spark.emitParticleAt(e.u.x, v.y - 34, 2); } } }
    else if (e.type === 'charge' && near(e.u.x)) { play('charge'); this.parts.dust.emitParticleAt(e.u.x, GROUND + 26, 7); this.pop(e.u.x, GROUND - 80, e.braced ? 'صُدّت الكرّة!' : 'كرّة!', e.braced ? '#cfe6ff' : '#ffd36b', 19); }
    else if (e.type === 'death') { const v = this.views.get(e.u.id); if (v) { this.views.delete(e.u.id); v.clearTint(); this.tweens.add({ targets: v, angle: e.u.side ? 80 : -80, y: v.y + 6, alpha: 0, duration: 650, onComplete: () => v.destroy() }); } if (near(e.u.x)) this.parts.dust.emitParticleAt(e.u.x, GROUND + 24, 4); if (e.u.side && e.g) this.pop(e.u.x, GROUND - 70, `+${e.g}`, '#ffe08a'); }
    else if (e.type === 'boom') { if (near(e.x)) { play(e.kind === 'rain' ? 'shot' : 'boom'); if (e.kind === 'pot') this.parts.fire.emitParticleAt(e.x, GROUND + 14, 16); else this.parts.dust.emitParticleAt(e.x, GROUND + 22, e.kind === 'stone' ? 12 : 2); if (e.kind === 'stone' && !this.still) this.cam.shake(140, .004); } }
    else if (e.type === 'base') { const f = this.forts[e.side]; play('base'); if (near(f.x)) this.parts.dust.emitParticleAt(f.x + (e.side ? -60 : 60), GROUND - 20 - Math.random() * 60, 3); if (!e.side && !this.still) this.cam.shake(90, .0025); }
    else if (e.type === 'era') { this.forts[e.side].setTexture(fortress(this, this.people(e.side), e.era)); this.parts.dust.emitParticleAt(this.forts[e.side].x, GROUND, 26); play('horn'); this.hooks.era(e); }
    else if (e.type === 'order') { play('horn'); this.hooks.order(e); }
    else if (e.type === 'wave') { this.forts[1].setTexture(fortress(this, this.people(1), this.sim.sides[1].era)); this.parts.dust.emitParticleAt(this.forts[1].x, GROUND, 40); play('win'); this.hooks.wave(e.wave); }
    else if (e.type === 'end') { const f = this.forts[e.result === 'win' ? 1 : 0]; for (let i = 0; i < 5; i++) this.time.delayedCall(i * 170, () => { this.parts.dust.emitParticleAt(f.x + (Math.random() - .5) * 130, GROUND - Math.random() * 110, 14); play('boom'); }); this.tweens.add({ targets: f, y: f.y + 95, angle: e.result === 'win' ? 4 : -4, duration: 1100, ease: 'Quad.in' }); this.follow = false; this.camX = e.result === 'win' ? FIELD : 0; this.time.delayedCall(1500, () => this.hooks.end(this.sim)); }
  }

  sync(dt) {
    const sim = this.sim, g = this.bars; g.clear();
    for (const u of sim.units) {
      let v = this.views.get(u.id);
      if (!v) { const big = u.role === 'treb' || u.role === 'ram'; v = this.add.sprite(u.x, 0, unitTexture(this, this.people(u.side), u.role, u.era), 0).setOrigin(62 / FW, 122 / FH).setScale(.5 * (big ? 1.2 : 1)).setFlipX(!!u.side); if (u.side) v.setOrigin(1 - 62 / FW, 122 / FH); v.anim = Math.random() * 6; v.x = u.x; this.views.set(u.id, v); }
      v.y = GROUND + 14 + u.row * 15; v.setDepth(10 + u.row * 10 + u.id % 10 / 10); v.x += (u.x - v.x) * Math.min(1, (dt || 0) * 16);
      if (u.state === 'walk') { v.anim += dt * (u.r.charge ? 11 : u.role === 'ram' ? 5 : 8); v.setFrame(Math.floor(v.anim) % 6); } else v.setFrame(u.atk > .22 ? 6 : u.atk > 0 ? 7 : u.state === 'fight' ? 6 : 0);
      v.setFlipX(u.back ? !u.side : !!u.side); v.setOrigin(v.flipX ? 1 - 62 / FW : 62 / FW, 122 / FH);
      v.flash = (v.flash || 0) - dt; const rally = !u.side && sim.sides[0].rally > 0; if (v.flash > 0) v.setTint(0xff9c86); else if (u.burnT > 0) v.setTint(0xffa352); else if (rally) v.setTint(0xffefb0); else v.clearTint();
      if (u.burnT > 0 && Math.random() < dt * 9) this.parts.fire.emitParticleAt(u.x, v.y - 24, 1);
      if (u.state === 'walk' && u.r.charge && Math.random() < dt * 5) this.parts.dust.emitParticleAt(u.x, v.y, 1);
      if (u.hp < u.max) { const top = v.y - (u.r.charge ? 62 : u.role === 'treb' ? 60 : 50); g.fillStyle(0x20120a, .75).fillRect(u.x - 14, top, 28, 4); g.fillStyle(u.side ? 0xd8553c : 0x6cc27a, 1).fillRect(u.x - 13, top + 1, 26 * Math.max(0, u.hp / u.max), 2); }
    }
    for (const [id, v] of this.views) if (!sim.units.some(u => u.id === id)) { v.destroy(); this.views.delete(id); }
    const live = new Set(sim.shots);
    for (const p of sim.shots) {
      if (p.t > p.T) continue; let v = this.shotViews.get(p);
      if (!v) { v = this.add.image(0, 0, p.kind === 'stone' ? 'stone' : p.kind === 'pot' ? 'pot' : 'arrow').setScale(.62).setDepth(800); this.shotViews.set(p, v); }
      const k = 1 - Math.max(0, p.t) / p.T; let x, y;
      if (p.kind === 'rain') { x = p.x - 120 * (1 - k); y = GROUND + 20 - 330 * (1 - k); } else { const x1 = p.tgt?.x ?? p.x, y0 = p.high ? GROUND - 105 : GROUND - 18 + (p.row || 0) * 15 - (p.kind === 'stone' ? 40 : 0); x = p.x0 + (x1 - p.x0) * k; y = y0 + (GROUND - 14 - y0) * k - Math.sin(k * Math.PI) * (p.kind === 'stone' ? 190 : p.kind === 'pot' ? 70 : 34); }
      if (p.kind === 'pot') v.rotation += dt * 9; else if (v.px != null && (x !== v.px || y !== v.py)) v.rotation = Math.atan2(y - v.py, x - v.px); v.px = x; v.py = y; v.setPosition(x, y);
    }
    for (const [p, v] of this.shotViews) if (!live.has(p)) { v.destroy(); this.shotViews.delete(p); }
    this.wind = (this.wind || 0) + (this.still ? 0 : .06);
    this.flags.forEach((f, s) => { const pal = s ? this.enemyColor : 0x1f6b57, x = this.forts[s].x + (s ? 47 : -47), y = GROUND - 122 - sim.sides[s].era * 11, d = 1; f.clear().fillStyle(0x5b3c22).fillRect(x - 1.5, y - 42, 3, 46).fillStyle(pal ?? 0x8a3b2a); f.beginPath(); f.moveTo(x, y - 41); for (let i = 0; i <= 8; i++) f.lineTo(x + d * i * 5, y - 41 + Math.sin(this.wind + i * .7) * i * .45); for (let i = 8; i >= 0; i--) f.lineTo(x + d * i * 5, y - 21 + Math.sin(this.wind + i * .7) * i * .45); f.closePath().fillPath(); f.setAlpha(sim.sides[s].hp > 0 ? 1 : 0); });
    if (sim.stakes > 0) { g.fillStyle(0xaab2b4, .85); for (const u of sim.units) if (u.side) for (let i = -2; i < 3; i++) g.fillTriangle(u.x + i * 9 - 3, GROUND + 30, u.x + i * 9, GROUND + 22, u.x + i * 9 + 3, GROUND + 30); }
  }
}
