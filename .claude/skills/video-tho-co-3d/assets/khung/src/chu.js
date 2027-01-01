// CHỮ THƯ PHÁP: cột dọc, hiện dần từ trên xuống, nhũ vàng. Vẽ trên canvas 2D, chồng ở hậu kỳ.
import * as THREE from 'three';
import { kep, muot, rng, tron } from './loi.js';
export class LopChu {
  // cau: [{chu, t, cot (0 = ngoài cùng bên phải), het, co, dich}], dau: {chu, t, cot, y}
  constructor(w, h, { cau, dau = [], hoi = [], lon = [], choi = [], font = '"Ma Shan Zheng"', moiChu = .3125 }) {
    Object.assign(this, { w, h, cau, dau, hoi, lon, choi, font, moiChu }); this.cv = document.createElement('canvas'); this.cv.width = w; this.cv.height = h; this.c = this.cv.getContext('2d');
    this.tx = new THREE.CanvasTexture(this.cv); this.tx.premultiplyAlpha = true; this.tx.generateMipmaps = false; this.tx.minFilter = THREE.LinearFilter; this.kho = new Map(); this.khoa = '';
  }
  async nap() { const s = [...this.cau.map((c) => c.chu), ...this.dau.map((d) => d.chu), ...this.lon.filter((d) => d.han).map((d) => d.chu)].join(''); for (const f of this.font.split(',')) await document.fonts.load(`60px ${f}`, s); await document.fonts.load('400 20px "Noto Serif"', this.cau.map((c) => (c.dich ?? '') + (c.ghi ?? '')).join('')); await document.fonts.load('700 20px "Noto Serif"', [...this.hoi.map((d) => d.dong.join('')), ...this.lon.map((d) => d.chu)].join('')); await document.fonts.ready; }
  o(ch, s) { // một chữ nhũ vàng, lưu lại dùng dần
    const k = ch + s; if (this.kho.has(k)) return this.kho.get(k); const c = document.createElement('canvas'); c.width = c.height = Math.ceil(s * 1.5); const x = c.getContext('2d'), m = c.width / 2; x.font = `${s}px ${this.font}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    const g = x.createLinearGradient(0, m - s / 2, s * .4, m + s / 2); g.addColorStop(0, '#fff6d6'); g.addColorStop(.5, '#f6d27a'); g.addColorStop(1, '#dba548'); x.fillStyle = g; x.fillText(ch, m, m);
    x.globalCompositeOperation = 'source-atop'; const r = rng(ch.codePointAt(0)); for (let i = 0; i < s * s * .16; i++) { const v = r(); x.fillStyle = v < .5 ? `rgba(120,72,18,${.08 + .22 * r()})` : `rgba(255,246,205,${.15 + .6 * r()})`; const d = s * .0075 * (1 + r() * 1.6); x.beginPath(); x.arc(r() * c.width, r() * c.height, d, 0, 7); x.fill(); }
    this.kho.set(k, c); return c;
  }
  ve(t) {
    const { c, w, h } = this, S = Math.min(h / 1080, w / 900), khoa = JSON.stringify([this.cau.map((d) => [kep((t - d.t) / (d.chu.length * this.moiChu + .6)), kep((d.het ?? 1e9) - t)].map((v) => v.toFixed(3))), this.dau.map((d) => kep((t - d.t) / .6).toFixed(2)), this.hoi.map((d) => t < d.t || t > d.het ? 0 : t.toFixed(3)), [...this.lon, ...this.choi].map((d) => t < d.t || t > (d.het ?? d.t + d.dai) ? 0 : t.toFixed(3))]);
    if (khoa === this.khoa) return; this.khoa = khoa; c.clearRect(0, 0, w, h);
    // dải tối mềm sau chữ: chữ vàng trên mái vàng sẽ chìm nếu thiếu lớp này
    let dam = 0, cot = 0; for (const d of this.cau) { if (!d.chu) continue; const k = muot(0, 1, t - d.t) * kep(((d.het ?? 1e9) - t) / .7); if (k > 0) { dam = Math.max(dam, k); cot = Math.max(cot, (d.cot ?? 0) + k); } }
    if (dam > 0) { const x1 = w - (150 + cot * 104 + 190) * S, g = c.createLinearGradient(x1, 0, x1 + 330 * S, 0); g.addColorStop(0, 'rgba(6,9,34,0)'); g.addColorStop(1, `rgba(6,9,34,${.62 * dam})`); c.fillStyle = g; c.fillRect(x1, 0, w - x1, h); }
    for (const d of this.cau) {
      if (t < d.t || t > (d.het ?? 1e9)) continue; const mo = kep(((d.het ?? 1e9) - t) / .7), s = (d.co ?? 80) * S, x = w - (150 + (d.cot ?? 0) * 104) * S, y0 = (d.y ?? 130 + (d.cot ?? 0) * 62) * S;
      [...d.chu].forEach((ch, i) => {
        const k = kep((t - d.t - i * this.moiChu) / (this.moiChu * 1.6)); if (k <= 0) return; const o = this.o(ch, s), m = o.width, y = y0 + i * s * 1.06;
        const tam = this.tam ??= document.createElement('canvas'); tam.width = tam.height = m; const q = tam.getContext('2d'); q.drawImage(o, 0, 0); if (k < 1) { q.globalCompositeOperation = 'destination-in'; const g = q.createLinearGradient(0, 0, 0, m); const e = k * 1.25; g.addColorStop(kep(e - .22), '#000'); g.addColorStop(kep(e), 'transparent'); q.fillStyle = g; q.fillRect(0, 0, m, m); }
        c.globalAlpha = mo; c.shadowColor = 'rgba(4,6,24,.85)'; c.shadowBlur = 14 * S; c.shadowOffsetY = 3 * S; c.drawImage(tam, x - m / 2, y - m / 2); c.shadowColor = 'transparent';
      });
      if (d.dich) { c.globalAlpha = mo * muot(0, .6, t - d.t) * (1 - muot(-.35, 0, t - (d.dichHet ?? 1e9))); c.font = `400 ${(d.dichCo ?? 46) * S}px "Noto Serif"`; c.textAlign = 'center'; c.fillStyle = '#f6e7c4'; c.shadowColor = 'rgba(4,6,24,.95)'; c.shadowBlur = 14 * S; for (let i = 0; i < 2; i++) c.fillText(d.dich, w / 2, h - (d.ghi ? 84 : 66) * S); if (d.ghi) { c.globalAlpha *= .88; c.font = `400 ${32 * S}px "Noto Serif"`; for (let i = 0; i < 2; i++) c.fillText(d.ghi, w / 2, h - 34 * S); } c.shadowColor = 'transparent'; }
    }
    for (const d of this.dau) { const k = kep((t - d.t) / .35); if (k <= 0) continue; const s = 34 * S, n = [...d.chu].length, x = w - (150 + d.cot * 104) * S, y = d.y * S, z = 1 + (1 - k) * .5; c.save(); c.globalAlpha = k; c.translate(x, y); c.scale(z, z); c.fillStyle = '#b3261e'; c.beginPath(); c.roundRect(-s * .78, -s * .75, s * 1.56, n * s * 1.1 + s * .4, 4 * S); c.fill(); c.fillStyle = '#ffe9cf'; c.font = `${s}px ${this.font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; [...d.chu].forEach((ch, i) => c.fillText(ch, 0, i * s * 1.1)); c.restore(); }
    for (const d of this.hoi) { if (t < d.t || t > d.het) continue; const s = d.co * S, y0 = d.y * h; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; // dòng câu hỏi lớn giữa màn hình, từng từ bật lên
      d.dong.forEach((dg, i) => { const tu = dg.split(' '), truoc = d.dong.slice(0, i).join(' ').split(' ').filter(Boolean).length; c.font = `700 ${s}px "Noto Serif"`; const sp = c.measureText(' ').width, W = tu.map((x) => c.measureText(x).width); let x = w / 2 - (W.reduce((a, b) => a + b, 0) + sp * (tu.length - 1)) / 2;
        tu.forEach((chu, j) => { const k = kep((t - d.t - Math.max(0, truoc + j - (d.san ?? 0) + 1) * d.nhip) / .14 + (truoc + j < (d.san ?? 0) ? 1 : 0)), ra = kep((d.het - t) / .25), cx = x + W[j] / 2; x += W[j] + sp; if (k <= 0) return; c.save(); c.globalAlpha = k * ra; c.translate(cx, y0 + i * s * 1.3); const z = 1 + (1 - k) * .28; c.scale(z, z); c.lineJoin = 'round'; c.strokeStyle = 'rgba(8,6,20,.92)'; c.lineWidth = s * .16; c.shadowColor = 'rgba(0,0,0,.9)'; c.shadowBlur = 26 * S; c.strokeText(chu, 0, 0); c.shadowColor = 'transparent'; c.fillStyle = d.nhan?.includes(chu) ? '#ffd257' : '#fffaf0'; c.fillText(chu, 0, 0); c.restore(); }); }); }
    // lon: chữ lớn đặt tự do {chu, t, het, x, y (tỉ lệ khung), co, han, ra giây mờ đi}: lao vào từ phía người xem rồi đứng lại, nhũ vàng, quét một vệt sáng
    for (const d of this.lon) { if (t < d.t || t > d.het) continue; const k = kep((t - d.t) / (d.vao ?? .3)), e = 1 - Math.pow(1 - k, 3), s = d.co * S, ra = kep((d.het - t) / (d.ra ?? .5)), z = tron(d.tuCo ?? 1.9, 1, e) * (1 + .018 * (t - d.t)); c.save(); c.globalAlpha = Math.min(1, k * 1.6) * ra; c.translate(d.x * w, d.y * h); c.scale(z, z); c.font = d.han ? `${s}px ${this.font}` : `${d.dam === false ? 400 : 700} ${s}px "Noto Serif"`; c.textAlign = 'center'; c.textBaseline = 'middle'; if (d.cach) c.letterSpacing = `${d.cach * s}px`;
      const W = c.measureText(d.chu).width; c.lineJoin = 'round'; c.shadowColor = 'rgba(5,5,18,.95)'; c.shadowBlur = s * .3; c.strokeStyle = 'rgba(8,6,20,.85)'; c.lineWidth = s * .09; c.strokeText(d.chu, 0, 0); c.shadowColor = d.quang ?? 'rgba(255,150,40,.55)'; c.shadowBlur = s * .18; const g = c.createLinearGradient(0, -s * .5, 0, s * .5); g.addColorStop(0, '#fff7da'); g.addColorStop(.48, d.mau ?? '#ffd877'); g.addColorStop(.52, d.mau2 ?? '#f2b548'); g.addColorStop(1, '#ffe9b0'); c.fillStyle = g; c.fillText(d.chu, 0, 0); c.shadowColor = 'transparent';
      const q = (t - d.t - .15) / .8; if (q > 0 && q < 1) { const x = (q * 1.5 - .25) * W - W / 2, v = c.createLinearGradient(x - s * .5, -s * .2, x + s * .5, s * .2); v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(.5, 'rgba(255,255,255,.95)'); v.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = v; c.fillText(d.chu, 0, 0); } c.restore(); }
    for (const d of this.choi) { const k = (t - d.t) / d.dai; if (k < 0 || k > 1) continue; c.globalAlpha = d.a * (d.nguoc ? k * k : Math.pow(1 - k, 2)); c.fillStyle = d.mau; c.fillRect(0, 0, w, h); } // choi: chớp sáng toàn khung {t, dai, mau, a, nguoc: sáng dần}
    c.globalAlpha = 1; this.tx.needsUpdate = true;
  }
}
