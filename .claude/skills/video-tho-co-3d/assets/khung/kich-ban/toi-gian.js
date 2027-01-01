// KHUNG TỐI GIẢN: 静夜思 (Lý Bạch), 12,5 s. Chép file này khi bắt đầu một bài thơ mới.
// Ý đạo diễn: 举头望明月 → máy ngước lên trăng; 低头思故乡 → máy cúi xuống, chỉ còn bóng nhà và bóng người run dưới nước.
import { V, G, Net, Mang, meshNet, meshMang, duongMay, MayChieu, muot } from '../src/loi.js';
import * as M from '../src/mo-dun.js';
import * as K from '../src/khong-khi.js';
import { damDong } from '../src/nguoi.js';
import { LopChu } from '../src/chu.js';
const O = 2.5, DAI = 12.5; // 96 BPM, 4/4 → 1 ô nhịp 2,5 s

const CAU = ['床前明月光|Đầu giường ánh trăng rọi', '疑是地上霜|ngỡ mặt đất phủ sương', '举头望明月|Ngẩng đầu nhìn trăng sáng', '低头思故乡|cúi đầu nhớ cố hương']
  .map((s, i) => { const [chu, dich] = s.split('|'); return { chu, dich, t: O * i + .625, cot: i, dichHet: O * (i + 1) + .6 }; });
const MAY = [
  { t: 0, tu: [3, 4.2, 15], nhin: [-2, 3, -4], goc: 42 }, { t: 5, tu: [1.5, 3, 9.5], nhin: [-1.6, 2.6, -4], goc: 40, dung: true },
  { t: 6.6, tu: [1.5, 3, 9.5], nhin: [-2.6, 7.2, -4], goc: 40, dung: true }, { t: 7.9, tu: [1.5, 3, 9.5], nhin: [-2.6, 7.4, -4], goc: 38, dung: true },
  { t: 10.2, tu: [1.3, 3.1, 9], nhin: [-1.2, -1.6, -1], goc: 42, dung: true }, { t: DAI, tu: [.6, 2.9, 8.2], nhin: [-1.2, -1.7, -1], goc: 40 }];

export async function dung(canvas, w, h) {
  const mc = new MayChieu(canvas, w, h), S = mc.scene, chu = new LopChu(w, h, { cau: CAU, dau: [{ chu: '静夜思', t: O * 4 + .3, cot: 3, y: 790 }] }); await chu.nap(); mc.cuoi.uniforms.tChu.value = chu.tx;
  const may = duongMay(MAY), dens = [];
  S.add(K.troi(), K.trang(V(-4.4, 6.2, -14), 74), K.nui(430, 70, '#1a4c6a', 9), K.nuoc(600, 400, -40), K.denTroi(60, [-90, 90, 20, 90, -200, -40]));
  // mô-đun: {net, mang, den}; đặt vào cảnh bằng meshMang + meshNet cùng vị trí
  const dat = (md, x, y, z, ry, tu, dur) => { const a = meshMang(md.mang.hinh(), tu + .4, dur, tu + dur), b = meshNet(md.net.hinh(), tu, dur); for (const o of [a, b]) { o.position.set(x, y, z); o.rotation.y = ry; S.add(o); } b.updateMatrixWorld(); md.den.forEach((p, i) => dens.push({ p: p.clone().applyMatrix4(b.matrixWorld), r: .4, bat: tu + dur + i * .08 })); };
  const san = new Mang(), ke = new Net(3); san.hop(0, 0, -4, 16, .9, 9, '#1b2a63'); M.lanCan(ke, [V(-8, .9, .5), V(8, .9, .5)], .8, 1.6, .035); ke.ve([V(-8, .92, .5), V(8, .92, .5)], { r: .06 }); S.add(meshMang(san.hinh(), .1, .8, 2), meshNet(ke.hinh(), .2, 1.6));
  dat(M.lau({ tang: 1, rong: 9, sau: 5, cao: 3.2, seed: 4 }), -6.5, -.1, -7.5, .25, .3, 1.8); dat(M.lieu({ cao: 6, tan: 3.2, seed: 5, day: .8 }), 6.2, .9, -6, 0, .5, 1.8);
  S.add(K.denLong(dens), damDong([{ kieu: 'nam', ao: '#b9c6de' }], [{ p: V(-.6, .9, -1), loai: 0, cao: 1.8, tu: .8 }], { oPx: 512 }), K.canhHoa(70, 3, 40, ['#e8f0ff', '#ffffff']));
  return { dai: DAI, ve(t) { G.uTime.value = t; G.uAm.value = .55; may(mc.cam, t); mc.cuoi.uniforms.uToi.value = muot(0, .8, t) * (1 - muot(DAI - 1, DAI - .05, t)); chu.ve(t); mc.ve(); } };
}
