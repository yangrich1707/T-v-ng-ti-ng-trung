// MÔ-ĐUN KIẾN TRÚC VIỆT (Văn Miếu – Quốc Tử Giám), dựng theo ảnh chụp: trụ gạch chạm mây, mái ngói nung, rồng chầu mặt nguyệt.
// Gốc toạ độ ở mặt đất (đặt tại y=1), mặt tiền hướng +z. Trả về {net, mang, den} như mo-dun.js.
import * as THREE from 'three';
import { V, CO, gl, mau, Net, Mang, meshNet, rng, tron, vatLieu } from './loi.js';
import { mai } from './mo-dun.js';
export const SAC = { ngoi: '#b9552f', ngoiToi: '#5a2119', son: '#98251b', sonToi: '#4b1017', gach: '#74382c', da: '#8089ab', vua: '#b7b6c4', reu: '#1f6a4c', co: '#123f38', toi: '#1a0d1c' };
const NGOI = { c1: SAC.ngoi, c2: SAC.ngoiToi, cong: 1.3 };
export const o4 = (net, a, b, y, o) => net.ve([V(-a, y, b), V(a, y, b), V(a, y, -b), V(-a, y, -b), V(-a, y, b)], o);
export const oCN = (net, q, x0, y0, x1, y1, o) => net.ve([q(x0, y0), q(x1, y0), q(x1, y1), q(x0, y1), q(x0, y0)], o);
export const cuon = (q, x, y, r, chieu = 1, vong = 1.5) => Array.from({ length: 12 }, (_, i) => { const a = i / 11 * Math.PI * vong, k = r * (1 - i / 11 * .68); return q(x + Math.cos(a) * k * chieu, y + Math.sin(a) * k); });

// Đầu đao: ngọn mây cuộn ở góc mái
export function dao(net, x, y, z, k = 1) {
  const L = Math.hypot(x, z), u = V(x / L, 0, z / L), q = (a, b) => V(x, y, z).addScaledVector(u, a * k).add(V(0, b * k, 0));
  net.ve([q(-.5, -.12), q(0, .05), q(.28, .38), q(.2, .78), q(-.1, .86), q(-.2, .62), q(-.02, .52)], { r: .07 * k, cong: true, nhon: .5 });
  for (const [a, b, c, d] of [[.2, .3, .55, .42], [.24, .6, .5, .86], [.02, .84, .08, 1.18]]) net.ve([q(a, b), q(c, d)], { r: .04 * k, nhon: .25 });
}
// Bờ nóc có hai rồng chầu mặt nguyệt
export function nocRong(net, nua, y, z = 0, k = 1) {
  for (const dy of [0, .26 * k]) net.ve([V(-nua, y + dy, z), V(nua, y + dy, z)], { r: .1 * k });
  for (const s of [-1, 1]) {
    const P = (u) => V(s * nua * (1 - .7 * u), y + k * (.55 + .2 * Math.sin(u * 7.5) + .55 * Math.pow(u, 3)), z), p = []; for (let i = 0; i <= 14; i++) p.push(P(i / 14));
    net.ve([V(s * nua, y, z), V(s * (nua + .25 * k), y + .6 * k, z), V(s * (nua + .1 * k), y + 1.15 * k, z), V(s * (nua - .25 * k), y + 1.05 * k, z), V(s * (nua - .15 * k), y + .75 * k, z)], { r: .075 * k, cong: true, nhon: .5 });
    net.ve(p, { r: .085 * k, cong: true }); const d = P(1);
    for (let i = 1; i < 13; i++) { const a = P(i / 13); net.ve([a, a.clone().add(V(s * .16 * k, .3 * k, 0))], { r: .034 * k, nhon: .2 }); }
    net.ve([d, d.clone().add(V(-s * .28 * k, .1 * k, 0)), d.clone().add(V(-s * .36 * k, -.08 * k, 0))], { r: .07 * k, nhon: .5 }); net.ve([d, d.clone().add(V(s * .22 * k, .42 * k, 0))], { r: .04 * k, nhon: .2 }); // mõm, sừng
  }
  const c = V(0, y + 1.0 * k, z), v = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 2; v.push(V(Math.cos(a) * .3 * k, c.y + Math.sin(a) * .3 * k, z)); } net.ve(v, { r: .055 * k }); net.ve([V(0, y + .2, z), V(0, c.y - .3 * k, z)], { r: .07 * k });
  for (const a of [.5, 1.05, 1.57, 2.09, 2.64]) net.ve([V(Math.cos(a) * .36 * k, c.y + Math.sin(a) * .36 * k, z), V(Math.cos(a) * .66 * k, c.y + Math.sin(a) * .74 * k, z)], { r: .05 * k, nhon: .15 });
}
export function maiViet(net, mang, { y, ngoai, trong, h, vut = .7, ngoi = .5, noc = 0, kd = .9, mauNgoi = NGOI }) {
  mai(net, mang, { y, ngoai, trong, h, vut, ngoi, ...mauNgoi }); for (const a of [-1, 1]) for (const b of [-1, 1]) dao(net, a * (ngoai[0] + vut * .45), y + vut, b * (ngoai[1] + vut * .45), kd);
  if (noc) nocRong(net, trong[0], y + h + .05, 0, noc);
}
const bacThem = (net, mang, z, s, rong, cao, n = 3) => { for (let i = 0; i < n; i++) { const h = cao * (n - i) / (n + 1), zz = z + s * (i + .5) * .42; mang.hop(0, 0, zz, rong, h, .42, SAC.da); net.ve([V(-rong / 2, h, zz + s * .21), V(rong / 2, h, zz + s * .21)], { r: .03 }); } };

