// كاميرا خلف الكتف: يديرها اللاعب، وتلحق به بهدوء إن تركها، ولا تخترق رملاً ولا جداراً.
import * as THREE from 'three';
import { CAMERA } from '../../config/camera';
import type { Character } from '../physics/character';
import type { Input } from './input';
import type { Player } from './index';

export function makeCamera(player: Player, body: Character) {
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 1200);
  const focus = new THREE.Vector3(), from = new THREE.Vector3(), arm = new THREE.Vector3(), p = new THREE.Vector3();
  let want = CAMERA.distance, dist = want, rest = 9;

  const rig = { camera, yaw: 0, pitch: 0.16, resize, update, snap };
  function resize(w: number, h: number) { camera.aspect = w / h; camera.fov = w < h ? 68 : 55; camera.updateProjectionMatrix(); }
  function update(dt: number, input: Input) {
    if (input.lookX || input.lookY) rest = 0; else rest += dt;
    rig.yaw -= input.lookX; rig.pitch = Math.max(CAMERA.pitchMin, Math.min(CAMERA.pitchMax, rig.pitch + input.lookY));
    want = Math.max(CAMERA.min, Math.min(CAMERA.max, want * (1 + input.zoom)));
    input.lookX = input.lookY = input.zoom = 0;
    if (rest > CAMERA.followDelay && player.speed > 0.5) rig.yaw += Math.sin(player.facing + Math.PI - rig.yaw) * dt * CAMERA.followSpeed;

    head(p); focus.lerp(p, 1 - Math.exp(-dt * 12));
    // نقطة النظر تتأخر عن يونس قليلاً: إن حال بينهما جدار رجعت إليه
    arm.subVectors(focus, p); const lag = arm.length();
    if (lag > 0.01) from.copy(p).addScaledVector(arm.divideScalar(lag), body.sweep(p, arm, lag, CAMERA.radius)); else from.copy(p);

    // ذراع واحدة من الرأس إلى خلف الكتف، فما لم تعترضها الجدران بقيت الكاميرا في مكان مكشوف
    camera.rotation.set(-rig.pitch, rig.yaw, 0, 'YXZ');
    arm.set(CAMERA.shoulder / want, 0, 1).applyQuaternion(camera.quaternion);
    const k = arm.length(), free = Math.max(0.05, body.sweep(from, arm.divideScalar(k), want * k, CAMERA.radius) / k);
    dist = free < dist ? free : dist + (free - dist) * (1 - Math.exp(-dt * 4));   // اقتراب فوري، وابتعاد متدرج
    camera.position.copy(from).addScaledVector(arm, dist * k);
    player.show(dist > CAMERA.hide);
  }
  const head = (v: THREE.Vector3) => { v.copy(player.view); v.y += CAMERA.height + (CAMERA.low - CAMERA.height) * player.squat; };
  function snap() { head(focus); dist = want; }
  rig.snap();
  return rig;
}
