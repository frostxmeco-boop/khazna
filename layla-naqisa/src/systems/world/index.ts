// أطراف مدينة النحاس، كما وصفتها الحكاية: سور من حجر أسود لا يظهر له باب،
// وبرجان من نحاس كأنهما ناران، والفارس النحاسي، والجني الغائص في عمود الحجر.
import * as THREE from 'three';
import { heightAt, makeTerrain } from './terrain';
import { makeClouds } from './clouds';
import { makeParticles } from './particles';
import { makeLab } from './lab';
import { makeNight, type Blend } from './night';
import { LAB, START, WALL_Z, WORLD } from '../../config/world';

export interface Collider { x: number; z: number; r: number; top: number; hull?: Float32Array }   // hull: نقاط الشكل الفعلي إن وُجدت
export const colliders: Collider[] = [];
interface Spot { x: number; y: number; z: number; rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number }
const inLab = (p: { x: number; z: number }) => Math.hypot(p.x - LAB.x, p.z - LAB.z) < LAB.radius + 2;

const mat = (color: string, extra: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });
// مواد واقعية (PBR): الحجر الأسود مصقول قليلاً، والنحاس يعكس السماء وعليه صدأ أخضر
const pbr = (color: string, roughness: number, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: true, ...extra });
const STONE = pbr('#3d3849', 0.5), STONE2 = pbr('#4c4555', 0.62), ROCK = pbr('#8a6458', 0.9), SLAB = pbr('#947a6d', 0.85);
const BRASS = pbr('#d8924a', 0.34, 0.92, { emissive: '#2a0f04' }), FIRE = pbr('#f0a050', 0.25, 0.9, { emissive: '#a8430f' });
BRASS.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 wp;float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
    float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
    float rust=smoothstep(.5,.74,n3(wp*vec3(1.7,.8,1.7))*.65+n3(wp*6.)*.35);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.27,.22),rust*.75);roughnessFactor=mix(roughnessFactor,.95,rust);`)
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-rust*.85;');
};
const JINN = mat('#25222d');

function add(parent: THREE.Object3D, geo: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const cyl = (a: number, b: number, h: number, n = 7) => new THREE.CylinderGeometry(a, b, h, n);

let seed = 1001;               // ثابت: العالم نفسه في كل مرة
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const stand = (o: THREE.Object3D, t: Spot) => {
  o.position.set(t.x, t.y, t.z); o.rotation.set(t.rx || 0, t.ry || 0, t.rz || 0); o.scale.set(t.sx ?? 1, t.sy ?? 1, t.sz ?? 1); o.updateMatrix();
  return o.matrix;
};
const hullOf = (geo: THREE.BufferGeometry, t: Spot) => new Float32Array(geo.clone().applyMatrix4(stand(new THREE.Object3D(), t)).attributes.position.array);
function instances(scene: THREE.Scene, geo: THREE.BufferGeometry, material: THREE.Material, all: Spot[]) {
  const list = all.filter(p => !inLab(p));
  const im = new THREE.InstancedMesh(geo, material, list.length), o = new THREE.Object3D();
  list.forEach((t, i) => im.setMatrixAt(i, stand(o, t)));
  im.castShadow = im.receiveShadow = true;
  im.computeBoundingSphere();
  scene.add(im);
}

function city(scene: THREE.Scene) {
  const g = new THREE.Group(); g.position.z = WALL_Z; scene.add(g);
  add(g, box(380, 24, 8), STONE, 0, 10, 0);
  add(g, box(380, 1.4, 9), STONE2, 0, 17, 0);
  const merlons: Spot[] = [], bastions: Spot[] = [];
  for (let x = -186; x <= 186; x += 4) merlons.push({ x, y: 23.2, z: WALL_Z + 3 });
  for (let x = -180; x <= 180; x += 36) {
    bastions.push({ x, y: 12, z: WALL_Z + 2 });
    colliders.push({ x, z: WALL_Z + 2, r: 8, top: 27 });
  }
  instances(scene, box(2.2, 2.6, 1.6), STONE, merlons);
  instances(scene, cyl(6, 7.6, 30, 8), STONE2, bastions);

  // حجارة بارزة وأحزمة، ليُقرأ حجم السور عن قرب
  const blocks: Spot[] = [], bands: Spot[] = [];
  for (let i = 0; i < 420; i++) blocks.push({ x: -150 + rnd() * 300, y: 0.6 + ((rnd() * 13) | 0) * 1.25, z: WALL_Z + 4, sx: 1.4 + rnd() * 2.2, sy: 1.1, sz: 0.16 + rnd() * 0.3 });
  for (const b of bastions) for (const y of [2.4, 7.4, 12.4, 17.4, 25.6]) bands.push({ x: b.x, y, z: b.z, sx: 7.75 - (y + 3) * 0.0533, sz: 7.75 - (y + 3) * 0.0533 });
  instances(scene, box(1, 1, 1), STONE2, blocks);
  instances(scene, cyl(1, 1, 0.5, 8), STONE, bands);

  // البرجان النحاسيان
  for (const x of [-46, 46]) {
    add(g, cyl(5, 7.5, 58, 8), BRASS, x, 27, -34);
    add(g, cyl(7, 5.4, 4, 8), BRASS, x, 57, -34);
    add(g, cyl(4, 4.6, 9, 8), FIRE, x, 63, -34);
    add(g, new THREE.ConeGeometry(5.6, 13, 8), BRASS, x, 74, -34);
  }
  // قباب وقصور صامتة خلف السور
  const roofs: Spot[] = [], domes: Spot[] = [];
  for (let i = 0; i < 34; i++) {
    const x = -165 + i * 10 + rnd() * 6, z = WALL_Z - 28 - rnd() * 60, h = 27 + rnd() * 15, w = 9 + rnd() * 9;
    if (Math.abs(Math.abs(x) - 46) < 12) continue;
    roofs.push({ x, y: h / 2, z, sx: w, sy: h, sz: w });
    if (rnd() < 0.55) domes.push({ x, y: h, z, sx: w * 0.42, sy: w * 0.55, sz: w * 0.42 });
  }
  instances(scene, box(1, 1, 1), STONE2, roofs);
  instances(scene, new THREE.SphereGeometry(1, 9, 5, 0, 7, 0, Math.PI / 2), STONE, domes);
}

function horseman(scene: THREE.Scene, x: number, z: number) {
  const g = new THREE.Group(), y = heightAt(x, z);
  g.position.set(x, y, z); g.rotation.y = Math.atan2(0 - x, WALL_Z - z); scene.add(g);  // رمحه يشير إلى المدينة
  add(g, box(3.4, 3, 5), SLAB, 0, 0.8, 0); add(g, box(2.6, 1, 4.2), SLAB, 0, 2.7, 0);
  const s = new THREE.Group(); s.position.y = 3.2; s.scale.setScalar(1.35); g.add(s);
  add(s, cyl(0.42, 0.5, 2, 8), BRASS, 0, 1.75, 0, Math.PI / 2);
  add(s, cyl(0.26, 0.42, 1.25, 6), BRASS, 0, 2.35, 1.2, 0.6);
  add(s, box(0.3, 0.36, 0.85), BRASS, 0, 2.85, 1.75, 0.45);
  for (const e of [-0.1, 0.1]) add(s, new THREE.ConeGeometry(0.07, 0.25, 4), BRASS, e, 3.15, 1.5);
  add(s, box(0.08, 0.8, 0.3), BRASS, 0, 2.62, 0.95, 0.6);
  for (const [lx, lz, r] of [[-0.26, 0.8, 0], [0.26, 0.85, -0.7], [-0.26, -0.8, 0.12], [0.26, -0.8, -0.12]])
    add(s, cyl(0.13, 0.09, 1.6, 5), BRASS, lx, r < -0.5 ? 1 : 0.8, lz + (r < -0.5 ? 0.35 : 0), r);
  add(s, cyl(0.12, 0.04, 1.2, 5), BRASS, 0, 1.45, -1.15, 0.35);
  add(s, cyl(0.24, 0.34, 1.05, 7), BRASS, 0, 2.75, -0.1);
  add(s, new THREE.IcosahedronGeometry(0.24, 0), BRASS, 0, 3.5, -0.1);
  add(s, new THREE.ConeGeometry(0.27, 0.4, 7), BRASS, 0, 3.78, -0.1);
  for (const l of [-0.46, 0.46]) add(s, cyl(0.12, 0.09, 1.05, 5), BRASS, l, 1.95, 0.1, -0.25);
  add(s, cyl(0.09, 0.08, 0.8, 5), BRASS, 0.36, 2.95, 0.25, 1.35);
  add(s, cyl(0.035, 0.035, 4.6, 5), BRASS, 0.4, 3.02, 1.3, Math.PI / 2 - 0.08);
  add(s, new THREE.ConeGeometry(0.17, 0.6, 4), FIRE, 0.4, 3.23, 3.85, Math.PI / 2 - 0.08);
  colliders.push({ x, z, r: 2.9, top: y + 8 });
}

function pillar(scene: THREE.Scene, x: number, z: number) {
  const g = new THREE.Group(), y = heightAt(x, z);
  g.position.set(x, y, z); g.rotation.y = Math.atan2(START.x - x, 60 - z); scene.add(g);
  add(g, cyl(1.9, 2.6, 9, 7), STONE, 0, 3.5, 0);
  add(g, cyl(2.3, 1.9, 0.8, 7), STONE2, 0, 8.2, 0);
  add(g, cyl(1.5, 1.15, 2, 7), JINN, 0, 9.5, 0);                       // غائص إلى إبطيه
  const head = new THREE.Group(); head.position.set(0, 11.1, 0.45); head.rotation.x = 0.42; g.add(head);
  add(head, new THREE.IcosahedronGeometry(0.85, 1), JINN).scale.set(0.9, 1.1, 0.95);
  const eye = new THREE.MeshBasicMaterial({ color: '#ff8a3a' });
  for (const s of [-1, 1]) {
    add(head, box(0.24, 0.09, 0.06), eye, s * 0.3, 0.08, 0.8, 0, 0, s * 0.25);
    add(head, new THREE.ConeGeometry(0.16, 1.1, 5), JINN, s * 0.55, 0.95, 0, -0.3, 0, -s * 0.35);
    // أربع أيدٍ: اثنتان كأيدي الآدميين، واثنتان كأيدي السباع
    add(g, cyl(0.38, 0.28, 2.3, 5), JINN, s * 1.75, 9.6, 0.5, -0.5, 0, s * 0.75);
    add(g, cyl(0.28, 0.24, 2.1, 5), JINN, s * 2.35, 8.0, 1.2, -0.25, 0, -s * 0.12);
    add(g, cyl(0.42, 0.34, 1.9, 5), JINN, s * 1.0, 9.3, 1.4, -1.05, 0, s * 0.2);
    add(g, box(0.75, 0.45, 0.95), JINN, s * 1.2, 8.75, 2.2);
    // الجناحان
    const w = new THREE.BufferGeometry();
    const v = [[0, 10, -0.6], [2.6, 13.6, -1.5], [5.6, 12.6, -2.3], [6.3, 8.4, -2.4], [4.4, 7.6, -1.9], [3.1, 6.4, -1.6], [1.6, 7.6, -1.2]];
    w.setAttribute('position', new THREE.Float32BufferAttribute(v.flatMap(p => [p[0] * s, p[1], p[2]]), 3));
    w.setIndex([0, 1, 6, 1, 5, 6, 1, 4, 5, 1, 2, 4, 2, 3, 4]); w.computeVertexNormals();
    add(g, w, mat('#2b2632', { side: THREE.DoubleSide }));
  }
  colliders.push({ x, z, r: 2.9, top: y + 9 });
  // رأسه وحده يتحرك: يلتفت ببطء إلى يونس إن اقترب
  head.rotation.order = 'YXZ';
  return (p: THREE.Vector3, dt: number) => {
    let a = Math.atan2(p.x - x, p.z - z) - g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a));
    const near = Math.hypot(p.x - x, p.z - z) < 45, t = near ? Math.max(-1.35, Math.min(1.35, a)) : 0;
    head.rotation.y += (t - head.rotation.y) * (1 - Math.exp(-dt * 1.3));
  };
}

function scatter(scene: THREE.Scene) {
  const rocks: Spot[] = [], slabs: Spot[] = [], stone = new THREE.IcosahedronGeometry(1, 0), slab = box(1, 1, 0.25);
  for (let n = 0; rocks.length < WORLD.rocks && n < 900; n++) {
    const x = -140 + rnd() * 280, z = -118 + rnd() * 300, s = rnd() < 0.18 ? 1.6 + rnd() * 1.9 : 0.25 + rnd() * 0.7;
    if (Math.hypot(x - START.x, z - START.z) < 12 || colliders.some(c => Math.hypot(x - c.x, z - c.z) < c.r + s + 3)) continue;
    const y = heightAt(x, z);
    rocks.push({ x, y: y + s * 0.15, z, sx: s, sy: s * (0.6 + rnd() * 0.5), sz: s * (0.8 + rnd() * 0.4), rx: rnd(), ry: rnd() * 6 });
    if (s > 0.55) colliders.push({ x, z, r: s * 0.95, top: y + s, hull: hullOf(stone, rocks[rocks.length - 1]) });
  }
  instances(scene, stone, ROCK, rocks);
  for (let i = colliders.length; i--;) if (inLab(colliders[i])) colliders.splice(i, 1);
  // شواهد قبور الملوك على الدرب
  for (let i = 0; i < 9; i++) {
    const x = 30 + (i % 3) * 5 + rnd() * 2, z = -34 + ((i / 3) | 0) * 6 + rnd() * 2, y = heightAt(x, z), h = 1.7 + rnd() * 1.1;
    slabs.push({ x, y: y + h * 0.35, z, sy: h, ry: rnd() * 0.5 - 0.2, rx: rnd() * 0.3 - 0.15, rz: rnd() * 0.3 - 0.15 });
    colliders.push({ x, z, r: 0.6, top: y + h * 0.8, hull: hullOf(slab, slabs[slabs.length - 1]) });
  }
  instances(scene, slab, SLAB, slabs);
}

// شجيرات يابسة وحصى: مئات النسخ برسمة واحدة، والريح تهزّها في كرت الشاشة
function plants(scene: THREE.Scene) {
  const pts: number[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const twig = (from: THREE.Vector3, to: THREE.Vector3, w: number) => {
    s.subVectors(to, from).cross(up).normalize().multiplyScalar(w); const t = new THREE.Vector3().subVectors(to, from).cross(s).normalize().multiplyScalar(w);
    const c = [s, t.clone().addScaledVector(s, -0.5), t.clone().negate().addScaledVector(s, -0.5)].map(o => o.clone().add(from));
    for (let i = 0; i < 3; i++) pts.push(...c[i].toArray(), ...c[(i + 1) % 3].toArray(), ...to.toArray());
  };
  for (let i = 0; i < 15; i++) {
    const t = i * 2.4 + rnd(), r = 0.25 + rnd() * 0.5, h = 0.45 + rnd() * 0.55;
    a.set(Math.cos(t) * 0.05, -0.05, Math.sin(t) * 0.05); b.set(Math.cos(t) * r, h, Math.sin(t) * r); twig(a, b, 0.022);
    for (let k = 0; k < 3; k++) { const m = a.clone().lerp(b, 0.4 + k * 0.17), u = t + (k - 1) * 1.1; twig(m, m.clone().add(new THREE.Vector3(Math.cos(u) * 0.22, 0.12 + rnd() * 0.15, Math.sin(u) * 0.22)), 0.011); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.computeVertexNormals();
  const m = mat('#7a5a3e', { side: THREE.DoubleSide });
  m.onBeforeCompile = sh => {
    sh.uniforms.time = windTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float time;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec2 o=instanceMatrix[3].xz; transformed.xz+=position.y*position.y*(.07+.09*sin(time*2.3+o.x*.4+o.y*.3)+.03*sin(time*7.+o.x)); }`);
  };
  const bushes: Spot[] = [], pebbles: Spot[] = [];
  for (let n = 0; bushes.length < WORLD.bushes && n < 2000; n++) {
    const cx = -135 + rnd() * 270, cz = -120 + rnd() * 290;
    for (let i = 0; i < 1 + rnd() * 4; i++) {               // في جماعات صغيرة
      const x = cx + (rnd() - 0.5) * 9, z = cz + (rnd() - 0.5) * 9, k = 0.6 + rnd() * 0.9;
      if (Math.hypot(x - START.x, z - START.z) < 5 || colliders.some(c => Math.hypot(x - c.x, z - c.z) < c.r + 0.5)) continue;
      bushes.push({ x, y: heightAt(x, z), z, sx: k, sy: k, sz: k, ry: rnd() * 6 });
    }
  }
  for (let i = 0; i < WORLD.pebbles; i++) { const x = -135 + rnd() * 270, z = -130 + rnd() * 300, k = 0.03 + rnd() ** 3 * 0.16; pebbles.push({ x, y: heightAt(x, z) + k * 0.2, z, sx: k * 1.3, sy: k * 0.7, sz: k, ry: rnd() * 6 }); }
  instances(scene, g, m, bushes);
  instances(scene, new THREE.IcosahedronGeometry(1, 0), ROCK, pebbles);
}
const windTime = { value: 0 }, SUN = new THREE.Vector3(-0.42, 0.03, -0.9).normalize();