// ---------- KHUÊ VĂN CÁC ----------
export function khueVan({ seed = 41 } = {}) {
  const net = new Net(seed), mang = new Mang(), den = [], B = .9, C = B + 4.1, S = 5.42;
  mang.hop(0, 0, 0, 10.6, .45, 10.6, SAC.da); mang.hop(0, .45, 0, 9.2, .45, 9.2, SAC.da); o4(net, 5.3, 5.3, .46, { r: .045 }); o4(net, 4.6, 4.6, B + .01, { r: .05 }); for (const s of [-1, 1]) bacThem(net, mang, s * 5.3, s, 4.4, .8);
  for (let i = -3; i <= 3; i++) { net.ve([V(i * 1.25, B + .01, -4.4), V(i * 1.25, B + .01, 4.4)], { r: .012, mau: '#c7a878' }); net.ve([V(-4.4, B + .01, i * 1.25), V(4.4, B + .01, i * 1.25)], { r: .012, mau: '#c7a878' }); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { // bốn trụ gạch vuông chạm mây
    const X = sx * 2.85, Z = sz * 2.85, w = .56; mang.hop(X, B, Z, w * 2, C - B, w * 2, SAC.vua);
    for (const a of [-w, w]) for (const b of [-w, w]) net.ve([V(X + a, B, Z + b), V(X + a, C, Z + b)], { r: .045 }); o4({ ve: (p, o) => net.ve(p.map((v) => v.add(V(X, 0, Z))), o) }, w + .06, w + .06, B + .12, { r: .05 });
    for (let f = 0; f < 4; f++) { const m = new THREE.Matrix4().makeRotationY(f * Math.PI / 2).setPosition(X, 0, Z), q = (x, y) => V(x, y, w + .03).applyMatrix4(m);
      net.ve([q(-.38, B + .4), q(.38, B + .4), q(.38, C - .62), q(.2, C - .42), q(-.2, C - .42), q(-.38, C - .62), q(-.38, B + .4)], { r: .026 });
      for (let i = 0; i < 5; i++) { const y = B + .85 + i * .58, s = i % 2 ? 1 : -1; net.ve(cuon(q, s * .07, y, .2, s), { min: 20, r: .024, cong: true, nhon: .5 }); net.ve([q(-s * .28, y - .2), q(-s * .1, y - .02), q(-s * .27, y + .2)], { r: .018, cong: true }); } }
  }
  for (const s of [-1, 1]) { mang.hop(0, C - .4, s * 2.85, 4.6, .4, .34, SAC.son); mang.hop(s * 2.85, C - .4, 0, .34, .4, 4.6, SAC.son); for (const y of [C - .4, C - .06]) { net.ve([V(-2.3, y, s * 3.04), V(2.3, y, s * 3.04)], { r: .03 }); net.ve([V(s * 3.04, y, -2.3), V(s * 3.04, y, 2.3)], { r: .03 }); } }
  // sàn gác và lan can con tiện
  mang.hop(0, C, 0, 7.3, .42, 7.3, SAC.son); o4(net, 3.66, 3.66, C + .03, { r: .05 }); o4(net, 3.66, 3.66, S, { r: .06 });
  for (let f = 0; f < 4; f++) {
    const m = new THREE.Matrix4().makeRotationY(f * Math.PI / 2), q3 = (x, y, z) => V(x, y, z).applyMatrix4(m), q = (x, y) => q3(x, y, 3.68);
    const s = []; for (let i = 0; i <= 44; i++) s.push(q(-3.5 + 7 * i / 44, C + .21 + .1 * Math.sin(i * 1.14))); net.ve(s, { r: .022, cong: true });
    const l = (x, y) => q3(x, y, 3.5); mang.tu(l(-3.5, S + .74), l(3.5, S + .74), l(3.5, S + .86), l(-3.5, S + .86), SAC.son); mang.tu(l(-3.5, S + .1), l(3.5, S + .1), l(3.5, S + .2), l(-3.5, S + .2), SAC.son);
    for (const y of [S + .88, S + .15]) net.ve([l(-3.5, y), l(3.5, y)], { r: .036 });
    for (let i = 0; i <= 24; i++) { const x = -3.5 + 7 * i / 24, tru = i % 8 === 0; net.ve([l(x, S), l(x, S + (tru ? 1.12 : .8))], { r: tru ? .07 : .032, mau: tru ? '#fff' : '#e08a62' }); }
    // thân gác: ván đỏ, khung vuông, vòng tròn toả tia như sao Khuê
    const g = (x, y, z = 2.35) => q3(x, y, z), T = 8.15, cy = 6.78, h = 1.27;
    for (const k of [-1, 1]) { mang.tu(g(k * h, S), g(k * 2.35, S), g(k * 2.35, T), g(k * h, T), SAC.son); oCN(net, (x, y) => g(x, y, 2.39), k * 1.5, S + .3, k * 2.15, T - .3, { r: .024 }); for (let i = 0; i < 4; i++) net.ve(cuon((x, y) => g(x, y, 2.4), k * 1.82, S + .72 + i * .48, .12, k, 1.3), { min: 20, r: .018, cong: true }); net.ve([g(k * 2.37, S), g(k * 2.37, T)], { r: .07 }); }
    mang.tu(g(-h, cy + h), g(h, cy + h), g(h, T), g(-h, T), SAC.son); mang.tu(g(-h, S), g(h, S), g(h, cy - h), g(-h, cy - h), SAC.son);
    mang.tu(g(-h, cy - h, 2.12), g(h, cy - h, 2.12), g(h, cy + h, 2.12), g(-h, cy + h, 2.12), SAC.toi, 2, 1, 1); oCN(net, (x, y) => g(x, y, 2.39), -h, cy - h, h, cy + h, { r: .06 });
    const ca = (r, n = 48) => Array.from({ length: n + 1 }, (_, i) => g(Math.cos(i / n * 6.2832) * r, cy + Math.sin(i / n * 6.2832) * r, 2.37)), a = ca(.84), b = ca(1.0); for (let i = 0; i < 48; i++) mang.tu(a[i], a[i + 1], b[i + 1], b[i], SAC.sonToi); net.ve(ca(.84, 24), { cong: true, min: 48, r: .035 }); net.ve(ca(1.01, 24), { cong: true, min: 48, r: .04 });
    for (let i = 0; i < 12; i++) { const t = (i + .5) / 12 * 6.2832, k = Math.min(h / Math.abs(Math.cos(t)), h / Math.abs(Math.sin(t))); net.ve([g(Math.cos(t) * 1.0, cy + Math.sin(t) * 1.0, 2.37), g(Math.cos(t) * k, cy + Math.sin(t) * k, 2.37)], { r: .06, mau: '#d8774f' }); }
    for (const k of [-1, 1]) net.ve([g(k * 2.3, 7.1, 2.3), g(k * 2.9, 7.75, 2.9), g(k * 3.8, 8.1, 3.8)], { r: .07, cong: true }); // kẻ đỡ mái
  }
  maiViet(net, mang, { y: 8.15, ngoai: [4.25, 4.25], trong: [2.55, 2.55], h: 1.15, vut: .7, ngoi: .44 });
  mang.hop(0, 9.1, 0, 5.0, .62, 5.0, SAC.sonToi); o4(net, 2.52, 2.52, 9.34, { r: .04 }); o4(net, 2.52, 2.52, 9.66, { r: .04 });
  maiViet(net, mang, { y: 9.68, ngoai: [3.3, 3.3], trong: [1.75, .06], h: 1.75, vut: .65, ngoi: .44, noc: .82 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) den.push(V(a * 3.75, 7.35, b * 3.75)); return { net, mang, den };
}

// Mặt tường có cửa vòm. q(x,y) → Vector3; a: nửa bề rộng cửa; y1: chân vòm
function matVom(mang, q, W, H, a, y1, c, N = 28) {
  for (const s of [-1, 1]) mang.tu(q(s * W / 2, 0), q(s * a, 0), q(s * a, H), q(s * W / 2, H), c);
  for (let i = 0; i < N; i++) { const t0 = Math.PI * (1 - i / N), t1 = Math.PI * (1 - (i + 1) / N), x0 = Math.cos(t0) * a, x1 = Math.cos(t1) * a; mang.tu(q(x0, y1 + Math.sin(t0) * a), q(x1, y1 + Math.sin(t1) * a), q(x1, H), q(x0, H), c); }
}
export const duongVom = (a, y0, y1, n = 24) => [[-a, y0], ...Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI * (1 - i / n); return [Math.cos(t) * a, y1 + Math.sin(t) * a]; }), [a, y0]];
export function oVom(net, mang, q, cx, a, y0, y1, kieu = 2) { // ô vòm sáng trên gác
  const d = duongVom(a, y0, y1), c = [0, (y0 + y1 + a) / 2], H = y1 + a - y0, uv = ([x, y]) => [.5 + x / (2.2 * a), .5 + (y - c[1]) / H * .9]; for (let i = 0; i < d.length - 1; i++) mang.tam(q(cx, c[1]), q(cx + d[i][0], d[i][1]), q(cx + d[i + 1][0], d[i + 1][1]), SAC.toi, kieu, [[.5, .5], uv(d[i]), uv(d[i + 1])]);
  net.ve(d.map(([x, y]) => q(cx + x, y)), { cong: true, min: 36, r: .05 });
}
// ---------- VĂN MIẾU MÔN: cổng hai tầng, cửa vòm đi xuyên được ----------
export function congChinh({ seed = 51, phuDieu = false } = {}) { // phuDieu: chừa ô tường trái mặt trước để gắn phù điêu
  const net = new Net(seed), mang = new Mang(), den = [], W = 10.4, H = 5.7, D = 4.4, a = 1.65, y1 = 3.0, c = SAC.vua;
  for (const s of [1, -1]) {
    const q = (x, y, k = 0) => V(x * s, y, s * (D / 2 + k)), n = (k) => (x, y) => q(x, y, k); matVom(mang, n(0), W, H, a, y1, c);
    net.ve(duongVom(a, 0, y1).map(([x, y]) => q(x, y, .03)), { cong: true, min: 48, r: .08 }); net.ve(duongVom(a + .32, 0, y1).map(([x, y]) => q(x, y, .03)), { cong: true, min: 48, r: .035 });
    for (const k of [-1, 1]) { net.ve([q(k * W / 2, 0, .02), q(k * W / 2, H, .02)], { r: .08 }); // câu đối hai bên và ô chữ thọ
      mang.tu(q(k * 2.3, .7, .05), q(k * 2.85, .7, .05), q(k * 2.85, 4.5, .05), q(k * 2.3, 4.5, .05), '#d8d2c8'); oCN(net, n(.08), k * 2.3, .7, k * 2.85, 4.5, { r: .035 }); for (let i = 0; i < 6; i++) { const e = i % 2 ? 1 : -1, y = 4.1 - i * .6; net.ve(cuon((x, y2) => q(k * 2.575 + x, y2, .09), e * .04, y, .15, e, 1.6), { min: 20, r: .022, cong: true, nhon: .5, mau: '#a8743c' }); net.ve([q(k * 2.575 - e * .16, y - .14, .09), q(k * 2.575, y - .27, .09), q(k * 2.575 + e * .15, y - .4, .09)], { r: .016, cong: true, mau: '#a8743c' }); }
      const X = k * 4.0; if (phuDieu && s > 0 && k < 0) { oCN(net, n(.05), X - .98, 1.45, X + .98, 3.85, { r: .055 }); for (let i = 0; i < 7; i++) { const x = X - .78 + i * .26; net.ve(cuon((a2, b2) => q(a2, b2, .07), x, 1.68 + .1 * (i % 2), .17, i % 2 ? 1 : -1, 1.5), { min: 20, r: .028, cong: true, nhon: .5 }); } continue; }
      for (const r of [.72, .5, .27]) oCN(net, n(.05), X - r, 2.6 - r * 1.15, X + r, 2.6 + r * 1.15, { r: r > .6 ? .05 : .03 }); net.ve([q(X, 1.8, .05), q(X, 3.4, .05)], { r: .026 }); net.ve([q(X - .7, 2.6, .05), q(X + .7, 2.6, .05)], { r: .026 }); oCN(net, n(.05), X - .85, 4.2, X + .85, 4.9, { r: .03 }); }
    for (const y of [H - .25, H]) net.ve([q(-W / 2 - .1, y, .1), q(W / 2 + .1, y, .1)], { r: .07 });
    den.push(q(-3.4, 4.1, .55), q(3.4, 4.1, .55));
  }
  const dv = duongVom(a, 0, y1); for (let i = 0; i < dv.length - 1; i++) mang.tu(V(dv[i][0], dv[i][1], D / 2), V(dv[i + 1][0], dv[i + 1][1], D / 2), V(dv[i + 1][0], dv[i + 1][1], -D / 2), V(dv[i][0], dv[i][1], -D / 2), '#6b4450'); // lòng vòm
  for (const s of [-1, 1]) mang.tu(V(s * W / 2, 0, D / 2), V(s * W / 2, 0, -D / 2), V(s * W / 2, H, -D / 2), V(s * W / 2, H, D / 2), c); mang.tu(V(-W / 2, H, D / 2), V(W / 2, H, D / 2), V(W / 2, H, -D / 2), V(-W / 2, H, -D / 2), SAC.da);
  // lan can gác và tầng trên ba vòm, treo chuông
  const w2 = 6.8, d2 = 2.9, T = 9.15; for (const s of [-1, 1]) { mang.hop(0, H, s * (D / 2 - .1), W, .8, .16, c); for (const y of [H + .12, H + .8]) net.ve([V(-W / 2, y, s * (D / 2 + .01)), V(W / 2, y, s * (D / 2 + .01))], { r: .04 }); for (let i = 0; i <= 12; i++) { const x = -W / 2 + W * i / 12; net.ve([V(x, H, s * D / 2), V(x, H + .95, s * D / 2)], { r: i % 3 ? .025 : .06 }); if (i < 12 && i % 3 === 1) net.ve(cuon((x2, y2) => V(x2, y2, s * (D / 2 + .01)), x + .43, H + .45, .2, 1, 2), { min: 20, r: .022, cong: true }); } }
  mang.hop(0, H, 0, w2, T - H, d2, c);
  for (const s of [1, -1]) { const q = (x, y) => V(x * s, y, s * (d2 / 2 + .03)); oVom(net, mang, q, 0, .82, H + .25, 7.55); for (const k of [-1, 1]) { oVom(net, mang, q, k * 2.3, .52, H + .35, 7.45); for (const x of [1.28, 3.3]) net.ve([q(k * x, H), q(k * x, T)], { r: .055 }); } net.ve([q(-w2 / 2, T - .3), q(w2 / 2, T - .3)], { r: .05 });
    const z = s * (d2 / 2 + .07), ch = [[-.16, 7.95], [-.3, 7.7], [-.34, 7.0], [-.46, 6.72], [.46, 6.72], [.34, 7.0], [.3, 7.7], [.16, 7.95]]; for (let i = 1; i < ch.length - 1; i++) mang.tam(V(ch[0][0], ch[0][1], z), V(ch[i][0], ch[i][1], z), V(ch[i + 1][0], ch[i + 1][1], z), '#3c2417'); net.ve([...ch, ch[0]].map(([x, y]) => V(x, y, z + s * .03)), { r: .035 }); net.ve([V(0, 7.95, z), V(0, 8.35, z)], { r: .04 }); }
  maiViet(net, mang, { y: T, ngoai: [4.35, 2.5], trong: [2.9, .06], h: 1.55, vut: .95, ngoi: .5, noc: 1.05, kd: 1.05 });
  for (const k of [-1, 1]) { const X = k * 6.5, Z = 1.3; // trụ biểu cao hai bên
    mang.hop(X, 0, Z, 1.5, .9, 1.5, SAC.da); mang.hop(X, .9, Z, 1.02, 6.2, 1.02, c); mang.hop(X, 7.1, Z, 1.34, 1.15, 1.34, c); mang.hop(X, 8.25, Z, .9, .3, .9, SAC.da);
    for (const i of [-1, 1]) for (const j of [-1, 1]) { net.ve([V(X + i * .51, .9, Z + j * .51), V(X + i * .51, 7.1, Z + j * .51)], { r: .05 }); net.ve([V(X + i * .67, 7.1, Z + j * .67), V(X + i * .67, 8.25, Z + j * .67)], { r: .05 }); }
    const vg = { ve: (p, o) => net.ve(p.map((v) => v.add(V(X, 0, Z))), o) }; for (const [r, y] of [[.76, .9], [.68, 7.1], [.68, 8.25], [.46, 8.55]]) o4(vg, r, r, y, { r: .05 }); const f = (x, y) => V(X + x, y, Z + .55); oCN(net, f, -.3, 1.5, .3, 6.6, { r: .028 }); for (let i = 0; i < 8; i++) { const e = i % 2 ? 1 : -1, y = 6.15 - i * .6; net.ve(cuon(f, e * .04, y, .17, e, 1.6), { min: 20, r: .024, cong: true, nhon: .5 }); net.ve([f(-e * .18, y - .15), f(0, y - .28), f(e * .17, y - .42)], { r: .017, cong: true }); }
    net.ve(cuon((x, y) => V(X + x, y, Z + .7), 0, 7.68, .3, k, 2), { min: 20, r: .03, cong: true }); for (const t of [-.5, 0, .5]) net.ve([V(X + t * .5, 8.55, Z), V(X + t * 1.1, 9.0, Z), V(X + t * .5, 9.5, Z), V(X + t * .1, 9.85, Z)], { r: .065, cong: true, nhon: .3 }); }
  return { net, mang, den };
}

