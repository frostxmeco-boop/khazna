import '@fontsource/el-messiri/arabic-400.css'; import '@fontsource/el-messiri/arabic-700.css'; import '@fontsource/el-messiri/latin-700.css';
import './style.css';
import Phaser from 'phaser';
import { BattleScene } from './scenes/BattleScene.js';
import { LEVELS, TRAITS, COMMANDERS, META, META_MAX, metaCost, PEOPLES } from './data/campaign.js';
import { ERAS, ROLES, ROSTER, UPGRADES } from './data/units.js';
import { addMods } from './sim/battle.js';
import { iconURL } from './art/units.js';
import { icon } from './ui/icons.js';
import { mapSVG } from './ui/map.js';
import { play, unlock, sound } from './ui/sound.js';
import { save, store, totalStars } from './save.js';

const $ = s => document.querySelector(s), ui = $('#ui'), modal = $('#modal'), hud = $('#hud'), stage = $('#stage'), n = v => Math.floor(v).toLocaleString('en');
sound.on = save.sound; addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
const icons = {}, face = (r, e, p = 'player') => icons[p + r + e] ??= iconURL(p, r, e);
let scene = null, cur = null, scr = null, toastT;
const dpr = () => Math.min(2, devicePixelRatio || 1);
const game = new Phaser.Game({ type: Phaser.AUTO, parent: stage, backgroundColor: '#d8b078', scale: { mode: Phaser.Scale.NONE, width: 800, height: 450 }, audio: { noAudio: true }, scene: [], banner: false });
game.scene.add('battle', BattleScene);
function fit() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; game.scale.resize(Math.round(w * dpr()), Math.round(h * dpr())); game.scale.refresh(); }
new ResizeObserver(fit).observe(stage);

const openLevel = () => { let i = 0; while (save.stars[i] && i < LEVELS.length - 1) i++; return i; };
const show = (el, on) => { el.hidden = !on; };
const starRow = k => `<span class="stars" role="img" aria-label="${k} من 3 نجوم">${[1, 2, 3].map(i => `<i class="${i <= k ? 'on' : ''}">${icon('star')}</i>`).join('')}</span>`;
function dialog(html, cls = '') { modal.innerHTML = `<div class="card ${cls}" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`; show(modal, true); modal.firstChild.focus(); }
const close = () => show(modal, false);
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }

function mapScreen() {
  game.scene.stop('battle'); scene = null; show($('#play'), false); show(ui, true); close();
  const open = openLevel(), all = !!save.stars[LEVELS.length - 1];
  ui.innerHTML = `<header><h1>ممالك القوافل والقلاع</h1><div class="purse"><span>${icon('🪙')}<b>${n(save.dinars)}</b> دينار</span><span class="gold">${icon('star')}<b>${totalStars()}</b> من 30</span></div></header>
  <main><section class="world"><div class="mapbox">${mapSVG(save.stars, open)}</div><p class="fine">قصة خيالية بالكامل. المدن والأزياء والأسلحة مستوحاة من القرون 7 إلى 13، ولا تمثل أحداثًا أو أشخاصًا حقيقيين.</p></section>
  <aside><section><h2>قائد جيشك</h2><div class="cmds">${COMMANDERS.map(c => { const ok = totalStars() >= c.need; return `<button data-cmd="${c.id}" class="${save.commander === c.id ? 'sel' : ''}" ${ok ? '' : 'disabled'} aria-pressed="${save.commander === c.id}">${icon(ok ? c.icon : 'lock', 'big')}<span><b>${c.name}</b><small>${ok ? c.perk : `يفتح عند ${c.need} نجمة`}</small></span></button>`; }).join('')}</div></section>
  <section><h2>تطوير المملكة</h2><div class="metas">${META.map(m => { const l = save.meta[m.id] || 0, max = l >= META_MAX, c = metaCost(l); return `<button data-meta="${m.id}" ${max || save.dinars < c ? 'disabled' : ''}>${icon(m.icon, 'big')}<span><b>${m.name}</b><small>${m.text}</small><i class="pips">${Array.from({ length: META_MAX }, (_, i) => `<u class="${i < l ? 'on' : ''}"></u>`).join('')}</i></span><em>${max ? 'مكتمل' : c}</em></button>`; }).join('')}</div></section>
  <button class="cta wide" data-endless ${save.stars[2] ? '' : 'disabled'}>${save.stars[2] ? `الزحف بلا نهاية${save.bestWave ? `، أفضل نتيجة: ${save.bestWave}` : ''}` : 'الزحف بلا نهاية: افتح الحيرة أولًا'}</button></aside></main>`;
}
function brief(i) {
  const L = LEVELS[i], P = PEOPLES[L.people], roles = Object.entries(L.w).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([r]) => { let e = ROSTER.findIndex(x => x.some(u => u.role === r)); return `<figure><img src="${face(r, e, L.people)}" alt=""><figcaption>${ROSTER[e].find(u => u.role === r).name}</figcaption></figure>`; }).join('');
  dialog(`<h2>${L.city}</h2><p class="sub">${L.region}، خصمك: ${P.name}</p><p>${L.note}</p><div class="foes">${roles}</div>${L.trait ? `<p class="trait"><b>${TRAITS[L.trait].name}:</b> ${TRAITS[L.trait].text}</p>` : ''}<ul class="goals"><li>نجمة: اهدم حصن العدو</li><li>نجمة: أبقِ حصنك فوق 60%</li><li>نجمة: انتصر خلال ${Math.floor(L.par / 60)}:${String(L.par % 60).padStart(2, '0')} دقائق</li></ul><div class="row"><button class="cta" data-go="${i}">إلى المعركة</button><button data-close>رجوع</button></div>`);
}

