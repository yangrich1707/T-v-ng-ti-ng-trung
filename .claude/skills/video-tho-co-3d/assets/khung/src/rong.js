// RỒNG VÀ CÁ CHÉP uốn theo đường bay. Dựng hình "nằm thẳng" trong hệ riêng (x: 0 ở cổ, âm về phía mõm, dương về đuôi;
// y: sống lưng; z: hai bên), rồi mỗi khung uốn mọi đỉnh theo đường bay. Tất định: hình chỉ phụ thuộc t.
import * as THREE from 'three';
import { V, Net, Mang, meshNet, meshMang, rng, kep, muot, tron } from './loi.js';

// Đường bay qua các mốc {t, p:[x,y,z]}, tra được theo thời gian và theo độ dài
export class DuongBay {
  constructor(moc) {
    this.t0 = moc[0].t; this.t1 = moc.at(-1).t; this.dt = 1 / 240; const n = Math.ceil((this.t1 - this.t0) / this.dt); this.P = []; this.L = [0];
    const P = moc.map((m) => V(...m.p)), d = P.map((p, i) => { const a = Math.max(0, i - 1), b = Math.min(P.length - 1, i + 1); return P[b].clone().sub(P[a]).divideScalar(moc[b].t - moc[a].t); });
    for (let i = 0, k = 0; i <= n; i++) { const t = Math.min(this.t1, this.t0 + i * this.dt); while (k < moc.length - 2 && t > moc[k + 1].t) k++; const h = moc[k + 1].t - moc[k].t, u = (t - moc[k].t) / h, a = u * u * u, b = u * u;
      this.P.push(P[k].clone().multiplyScalar(2 * a - 3 * b + 1).addScaledVector(d[k], (a - 2 * b + u) * h).addScaledVector(P[k + 1], 3 * b - 2 * a).addScaledVector(d[k + 1], (a - b) * h)); if (i) this.L.push(this.L[i - 1] + this.P[i].distanceTo(this.P[i - 1])); }
    this.dai = this.L.at(-1);
  }
  dl(t) { const x = kep((t - this.t0) / this.dt, 0, this.L.length - 1.001), i = x | 0; return tron(this.L[i], this.L[i + 1], x - i); } // độ dài đã bay
  tai(l, o = V()) { // điểm ở độ dài l; ngoài hai đầu thì kéo thẳng
    const n = this.L.length, k = l <= 0 ? [0, 8] : l >= this.dai ? [n - 9, n - 1] : null; if (k) { const a = this.P[k[0]], b = this.P[k[1]], u = b.clone().sub(a).normalize(); return o.copy(l <= 0 ? a : b).addScaledVector(u, l <= 0 ? l : l - this.dai); }
    let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (this.L[m] <= l) a = m; else b = m; } return o.lerpVectors(this.P[a], this.P[b], (l - this.L[a]) / Math.max(1e-6, this.L[b] - this.L[a]));
  }
}
// Uốn các khối hình theo đường bay. len: chiều dài thân; luon: [biên độ, số sóng rad/m, tốc độ]; ra/vao: ẩn phần thân chưa chui ra / đã chui vào
export class Uon {
  constructor(geos, duong, { len, luon = [.5, 1.15, 4.2], dauCung = 4, ra = true, vao = 0, ngang = 1, doc = .45 }) { // ngang/doc: tỉ lệ uốn sang hai bên / lên xuống
    Object.assign(this, { duong, len, luon, dauCung, ra, vao, ngang, doc }); this.M = Math.ceil(len / .12) + 1; const mk = () => Array.from({ length: this.M }, () => V()); this.C = mk(); this.T = mk(); this.U = mk(); this.R = mk(); this.K = new Float32Array(this.M);
    this.g = geos.map((g) => ({ g, p: g.attributes.position.array.slice(), n: g.attributes.normal.array.slice() })); for (const { g } of this.g) { g.attributes.position.usage = g.attributes.normal.usage = THREE.DynamicDrawUsage; }
  }
  khung() { const { C, T, U, R, M } = this, Y = V(0, 1, 0); for (let j = 0; j < M; j++) { T[j].subVectors(C[Math.max(0, j - 1)], C[Math.min(M - 1, j + 1)]); if (T[j].lengthSq() < 1e-9) T[j].copy(T[Math.max(0, j - 1)]); T[j].normalize(); R[j].crossVectors(T[j], Y); if (R[j].lengthSq() < .02) R[j].copy(j ? R[j - 1] : V(1, 0, 0)); R[j].normalize(); U[j].crossVectors(R[j], T[j]).normalize(); } }
  ve(t) {
    const { duong: D, C, T, U, R, K, M, luon: [A, w, v] } = this, lh = D.dl(t), ds = this.len / (M - 1); for (let j = 0; j < M; j++) { const l = lh - j * ds; D.tai(l, C[j]); K[j] = (this.ra ? muot(0, 1.3, l) : 1) * (this.vao ? 1 - muot(D.dai - this.vao, D.dai, l) : 1); }
    this.khung(); for (let j = 0; j < M; j++) { const s = j * ds, a = A * (.22 + .78 * muot(0, this.dauCung, s)) * (this.ra ? muot(1, 11, lh - s) : 1), f = s * w - t * v; C[j].addScaledVector(R[j], a * this.ngang * Math.sin(f)).addScaledVector(U[j], a * this.doc * Math.sin(f + 1.3)); } this.khung();
    const c = V(), tt = V(), u = V(), r = V(); for (const { g, p, n } of this.g) { const P = g.attributes.position.array, N = g.attributes.normal.array;
      for (let i = 0; i < p.length; i += 3) { const x = p[i], q = kep(x / ds, 0, M - 1.001), j = q | 0, f = q - j, k = tron(K[j], K[j + 1], f); c.lerpVectors(C[j], C[j + 1], f); tt.lerpVectors(T[j], T[j + 1], f); u.lerpVectors(U[j], U[j + 1], f); r.lerpVectors(R[j], R[j + 1], f); const du = x < 0 ? -x * k : -Math.max(0, x - this.len) * K[M - 1], y = p[i + 1] * k, z = p[i + 2] * k, a = -n[i], b = n[i + 1], e = n[i + 2];
        P[i] = c.x + tt.x * du + u.x * y + r.x * z; P[i + 1] = c.y + tt.y * du + u.y * y + r.y * z; P[i + 2] = c.z + tt.z * du + u.z * y + r.z * z; N[i] = tt.x * a + u.x * b + r.x * e; N[i + 1] = tt.y * a + u.y * b + r.y * e; N[i + 2] = tt.z * a + u.z * b + r.z * e; }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; }
  }
  mat(x, y, z, o = V()) { return o.copy(this.C[0]).addScaledVector(this.T[0], -x).addScaledVector(this.U[0], y * this.K[0]).addScaledVector(this.R[0], z * this.K[0]); } // điểm gắn trên đầu
}
// Ống nối các vòng {x, y, ry, rz}; mauG(góc từ sống lưng 0..π, x) → mã màu
function ong(mang, v, mauG, n = 16) { const p = (i, j) => { const a = j / n * Math.PI * 2, r = v[i]; return V(r.x, r.y + Math.cos(a) * r.ry, Math.sin(a) * r.rz); }, uv = (i, j) => [v[i].x, j / n * 6]; for (let i = 0; i < v.length - 1; i++) for (let j = 0; j < n; j++) { const a = (j + .5) / n * Math.PI * 2, g = a > Math.PI ? 2 * Math.PI - a : a, c = mauG(g, v[i].x), A = p(i, j), B = p(i, j + 1), C = p(i + 1, j + 1), D = p(i + 1, j); mang.tam(A, B, C, c, 3, [uv(i, j), uv(i, j + 1), uv(i + 1, j + 1)]); mang.tam(A, C, D, c, 3, [uv(i, j), uv(i + 1, j + 1), uv(i + 1, j)]); } }
const DO = '#d8321c', CAM = '#ff8a3a', VANG = '#f0a836', SANG = '#ffe2a0';
const dong = (geo, sang) => { const m = meshNet(geo, -50, 1, sang); m.frustumCulled = false; return m; }, dongM = (geo) => { const m = meshMang(geo, -50, 1, -50); m.frustumCulled = false; return m; };
const vay = (net, s, f, w, r, k, o) => net.ve([[0, -1], [.24, -.72], [.36, 0], [.24, .72], [0, 1]].map(([a, b]) => { const g = f + b * w; return V(s + a * k, Math.cos(g) * r * 1.02, Math.sin(g) * r * 1.02); }), { cong: true, min: 6, ...o });

