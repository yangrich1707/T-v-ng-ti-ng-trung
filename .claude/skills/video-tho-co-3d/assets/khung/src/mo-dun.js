// MÔ-ĐUN KIẾN TRÚC: mỗi hàm trả về {net, mang, den:[điểm treo đèn]} ở gốc toạ độ, mặt tiền hướng +z.
import * as THREE from 'three';
import { V, Net, Mang, rng, tron } from './loi.js';
export const BANG = { mai: '#1f8d93', maiToi: '#0f4f6b', cot: '#a3231b', tuong: '#571318', toi: '#2a1018', da: '#16255c', xanh: '#0f5b45', go: '#7a3417' };

const xoan = (o, hx, k = 1) => { // đầu kìm mái cuộn lên
  const p = []; for (let i = 0; i <= 9; i++) { const a = i / 9 * Math.PI * 1.45, r = .55 * k * (1 - i / 9 * .62); p.push(V(o.x + hx * (.12 * k + Math.sin(a) * r), o.y + .55 * k - Math.cos(a) * r, o.z)); } return p; };

// Mái cong bốn phía. ngoai/trong: nửa kích thước [x,z] của diềm và của gờ trên
export function mai(net, mang, { x = 0, y, z = 0, ngoai, trong, h, cong = 1.6, vut = .9, ngoi = .62, noc = false, c1 = BANG.mai, c2 = BANG.maiToi }) {
  const goc = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
  for (let k = 0; k < 4; k++) {
    const a = goc[k], b = goc[(k + 1) % 4];
    const diem = (s, v) => {
      const ix = tron(a[0], b[0], s), iz = tron(a[1], b[1], s), g = Math.pow(Math.abs(2 * s - 1), 5) * Math.pow(v, 2.6);
      return V(x + tron(trong[0] * ix, ngoai[0] * ix, v) + ix * g * vut * .45, y + h * Math.pow(1 - v, cong) + g * vut, z + tron(trong[1] * iz, ngoai[1] * iz, v) + iz * g * vut * .45);
    };
    const dai = a[0] === b[0] ? ngoai[1] * 2 : ngoai[0] * 2, n = Math.max(4, Math.round(dai / ngoi)), M = 6;
    for (let i = 0; i < n; i++) for (let j = 0; j < M; j++) {
      const s0 = i / n, s1 = (i + 1) / n, v0 = j / M, v1 = (j + 1) / M;
      mang.tu(diem(s0, v1), diem(s1, v1), diem(s1, v0), diem(s0, v0), [v1, v1, v0, v0].map((v) => '#' + new THREE.Color(c2).lerp(new THREE.Color(c1), .25 + v * .75).getHexString()));
    }
    // mặt dưới mái
    const ha = (p) => p.setY(p.y - .1); for (let i = 0; i < 6; i++) { const s0 = i / 6, s1 = (i + 1) / 6; const t0 = V(x + tron(a[0], b[0], s0) * (trong[0] + .1), y - .05, z + tron(a[1], b[1], s0) * (trong[1] + .1)), t1 = V(x + tron(a[0], b[0], s1) * (trong[0] + .1), y - .05, z + tron(a[1], b[1], s1) * (trong[1] + .1)); mang.tu(t0, t1, ha(diem(s1, 1)), ha(diem(s0, 1)), BANG.toi); }
    for (let i = 1; i < n; i++) { const p = []; for (let j = 0; j <= 5; j++) p.push(diem(i / n, j / 5).add(V(0, .03, 0))); net.ve(p, { r: .032 }); }
    const vien = []; for (let i = 0; i <= 18; i++) vien.push(diem(i / 18, 1)); net.ve(vien, { r: .085 }); net.ve(vien.map((p) => p.clone().add(V(0, -.24, 0))), { r: .045 });
    for (let i = 0; i <= n; i += 1) { const p = diem(i / n, 1); net.ve([p, p.clone().add(V(0, -.24, 0))], { r: .03 }); }
    const song = []; for (let j = 0; j <= 8; j++) song.push(diem(0, j / 8).add(V(0, .06, 0))); net.ve(song, { r: .1 });
  }
  if (noc) { const l = V(x - trong[0], y + h + .1, z), r = V(x + trong[0], y + h + .1, z); net.ve([l, r], { r: .13 }); net.ve(xoan(l, -1), { r: .075, cong: true }); net.ve(xoan(r, 1), { r: .075, cong: true }); net.ve([V(x, y + h, z), V(x, y + h + .8, z)], { r: .09, nhon: .4 }); }
}

