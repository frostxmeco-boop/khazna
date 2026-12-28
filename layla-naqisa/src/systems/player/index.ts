// يونس الورّاق: شكله ومشيته وآثار قدميه.
import * as THREE from 'three';
import { BODY, CLIMB, PLAYER } from '../../config/player';
import { BOUNDS, START } from '../../config/world';
import type { Character } from '../physics/character';
import { heightAt, normalAt } from '../world/terrain';
import { makeCloth } from './cloth';

const mat = (c: string) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, side: THREE.DoubleSide });
const ROBE = mat('#e2d3bd'), COAT = mat('#35506b'), SKIN = mat('#a8714e'), HAIR = mat('#241a18'), SASH = mat('#8c3a2e'), LEATHER = mat('#5b3a28'), PAPER = mat('#f1e2be'), CLOAK = mat('#a8793f');
const THIGH = 0.44, SHIN = 0.41, SOLE = 0.045, HIP = 0.88;

function part(parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; parent.add(o);
  return o;
}
const cyl = (a: number, b: number, h: number, n = 7) => new THREE.CylinderGeometry(a, b, h, n);
const joint = (p: THREE.Object3D, x: number, y: number, z: number) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };

function build() {
  const root = new THREE.Group(), body = joint(root, 0, 0, 0);
  const legs = [-1, 1].map(s => {
    const hip = joint(body, s * 0.11, 0.88, 0); part(hip, cyl(0.095, 0.08, 0.46), ROBE, 0, -0.22, 0);
    const knee = joint(hip, 0, -0.44, 0); part(knee, cyl(0.075, 0.055, 0.42), ROBE, 0, -0.2, 0);
    const ankle = joint(knee, 0, -SHIN, 0); part(ankle, new THREE.BoxGeometry(0.11, 0.08, 0.27), LEATHER, 0, -0.005, 0.05);
    return { hip, knee, ankle, side: s, x: 0, z: 0, fz: 0, raise: 0, tip: 0, floor: 0 };
  });
  const skirt = part(body, cyl(0.2, 0.33, 0.62, 9), COAT, 0, 0.72, 0);
  const torso = joint(body, 0, 0.98, 0);
  part(torso, cyl(0.235, 0.19, 0.5, 8), COAT, 0, 0.26, 0).scale.z = 0.72;
  part(torso, new THREE.BoxGeometry(0.13, 0.44, 0.05), ROBE, 0, 0.28, 0.16);
  part(torso, cyl(0.2, 0.21, 0.12, 8), SASH, 0, 0.02, 0).scale.z = 0.85;
  part(torso, cyl(0.07, 0.08, 0.12, 6), SKIN, 0, 0.55, 0);
  const head = joint(torso, 0, 0.7, 0.01);
  part(head, new THREE.IcosahedronGeometry(0.135, 1), SKIN).scale.set(0.9, 1.12, 1);
  part(head, new THREE.ConeGeometry(0.095, 0.17, 6), HAIR, 0, -0.1, 0.06, Math.PI - 0.25);
  part(head, new THREE.ConeGeometry(0.025, 0.07, 4), SKIN, 0, 0, 0.145, 0.5);
  for (const s of [-1, 1]) part(head, new THREE.BoxGeometry(0.045, 0.014, 0.02), HAIR, s * 0.05, 0.045, 0.125);
  part(head, new THREE.TorusGeometry(0.125, 0.052, 5, 9), ROBE, 0, 0.1, -0.005, Math.PI / 2 - 0.12);
  part(head, new THREE.SphereGeometry(0.125, 8, 4, 0, 7, 0, 1.6), SASH, 0, 0.11, 0);
  const tail = joint(head, 0, 0.08, -0.15); part(tail, new THREE.BoxGeometry(0.1, 0.42, 0.02), ROBE, 0, -0.2, 0);
  const arms = [-1, 1].map(s => {
    const sh = joint(torso, s * 0.255, 0.45, 0); part(sh, cyl(0.075, 0.07, 0.32), COAT, 0, -0.14, 0);
    const el = joint(sh, 0, -0.29, 0); part(el, cyl(0.065, 0.085, 0.24), COAT, 0, -0.11, 0);
    part(el, new THREE.IcosahedronGeometry(0.05, 0), SKIN, 0, -0.27, 0);
    return { sh, el };
  });
  // حقيبة الورّاق ولفائفه
  part(torso, new THREE.BoxGeometry(0.05, 0.56, 0.02), LEATHER, 0, 0.25, 0.185, 0, 0, 0.72);
  part(torso, new THREE.BoxGeometry(0.05, 0.56, 0.02), LEATHER, 0, 0.25, -0.17, 0, 0, -0.72);
  const bag = joint(torso, -0.3, -0.08, 0.1); part(bag, new THREE.BoxGeometry(0.12, 0.26, 0.32), LEATHER);
  part(bag, cyl(0.03, 0.03, 0.34, 6), PAPER, 0, 0.13, 0.05, 0.25); part(bag, cyl(0.028, 0.028, 0.3, 6), PAPER, 0.02, 0.13, -0.06, -0.2);
  return { root, body, legs, skirt, torso, head, tail, arms, bag };
}

