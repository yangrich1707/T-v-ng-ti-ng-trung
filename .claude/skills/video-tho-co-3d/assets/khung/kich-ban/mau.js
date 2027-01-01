// KỊCH BẢN MẪU: 生查子·元夕 (Âu Dương Tu) — "ngước lên trăng rồi cúi xuống: người đã không còn".
// Nhịp 96 BPM → 1 ô nhịp = 2,5 s. Mỗi câu thơ chiếm đúng một ô nhịp.
import * as THREE from 'three';
import { V, G, Net, Mang, meshNet, meshMang, duongMay, MayChieu, muot, rng, kep, mau } from '../src/loi.js';
import * as M from '../src/mo-dun.js';
import * as K from '../src/khong-khi.js';
import { damDong } from '../src/nguoi.js';
import { LopChu } from '../src/chu.js';
const O = 2.5, DAI = 27.5;

const CAU = [ // cot 0 là cột ngoài cùng bên phải
  { chu: '去年元夜时', t: O * 1, cot: 0, het: O * 5 + .3, dich: 'Đêm Nguyên tiêu năm ngoái', dichHet: O * 2 },
  { chu: '花市灯如昼', t: O * 2, cot: 1, het: O * 5 + .3, dich: 'chợ hoa đèn sáng tựa ban ngày', dichHet: O * 3 },
  { chu: '月上柳梢头', t: O * 3, cot: 2, het: O * 5 + .3, dich: 'Trăng lên đầu ngọn liễu', dichHet: O * 4 },
  { chu: '人约黄昏后', t: O * 4, cot: 3, het: O * 5 + .3, dich: 'người hẹn nhau sau lúc hoàng hôn' },
  { chu: '今年元夜时', t: O * 5 + .625, cot: 0, dich: 'Đêm Nguyên tiêu năm nay', dichHet: O * 6 },
  { chu: '月与灯依旧', t: O * 6, cot: 1, dich: 'trăng và đèn vẫn như xưa', dichHet: O * 7 + .625 },
  { chu: '不见去年人', t: O * 7 + .625, cot: 2, dich: 'Chẳng thấy người năm ngoái', dichHet: O * 8 + .625 },
  { chu: '泪湿春衫袖', t: O * 8 + .625, cot: 3, dich: 'lệ thấm ướt tay áo xuân' }];
const DAU = [{ chu: '元夕', t: O * 9 + .625, cot: 3, y: 790 }];

const KHUNG_HEN = { tu: [.4, 2.95, -75.2], nhin: [-3.7, 3.35, -84.5], goc: 42 }; // khung hình lặp lại: lần đầu hai người, lần sau một người
const MAY = [
  { t: 0, tu: [0, 15, 50], nhin: [-5, 20, -60], goc: 48 },
  { t: 2.5, tu: [0, 12.5, 41], nhin: [-3, 14, -60], goc: 48 },
  { t: 5, tu: [0, 7.6, 17], nhin: [0, 7.5, -50], goc: 50 },
  { t: 7.6, tu: [.6, 5.3, -25], nhin: [0, 6.8, -80], goc: 50 },
  { t: 9, tu: [2.6, 8.6, -57], nhin: [-5.5, 8.5, -92], goc: 46 },
  { t: 10.3, tu: [3, 5.6, -68.5], nhin: [-5.2, 6.8, -88], goc: 42 },
  { t: 12, ...KHUNG_HEN, dung: true }, { t: 12.7, ...KHUNG_HEN, dung: true },
  { t: 14.9, tu: KHUNG_HEN.tu, nhin: [-3.6, 6.9, -84.2], goc: 40, dung: true }, { t: 17, tu: KHUNG_HEN.tu, nhin: [-3.3, 7.2, -84.2], goc: 36, dung: true },
  { t: 18.7, ...KHUNG_HEN, dung: true }, { t: 20, ...KHUNG_HEN, dung: true },
  { t: DAI, tu: [-2.3, 2.5, -78.5], nhin: [-4.35, 2.3, -84.5], goc: 40 }];

