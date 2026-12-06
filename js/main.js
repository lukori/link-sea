import { P, DEF, DEBUG, setParam } from './params.js';
import { store } from './store.js';
import { Sea } from './sea.js';
import { Cards } from './cards.js';
import { Boats } from './boats.js';
import { Whale } from './whale.js';
import { Yacht } from './yacht.js';
import { Cloud } from './cloud.js';
import { UI } from './ui.js';
import { Secret } from './secret.js';
const $ = id => document.getElementById(id), cv = $('c'), root = $('cards'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const cam = { x: 0, y: 0, z: 1 }, Z0 = .3, Z1 = 1.8; let W = innerWidth, H = innerHeight, vx = 0, vy = 0, trip = null, awake = 0, t = 0, last = 0, drawn = 0, dirty = true;
let sea; try { sea = new Sea(cv); } catch (e) { console.error(e); $('help').textContent = 'הדפדפן הזה לא מצליח לצייר את הים (צריך WebGL2).'; }
const right = () => document.body.classList.contains('closed') || W < 700 ? 0 : 232;
const app = {
  store, wake: (s = .4) => { awake = Math.max(awake, s); },
  world: (x, y) => [(x - W / 2) / cam.z + cam.x, (y - H / 2) / cam.z + cam.y],
  canEdit: it => !store.readOnly && store.canEdit(it.id), canMove: it => !store.readOnly && store.canMove(it.id),
  openItem: it => ui.openItem(it), edit: it => ui.edit(it), say: s => ui.say(s),
  goTo(c) { if (!c) return; cards.show(null); $('cards').dataset.x = ''; const z = Math.max(.8, Math.min(1.2, cam.z)); fly(c.x + right() / 2 / z, c.y, z, () => { cards.show(c); hold = true; }); },
  reveal(c) { const sx = (c.x - cam.x) * cam.z + W / 2, sy = (c.y - cam.y) * cam.z + H / 2; if (sx < 0 || sy < 0 || sx > W - right() || sy > H) fly(c.x + right() / 2 / cam.z, c.y, cam.z); },
  async plant(d) { const at = app.at || [cam.x - right() / 2 / cam.z, cam.y], [x, y] = cards.spot(at[0], at[1]); const it = await store.add({ ...d, title: '', x: Math.round(x), y: Math.round(y) }); app.at = null; const c = cards.add(it, true); ui.refresh(); app.wake(3); fly(c.x + right() / 2 / cam.z, c.y, cam.z); },
  async change(old, d) { const it = await store.update(old, d); cards.change(it); ui.refresh(); },
  async remove(id) { await store.remove(id); cards.remove(id); const n = cards.list; cards.list = n.filter(c => !c.dead); ui.refresh(); cards.list = n; app.wake(2); },
};
let hold = false;
const cards = app.cards = new Cards(root, app); document.body.classList.add('closed');
const ui = app.ui = new UI(app), boats = new Boats(root), whale = new Whale(root), yacht = new Yacht(root), cloud = new Cloud(root, $('sky')), secret = new Secret(root);
function fly(x, y, z, done) { const d = Math.hypot(x - cam.x, y - cam.y) * cam.z; trip = { x0: cam.x, y0: cam.y, z0: cam.z, x, y, z, k: 0, T: calm ? .01 : Math.max(.25, P.travel * Math.min(1, .35 + d / 1400)), done, dip: Math.min(.35, d / 6000) }; vx = vy = 0; }
function zoom(f, x, y) { const z = Math.max(Z0, Math.min(Z1, cam.z * f)), w = app.world(x, y); cam.z = z; cam.x = w[0] - (x - W / 2) / z; cam.y = w[1] - (y - H / 2) / z; trip = null; app.wake(); }
addEventListener('resize', () => { W = innerWidth; H = innerHeight; dirty = true; app.wake(); });
// ---- sailing: drag, wheel, pinch, arrows ----
const pts = new Map(); let pinch = 0;
cv.addEventListener('pointerdown', e => { if (e.button) return; if (!pts.size && !store.readOnly) { const w = app.world(e.clientX, e.clientY), g = cards.at(w[0], w[1]); if (g) { trip = null; vx = vy = 0; cards.grab(g, e); return; } }   /* land close to a card picks the card up */
  cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); trip = null; vx = vy = 0; hold = false; cards.show(null); document.activeElement?.blur(); cv.style.cursor = 'grabbing'; if (pts.size === 2) pinch = dist(); document.body.classList.add('go'); });