function sky(scene: THREE.Scene, renderer: THREE.WebGLRenderer, now: Blend) {
  const dome = new THREE.Mesh(new THREE.SphereGeometry(600, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: now.top }, mid: { value: now.mid }, low: { value: now.low }, sun: { value: now.glow }, under: { value: now.ground } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 top,mid,low,sun,under;varying vec3 d;void main(){vec3 n=normalize(d);float h=max(n.y,0.);
      vec3 c=mix(low,mid,smoothstep(.0,.26,h));c=mix(c,top,smoothstep(.16,.7,h));c=mix(c,under,smoothstep(-.01,-.14,n.y));
      float a=max(dot(n,normalize(vec3(-.42,.03,-.9))),0.);c=mix(c,sun,pow(a,7.)*.75*(1.-smoothstep(.0,.42,h)));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` }));
  dome.renderOrder = -3; dome.frustumCulled = false;
  const gen = new THREE.PMREMGenerator(renderer), only = new THREE.Scene(); only.add(dome);
  scene.environment = gen.fromScene(only, 0, 0.1, 1000).texture; gen.dispose();   // ما ينعكس على النحاس
  const pts: number[] = [];
  for (let i = 0; i < 420; i++) {
    const a = rnd() * 6.283, y = 0.28 + rnd() * 0.72, r = Math.sqrt(1 - y * y);
    pts.push(Math.cos(a) * r * 560, y * 560, Math.sin(a) * r * 560);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#f3e3d6', size: 1.7, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.75, depthWrite: false }));
  stars.renderOrder = -2; dome.add(stars);
  scene.add(dome);
  return { dome, stars, drift: makeClouds(renderer, dome, SUN, now) };
}

export function makeWorld(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  const night = makeNight(), now = night.now;
  const fog = scene.fog = new THREE.Fog('#b0716a', 60, 390);
  scene.add(makeTerrain());
  const lab = makeLab(scene);
  city(scene);
  horseman(scene, -14, 62);
  const watch = pillar(scene, -52, -8);
  scatter(scene);
  plants(scene);
  const { dome, stars, drift } = sky(scene, renderer, now), particles = makeParticles(scene, renderer, now.dust);

  const fill = new THREE.HemisphereLight(); scene.add(fill);
  const sun = new THREE.DirectionalLight(), dir = new THREE.Vector3(-0.62, 0.42, -0.66);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 190 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06;
  scene.add(sun, sun.target);

  function setTime(t: number) {
    night.set(t);
    fog.color.copy(now.fog); stars.material.opacity = now.stars; stars.visible = now.stars > 0.01;
    fill.color.copy(now.skyFill); fill.groundColor.copy(now.groundFill); fill.intensity = now.fill;
    sun.color.copy(now.sun); sun.intensity = now.sunPower; scene.environmentIntensity = now.reflect;
  }
  setTime(0);
  function update(time: number, dt: number, p: THREE.Vector3, camera: THREE.PerspectiveCamera) {
    windTime.value = time;
    watch(p, dt); drift(time); particles.update(time, p, camera);
    dome.position.copy(camera.position);
    sun.target.position.copy(p); sun.position.copy(p).addScaledVector(dir, 90);
  }
  return { update, setTime, lab, step: particles.step };
}
