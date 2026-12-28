// الواجهة: القائمة والجملة العابرة وزر التحكم.
import { TEXT } from '../../config/texts';

export const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export function fail(message: string) {
  el('start').hidden = true; el('intro').hidden = false; el('intro').textContent = message;
}

export function makeUI(on: { play(): void; pause(): void; dev(): void }) {
  const menu = el('menu'), start = el<HTMLButtonElement>('start'), help = el<HTMLButtonElement>('help'), line = el('caption'), pad = el('pad');
  let playing = false, begun = false, held = 0, wasHeld = false;

  function play() { playing = begun = true; menu.hidden = true; help.hidden = pad.hidden = false; (document.activeElement as HTMLElement | null)?.blur(); on.play(); }
  function pause() {
    playing = false; on.pause();
    menu.hidden = false; help.hidden = pad.hidden = true; line.classList.remove('on');
    el('intro').hidden = true; start.textContent = TEXT.resume; start.focus();
  }
  start.onclick = play;
  // ضغطة مطولة على زر التحكم تفتح لوحة المطور على الهاتف
  help.onpointerdown = () => { wasHeld = false; held = window.setTimeout(() => { wasHeld = true; on.dev(); }, 1200); };
  help.onpointerup = help.onpointerleave = help.onpointercancel = () => clearTimeout(held);
  help.oncontextmenu = e => e.preventDefault();
  help.onclick = () => { if (wasHeld) wasHeld = false; else pause(); };
  addEventListener('keydown', e => {
    if (e.code === 'Escape' && begun) { if (playing) pause(); else play(); }
    if (e.code === 'Backquote' && !e.repeat) { e.preventDefault(); on.dev(); }
  });
  start.disabled = false; start.textContent = TEXT.start;

  return {
    get playing() { return playing; }, get begun() { return begun; },
    caption(text: string | null) { if (text) line.textContent = text; line.classList.toggle('on', !!text); },
  };
}
