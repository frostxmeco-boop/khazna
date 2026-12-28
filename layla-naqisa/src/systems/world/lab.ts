// ساحة الاختبار: درج ومنحدرات وممر منخفض وحواف وفجوة وممر متعرج.
// قائمة واحدة من الكتل يستعملها الرسم والفيزياء معاً. المواضع نسبة إلى وسط الساحة وأرضها.
import * as THREE from 'three';
import { LAB } from '../../config/world';
import { heightAt } from './terrain';

export interface Block { x: number; y: number; z: number; w: number; h: number; d: number; rx: number; color: string }
export const BLOCKS: Block[] = [];
const PLAIN = '#8d7468', EDGE = '#a98a72', TALL = '#5d5560';

// كتلة قاعدتها على الارتفاع y، تمتد من z0 إلى z1
const block = (x: number, w: number, z0: number, z1: number, h: number, color = PLAIN, y = 0) =>
  BLOCKS.push({ x, y: y + h / 2, z: (z0 + z1) / 2, w, h, d: Math.abs(z1 - z0), rx: 0, color });
// منحدر يبدأ من (top, h) وينزل نحو side، ويغوص طرفه في الأرض
function ramp(x: number, w: number, top: number, h: number, degrees: number, side: 1 | -1) {
  const a = degrees * Math.PI / 180, thick = 0.4, bury = 0.4, d = h / Math.sin(a) + bury;
  BLOCKS.push({ x, w, h: thick, d, rx: a * side, color: EDGE,
    y: h - Math.sin(a) * d / 2 - Math.cos(a) * thick / 2, z: top + side * (Math.cos(a) * d / 2 - Math.sin(a) * thick / 2) });
}

// 1. درج، ثم منصة، ثم منحدر نازل
for (let i = 0; i < 8; i++) block(-13, 3, 7 - i * 0.36, 7 - 8 * 0.36, 0.2 * (i + 1), i % 2 ? PLAIN : EDGE);
block(-13, 3, 7 - 8 * 0.36, 1, 1.6); ramp(-13, 3, 1, 1.6, 25, -1);
// 2. منحدر خفيف ثم أشد
ramp(-8.7, 3, 3, 1.2, 15, 1); block(-8.7, 3, 3, 1, 1.2); ramp(-8.7, 3, 1, 1.2, 32, -1);
// 3. منحدر حاد ينتهي بهبوط مترين
ramp(-4.6, 3, 3, 2, 42, 1); block(-4.6, 3, 3, -1, 2);
// 4. ممر منخفض لا يُعبر إلا منحنياً
block(-1.05, 0.4, 5, 0, 1.36, TALL); block(1.05, 0.4, 5, 0, 1.36, TALL); block(0, 2.5, 5, 0, 0.5, EDGE, 1.36);
// 5. حواف: 0.5 و1 و1.5 تُتسلق، و2.4 لا تُتسلق
block(4.6, 3, 9, 7.2, 0.5, EDGE); block(4.6, 3, 5, 3.2, 1, EDGE); block(4.6, 3, 1, -0.8, 1.5, EDGE); block(4.6, 3, -4, -5.5, 2.4, TALL);
// 6. منصتان بينهما فجوة
block(8.7, 2.6, 8, 3, 1, EDGE); block(8.7, 2.6, 0.8, -4, 1, EDGE);
// 7. ممر متعرج بين جدران عالية
block(11.4, 0.3, 7, -5, 3, TALL); block(14, 0.3, 7, -5, 3, TALL);
block(12.1, 1.2, 4.2, 3.9, 3, TALL); block(13.3, 1.2, 1.2, 0.9, 3, TALL); block(12.1, 1.2, -1.8, -2.1, 3, TALL);

export function makeLab(scene: THREE.Scene) {
  const g = new THREE.Group();
  g.position.set(LAB.x, heightAt(LAB.x, LAB.z), LAB.z);
  const grid = new THREE.GridHelper(34, 34, '#f6e6d2', '#6b4a42'); grid.position.y = 0.02; g.add(grid);
  const mats = new Map<string, THREE.Material>();
  for (const b of BLOCKS) {
    if (!mats.has(b.color)) mats.set(b.color, new THREE.MeshLambertMaterial({ color: b.color }));
    const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mats.get(b.color));
    m.position.set(b.x, b.y, b.z); m.rotation.x = b.rx; m.castShadow = m.receiveShadow = true; g.add(m);
  }
  g.visible = false; scene.add(g);
  return g;
}
