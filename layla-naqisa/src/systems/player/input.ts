// لوحة المفاتيح والفأرة واللمس. المفاتيح تُقرأ بموضعها (code) فتعمل واللوحة عربية.
import { CAMERA } from '../../config/camera';

export function makeInput(canvas: HTMLCanvasElement, stick: HTMLElement, pad: HTMLElement) {
  const keys = new Set<string>(), knob = stick.firstElementChild as HTMLElement, R = 60;
  const input = { x: 0, y: 0, run: false, lookX: 0, lookY: 0, zoom: 0, active: false, jump: false, dodge: false, crouch: false, reset, poll, used };
  let move: { id: number; x0: number; y0: number; x: number; y: number; run: boolean } | null = null; const looks = new Map<number, { x: number; y: number }>();
  const USED = /^(Key[WASDQE]|Arrow\w+|Shift\w+|Space)$/;
  // حركات تُضغط مرة: تبقى مطلوبة حتى تأخذها خطوة الحساب التالية
  type Act = 'jump' | 'dodge' | 'crouch'; const ACTS: Record<string, Act> = { Space: 'jump', KeyF: 'dodge', KeyC: 'crouch' };
  function used() { input.jump = input.dodge = input.crouch = false; }

  addEventListener('keydown', e => {
    if (!input.active || e.ctrlKey || e.metaKey || (e.target as HTMLElement).closest?.('#dev')) return;
    if (ACTS[e.code] && !e.repeat) input[ACTS[e.code]] = true;
    if (USED.test(e.code) || ACTS[e.code]) { keys.add(e.code); e.preventDefault(); }
  });
  for (const b of pad.querySelectorAll<HTMLElement>('[data-act]')) {
    b.addEventListener('pointerdown', e => { e.preventDefault(); if (input.active) { input[b.dataset.act as Act] = true; b.classList.add('on'); } });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => b.classList.remove('on'));
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  addEventListener('keyup', e => keys.delete(e.code));
  function reset() { used(); keys.clear(); looks.clear(); move = null; stick.hidden = true; canvas.style.cursor = 'grab'; }
  addEventListener('blur', reset);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (input.active) input.zoom += Math.sign(e.deltaY) * 0.09; }, { passive: false });

  canvas.addEventListener('pointerdown', e => {
    if (!input.active) return;
    canvas.setPointerCapture(e.pointerId);
    if (e.pointerType === 'touch' && !move && e.clientX < innerWidth * 0.45) {
      move = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0, run: false };
      stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; knob.style.transform = ''; stick.classList.remove('run'); stick.hidden = false;
    } else { looks.set(e.pointerId, { x: e.clientX, y: e.clientY }); canvas.style.cursor = 'grabbing'; }
  });
  canvas.addEventListener('pointermove', e => {
    if (move?.id === e.pointerId) {
      let x = (e.clientX - move.x0) / R, y = (e.clientY - move.y0) / R; const d = Math.hypot(x, y);
      if (d > 1) { x /= d; y /= d; }
      move.x = x; move.y = y; move.run = d > 0.95;
      knob.style.transform = `translate(${x * R}px,${y * R}px)`; stick.classList.toggle('run', move.run);
      return;
    }
    const p = looks.get(e.pointerId); if (!p) return;
    const span = () => { const [a, b] = [...looks.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    if (looks.size === 2) {
      const before = span(); p.x = e.clientX; p.y = e.clientY;
      input.zoom -= (span() - before) * 0.005;
    } else {
      const k = e.pointerType === 'touch' ? CAMERA.touch : CAMERA.mouse;
      input.lookX += (e.clientX - p.x) * k; input.lookY += (e.clientY - p.y) * k; p.x = e.clientX; p.y = e.clientY;
    }
  });
  const end = (e: PointerEvent) => {
    if (move?.id === e.pointerId) { move = null; stick.hidden = true; }
    looks.delete(e.pointerId); if (!looks.size) canvas.style.cursor = 'grab';
  };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);

  function poll(dt: number) {
    const on = (...c: string[]) => c.some(k => keys.has(k)) ? 1 : 0;
    let x = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), y = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown');
    const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; }
    input.run = !!on('ShiftLeft', 'ShiftRight');
    if (move) { const m = Math.hypot(move.x, move.y); if (m > 0.14) { x = move.x; y = -move.y; input.run = move.run; } }
    input.x = x; input.y = y;
    input.lookX += (on('KeyE') - on('KeyQ')) * dt * CAMERA.keys;
  }
  return input;
}
export type Input = ReturnType<typeof makeInput>;
