// A white motor yacht seen from above, about four rowboats long. Now and then it crosses the view in a long, calm line,
// steering round the islands, then leaves. The rowboats keep out of its way.
import { P } from './params.js';
const SVG = '<svg width="300" height="80" viewBox="-150 -40 300 80" style="overflow:visible;position:absolute;left:-150px;top:-40px">'
  + '<g class="foam" fill="#fff"><ellipse cx="-138" cy="0" rx="16" ry="15" opacity=".55"/><ellipse cx="-156" cy="-4" rx="12" ry="8" opacity=".35"/><ellipse cx="-160" cy="6" rx="9" ry="6" opacity=".3"/></g>'
  + '<g style="filter:drop-shadow(6px 11px 0 rgba(29,85,96,.2))">'
  + '<path d="M-122-21L58-24Q112-21 132 0 112 21 58 24L-122 21Q-127 0-122-21Z" fill="#f7f7f3" stroke="#c9cfcd" stroke-width="1.2"/>'
  + '<rect x="-131" y="-17" width="10" height="34" rx="2" fill="#bd8c5b"/>'
  + '<path d="M-114-16H-80V16H-114Z" fill="#c99764"/><g stroke="#a8763f" stroke-width=".7" opacity=".7"><path d="M-114-8H-80M-114 0H-80M-114 8H-80"/></g>'
  + '<path d="M-80-17L28-17Q56-14 66 0 56 14 28 17L-80 17Z" fill="#ffffff" stroke="#dde1df" stroke-width="1"/>'
  + '<path d="M2-14L30-14Q50-11 57 0 50 11 30 14L2 14Z" fill="#26353f"/>'
  + '<path d="M-66-12L12-12Q30-10 36 0 30 10 12 12L-66 12Z" fill="#fbfbf8"/>'
  + '<path d="M-60-8H6" stroke="#e3e6e4" stroke-width="1.2"/><path d="M-60 8H6" stroke="#e3e6e4" stroke-width="1.2"/>'
  + '<circle cx="-20" cy="0" r="4.5" fill="#e9ecea"/><rect x="-24" y="-.8" width="8" height="1.6" fill="#9aa4a8"/>'
  + '<path d="M72-6L112-3M72 6L112 3" stroke="#d6dbd9" stroke-width="1"/><circle cx="118" cy="0" r="1.6" fill="#9aa4a8"/>'
  + '</g></svg>';
export class Yacht {
  constructor(root) { this.root = root; this.e = null; this.wait = 12 + Math.random() * 20; this.on = false; this.r = 95; this.x = null; }
  update(dt, t, cam, W, H, cards) {
    if (P.yacht <= 0) { if (this.e) this.e.style.display = 'none'; this.on = false; this.x = null; return; }
    const vw = W / cam.z, vh = H / cam.z;
    if (!this.on) { this.wait -= dt; if (this.wait > 0) return; this.start(cam, vw, vh, cards); }
    if (!this.e) { const e = this.e = document.createElement('div'); e.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = SVG; this.s = e.firstChild; this.foam = e.querySelector('.foam'); }
    if (this.e.parentNode !== this.root) this.root.prepend(this.e); this.e.style.display = '';
    const D = P.shore + 150, look = k => cards.near(this.x + Math.cos(this.a + k) * 230, this.y + Math.sin(this.a + k) * 230);
    if (look(0) < D) this.a += (look(.5) > look(-.5) ? 1 : -1) * dt * .45; else this.a += (this.goal - this.a) * Math.min(1, dt * .08);
    this.x += Math.cos(this.a) * 34 * dt; this.y += Math.sin(this.a) * 34 * dt;
    let dh = this.a - this.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); this.h += dh * Math.min(1, dt * .6);
    const inView = Math.abs(this.x - cam.x) < vw * .5 + 160 && Math.abs(this.y - cam.y) < vh * .5 + 160; if (inView) this.seen = true;
    this.life += dt; if ((this.seen && !inView) || this.life > 160) { this.on = false; this.x = null; this.e.style.display = 'none'; this.wait = P.yacht * (.6 + .8 * Math.random()); return; }
    const sx = (this.x - cam.x) * cam.z + W / 2, sy = (this.y - cam.y) * cam.z + H / 2;
    this.e.style.transform = `translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0) scale(${(cam.z * .575).toFixed(3)})`;
    this.s.style.transform = `rotate(${(this.h * 180 / Math.PI).toFixed(2)}deg)`; this.foam.style.opacity = (.75 + .25 * Math.sin(t * 3.1)).toFixed(2);
  }
  // enter from just outside one side of the view, aimed across it
  start(cam, vw, vh, cards) {
    for (let k = 0; k < 30; k++) { const a = Math.random() * 6.283, R = Math.hypot(vw, vh) * .5 + 260; this.x = cam.x + Math.cos(a) * R; this.y = cam.y + Math.sin(a) * R; if (cards.near(this.x, this.y) > P.shore + 160) { const tx = cam.x + (Math.random() - .5) * vw * .5, ty = cam.y + (Math.random() - .5) * vh * .5; this.a = this.goal = Math.atan2(ty - this.y, tx - this.x); break; } }
    this.h = this.a; this.on = true; this.seen = false; this.life = 0;
  }
}
