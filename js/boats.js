// Small wooden rowboats seen from above; they row slowly and keep away from the land.
import { P } from './params.js';
import { shadow, aim } from './yacht.js';
const OAR = (s) => `<g><animateTransform attributeName="transform" type="rotate" values="${-22 * s} -1 ${7 * s};${14 * s} -1 ${7 * s};${-22 * s} -1 ${7 * s}" dur="2.6s" repeatCount="indefinite"/><path d="M-1 ${7 * s}L-6 ${26 * s}" stroke="#b07a45" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="-6.8" cy="${29 * s}" rx="2.2" ry="4.6" transform="rotate(${-15 * s} -6.8 ${29 * s})" fill="#c38c55"/></g>`;
const SVG = '<svg width="90" height="70" viewBox="-50 -35 90 70" style="overflow:visible;position:absolute;left:-45px;top:-35px">'
  + '<g class="body">' + OAR(1) + OAR(-1)
  + '<path d="M-29-9Q-31 0-29 9L6 10.5Q24 9 33 0 24-9 6-10.5Z" fill="#8d5a2f"/>'
  + '<path d="M-26.5-7Q-28 0-26.5 7L6 8.3Q21 7 29 0 21-7 6-8.3Z" fill="#c8915a"/>'
  + '<g stroke="#a8713f" stroke-width=".6" opacity=".8" fill="none"><path d="M-27-3.4L6-4.2Q20-3.6 28-1.2M-27 0H29M-27 3.4L6 4.2Q20 3.6 28 1.2"/></g>'
  + '<g fill="#a5703f"><rect x="-23" y="-7.6" width="4.2" height="15.2" rx=".8"/><rect x="-3" y="-8.4" width="4.6" height="16.8" rx=".8"/><rect x="15" y="-7.6" width="4" height="15.2" rx=".8"/></g>'
  + '<g fill="#e7c393" opacity=".55"><rect x="-22.6" y="-7.4" width="1.3" height="14.8"/><rect x="-2.6" y="-8.2" width="1.4" height="16.4"/><rect x="15.4" y="-7.4" width="1.2" height="14.8"/></g>'
  + '<g><path d="M-7-3.5L-2-8.6M-7 3.5L-2 8.6" stroke="#e2b48c" stroke-width="1.5" stroke-linecap="round"/><ellipse cx="-8.5" cy="0" rx="3.6" ry="6.2" fill="#3d5a6c"/><ellipse cx="-9.5" cy="0" rx="1.6" ry="5" fill="#33505f" opacity=".6"/><circle cx="-8.2" cy="0" r="2.9" fill="#3b2a1f"/><circle cx="-7.6" cy="-.5" r="1" fill="#5a4231" opacity=".7"/></g>' + '<circle cx="-1" cy="-9.4" r=".9" fill="#ddd"/><circle cx="-1" cy="9.4" r=".9" fill="#ddd"/></g></svg>';
export class Boats {
  constructor(root) { this.root = root; this.b = []; }
  update(dt, t, cam, W, H, cards, big = []) {
    while (this.b.length > P.boats) this.b.pop().e.remove();
    while (this.b.length < P.boats) { const e = document.createElement('div'), n = this.b.length; e.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = SVG; this.root.prepend(e); const b = { e, s: e.firstChild, sh: shadow(e.firstChild, e.querySelector('.body'), .22), a: n * 2.4 + .3 }; this.place(b, cam, W, H, cards); b.h = b.a; this.b.push(b); }
    for (const b of this.b) {
      const vw = W / cam.z, vh = H / cam.z, D = P.shore + 80; if (Math.abs(b.x - cam.x) > vw * .5 + 260 || Math.abs(b.y - cam.y) > vh * .5 + 260) { this.place(b, cam, W, H, cards, true); b.h = b.a; }
      b.a += Math.sin(t * .13 + b.sd) * .05 * dt; const here = cards.near(b.x, b.y); if (here < D + 60) { const l = cards.near(b.x + Math.cos(b.a - .7) * 60, b.y + Math.sin(b.a - .7) * 60), r = cards.near(b.x + Math.cos(b.a + .7) * 60, b.y + Math.sin(b.a + .7) * 60); b.a += (r > l ? 1 : -1) * dt * .5 * Math.min(2, Math.max(.2, (D + 60 - here) / 60)); if (here < D) { const gx = cards.near(b.x + 4, b.y) - cards.near(b.x - 4, b.y), gy = cards.near(b.x, b.y + 4) - cards.near(b.x, b.y - 4), m = Math.hypot(gx, gy) || 1, q = Math.min(60, (D - here) * .8) * dt; b.x += gx / m * q; b.y += gy / m * q; } }
      /* keep clear of the other boats and of anything big (the yacht): push apart and turn away */
      for (const o of [...this.b, ...big]) { if (o === b || o.x == null) continue; const dx = b.x - o.x, dy = b.y - o.y, dd = Math.hypot(dx, dy) || .01, R = o.r || 46; if (dd < R + 40) { const ahead = Math.cos(b.a) * -dx + Math.sin(b.a) * -dy; if (ahead > 0) b.a += (Math.cos(b.a) * dy - Math.sin(b.a) * dx > 0 ? 1 : -1) * dt * 1.4; }
        if (dd < R) { const q = Math.min(R - dd, 60 * dt) * (o.r ? 1 : .5); b.x += dx / dd * q; b.y += dy / dd * q; } }
      const pulse = .75 + .5 * Math.max(0, Math.sin((t / 2.6) * Math.PI * 2 + 1.2)); b.x += Math.cos(b.a) * 12 * pulse * dt; b.y += Math.sin(b.a) * 12 * pulse * dt;
      let dh = b.a - b.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); b.h += dh * Math.min(1, dt * 1.2);
      const sx = (b.x - cam.x) * cam.z + W / 2, sy = (b.y - cam.y) * cam.z + H / 2; b.e.style.transform = `translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0) scale(${(cam.z * .575).toFixed(3)})`;
      const rot = b.h + Math.sin(t * 1.1 + b.sd) * 2 * Math.PI / 180; b.s.style.transform = `rotate(${(rot * 180 / Math.PI).toFixed(2)}deg)`; aim(b.sh, rot, 9);
    }
  }
  place(b, cam, W, H, cards, edge) { const vw = W / cam.z, vh = H / cam.z; b.sd = Math.random() * 9; for (let k = 0; k < 60; k++) { b.x = cam.x + (Math.random() - .5) * vw * .86; b.y = cam.y + (Math.random() - .5) * vh * .8; if (edge) { const s = Math.random() < .5 ? -1 : 1; b.x = cam.x + s * (vw * .5 + 120); b.a = s > 0 ? Math.PI : 0; } if (cards.near(b.x, b.y) > P.shore + 110 && this.b.every(o => o === b || o.x == null || Math.hypot(o.x - b.x, o.y - b.y) > 80)) return; } }
}
