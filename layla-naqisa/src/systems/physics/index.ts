// محرك الفيزياء Rapier: الأرض والعوائق وجسم يونس والمجسمات التجريبية.
import * as THREE from 'three';
import type RAPIER_NS from '@dimforge/rapier3d-compat';
import { PHYSICS, PROPS, type PropKind } from '../../config/physics';
import { LAB, WALL_Z } from '../../config/world';
import type { Collider } from '../world';
import { heightAt, heights, SEG, SIZE } from '../world/terrain';
import { BLOCKS } from '../world/lab';
import { makeCharacter } from './character';

type Rapier = typeof RAPIER_NS;
interface Dropped { kind: PropKind; body: RAPIER_NS.RigidBody; mesh: THREE.Mesh; p0: THREE.Vector3; p1: THREE.Vector3; q0: THREE.Quaternion; q1: THREE.Quaternion }

const SHAPES: Record<PropKind, { geo: THREE.BufferGeometry; mat: THREE.Material }> = {
  crate: { geo: new THREE.BoxGeometry(0.7, 0.7, 0.7), mat: new THREE.MeshLambertMaterial({ color: '#8a5a38', flatShading: true }) },
  jar: { geo: new THREE.LatheGeometry([[0, -0.4], [0.2, -0.4], [0.3, -0.12], [0.26, 0.1], [0.1, 0.24], [0.1, 0.34], [0.15, 0.4], [0, 0.4]].map(p => new THREE.Vector2(p[0], p[1])), 9),
    mat: new THREE.MeshStandardMaterial({ color: '#d8924a', metalness: 0.9, roughness: 0.35, flatShading: true }) },
  stone: { geo: new THREE.IcosahedronGeometry(0.4, 0), mat: new THREE.MeshLambertMaterial({ color: '#8a6458', flatShading: true }) },
};

export async function makePhysics(scene: THREE.Scene, blockers: Collider[]) {
  const R: Rapier = (await import('@dimforge/rapier3d-compat')).default;
  await R.init();
  const world = new R.World({ x: 0, y: -PHYSICS.gravity, z: 0 });
  world.timestep = 1 / PHYSICS.rate;

  // الأرض: الارتفاعات نفسها التي تُرسم، مرتبة عموداً عموداً كما يطلبها المحرك
  const n = SEG + 1, h = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[i * n + j] = heights[j * n + i];
  const fixed = (d: RAPIER_NS.ColliderDesc) => world.createCollider(d.setFriction(PHYSICS.groundFriction));
  fixed(R.ColliderDesc.heightfield(SEG, SEG, h, { x: SIZE, y: 1, z: SIZE }));
  fixed(R.ColliderDesc.cuboid(190, 15, 4).setTranslation(0, 10, WALL_Z));
  for (const c of blockers) {                    // الصخور والشواهد بشكلها، والمعالم الكبيرة أسطوانات تقريبية
    const hull = c.hull && R.ColliderDesc.convexHull(c.hull);
    if (hull) { fixed(hull); continue; }
    const base = heightAt(c.x, c.z) - 1, half = Math.max(0.1, (c.top - base) / 2);
    fixed(R.ColliderDesc.cylinder(half, c.r).setTranslation(c.x, base + half, c.z));
  }
  const level = heightAt(LAB.x, LAB.z), across = new THREE.Vector3(1, 0, 0);
  const lab = BLOCKS.map(b => fixed(R.ColliderDesc.cuboid(b.w / 2, b.h / 2, b.d / 2).setTranslation(LAB.x + b.x, level + b.y, LAB.z + b.z)
    .setRotation(new THREE.Quaternion().setFromAxisAngle(across, b.rx)).setEnabled(false)));
  const character = makeCharacter(R, world);
  world.step();                                  // تجهيز فهرس البحث قبل أول حركة

  const items: Dropped[] = [];
  const stats = { ms: 0, steps: 0 };
  const remove = (d: Dropped) => { world.removeRigidBody(d.body); scene.remove(d.mesh); };

  return {
    items, stats, character,
    setLab(on: boolean) { for (const c of lab) c.setEnabled(on); },
    drop(kind: PropKind, at: THREE.Vector3, spin = 1) {
      if (items.length >= PHYSICS.maxDropped) remove(items.shift()!);
      const { geo, mat } = SHAPES[kind], conf = PROPS[kind];
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.4 * spin, 0.7 * spin, 0.3 * spin));
      const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(at.x, at.y, at.z).setRotation(q).setCcdEnabled(true).setSoftCcdPrediction(PHYSICS.prediction));
      const shape = kind === 'crate' ? R.ColliderDesc.cuboid(0.35, 0.35, 0.35) : R.ColliderDesc.convexHull(new Float32Array(geo.attributes.position.array))!;
      world.createCollider(shape.setDensity(conf.density).setFriction(conf.friction).setRestitution(conf.bounce), body);
      const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);
      const item: Dropped = { kind, body, mesh, p0: at.clone(), p1: at.clone(), q0: q.clone(), q1: q.clone() };
      items.push(item);
      return item;
    },
    clear() { items.splice(0).forEach(remove); },
    fixedUpdate() {
      const t = performance.now();
      world.step(); stats.steps++;
      for (const d of items) { d.p0.copy(d.p1); d.q0.copy(d.q1); d.p1.copy(d.body.translation()); d.q1.copy(d.body.rotation()); }
      stats.ms += (performance.now() - t - stats.ms) * 0.05;
    },
    /** يرسم بين آخر خطوتين كي تبقى الحركة ناعمة على أي شاشة */
    render(alpha: number) {
      for (const d of items) { d.mesh.position.lerpVectors(d.p0, d.p1, alpha); d.mesh.quaternion.slerpQuaternions(d.q0, d.q1, alpha); }
    },
  };
}
export type Physics = Awaited<ReturnType<typeof makePhysics>>;