const endlessLevel = () => ({ ...LEVELS[0], city: 'الزحف بلا نهاية', biome: ['desert', 'river', 'hills', 'nile', 'mountain'][Math.floor(Math.random() * 5)], people: ['desert', 'iraq', 'rum', 'nile', 'persia'][Math.floor(Math.random() * 5)], income: 1, hp: 1500, maxEra: 3, par: 0, trait: null, w: { inf: 3, spear: 3, arch: 3, cav: 3, heavy: 3, naft: 2, treb: 1 } });
function start(i) {
  close(); show(ui, false); show($('#play'), true); fit(); const endless = i === 'endless', level = { ...(endless ? endlessLevel() : LEVELS[i]), seed: endless ? 77 : i + 1 };
  cur = { i, endless }; const mods = {}; for (const m of META) for (let k = 0; k < (save.meta[m.id] || 0); k++) addMods(mods, m.mods);
  const commander = COMMANDERS.find(c => c.id === save.commander); scr = null;
  game.scene.stop('battle'); game.scene.start('battle', { level, mods, commander, endless, seed: Date.now() % 1e9, hooks: { ready: s => { scene = s; s.enemyColor = parseInt(PEOPLES[level.people].main.slice(1), 16); buildHud(); if (!save.seen) help(); }, tick, toast, end, era: e => { if (!e.side) buildCards(); toast(e.side ? `العدو دخل ${ERAS[e.era].name}` : `دخلت ${ERAS[e.era].name}: وحدات جديدة`); }, order: () => {}, wave: w => toast(`سقط الحصن. الموجة ${w} أقوى`) } });
}
function help() { scene.paused = true; dialog(`<h2>كيف تلعب</h2><ul class="how"><li>جنّد الوحدات من البطاقات في الأسفل. تتقدم وتقاتل وحدها.</li><li><b>الرمّاح</b> يكسر الفرسان، <b>الفارس</b> يصطاد الرماة، <b>الرامي</b> يضعف المشاة من بعيد.</li><li>طوّر السوق والمزرعة مبكرًا، فالاقتصاد يحسم المعارك الطويلة.</li><li>القتال يملأ شريط العصر. كل عصر جديد يمنحك وحدات جديدة وبطاقة قوة.</li><li>المس قوافل الجمال لتأخذ ذهبًا، واسحب الميدان لتتحرك.</li></ul><button class="cta" data-start>ابدأ</button>`); }

function buildHud() {
  const k = scene.sim.commander.skill;
  hud.innerHTML = `<div class="era"><div class="bar"><i id="xp"></i></div><span id="eraName"></span><button id="adv" class="cta" hidden>ادخل العصر الجديد</button></div>
  <div class="cards" id="cards"></div>
  <div class="ups">${Object.entries(UPGRADES).map(([id, u]) => `<button data-up="${id}" title="${u.tip}">${icon(u.icon)}<b>${u.name}</b><small></small><i class="q"></i></button>`).join('')}</div>
  <div class="orders"><button id="stance" aria-pressed="false">${icon('⛺')}<b>تمركز</b></button><button data-order="volley" title="مطر سهام على طليعة العدو">${icon('🏹')}<b>وابل سهام</b><u></u></button><button data-order="rally" title="ضرر وسرعة أعلى 8 ثوانٍ، وتضميد 20%">${icon('📯')}<b>نفير</b><u></u></button><button data-order="skill" title="${k.tip}">${icon(k.icon)}<b>${k.name}</b><u></u></button></div>`;
  $('#foeName').textContent = cur.endless ? 'الموجة 1' : LEVELS[cur.i].city; $('#speed').textContent = '×1'; buildCards();
}
function buildCards() { const e = scene.sim.sides[0].era; $('#cards').innerHTML = ROSTER[e].map((u, i) => { const p = scene.sim.price(0, i); return `<button data-slot="${i}" title="${u.tip}"><img src="${face(u.role, e)}" alt=""><b>${u.name}</b><small><span>${icon('🪙')}${p.gold}</span><span>${icon('🌾')}${p.food}</span></small><i class="q"></i></button>`; }).join(''); $('#eraName').textContent = `${ERAS[e].name}، ${ERAS[e].span}`; scr = null; }