const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
cv.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse' && !e.buttons) { const w = app.world(e.clientX, e.clientY); cv.style.cursor = !store.readOnly && cards.at(w[0], w[1]) ? 'move' : ''; } return; } const dx = (e.clientX - p[0]) / pts.size, dy = (e.clientY - p[1]) / pts.size; p[0] = e.clientX; p[1] = e.clientY; cam.x -= dx / cam.z; cam.y -= dy / cam.z; vx = vx * .6 - dx * .4 * 60; vy = vy * .6 - dy * .4 * 60; p.t = performance.now(); if (pts.size === 2) { const d = dist(), q = [...pts.values()]; if (pinch) zoom(d / pinch, (q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2); pinch = d; vx = vy = 0; } app.wake(); });
for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, e => { const p = pts.get(e.pointerId); pts.delete(e.pointerId); if (!p) return; pinch = 0; if (!p.t || performance.now() - p.t > 70 || calm) vx = vy = 0; if (!pts.size) cv.style.cursor = ''; });
cv.addEventListener('dblclick', e => { if (store.readOnly) return; app.at = app.world(e.clientX, e.clientY); ui.plant(); });
$('add').addEventListener('click', () => { app.at = null; }, true);
addEventListener('wheel', e => { if (e.target.closest('#list,#form,.modal,#debug')) return; e.preventDefault(); const m = e.deltaMode ? 18 : 1; if (e.ctrlKey || e.metaKey) zoom(Math.exp(-Math.max(-40, Math.min(40, e.deltaY * m)) * .012), e.clientX, e.clientY); else { trip = null; cards.show(null); cam.x += (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * m / cam.z; cam.y += (e.shiftKey && !e.deltaX ? 0 : e.deltaY) * m / cam.z; } document.body.classList.add('go'); app.wake(); }, { passive: false });
const held = new Set(); addEventListener('keydown', e => { if (e.key === 'Escape') { ui.closeAll(); cards.show(null); hold = false; } if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) || ui.modal() || e.metaKey || e.ctrlKey) return; if (e.key.startsWith('Arrow')) { held.add(e.key); e.preventDefault(); document.body.classList.add('go'); } if (e.key === '+' || e.key === '=') zoom(1.15, W / 2, H / 2); if (e.key === '-') zoom(1 / 1.15, W / 2, H / 2); });
addEventListener('keyup', e => held.delete(e.key)); addEventListener('blur', () => held.clear());
function fit() { if (!cards.list.length) return; const xs = cards.list.map(c => c.x), ys = cards.list.map(c => c.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); cam.x = (x0 + x1) / 2; cam.y = (y0 + y1) / 2; cam.z = Math.max(.55, Math.min(1.15, W / (x1 - x0 + 420), H / (y1 - y0 + 380))); }
// ---- frame ----
let fps = 0;
function frame(now) {
  requestAnimationFrame(frame); if (document.hidden) { last = now; return; } const live = awake > 0 || trip || pts.size || held.size || Math.abs(vx) + Math.abs(vy) > 4; if (!live && !dirty && now - drawn < 30) return;
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = drawn = now; dirty = false; awake = Math.max(0, awake - dt); if (!calm) t += dt; fps += (1 / dt - fps) * .05;
  if (trip) { const q = trip; q.k = Math.min(1, q.k + dt / q.T); const e = q.k < .5 ? 4 * q.k ** 3 : 1 - (2 - 2 * q.k) ** 3 / 2; cam.x = q.x0 + (q.x - q.x0) * e; cam.y = q.y0 + (q.y - q.y0) * e; cam.z = (q.z0 + (q.z - q.z0) * e) * (1 - q.dip * Math.sin(Math.PI * e)); if (q.k >= 1) { trip = null; q.done && q.done(); } }
  else if (!pts.size) { cam.x += vx * dt / cam.z; cam.y += vy * dt / cam.z; const f = Math.exp(-dt * 4.5); vx *= f; vy *= f; }
  if (held.size) { const s = 620 * dt / cam.z; if (held.has('ArrowLeft')) cam.x -= s; if (held.has('ArrowRight')) cam.x += s; if (held.has('ArrowUp')) cam.y -= s; if (held.has('ArrowDown')) cam.y += s; }
  cam.x = Math.max(-6500, Math.min(6500, cam.x)); cam.y = Math.max(-6500, Math.min(6500, cam.y));
  if (cards.update(dt, t, cam, W, H, right())) app.wake(.2); yacht.update(dt, t, cam, W, H, cards); cloud.update(dt, t, cam, W, H); boats.update(dt, t, cam, W, H, cards, [yacht]); whale.update(dt, t, cam, W, H, cards); if (secret.update(dt, cam, W, H, sea)) app.wake(.2); if (sea) sea.draw(cam, W, H, t, [...cards.lands, secret.land]);
  if (DEBUG && now - (frame.d || 0) > 250) { frame.d = now; $('nums').textContent = `fps ${fps.toFixed(0)}  cam ${cam.x.toFixed(0)},${cam.y.toFixed(0)} z${cam.z.toFixed(2)}  ${JSON.stringify(sea?.stat)}`; }
}
if (DEBUG) { const box = $('debug'); box.hidden = false; box.innerHTML = '<div id="nums"></div>'; box.style.cssText = 'max-height:80vh;overflow:auto;z-index:2'; for (const k in DEF) { const r = document.createElement('div'), v = document.createElement('span'), set = d => { setParam(k, d); v.textContent = ` ${k} ${P[k]}`; app.wake(); }; for (const [s, d] of [['−', -1], ['+', 1]]) { const b = document.createElement('button'); b.textContent = s; b.onclick = () => set(d); r.append(b); } v.textContent = ` ${k} ${P[k]}`; r.append(v); box.append(r); } window.sea = { cam, cards, app, sea }; }
(async () => { try { await document.fonts.load('600 17px Assistant'); } catch {} const all = await store.list(); for (const it of all) if (it.placed !== false) cards.add(it); for (const it of all) if (it.placed === false) { const [x, y] = cards.spot(it.x, it.y); it.x = Math.round(x); it.y = Math.round(y); cards.add(it); store.move(it).catch(() => {}); }   /* cards planted in the forest find free water near where the forest has them */ secret.place(cards.list); fit(); ui.ready(); ui.refresh(); requestAnimationFrame(frame); document.body.classList.add('loaded'); setTimeout(() => document.body.classList.add('go'), 9000); })();
