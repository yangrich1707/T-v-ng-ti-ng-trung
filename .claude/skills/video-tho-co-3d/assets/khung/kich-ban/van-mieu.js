// VĂN MIẾU – QUỐC TỬ GIÁM: "nguyên khí" là ánh sáng. Lời văn bia khoa 1442 (Thân Nhân Trung soạn, dựng 1484).
// Ý đạo diễn: cả Văn Miếu tắt dần chỉ còn một ngọn đèn học trò; chính ngọn đèn ấy thắp sáng lại tất cả,
// rồi cá chép dưới giếng Thiên Quang vượt qua ô cửa tròn Khuê Văn Các mà hoá rồng (phù điêu "Cá chép hoá rồng" có thật trên cổng Văn Miếu).
// Máy quay đi đúng trục thật Nam → Bắc: Văn Miếu Môn → Đại Trung Môn → Khuê Văn Các → giếng Thiên Quang → nhà bia. 96 BPM, 1 ô = 2,5 s.
import * as THREE from 'three';
import { V, G, Net, Mang, meshNet, meshMang, duongMay, MayChieu, muot, rng, kep } from '../src/loi.js';
import * as K from '../src/khong-khi.js';
import * as VM from '../src/van-mieu.js';
import { damDong } from '../src/nguoi.js';
import { LopChu } from '../src/chu.js';
import { DuongBay, rong, caChep, hinhCa, buiVang } from '../src/rong.js';
const DAI = 45, TAT = 23.1, LAI = 28.75, NHAY = 31.25, HOA = 32.5, NO = 37.5, FONT = '"Yuji Boku","Ma Shan Zheng"';

const HET = 28.5, CAU = [
  { chu: '賢材國家之元氣', t: 15, cot: 0, y: 120, het: HET, dich: 'Hiền tài là nguyên khí của quốc gia', ghi: 'Văn bia tiến sĩ khoa 1442 · Thân Nhân Trung soạn', dichHet: 18 },
  { chu: '元氣盛則國勢強以隆', t: 18.125, cot: 1, y: 140, het: HET, co: 76, dich: 'nguyên khí thịnh thì thế nước mạnh, rồi lên cao', dichHet: 22.6 },
  { chu: '元氣餒則國勢弱以污', t: 23.125, cot: 2, y: 160, het: HET, co: 76, dich: 'nguyên khí suy thì thế nước yếu, rồi xuống thấp', dichHet: 27.4 },
  { chu: '', t: 31.25, dich: 'Cá chép vượt Vũ Môn, hoá rồng', dichHet: 36.6, het: 36.7 },
  { chu: '文廟國子監', t: 39.375, cot: .4, y: 190, co: 112, dich: 'Văn Miếu – Quốc Tử Giám', ghi: 'Thăng Long – Hà Nội' }];
const DAU = [{ chu: '奎文', t: 41.875, cot: .4, y: 835 }];