function tick(sim) {
  const S = sim.sides[0], E = sim.sides[1]; if (!$('#cards')) return;
  if (sim.pendingBoon && modal.hidden) { play('coin'); dialog(`<h2>اختر بطاقة قوة</h2><p class="sub">تبقى معك حتى نهاية المعركة</p><div class="boons">${sim.pendingBoon.map((b, i) => `<button data-boon="${i}">${icon(b.icon, 'huge')}<b>${b.name}</b><small>${b.text}</small></button>`).join('')}</div>`, 'wide'); }
  const now = performance.now(); if (scr && now - scr < 90) return; scr = now;
  $('#gold').textContent = n(S.gold); $('#food').textContent = n(S.food); $('#goldR').textContent = `+${sim.goldRate(0).toFixed(1)}`; $('#foodR').textContent = `+${sim.foodRate(0).toFixed(1)}`; $('#pop').textContent = `${sim.count(0)}/26`;
  for (const [s, id] of [[S, 'me'], [E, 'foe']]) { $(`#${id}Hp`).style.width = `${Math.max(0, s.hp / s.max * 100)}%`; $(`#${id}N`).textContent = n(Math.max(0, s.hp)); }
  $('#clock').textContent = `${Math.floor(sim.time / 60)}:${String(Math.floor(sim.time % 60)).padStart(2, '0')}`; if (cur.endless) $('#foeName').textContent = `الموجة ${sim.wave}`;
  const nx = ERAS[S.era + 1], pv = ERAS[S.era].xp; $('#xp').style.width = nx ? `${Math.min(100, (S.xp - pv) / (nx.xp - pv) * 100)}%` : '100%'; show($('#adv'), sim.canAdvance(0));
  document.querySelectorAll('[data-slot]').forEach((b, i) => { const p = sim.price(0, i), q = S.queue.filter(x => x.role === ROSTER[S.era][i].role).length; b.classList.toggle('off', S.gold < p.gold || S.food < p.food || sim.count(0) >= 26); const e = b.querySelector('.q'); e.textContent = q || ''; b.style.setProperty('--p', S.queue[0]?.role === ROSTER[S.era][i].role ? S.prog : 0); });
  document.querySelectorAll('[data-up]').forEach(b => { const id = b.dataset.up, m = S.up[id] >= UPGRADES[id].max, c = sim.upPrice(0, id); b.classList.toggle('off', m || S.gold < c); b.querySelector('small').textContent = m ? 'مكتمل' : `${c} ذهب`; b.querySelector('.q').textContent = S.up[id] || ''; });
  document.querySelectorAll('[data-order]').forEach(b => { const c = S.cds[b.dataset.order]; b.classList.toggle('off', c > 0); b.querySelector('u').textContent = c > 0 ? Math.ceil(c) : ''; });
}
function end(sim) {
  const win = sim.result === 'win'; let gain = 0, html;
  if (cur.endless) { gain = (sim.wave - 1) * 45 + Math.floor(sim.kills / 3); const best = sim.wave > save.bestWave; save.bestWave = Math.max(save.bestWave, sim.wave); html = `<h2>بلغت الموجة ${sim.wave}</h2><p class="sub">${best ? 'رقم قياسي جديد' : `أفضل نتيجة: ${save.bestWave}`}</p>`; }
  else if (win) { const st = sim.score(), old = save.stars[cur.i] || 0; gain = 50 + cur.i * 15 + st * 25 + Math.max(0, st - old) * 30; save.stars[cur.i] = Math.max(old, st); html = `<h2>فُتحت أبواب ${LEVELS[cur.i].city}</h2>${starRow(st)}${sim.sides[0].hp / sim.sides[0].max <= .6 ? '<p class="sub">للنجمة الناقصة: أبقِ حصنك فوق 60%</p>' : sim.time > LEVELS[cur.i].par ? '<p class="sub">للنجمة الناقصة: انتصر أسرع</p>' : ''}`; }
  else { gain = 20 + Math.floor((1 - sim.sides[1].hp / sim.sides[1].max) * 50); html = `<h2>سقط حصنك</h2><p class="sub">بقي من حصن العدو ${Math.ceil(sim.sides[1].hp / sim.sides[1].max * 100)}%. طوّر مملكتك وعد أقوى.</p>`; }
  save.dinars += gain; store(); play(win ? 'win' : 'lose'); const next = win && !cur.endless && cur.i < LEVELS.length - 1;
  dialog(`${html}<p class="gain">${icon('🪙', 'big')} +${gain} دينار</p><p>هزمت ${sim.kills} من جنود العدو في ${Math.floor(sim.time / 60)}:${String(Math.floor(sim.time % 60)).padStart(2, '0')}</p><div class="row">${next ? `<button class="cta" data-brief="${cur.i + 1}">المدينة التالية</button>` : ''}<button class="${next ? '' : 'cta'}" data-go="${cur.i}">أعد المعركة</button><button data-map>الخريطة</button></div>`);
}

