// Every tunable value. URL overrides (?shore=110); ?debug shows +/- buttons.
export const DEF = {
  shore: [84, 50, 180, 4], blend: [40, 14, 90, 2], rough: [26, 0, 60, 2], follow: [5, 1, 20, .5], swell: [34, 0, 120, 4], rise: [1.6, .4, 6, .2],
  waves: [1, 0, 3, .1], foam: [1, 0, 2, .1], caustic: [1, 0, 2, .1], ink: [1, 0, 2, .1], trees: [1, 0, 2, .1], flowers: [1, 0, 2, .1], wind: [1, 0, 4, .2], clouds: [.6, 0, 1.5, .1], paper: [1, 0, 2, .1], glints: [.6, 0, 1.8, .1],
  boats: [4, 0, 8, 1], whale: [1, 0, 2, .1], yacht: [60, 0, 600, 10], cloud: [180, 0, 900, 10], travel: [1.1, .2, 4, .1], wait: [70, 0, 600, 10], gap: [112, 80, 200, 4], grab: [40, 0, 120, 5],
};
const q = new URLSearchParams(location.search);
export const P = {};
for (const k in DEF) { const v = parseFloat(q.get(k)); P[k] = q.has(k) && Number.isFinite(v) ? Math.max(DEF[k][1], Math.min(DEF[k][2], v)) : DEF[k][0]; }
export const DEBUG = q.has('debug');
export function setParam(k, d) {
  P[k] = +Math.max(DEF[k][1], Math.min(DEF[k][2], P[k] + d * DEF[k][3])).toFixed(4);
  const u = new URL(location.href); u.searchParams.set(k, P[k]); history.replaceState(null, '', u);
}