const A = { tu: [2.2, 3.2, -103.5], nhin: [-3.6, 6.6, -70], goc: 48 }; // khung lặp lại: Khuê Văn Các soi bóng giếng Thiên Quang
const MAY = [
  { t: 0, tu: [0, 5.5, 47], nhin: [-3, 52, -40], goc: 50 }, { t: 2.1, tu: [0, 5.4, 46], nhin: [-2, 43, -40], goc: 50 },
  { t: 4.2, tu: [0, 5, 35], nhin: [0, 8, -10], goc: 46 }, { t: 5.9, tu: [0, 4.2, 23], nhin: [0, 6.2, -20], goc: 46 },
  { t: 7.6, tu: [0, 3.4, 2], nhin: [0, 4.4, -34], goc: 48 }, { t: 8.6, tu: [0, 5.2, -10], nhin: [0, 7, -50], goc: 48 },
  { t: 9.9, tu: [0, 11.4, -28], nhin: [0, 8.2, -72], goc: 46 }, { t: 11.2, tu: [.5, 8.4, -45], nhin: [0, 7.6, -72], goc: 44 },
  { t: 12.6, tu: [0, 4.4, -61], nhin: [0, 5, -100], goc: 48 }, { t: 13.5, tu: [0, 4.05, -71], nhin: [0, 4.9, -118], goc: 50 },
  { t: 14.6, tu: [-1.5, 4.7, -82], nhin: [-4, 4.6, -122], goc: 50 }, { t: 15.6, tu: [-7.5, 4.3, -89.5], nhin: [-18, 3.4, -106], goc: 46 },
  { t: 16.8, tu: [-15.4, 3, -98.9], nhin: [-21.5, 2.6, -102.5], goc: 41 }, { t: 17.9, tu: [-17.2, 2.75, -101], nhin: [-21.4, 2.62, -102.65], goc: 38 },
  { t: 19.1, tu: [-11, 4.6, -103.5], nhin: [-18, 6.5, -86], goc: 46 }, { t: 20.8, ...A, dung: true },
  { t: 23.2, tu: [1.9, 3.15, -102.6], nhin: A.nhin, goc: 47 }, { t: 25.2, tu: [1.2, 3.05, -99], nhin: [-2.4, 5, -70], goc: 44 },
  { t: 27.5, tu: [-.2, 2.75, -77.6], nhin: [-.5, 2.85, -71.4], goc: 31, dung: true }, { t: 28.9, tu: [-.2, 2.75, -77.4], nhin: [-.5, 2.95, -71.4], goc: 31, dung: true },
  { t: 30.85, tu: [1.1, 3.1, -102.6], nhin: [1.2, 6.2, -70], goc: 49 }, { t: 32.4, tu: [1.1, 3, -101.8], nhin: [.7, 6.9, -70], goc: 47 },
  { t: 34, tu: [.6, 3.6, -104], nhin: [1.2, 7.6, -74], goc: 52 }, { t: 36, tu: [-.4, 4.8, -110], nhin: [0, 9.6, -72], goc: 54 },
  { t: 38, tu: [-.2, 5.4, -113], nhin: [-.8, 14, -70], goc: 54 }, { t: 41, tu: [.4, 5.6, -113.8], nhin: [-1.4, 14.8, -70], goc: 52 }, { t: DAI, tu: [.9, 5.7, -113.4], nhin: [-1.6, 15.4, -70], goc: 51 }];
// Cá nhảy từ mặt giếng vào ô cửa tròn; rồng chui ra, sà qua mặt nước, cuộn quanh gác rồi lượn trên nóc
const BAY_CA = [[30.7, 8.6, -4.6, -89.6], [30.94, 7.9, -.1, -88.8], [31.3, 6.4, 5.4, -87], [31.7, 4.1, 8.6, -83.8], [32.05, 1.9, 9.3, -79.6], [32.3, .45, 8.6, -75.6], [32.5, 0, 7.8, -71.6]];
const BAY_RONG = [[32.5, 0, 7.8, -71.2], [32.8, 0, 7.75, -75.2], [33.3, 1.4, 6, -83], [33.85, 4.6, 4.6, -91.6], [34.45, 9.8, 5.6, -90.6], [35, 12.6, 8.2, -82], [35.6, 10.6, 10.6, -70.5], [36.2, 2.4, 13.4, -60.5], [36.8, -8.4, 14.8, -64], [37.4, -11.8, 16, -72], [38, -5, 17.6, -78.5], [38.65, 6, 19.8, -77.5], [39.4, 11.4, 22, -70], [40.4, 5.8, 24.4, -62.5], [41.7, -4.4, 26, -63.5], [43.2, -9.6, 27, -70.5], [45.2, -6, 28, -77]];
const moc = (ds) => ds.map(([t, ...p]) => ({ t, p }));

