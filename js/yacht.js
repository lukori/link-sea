// A white motor yacht seen from above, about four rowboats long. Now and then it crosses the view in a long, calm line,
// steering round the islands, then leaves. The rowboats keep out of its way.
import { P } from './params.js';
const SVG = '<svg width="300" height="80" viewBox="-150 -40 300 80" style="overflow:visible;position:absolute;left:-150px;top:-40px">'
  + '<defs><filter id="yb" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="9"/></filter><filter id="yb2" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="5"/></filter></defs>'
  + '<path class="trail" d="M-70-13Q-120-15-200-14Q-240-11-280-5L-280 5Q-240 11-200 14-120 15-70 13Z" fill="#e9f7f7" filter="url(#yb)" opacity=".55"/>'
  + '<g class="foam" filter="url(#yb2)" fill="#f4fbfb">' + '<circle/>'.repeat(6) + '</g>'
  + '<g class="body">'
  + '<path d="M-124-19L40-22Q100-19 136 0 100 19 40 22L-124 19Q-128 0-124-19Z" fill="#fbfbf9"/>'
  + '<path d="M-124 0H136Q100-19 40-22L-124-19Q-127-10-124 0Z" fill="#d7dbda"/>'
  + '<path d="M-124-19L40-22Q100-19 136 0 100 19 40 22L-124 19Q-128 0-124-19Z" fill="none" stroke="#b9c0bf" stroke-width="1"/>'
  + '<rect x="-124" y="-17" width="26" height="34" rx="2" fill="#c08a52"/><g stroke="#9c6a35" stroke-width=".8" opacity=".75"><path d="M-124-9H-98M-124-1H-98M-124 7H-98"/></g>'
  + '<path d="M-96-16L10-17Q40-15 52 0 40 15 10 17L-96 16Z" fill="#ffffff" opacity=".9"/><path d="M-96 0H52Q40-15 10-17L-96-16Z" fill="#e4e8e7"/>'
  + '<path d="M-14-15Q20-15 30-5Q33 0 30 5Q20 15-14 15Q10 11 14 0 10-11-14-15Z" fill="#1e2a30"/>'
  + '<path d="M70-3L120-1M70 3L120 1" stroke="#c8cecd" stroke-width="1"/>'
  + '</g></svg>';
// The shadow of a hull: an SVG filter (CSS filters on SVG parts don't draw on iPhone). It falls the same way on the water
// whichever way the hull points, so its offset is turned against the hull's turn every frame.
let SHN = 0;
export function shadow(svg, body, o) { const id = 'hs' + (++SHN), NS = 'http://www.w3.org/2000/svg', f = document.createElementNS(NS, 'filter');
  f.id = id; f.setAttribute('x', '-50%'); f.setAttribute('y', '-50%'); f.setAttribute('width', '200%'); f.setAttribute('height', '200%');
  f.innerHTML = `<feOffset in="SourceAlpha" dx="0" dy="0" result="o"/><feFlood flood-color="rgb(29,85,96)" flood-opacity="${o}"/><feComposite in2="o" operator="in" result="s"/><feMerge><feMergeNode in="s"/><feMergeNode in="SourceGraphic"/></feMerge>`;
  (svg.querySelector('defs') || svg.insertBefore(document.createElementNS(NS, 'defs'), svg.firstChild)).append(f); body.setAttribute('filter', `url(#${id})`); return { off: f.firstChild, k: '' }; }
export function aim(sh, h, d) { const c = Math.cos(-h), s = Math.sin(-h), x = 6 / 12.5 * d, y = 11 / 12.5 * d, dx = (x * c - y * s).toFixed(1), dy = (x * s + y * c).toFixed(1), k = dx + ' ' + dy;
  if (k !== sh.k) { sh.k = k; sh.off.setAttribute('dx', dx); sh.off.setAttribute('dy', dy); } }