function tryDo(ok) { play(ok ? 'tap' : 'no'); }
document.addEventListener('click', ev => {
  const b = ev.target.closest('button,[data-level]'); if (!b) return; const d = b.dataset;
  if (d.level != null) { if (+d.level <= openLevel()) { play('tap'); brief(+d.level); } return; }
  if (d.cmd) { save.commander = d.cmd; store(); play('tap'); mapScreen(); }
  else if (d.meta) { const l = save.meta[d.meta] || 0; save.dinars -= metaCost(l); save.meta[d.meta] = l + 1; store(); play('coin'); mapScreen(); }
  else if ('endless' in d) start('endless'); else if (d.go) start(d.go === 'endless' ? 'endless' : +d.go);
  else if (d.brief) { mapScreen(); brief(+d.brief); } else if ('close' in d) close(); else if ('map' in d) mapScreen();
  else if ('start' in d) { save.seen = true; store(); close(); scene.paused = false; }
  else if ('resume' in d) { close(); scene.paused = false; }
  else if (d.boon) { play('coin'); scene.sim.pickBoon(+d.boon); close(); buildCards(); }
  else if (!scene || scene.paused && b.id !== 'pause') { if (b.id === 'mute') mute(); }
  else if (d.slot) tryDo(scene.sim.train(0, +d.slot)); else if (d.up) tryDo(scene.sim.upgrade(0, d.up)); else if (d.order) { if (!scene.sim.order(d.order)) play('no'); }
  else if (b.id === 'adv') scene.sim.advance(0); else if (b.id === 'stance') stance(); else if (b.id === 'speed') { scene.speed = scene.speed === 1 ? 2 : 1; b.textContent = `×${scene.speed}`; }
  else if (b.id === 'pause') pause(); else if (b.id === 'front') scene.follow = true; else if (b.id === 'mute') mute();
});
function mute() { sound.on = save.sound = !sound.on; store(); $('#mute').textContent = sound.on ? 'الصوت' : 'صامت'; }
function stance() { const S = scene.sim.sides[0], h = S.stance === 'go'; S.stance = h ? 'hold' : 'go'; const b = $('#stance'); b.setAttribute('aria-pressed', h); b.querySelector('b').textContent = h ? 'هجوم' : 'تمركز'; toast(h ? 'الجيش يتجمع أمام الحصن' : 'الجيش يتقدم'); play('tap'); }
function pause() { if (!modal.hidden || scene.sim.result) return; scene.paused = true; dialog('<h2>استراحة</h2><div class="row"><button class="cta" data-resume>متابعة</button><button data-map>انسحاب إلى الخريطة</button></div>'); }
addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.level) { e.preventDefault(); brief(+e.target.dataset.level); return; }
  if (!scene || !modal.hidden || scene.paused) return; if (/^Digit[1-5]$/.test(e.code)) tryDo(scene.sim.train(0, +e.code[5] - 1)); else if (e.code === 'KeyQ') scene.sim.order('volley'); else if (e.code === 'KeyW') scene.sim.order('rally'); else if (e.code === 'KeyE') scene.sim.order('skill'); else if (e.code === 'Space' && e.target.tagName !== 'BUTTON') { e.preventDefault(); stance(); } else if (e.code === 'Escape') pause();
});
document.addEventListener('visibilitychange', () => { if (document.hidden && scene && !scene.paused && !scene.sim.pendingBoon) pause(); });
$('#mute').textContent = sound.on ? 'الصوت' : 'صامت';
if (import.meta.env.DEV) window.__game = { get scene() { return scene; }, start, save, mapScreen };
game.events.once('ready', mapScreen); if (game.isBooted) mapScreen();
