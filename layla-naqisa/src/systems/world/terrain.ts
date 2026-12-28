// أرض الصحراء: شبكة ارتفاعات واحدة يستعملها الرسم والمشي معاً، فلا تغوص القدم ولا تطفو.
import * as THREE from 'three';
import { LAB } from '../../config/world';

export const SIZE = 520, SEG = 150;
const CELL = SIZE / SEG, N = SEG + 1;
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// كثبان لها ظهر حاد: |sin| مقلوبة تعطي حافة الكثيب.
const ridge = (v: number) => 1 - Math.abs(Math.sin(v));

// ضجيج تراكمي يزيح سطح الأرض فلا يتكرر شكل الكثبان
const hash = (i: number, j: number) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x: number, z: number) {
  const i = Math.floor(x), j = Math.floor(z), f = smooth(0, 1, x - i), g = smooth(0, 1, z - j);
  return (hash(i, j) * (1 - f) + hash(i + 1, j) * f) * (1 - g) + (hash(i, j + 1) * (1 - f) + hash(i + 1, j + 1) * f) * g;
}
const fbm = (x: number, z: number) => noise(x, z) * 0.55 + noise(x * 2.1 + 7, z * 2.1) * 0.28 + noise(x * 4.3, z * 4.3 + 3) * 0.17;

function dunes(x: number, z: number) {
  const bend = (fbm(x * 0.016 + 5, z * 0.016) - 0.5) * 34, wx = x + bend + 14 * Math.sin(z * 0.021), wz = z + bend * 0.6 + 12 * Math.sin(x * 0.017);
  let h = 7.5 * ridge(wx * 0.024 + wz * 0.011 + 0.9) ** 1.6
        + 4.5 * ridge(wz * 0.031 - wx * 0.013 + 0.4) ** 1.5
        + 3.4 * (fbm(x * 0.045, z * 0.045) - 0.3);
  const road = 18 * Math.sin(z * 0.022);                       // درب منخفض يتلوى نحو المدينة
  h *= 0.22 + 0.78 * smooth(8, 48, Math.abs(x - road));
  h *= smooth(-128, -70, z);                                  // سهل منبسط أمام السور
  return h + 9 * smooth(105, 190, Math.abs(x)) + 8 * smooth(165, 235, z);
}

// رقعة مستوية للأرض التجريبية
const labLevel = dunes(LAB.x, LAB.z);
function shape(x: number, z: number) {
  const k = smooth(LAB.radius, LAB.radius + LAB.blend, Math.hypot(x - LAB.x, z - LAB.z));
  return labLevel + (dunes(x, z) - labLevel) * k;
}

const H = new Float32Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = shape(i * CELL - SIZE / 2, j * CELL - SIZE / 2);

export const heights: Readonly<Float32Array> = H;

// يطابق تقسيم PlaneGeometry للمثلثات.
export function heightAt(x: number, z: number) {
  const u = Math.min(SEG - 0.001, Math.max(0, (x + SIZE / 2) / CELL)), v = Math.min(SEG - 0.001, Math.max(0, (z + SIZE / 2) / CELL));
  const i = u | 0, j = v | 0, fx = u - i, fz = v - j;
  const a = H[j * N + i], b = H[(j + 1) * N + i], c = H[(j + 1) * N + i + 1], d = H[j * N + i + 1];
  return fx + fz <= 1 ? a + fx * (d - a) + fz * (b - a) : c + (1 - fx) * (b - c) + (1 - fz) * (d - c);
}

export function normalAt(x: number, z: number, out: THREE.Vector3) {
  const e = 0.6;
  return out.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize();
}

// الارتفاعات نفسها في كرت الشاشة، كي يلامس الغبار الأرض
export const heightMap = new THREE.DataTexture(H, N, N, THREE.RedFormat, THREE.FloatType);
heightMap.needsUpdate = true;
export const HEIGHT_GLSL = `uniform highp sampler2D hmap;
float ground(vec2 p){vec2 u=clamp((p+${(SIZE / 2).toFixed(1)})/${CELL.toFixed(6)},0.,${SEG - 1}.);ivec2 i=ivec2(u);vec2 f=u-vec2(i);
  return mix(mix(texelFetch(hmap,i,0).r,texelFetch(hmap,i+ivec2(1,0),0).r,f.x),mix(texelFetch(hmap,i+ivec2(0,1),0).r,texelFetch(hmap,i+ivec2(1,1),0).r,f.x),f.y);}`;

// تموّجات الريح على الرمل القريب: تُحسب في الإضاءة دون زيادة المثلثات
function ripples(shader: THREE.WebGLProgramParametersWithUniforms) {
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nwp=position;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 wp;
    float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
    float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    { float far=length(vViewPosition),fade=1.-smoothstep(9.,34.,far);
      if(fade>0.){
        vec2 q=wp.xz,w=vec2(.92,.39);
        float ph=dot(q,w)*19.+n2(q*.55)*13.+n2(q*1.9)*3.5,amp=.34*smoothstep(.22,.62,n2(q*.21+9.));
        float wave=cos(ph)+.35*cos(ph*2.+.6);
        normal=normalize(normal-mat3(viewMatrix)*vec3(w.x,0.,w.y)*wave*amp*fade);
        diffuseColor.rgb*=1.+(n2(q*46.)-.5)*.16*fade;
      } }`);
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
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  material.onBeforeCompile = ripples;
  const m = new THREE.Mesh(g, material);
  m.receiveShadow = true;
  return m;
}
