// عباءة يونس: قماش بنقاط متصلة (Verlet) مثبّت عند الكتفين، تحركه الجاذبية والريح والركض.
import * as THREE from 'three';
import { heightAt } from '../world/terrain';

const C = 9, R = 10, LEN = 1.06, STEP = 1 / 60;

export function makeCloth(scene: THREE.Scene, material: THREE.Material) {
  const n = C * R, rest: THREE.Vector3[] = [], pos = new Float32Array(n * 3), old = new Float32Array(n * 3), links: number[][] = [], idx: number[] = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const f = r / (R - 1), a = (c / (C - 1) - 0.5) * (2.7 - f * 0.4), w = 0.27 + f * 0.2, d = 0.2 + f * 0.16;
    rest.push(new THREE.Vector3(Math.sin(a) * w, 0.485 - f * LEN - Math.abs(Math.sin(a)) * 0.05 * (1 - f), -Math.cos(a) * d));
    const i = r * C + c;
    if (c) links.push([i, i - 1]);
    if (r) { links.push([i, i - C]); if (c) links.push([i, i - C - 1]); if (c < C - 1) links.push([i, i - C + 1]); }
    if (r > 1) links.push([i, i - 2 * C]);
    if (r && c) idx.push(i - C - 1, i - 1, i - C, i - C, i - 1, i);
  }
  for (const l of links) l.push(rest[l[0]].distanceTo(rest[l[1]]));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
  const mesh = new THREE.Mesh(g, material); mesh.castShadow = true; mesh.frustumCulled = false; scene.add(mesh);

  const v = new THREE.Vector3(), last = new THREE.Vector3(1e9, 0, 0); let left = 0, clock = 0;

  // anchor: مفصل الجذع بعد تحديث مصفوفته، lean: ميل الجسم إلى الأمام، squat: كم نزل الورك، floor: ما يقف عليه إن كان أعلى من الرمل
  const top = new Float32Array(C * 3), from = new Float32Array(C * 3), p = new THREE.Vector3(), p0 = new THREE.Vector3();
  return { mesh, update };
  function update(dt: number, anchor: THREE.Matrix4, at: THREE.Vector3, facing: number, lean: number, squat: number, floor: number) {
    if (last.distanceTo(at) > 2) { rest.forEach((q, i) => { v.copy(q).applyMatrix4(anchor); v.toArray(pos, i * 3); v.toArray(old, i * 3); }); left = 0; p0.copy(at); from.set(pos.subarray(0, C * 3)); }
    last.copy(at);
    for (let c = 0; c < C; c++) v.copy(rest[c]).applyMatrix4(anchor).toArray(top, c * 3);
    const cs = Math.cos(facing), sn = Math.sin(facing);
    left = Math.min(left + dt, 0.1);
    const steps = Math.floor(left / STEP); left -= steps * STEP;
    for (let s = 1; s <= steps; s++) {
      const k0 = s / steps; p.lerpVectors(p0, at, k0);        // الكتفان ينتقلان بالتدريج بين الخطوات، لا دفعة واحدة
      clock += STEP;
      const gust = 1.1 + 0.8 * Math.sin(clock * 0.9) + 0.5 * Math.sin(clock * 2.7);
      for (let i = C; i < n; i++) {
        const k = i * 3, flutter = 0.7 * Math.sin(clock * 7 + (i % C) * 0.9 + i * 0.13);
        for (let a = 0; a < 3; a++) {
          const vel = (pos[k + a] - old[k + a]) / STEP, air = a === 0 ? gust * 0.95 + flutter * cs * 0.6 : a === 2 ? gust * 0.32 - flutter * sn * 0.6 : 0;
          old[k + a] = pos[k + a];
          pos[k + a] += (vel + ((air - vel) * 1.5 - (a === 1 ? 9.8 : 0)) * STEP) * STEP;
        }
      }
      for (let c = 0; c < C * 3; c++) pos[c] = from[c] + (top[c] - from[c]) * k0;
      for (let it = 0; it < 7; it++) {
        for (const [i, j, len] of links) {
          const a = i * 3, b = j * 3, dx = pos[a] - pos[b], dy = pos[a + 1] - pos[b + 1], dz = pos[a + 2] - pos[b + 2], d = Math.hypot(dx, dy, dz) || 1e-6;
          const wi = i < C ? 0 : 1, wj = j < C ? 0 : 1; if (!(wi + wj)) continue;
          const s = (d - len) / d / (wi + wj);
          pos[a] -= dx * s * wi; pos[a + 1] -= dy * s * wi; pos[a + 2] -= dz * s * wi;
          pos[b] += dx * s * wj; pos[b + 1] += dy * s * wj; pos[b + 2] += dz * s * wj;
        }
        for (let i = C; i < n; i++) {                       // لا يخترق القماش الجسد ولا الرمل
          const k = i * 3, wx = pos[k] - p.x, wz = pos[k + 2] - p.z, y = pos[k + 1] - p.y;
          const f = Math.min(1, Math.max(0, (1.45 - y) / 1)), rx = 0.27 + f * 0.17, rz = 0.18 + f * 0.15, shift = Math.max(0, y - 0.95 + squat) * lean;
          const lx = wx * cs - wz * sn, lz = wx * sn + wz * cs - shift, q = Math.hypot(lx / rx, lz / rz);
          if (q < 1 && q > 1e-4) { const nx = lx / q, nz = lz / q + shift; pos[k] = p.x + nx * cs + nz * sn; pos[k + 2] = p.z - nx * sn + nz * cs; }
          if (it === 6) { const h = Math.max(floor, heightAt(pos[k], pos[k + 2])) + 0.04; if (pos[k + 1] < h) pos[k + 1] = h; }
        }
      }
    }
    if (steps) { p0.copy(at); from.set(top); }
    pos.set(top);
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  }
}