export class Yacht {
  constructor(root) { this.root = root; this.e = null; this.wait = 12 + Math.random() * 20; this.on = false; this.r = 95; this.x = null; }
  update(dt, t, cam, W, H, cards) {
    if (P.yacht <= 0) { if (this.e) this.e.style.display = 'none'; this.on = false; this.x = null; return; }
    const vw = W / cam.z, vh = H / cam.z;
    if (!this.on) { this.wait -= dt; if (this.wait > 0) return; this.start(cam, vw, vh, cards); }
    if (!this.e) { const e = this.e = document.createElement('div'); e.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = SVG; this.s = e.firstChild; this.foam = e.querySelector('.foam'); this.puffs = [...this.foam.children]; this.trail = e.querySelector('.trail'); this.body = e.querySelector('.body'); this.sh = shadow(this.s, this.body, .2); }
    if (this.e.parentNode !== this.root) this.root.prepend(this.e); this.e.style.display = '';
    const D = P.shore + 150, look = k => cards.near(this.x + Math.cos(this.a + k) * 230, this.y + Math.sin(this.a + k) * 230);
    if (look(0) < D) this.a += (look(.5) > look(-.5) ? 1 : -1) * dt * .45; else this.a += (this.goal - this.a) * Math.min(1, dt * .08);
    this.x += Math.cos(this.a) * 34 * dt; this.y += Math.sin(this.a) * 34 * dt;
    let dh = this.a - this.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); this.h += dh * Math.min(1, dt * .6);
    const inView = Math.abs(this.x - cam.x) < vw * .5 + 160 && Math.abs(this.y - cam.y) < vh * .5 + 160; if (inView) this.seen = true;
    this.life += dt; if ((this.seen && !inView) || this.life > 160) { this.on = false; this.x = null; this.e.style.display = 'none'; this.wait = P.yacht * (.6 + .8 * Math.random()); return; }
    const sx = (this.x - cam.x) * cam.z + W / 2, sy = (this.y - cam.y) * cam.z + H / 2;
    this.e.style.transform = `translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0) scale(${(cam.z * .575).toFixed(3)})`;
    this.s.style.transform = `rotate(${(this.h * 180 / Math.PI).toFixed(2)}deg)`; aim(this.sh, this.h, 12.5); this.churn(t); this.trail.style.opacity = (.225 + .05 * Math.sin(t * 1.7)).toFixed(3); this.trail.setAttribute('transform', `translate(-70 0) scale(${(1 + .12 * Math.sin(t * .9)).toFixed(3)} ${(1 + .1 * Math.sin(t * 1.3 + 1)).toFixed(3)}) translate(70 0)`);
  }
  // the churned water at the stern: puffs that are born small at the stern, swell, drift back and fade, one after another
  churn(t) { const n = this.puffs.length; this.puffs.forEach((c, i) => { const p = (t * .55 + i / n) % 1, sw = Math.sin(t * 2.6 + i * 1.7);
    c.setAttribute('cx', (-108 - p * 66).toFixed(1)); c.setAttribute('cy', (Math.sin(i * 2.3 + t * 1.9) * (3 + p * 7)).toFixed(1));
    c.setAttribute('r', ((7 + p * 12) * (1 + .18 * sw)).toFixed(1)); c.setAttribute('opacity', (.64 * Math.sin(Math.PI * Math.min(1, p * 1.25)) * (1 - p * .5) * (.85 + .15 * sw)).toFixed(3)); }); }
  // enter just outside the right edge and cross to the left, a little downwards
  start(cam, vw, vh, cards) {
    const dir = Math.atan2(.45, -1);
    for (let k = 0; k < 30; k++) { const side = (Math.random() - .5) * vh * .8; this.x = cam.x + vw * .5 + 260; this.y = cam.y - vh * .25 + side - 200; if (cards.near(this.x, this.y) > P.shore + 160) break; }
    this.a = this.goal = dir;
    this.h = this.a; this.on = true; this.seen = false; this.life = 0;
  }
}
