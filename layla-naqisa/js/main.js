import * as THREE from 'three';
import { makeWorld, PLACES, WALL_Z } from './world.js';
import { makePlayer } from './player.js';
import { makeCamera } from './camera.js';
import { makeInput } from './input.js';

const $ = id => document.getElementById(id);
const canvas = $('view'), menu = $('menu'), startBtn = $('start'), helpBtn = $('help'), caption = $('caption');
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

function boot(saved) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene(), world = makeWorld(scene, renderer), player = makePlayer(scene, world.step), rig = makeCamera(player), input = makeInput(canvas, $('stick'));

  // تخفيض الدقة تلقائياً إن ثقل الرسم على الجهاز
  let ratio = Math.min(devicePixelRatio || 1, 1.75);
  function resize() { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); rig.resize(innerWidth, innerHeight); }
  addEventListener('resize', resize); resize();

  if (saved?.x !== undefined) { player.place(saved.x, saved.z, saved.facing); rig.yaw = saved.yaw; rig.snap(); }
  self.claude?.hot?.snapshot?.(() => ({ x: player.pos.x, z: player.pos.z, facing: player.facing, yaw: rig.yaw }));

  let playing = false, begun = false;
  function play() {
    playing = input.active = begun = true; menu.hidden = true; helpBtn.hidden = false; canvas.focus();
  }
  function pause() {
    playing = input.active = false; input.reset(); menu.hidden = false; caption.classList.remove('on'); helpBtn.hidden = true;
    $('intro').hidden = true; startBtn.textContent = 'تابع السير'; startBtn.focus();
  }
  canvas.tabIndex = -1;
  startBtn.onclick = play; helpBtn.onclick = pause;
  addEventListener('keydown', e => { if (e.code === 'Escape' && begun) playing ? pause() : play(); });
  startBtn.disabled = false; startBtn.textContent = 'ابدأ السير';

  let hideAt = 0, edgeAt = -99; const seen = new Set();
  function say(text, t) { caption.textContent = text; caption.classList.add('on'); hideAt = t + 6; }
  function narrate(t) {
    for (const p of PLACES) {
      const d = p.wall ? player.pos.z - WALL_Z : Math.hypot(player.pos.x - p.x, player.pos.z - p.z);
      if (d < p.r && !seen.has(p)) { seen.add(p); say(p.text, t); }
    }
    if (player.edge && t - edgeAt > 12) { edgeAt = t; say('لا شيء هناك إلا الرمل.', t); }
    if (t > hideAt) caption.classList.remove('on');
  }

  const dir = new THREE.Vector3(); let last = 0, time = 0, slow = 0, count = 0;
  renderer.setAnimationLoop(ms => {
    const raw = (ms - last) / 1000; last = ms;
    const dt = Math.min(0.05, Math.max(0, raw));
    if (raw < 0.5) { slow += raw; if (++count === 60) { if (slow / 60 > 0.028 && ratio > 0.8) { ratio = Math.max(0.8, ratio * 0.8); resize(); } slow = count = 0; } }
    if (playing) {
      time += dt; input.poll(dt);
      const s = Math.sin(rig.yaw), c = Math.cos(rig.yaw);
      dir.set(c * input.x - s * input.y, 0, -s * input.x - c * input.y);
      player.update(dt, dir, input.run); narrate(time);
    } else if (!begun) {
      if (!still) time += dt;
      player.update(dt, dir.set(0, 0, 0), false);
    }
    rig.update(dt, input);
    world.update(time, dt, player.pos, rig.camera);
    renderer.render(scene, rig.camera);
  });
  self.layla = { player, rig, renderer };   // للاختبار من وحدة التحكم
}

const run = d => {
  try { boot(d); } catch (e) {
    console.error(e); startBtn.hidden = true; $('intro').textContent = 'تعذّر تشغيل الرسوم الثلاثية الأبعاد على هذا المتصفح. جرّب متصفحاً أحدث.';
  }
};
const hot = self.claude?.hot;
hot?.ready ? hot.ready(run) : run(hot?.data ?? {});
