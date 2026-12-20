// Kiểm tra phần vật lí: node kiem-tra.js
require('./physics.js');
const P = globalThis.Physics, s = P.setup('Au', 5.5, .4);
let bad = 0;
const ok = (name, got, want, tol) => { const g = Math.abs(got - want) <= tol; if (!g) bad++; console.log(g ? 'ĐẠT ' : 'SAI ', name, got, '~', want); };
ok('D vàng 5,5 MeV (fm)', s.D, 41.37, .05);
for (const b of [5, 20, 60, 150]) ok(`quỹ đạo b=${b} fm (độ)`, P.orbit(b, s.D, 200, 2e5).angle / P.DEG, P.rutherfordAngle(b, s.D) / P.DEG, .5);
const N = 2e7; let a = 0, c = 0, t = 0, q = 0;
for (let i = 0; i < N; i++) { const x = P.sample('R', s); if (x > 10 * P.DEG) a++; if (x > Math.PI / 2) c++; const y = P.sample('T', s); q += y * y; if (y > 10 * P.DEG) t++; }
for (const [n, g, th] of [['>10°', a, 10], ['>90°', c, 90]]) { const e = N * P.pAbove('R', s, th * P.DEG); ok('Rutherford ' + n, g, e, 5 * Math.sqrt(e)); }
ok('Thomson >10°', t, 0, 0);
ok('Thomson lệch căn quân phương (độ)', Math.sqrt(q / N) / P.DEG, s.thT / P.DEG, .01);
console.log({ '1 trên': Math.round(1 / P.pAbove('R', s, Math.PI / 2)), thT: s.thT / P.DEG, 'θ max 1 ngtử': s.thMax / P.DEG, layers: s.layers, 'lg P_T(>90°)': P.log10AboveT(s, Math.PI / 2), R_A: s.R / 1e5 });
process.exit(bad ? 1 : 0);
