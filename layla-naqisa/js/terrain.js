// أرض الصحراء: شبكة ارتفاعات واحدة يستعملها الرسم والمشي معاً، فلا تغوص القدم ولا تطفو.
import * as THREE from 'three';

const SIZE = 520, SEG = 150, CELL = SIZE / SEG, N = SEG + 1;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// كثبان لها ظهر حاد: |sin| مقلوبة تعطي حافة الكثيب.
const ridge = v => 1 - Math.abs(Math.sin(v));

function shape(x, z) {
  const wx = x + 14 * Math.sin(z * 0.021), wz = z + 12 * Math.sin(x * 0.017);
  let h = 7.5 * ridge(wx * 0.024 + wz * 0.011 + 0.9) ** 1.6
        + 4.5 * ridge(wz * 0.031 - wx * 0.013 + 0.4) ** 1.5
        + 0.7 * Math.sin(x * 0.11 + 1) * Math.sin(z * 0.13);
  const road = 18 * Math.sin(z * 0.022);                       // درب منخفض يتلوى نحو المدينة
  h *= 0.22 + 0.78 * smooth(8, 48, Math.abs(x - road));
  h *= smooth(-128, -70, z);                                  // سهل منبسط أمام السور
  return h + 9 * smooth(105, 190, Math.abs(x)) + 8 * smooth(165, 235, z);
}

const H = new Float32Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = shape(i * CELL - SIZE / 2, j * CELL - SIZE / 2);

// يطابق تقسيم PlaneGeometry للمثلثات.
export function heightAt(x, z) {
  const u = Math.min(SEG - 0.001, Math.max(0, (x + SIZE / 2) / CELL)), v = Math.min(SEG - 0.001, Math.max(0, (z + SIZE / 2) / CELL));
  const i = u | 0, j = v | 0, fx = u - i, fz = v - j;
  const a = H[j * N + i], b = H[(j + 1) * N + i], c = H[(j + 1) * N + i + 1], d = H[j * N + i + 1];
  return fx + fz <= 1 ? a + fx * (d - a) + fz * (b - a) : c + (1 - fx) * (b - c) + (1 - fz) * (d - c);
}

export function normalAt(x, z, out) {
  const e = 0.6;
  return out.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize();
}

export function makeTerrain() {
  const g = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG).rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  const low = new THREE.Color('#a9745a'), high = new THREE.Color('#dba676'), c = new THREE.Color();
  for (let k = 0; k < p.count; k++) {
    p.setY(k, H[k]);
    c.copy(low).lerp(high, Math.min(1, H[k] / 11)).offsetHSL(0, 0, Math.sin(k * 12.9898) * 0.012);
    c.toArray(col, k * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  m.receiveShadow = true;
  return m;
}