export interface Command { dir: THREE.Vector3; run: boolean; jump: boolean; dodge: boolean; crouch: boolean }
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (k: number) => { const t = clamp(k, 0, 1); return t * t * (3 - 2 * t); };

export function makePlayer(scene: THREE.Scene, body: Character, onStep: (x: number, y: number, z: number, strength: number) => void) {
  const m = build(); scene.add(m.root);
  const pos = new THREE.Vector3(START.x, heightAt(START.x, START.z), START.z);
  const vel = new THREE.Vector3(), want = new THREE.Vector3(), n = new THREE.Vector3(0, 1, 0), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  const prev = pos.clone(), view = pos.clone();     // view: الموضع المرسوم بين خطوتين
  let turned = Math.PI;
  const state = { pos, vel, view, facing: Math.PI, speed: 0, edge: false, grounded: true, crouched: false, squat: 0, get mode() { return mode(); }, place, show, fixedUpdate, render };
  const cloak = makeCloth(scene, CLOAK);
  let shown = Math.PI, phase = 0, foot = -1, idle = 0, sink = 0;

  // الحركة
  let vy = 0, coyote = 0, jumpAsk = 0, dodgeAsk = 0, wantLow = false, hopped = false, base = pos.y;
  let rise = 0, risen = 0;                          // يخفي قفزة الجسم المفاجئة فوق كل درجة
  let dodge = 0, wait = 0; const dodgeDir = new THREE.Vector3();
  let climb: { t: number; time: number; from: THREE.Vector3; to: THREE.Vector3; dx: number; dz: number } | null = null;
  // الشكل
  let air = 0, dip = 0, roll = 0, haul = 0;

  const MAX = 160, prints = new THREE.InstancedMesh(new THREE.CircleGeometry(0.13, 7).rotateX(-Math.PI / 2).scale(0.62, 1, 1.25),
    new THREE.MeshBasicMaterial({ color: '#3d2028', transparent: true, opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), MAX);
  prints.count = 0; prints.frustumCulled = false; scene.add(prints);
  let made = 0; const o = new THREE.Object3D(), slope = new THREE.Vector3();
  function print({ x, z }: { x: number; z: number }) {
    o.position.set(x, heightAt(x, z) + 0.025, z);
    o.quaternion.setFromUnitVectors(up, normalAt(x, z, slope)).multiply(q2.setFromAxisAngle(up, shown));
    o.updateMatrix(); prints.setMatrixAt(made++ % MAX, o.matrix);
    prints.count = Math.min(made, MAX); prints.instanceMatrix.needsUpdate = true;
  }

  const mode = () => climb ? 'تسلق' : dodge > 0 ? 'تفادٍ' : !state.grounded ? 'في الهواء' : state.crouched ? 'انحناء' : state.speed < 0.15 ? 'وقوف' : state.speed > (PLAYER.walk + PLAYER.run) / 2 ? 'ركض' : 'مشي';
  function show(on: boolean) { m.root.visible = cloak.mesh.visible = on; }
  function posture(low: boolean) { state.crouched = low; body.setHeight(low ? BODY.low : BODY.stand); }
  function place(x: number, z: number, facing: number) {
    pos.set(x, heightAt(x, z), z); prev.copy(pos); view.copy(pos); state.facing = turned = shown = facing; vel.set(0, 0, 0);
    vy = coyote = jumpAsk = dodgeAsk = rise = risen = dodge = wait = dip = 0; climb = null; hopped = wantLow = false; base = pos.y; state.grounded = true; state.speed = 0;
    n.copy(up); posture(false);
  }

  /** يبحث عن حافة أمام يونس يمكن تسلقها ولها متسع فوقها */
  function tryClimb(dx: number, dz: number) {
    const reach = BODY.radius + CLIMB.reach, dir = { x: dx, y: 0, z: dz };
    let wall = Infinity;
    for (const h of [0.12, 0.42, 0.8, 1.2, 1.48]) {
      const hit = body.ray({ x: pos.x, y: pos.y + h, z: pos.z }, dir, reach);
      if (hit && Math.abs(hit.ny) < 0.5 && -(hit.nx * dx + hit.nz * dz) > 0.5) wall = Math.min(wall, hit.distance);
    }
    if (wall === Infinity) return false;
    const floor = state.grounded ? pos.y : base, tx = pos.x + dx * (wall + BODY.radius), tz = pos.z + dz * (wall + BODY.radius), high = floor + CLIMB.max + 0.02 - pos.y;
    const top = body.floor(tx, pos.y, tz, high, 0);
    if (top === null || top - pos.y < (state.grounded ? CLIMB.min : CLIMB.airMin)) return false;
    const low = !body.fits(tx, top, tz, BODY.stand);
    if (low && !body.fits(tx, top, tz, BODY.low) || !body.fits(pos.x, top, pos.z, BODY.low)) return false;
    if (low !== state.crouched) posture(low);
    wantLow = low;
    climb = { t: 0, time: CLIMB.time + CLIMB.perMeter * (top - pos.y), from: pos.clone(), to: new THREE.Vector3(tx, top, tz), dx, dz };
    vy = 0; vel.set(0, 0, 0); jumpAsk = coyote = dodge = 0; hopped = false; state.grounded = false; state.speed = 0;
    return true;
  }
  function climbing(c: NonNullable<typeof climb>, dt: number) {
    c.t += dt; const k = Math.min(1, c.t / c.time), a = ease((k - 0.45) / 0.55);
    pos.set(c.from.x + (c.to.x - c.from.x) * a, c.from.y + (c.to.y - c.from.y) * ease(k / 0.65), c.from.z + (c.to.z - c.from.z) * a);
    state.facing += wrap(Math.atan2(c.dx, c.dz) - state.facing) * (1 - Math.exp(-dt * 14));
    if (k === 1) { climb = null; state.grounded = true; coyote = PLAYER.coyote; base = pos.y; n.copy(up); vel.set(c.dx, 0, c.dz).multiplyScalar(CLIMB.exit); }
  }

  function fixedUpdate(dt: number, { dir, run, jump, dodge: dodgeKey, crouch }: Command) {
    prev.copy(pos); turned = state.facing; risen = rise; rise *= Math.exp(-dt * 13);
    jumpAsk = jump ? PLAYER.buffer : jumpAsk - dt; dodgeAsk = dodgeKey ? PLAYER.buffer : dodgeAsk - dt;
    wait -= dt; coyote -= dt; dodge -= dt; state.edge = false;
    if (climb) { climbing(climb, dt); return; }

    const amount = Math.min(1, dir.length()), was = state.grounded;
    if (was) coyote = PLAYER.coyote;
    if (crouch) wantLow = !wantLow;
    if (jumpAsk > 0 && wantLow) wantLow = false;                                   // القفز ينهي الانحناء إن اتسع المكان
    if (state.crouched && !wantLow && body.fits(pos.x, pos.y, pos.z, BODY.stand)) posture(false);
    else if (!state.crouched && wantLow && was) posture(true);

    const fx = amount > 0.2 ? dir.x / amount : Math.sin(state.facing), fz = amount > 0.2 ? dir.z / amount : Math.cos(state.facing);
    if (jumpAsk > 0 || hopped && amount > 0.3) { if (tryClimb(fx, fz)) return; }
    if (jumpAsk > 0 && coyote > 0 && !state.crouched) {
      vy = Math.sqrt(2 * PLAYER.gravity * PLAYER.jump); state.grounded = false; hopped = true; jumpAsk = coyote = dodge = 0;
    }
    if (dodgeAsk > 0 && state.grounded && wait <= 0) {
      dodge = PLAYER.dodgeTime; wait = PLAYER.dodgeTime + PLAYER.dodgeWait; dodgeAsk = 0;
      dodgeDir.set(fx, 0, fz).multiplyScalar(amount > 0.2 ? 1 : -1);               // بلا اتجاه يرتد إلى الخلف
    }

    if (dodge > 0) vel.copy(dodgeDir).multiplyScalar(PLAYER.dodgeSpeed * (PLAYER.dodgeEnd + (1 - PLAYER.dodgeEnd) * dodge / PLAYER.dodgeTime));
    else {
      let target = amount * (state.crouched ? PLAYER.crouch : run ? PLAYER.run : PLAYER.walk);
      if (amount > 0 && state.grounded) target *= 1 + PLAYER.uphill * clamp((n.x * dir.x + n.z * dir.z) / amount, -0.75, PLAYER.downhillBonus); // الصعود أبطأ
      want.copy(dir).setLength(amount > 0 ? target : 0);
      const rate = state.grounded ? amount > 0 ? PLAYER.accel : PLAYER.brake : amount > 0 ? PLAYER.airAccel : PLAYER.airBrake;
      vel.lerp(want, 1 - Math.exp(-dt * rate));
    }
    vy = state.grounded ? -PLAYER.gravity * dt : Math.max(-PLAYER.fallMax, vy - PLAYER.gravity * dt);

    const x = clamp(pos.x + vel.x * dt, -BOUNDS.x, BOUNDS.x) - pos.x, z = clamp(pos.z + vel.z * dt, BOUNDS.far, BOUNDS.near) - pos.z;
    state.edge = Math.abs(pos.x + vel.x * dt) > BOUNDS.x || pos.z + vel.z * dt > BOUNDS.near;
    const go = body.move(pos, x, vy * dt, z);
    pos.x += go.x; pos.y += go.y; pos.z += go.z;
    const under = heightAt(pos.x, pos.z); if (pos.y < under - 0.3) { pos.y = under; go.grounded = true; }

    state.speed = Math.min(PLAYER.dodgeSpeed, Math.hypot(go.x, go.z) / dt);         // السرعة الفعلية، فلا يمشي في مكانه أمام السور
    if (vy > 0 && go.y < vy * dt * 0.5) vy = 0;                                     // اصطدم رأسه
    state.grounded = vy <= 0 && go.grounded;
    if (state.grounded) {
      const h = body.ray({ x: pos.x, y: pos.y + 0.4, z: pos.z }, { x: 0, y: -1, z: 0 }, 0.9);
      if (h && h.distance > 0 && h.ny > 0.5) n.set(h.nx, h.ny, h.nz); else n.copy(up);
      if (was) rise = clamp(rise - (go.y + (n.x * go.x + n.z * go.z) / n.y), -0.4, 0.4);
      else dip = Math.max(dip, clamp(-vy / 9, 0, 1));                               // انثناء الركبتين عند الهبوط
      base = pos.y; hopped = false; vy = 0;
    } else {
      if (was && vy <= 0) vy = 0;                                                   // يبدأ السقوط من السكون
      n.copy(up);
      if (dodge <= 0) { vel.x = go.x / dt; vel.z = go.z / dt; }                     // الجدار يوقف الاندفاع في الهواء
    }
    if (amount > 0.05) state.facing += wrap(Math.atan2(dir.x, dir.z) - state.facing) * (1 - Math.exp(-dt * PLAYER.turn));
  }

  function render(dt: number, alpha: number) {
    view.lerpVectors(prev, pos, alpha); view.y += risen + (rise - risen) * alpha;
    shown = turned + wrap(state.facing - turned) * alpha;
    const near = (a: number, b: number, k: number) => a + (b - a) * (1 - Math.exp(-dt * k));
    state.squat = near(state.squat, state.crouched ? 1 : 0, 10); air = near(air, state.grounded || climb ? 0 : 1, climb ? 14 : 12);
    dip = near(dip, 0, 7); roll = near(roll, dodge > 0 ? 1 : 0, dodge > 0 ? 22 : 9); haul = near(haul, climb ? 1 : 0, 14);
    const low = state.squat, ground = (1 - air) * (1 - haul), over = climb ? ease((climb.t / climb.time - 0.4) / 0.6) : 1;

    const v = state.speed, w = Math.min(1, v / 1.6) * ground * (1 - roll * 0.7), r = clamp((v - PLAYER.walk) / Math.max(0.1, PLAYER.run - PLAYER.walk), 0, 1) * (1 - low);
    const rate = 2.75 - r * 0.95 + low * 0.5; phase += dt * Math.min(v, PLAYER.run * 1.2) * rate * ground; idle += dt;
    const s = Math.sin(phase), c = Math.cos(phase), swing = w * (0.48 + r * 0.42) * (1 - low * 0.4);
    // حركة عكسية (IK): نحدد موضع كل قدم على الأرض أولاً، ثم نحسب ثني الورك والركبة
    const cf = Math.cos(shown), sf = Math.sin(shown), reach = w * Math.min(1 / rate, 0.35 + r * 0.15);
    let lowest = 0;
    m.legs.forEach((l, i) => {
      const a = i ? s : -s, lift = Math.max(0, i ? c : -c);
      l.fz = a * reach - r * 0.06 + (1 - w) * l.side * (0.05 + low * 0.1); l.raise = lift * w * (0.09 + r * 0.24); l.tip = lift * w * (0.35 + r * 0.5);
      l.x = view.x + cf * l.side * 0.11 + sf * l.fz; l.z = view.z - sf * l.side * 0.11 + cf * l.fz;
      const h = ground > 0.05 ? body.floor(l.x, view.y, l.z, 0.45, 0.4) : null;      // خارج الحافة تبقى القدم على مستواها
      l.floor = near(l.floor, h === null ? 0 : (h - view.y) * ground, 26); lowest = Math.min(lowest, l.floor);
      // في الهواء والتسلق: ساق مثنية وأخرى ممدودة
      l.fz += (i ? 0.2 : -0.16) * air + (i ? 0.24 : -0.05) * haul; l.raise += (i ? 0.28 : 0.12) * air + (i ? 0.38 : 0.1) * haul * (1.2 - over); l.tip += 0.45 * air;
    });
    const f = Math.floor(phase / Math.PI - 0.5);
    if (f !== foot) {
      foot = f; const l = m.legs[f & 1 ? 0 : 1];
      if (v > 0.4 && ground > 0.9 && Math.abs(l.floor + view.y - heightAt(l.x, l.z)) < 0.12) { print(l); onStep(l.x, l.floor + view.y, l.z, r); }   // الأثر على الرمل وحده
    }
    sink = near(sink, Math.max(-0.3, lowest), 14);
    const bend = low * 0.4 + dip * 0.24 + roll * 0.24, drop = sink - w * (0.055 + r * 0.05) + Math.abs(c) * w * (0.02 + r * 0.06) - bend;
    const incline = Math.atan2(n.x * sf + n.z * cf, n.y) * ground;
    for (const l of m.legs) {
      const y = l.floor + l.raise + SOLE - HIP - drop, d = Math.min(THIGH + SHIN - 0.004, Math.max(0.3, Math.hypot(y, l.fz)));
      l.hip.rotation.x = -Math.atan2(l.fz, -y) - Math.acos((THIGH ** 2 + d * d - SHIN ** 2) / (2 * THIGH * d));
      l.knee.rotation.x = Math.PI - Math.acos((THIGH ** 2 + SHIN ** 2 - d * d) / (2 * THIGH * SHIN));
      l.ankle.rotation.x = -l.hip.rotation.x - l.knee.rotation.x + incline + l.tip;
    }
    const pull = haul * (climb ? -2.75 + over * 2.1 : -0.65);                       // اليدان إلى الحافة، ثم تدفعان الجسم فوقها
    m.arms.forEach((a, i) => {
      a.sh.rotation.x = ((i ? s : -s) * swing * 0.8 - low * 0.35 - air * 0.5 - roll * 0.5) * (1 - haul) + pull;
      a.sh.rotation.z = (i ? 1 : -1) * (0.1 + 0.02 * Math.sin(idle * 1.6) + air * 0.55 * (1 - haul) + roll * 0.25);
      a.el.rotation.x = -0.18 - r * 1.05 - w * 0.12 - low * 0.6 - roll * 0.6 - air * 0.35;
    });
    m.body.position.y = drop;
    const back = roll * (Math.cos(Math.atan2(dodgeDir.x, dodgeDir.z) - shown) < 0 ? -0.15 : 0.45);
    const lean = w * 0.05 + r * 0.2 - incline * 0.25 + low * 0.72 + dip * 0.3 + air * 0.12 + haul * 0.3 * over + back;
    m.torso.rotation.x = lean; m.torso.rotation.y = s * swing * 0.18; m.head.rotation.y = -m.torso.rotation.y; m.head.rotation.x = -(low * 0.55 + dip * 0.15 + roll * 0.2);
    m.torso.scale.y = 1 + 0.012 * Math.sin(idle * 1.8);
    m.skirt.scale.y = 1 - bend * 0.75; m.skirt.position.y = 0.98 - 0.26 * m.skirt.scale.y; m.skirt.scale.z = 1 + w * (0.14 + r * 0.22) * Math.abs(s) + bend * 0.7; m.skirt.rotation.x = r * 0.1;
    m.tail.rotation.x = 0.12 + w * 0.25 + r * 0.65 + 0.09 * Math.sin(idle * (2.5 + r * 7));
    m.bag.rotation.x = s * w * 0.12;
    m.root.position.copy(view); m.root.quaternion.copy(q.setFromAxisAngle(up, shown));
    m.root.updateMatrixWorld(true); cloak.update(dt, m.torso.matrixWorld, view, shown, lean, bend, state.grounded ? view.y - 0.05 : -1e9);
  }
  render(0.001, 1);
  return state;
}
export type Player = ReturnType<typeof makePlayer>;