export async function dung(canvas, w, h) {
  const mc = new MayChieu(canvas, w, h), S = mc.scene, chu = new LopChu(w, h, { cau: CAU, dau: DAU }); await chu.nap(); mc.cuoi.uniforms.tChu.value = chu.tx;
  const may = duongMay(MAY), dens = [], netMesh = [];
  const dat = (md, x, y, z, ry, tu, dur, { den = tu + dur * .9, r = .46, treo = true, sang = 1 } = {}) => { // đặt một mô-đun vào cảnh
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; md.gn ??= md.net.ds.length ? md.net.hinh() : null; md.gm ??= md.mang.P.length ? md.mang.hinh() : null;
    if (md.gm) g.add(meshMang(md.gm, tu + dur * .25, dur * .95, den)); if (md.gn) { const n = meshNet(md.gn, tu, dur, sang); g.add(n); netMesh.push({ n, tu, dur }); } S.add(g); g.updateMatrixWorld(true);
    if (treo) md.den.forEach((p, i) => dens.push({ p: p.clone().applyMatrix4(g.matrixWorld), r, bat: den + (i % 4) * .09 })); return g; };

  // --- Trời, trăng, núi, nước ---
  const huongTrang = V(-7.1, 6.9, -18);
  S.add(K.troi(), K.trang(huongTrang, 78), K.nui(560, 120, '#1c3f7a', 3), K.nui(430, 70, '#12604f', 9), K.may([{ p: [-95, 62, -230], s: 7 }, { p: [70, 74, -240], s: 8 }, { p: [20, 56, -260], s: 5 }, { p: [130, 50, -210], s: 7 }]));
  const nuoc = K.nuoc(700, 500, -60); S.add(nuoc);
  S.add(K.denTroi(300, [-130, 130, 4, 110, -230, 20]));

  // --- Nền: hai bờ kênh và quảng trường ---
  const nen = new Mang(), ke = new Net(2), rs = rng(4), NS = { r: .008, tre: .7, mau: '#a9986e' }, D0 = 34, D1 = -62;
  for (const s of [-1, 1]) { const x0 = s * 7, x1 = s * 90; nen.hop((x0 + x1) / 2, 0, (D0 + D1) / 2, 83, 1, D0 - D1, '#1b2a63'); ke.ve([V(x0, 1.02, D0), V(x0, 1.02, D1)], { r: .07, tre: .1 }); M.lanCan(ke, [V(s * 7.3, 1, D0), V(s * 7.3, 1, D1)], .95, 2.2, .04); for (const x of [9.2, 11.6]) ke.ve([V(s * x, 1.01, D0), V(s * x, 1.01, D1)], { r: .02, tre: .6 }); for (let z = D0; z > D1; z -= 4) ke.ve([V(s * 7.3, 1.01, z), V(s * 13, 1.01, z)], { r: .01, tre: .6, mau: '#a9986e' }); }
  nen.hop(0, 0, -122, 180, 1, 120, '#1b2a63'); ke.ve([V(-7, 1.02, D1), V(7, 1.02, D1)], { r: .07 });
  for (let i = -6; i <= 6; i++) for (let z = -63; z > -112; z -= 8) if (rs() < .75) ke.ve([V(i * 4, 1.01, z - rs() * 2), V(i * 4, 1.01, z - 4 - rs() * 4)], NS); for (let z = -64; z > -112; z -= 4) for (let x = -26; x < 26; x += 6.5) if (rs() < .72) ke.ve([V(x + rs(), 1.01, z), V(x + 3 + rs() * 3.4, 1.01, z)], NS);
  S.add(meshMang(nen.hinh(), 2.3, 1.2, 4.6), meshNet(ke.hinh(.9), 3, 3, .9));

  // --- Phố đèn ---
  const L = [M.lau({ tang: 3, rong: 10.5, sau: 7, seed: 1 }), M.lau({ tang: 2, rong: 9, sau: 6.5, cao: 3.3, seed: 2 }), M.lau({ tang: 3, rong: 8, sau: 6, cao: 2.9, thu: .86, seed: 3 })];
  const pho = [[18, 0], [5, 1], [-8, 2], [-21, 0], [-34, 1], [-47, 2]];
  pho.forEach(([z, k], i) => { dat(L[k], -17.5, 0, z, Math.PI / 2, 2.75 + i * .22, 2.3, { den: 5.1 + i * .22 }); dat(L[(k + 1) % 3], 17.5, 0, z - 2, -Math.PI / 2, 2.9 + i * .22, 2.3, { den: 5.2 + i * .22 }); });
  dat(M.lau({ tang: 4, rong: 19, sau: 11, cao: 3.5, thu: .8, seed: 6 }), 6, 0, -124, 0, 4.2, 2.4, { den: 6.9, r: .7 });
  dat(L[1], -25, 0, -104, .75, 4.3, 2, { den: 6.7 }); dat(L[2], 27, 0, -98, -.9, 4.3, 2, { den: 6.8 }); dat(L[0], 27, 0, -76, -Math.PI / 2, 4.2, 2, { den: 6.6 }); dat(L[2], -27, 0, -78, Math.PI / 2, 4.2, 2, { den: 6.6 });
  dat(M.cau({ dai: 19, cao: 3.2 }), 0, 0, -56, 0, 3.9, 2, { den: 6.3, r: .38 });
  const xa = new Net(5), xm = new Mang(), nn = [M.nhaNen({ seed: 1 }), M.nhaNen({ rong: 9, seed: 2 })], r = rng(21), m4 = new THREE.Matrix4();
  for (let i = 0; i < 70; i++) { const s = r() < .5 ? -1 : 1, gan = i < 46, x = gan ? s * (29 + r() * 46) : (r() - .5) * 120, z = gan ? 26 - r() * 150 : -142 - r() * 30; m4.makeRotationY(Math.round(r() * 4) * Math.PI / 2 + (r() - .5) * .3).setPosition(x, 1, z); const k = nn[i % 2]; xa.gop(k.net, m4, { tre: r() * .6 }); xm.gop(k.mang, m4); }
  S.add(meshMang(xm.hinh(), 4, 2, 6), meshNet(xa.hinh(1.2), 3.6, 2.6, .5));

  // --- Dây đèn bắc ngang kênh, liễu, thuyền ---
  const day = new Net(8); for (const z of [3, -10, -23]) { const p = []; for (let i = 0; i <= 14; i++) { const u = i / 7 - 1, y = 9 + 1.5 * u * u /* máy quay chui dưới: đáy đèn phải cao hơn đường bay ≥ 1 m */; p.push(V(u * 11, y, z)); if (i % 2 === 1) dens.push({ p: V(u * 11, y - .75, z), r: .55, bat: 5.3 - z * .03 + i * .03 }); } day.ve(p, { r: .035, tre: .2 }); for (const s of [-1, 1]) day.ve([V(s * 11, 1, z), V(s * 11, 10.6, z)], { r: .1, mau: '#d0563a', tre: .1 }); }
  S.add(meshNet(day.hinh(), 3.6, 1.8));
  const lNho = M.lieu({ cao: 5.6, tan: 2.8, seed: 31, day: .62 }); for (const [x, z] of [[-9.6, 11], [9.8, -3], [-9.6, -30], [9.6, -42], [20, -88], [-19, -94]]) dat(lNho, x, 1, z, z, 3.3 + Math.abs(z - 10) * .02, 2);
  dat(M.lieu({ cao: 8.6, tan: 5.2, seed: 12, day: 1.25 }), -7.6, 1, -86.5, 0, 4.2, 2.4);
  const th = M.thuyen(), thuyen = [[-2.6, 6, .2], [2.9, -14, -.25], [-2.2, -33, .1]].map(([x, z, a], i) => ({ g: dat(th, x, .05, z, Math.PI / 2 + a, 3.8 + i * .3, 1.5, { treo: false }), x, z, i }));
  dens.push({ p: V(-2.9, 1.28, -83.4), r: .2, bat: 16.2 }); // chiếc đèn chàng để lại, hiện ra lúc máy quay đang nhìn trăng
  S.add(K.denLong(dens));

  // --- Người ---
  const LOAI = [{ ao: '#2f74b5' }, { ao: '#9c3553', phu: 'quat' }, { ao: '#1f8a68', phu: 'o' }, { ao: '#b0852c', phu: 'den' }, { kieu: 'nam', ao: '#2b4f9a' }, { kieu: 'nam', ao: '#8a6b25', phu: 'den' }, { kieu: 'nam', ao: '#a3322a', phu: 'ganh' }, { kieu: 'tre', ao: '#c2453f', phu: 'den' }, { kieu: 'tre', ao: '#2c8f7a' }, { ao: '#6a4aa0', phu: 'den' }];
  const ng = []; for (let i = 0; i < 120; i++) { const pho2 = i < 62, s = r() < .5 ? -1 : 1; let p; if (pho2) p = V(s * (8.2 + r() * 3.4), 1, 24 - r() * 82); else do p = V((r() - .5) * 46, 1, -66 - r() * 42); while (Math.abs(p.x + 3) < 8.5 && p.z > -93); const v = r() < .55 ? (r() - .5) * .9 : 0; ng.push({ p, loai: (r() * LOAI.length) | 0, lat: pho2 ? r() < .5 : v < 0, cao: 1.62 + r() * .2, di: pho2 ? [0, v] : [v * .5, 0], tu: 4.9 + r() * 1.5, den: !pho2 && r() < .72 ? 15.5 + r() : 999 }); }
  for (let i = 0; i < 9; i++) { const x = -7 + i * 1.7; ng.push({ p: V(x, 1 + 3.2 * (1 - Math.pow(2 * x / 19, 2)), -56 + (r() - .5) * 2), loai: i % LOAI.length, lat: i % 2, tu: 5.6 }); }
  S.add(damDong(LOAI, ng));
  // Hai nhân vật chính vẽ nét hơn. Chàng biến mất đúng lúc máy quay đang nhìn trăng.
  S.add(damDong([{ ao: '#b4c4e2' }, { kieu: 'nam', ao: '#1d6f86', phu: 'den' }], [{ p: V(-4.35, 1, -83.6), loai: 0, lat: 1, cao: 1.78, tu: 5 }, { p: V(-2.75, 1, -83.5), loai: 1, lat: 1, cao: 1.9, tu: 5, den: 15.4 }], { oPx: 512 }));

  // --- Pháo hoa và sao rơi vẽ thành phố ---
  const nguon = [{ t: 1.55, p: V(-16, 44, -45) }, { t: 1.95, p: V(22, 47, -50) }, { t: 2.35, p: V(2, 40, -30) }, { t: 2.3, p: V(-34, 38, -20) }, { t: 2.55, p: V(34, 36, -15) }], vet = [];
  nguon.forEach((o, i) => vet.push(...K.phaoHoa(o.p, o.t, { R: 15, n: 150, seed: i, mau: ['#ffe2a2', '#fff4da'], song: 2 })));
  netMesh.slice(0, 20).forEach(({ n, tu, dur }, i) => vet.push(...K.saoVe(n, tu, dur, i < 12 ? 46 : 20, nguon, i)));
  const nhip = []; for (let i = 0; i < 26; i++) { const t = 4.2 + i * .84; if (t > 17.5 && t < 30) continue; nhip.push(t); vet.push(...K.phaoHoa(V((r() - .5) * 150, 42 + r() * 26, -175 - r() * 40), t, { R: 17 + r() * 9, n: 130, seed: 40 + i, song: 2.2, mau: [['#ffd98a', '#fff2cf'], ['#a8c4ff', '#ffffff'], ['#ff9fb0', '#ffe2b0'], ['#8fe8d4', '#fff0c0']][i % 4] })); }
  S.add(K.vetSang(vet)); const chop = [...nguon.map((o) => o.t), ...nhip];
  S.add(K.canhHoa(150, 11, 40)); // cánh hoa

  return { dai: DAI, ve(t) {
    G.uTime.value = t; G.uAm.value = 1 - .82 * muot(12.9, 15.4, t); // sang "năm nay": đèn vẫn sáng, màu nguội đi
    let f = 0; for (const c of chop) if (t >= c) f += Math.exp(-(t - c) * 3.2); G.uFlash.value.set('#5f6fd0').multiplyScalar(Math.min(1.1, f * .42) * (1 - .6 * muot(13, 15, t)));
    thuyen.forEach(({ g, x, z, i }) => { g.position.set(x + Math.sin(t * .3 + i) * .3, .04 + Math.sin(t * 1.1 + i * 2) * .04, z + t * .18); g.rotation.z = Math.sin(t * .9 + i) * .02; });
    may(mc.cam, t); mc.cuoi.uniforms.uToi.value = muot(0, .8, t) * (1 - muot(DAI - 1.1, DAI - .1, t)); chu.ve(t); mc.ve(); } };
}
