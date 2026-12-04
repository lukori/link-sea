// One humpback seen from above: only a soft dark shape under the water, about seven boats long.
// It swims slowly in deep water, keeps clear of the islands, and beats its tail gently.
import { P } from './params.js';
const SVG = '<svg width="320" height="200" viewBox="-160 -100 320 200" style="overflow:visible;position:absolute;left:-160px;top:-100px"><g fill="#0d3b4a" transform="scale(1.9 1.77)">'
  + '<path class="pf" d="M45-22C35-45 10-70-16-80C-2-62 18-40 24-20Z"/><path class="pf" d="M45 22C35 45 10 70-16 80C-2 62 18 40 24 20Z"/>'
  + '<path d="M110 0C110-14 95-26 70-28C40-30 10-27-14-22L-14 22C10 27 40 30 70 28C95 26 110 14 110 0Z"/>'
  + '<g class="rear"><path d="M0-23C-30-17-55-10-92-3L-92 3C-55 10-30 17 0 23Z"/><g class="fl"><path d="M-86 0C-96-8-108-30-136-44C-128-30-132-12-122-2L-124 0-122 2C-132 12-128 30-136 44C-108 30-96 8-86 0Z"/></g></g>'
  + '</g></svg>';
export class Whale {
  constructor(root) { this.root = root; this.e = null; }
  update(dt, t, cam, W, H, cards) {
    if (P.whale < .5) { if (this.e) { this.e.remove(); this.e = null; } return; }
    if (!this.e) { const e = this.e = document.createElement('div'); e.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;mix-blend-mode:multiply'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = SVG; this.s = e.firstChild; this.rear = e.querySelector('.rear'); this.fl = e.querySelector('.fl'); this.pf = e.querySelectorAll('.pf'); this.a = Math.random() * 6.28; this.place(cam, W, H, cards); this.h = this.a; this.o = 0; }
    if (this.root.firstChild !== this.e) this.root.prepend(this.e);
    const vw = W / cam.z, vh = H / cam.z, D = P.shore + 280;
    if (Math.abs(this.x - cam.x) > vw * .5 + 1000 || Math.abs(this.y - cam.y) > vh * .5 + 1000) { this.place(cam, W, H, cards, true); this.h = this.a; }
    this.a += Math.sin(t * .07 + this.sd) * .03 * dt;
    const look = (k) => cards.near(this.x + Math.cos(this.a + k) * 280, this.y + Math.sin(this.a + k) * 280), here = cards.near(this.x, this.y);
    if (Math.min(here, look(0)) < D + 80) this.a += (look(.6) > look(-.6) ? 1 : -1) * dt * .3;
    const beat = Math.sin(t * 1.1 + this.sd), sp = 13 * (.8 + .25 * Math.max(0, -Math.cos(t * 1.1 + this.sd)));
    this.x += Math.cos(this.a) * sp * dt; this.y += Math.sin(this.a) * sp * dt;
    let dh = this.a - this.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); this.h += dh * Math.min(1, dt * .5);
    const want = Math.min(1, Math.max(0, (here - P.shore - 120) / 160)); this.o += (want - this.o) * Math.min(1, dt * .8);
    const sx = (this.x - cam.x) * cam.z + W / 2, sy = (this.y - cam.y) * cam.z + H / 2;
    this.e.style.transform = `translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0) scale(${cam.z.toFixed(3)})`;
    this.e.style.opacity = (this.o * .3 * P.whale).toFixed(3);
    this.s.style.filter = "blur(7px)";
    this.s.style.transform = `rotate(${(this.h * 180 / Math.PI + beat * 1.2).toFixed(2)}deg)`;
    this.rear.setAttribute('transform', `rotate(${(beat * 3).toFixed(2)} 0 0)`);
    this.fl.setAttribute('transform', `rotate(${(Math.sin(t * 1.1 + this.sd - .7) * 6).toFixed(2)} -88 0) translate(-88 0) scale(${(.86 + .14 * Math.cos(t * 1.1 + this.sd - .7)).toFixed(3)} 1) translate(88 0)`);
    this.pf.forEach((f, i) => f.setAttribute('transform', `rotate(${((i ? -1 : 1) * Math.sin(t * .55 + this.sd) * 4).toFixed(2)} 30 ${i ? 22 : -22})`));
  }
  place(cam, W, H, cards, edge) { const vw = W / cam.z, vh = H / cam.z; this.sd = Math.random() * 9; let best = -1, bx = 0, by = 0;
    for (let k = 0; k < 80; k++) { let x = cam.x + (Math.random() - .5) * vw, y = cam.y + (Math.random() - .5) * vh; if (edge) { const s = Math.random() < .5 ? -1 : 1; x = cam.x + s * (vw * .5 + 500); this.a = s > 0 ? Math.PI : 0; } const n = cards.near(x, y); if (n > best) { best = n; bx = x; by = y; } if (n > P.shore + 420) break; }
    this.x = bx; this.y = by; }
}