// ---------- RỒNG ----------
export function rong(duong, { len = 28, co = 1, seed = 101, luon } = {}) { // co: phóng to cả con; dài thật = len * co
  const net = new Net(seed), mang = new Mang(), r = rng(seed + 1), bk = (s) => (.43 + .2 * muot(0, 5, s)) * (1 - .9 * Math.pow(muot(len * .42, len, s), 1.15)), th = []; for (let s = -.1; s <= len; s += .26) { const b = bk(Math.max(0, s)); th.push({ x: s, y: 0, ry: b, rz: b * .94 }); }
  ong(mang, th, (g, x) => g > 2.15 ? '#f7dc9c' : g > 1.5 ? '#eda63a' : g > .55 ? '#d97f24' : '#b9471c');
  for (let s = .5, i = 0; s < len - 1.2; i++) { const b = bk(s), k = .36 + b * .55; for (let j = -3; j <= 3; j++) { const f = (j + (i % 2 ? .5 : 0)) * .56; if (Math.abs(f) < 2.0) vay(net, s, f, .27, b, k, { r: .012 + b * .012, mau: '#fff0c8' }); } s += k * .78; }
  for (let s = .2; s < len - 1; s += .5) { const b = bk(s); net.ve([2.2, 2.65, 3.14, 3.63, 4.08].map((g) => V(s + .1 * Math.sin(g), Math.cos(g) * b * 1.02, Math.sin(g) * b * .97)), { r: .017, cong: true, min: 6, mau: '#e0974a' }); } // ngấn bụng
  for (const g of [2.15, -2.15]) { const p = []; for (let s = .1; s < len - .6; s += .6) p.push(V(s, Math.cos(g) * bk(s) * 1.02, Math.sin(g) * bk(s) * .97)); net.ve(p, { r: .03, cong: true, min: 90 }); }
  for (let s = -.1, i = 0; s < len - .5; i++) { const b = bk(Math.max(0, s)), h = (.5 + .26 * (i % 2)) * (.35 + b), w = .46 * (.5 + b), y = b * .93, A = V(s, y, 0), B = V(s + w, y, 0), C = V(s + w * 1.75, y + h, 0), D = V(s + w * .55, y + h * .62, 0); mang.tam(A, D, B, DO, 3); mang.tam(D, C, B, CAM, 3); net.ve([A, D, C], { r: .026, cong: true, nhon: .3, min: 5 }); net.ve([C, V(s + w * 1.1, y + h * .35, 0), B], { r: .02, cong: true, min: 5 }); s += w * .92; } // kỳ lửa
  for (let i = 0; i < 9; i++) { const g = i / 9 * 6.28, L = 1.6 + r(); net.ve([V(len - .7, Math.cos(g) * .06, Math.sin(g) * .06), V(len + .1, Math.cos(g) * .3, Math.sin(g) * .2), V(len + L * .5, Math.cos(g) * .2 + .25, Math.sin(g) * .16), V(len + L, Math.cos(g) * .55 + .35, Math.sin(g) * .3)], { r: .05, cong: true, nhon: .15, min: 10, mau: i % 2 ? '#ff9a50' : '#fff', du: .6 }); } // đuôi lửa
  for (const [s, k] of [[5.6, 1], [14.6, .86]]) for (const z of [-1, 1]) { // bốn chân, móng xoè
    const q = (a, b, c) => V(s + a * k, b * k, z * c * k), F = [.35, -1.35, 1.18]; net.ve([q(-.1, -.1, .42), q(.55, -.5, .95), q(.72, -.72, 1.08)], { r: .2 * k, cong: true, nhon: .72, min: 10 }); net.ve([q(.72, -.72, 1.08), q(.5, -1.08, 1.18), q(...F)], { r: .135 * k, cong: true, nhon: .7, min: 8 });
    for (const [a, c] of [[-.62, -.34], [-.75, -.05], [-.66, .26], [.42, .05]]) net.ve([q(...F), q(F[0] + a * .55, F[1] - .02, F[2] + c * .6), q(F[0] + a * .95, F[1] - .2, F[2] + c), q(F[0] + a * 1.02, F[1] - .42, F[2] + c)], { r: .07 * k, cong: true, nhon: .2, min: 9 });
    for (let i = 0; i < 6; i++) net.ve([q(.6, -.55 - i * .05, 1), q(1.1 + i * .12, -.5 + .12 * i, 1.15 + .05 * i), q(1.7 + i * .2, -.25 + .2 * i, 1.1 + .08 * i)], { r: .045, cong: true, nhon: .15, min: 8, mau: i % 2 ? '#ff9a50' : '#ffd890', du: .25 }); }
  // --- đầu ---
  ong(mang, [[.3, .02, .47, .44], [-.2, .12, .52, .53], [-.65, .2, .47, .53], [-1.02, .17, .31, .42], [-1.45, .12, .23, .34], [-1.85, .15, .25, .36], [-2.1, .16, .2, .3], [-2.26, .13, .04, .06]].map(([x, y, ry, rz]) => ({ x, y, ry, rz })), (g) => g > 2.2 ? '#a8281c' : g > 1.3 ? '#eda63a' : '#c9611f', 18);
  ong(mang, [[-.25, -.34, .16, .4], [-.8, -.46, .15, .34], [-1.3, -.6, .12, .26], [-1.68, -.66, .1, .2], [-1.84, -.64, .03, .06]].map(([x, y, ry, rz]) => ({ x, y, ry, rz })), (g) => g < 1.2 ? '#a8281c' : '#eda63a', 14);
  net.ve([V(-.4, -.3, 0), V(-1, -.4, 0), V(-1.5, -.42, 0), V(-1.95, -.24, 0)], { r: .07, cong: true, nhon: .3, min: 12, mau: '#ff5a3a' }); // lưỡi
  const DAU = [[.3, .02, .47, .44], [-.2, .12, .52, .53], [-.65, .2, .47, .53], [-1.02, .17, .31, .42], [-1.45, .12, .23, .34], [-1.85, .15, .25, .36], [-2.1, .16, .2, .3]], hq = (x, g, z) => { let i = 0; while (i < DAU.length - 2 && x < DAU[i + 1][0]) i++; const f = (x - DAU[i][0]) / (DAU[i + 1][0] - DAU[i][0]), [, y, ry, rz] = DAU[i].map((a, j) => tron(a, DAU[i + 1][j], f)); return V(x, y + Math.cos(g) * ry * 1.03, z * Math.sin(g) * rz * 1.03); };
  for (const z of [-1, 1]) { const q = (a, b, c) => V(a, b, z * c);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = -.68 + i * .2, g = 1.02 + j * .27 + (i % 2) * .135; if (x < -.5 && g < 1.3) continue; net.ve([[0, -.13], [.1, -.09], [.14, 0], [.1, .09], [0, .13]].map(([a, b]) => hq(x + a, g + b, z)), { r: .014, cong: true, min: 8, mau: '#ffdf9a' }); } // vảy má
    for (let i = 0; i < 6; i++) { const x = -1.16 - i * .13; net.ve([.35, .7, 1.05, 1.35].map((g, j) => hq(x + .05 * Math.sin(j * 1.1), g, z)), { r: .016, cong: true, nhon: .4, min: 10, mau: '#ffdf9a' }); } // nếp mõm
    net.ve([hq(-1.15, 1.55, z), hq(-.95, 1.75, z), hq(-.72, 1.62, z), hq(-.72, 1.35, z), hq(-.86, 1.38, z), hq(-.86, 1.55, z)], { r: .03, cong: true, nhon: .4, min: 18 }); // vân xoắn khóe miệng
    net.ve([q(.05, -.3, .48), q(-.5, -.16, .53), q(-1.1, -.04, .42), q(-1.7, -.02, .36), q(-2.2, .06, .16)], { r: .04, cong: true, min: 20 }); net.ve([q(-.2, -.42, .42), q(-.9, -.56, .34), q(-1.5, -.68, .24), q(-1.84, -.64, .04)], { r: .035, cong: true, min: 14 }); // viền môi
    for (let i = 0; i < 7; i++) { const x = -.75 - i * .2; net.ve([q(x, -.06, .38 - i * .018), q(x - .02, -.06 - (i === 5 ? .34 : .17), .36 - i * .018)], { r: .035, nhon: .1, mau: '#fff8e0' }); if (i < 5) net.ve([q(x - .05, -.5 - i * .045, .3 - i * .02), q(x - .05, -.34 - i * .045, .3 - i * .02)], { r: .03, nhon: .1, mau: '#fff8e0' }); }
    for (let i = 0; i < 2; i++) { const e = V(-.9, .42, z * .4), R = i ? .055 : .115, n = 12; for (let j = 0; j < n; j++) { const a = j / n * 6.283, b = (j + 1) / n * 6.283, o = (g) => e.clone().add(V(Math.cos(g) * R, Math.sin(g) * R, z * (.0 + i * .035))); mang.tam(e.clone().add(V(0, 0, z * (.08 + i * .035))), o(a), o(b), i ? '#200604' : '#ffd34a', 3); } } // mắt
    net.ve(Array.from({ length: 11 }, (_, i) => V(-.9 + Math.cos(i * .6283) * .14, .42 + Math.sin(i * .6283) * .12, z * .42)), { r: .03, cong: true, min: 20 }); for (let i = 0; i < 4; i++) net.ve([q(-1.05 + i * .1, .62 + i * .03, .33), q(-.75 + i * .12, .85 + i * .1, .42), q(-.25 + i * .2, .95 + i * .17, .5)], { r: .05, cong: true, nhon: .15, min: 9, mau: i % 2 ? '#ff9a50' : '#fff' }); // mày lửa
    net.ve([q(-.3, .56, .24), q(.25, 1.0, .42), q(.95, 1.22, .55), q(1.7, 1.18, .5)], { r: .1, cong: true, nhon: .25, min: 18 }); net.ve([q(.35, 1.05, .44), q(.75, 1.45, .6), q(1.2, 1.6, .66)], { r: .065, cong: true, nhon: .2, min: 10 }); // sừng
    net.ve([q(-.05, .3, .5), q(.3, .5, .85), q(.75, .42, .98), q(.45, .2, .75), q(0, .15, .52)], { r: .04, cong: true, min: 16 }); // tai
    net.ve([q(-2.12, .22, .2), q(-2.3, .42, .24), q(-2.12, .56, .22), q(-1.95, .46, .24)], { r: .05, cong: true, nhon: .4, min: 12 }); // mũi
    net.ve([q(-2.0, .06, .34), q(-2.5, .2, .9), q(-2.2, .5, 1.6), q(-1.1, .55, 2.0), q(.2, .2, 2.0), q(1.5, .35, 1.7)], { r: .04, cong: true, nhon: .2, min: 34, du: 1.1 }); // râu dài
  }
  net.ve([V(-2.1, .35, 0), V(-2.35, .75, 0), V(-2.0, 1.15, 0), V(-1.5, 1.05, 0), V(-1.45, 1.35, 0), V(-1.1, 1.62, 0)], { r: .07, cong: true, nhon: .2, min: 26 }); net.ve([V(-1.95, .38, 0), V(-2.0, .7, 0), V(-1.7, .85, 0), V(-1.35, .8, 0)], { r: .05, cong: true, nhon: .2, min: 16, mau: '#ff9a50' }); // mào lửa kiểu Lý
  for (let i = 0; i < 46; i++) { const g = -2.5 + 5 * (i + .5) / 46, L = 1.5 + 1.5 * r(), x = .05 - .25 * r(), R = .5, m = 1.25 + .5 * r(), w = .25 * (r() - .5); net.ve([V(x, Math.cos(g) * R + .08, Math.sin(g) * R), V(x + L * .3, Math.cos(g) * R * m + .14, Math.sin(g) * R * m), V(x + L * .65, Math.cos(g + w) * R * m * 1.12 + .1, Math.sin(g + w) * R * m * 1.12), V(x + L, Math.cos(g + w * 2) * R * m * 1.45 + .22, Math.sin(g + w * 2) * R * m * 1.45)], { r: .045 + .02 * r(), cong: true, nhon: .12, min: 12, mau: ['#ff6a34', '#ff9a50', '#ffd890', '#fff'][i % 4], du: .45 }); } // bờm
  for (let i = 0; i < 7; i++) { const z = (i - 3) * .09; net.ve([V(-1.1 - .05 * i, -.68, z), V(-.9, -1.1, z * 1.6), V(-.35, -1.35 - .1 * (i % 3), z * 2)], { r: .035, cong: true, nhon: .15, min: 9, mau: i % 2 ? '#ff9a50' : '#fff', du: .4 }); } // râu cằm
  const gn = net.hinh(), gm = mang.hinh(); if (co !== 1) { for (const g of [gn, gm]) g.scale(co, co, co); gn.attributes.aR.array.forEach((v, i, a) => { a[i] = v * co; }); }
  const u = new Uon([gn, gm], duong, { len: len * co, luon: luon ?? [.72 * co, 1.1 / co, 4.2], dauCung: 7 * co, ngang: .6, doc: 1 }), nhom = new THREE.Group(); nhom.add(dongM(gm), dong(gn, 1.3)); nhom.visible = false; return { nhom, uon: u, ve(t) { nhom.visible = t >= duong.t0; if (nhom.visible) u.ve(t); } };
}

