// A card rests on its island as a small tile; pointing at it opens it into the full card. It can be dragged, and its land flows after it.
import { P } from './params.js';
export const fdate = d => new Date(d).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric', year: 'numeric' });
const heb = s => /[֐-׿]/.test(s), el = (t, c, x) => { const e = document.createElement(t); e.className = c || ''; if (x !== undefined) { e.textContent = x; e.dir = heb(x) ? 'rtl' : 'ltr'; } return e; };
const hash = s => { let h = 7; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
const BIG = 264, HW = 44, HH = 52, LOW = 12;
export class Cards {
  constructor(root, app) { this.root = root; this.app = app; this.list = []; this.open = null; }
  byId(id) { return this.list.find(c => c.it.id === id); }
  taken(x, y, me) { return this.list.some(c => c !== me && Math.abs(c.it.x - x) < P.gap * .96 && Math.abs(c.it.y - y) < P.gap * 1.12); }
  spot(x, y, me) { for (let r = 0; r < 2600; r += 14) for (let k = 0, n = r ? Math.max(8, r / 9 | 0) : 1; k < n; k++) { const a = k / n * 6.283 + r, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (!this.taken(px, py, me)) return [px, py]; } return [x, y]; }
  add(it, fresh) {
    const c = { it, x: it.x, y: it.y, lx: it.x, ly: it.y, vx: 0, vy: 0, o: 0, grow: fresh ? 0 : 1, tint: hash(it.id), root: el('div', 'card'), paper: el('div', 'paper') };
    c.paper.tabIndex = 0; c.paper.setAttribute('role', 'link'); c.halo = el('div', 'halo'); c.root.append(c.halo, c.paper); this.root.append(c.root); this.list.push(c); this.fill(c); this.bind(c); return c;
  }
  fill(c) {
    const it = c.it, root = c.root, paper = c.paper; paper.setAttribute('aria-label', it.title); paper.replaceChildren(); for (const e of [...root.children]) if (e !== paper && e !== c.halo) e.remove();
    const pic = el('div', 'pic'), full = el('div', 'full'); root.classList.toggle('bare', !it.img);
    const bare = () => { root.classList.add('bare'); pic.replaceChildren(); const g = el('div', 'glyph'); g.textContent = [...it.title.trim()][0] || '·'; pic.append(g); c.ph = 0; this.measure(c); };
    c.marks = null; if (it.img) { const im = new Image(); im.alt = ''; im.draggable = false; c.ph = 170; im.onload = () => { c.ph = Math.round(232 * Math.max(.45, Math.min(1.2, im.naturalHeight / im.naturalWidth))); this.measure(c); }; im.onerror = bare; im.src = it.img; pic.append(im); }
    full.append(el('b', '', it.title)); if (it.note) full.append(el('p', '', it.note)); const s = el('span'); s.append(el('em', '', it.topic ? it.name + '  ·  ' + it.topic : it.name), el('i', '', fdate(it.date))); s.firstChild.style.fontStyle = 'normal'; full.append(s);
    paper.append(pic, full); c.full = full; if (!it.img) bare();
    root.append(el('div', 'name', it.title));
    c.marks = [['prev', 'הקודם'], ['next', 'הבא'], ['ed', 'לערוך']].map(([k, label]) => { const b = el('button', 'mark ' + k); b.tabIndex = -1; b.setAttribute('aria-label', label); b.onclick = e => { e.stopPropagation(); k === 'ed' ? this.app.edit(it) : this.app.goTo(this.beside(c, k === 'next' ? 1 : -1)); }; root.append(b); return b; });
    c.marks[2].hidden = !this.app.canEdit(it); if (it.thoughts) this.think(c); this.measure(c);
  }
  measure(c) { if (!c.marks) return; c.h = 32 + c.ph + (c.ph ? 11 : 0) + c.full.offsetHeight; const s = c.root.style; s.setProperty('--ph', c.ph + 'px'); s.setProperty('--pg', (c.ph ? 11 : 0) + 'px'); s.setProperty('--h', c.h + 'px');
    const y = c.h / 2, X = BIG / 2; [[-X - 22, 0], [X + 22, 0], [X - 8, -y + 8]].forEach(([a, b], i) => { c.marks[i].style.left = a + 'px'; c.marks[i].style.top = b + 'px'; }); if (c.th) this.setThink(c); }
  // thoughts: a flat yellow blob above the card, its outline keeps changing, tied by a thin line to the corner
  think(c) { const w = el('div', 'think'); w.innerHTML = '<svg><line stroke="#000" stroke-width="1"/><path fill="#f9e9a0"/></svg>'; const t = el('div', '', c.it.thoughts); w.append(t); c.root.append(w); const n = c.it.thoughts.length; t.style.maxWidth = Math.min(300, 110 + n * .7) + 'px'; c.th = { w, t, path: w.querySelector('path'), line: w.querySelector('line') }; }
  setThink(c) { const T = c.th; T.a = T.t.offsetWidth * .5 * 1.3 + 18; T.b = T.t.offsetHeight * .5 * 1.32 + 16; T.x = -BIG / 2 - 16; T.y = -c.h / 2 - T.b - 22; T.t.style.left = T.x + 'px'; T.t.style.top = T.y + 'px'; T.line.setAttribute('x1', -BIG / 2); T.line.setAttribute('y1', -c.h / 2); T.line.setAttribute('x2', T.x); T.line.setAttribute('y2', T.y); }
  blob(c, t) { const T = c.th; let d = ''; for (let i = 0; i <= 72; i++) { const a = i / 72 * 6.28319, k = 1 + .06 * Math.sin(a * 2 + c.tint * 9 + t * .55) + .045 * Math.sin(a * 3 - t * .43) + .015 * Math.sin(a * 5 + t * .7); d += (i ? 'L' : 'M') + (T.x + Math.cos(a) * T.a * k).toFixed(1) + ' ' + (T.y + Math.sin(a) * T.b * k).toFixed(1); } T.path.setAttribute('d', d + 'Z'); }
  bind(c) {
    const { root, paper } = c; let d = null;
    root.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch' && !this.busy) this.later(c, P.wait); });
    root.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch' && !d) { if (this.open === c) this.later(null, 160); else clearTimeout(this.timer); } });
    paper.addEventListener('focus', () => { if (paper.matches(':focus-visible')) { this.show(c); this.app.reveal(c); } });
    paper.addEventListener('keydown', e => { if (e.key === 'Enter') this.app.openItem(c.it); });
    c.start = (e, land) => { paper.setPointerCapture(e.pointerId); d = { x: e.clientX, y: e.clientY, go: false, id: e.pointerId, land }; clearTimeout(this.timer); };
    paper.addEventListener('pointerdown', e => { if (e.button) return; e.stopPropagation(); c.start(e); });
    paper.addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id) return; if (!d.go) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < (e.pointerType === 'touch' ? 9 : 5)) return; d.go = true; if (!this.app.canMove(c.it)) { d.pan = true; } else { const w = this.app.world(e.clientX, e.clientY), was = this.open === c; d.dx = was ? 0 : c.x - w[0]; d.dy = was ? 0 : c.y - w[1]; d.ox = c.x; d.oy = c.y; this.busy = c; this.show(null); root.classList.add('drag'); } }
      if (!d.pan) { const w = this.app.world(e.clientX, e.clientY); c.x = Math.max(-6000, Math.min(6000, w[0] + d.dx)); c.y = Math.max(-6000, Math.min(6000, w[1] + d.dy)); this.app.wake(); }
    });
    const end = async (e, cancel) => {
      if (!d || e.pointerId !== d.id) return; const q = d; d = null;
      if (!q.go) { if (cancel || q.land) return; if (e.pointerType === 'touch' && this.open !== c) { this.show(c); this.app.reveal(c); } else this.app.openItem(c.it); return; }
      if (q.pan) return; root.classList.remove('drag'); this.busy = null; if (cancel) { c.x = q.ox; c.y = q.oy; return; }
      const [x, y] = this.spot(c.x, c.y, c), old = { x: c.it.x, y: c.it.y }; c.x = c.it.x = Math.round(x); c.y = c.it.y = Math.round(y); this.app.wake();
      try { await this.app.store.move(c.it); } catch (err) { Object.assign(c.it, old); c.x = old.x; c.y = old.y; this.app.say(err.message); }
    };
    paper.addEventListener('pointerup', e => end(e)); paper.addEventListener('pointercancel', e => end(e, true));
  }
  later(c, ms) { clearTimeout(this.timer); if (c === this.open) return; this.timer = setTimeout(() => this.show(c), ms); }
  show(c) { clearTimeout(this.timer); if (c && this.app.ui.modal()) return; if (this.open && this.open !== c) this.open.root.classList.remove('open'); this.open = c; if (c) { c.root.classList.add('open'); if (c.th) this.setThink(c); } this.app.wake(); }
  // one closed tour through all the cards, by closeness
  beside(c, k) {
    const key = this.list.map(c => c.it.id + c.it.x + c.it.y).join(); if (this.key !== key) { const left = [...this.list].sort((a, b) => String(a.it.id) < String(b.it.id) ? -1 : 1), L = left.splice(0, 1), D = (a, b) => Math.hypot(a.it.x - b.it.x, a.it.y - b.it.y); while (left.length) { const e = L[L.length - 1]; let b = 0; left.forEach((q, i) => { if (D(q, e) < D(left[b], e)) b = i; }); L.push(left.splice(b, 1)[0]); }
      for (let again = true, n = 0; again && n < 30; n++) { again = false; for (let i = 0; i < L.length - 1; i++) for (let j = i + 2; j < L.length; j++) { const a = L[i], b = L[i + 1], q = L[j], d = L[(j + 1) % L.length]; if (a !== d && D(a, q) + D(b, d) < D(a, b) + D(q, d) - 1e-6) { L.splice(i + 1, j - i, ...L.slice(i + 1, j + 1).reverse()); again = true; } } } this.key = key; this.loop = L; }
    const L = this.loop; return L[(L.indexOf(c) + k + L.length) % L.length];
  }
  change(it) { const c = this.byId(it.id); if (!c) return; c.it = it; c.th = null; c.x = it.x; c.y = it.y; this.fill(c); }
  remove(id) { const c = this.byId(id); if (!c) return; if (this.open === c) this.show(null); c.root.remove(); c.dead = true; }
  // moves everything; returns whether something is still changing
  update(dt, t, cam, W, H, right) {
    let moving = !!this.busy; this.lands = []; const gone = [];
    for (const c of this.list) {
      const on = c === this.open ? 1 : 0; c.o += (on - c.o) * Math.min(1, dt * 11); if (Math.abs(on - c.o) < .002) c.o = on; else moving = true;
      if (c.dead) { c.grow -= dt / P.rise * 1.4; moving = true; if (c.grow <= 0) { gone.push(c); continue; } } else if (c.grow < 1) { c.grow = Math.min(1, c.grow + dt / P.rise); moving = true; }
      const k = 1 - Math.exp(-dt * P.follow); c.lx += (c.x - c.lx) * k; c.ly += (c.y - c.ly) * k; if (Math.abs(c.x - c.lx) + Math.abs(c.y - c.ly) > .3) moving = true;
      const g = c.grow * c.grow * (3 - 2 * c.grow); this.lands.push({ x: c.lx, y: c.ly + LOW, hw: HW + c.o * P.swell, hh: HH + c.o * P.swell, tint: c.tint, sink: (1 - g) * (P.shore + 150) });
      if (c.dead) continue;
      let sx = (c.x - cam.x) * cam.z + W / 2, sy = (c.y - cam.y) * cam.z + H / 2; const out = sx < -300 || sy < -300 || sx > W + 300 || sy > H + 300; if (out && !on) { if (!c.hid) { c.root.style.visibility = 'hidden'; c.hid = true; } continue; } if (c.hid) { c.root.style.visibility = ''; c.hid = false; }
      if (c.o > 0) { const mx = Math.min(W / 2, BIG / 2 + 40), R = W - right, T = c.th ? Math.max(0, c.th.b * 2 + 30) : 0; let tx = Math.max(mx, Math.min(R - mx, sx)), ty = Math.max(c.h / 2 + 14, Math.min(H - c.h / 2 - 14, sy)); if (c.th && H > c.h + T + 30) ty = Math.max(ty, c.h / 2 + T + 14); if (c.th) tx = Math.max(tx, Math.min(R - mx, c.th.a * 1.1 - c.th.x + 10)); sx += (tx - sx) * c.o; sy += (ty - sy) * c.o; }
      const s = (cam.z + (Math.max(1, cam.z * .9) - cam.z) * c.o) * (.3 + .7 * g); c.root.style.transform = `translate3d(${sx.toFixed(2)}px,${sy.toFixed(2)}px,0) scale(${s.toFixed(4)})`; c.root.style.opacity = g < 1 ? Math.max(0, g * 2 - 1) : '';
      if (c.th && on) this.blob(c, t);
    }
    if (gone.length) this.list = this.list.filter(c => !gone.includes(c)); return moving;
  }
  // On an island the press picks up the closest card of that island; on open water it doesn't (the view pans).
  // The land test repeats what the sea shader draws: rounded boxes melted together (smooth-min with softness P.blend).
  onLand(x, y) { const K = P.blend; let sum = 0; for (const l of this.lands || []) { const r = 26, qx = Math.abs(x - l.x) - l.hw + r, qy = Math.abs(y - l.y) - l.hh + r, d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r + l.sink; sum += Math.max(0, Math.exp(-Math.max(d, -20) / K) - Math.exp(-460 / K)); }
    return -K * Math.log(sum + Math.exp(-460 / K)) < P.shore * .85; }
  at(x, y) { let best = null, m = 1e9; for (const c of this.list) { if (c.dead) continue; const d = Math.hypot(Math.max(0, Math.abs(c.x - x) - HW), Math.max(0, Math.abs(c.y - y) - HH)); if (d < m) { m = d; best = c; } } return best && (m <= P.grab || this.onLand(x, y)) ? best : null; }
  grab(c, e) { c.start(e, true); }
  near(x, y) { let m = 1e9; for (const c of this.list) m = Math.min(m, Math.hypot(Math.max(0, Math.abs(c.lx - x) - HW), Math.max(0, Math.abs(c.ly - y) - HH))); return m; }
}
