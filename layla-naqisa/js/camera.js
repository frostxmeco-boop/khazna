// كاميرا خلف الكتف: يديرها اللاعب، وتلحق به بهدوء إن تركها، ولا تدخل في الرمل أو الصخر.
import * as THREE from 'three';
import { heightAt } from './terrain.js';
import { colliders, WALL_Z } from './world.js';

export function makeCamera(player) {
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 1200);
  const rig = { camera, yaw: 0, pitch: 0.16 }, focus = new THREE.Vector3(), dir = new THREE.Vector3(), p = new THREE.Vector3();
  let want = 5.2, dist = 5.2, rest = 9, side = 0.62;
  focus.copy(player.pos);

  const blocked = v => {
    if (v.y < heightAt(v.x, v.z) + 0.35 || v.z < WALL_Z + 4.6) return true;
    for (const c of colliders) if (v.y < c.top + 0.2 && (v.x - c.x) ** 2 + (v.z - c.z) ** 2 < (c.r + 0.25) ** 2) return true;
    return false;
  };

  rig.resize = (w, h) => { camera.aspect = w / h; camera.fov = w < h ? 68 : 55; camera.updateProjectionMatrix(); };
  rig.update = (dt, input) => {
    if (input.lookX || input.lookY) rest = 0; else rest += dt;
    rig.yaw -= input.lookX; rig.pitch = Math.max(-0.38, Math.min(1.15, rig.pitch + input.lookY));
    want = Math.max(2.6, Math.min(9, want * (1 + input.zoom)));
    input.lookX = input.lookY = input.zoom = 0;
    if (rest > 1.2 && player.speed > 0.5) rig.yaw += Math.sin(player.facing + Math.PI - rig.yaw) * dt * 0.75;

    p.copy(player.pos); p.y += 1.5;
    focus.lerp(p, 1 - Math.exp(-dt * 12));
    dir.set(Math.sin(rig.yaw) * Math.cos(rig.pitch), Math.sin(rig.pitch), Math.cos(rig.yaw) * Math.cos(rig.pitch));
    let free = want;
    for (let d = 0.5; d <= want; d += 0.2) if (blocked(p.copy(focus).addScaledVector(dir, d))) { free = Math.max(0.7, d - 0.25); break; }
    side += ((free > 2 ? 0.62 : 0) - side) * (1 - Math.exp(-dt * 5));           // يونس إلى اليسار قليلاً كي لا يحجب ما أمامه
    dist = free < dist ? free : dist + (free - dist) * (1 - Math.exp(-dt * 4));   // اقتراب فوري، وابتعاد متدرج
    camera.position.copy(focus).addScaledVector(dir, dist);
    camera.lookAt(focus);
    p.copy(camera.position); camera.translateX(side);
    if (blocked(camera.position)) camera.position.copy(p);
  };
  rig.snap = () => { focus.copy(player.pos); focus.y += 1.5; dist = want; };
  rig.snap();
  return rig;
}