// ---------- CÁ CHÉP ----------
export function hinhCa({ co = 1, seed = 131 } = {}) { // hình cá nằm thẳng, đầu về phía -x; dùng cho phù điêu hoặc để uốn
  const net = new Net(seed), mang = new Mang(), k = co, len = 2.5, v = [[-.95, -.02, .04, .03], [-.85, 0, .2, .15], [-.5, .04, .38, .27], [0, .05, .5, .34], [.5, .04, .5, .34], [1.0, .02, .4, .27], [1.5, 0, .26, .17], [1.95, 0, .15, .09], [2.2, 0, .14, .05]], R = (x) => { for (let i = 0; i < v.length - 1; i++) if (x <= v[i + 1][0]) { const f = (x - v[i][0]) / (v[i + 1][0] - v[i][0]); return v[i].map((a, j) => tron(a, v[i + 1][j], f)); } return v.at(-1); };
  const th = []; for (let x = -.95; x <= 2.2; x += .15) { const q = R(x); th.push({ x: x * k, y: q[1] * k, ry: q[2] * k, rz: q[3] * k }); } ong(mang, th, (g, x) => g > 2.1 ? '#e2ab78' : g > 1.2 ? '#f5803a' : '#f2481e', 16);
  const q = (x, g, e = 1.02) => { const a = R(x); return V(x * k, (a[1] + Math.cos(g) * a[2] * e) * k, Math.sin(g) * a[3] * e * k); };
  for (let i = 0; i < 13; i++) { const x = -.2 + i * .165; for (let j = -3; j <= 3; j++) { const f = (j + (i % 2 ? .5 : 0)) * .52; if (Math.abs(f) > 1.95) continue; net.ve([[0, -.26], [.11, -.18], [.15, 0], [.11, .18], [0, .26]].map(([a, b]) => q(x + a, f + b)), { r: .014 * k, cong: true, min: 6, mau: '#fff0c8' }); } }
  for (const g of [0, 3.1416]) { const p = []; for (let i = 0; i <= 20; i++) p.push(q(-.95 + i * .157, g)); net.ve(p, { r: .03 * k, cong: true, min: 30 }); } net.ve([-2.3, -1.6, -.8, 0, .8, 1.6, 2.3].map((g) => q(-.38 + .1 * Math.cos(g), g)), { r: .03 * k, cong: true, min: 18 }); // nắp mang
  for (const z of [-1, 1]) { const e = q(-.66, z * 1.0, 1.0), n = 10; for (let i = 0; i < 2; i++) for (let j = 0; j < n; j++) { const o = (a) => e.clone().add(V(Math.cos(a) * (i ? .045 : .09) * k, Math.sin(a) * (i ? .045 : .09) * k, z * .02 * (i + 1))); mang.tam(e.clone().add(V(0, 0, z * .03 * (i + 1))), o(j / n * 6.283), o((j + 1) / n * 6.283), i ? '#1a0a0a' : '#fff6cf', 3); } net.ve([q(-.88, z * 1.9), V(-1.05 * k, -.2 * k, z * .25 * k), V(-.85 * k, -.36 * k, z * .36 * k)], { r: .022 * k, cong: true, nhon: .3, min: 8 }); // râu
    const A = q(-.15, z * 2.3), B = V(.75 * k, -.62 * k, z * .85 * k), C = V(.95 * k, -.35 * k, z * .7 * k), D = q(.1, z * 2.1); mang.tam(A, B, C, CAM, 3); mang.tam(A, C, D, DO, 3); net.ve([A, B, C, D], { r: .022 * k }); for (const f of [.3, .6]) net.ve([A, B.clone().lerp(C, f)], { r: .013 * k }); } // vây bơi
  const V2 = [[-.15, .52], [.05, .95], [.45, 1.02], [.85, .82], [1.25, .52], [1.35, .3]]; for (let i = 0; i < 5; i++) { const a = V2[i], b = V2[i + 1], c = (x) => q(x, 0, .95); mang.tu(c(a[0]), V(a[0] * k + .12 * k, a[1] * k, 0), V(b[0] * k + .12 * k, b[1] * k, 0), c(b[0]), i % 2 ? DO : CAM, 3); net.ve([c(a[0]), V((a[0] + .12) * k, a[1] * k, 0)], { r: .018 * k }); } net.ve(V2.map(([x, y]) => V((x + .12) * k, y * k, 0)), { r: .026 * k, cong: true, min: 14 }); // vây lưng
  for (const s of [-1, 1]) { const P = [[2.1, 0], [2.5, s * .32], [3.0, s * .85], [3.35, s * 1.0], [3.1, s * .5], [2.75, s * .08]].map(([x, y]) => V(x * k, y * k, 0)); for (let i = 1; i < 5; i++) mang.tam(P[0], P[i], P[i + 1], i < 3 ? DO : CAM, 3); net.ve([...P, P[0]], { r: .028 * k, cong: true, min: 24 }); for (const f of [.25, .5, .75]) net.ve([P[0], P[3].clone().lerp(P[5], f)], { r: .015 * k }); } // đuôi
  return { gn: net.hinh(), gm: mang.hinh(), len: len * k };
}
export function caChep(duong, { co: k = 1, seed = 131, vao = 1.5 * k } = {}) { // vao: thu nhỏ dần trên quãng này trước khi chui vào cuối đường
  const { gn, gm, len } = hinhCa({ co: k, seed }), u = new Uon([gn, gm], duong, { len, luon: [.2 * k, 2.1 / k, 13], dauCung: 1.6 * k, ra: false, vao, doc: .15 }), nhom = new THREE.Group(); nhom.add(dongM(gm), dong(gn, 1.25)); nhom.visible = false; return { nhom, uon: u, ve(t) { nhom.visible = t >= duong.t0 && t < duong.t1 + .02; if (nhom.visible) u.ve(t); } };
}
// Bụi vàng rơi lại sau thân: trả mảng vệt để gộp vào vetSang
export function buiVang(duong, t0, t1, n, { len = 26, seed = 7, co = .055, mau = ['#ffd98a', '#fff2c8', '#ff9a50'] } = {}) { const r = rng(seed), ds = []; for (let i = 0; i < n; i++) { const t = t0 + (t1 - t0) * r(), l = duong.dl(t) - len * Math.pow(r(), 1.3); if (l < .5) continue; ds.push({ o: duong.tai(l).add(V(r() - .5, r() - .5, r() - .5)), v: V(r() - .5, r() - .2, r() - .5).multiplyScalar(2.4), t, song: 1 + r() * 1.3, kieu: 0, co: co * (.6 + .8 * r()), mau: mau[(r() * mau.length) | 0] }); } return ds; }
