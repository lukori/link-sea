// A secret: far to the north, beyond where the cards end, a small island with a small tile. Pointing at it grows it
// (like a card opens, a little smaller); pressing it goes to the kingdom of links (link-castle).
import { P } from './params.js';
const SMALL = 24, BIG = 84, HREF = 'https://lukori.github.io/link-castle/';
export class Secret {
  constructor(root) {
    const a = this.el = document.createElement('a'); a.className = 'secret'; a.href = HREF; a.setAttribute('aria-label', 'לממלכה'); a.title = 'לממלכה';
    a.innerHTML = '<span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 2.5h2.6v2h2.1v-2h2.6v2h2.1v-2H16v5l-1.8 1.6v8.4H5.8V9.1L4 7.5Z" fill="currentColor"/></svg></span>';
    root.append(a); const t = a.firstChild; this.o = 0; this.on = 0; this.x = 0; this.y = -4000;
    t.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') { clearTimeout(this.t); this.t = setTimeout(() => { this.on = 1; }, P.wait); } });
    t.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') { clearTimeout(this.t); this.t = setTimeout(() => { this.on = 0; }, 160); } });
    t.addEventListener('pointerdown', e => e.stopPropagation());
    a.addEventListener('click', e => { if (this.o < .6) { e.preventDefault(); this.on = 1; } });   // a first tap on a phone only grows it
    addEventListener('pointerdown', e => { if (!a.contains(e.target)) this.on = 0; });
  }
  // north of every card, out of sight when the sea opens
  place(cards) { if (!cards.length) return; const xs = cards.map(c => c.x), ys = cards.map(c => c.y); this.x = Math.round((Math.min(...xs) + Math.max(...xs)) / 2 + 260); this.y = Math.max(-6000, Math.round(Math.min(...ys) - 1950)); }
  update(dt, cam, W, H, sea) {
    if (sea && this.key !== this.x + ',' + this.y) { this.key = this.x + ',' + this.y; [this.sx, this.sy] = sea.seen(this.x, this.y); }   // the tile sits where the (warped) island actually shows
    this.o += (this.on - this.o) * Math.min(1, dt * 11); if (Math.abs(this.on - this.o) < .002) this.o = this.on;
    this.land = { x: this.x, y: this.y, hw: 2 + this.o * 30, hh: 2 + this.o * 30, tint: .37, sink: 60 };   // a narrow rim of sand round the tile
    const sx = ((this.sx ?? this.x) - cam.x) * cam.z + W / 2, sy = ((this.sy ?? this.y) - cam.y) * cam.z + H / 2, far = sx < -200 || sy < -200 || sx > W + 200 || sy > H + 200;
    this.el.style.visibility = far ? 'hidden' : ''; if (far) return this.o !== this.on;
    const size = SMALL + (BIG - SMALL) * this.o * this.o * (3 - 2 * this.o); this.el.style.setProperty('--s', size.toFixed(2) + 'px');
    this.el.style.transform = `translate3d(${sx.toFixed(2)}px,${sy.toFixed(2)}px,0) scale(${cam.z.toFixed(4)})`; return this.o !== this.on;
  }
}
