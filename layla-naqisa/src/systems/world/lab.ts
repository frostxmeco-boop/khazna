// الأرض التجريبية: بلاطة مستوية ومنحدر، لاختبار سقوط المجسمات.
import * as THREE from 'three';
import { LAB } from '../../config/world';
import { heightAt } from './terrain';

export const RAMP = { x: LAB.x + 5, z: LAB.z - 4, w: 5, h: 0.5, d: 7, tilt: 0.42, lift: 1.25 };

export function makeLab(scene: THREE.Scene) {
  const g = new THREE.Group(), y = heightAt(LAB.x, LAB.z);
  const grid = new THREE.GridHelper(20, 20, '#f6e6d2', '#6b4a42');
  grid.position.set(LAB.x, y + 0.02, LAB.z);
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(RAMP.w, RAMP.h, RAMP.d), new THREE.MeshLambertMaterial({ color: '#8d7468' }));
  ramp.position.set(RAMP.x, y + RAMP.lift, RAMP.z); ramp.rotation.x = RAMP.tilt;
  ramp.castShadow = ramp.receiveShadow = true;
  g.add(grid, ramp); g.visible = false; scene.add(g);
  return g;
}
