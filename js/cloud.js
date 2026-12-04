// Now and then one soft white cloud drifts across, from right to left and a little down.
// It floats above everything; its shadow (same shape, much smaller, bluish, half see-through) slides over the sea and the islands.
import { P } from './params.js';
const DIR = (() => { const a = Math.atan2(.38, -1); return [Math.cos(a), Math.sin(a)]; })(), SPEED = 42, SH = [300, 330];
const NS = 'http://www.w3.org/2000/svg';
function shape(seed) { let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const out = [];
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + r() * .5; out.push([Math.cos(a) * (150 + r() * 70), Math.sin(a) * (55 + r() * 30), 90 + r() * 60, 70 + r() * 40]); }
  out.push([0, 0, 230, 110], [-60 + r() * 40, -30, 150, 90], [80 + r() * 40, -20, 140, 85]); return out; }
function svg(id, parts, fill, opacity, blur) {
  const e = document.createElementNS(NS, 'svg'); e.setAttribute('width', '1'); e.setAttribute('height', '1'); e.style.cssText = 'overflow:visible;position:absolute;left:0;top:0';
  e.innerHTML = `<defs><filter id="${id}" x="-50%" y="-80%" width="200%" height="260%"><feGaussianBlur stdDeviation="${blur}"/></filter></defs><g filter="url(#${id})" fill="${fill}" opacity="${opacity}">` + parts.map(([x, y, rx, ry]) => `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${rx.toFixed(0)}" ry="${ry.toFixed(0)}"/>`).join('') + '</g>'; return e; }
export class Cloud {
  constructor(root, sky) { this.root = root; this.sky = sky; this.wait = 4; this.on = false; }
  update(dt, t, cam, W, H) {
    if (P.cloud <= 0) { this.stop(); return; }
    if (!this.on) { this.wait -= dt; if (this.wait > 0) return; this.start(cam, W, H); }
    this.x += DIR[0] * SPEED * dt; this.y += DIR[1] * SPEED * dt; this.life += dt;
    const vw = W / cam.z, vh = H / cam.z, far = Math.hypot(vw, vh) * .5 + 700;
    if (this.life > 8 && Math.hypot(this.x - cam.x, this.y - cam.y) > far && (this.x - cam.x) * DIR[0] + (this.y - cam.y) * DIR[1] > 0) { this.stop(); this.wait = P.cloud * (.7 + .6 * Math.random()); return; }
    if (this.sh.parentNode !== this.root) this.root.insertBefore(this.sh, this.root.querySelector('.card'));
    const put = (e, x, y, k) => { e.style.transform = `translate3d(${((x - cam.x) * cam.z + W / 2).toFixed(1)}px,${((y - cam.y) * cam.z + H / 2).toFixed(1)}px,0) scale(${(cam.z * k).toFixed(4)})`; };
    put(this.cl, this.x, this.y, 1); put(this.sh, this.x + SH[0], this.y + SH[1], .55);
  }
  start(cam, W, H) {
    const vw = W / cam.z, vh = H / cam.z, R = Math.hypot(vw, vh) * .5 + 600, side = (Math.random() - .5) * vh * .5;
    this.x = cam.x - DIR[0] * R - DIR[1] * side; this.y = cam.y - DIR[1] * R + DIR[0] * side; this.life = 0; this.on = true;
    const parts = shape(1 + Math.floor(Math.random() * 1e6));
    this.cl = svg('cloudb', parts, '#ffffff', 1, 22); this.sh = svg('cloudsh', parts, '#15506d', .5, 16);
    this.sky.append(this.cl); this.root.insertBefore(this.sh, this.root.querySelector('.card'));
  }
  stop() { if (this.cl) { this.cl.remove(); this.sh.remove(); this.cl = this.sh = null; } this.on = false; }
}