// ---------- TƯỜNG GẠCH ----------
export function tuong(net, mang, x0, x1, z, h = 2.7, r = rng(5)) {
  const x = (x0 + x1) / 2, w = Math.abs(x1 - x0), a = Math.min(x0, x1); mang.hop(x, 0, z, w, h, .7, SAC.gach); mang.hop(x, h, z, w, .22, 1.0, SAC.ngoiToi);
  for (const s of [-1, 1]) { for (const [y, rr, d] of [[h, .05, .37], [h + .22, .07, .5]]) net.ve([V(a, y, z + s * d), V(a + w, y, z + s * d)], { r: rr }); const n = Math.round(w * 1.5); for (let i = 0; i < n; i++) { const X = a + r() * (w - 1), Y = .25 + Math.floor(r() * 9) * .27; net.ve([V(X, Y, z + s * .37), V(X + .3 + r() * .5, Y, z + s * .37)], { r: .013, mau: '#c98a5c' }); } }
}
// ---------- NHÀ GỖ NHIỀU GIAN (Đại Trung Môn, Đại Thành Môn, Bái Đường) ----------
export function nhaGian({ gian = 3, rong = 11, sau = 6, cao = 3.8, seed = 61, kin = false, noc = .9, ngoi = .55 } = {}) {
  const net = new Net(seed), mang = new Mang(), den = [], b = rong / gian, Y = .5;
  mang.hop(0, 0, 0, rong + 1.8, Y, sau + 1.8, SAC.da); o4(net, rong / 2 + .9, sau / 2 + .9, Y, { r: .05 }); for (const s of [-1, 1]) bacThem(net, mang, s * (sau / 2 + .9), s, b * 1.05, .42, 2);
  for (const z of [-sau / 2, 0, sau / 2]) for (let i = 0; i <= gian; i++) { const x = -rong / 2 + i * b; mang.hop(x, Y, z, .4, cao - Y, .4, SAC.son); mang.hop(x, Y, z, .62, .18, .62, SAC.da); for (const s of [-.2, .2]) for (const t of [-.2, .2]) net.ve([V(x + s, Y + .2, z + t), V(x + s, cao, z + t)], { r: .03 }); }
  for (const z of [-sau / 2, sau / 2]) { const s = Math.sign(z); mang.hop(0, cao - .55, z, rong, .5, .26, SAC.son); for (const y of [cao - .55, cao - .06]) net.ve([V(-rong / 2, y, z + s * .16), V(rong / 2, y, z + s * .16)], { r: .035 }); for (let i = 0; i < gian; i++) { const c = -rong / 2 + (i + .5) * b, p = []; for (let j = 0; j <= 12; j++) p.push(V(c - b * .42 + b * .84 * j / 12, cao - .31 + .1 * Math.sin(j * 1.05), z + s * .17)); net.ve(p, { r: .022, cong: true }); if (i !== (gian >> 1) || gian > 3) den.push(V(c, cao - 1.15, z + s * .7)); } }
  for (const s of [-1, 1]) mang.tu(V(s * rong / 2, Y, -sau / 2), V(s * rong / 2, Y, sau / 2), V(s * rong / 2, cao, sau / 2), V(s * rong / 2, cao, -sau / 2), SAC.vua);
  for (let i = 0; i < gian; i++) { const x0 = -rong / 2 + i * b + .3, x1 = x0 + b - .6, giua = i === gian >> 1; if (giua && !kin) continue; // cửa bức bàn sáng ánh đèn
    mang.tu(V(x0, Y + .1, 0), V(x1, Y + .1, 0), V(x1, cao - .6, 0), V(x0, cao - .6, 0), '#ffb050', 1, x1 - x0, cao - .7 - Y); for (const z of [-.05, .05]) { oCN(net, (x, y) => V(x, y, z), x0, Y + .1, x1, cao - .6, { r: .04 }); for (const k of [.25, .5, .75]) net.ve([V(tron(x0, x1, k), Y + .1, z), V(tron(x0, x1, k), cao - .6, z)], { r: .03 }); } }
  maiViet(net, mang, { y: cao, ngoai: [rong / 2 + 1.25, sau / 2 + 1.5], trong: [rong / 2 - .5, .06], h: sau * .36 + .9, vut: .6, ngoi, noc }); return { net, mang, den };
}
// ---------- NHÀ BIA: mái dài, cột thưa, bia xếp bên trong ----------
export function nhaBia({ dai = 12, sau = 5.4, seed = 71 } = {}) {
  const net = new Net(seed), mang = new Mang(), den = [], n = Math.round(dai / 2.4), b = dai / n, H = 3.25; mang.hop(0, 0, 0, dai + .8, .3, sau + .9, SAC.da); net.ve([V(-dai / 2 - .4, .31, sau / 2 + .45), V(dai / 2 + .4, .31, sau / 2 + .45)], { r: .05 });
  for (const z of [-sau / 2 + .1, sau / 2 - .1]) for (let i = 0; i <= n; i++) { const x = -dai / 2 + i * b; mang.hop(x, .3, z, .3, H - .3, .3, '#5b2b22'); mang.hop(x, .3, z, .5, .15, .5, SAC.da); for (const s of [-.15, .15]) net.ve([V(x + s, .45, z + .16 * Math.sign(z)), V(x + s, H, z + .16 * Math.sign(z))], { r: .03 }); if (z > 0 && i < n && i % 2 === 0) den.push(V(x + b / 2, H - .75, z + .55)); }
  mang.tu(V(-dai / 2, .3, -sau / 2), V(dai / 2, .3, -sau / 2), V(dai / 2, H, -sau / 2), V(-dai / 2, H, -sau / 2), '#3a2230'); for (const y of [H - .3, H]) net.ve([V(-dai / 2, y, sau / 2), V(dai / 2, y, sau / 2)], { r: .04 });
  mang.tu(V(-dai / 2, H - .02, -sau / 2), V(dai / 2, H - .02, -sau / 2), V(dai / 2, H - .02, sau / 2), V(-dai / 2, H - .02, sau / 2), '#2c1719');
  maiViet(net, mang, { y: H, ngoai: [dai / 2 + .6, sau / 2 + .95], trong: [dai / 2 - .15, .06], h: 2.15, vut: .4, ngoi: .5, kd: .6 }); for (const dy of [.05, .3]) net.ve([V(-dai / 2 + .1, H + 2.15 + dy, 0), V(dai / 2 - .1, H + 2.15 + dy, 0)], { r: .09 }); return { net, mang, den };
}
export function dinhBia({ seed = 75 } = {}) { // đình vuông giữa hai nhà bia
  const net = new Net(seed), mang = new Mang(), H = 4.1, w = 2.3; mang.hop(0, 0, 0, 5.6, .45, 5.6, SAC.da); o4(net, 2.8, 2.8, .46, { r: .05 });
  for (const s of [1, -1]) { const q = (x, y, k = 0) => V(x, y, s * (w + k)); matVom(mang, (x, y) => q(x, y + .45), 2 * w, H - .45, .95, 1.75, SAC.vua); net.ve(duongVom(.95, .45, 2.2).map(([x, y]) => q(x, y, .03)), { cong: true, min: 48, r: .055 }); for (const k of [-1, 1]) { net.ve([q(k * w, .45, .02), q(k * w, H, .02)], { r: .06 }); oCN(net, (x, y) => q(x, y, .04), k * 1.3, 1, k * 1.95, 3.4, { r: .03 }); mang.tu(V(k * w, .45, w), V(k * w, .45, -w), V(k * w, H, -w), V(k * w, H, w), SAC.vua); } }
  oVom(net, mang, (x, y) => V(x, y, 0), 0, 1.2, .45, 2.1); maiViet(net, mang, { y: H, ngoai: [3.3, 3.3], trong: [1.2, .06], h: 2, vut: .7, ngoi: .5, noc: .6, kd: .7 }); return { net, mang, den: [V(-1.7, 3.2, 2.9), V(1.7, 3.2, 2.9)] };
}
// ---------- BIA TIẾN SĨ TRÊN LƯNG RÙA ----------
export function elip(mang, c, r, h, nu = 10, nv = 5, v0 = 0) { const p = (i, j) => { const a = i / nu * 6.2832, b = tron(v0, 1, j / nv) * Math.PI / 2; return V(c.x + Math.cos(a) * Math.cos(b) * r.x, c.y + Math.sin(b) * r.y, c.z + Math.sin(a) * Math.cos(b) * r.z); }; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) mang.tu(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), h); }
export const BIA = { w: .98, y0: .46, y1: 1.72, dinh: .58, z: .12 };
export function biaRua({ seed = 81, ky = true } = {}) {
  const net = new Net(seed), mang = new Mang(), { w, y0, y1, dinh, z } = BIA, R = V(.64, .36, 1.0), c = V(0, .14, .3), TR = { tre: .4 };
  mang.hop(0, 0, .25, 1.3, .14, 2.1, '#59618a'); elip(mang, c, R, '#8087a4'); elip(mang, V(0, .36, 1.5), V(.2, .2, .36), '#8d94b0', 8, 4, -.9); for (const a of [-1, 1]) for (const b of [-.35, .95]) elip(mang, V(a * .6, .12, b), V(.16, .13, .24), '#747c9c', 6, 3);
  const vien = (k, y) => Array.from({ length: 21 }, (_, i) => V(c.x + Math.cos(i / 20 * 6.2832) * R.x * k, c.y + y, c.z + Math.sin(i / 20 * 6.2832) * R.z * k)); net.ve(vien(1.01, .03), { r: .026, ...TR });
  const mu = (x, zz) => V(x, c.y + R.y * Math.sqrt(Math.max(0, 1 - (x / R.x) ** 2 - ((zz - c.z) / R.z) ** 2)) + .01, zz);
  if (ky) { for (const [x, zz] of [[0, .95], [-.3, .72], [.3, .72], [0, .55]]) { const p = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * 6.2832; p.push(mu(x + Math.cos(a) * .17, zz + Math.sin(a) * .17)); } net.ve(p, { r: .012, ...TR }); } for (const s of [-1, 1]) { net.ve([V(s * .2, .36, 1.5), V(s * .15, .46, 1.72), V(s * .04, .42, 1.88)], { r: .016, cong: true, ...TR }); net.ve([V(s * .13, .5, 1.58), V(s * .15, .5, 1.63)], { r: .03, ...TR }); } net.ve([V(-.2, .3, 1.36), V(-.14, .54, 1.4), V(0, .58, 1.42), V(.14, .54, 1.4), V(.2, .3, 1.36)], { r: .018, cong: true, ...TR }); }
  const d = [[-w / 2, y0]]; for (let i = 0; i <= 22; i++) { const a = Math.PI * (1 - i / 22); d.push([Math.cos(a) * w / 2, y1 + Math.pow(Math.sin(a), .85) * dinh * (.72 + .28 * Math.sin(a))]); } d.push([w / 2, y0]);
  for (let i = 1; i < d.length - 1; i++) for (const s of [1, -1]) mang.tam(V(d[0][0], d[0][1], s * z), V(d[i][0], d[i][1], s * z), V(d[i + 1][0], d[i + 1][1], s * z), '#5f6789'); for (let i = 0; i < d.length - 1; i++) mang.tu(V(d[i][0], d[i][1], z), V(d[i + 1][0], d[i + 1][1], z), V(d[i + 1][0], d[i + 1][1], -z), V(d[i][0], d[i][1], -z), '#474e70');
  net.ve(d.map(([x, y]) => V(x, y, z + .01)), { cong: true, min: 40, r: .026, ...TR }); net.ve(d.map(([x, y]) => V(x, y, -z)), { r: .018, ...TR });
  if (ky) { net.ve([V(-.42, y1 + .03, z + .02), V(.42, y1 + .03, z + .02)], { r: .014, ...TR }); net.ve([V(-.42, y0 + .06, z + .02), V(-.42, y1 + .03, z + .02)], { r: .012, ...TR }); net.ve([V(.42, y0 + .06, z + .02), V(.42, y1 + .03, z + .02)], { r: .012, ...TR }); const q = (x, y) => V(x, y, z + .02); net.ve(Array.from({ length: 11 }, (_, i) => q(Math.cos(i * .6283) * .1, y1 + .3 + Math.sin(i * .6283) * .1)), { r: .016, cong: true, min: 28, ...TR }); for (const s of [-1, 1]) net.ve(cuon(q, s * .25, y1 + .18, .09, s, 1.5), { min: 20, r: .013, cong: true, ...TR }); }
  return { net, mang, den: [] };
}
// Chữ khắc phát sáng trên mặt bia. ds: [{m: ma trận đặt bia, loai: 0..3, t: giây bắt đầu sáng}]; mauChu: 4 mảng cột chữ
export function chuBia(ds, { cot, tieuDe, font, tu }) {
  const W = 512, H = 760, cv = document.createElement('canvas'); cv.width = W * cot.length; cv.height = H; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  cot.forEach((cs, k) => { const n = cs.length, L = Math.max(...cs.map((s) => [...s].length)), bw = (W - 28) / n, bh = (H - 104) / L, s = Math.min(bw, bh) * .98; cs.forEach((t, i) => [...t].forEach((ch, j) => { c.font = `${s}px ${font}`; c.fillText(ch, k * W + W - 14 - bw * (i + .5), 96 + bh * (j + .5)); })); const d = [...(Array.isArray(tieuDe) ? tieuDe[k] : tieuDe)], e = (W - 30) / d.length; c.font = `${e}px ${font}`; d.forEach((ch, i) => c.fillText(ch, k * W + W - 15 - e * (i + .5), 42)); });
  const tx = new THREE.CanvasTexture(cv); tx.anisotropy = 8; const P = [], U = [], T = [], I = [], { y0, y1, z } = BIA, a = .4;
  ds.forEach(({ m, loai, t }, i) => { [[-a, y0 + .08], [a, y0 + .08], [a, y1], [-a, y1]].forEach(([x, y], j) => { P.push(...V(x, y, z + .022).applyMatrix4(m).toArray()); U.push((loai + (j === 1 || j === 2 ? 1 : 0)) / cot.length, j > 1 ? 1 : 0); T.push(t); }); I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 1)); g.setIndex(I);
  const me = new THREE.Mesh(g, vatLieu('attribute float aT; varying float vT,vD; varying vec2 vU; varying vec3 vW; void main(){vU=uv;vT=aT;vW=position;vec4 v=viewMatrix*vec4(position,1.);vD=-v.z;gl_Position=projectionMatrix*v;}',
    /* glsl */`uniform sampler2D uTx; uniform float uTu; varying float vT,vD; varying vec2 vU; varying vec3 vW; void main(){ if(uTime<uTu) discard; float k=texture2D(uTx,vU).a; if(k<.03) discard; float p=(uTime-vT)/1.5, s=smoothstep(1.-vU.y-.05,1.-vU.y+.12,p*1.2), dau=s*(1.-smoothstep(0.,.9,p*1.2-(1.-vU.y)));
     s*=sangDen(vW); vec3 c=mix(${gl('#39406a')},${gl('#ffc65a')}*(1.25+.2*sin(uTime*2.+vW.z*3.))+${gl('#ffe7a8')}*dau,s); gl_FragColor=vec4(suong(c,vD),k*mix(.55,1.,s)*smoothstep(uTu,uTu+.6,uTime)); }`, { uTx: { value: tx }, uTu: { value: tu } }, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); me.frustumCulled = false; me.renderOrder = 1; return me;
}
// Biển chữ ngang (đọc từ phải sang trái như biển cổ)
export function bien(chu, w, h, font, tu) {
  const cv = document.createElement('canvas'), k = 420; cv.width = w * k; cv.height = h * k; const c = cv.getContext('2d'); c.fillStyle = '#5a1216'; c.fillRect(0, 0, cv.width, cv.height); c.strokeStyle = '#e9b95a'; c.lineWidth = k * .045; c.strokeRect(k * .05, k * .05, cv.width - k * .1, cv.height - k * .1); const d = [...chu].reverse(), e = (cv.width - k * .24) / d.length, s = Math.min(e * .94, cv.height * .72); c.font = `${s}px ${font}`; c.fillStyle = '#ffd98a'; c.textAlign = 'center'; c.textBaseline = 'middle'; d.forEach((ch, i) => c.fillText(ch, k * .12 + e * (i + .5), cv.height / 2));
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), vatLieu('varying vec2 vU; varying vec3 vW; varying float vD; void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 v=viewMatrix*w;vD=-v.z;gl_Position=projectionMatrix*v;}', 'uniform sampler2D uTx; uniform float uTu; varying vec2 vU; varying vec3 vW; varying float vD; void main(){ if(uTime<uTu) discard; vec3 c=texture2D(uTx,vU).rgb*mix(.25,1.05,sangDen(vW)*smoothstep(uTu,uTu+1.,uTime)); gl_FragColor=vec4(suong(c,vD),1.);}', { uTx: { value: tx }, uTu: { value: tu } }, { side: THREE.DoubleSide }));
}
// ---------- LAN CAN ĐÁ Ô GỐM XANH quanh giếng ----------
export function lanCanDa(net, mang, pts) {
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = a.distanceTo(b), n = Math.max(1, Math.round(L / 3)), u = b.clone().sub(a).normalize(), nx = V(-u.z, 0, u.x), doc = Math.abs(u.z) > .5;
    for (let j = 0; j <= n; j++) { const p = a.clone().lerp(b, j / n); mang.hop(p.x, p.y, p.z, .46, 1.12, .46, SAC.da); mang.hop(p.x, p.y + 1.12, p.z, .6, .14, .6, SAC.da); for (const s of [-.23, .23]) for (const t of [-.23, .23]) { net.ve([p.clone().add(V(s, 0, t)), p.clone().add(V(s, 1.12, t))], { r: .025 }); net.ve([p.clone().add(V(s * 1.3, 1.26, t * 1.3)), p.clone().add(V(0, 1.55, 0))], { r: .03 }); }
      if (j === n) break; const c = a.clone().lerp(b, (j + .5) / n), w = L / n - .46; mang.hop(c.x, c.y, c.z, doc ? .24 : w, .92, doc ? w : .24, SAC.da); net.ve([c.clone().addScaledVector(u, -w / 2).add(V(0, .93, 0)), c.clone().addScaledVector(u, w / 2).add(V(0, .93, 0))], { r: .045 });
      for (const s of [-1, 1]) { const q = (x, y) => c.clone().addScaledVector(u, x).addScaledVector(nx, s * .135).add(V(0, y, 0)), g = w * .32; mang.tu(q(-g, .28), q(g, .28), q(g, .7), q(-g, .7), '#1c7a5c'); oCN(net, q, -g, .28, g, .7, { r: .024 }); for (let k = -2; k <= 2; k++) net.ve([q(k * g / 3 - .12, .3), q(k * g / 3 + .12, .68)], { r: .013 }); } } }
}
// ---------- CÂY CỔ THỤ: tán mây xanh viền lá ----------
export function cayCo({ cao = 8, tan = 3.6, seed = 91, la = 1 } = {}) {
  const net = new Net(seed), mang = new Mang(), r = rng(seed + 1), G = ['#4fd08c', '#2c9a70', '#9be0a2', '#1f7f66'], g = [V(0, 0, 0), V(.2, cao * .2, .1), V(-.15, cao * .4, 0), V(.15, cao * .58, .1)]; net.ve(g, { r: .36, cong: true, nhon: .55, tre: .1, mau: '#8d6a48' });
  for (let i = 0; i < 4; i++) { const a = i * 1.6; net.ve(g.map((p, j) => p.clone().add(V(Math.cos(a + j * .4), 0, Math.sin(a + j * .4)).multiplyScalar(.34 - j * .05))), { r: .045, cong: true, tre: .1 }); }
  const B = [[0, cao * .92, 0, 1]]; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.2832 + r() * .5, k = .62 + .3 * r(); B.push([Math.cos(a) * tan * k, cao * (.62 + .2 * r()), Math.sin(a) * tan * k, .62 + .25 * r()]); }
  for (const [x, y, z, k] of B) { const R = V(tan * .62 * k, tan * .4 * k, tan * .62 * k), c = V(x, y, z); net.ve([g[3], V(x * .5, tron(g[3].y, y, .6), z * .5), c], { r: .12, cong: true, nhon: .3, tre: .25, mau: '#8d6a48' }); elip(mang, c, R, '#124a3c', 11, 5); elip(mang, c, V(R.x, -R.y * .5, R.z), '#0c2f36', 11, 3);
    const n = Math.round(70 * la * k); for (let i = 0; i < n; i++) { const a = r() * 6.2832, b = Math.asin(r()) * (r() < .85 ? 1 : -.4), d = V(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)), p = c.clone().add(V(d.x * R.x, d.y * R.y, d.z * R.z).multiplyScalar(1.02)), t = V(-d.z, 0, d.x).multiplyScalar(.17 + .14 * r()), o = { r: .03 + .02 * r(), mau: G[(r() * 4) | 0], du: .12, duDeu: true, tre: .35 + r() * .5, cong: true }; net.ve([p.clone().sub(t).add(V(0, -.06, 0)), p.clone().add(V(0, .12, 0)).addScaledVector(d, .05), p.clone().add(t).add(V(0, -.06, 0))], o); } }
  return { net, mang, den: [] };
}
// Cờ hội ngũ sắc bay trong gió
export function coHoi(x, y, z, k, tu, seed = 1) {
  const cv = coHoi.cv ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const x2 = c.getContext('2d'); x2.fillStyle = '#c5302a'; x2.beginPath(); x2.moveTo(0, 0); x2.lineTo(470, 0); for (let i = 0; i < 9; i++) { x2.lineTo(512, 26 + i * 54); x2.lineTo(470, 52 + i * 54); } for (let i = 0; i < 9; i++) { x2.lineTo(444 - i * 52, 512); x2.lineTo(418 - i * 52, 470); } x2.lineTo(0, 470); x2.fill(); ['#1f7c50', '#e5b43a', '#e8dfca', '#c5302a', '#27479a'].forEach((h, i) => { const a = 34 + i * 40; x2.fillStyle = h; x2.fillRect(a, a, 470 - 2 * a, 470 - 2 * a); x2.strokeStyle = '#f0c765'; x2.lineWidth = 4; x2.strokeRect(a, a, 470 - 2 * a, 470 - 2 * a); }); return c; })();
  const tx = coHoi.tx ??= Object.assign(new THREE.CanvasTexture(cv), { colorSpace: THREE.SRGBColorSpace, anisotropy: 4 }), g = new THREE.Group(), net = new Net(seed); net.ve([V(0, 0, 0), V(0, 5.6 * k, 0)], { r: .05, tre: .1 }); net.ve([V(0, 5.45 * k, 0), V(1.7 * k, 5.45 * k, 0)], { r: .03, tre: .3 }); g.add(meshNet(net.hinh(), tu, 1));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.65 * k, 1.8 * k, 14, 8), vatLieu('uniform float uS,uTu; varying vec2 vU; varying vec3 vW; varying float vD,vB; void main(){ vU=uv; vec3 p=position; float a=uv.x*.6+(1.-uv.y)*.6, w=sin(uTime*2.6-uv.x*4.-uv.y*2.+uS*7.); p.z+=w*.2*a; p.x+=sin(uTime*1.3+uS)*.06*(1.-uv.y); vB=w*a; vec4 q=modelMatrix*vec4(p,1.); vW=q.xyz; vec4 v=viewMatrix*q; vD=-v.z; gl_Position=projectionMatrix*v; }', 'uniform sampler2D uTx; uniform float uTu; varying vec2 vU; varying vec3 vW; varying float vD,vB; void main(){ vec4 k=texture2D(uTx,vU); float h=smoothstep(uTu+.6,uTu+1.6,uTime); if(k.a<.5||vn(vW*3.)>h*1.1) discard; gl_FragColor=vec4(suong(k.rgb*(.72+.3*vB)*mix(.28,1.,sangDen(vW)),vD),1.); }', { uTx: { value: tx }, uS: { value: seed }, uTu: { value: tu } }, { side: THREE.DoubleSide }));
  m.position.set(.86 * k, 4.52 * k, 0); g.add(m); g.position.set(x, y, z); return g;
}
// ---------- CHÒM SAO KHUÊ (奎宿, 16 sao thuộc Tiên Nữ và Song Ngư), ở vô cực như trăng ----------
// Toạ độ thật [xích kinh giờ, xích vĩ độ, độ sáng]: η ζ And, 65 Psc, ε δ π ν μ β And, σ τ 91 υ φ χ ψ1 Psc
const KHUE = [[.953, 23.4, .6], [.789, 24.3, .7], [.832, 27.7, .4], [.643, 29.3, .6], [.655, 30.9, .85], [.615, 33.7, .6], [.83, 41.1, .6], [.946, 38.5, .75], [1.162, 35.6, 1.3], [1.047, 31.8, .45], [1.194, 30.1, .6], [1.352, 28.7, .4], [1.324, 27.3, .55], [1.229, 24.6, .6], [1.191, 21.0, .5], [1.095, 21.5, .6]].map(([h, d, s]) => ({ x: -(h - .98) * 15 * Math.cos(31 * Math.PI / 180), y: d - 31, s }));
export const viTriKhue = (i, huong, co) => { const z = huong.clone().normalize(), x = V(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x), k = KHUE[i % 16], T = 700 * Math.tan(Math.PI / 180) * co; return z.multiplyScalar(700).addScaledVector(x, -k.x * T).addScaledVector(y, k.y * T).normalize(); };
export function chomKhue() {
  const P = [], Q = [], K = [], I = [], them = (pts) => { const g = P.length / 3; pts.forEach(([x, y, a, b, loai, u, s]) => { P.push(x, y, 0); Q.push(a, b); K.push(loai, u, s); }); I.push(g, g + 1, g + 2, g, g + 2, g + 3); };
  KHUE.forEach((k, i) => { const r = 1.5 * (.6 + k.s * .8); them([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [k.x + a * r, k.y + b * r, a, b, 0, i / 16, k.s])); const n = KHUE[(i + 1) % 16], dx = n.x - k.x, dy = n.y - k.y, L = Math.hypot(dx, dy), w = .085, nx = -dy / L * w, ny = dx / L * w, c = .12; const A = [k.x + dx * c, k.y + dy * c], B = [n.x - dx * c, n.y - dy * c]; them([[A[0] - nx, A[1] - ny, 0, -1, 1, i / 16, 1], [B[0] - nx, B[1] - ny, 1, -1, 1, (i + 1) / 16, 1], [B[0] + nx, B[1] + ny, 1, 1, 1, (i + 1) / 16, 1], [A[0] + nx, A[1] + ny, 0, 1, 1, i / 16, 1]]); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 2)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); const u = { uH: { value: V(0, .6, -1).normalize() }, uCo: { value: 1 }, uVe: { value: 0 }, uS: { value: 1 } };
  const m = new THREE.Mesh(g, vatLieu('attribute vec2 aQ; attribute vec3 aK; uniform vec3 uH; uniform float uCo; varying vec2 vQ; varying vec3 vK; void main(){ vQ=aQ; vK=aK; vec3 z=normalize(uH),x=normalize(cross(vec3(0,1,0),z)),y=cross(z,x); float T=700.*.017455*uCo; gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+z*700.-x*position.x*T+y*position.y*T,1.); }',
    /* glsl */`uniform float uVe,uS; varying vec2 vQ; varying vec3 vK; void main(){ vec3 c; if(vK.x<.5){ float h=smoothstep(vK.y-.02,vK.y+.05,uVe), r=length(vQ), n=.85+.15*sin(uTime*3.+vK.y*80.); float tia=max(exp(-abs(vQ.x)*26.)*exp(-abs(vQ.y)*3.2),exp(-abs(vQ.y)*26.)*exp(-abs(vQ.x)*3.2)); c=${gl('#fff1c4')}*(smoothstep(.2,.1,r)*2.2+tia*1.1+.22*pow(max(0.,1.-r),3.))*h*n*(.55+.6*vK.z); }
     else c=${gl('#f0c46a')}*smoothstep(1.,.2,abs(vQ.y))*.8*step(vK.y,uVe)*(1.+2.*smoothstep(.06,0.,uVe-vK.y)*step(uVe,.999)); gl_FragColor=vec4(c*uS,1.); }`, u, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = -7; m.u = u; return m;
}