export function lanCan(net, pts, h = .85, cach = 1.3, r = .035) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.round(a.distanceTo(b) / cach));
    for (const k of [1, .55]) net.ve([a.clone().add(V(0, h * k, 0)), b.clone().add(V(0, h * k, 0))], { r: k === 1 ? r * 1.3 : r });
    for (let j = 0; j <= n; j++) { const p = a.clone().lerp(b, j / n); net.ve([p, p.clone().add(V(0, h * 1.15, 0))], { r: r * 1.25 }); }
  }
}

function than(net, mang, { y, w, d, h, chiTiet = 1 }, r) { // thân một tầng: cột đỏ, cửa giấy sáng
  const mat = [[w, V(0, 0, d / 2), 0], [w, V(0, 0, -d / 2), Math.PI], [d, V(w / 2, 0, 0), Math.PI / 2], [d, V(-w / 2, 0, 0), -Math.PI / 2]];
  mat.forEach(([L, tam, ry], mi) => {
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(tam.x, y, tam.z), q = (a, b, c = 0) => V(a, b, c).applyMatrix4(m);
    const n = Math.max(3, Math.round(L / 2.1) | 1), b = L / n;
    mang.tu(q(-L / 2, 0), q(L / 2, 0), q(L / 2, h), q(-L / 2, h), BANG.tuong);
    for (let i = 0; i < n; i++) {
      const x0 = -L / 2 + i * b + .22, x1 = x0 + b - .44, giua = i === (n >> 1) && y < 2, y0 = giua ? .05 : .55, y1 = h - .62;
      if (giua || r() < .12) mang.tu(q(x0, y0, .03), q(x1, y0, .03), q(x1, y1, .03), q(x0, y1, .03), BANG.toi); else mang.tu(q(x0, y0, .03), q(x1, y0, .03), q(x1, y1, .03), q(x0, y1, .03), '#ffb050', 1, x1 - x0, y1 - y0);
      if (mi !== 1 || chiTiet > 1) {
        net.ve([q(x0, y0, .06), q(x0, y1, .06), q(x1, y1, .06), q(x1, y0, .06), q(x0, y0, .06)], { r: .026 });
        const ren = []; for (let j = 0; j <= 8; j++) ren.push(q(tron(x0, x1, j / 8), y1 - .1 - .16 * Math.abs(Math.sin(j / 8 * Math.PI * 2)), .07)); net.ve(ren, { r: .02 });
      }
    }
    for (let i = 0; i <= n; i++) { const x = -L / 2 + i * b; for (const s of [-.14, .14]) net.ve([q(x + s, 0, .16), q(x + s, h, .16)], { r: .026 }); mang.tu(q(x - .14, 0, .14), q(x + .14, 0, .14), q(x + .14, h, .14), q(x - .14, h, .14), BANG.cot); }
    net.ve([q(-L / 2, h - .35, .12), q(L / 2, h - .35, .12)], { r: .035 });
  });
}

