// لوحة المطور: مخفية، تُفتح بالمفتاح الذي فوق Tab، أو بضغطة مطولة على زر «التحكم».
import { NIGHT } from '../../config/night';
import { PLAYER } from '../../config/player';
import { PROPS, type PropKind } from '../../config/physics';
import { el } from './index';

export interface DevHooks {
  read(): [string, string][];
  time: { get(): number; set(t: number): void };
  cap(fps: number): void;
  drop(kind: PropKind): void;
  clear(): void;
  lab(): void;
  home(): void;
}
const TUNE: [keyof typeof PLAYER, string, number, number, number][] = [
  ['walk', 'سرعة المشي', 1, 5, 0.1], ['run', 'سرعة الركض', 3, 10, 0.1], ['accel', 'التسارع', 1, 20, 0.5], ['brake', 'التباطؤ', 1, 20, 0.5], ['turn', 'الالتفات', 2, 20, 0.5],
  ['crouch', 'سرعة الانحناء', 0.5, 3, 0.1], ['jump', 'ارتفاع القفزة', 0.3, 2, 0.05], ['gravity', 'الجاذبية', 6, 30, 0.5], ['airAccel', 'التحكم في الهواء', 0, 8, 0.25], ['dodgeSpeed', 'سرعة التفادي', 4, 14, 0.5]];

const moment = (t: number) => {
  const left = Math.round((1 - t) * NIGHT.minutes * 60);
  return `${t < 0.2 ? 'غروب' : t < 0.8 ? 'ليل' : 'فجر'}، بقي ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
};

export function makeDev(h: DevHooks) {
  const box = el('dev'), defaults = { ...PLAYER };
  let table: HTMLElement[] = [], last = 0;

  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, props: object, parent: HTMLElement): HTMLElementTagNameMap[K] => {
    const e = document.createElement(tag); Object.assign(e, props); parent.append(e); return e; };
  function slider(id: string, label: string, min: number, max: number, step: number, get: () => number, set: (v: number) => void, show: (v: number) => string) {
    const l = make('label', { htmlFor: id }, box);
    make('span', { textContent: label }, l);
    const out = make('output', {}, l);
    const i = make('input', { id, type: 'range', min: String(min), max: String(max), step: String(step) }, l);
    const sync = () => { i.value = String(get()); out.textContent = show(get()); };
    i.oninput = () => { set(+i.value); out.textContent = show(get()); };
    sync(); return sync;
  }
  const row = () => make('div', { className: 'row' }, box);
  const button = (text: string, act: () => void, parent: HTMLElement) => make('button', { type: 'button', textContent: text, onclick: act }, parent);

  make('h2', { textContent: 'لوحة المطور' }, box);
  button('إغلاق', () => toggle(), box).id = 'dev-close';
  const dl = make('dl', {}, box);
  const syncs = [slider('dev-time', 'وقت الليلة', 0, 1, 0.005, h.time.get, h.time.set, moment)];
  for (const [k, label, a, b, s] of TUNE) syncs.push(slider('dev-' + k, label, a, b, s, () => PLAYER[k], v => { PLAYER[k] = v; }, v => v.toFixed(s < 0.1 ? 2 : 1)));
  button('أعد القيم الأصلية', () => { Object.assign(PLAYER, defaults); syncs.forEach(f => f()); }, row());
  make('h3', { textContent: 'أسقط مجسماً' }, box);
  const drops = row(); for (const k of Object.keys(PROPS) as PropKind[]) button(PROPS[k].label, () => h.drop(k), drops);
  button('امسحها', h.clear, drops);
  make('h3', { textContent: 'انتقل إلى' }, box);
  const go = row(); button('ساحة الاختبار', h.lab, go); button('البداية', h.home, go);
  make('h3', { textContent: 'حد الرسم' }, box);
  const caps = row(); for (const n of [0, 30, 15]) {
    const b = button(n ? `${n} إطاراً` : 'بلا حد', () => { h.cap(n); for (const o of caps.children) o.setAttribute('aria-pressed', String(o === b)); }, caps);
    b.setAttribute('aria-pressed', String(!n));
  }

  function toggle() { box.hidden = !box.hidden; if (!box.hidden) syncs.forEach(f => f()); }
  return {
    toggle,
    update(now: number) {
      if (box.hidden || now - last < 250) return; last = now;
      const rows = h.read();
      if (table.length !== rows.length) { dl.textContent = ''; table = rows.map(([k]) => { make('dt', { textContent: k }, dl); return make('dd', { dir: 'auto' }, dl); }); }
      rows.forEach(([, v], i) => { table[i].textContent = v; });
    },
  };
}
