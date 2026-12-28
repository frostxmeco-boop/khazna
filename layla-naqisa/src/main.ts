import './style.css';
import * as THREE from 'three';
import { FixedClock, startLoop, type Stats } from './core/loop';
import { NIGHT } from './config/night';
import { PHYSICS, type PropKind } from './config/physics';
import { TEXT } from './config/texts';
import { LAB, START } from './config/world';
import { makeCamera } from './systems/player/camera';
import { makeInput } from './systems/player/input';
import { makePlayer } from './systems/player';
import { makePhysics } from './systems/physics';
import { keep, restore, type Snapshot } from './systems/save';
import { makeStory } from './systems/story';
import { el, fail, makeUI } from './systems/ui';
import { makeDev } from './systems/ui/dev';
import { heightAt } from './systems/world/terrain';
import { colliders, makeWorld } from './systems/world';

async function boot(saved: Snapshot | null) {
  const canvas = el<HTMLCanvasElement>('view');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  const world = makeWorld(scene, renderer);
  // يونس يتحرك بمحرك الفيزياء، فلا تبدأ اللعبة قبل تحميله
  const loaded = await makePhysics(scene, colliders).catch(e => { console.error(e); fail(TEXT.noPhysics); return null; });
  if (!loaded) return;
  const physics = loaded;
  const player = makePlayer(scene, physics.character, world.step), rig = makeCamera(player, physics.character), input = makeInput(canvas, el('stick'), el('pad'));

  // تخفيض الدقة تلقائياً إن ثقل الرسم على الجهاز
  let ratio = Math.min(devicePixelRatio || 1, 1.75);
  function resize() { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); rig.resize(innerWidth, innerHeight); }
  addEventListener('resize', resize); resize();

  let night = saved?.time ?? NIGHT.start;
  const setNight = (t: number) => { night = t; world.setTime(t); };
  setNight(night);
  if (saved) { player.place(saved.x, saved.z, saved.facing); rig.yaw = saved.yaw; rig.snap(); }
  keep(() => ({ x: player.pos.x, z: player.pos.z, facing: player.facing, yaw: rig.yaw, time: night }));

  const ui = makeUI({
    play() { input.active = true; canvas.focus(); },
    pause() { input.active = false; input.reset(); },
    dev() { dev.toggle(); },
  });
  const story = makeStory(player, ui.caption);

  const stats: Stats = { fps: 0, worst: 0, steps: 0, dropped: 0 };
  const go = (x: number, z: number, lab: boolean) => { world.lab.visible = lab; physics.setLab(lab); player.place(x, z, Math.PI); rig.yaw = 0; rig.snap(); };
  const dev = makeDev({
    read: () => [
      ['الإطارات', `${stats.fps.toFixed(0)} في الثانية`],
      ['أبطأ إطار', `${stats.worst.toFixed(0)} مللي ثانية`],
      ['الرسم', `${frameInfo.calls} رسمة، ${(frameInfo.triangles / 1000).toFixed(0)} ألف مثلث`],
      ['الدقة', `×${ratio.toFixed(2)}`],
      ['خطوات الفيزياء', `${stats.steps} في الثانية، ${physics.stats.ms.toFixed(2)} مللي ثانية`],
      ['مجسمات', String(physics.items.length)],
      ['الموضع', `${player.pos.x.toFixed(1)} ، ${player.pos.y.toFixed(1)} ، ${player.pos.z.toFixed(1)}`],
      ['الحركة', player.mode],
      ['السرعة', `${player.speed.toFixed(1)} م/ث`],
    ],
    time: { get: () => night, set: setNight },
    cap: n => { loop.cap = n; slow = count = 0; },
    drop,
    clear: () => physics.clear(),
    lab: () => go(LAB.x, LAB.z + LAB.radius - 5, true),
    home: () => go(START.x, START.z, false),
  });

  let dropped = 0;
  function drop(kind: PropKind) {
    const k = dropped++, side = ((k % 5) - 2) * 0.55, s = Math.sin(rig.yaw), c = Math.cos(rig.yaw);   // أمام الكاميرا، على بعد خمسة أمتار
    const x = player.pos.x - s * 5 + c * side, z = player.pos.z - c * 5 - s * side;
    physics.drop(kind, new THREE.Vector3(x, Math.max(heightAt(x, z), player.pos.y) + 4, z), 1 + (k % 3));
  }

  const clock = new FixedClock(1 / PHYSICS.rate, PHYSICS.maxSteps);
  const dir = new THREE.Vector3(), frameInfo = { calls: 0, triangles: 0 };
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let time = 0, slow = 0, count = 0, stepsNow = 0, since = 0;

  const loop = startLoop(raw => {
    if (!loop.cap) { slow += raw; if (++count === 60) { if (slow / 60 > 0.028 && ratio > 0.8) { ratio = Math.max(0.8, ratio * 0.8); resize(); } slow = count = 0; } }
    const live = ui.playing || !ui.begun, dt = live ? raw : 0;
    if (ui.playing) input.poll(dt);
    const s = Math.sin(rig.yaw), c = Math.cos(rig.yaw);
    dir.set(c * input.x - s * input.y, 0, -s * input.x - c * input.y);
    if (!ui.playing) { dir.set(0, 0, 0); input.used(); }

    const alpha = clock.advance(dt, step => {
      physics.fixedUpdate();                       // أولاً، فتسأل حركة يونس عن مواضع محدّثة
      player.fixedUpdate(step, { dir, run: input.run, jump: input.jump, dodge: input.dodge, crouch: input.crouch }); input.used(); stepsNow++;
    });
    since += raw; if (since >= 1) { stats.steps = Math.round(stepsNow / since); stepsNow = since = 0; }

    if (live && (ui.begun || !still)) time += dt;
    if (live) player.render(dt, alpha);
    physics.render(alpha);
    if (ui.playing) story.update(time);
    rig.update(raw, input);
    world.update(time, dt, player.view, rig.camera);
    renderer.render(scene, rig.camera);
    frameInfo.calls = renderer.info.render.calls; frameInfo.triangles = renderer.info.render.triangles;
    dev.update(performance.now());
  }, stats);

  // للاختبار من وحدة تحكم المتصفح
  Object.assign(window, { layla: { player, rig, renderer, scene, stats, loop, clock, setNight, drop, go, physics, heightAt } });
}

restore(saved => {
  boot(saved).catch(e => { console.error(e); fail(TEXT.noGraphics); });
});
