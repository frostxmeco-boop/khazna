// لوحة المفاتيح والفأرة واللمس. المفاتيح تُقرأ بموضعها (code) فتعمل واللوحة عربية.
export function makeInput(canvas, stick) {
  const keys = new Set(), knob = stick.firstElementChild, R = 60;
  const input = { x: 0, y: 0, run: false, lookX: 0, lookY: 0, zoom: 0, active: false };
  let move = null; const looks = new Map();
  const USED = /^(Key[WASDQE]|Arrow\w+|Shift\w+)$/;

  addEventListener('keydown', e => { if (input.active && USED.test(e.code) && !e.ctrlKey && !e.metaKey) { keys.add(e.code); e.preventDefault(); } });
  addEventListener('keyup', e => keys.delete(e.code));
  input.reset = () => { keys.clear(); looks.clear(); move = null; stick.hidden = true; canvas.style.cursor = 'grab'; };
  addEventListener('blur', input.reset);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (input.active) input.zoom += Math.sign(e.deltaY) * 0.09; }, { passive: false });

  canvas.addEventListener('pointerdown', e => {
    if (!input.active) return;
    canvas.setPointerCapture(e.pointerId);
    if (e.pointerType === 'touch' && !move && e.clientX < innerWidth * 0.45) {
      move = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 };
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
      const k = e.pointerType === 'touch' ? 0.0068 : 0.0048;
      input.lookX += (e.clientX - p.x) * k; input.lookY += (e.clientY - p.y) * k; p.x = e.clientX; p.y = e.clientY;
    }
  });
  const end = e => {
    if (move?.id === e.pointerId) { move = null; stick.hidden = true; }
    looks.delete(e.pointerId); if (!looks.size) canvas.style.cursor = 'grab';
  };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);

  input.poll = dt => {
    const on = (...c) => c.some(k => keys.has(k)) ? 1 : 0;
    let x = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), y = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown');
    const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; }
    input.run = !!on('ShiftLeft', 'ShiftRight');
    if (move) { const m = Math.hypot(move.x, move.y); if (m > 0.14) { x = move.x; y = -move.y; input.run = move.run; } }
    input.x = x; input.y = y;
    input.lookX += (on('KeyE') - on('KeyQ')) * dt * 2.1;
  };
  return input;
}
