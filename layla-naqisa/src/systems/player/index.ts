// يونس الورّاق: شكله ومشيته وآثار قدميه.
import * as THREE from 'three';
import { PLAYER } from '../../config/player';
import { BOUNDS, START } from '../../config/world';
import { colliders } from '../world';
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

export function makePlayer(scene: THREE.Scene, onStep: (x: number, y: number, z: number, strength: number) => void) {
  const m = build(); scene.add(m.root);
  const pos = new THREE.Vector3(START.x, heightAt(START.x, START.z), START.z);
  const vel = new THREE.Vector3(), want = new THREE.Vector3(), n = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  const prev = pos.clone(), view = pos.clone();     // view: الموضع المرسوم بين خطوتين
  let turned = Math.PI;
  const state = { pos, vel, view, facing: Math.PI, speed: 0, edge: false, place, fixedUpdate, render };
  const cloak = makeCloth(scene, CLOAK);
  let shown = Math.PI, phase = 0, foot = -1, idle = 0, sink = 0;

  const MAX = 160, prints = new THREE.InstancedMesh(new THREE.CircleGeometry(0.13, 7).rotateX(-Math.PI / 2).scale(0.62, 1, 1.25),
    new THREE.MeshBasicMaterial({ color: '#3d2028', transparent: true, opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), MAX);
  prints.count = 0; prints.frustumCulled = false; scene.add(prints);
  let made = 0; const o = new THREE.Object3D();
  function print({ x, z }: { x: number; z: number }) {
    o.position.set(x, heightAt(x, z) + 0.025, z);
    o.quaternion.setFromUnitVectors(up, normalAt(x, z, n)).multiply(q2.setFromAxisAngle(up, shown));
    o.updateMatrix(); prints.setMatrixAt(made++ % MAX, o.matrix);
    prints.count = Math.min(made, MAX); prints.instanceMatrix.needsUpdate = true;
  }

  function place(x: number, z: number, facing: number) { pos.set(x, heightAt(x, z), z); prev.copy(pos); view.copy(pos); state.facing = turned = shown = facing; vel.set(0, 0, 0); }

  // dir: اتجاه أفقي طوله من 0 إلى 1، run: ركض
  function fixedUpdate(dt: number, dir: THREE.Vector3, run: boolean) {
    prev.copy(pos); turned = state.facing;
    normalAt(pos.x, pos.z, n);
    const amount = Math.min(1, dir.length());
    let target = amount * (run ? PLAYER.run : PLAYER.walk);
    if (amount > 0) target *= 1 + PLAYER.uphill * Math.max(-0.75, Math.min(PLAYER.downhillBonus, (n.x * dir.x + n.z * dir.z) / amount)); // الصعود أبطأ
    want.copy(dir).setLength(amount > 0 ? target : 0);
    vel.lerp(want, 1 - Math.exp(-dt * (amount > 0 ? PLAYER.accel : PLAYER.brake)));
    const x0 = pos.x, z0 = pos.z;
    pos.x += vel.x * dt; pos.z += vel.z * dt;
    for (let k = 0; k < 2; k++) for (const c of colliders) {
      const dx = pos.x - c.x, dz = pos.z - c.z, d = Math.hypot(dx, dz), r = c.r + PLAYER.radius;
      if (d < r && d > 1e-5) { pos.x = c.x + dx / d * r; pos.z = c.z + dz / d * r; }
    }
    const bx = Math.max(-BOUNDS.x, Math.min(BOUNDS.x, pos.x)), bz = Math.min(BOUNDS.near, pos.z);
    state.edge = bx !== pos.x || bz !== pos.z;
    pos.x = bx; pos.z = Math.max(BOUNDS.far, bz);
    const ground = heightAt(pos.x, pos.z);
    pos.y += (ground - pos.y) * (1 - Math.exp(-dt * 22));

    state.speed = Math.min(PLAYER.run * 1.2, Math.hypot(pos.x - x0, pos.z - z0) / dt); // السرعة الفعلية، فلا يمشي في مكانه أمام السور
    if (amount > 0.05) {
      let d = Math.atan2(dir.x, dir.z) - state.facing;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      state.facing += d * (1 - Math.exp(-dt * PLAYER.turn));
    }
  }

  function render(dt: number, alpha: number) {
    view.lerpVectors(prev, pos, alpha);
    shown = turned + Math.atan2(Math.sin(state.facing - turned), Math.cos(state.facing - turned)) * alpha;
    const v = state.speed, w = Math.min(1, v / 1.6), r = Math.max(0, Math.min(1, (v - PLAYER.walk) / Math.max(0.1, PLAYER.run - PLAYER.walk)));
    const rate = 2.75 - r * 0.95; phase += dt * v * rate; idle += dt;
    const s = Math.sin(phase), c = Math.cos(phase), swing = w * (0.48 + r * 0.42);
    // حركة عكسية (IK): نحدد موضع كل قدم على الأرض أولاً، ثم نحسب ثني الورك والركبة
    const cf = Math.cos(shown), sf = Math.sin(shown), reach = w * Math.min(1 / rate, 0.35 + r * 0.15);
    let low = 0;
    m.legs.forEach((l, i) => {
      const a = i ? s : -s, lift = Math.max(0, i ? c : -c);
      l.fz = a * reach - r * 0.06 + (1 - w) * l.side * 0.05; l.raise = lift * w * (0.09 + r * 0.24); l.tip = lift * w * (0.35 + r * 0.5);
      l.x = view.x + cf * l.side * 0.11 + sf * l.fz; l.z = view.z - sf * l.side * 0.11 + cf * l.fz;
      l.floor = heightAt(l.x, l.z) - view.y; low = Math.min(low, l.floor);
    });
    const f = Math.floor(phase / Math.PI - 0.5);
    if (f !== foot) { foot = f; if (v > 0.4) { const l = m.legs[f & 1 ? 0 : 1]; print(l); onStep(l.x, l.floor + view.y, l.z, r); } }
    sink += (Math.max(-0.3, low) - sink) * (1 - Math.exp(-dt * 14));
    const drop = sink - w * (0.055 + r * 0.05) + Math.abs(c) * w * (0.02 + r * 0.06);
    normalAt(view.x, view.z, n);
    const incline = Math.atan2(n.x * sf + n.z * cf, n.y);
    for (const l of m.legs) {
      const y = l.floor + l.raise + SOLE - HIP - drop, d = Math.min(THIGH + SHIN - 0.004, Math.max(0.3, Math.hypot(y, l.fz)));
      l.hip.rotation.x = -Math.atan2(l.fz, -y) - Math.acos((THIGH ** 2 + d * d - SHIN ** 2) / (2 * THIGH * d));
      l.knee.rotation.x = Math.PI - Math.acos((THIGH ** 2 + SHIN ** 2 - d * d) / (2 * THIGH * SHIN));
      l.ankle.rotation.x = -l.hip.rotation.x - l.knee.rotation.x + incline + l.tip;
    }
    m.arms.forEach((a, i) => {
      a.sh.rotation.x = (i ? s : -s) * swing * 0.8; a.sh.rotation.z = (i ? 1 : -1) * (0.1 + 0.02 * Math.sin(idle * 1.6));
      a.el.rotation.x = -0.18 - r * 1.05 - w * 0.12;
    });
    m.body.position.y = drop;
    const lean = w * 0.05 + r * 0.2 - incline * 0.25; m.torso.rotation.x = lean; m.torso.rotation.y = s * swing * 0.18; m.head.rotation.y = -m.torso.rotation.y;
    m.torso.scale.y = 1 + 0.012 * Math.sin(idle * 1.8);
    m.skirt.scale.z = 1 + w * (0.14 + r * 0.22) * Math.abs(s); m.skirt.rotation.x = r * 0.1;
    m.tail.rotation.x = 0.12 + w * 0.25 + r * 0.65 + 0.09 * Math.sin(idle * (2.5 + r * 7));
    m.bag.rotation.x = s * w * 0.12;
    m.root.position.copy(view); m.root.quaternion.copy(q.setFromAxisAngle(up, shown));
    m.root.updateMatrixWorld(true); cloak(dt, m.torso.matrixWorld, view, shown, lean);
  }
  render(0.001, 1);
  return state;
}
export type Player = ReturnType<typeof makePlayer>;