export async function dung(canvas, w, h) {
  const mc = new MayChieu(canvas, w, h), S = mc.scene, chu = new LopChu(w, h, { cau: CAU, dau: DAU, font: FONT }); await chu.nap();
  for (const f of FONT.split(',')) await document.fonts.load(`60px ${f}`, '文廟門奎文閣大成門大中門大寶三年壬戌科進士題名記賢材國家之元氣盛則勢強以隆餒弱污'); mc.cuoi.uniforms.tChu.value = chu.tx;
  const may = duongMay(MAY), dens = [], netMesh = [], r = rng(33);
  const dat = (md, x, y, z, ry, tu, dur, { den = tu + dur * .9, r: R = .4, treo = true, sang = 1 } = {}) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; md.gn ??= md.net.ds.length ? md.net.hinh() : null; md.gm ??= md.mang.P.length ? md.mang.hinh() : null;
    if (md.gm) g.add(meshMang(md.gm, tu + dur * .25, dur * .95, den)); if (md.gn) { const n = meshNet(md.gn, tu, dur, sang); g.add(n); netMesh.push({ n, tu, dur }); } S.add(g); g.updateMatrixWorld(true);
    if (treo) md.den.forEach((p, i) => dens.push({ p: p.clone().applyMatrix4(g.matrixWorld), r: R, bat: den + (i % 4) * .09 })); return g; };
  const bien = (chuB, w2, h2, x, y, z, ry, tu) => { const b = VM.bien(chuB, w2, h2, FONT, tu); b.position.set(x, y, z); b.rotation.y = ry; S.add(b); };

  // --- Trời, chòm sao Khuê, nước ---
  const khue = VM.chomKhue(), BAC = V(-.04, .6, -1), NAM = V(-.13, .36, 1);
  S.add(K.troi(), K.nui(560, 62, '#1c3f7a', 13), khue, K.may([{ p: [-90, 50, -250], s: 6 }, { p: [85, 62, -250], s: 7 }, { p: [-80, 40, 130], s: 6 }, { p: [95, 52, 140], s: 6 }]), K.nuoc(700, 560, -60));

  // --- Nền đất, đường gạch, giếng Thiên Quang ---
  const nen = new Mang(), dg = new Mang(), ke = new Net(2), GX = 13, Z0 = -81, Z1 = -107, tam = (x0, x1, z0, z1, c) => dg.tu(V(x0, 1.03, z0), V(x1, 1.03, z0), V(x1, 1.03, z1), V(x0, 1.03, z1), c);
  nen.hop(0, 0, (80 + Z0) / 2, 190, 1, 80 - Z0, VM.SAC.co); nen.hop(0, 0, (Z1 - 270) / 2, 190, 1, 270 + Z1, VM.SAC.co); for (const s of [-1, 1]) nen.hop(s * (GX + 95) / 2, 0, (Z0 + Z1) / 2, 95 - GX, 1, Z0 - Z1, VM.SAC.co);
  const GA = '#713a2e', gach = (x0, x1, z0, z1, mat = .5) => { tam(x0, x1, z0, z1, GA); for (let z = z0; z > z1; z -= 2.2) for (let x = x0; x < x1 - .5; x += 2.4) if (r() < mat) ke.ve(r() < .6 ? [V(x, 1.04, z), V(Math.min(x1, x + 1.2 + r() * 2), 1.04, z)] : [V(x, 1.04, z), V(x, 1.04, Math.max(z1, z - 1.2 - r() * 2))], { r: .009, tre: .7, mau: '#d09a68' }); for (const x of [x0, x1]) ke.ve([V(x, 1.05, z0), V(x, 1.05, z1)], { r: .035, tre: .4 }); };
  gach(-24, 24, 60, 2.3, .3); gach(-1.62, 1.62, 2.3, -2.3); gach(-2.6, 2.6, -2.3, -27); gach(-2.6, 2.6, -37, -63.5); gach(-19, 19, -75.6, Z0); gach(-19, 19, Z1, -115); gach(-19, -GX, Z0, Z1); gach(GX, 19, Z0, Z1); gach(-3, 3, -125, -155);
  for (const [a, b] of [[V(-GX, 0, Z0), V(GX, 0, Z0)], [V(GX, 0, Z0), V(GX, 0, Z1)], [V(GX, 0, Z1), V(-GX, 0, Z1)], [V(-GX, 0, Z1), V(-GX, 0, Z0)]]) { // bờ giếng kè đá
    const u = b.clone().sub(a), L = u.length(), n = V(-u.z, 0, u.x).normalize().multiplyScalar(-.03); u.normalize(); if (n.dot(V(0, 0, (Z0 + Z1) / 2).sub(a)) < 0) n.negate(); const q = (x, y) => a.clone().addScaledVector(u, x).add(n).add(V(0, y, 0));
    dg.tu(q(0, -.3), q(L, -.3), q(L, 1.03), q(0, 1.03), '#5d6488'); ke.ve([q(0, .52), q(L, .52)], { r: .022, tre: .5 }); for (let x = .6; x < L; x += 1.5) ke.ve([q(x, .52), q(x, 1)], { r: .016, tre: .6 }), ke.ve([q(x + .75, .05), q(x + .75, .52)], { r: .016, tre: .6 }); }
  ke.ve([V(-GX, 1.02, Z0), V(GX, 1.02, Z0), V(GX, 1.02, Z1), V(-GX, 1.02, Z1), V(-GX, 1.02, Z0)], { r: .07, tre: .3 });
  for (const s of [-1, 1]) for (const [z0, z1] of [[-4, -26], [-38, -62]]) { nen.hop(s * 3.4, 1, (z0 + z1) / 2, .9, .5, z0 - z1, VM.SAC.reu); for (let i = 0; i < 90; i++) { const x = s * 3.4 + (r() - .5) * .9, z = z0 + (z1 - z0) * r(); ke.ve([V(x - .1, 1.48, z), V(x, 1.62 + r() * .1, z), V(x + .1, 1.48, z)], { r: .02, mau: r() < .5 ? '#4fd08c' : '#2c9a70', cong: true }); } }
  S.add(meshMang(nen.hinh(), 2.2, 1.2, 4.6), meshMang(dg.hinh(), 2.3, 1.2, 4.6), meshNet(ke.hinh(.9), 2.8, 3, .9));
  const lc = { net: new Net(3), mang: new Mang(), den: [] }; for (const z of [Z0 + .35, Z1 - .35]) for (const s of [-1, 1]) VM.lanCanDa(lc.net, lc.mang, [V(s * (GX + .35), 0, z), V(s * 2.1, 0, z)]); for (const s of [-1, 1]) VM.lanCanDa(lc.net, lc.mang, [V(s * (GX + .35), 0, Z0 + .35), V(s * (GX + .35), 0, Z1 - .35)]); dat(lc, 0, 1, 0, 0, 11.8, 1.7);

  // --- Các lớp cổng trên trục chính ---
  dat(VM.congChinh({ phuDieu: true }), 0, 1, 0, 0, 2.55, 2.2, { den: 5, r: .5 });
  { const h = hinhCa({ co: .41, seed: 77 }), g = new THREE.Group(); g.add(meshMang(h.gm, 4.2, 1, 4.2), meshNet(h.gn, 3.7, 1.2)); g.position.set(-4.27, 4.2, 2.3); g.rotation.z = -1.02; g.scale.z = .35; S.add(g); } // phù điêu cá chép trên cổng, báo trước cảnh cuối for (const s of [1, -1]) bien('文廟門', 2.5, .72, 0, 6.2, s * 2.32, s > 0 ? 0 : Math.PI, 4.4);
  const tg = (x, z, tu, h2) => { const m = { net: new Net(z + 200), mang: new Mang(), den: [] }; for (const s of [-1, 1]) VM.tuong(m.net, m.mang, s * x, s * 62, 0, h2, rng(z + 300)); dat(m, 0, 1, z, 0, tu, 1.8); }; tg(7.4, 1.3, 2.9, 3); tg(6.6, -32, 5.6, 2.6); tg(4.6, -70, 9.2, 2.8); tg(8.4, -120, 12.2, 3);
  dat(VM.nhaGian({ gian: 3, rong: 11, sau: 6, seed: 61 }), 0, 1, -32, 0, 5.6, 1.9, { den: 7.3, r: .42 }); bien('大中門', 2.3, .66, 0, 4.85, -28.7, 0, 7);
  dat(VM.khueVan(), 0, 1, -70, 0, 8.7, 2.1, { den: 11.1, r: .4 }); for (const s of [1, -1]) bien('奎文閣', 1.75, .5, 0, 9.05, -70 + s * 2.95, s > 0 ? 0 : Math.PI, 10.6);
  dat(VM.nhaGian({ gian: 3, rong: 13, sau: 6.5, cao: 4, seed: 63 }), 0, 1, -120, 0, 12, 1.8, { den: 13.4, r: .45 }); bien('大成門', 2.5, .7, 0, 5.1, -116.45, 0, 13);
  dat(VM.nhaGian({ gian: 9, rong: 38, sau: 11, cao: 5.6, seed: 65, kin: true, noc: 1.5, ngoi: .8 }), 0, 1, -164, 0, 12.3, 1.8, { den: 13.6, r: .7 });

  // --- Hai dãy nhà bia: 41 + 41 = 82 tấm bia ---
  const nb = VM.nhaBia({ dai: 15 }), db = VM.dinhBia(), b1 = VM.biaRua({ seed: 81 }), b2 = VM.biaRua({ seed: 82, ky: false }), bn = new Net(9), bm = new Mang(), cb = [], gocBia = [], m4 = new THREE.Matrix4(); let dem = 0;
  for (const s of [-1, 1]) { const ry = s < 0 ? Math.PI / 2 : -Math.PI / 2; dat(db, s * 22.5, 1, -94, ry, 11.9, 1.8, { den: 13.7, r: .34 });
    for (const [zc, n2] of [[-82.2, 10], [-105.8, 11]]) { dat(nb, s * 22.5, 1, zc, ry, 11.9, 1.8, { den: 13.5, r: .34 }); const nha = new THREE.Matrix4().makeRotationY(ry).setPosition(s * 22.5, 1.3, zc);
      for (const [hang, n, z, y] of [[0, 10, 1.05, 0], [1, n2, -1.4, .35]]) for (let i = 0; i < n; i++) { const m = nha.clone().multiply(m4.makeTranslation((i - (n - 1) / 2) * 1.38, y, z)), md = hang ? b2 : b1, p = V(0, 1.6, .2).applyMatrix4(m), chinh = s < 0 && zc < -100 && !hang && i === 2; bn.gop(md.net, m, { tre: .2 + r() * .6 }); bm.gop(md.mang, m); if (chinh) gocBia.chinh = p; gocBia.push(p); cb.push({ m, loai: chinh ? 0 : 1 + (dem % 3), t: chinh ? 15.5 : 15.7 + Math.hypot(p.x + 21, p.z + 99) * .05 + r() * .5 }); dem++; } } }
  if (dem !== 82) throw new Error('Phải đủ 82 bia, đang có ' + dem);
  const NG = '賢材國家之元氣元氣盛則國勢強以隆元氣餒則國勢弱以污', cat = (k, n, lech) => { const t = [...NG.slice(lech), ...NG.slice(0, lech)], ds = []; for (let i = 0; i < k; i++) ds.push(Array.from({ length: n }, (_, j) => t[(i * n + j) % t.length]).join('')); return ds; };
  S.add(meshMang(bm.hinh(), 12.2, 1.6, 14), meshNet(bn.hinh(.5), 12, 1.9), VM.chuBia(cb, { cot: [['賢材國家之元氣', '元氣盛則國勢強以隆', '元氣餒則國勢弱以污'], cat(9, 15, 0), cat(10, 17, 7), cat(8, 14, 16)], tieuDe: ['大寶三年壬戌科進士題名記', ...Array(3).fill('進士題名記')], font: FONT, tu: 13.2 }));

  // --- Cây cổ thụ, cờ hội ---
  const cay = [VM.cayCo({ seed: 91 }), VM.cayCo({ seed: 95, cao: 9.5, tan: 4.3 })];
  [[-9, -10, 0], [9.5, -13, 1], [-10, -22, 1], [9, -23, 0], [-9.5, -43, 1], [9.5, -46, 0], [-10, -56, 0], [10.5, -58, 1], [-15, 12, 1], [15.5, 11, 1], [-31, -76, 1], [31, -79, 1], [-32, -94, 0], [32, -97, 1], [-31, -112, 1], [31, -113, 0], [-13, -130, 1], [13, -131, 1], [-25, -136, 0], [25, -138, 1], [-20, -60, 1], [20, -62, 0], [-24, -40, 0], [24, -36, 1]].forEach(([x, z, k], i) => { const tu = z > 0 ? 2.9 : z > -28 ? 4.6 : z > -65 ? 7.6 : 11.9; dat(cay[k], x, 1, z, i * 1.3, tu, 1.9); });
  [[-5, -9, 1], [5, -9, 1], [-5, -19, 1], [5, -19, 1], [-5.6, -47, 1.1], [5.6, -47, 1.1], [-5.6, -57, 1.1], [5.6, -57, 1.1], [-9, 9, 1.3], [7, 9, 1.3], [-15.8, -79, 1.1], [14.2, -79, 1.1]].forEach(([x, z, k], i) => S.add(VM.coHoi(x, 1, z, k, z > 0 ? 3.4 : z > -28 ? 5.4 : z > -65 ? 8.6 : 12.3, i)));

  // --- Người: sĩ tử, cô gái nón quai thao, tân khoa; cậu học trò bên ngọn đèn ---
  const LOAI = [{ kieu: 'si', ao: '#234a8c', phu: 'sach' }, { kieu: 'si', ao: '#2b6f67', phu: 'den' }, { kieu: 'co', ao: '#7c3b58' }, { kieu: 'si', ao: '#5b3a86' }, { kieu: 'nam', ao: '#a3322a' }, { kieu: 'si', ao: '#94692a', phu: 'sach' }, { kieu: 'co', ao: '#3f6f4a' }, { kieu: 'si', ao: '#39415f', phu: 'den' }, { kieu: 'tre', ao: '#c2453f', phu: 'den' }];
  const ng = [], them = (x, z, tu, den, di = [0, 0]) => ng.push({ p: V(x, 1.03, z), loai: (r() * LOAI.length) | 0, lat: r() < .5, cao: 1.62 + r() * .16, di, tu, den });
  for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1; them(s * (2.4 + r() * 9), 5 + r() * 15, 3.8 + r(), 999, [0, -.3 - r() * .4]); }
  for (let i = 0; i < 20; i++) { const s = i % 2 ? 1 : -1, z = i < 10 ? -6 - r() * 18 : -40 - r() * 21; them(s * (1.55 + r() * .9), z, i < 10 ? 6 + r() * .8 : 9 + r() * .8, 999, [0, (r() - .6) * .7]); }
  for (let i = 0; i < 46; i++) { const c = i % 4, s = i % 2 ? 1 : -1; let x, z; if (c < 2) { x = s * (14.6 + r() * 3.6); z = Z0 - r() * 25; } else if (c === 2) { x = s * (3.6 + r() * 12); z = -76.6 - r() * 3; } else { x = s * (3 + r() * 13); z = -108.5 - r() * 5; } if (x < 0 && z < -88) continue; them(x, z, 12.6 + r(), 23.6 + r() * 1.6, c < 2 ? [0, (r() - .5) * .5] : [(r() - .5) * .5, 0]); }
  for (let i = 0; i < 44; i++) { const s = i % 2 ? 1 : -1; i % 4 < 2 ? them(s * (14.7 + r() * 3.4), Z0 - 2 - r() * 20, 36 + r() * 1.6, 999) : them(s * (3.4 + r() * 11), -76.8 - r() * 2.8, 36 + r() * 1.6, 999); } // trở lại xem pháo hoa
  S.add(damDong(LOAI, ng)); const HOC = V(0, 1.9, -71.4); S.add(damDong([{ kieu: 'ngoi', ao: '#3f6fae' }], [{ p: HOC, loai: 0, cao: 1.95, tu: 18.4 }], { oPx: 1536, rieng: true }));
  S.add(K.ngonDen(V(-.315, 1.9 + .41, -71.46), 1.9, 18.6), K.domDom(34, [-7, 7, 1.6, 4.6, -80, -72], 25.4, 30.5)); S.add(K.denLong(dens));

  // --- Sao rơi vẽ các lớp cổng; nguyên khí dâng từ bia lên chòm sao ---
  const vet = [], goc0 = V(0, 5.4, 46), nguon = [8, 0, 6, 12, 3].map((i, k) => ({ t: 1.95 + k * .1, p: goc0.clone().addScaledVector(VM.viTriKhue(i, BAC, 1.25), 130) }));
  netMesh.filter((m) => m.tu < 6).slice(0, 8).forEach(({ n, tu, dur }, i) => vet.push(...K.saoVe(n, tu, dur, i === 1 ? 190 : 40, nguon, i)));
  const nguonK = [{ t: 7.9, p: V(0, 34, -64) }, { t: 8.0, p: V(-9, 30, -66) }, { t: 8.0, p: V(9, 30, -66) }]; netMesh.filter((m) => m.tu > 8 && m.tu < 10).forEach(({ n, tu, dur }, i) => vet.push(...K.saoVe(n, tu, dur, i ? 70 : 20, nguonK, 20 + i)));
  const khi = (p, t, song, dich, co) => vet.push({ o: p, v: V(r() * 6.28, r(), .5 + r() * 1.8), dich, t, song, kieu: 3, co, mau: r() < .75 ? '#ffd98a' : '#fff4d2' }), denSao = () => V(2.2, 3.2, -103.5).addScaledVector(VM.viTriKhue((r() * 16) | 0, NAM, .78), 62).add(V((r() - .5) * 2, (r() - .5) * 2, 0));
  for (let i = 0; i < 1500; i++) { const p = gocBia[(r() * 82) | 0], q = p.clone().add(V((r() - .5) * .8, (r() - .5) * 1, (r() - .5) * .8)); khi(q, 16.2 + 6.6 * Math.pow(r(), .8), 3.4 + r() * 2, denSao(), .035 + r() * .04); }
  for (let i = 0; i < 90; i++) khi(gocBia.chinh.clone().add(V(.1 + r() * .2, (r() - .5) * 1.1, (r() - .5) * .8)), 16 + r() * 2.4, 3 + r() * 2, denSao(), .016 + r() * .014);
  for (let i = 0; i < 380; i++) khi(V((r() * 2 - 1) * 12, .1, -82.5 - r() * 10), i < 300 ? 18.6 + r() * 4 : LAI + .9 + r() * 1.2, 2.6 + r() * 1.2, denSao(), .032 + r() * .035); // từ ánh sao dưới giếng
  for (let i = 0; i < 460; i++) { const tuNgon = i < 200, p = tuNgon ? V((r() - .5) * 1.6, 7 + r() * 1.6, -70 - 2.4) : gocBia[(r() * 82) | 0].clone(); khi(p, tuNgon ? LAI + r() * 1.4 : LAI + .7 + r() * 1.3, 2.3 + r() * 1.1, denSao(), .035 + r() * .04); }
  S.add(K.vetSang(vet), K.canhHoa(60, 19, 24.2, ['#ffb3c6', '#ffd0a8', '#ffffff']), K.canhHoa(70, 37, 60, ['#ffb3c6', '#ffd0a8', '#ffffff'], 9));

  // --- Hoa đăng trên giếng, cá chép hoá rồng, pháo hoa ---
  const v2 = [], hd = []; for (let i = 0; hd.length < 30 && i < 400; i++) { const x = (r() * 2 - 1) * 11.6, z = -82.6 - r() * 22.5; if (Math.hypot(x - 7.8, z + 88.8) < 2.8 || hd.some((q) => Math.hypot(q.x - x, q.z - z) < 1.9)) continue; hd.push({ x, z, co: .8 + r() * .5 }); } const sen = K.hoaDang(hd, 12.8); S.add(sen);
  const dCa = new DuongBay(moc(BAY_CA)), dRong = new DuongBay(moc(BAY_RONG)), ca = caChep(dCa, { co: 1.75 }), rg = rong(dRong, { len: 29, co: 1.4 }), hCa = K.hao(4.2, '#ffb060', 0), hCua = K.hao(13, '#ffc870', 0), hNgoc = K.hao(2.1, '#ffd890', .11), MAT = V(7.8, .1, -88.8), CUA = V(0, 7.8, -73.1);
  S.add(ca.nhom, rg.nhom, hCa, hCua, hNgoc, K.vongNuoc(MAT, 30.94, 11, 3), K.vongNuoc(V(4.6, 0, -91.4), 33.8, 9, 2.4));
  for (let i = 0; i < 150; i++) { const a = r() * 6.283, k = Math.pow(r(), .8); v2.push({ o: MAT.clone().add(V(Math.cos(a) * .7, 0, Math.sin(a) * .7)), v: V(Math.cos(a) * 5.4 * (1 - k * .5), 2.5 + 8 * k, Math.sin(a) * 5.4 * (1 - k * .5)), t: 30.92 + r() * .16, song: .8 + r() * .7, kieu: 0, co: .03 + r() * .045, mau: r() < .5 ? '#7fa0c8' : '#b08a50' }); } // nước bắn
  v2.push(...buiVang(dCa, 31, 32.5, 200, { len: 6, seed: 5, co: .04 }), ...buiVang(dRong, HOA + .1, DAI, 1900, { len: 41, seed: 6, co: .065 }));
  v2.push(...K.phaoHoa(CUA, HOA, { R: 9, n: 260, mau: ['#ffe9b8', '#ffc060', '#ffffff'], song: 1.7, seed: 21, phong: false, co: .09 }));
  S.add(K.denTroi(90, [-70, 70, 6, 75, -62, 6], 12, 36.6));
  const VG = ['#ffe9b8', '#ffc766'], PHAO = [ // [giây, x, y, z, R, số tia, màu, liễu rủ]
    [20, -20, 27, -40, 15, 240, VG], [20.625, 15, 29, -40, 15, 240, ['#ffe9b8', '#ff8a6a']], [21.25, -3, 36, -34, 17, 280, VG], [21.875, -32, 31, -38, 14, 220, ['#ffc4da', '#ff8fb8']], [22.5, 24, 27, -40, 14, 220, VG],
    [38.125, -27, 31, -34, 14, 210, ['#ffd98a', '#ff6a5a']], [38.4, 28, 33, -32, 14, 210, ['#ffd98a', '#7fe8c0']], [38.75, -40, 40, -24, 15, 200, ['#c9b6ff', '#ffe9ff']], [39.375, 41, 42, -24, 15, 200, ['#ff9ac0', '#ffe2ee']],
    [40, -20, 47, -24, 21, 260, VG, 1], [40, 21, 45, -24, 21, 260, VG, 1], [40.625, -44, 29, -30, 13, 190, ['#7fe8c0', '#eafff4']], [40.9, 43, 30, -30, 13, 190, ['#ffb35a', '#ff5a4a']], [41.25, 2, 50, -18, 18, 260, ['#fff4d6', '#ffcf70']],
    [41.875, -31, 42, -24, 15, 220, ['#ff8a6a', '#ffe0b0']], [42.1, 32, 43, -24, 15, 220, ['#b9c8ff', '#ffffff']], [42.5, -12, 46, -22, 23, 300, VG, 1], [42.5, 15, 49, -22, 23, 300, VG, 1], [42.8, -43, 38, -26, 17, 130, ['#ffb0cc', '#ffe2ee'], 1], [42.95, 40, 40, -26, 17, 130, ['#ffc070', '#fff0c8'], 1], [43.25, 2, 52, -16, 18, 130, ['#fff4d6', '#ffcf70'], 1], [43.125, -43, 35, -28, 14, 200, ['#ff9ac0', '#ffe2ee']], [43.4, 44, 36, -28, 14, 200, ['#7fe8c0', '#eafff4']]];
  for (let i = 0; i < 20; i++) { const t = 38.1 + i * .29, xa = i % 2 ? 1 : -1; PHAO.push([t, xa * (12 + r() * 46), 24 + r() * 22, -34 + r() * 14, 9 + r() * 5, 150, [VG, ['#ff8a6a', '#ffe0b0'], ['#ff9ac0', '#ffe2ee'], ['#7fe8c0', '#eafff4'], ['#b9c8ff', '#fff']][(r() * 5) | 0]]); } // loạt pháo kết
  PHAO.forEach(([t, x, y, z, R, n, mau, lieu], i) => v2.push(...K.phaoHoa(V(x, t > 30 ? y * 1.12 : y, z), t, { R: t > 30 ? R * 1.45 : R, n: t > 30 ? Math.round(n * 1.5) : n, mau, seed: 40 + i, lieu: !!lieu, song: lieu ? 3.9 : 2.5, co: lieu ? .17 : .28 })));
  v2.push(...K.phaoSen(V(0, 50, -26), NO, { R: 19, song: 3.4, co: .34, n: 34 }));
  S.add(K.vetSang(v2));

  G.uTat.value = TAT; G.uLai.value = LAI; G.uLoi.value.set(0, -71); G.uFogDen.value = .0068;
  return { dai: DAI, ve(t) {
    G.uTime.value = t; G.uAm.value = 1 - .86 * muot(TAT, TAT + 2.3, t) * (1 - muot(LAI + .1, LAI + 1.5, t)); G.uFlash.value.set('#6d5a9c').multiplyScalar(.5 * muot(19.5, 22, t) * (1 - muot(TAT, TAT + 1.2, t)) + .6 * muot(LAI + .6, LAI + 2.6, t) + .5 * Math.exp(-Math.abs(t - HOA - .1) * 4) + Math.min(.5, PHAO.reduce((a, p) => a + (t > p[0] && t > 30 ? .3 * Math.exp(-(t - p[0]) * 2.2) : 0), 0)) + (t > NO ? .5 * Math.exp(-(t - NO) * 1.4) : 0));
    sen.ve(t); ca.ve(t); rg.ve(t); hCa.dat(ca.nhom.visible ? ca.uon.mat(.6, 0, 0) : CUA, ca.nhom.visible ? .8 : 0); hCua.dat(CUA, t < HOA - .25 ? 0 : 1.9 * muot(HOA - .25, HOA, t) * Math.exp(-Math.max(0, t - HOA) * 3.2)); hNgoc.dat(rg.nhom.visible ? rg.uon.mat(-4.7, -.2, 0) : CUA, rg.nhom.visible ? .95 * muot(HOA + .2, HOA + .6, t) : 0);
    const dau = t < 12; khue.u.uH.value.copy(dau ? BAC : NAM); khue.u.uCo.value = dau ? 1.25 : .78; khue.u.uVe.value = dau ? kep((t - .15) / 1.9) : t < 26 ? kep((t - 19.9) / 2.1) : kep((t - LAI - .9) / 1.7); khue.u.uS.value = dau ? 1 - muot(5, 7, t) : t < 26 ? 1 - muot(TAT, TAT + 1.6, t) : 1 - .8 * muot(NO - 1, NO + .5, t);
    may(mc.cam, t); mc.cuoi.uniforms.uToi.value = muot(0, .6, t) * (1 - muot(DAI - 1.2, DAI - .1, t)); chu.ve(t); mc.ve(); } };
}
