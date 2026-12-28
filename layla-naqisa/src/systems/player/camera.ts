// كاميرا خلف الكتف: يديرها اللاعب، وتلحق به بهدوء إن تركها، ولا تدخل في الرمل أو الصخر.
import * as THREE from 'three';
import { CAMERA } from '../../config/camera';
import { WALL_Z } from '../../config/world';
import { colliders } from '../world';
import { heightAt } from '../world/terrain';
import type { Input } from './input';
import type { Player } from './index';

export function makeCamera(player: Player) {
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 1200);
  const focus = new THREE.Vector3(), dir = new THREE.Vector3(), p = new THREE.Vector3();
  let want = CAMERA.distance, dist = want, rest = 9, side = CAMERA.shoulder;
  
  const blocked = (v: THREE.Vector3) => {
    if (v.y < heightAt(v.x, v.z) + 0.35 || v.z < WALL_Z + 4.6) return true;
    for (const c of colliders) if (v.y < c.top + 0.2 && (v.x - c.x) ** 2 + (v.z - c.z) ** 2 < (c.r + 0.25) ** 2) return true;
    return false;
  };

  const rig = { camera, yaw: 0, pitch: 0.16, resize, update, snap };
  function resize(w: number, h: number) { camera.aspect = w / h; camera.fov = w < h ? 68 : 55; camera.updateProjectionMatrix(); }
  function update(dt: number, input: Input) {
    if (input.lookX || input.lookY) rest = 0; else rest += dt;
    rig.yaw -= input.lookX; rig.pitch = Math.max(CAMERA.pitchMin, Math.min(CAMERA.pitchMax, rig.pitch + input.lookY));
    want = Math.max(CAMERA.min, Math.min(CAMERA.max, want * (1 + input.zoom)));
    input.lookX = input.lookY = input.zoom = 0;
    if (rest > CAMERA.followDelay && player.speed > 0.5) rig.yaw += Math.sin(player.facing + Math.PI - rig.yaw) * dt * CAMERA.followSpeed;

    p.copy(player.view); p.y += CAMERA.height;
    focus.lerp(p, 1 - Math.exp(-dt * 12));
    dir.set(Math.sin(rig.yaw) * Math.cos(rig.pitch), Math.sin(rig.pitch), Math.cos(rig.yaw) * Math.cos(rig.pitch));
    let free = want;
    for (let d = 0.5; d <= want; d += 0.2) if (blocked(p.copy(focus).addScaledVector(dir, d))) { free = Math.max(0.7, d - 0.25); break; }
    side += ((free > 2 ? CAMERA.shoulder : 0) - side) * (1 - Math.exp(-dt * 5));           // يونس إلى اليسار قليلاً كي لا يحجب ما أمامه
    dist = free < dist ? free : dist + (free - dist) * (1 - Math.exp(-dt * 4));   // اقتراب فوري، وابتعاد متدرج
    camera.position.copy(focus).addScaledVector(dir, dist);
    camera.lookAt(focus);
    p.copy(camera.position); camera.translateX(side);
    if (blocked(camera.position)) camera.position.copy(p);
  }
  function snap() { focus.copy(player.view); focus.y += CAMERA.height; dist = want; }
  rig.snap();
  return rig;
}