// Lầu nhiều tầng. thu: mỗi tầng thu nhỏ bao nhiêu
export function lau({ tang = 3, rong = 10, sau = 7, cao = 3.1, thu = .84, seed = 1, c1, c2 } = {}) {
  const net = new Net(seed), mang = new Mang(), den = [], r = rng(seed + 50); let y = 1, w = rong, d = sau;
  mang.hop(0, 0, 0, rong + 2.6, 1, sau + 2.6, BANG.da);
  const be = (yy) => [[-1, 1], [1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => V(a * (rong / 2 + 1.3), yy, b * (sau / 2 + 1.3)));
  net.ve(be(1), { r: .06 }); net.ve(be(.08), { r: .035 }); lanCan(net, be(1).slice(0, 2), .7, 1.5, .028);
  for (let f = 0; f < tang; f++) {
    than(net, mang, { y, w, d, h: cao }, r); y += cao; const cuoi = f === tang - 1, w2 = w * thu, d2 = d * thu;
    const ng = [w / 2 + 1.35, d / 2 + 1.35];
    mai(net, mang, { y: y - .25, ngoai: ng, trong: cuoi ? [w * .3, .04] : [w2 / 2 + .05, d2 / 2 + .05], h: cuoi ? d * .36 + .7 : 1.15, vut: cuoi ? 1.15 : .8, noc: cuoi, c1, c2 });
    for (const s of [-1, 1]) den.push(V(s * (ng[0] - .1), y - .9, ng[1] - .1)); if (f === 0) for (const s of [-.34, .34]) den.push(V(s * w, y - .95, ng[1] - .25));
    if (!cuoi) { y += .85; const e = [w2 / 2 + .5, d2 / 2 + .5]; lanCan(net, [[-1, 1], [1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => V(a * e[0], y - .15, b * e[1])), .7, 1.4, .025); }
    w = w2; d = d2;
  }
  return { net, mang, den, cao: y };
}

export function cong({ rong = 15, seed = 3 } = {}) { // cổng tam quan (bài phường)
  const net = new Net(seed), mang = new Mang(), a = rong * .23, b = rong * .5, den = [];
  for (const x of [-b, -a, a, b]) { const h = Math.abs(x) > a + .1 ? 5.4 : 7.4; mang.hop(x, 0, 0, .62, h, .62, BANG.cot); mang.hop(x, 0, 0, 1.2, .9, 1.2, BANG.da); for (const s of [-.31, .31]) for (const t of [-.31, .31]) net.ve([V(x + s, .9, t), V(x + s, h, t)], { r: .045 }); }
  const xa = (x0, x1, y, h) => { mang.hop((x0 + x1) / 2, y, 0, x1 - x0, h, .5, BANG.xanh); for (const t of [-.28, .28]) { net.ve([V(x0, y, t), V(x1, y, t)], { r: .05 }); net.ve([V(x0, y + h, t), V(x1, y + h, t)], { r: .05 }); const n = Math.round((x1 - x0) / 1.1); for (let i = 0; i < n; i++) { const c = tron(x0, x1, (i + .5) / n), p = []; for (let j = 0; j <= 8; j++) p.push(V(c - .38 + .76 * j / 8, y + h * .3 + Math.sin(j / 8 * Math.PI) * h * .42, t * 1.05)); net.ve(p, { r: .028 }); } } };
  xa(-b, -a, 4.1, 1); xa(a, b, 4.1, 1); xa(-a, a, 5.9, 1.15);
  const mid = (a + b) / 2; for (const s of [-1, 1]) mai(net, mang, { x: s * mid, y: 5.3, ngoai: [(b - a) / 2 + .8, 1.5], trong: [(b - a) / 2 * .55, .04], h: 1.5, vut: .8, noc: true });
  mai(net, mang, { y: 7.3, ngoai: [a + 1.2, 1.9], trong: [a * .62, .04], h: 2, vut: 1.1, noc: true });
  den.push(V(-mid, 3.3, 0), V(mid, 3.3, 0), V(0, 4.9, 0)); return { net, mang, den };
}

export function cau({ dai = 20, cao = 3.4, rong = 4, seed = 5 } = {}) { // cầu vồng bắc theo trục x
  const net = new Net(seed), mang = new Mang(), N = 20, den = [], y = (x) => cao * (1 - Math.pow(2 * x / dai, 2)) + 1, z = rong / 2;
  for (let i = 0; i < N; i++) { const a = -dai / 2 + dai * i / N, b = a + dai / N; mang.tu(V(a, y(a), z), V(b, y(b), z), V(b, y(b), -z), V(a, y(a), -z), BANG.go); for (const s of [z, -z]) { mang.tu(V(a, y(a) - .85, s), V(b, y(b) - .85, s), V(b, y(b), s), V(a, y(a), s), BANG.cot); net.ve([V(a, y(a) - .85, s * 1.02), V(b, y(b), s * 1.02)], { r: .025 }); } }
  for (const s of [z, -z]) { for (const [dy, r] of [[0, .06], [-.85, .07], [.95, .06], [.5, .03]]) { const p = []; for (let i = 0; i <= N; i++) { const x = -dai / 2 + dai * i / N; p.push(V(x, y(x) + dy, s * 1.02)); } net.ve(p, { r }); }
    for (let i = 0; i <= N; i += 1) { const x = -dai / 2 + dai * i / N; net.ve([V(x, y(x), s), V(x, y(x) + 1.12, s)], { r: .045 }); } for (const f of [-.32, -.11, .11, .32]) den.push(V(f * dai, y(f * dai) - 1.75, s)); }
  return { net, mang, den };
}

export function lieu({ cao = 7, tan = 4.2, seed = 7, day = 1 } = {}) { // cây liễu rủ
  const net = new Net(seed), r = rng(seed + 9), G = ['#3fd6a0', '#1f9a74', '#7af0bf', '#2bb487'];
  const g = [V(0, 0, 0), V(.25, cao * .22, .1), V(-.15, cao * .45, 0), V(.3, cao * .68, -.1), V(.1, cao * .82, 0)];
  net.ve(g, { r: .34, cong: true, nhon: .4, tre: .1, mau: '#8f7350' }); for (let i = 0; i < 4; i++) { const a = i * 1.7; net.ve(g.map((p, j) => p.clone().add(V(Math.cos(a + j * .5), 0, Math.sin(a + j * .5)).multiplyScalar(.33 - j * .05))), { r: .05, cong: true, tre: .05 + i * .05 }); }
  const nc = 11; for (let i = 0; i < nc; i++) {
    const a = i / nc * Math.PI * 2 + r() * .4, R = tan * (.55 + .5 * r()), o = g[3].clone().lerp(g[4], r()), dinh = cao * (.95 + .2 * r()), d = V(Math.cos(a), 0, Math.sin(a));
    const canh = new THREE.CatmullRomCurve3([o, o.clone().addScaledVector(d, R * .35).setY(dinh), o.clone().addScaledVector(d, R * .75).setY(dinh * .99), o.clone().addScaledVector(d, R).setY(dinh * .9)]);
    net.ve(canh.getPoints(10), { r: .09, nhon: .3, tre: .25 + r() * .2, du: .15 });
    const ns = Math.round(9 * day); for (let j = 0; j < ns; j++) {
      const p = canh.getPoint(.3 + .7 * (j + r() * .6) / ns), L = Math.min(p.y - 1.1, (2.2 + r() * 3) * cao / 7), e = V((r() - .5) * .5, 0, (r() - .5) * .5), c = G[(r() * 4) | 0], tre = .4 + r() * .5;
      net.ve([p, p.clone().add(V(e.x * .6, -L * .5, e.z * .6)), p.clone().add(V(e.x, -L, e.z))], { r: .018, mau: c, du: 1, tre });
      for (let k = 1; k < 11; k++) { const q = p.clone().add(V(e.x * k / 11, -L * k / 11, e.z * k / 11)), s = (k % 2 ? 1 : -1) * (.1 + r() * .1); net.ve([q, q.clone().add(V(s, -.24, (r() - .5) * .16))], { r: .036, nhon: .25, mau: c, du: k / 11, duDeu: true, tre }); }
    }
  } return { net, mang: new Mang(), den: [] };
}

export function thuyen({ seed = 11 } = {}) { // thuyền mui vòm
  const net = new Net(seed), mang = new Mang(), L = 2.6, be = (u) => .78 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 2.6))) + .05, yy = (u) => .42 + .55 * Math.pow(Math.abs(u), 3), N = 14;
  for (let i = 0; i < N; i++) { const a = -1 + 2 * i / N, b = a + 2 / N; for (const s of [-1, 1]) mang.tu(V(a * L, -.1, s * be(a) * .6), V(b * L, -.1, s * be(b) * .6), V(b * L, yy(b), s * be(b)), V(a * L, yy(a), s * be(a)), '#5a2413'); mang.tu(V(a * L, .2, be(a) * .85), V(b * L, .2, be(b) * .85), V(b * L, .2, -be(b) * .85), V(a * L, .2, -be(a) * .85), '#2b1420'); }
  for (const s of [-1, 1]) { const p = [], q = []; for (let i = 0; i <= 20; i++) { const u = -1 + i / 10; p.push(V(u * L, yy(u), s * be(u))); q.push(V(u * L, yy(u) - .25, s * be(u) * .9)); } net.ve(p, { r: .055 }); net.ve(q, { r: .03 }); }
  const vom = (x) => Array.from({ length: 11 }, (_, i) => { const a = i / 10 * Math.PI; return V(x, .45 + Math.sin(a) * 1.05, Math.cos(a) * .8); }), M = 6;
  for (let i = 0; i < M; i++) { const A = vom(-1.2 + 2.4 * i / M), B = vom(-1.2 + 2.4 * (i + 1) / M); for (let j = 0; j < 10; j++) mang.tu(A[j], B[j], B[j + 1], A[j + 1], '#17727c'); net.ve(A, { r: .035 }); if (i === M - 1) net.ve(B, { r: .05 }); }
  net.ve([V(2.1, .6, 0), V(2.1, 2, 0), V(2.45, 2.1, 0)], { r: .04 }); return { net, mang, den: [V(2.45, 1.6, 0)] };
}

export function nhaNen({ rong = 7, sau = 5, seed = 20 } = {}) { // nhà nền, ít nét, để lấp xa
  const net = new Net(seed), mang = new Mang(); mang.hop(0, 0, 0, rong, 2.8, sau, '#1a2050');
  for (const s of [-.28, 0, .28]) mang.tu(V(s * rong - .45, .7, sau / 2 + .03), V(s * rong + .45, .7, sau / 2 + .03), V(s * rong + .45, 2.1, sau / 2 + .03), V(s * rong - .45, 2.1, sau / 2 + .03), '#ffb050', 1, .9, 1.4);
  mai(net, mang, { y: 2.7, ngoai: [rong / 2 + 1, sau / 2 + 1], trong: [rong * .3, .04], h: 2, vut: .7, ngoi: 1.4, c1: '#14566b', c2: '#0d2f55' }); net.ds = net.ds.filter((l) => l.r > .05); return { net, mang, den: [] };
}
