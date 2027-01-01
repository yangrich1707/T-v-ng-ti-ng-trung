// LÕI: uniform dùng chung, nhiễu, bút nét vàng (Net), mảng màu (Mang), máy quay, hậu kỳ.
// Nguyên tắc: MỌI THỨ là hàm của thời gian t. Không cộng dồn trạng thái giữa các khung,
// nhờ vậy tua tới đâu cũng đúng hình và xuất song song được.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const mau = (h) => new THREE.Color(h);
// Đổi mã màu hex thành vec3 GLSL (không gian tuyến tính)
export const gl = (h, k = 1) => { const c = mau(h); return `vec3(${[c.r, c.g, c.b].map((v) => (v * k).toFixed(5)).join(',')})`; };
export const kep = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const muot = (a, b, x) => { const t = kep((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const tron = (a, b, k) => a + (b - a) * k;
export function rng(seed = 1) { // ngẫu nhiên có hạt giống: lần nào chạy cũng ra một hình
  let a = (seed * 2654435761) >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const CO = { w: 1280, h: 720 }; // cỡ khung đang vẽ; MayChieu đặt, các phần khác đọc để tăng độ nét theo
export const G = {
  uTime: { value: 0 }, uFog: { value: mau('#131c4c') }, uFogDen: { value: 0.0062 },
  uAm: { value: 1 },            // 1 = đêm hội ấm, 0 = lạnh vắng
  uPx: { value: 0.001 },        // kích thước 1 điểm ảnh ở khoảng cách 1 m
  uFlash: { value: mau('#000') }, // ánh pháo hoa hắt lên trời
  // Tắt đèn từ xa vào tâm uLoi bắt đầu ở giây uTat, rồi sáng lan từ tâm ra ở giây uLai (xem sangDen). Mặc định: không bao giờ tắt.
  uTat: { value: 1e6 }, uLai: { value: 2e6 }, uLoi: { value: new THREE.Vector2() }
};

export const GLSL = /* glsl */`
uniform float uTime,uFogDen,uAm,uPx,uTat,uLai; uniform vec2 uLoi; uniform vec3 uFog,uFlash;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return vn(p)*.55+vn(p*2.3+7.)*.3+vn(p*5.1+3.)*.15;}
float sangDen(vec3 w){ float d=distance(w.xz,uLoi); float a=uTat+(1.-min(d/80.,1.))*1.7, b=uLai+d*.034; return 1.-smoothstep(a,a+.8,uTime)*(1.-smoothstep(b,b+.7,uTime)); }
float dauSong(vec3 w){ float x=(uTime-uLai-distance(w.xz,uLoi)*.034-.3)*3.; return exp(-min(x*x,40.)); } // mép làn sóng sáng khi đèn bật lại
vec3 suong(vec3 c,float d){float k=1.-exp(-d*d*uFogDen*uFogDen);return mix(c,uFog+uFlash*.25,k);}
`;

export const vatLieu = (vs, fs, extra = {}, opt = {}) => new THREE.ShaderMaterial({
  uniforms: { ...G, ...extra }, vertexShader: GLSL + vs, fragmentShader: GLSL + fs, ...opt });

/* ---------- NÉT VÀNG: ống 3D mảnh, tự vẽ dần theo thời gian ---------- */
export class Net {
  constructor(seed = 1) { this.ds = []; this.r = rng(seed); }
  // pts: mảng Vector3; o: {r bán kính, mau, cong: nội suy cong, du: độ đung đưa, tre: thời điểm vẽ 0..1, min: số đoạn tối thiểu cho đường cong nhỏ nhìn gần}
  ve(pts, o = {}) { if (pts.length > 1) this.ds.push({ p: pts, r: .035, mau: '#ffffff', cong: false, du: 0, ...o }); return this; }
  gop(net, m, o = {}) { for (const l of net.ds) this.ds.push({ ...l, ...o, p: l.p.map((v) => v.clone().applyMatrix4(m)) }); return this; }
  hinh(buoc = .45) {
    const P = [], N = [], U = [], D = [], R = [], C = [], S = [], I = [];
    let maxY = .001; for (const l of this.ds) for (const v of l.p) maxY = Math.max(maxY, v.y);
    const t = V(), n = V(), b = V(), q = V(), c = mau('#fff');
    for (const l of this.ds) {
      // 1. chia nhỏ đường và rung tay nhẹ
      let pts = [];
      if (l.cong) { const cv = new THREE.CatmullRomCurve3(l.p); const k = Math.max(4, l.min ?? 0, Math.min(48, Math.ceil(cv.getLength() / (buoc * .8)))); pts = cv.getPoints(k); }
      else for (let i = 0; i < l.p.length - 1; i++) {
        const a = l.p[i], e = l.p[i + 1], k = Math.max(1, Math.min(40, Math.ceil(a.distanceTo(e) / buoc)));
        for (let j = 0; j < k; j++) pts.push(a.clone().lerp(e, j / k)); if (i === l.p.length - 2) pts.push(e.clone());
      }
      const rung = Math.min(.04, l.r * .7) * (l.min ? .3 : 1);
      pts.forEach((p, i) => { if (i && i < pts.length - 1) p.add(q.set(this.r() - .5, this.r() - .5, this.r() - .5).multiplyScalar(rung * 2)); });
      // 2. dựng ống bằng khung song song
      const canh = l.r > .2 ? 12 : l.r > .08 ? 7 : 4, goc = P.length / 3, m = pts.length;
      const tre = l.tre ?? (.62 * (1 - Math.max(0, pts[0].y) / maxY) + .38 * this.r()); // trên trước, dưới sau
      c.set(l.mau);
      t.copy(pts[1]).sub(pts[0]).normalize();
      n.set(Math.abs(t.y) < .9 ? 0 : 1, Math.abs(t.y) < .9 ? 1 : 0, 0).addScaledVector(t, -(Math.abs(t.y) < .9 ? t.y : t.x)).normalize();
      for (let i = 0; i < m; i++) {
        t.copy(pts[Math.min(i + 1, m - 1)]).sub(pts[Math.max(i - 1, 0)]).normalize();
        n.addScaledVector(t, -n.dot(t)).normalize(); b.crossVectors(t, n);
        const u = i / (m - 1), r = l.r * (.72 + .56 * this.r()) * (l.nhon ? tron(1, l.nhon, u) : 1);
        for (let k = 0; k < canh; k++) {
          const g = k / canh * Math.PI * 2; q.set(0, 0, 0).addScaledVector(n, Math.cos(g)).addScaledVector(b, Math.sin(g));
          P.push(pts[i].x + q.x * r, pts[i].y + q.y * r, pts[i].z + q.z * r); N.push(q.x, q.y, q.z);
          U.push(u); D.push(tre); R.push(r); C.push(c.r, c.g, c.b); S.push(l.du * (l.duDeu ? 1 : u));
          if (i < m - 1) { const a = goc + i * canh + k, d = goc + i * canh + (k + 1) % canh; I.push(a, d, a + canh, d, d + canh, a + canh); }
        }
      }
    }
    const g = new THREE.BufferGeometry(), f = (a, k) => new THREE.Float32BufferAttribute(a, k);
    g.setAttribute('position', f(P, 3)); g.setAttribute('normal', f(N, 3)); g.setAttribute('aU', f(U, 1)); g.setAttribute('aTre', f(D, 1));
    g.setAttribute('aR', f(R, 1)); g.setAttribute('aMau', f(C, 3)); g.setAttribute('aDu', f(S, 1)); g.setIndex(I); return g;
  }
}
const netVS = /* glsl */`
attribute float aU,aTre,aR,aDu; attribute vec3 aMau; uniform float uStart,uDur;
varying float vU,vHien,vMo,vD; varying vec3 vN,vM,vW;
void main(){
 float p=clamp((uTime-uStart)/uDur,0.,1.); vHien=clamp((p-aTre*.72)/.28,0.,1.); vU=aU; vM=aMau;
 vec3 tam=position-normal*aR; vec4 wc=modelMatrix*vec4(tam,1.);
 float g=uTime*1.1+wc.x*.35+wc.z*.3; wc.xyz+=aDu*vec3(sin(g)*.35+sin(g*2.3)*.1,0.,cos(g*.8)*.18);
 vN=normalize(mat3(modelMatrix)*normal); vD=max(.1,-(viewMatrix*wc).z);
 float toi=uPx*vD*.62, r=max(aR,toi); vMo=aR/r;       // nét xa không được mảnh hơn ~1 điểm ảnh, bù bằng giảm sáng
 wc.xyz+=vN*r; vW=wc.xyz; gl_Position=projectionMatrix*viewMatrix*wc; }`;
const netFS = /* glsl */`
uniform float uSang,uStart,uDur; varying float vU,vHien,vMo,vD; varying vec3 vN,vM,vW;
void main(){ if(vHien<=0.||vU>vHien) discard;
 float l=dot(normalize(vN),normalize(vec3(-.35,.8,.45)))*.5+.5;
 float n=vn(vW*9.), lap=pow(vn(vW*23.+uTime*.35),7.)*3.;
 vec3 vang=mix(${gl('#8a5414')},${gl('#ffd873')},smoothstep(.15,.95,l*.8+n*.3));
 vec3 c=vang*vM*(.86+lap)*mix(.62,1.,uAm);
 float dau=smoothstep(vHien-.22,vHien,vU)*step(vHien,.999);          // đầu bút nóng sáng
 float moi=1.-smoothstep(0.,1.,clamp((uTime-uStart-uDur)/1.6,0.,1.)); // vừa vẽ xong còn rực
 c*=mix(1.,.72,moi); c+=${gl('#ffd68a')}*(dau*1.5+moi*.06);   // giữ thấp: hàng nghìn nét cùng sáng sẽ cháy hình
 c*=mix(.42,1.,vMo)*uSang*(mix(.3,1.,sangDen(vW))+1.5*dauSong(vW)); gl_FragColor=vec4(suong(c,vD*.8),1.); }`;
export const meshNet = (geo, start, dur, sang = 1) => new THREE.Mesh(geo, vatLieu(netVS, netFS, { uStart: { value: start }, uDur: { value: dur }, uSang: { value: sang } }));

/* ---------- MẢNG MÀU phẳng kiểu bột màu + cửa sổ sáng ---------- */
export class Mang {
  constructor() { this.P = []; this.N = []; this.C = []; this.K = []; this.UV = []; }
  tam(a, b, c, h, kind = 0, uv = null) { // một tam giác; h: mã màu hoặc mảng 3 màu
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    [a, b, c].forEach((v, i) => { this.P.push(v.x, v.y, v.z); this.N.push(n.x, n.y, n.z); const k = mau(Array.isArray(h) ? h[i] : h); this.C.push(k.r, k.g, k.b); this.K.push(kind); const q = uv ? uv[i] : [0, 0]; this.UV.push(q[0], q[1]); });
  }
  tu(a, b, c, d, h, kind = 0, w = 1, hh = 1) { // tứ giác a-b-c-d
    const k = Array.isArray(h) ? h : [h, h, h, h];
    this.tam(a, b, c, [k[0], k[1], k[2]], kind, [[0, 0], [w, 0], [w, hh]]); this.tam(a, c, d, [k[0], k[2], k[3]], kind, [[0, 0], [w, hh], [0, hh]]);
  }
  hop(x, y, z, w, h, d, c) { // hộp có tâm đáy (x,y,z)
    const a = w / 2, e = d / 2, p = (i, j, k) => V(x + i * a, y + (j ? h : 0), z + k * e);
    this.tu(p(-1, 0, 1), p(1, 0, 1), p(1, 1, 1), p(-1, 1, 1), c); this.tu(p(1, 0, -1), p(-1, 0, -1), p(-1, 1, -1), p(1, 1, -1), c);
    this.tu(p(1, 0, 1), p(1, 0, -1), p(1, 1, -1), p(1, 1, 1), c); this.tu(p(-1, 0, -1), p(-1, 0, 1), p(-1, 1, 1), p(-1, 1, -1), c);
    this.tu(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), c);
  }
  gop(o, m) {
    const v = V(), nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < o.P.length; i += 3) { v.set(o.P[i], o.P[i + 1], o.P[i + 2]).applyMatrix4(m); this.P.push(v.x, v.y, v.z); v.set(o.N[i], o.N[i + 1], o.N[i + 2]).applyMatrix3(nm).normalize(); this.N.push(v.x, v.y, v.z); }
    this.C.push(...o.C); this.K.push(...o.K); this.UV.push(...o.UV); return this;
  }
  hinh() {
    const g = new THREE.BufferGeometry(), f = (a, k) => new THREE.Float32BufferAttribute(a, k);
    g.setAttribute('position', f(this.P, 3)); g.setAttribute('normal', f(this.N, 3)); g.setAttribute('aMau', f(this.C, 3)); g.setAttribute('aK', f(this.K, 1)); g.setAttribute('uv', f(this.UV, 2)); return g;
  }
}
const mangVS = /* glsl */`attribute vec3 aMau; attribute float aK; varying vec3 vM,vW,vN; varying float vK,vD,vId; varying vec2 vUv;
void main(){vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vM=aMau; vK=aK; vUv=uv;
 vec3 o=modelMatrix[3].xyz; vId=h31(floor(o)+.5); vec4 v=viewMatrix*w; vD=-v.z; gl_Position=projectionMatrix*v;}`;
const mangFS = /* glsl */`uniform float uStart,uDur,uDen; varying vec3 vM,vW,vN; varying float vK,vD,vId; varying vec2 vUv;
void main(){ vec3 M=clamp(vM,0.,1.); /* mảng mỏng nhìn nghiêng: MSAA ngoại suy màu vọt ra ngoài 0..1, chặn ở đây */
 float p=(uTime-uStart)/uDur; if(p<.05) discard;
 float n=fbm(vW*vec3(1.1,.8,1.1)), hat=vn(vW*14.);
 if(p<.5&&n>p*2.4) discard;                                   // loang ra như thấm màu
 vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N;
 vec3 c=M*(.72+.5*n)*(.9+.2*hat);
 float sang=.62+.38*dot(N,normalize(vec3(-.3,.75,.5)));
 float sd=sangDen(vW), den=smoothstep(uDen,uDen+1.2,uTime)*sd; c=c*(mix(.5,1.,sd)+.5*dauSong(vW))+vec3(.16,.085,.02)*dauSong(vW);
 vec3 lanh=vec3(.62,.72,1.15), am=vec3(1.55,1.12,.78);
 c*=sang*mix(lanh,mix(lanh,am,uAm*.9+.1),den*exp(-max(vW.y-1.,0.)*.07));
 if(vK>.5&&vK<1.5){ // cửa sổ giấy có song gỗ
  float tat=smoothstep(uDen+vId*.9+h31(floor(vW*.45))*1.1,uDen+vId*.9+h31(floor(vW*.45))*1.1+.35,uTime)*sd;
  vec2 g=abs(fract(vUv/vec2(.34,.5))-.5); float song=smoothstep(.43,.47,max(g.x,g.y));
  vec3 giay=mix(${gl('#ff9a3c')},${gl('#ffd28a')},n)*(1.15-.35*abs(vUv.y-1.)*.6);
  c=mix(${gl('#1b1020')},mix(giay,${gl('#5a2a12')},song*.75),tat*.94+.06)*mix(.72,1.,uAm); }
 if(vK>2.5){ /* kiểu 3: vảy rồng, tự sáng; uv = (dọc thân, quanh thân) */ float m=fbm(vec3(vUv*1.6,3.)), v=pow(max(0.,1.-abs(dot(N,normalize(cameraPosition-vW)))),2.2); c=M*M*(.5+.95*sang)*(.72+.5*m)*mix(.25,1.,sd)*1.02+vec3(1.,.5,.16)*v*.42*sd; }
 if(vK>1.5&&vK<2.5){ float tat=smoothstep(uDen,uDen+.9,uTime)*sd, r=length(vUv-.5)*2.; c=mix(${gl('#150a14')},mix(${gl('#ffe2a0')},${gl('#ff8a2e')},smoothstep(.1,1.05,r))*(1.5-.55*r)*(.94+.06*n),tat); } // kiểu 2: lòng nhà rực sáng
 float toMau=smoothstep(.5,1.,p); c=mix(${gl('#0c1238')}*(.8+.4*n),c,toMau);  // bóng chàm trước, lên màu sau
 gl_FragColor=vec4(suong(c,vD),1.); }`;
export const meshMang = (geo, start, dur, den = start + dur) => new THREE.Mesh(geo, vatLieu(mangVS, mangFS, { uStart: { value: start }, uDur: { value: dur }, uDen: { value: den } }, { side: THREE.DoubleSide }));

/* ---------- MÁY QUAY: các mốc {t, tu:[x,y,z], nhin:[x,y,z], goc} nối bằng Hermite ---------- */
export function duongMay(moc) {
  const ham = (lay) => (t) => {
    let i = 0; while (i < moc.length - 2 && t > moc[i + 1].t) i++;
    const a = moc[i], b = moc[i + 1], h = b.t - a.t, k = kep((t - a.t) / h);
    const dao = (j) => { // tiếp tuyến; mốc có dung:true thì máy dừng hẳn tại đó
      if (moc[j].dung || j === 0 || j === moc.length - 1) return 0;
      const d0 = (lay(moc[j]) - lay(moc[j - 1])) / (moc[j].t - moc[j - 1].t), d1 = (lay(moc[j + 1]) - lay(moc[j])) / (moc[j + 1].t - moc[j].t);
      return d0 * d1 <= 0 ? 0 : 2 * d0 * d1 / (d0 + d1); // đơn điệu: không vọt lố qua mốc
    };
    const k2 = k * k, k3 = k2 * k;
    return (2 * k3 - 3 * k2 + 1) * lay(a) + (k3 - 2 * k2 + k) * h * dao(i) + (-2 * k3 + 3 * k2) * lay(b) + (k3 - k2) * h * dao(i + 1);
  };
  const f = ['tu', 'nhin'].flatMap((s) => [0, 1, 2].map((j) => ham((m) => m[s][j]))), fg = ham((m) => m.goc ?? 45);
  return (cam, t) => {
    const r = .035; // rung tay rất nhẹ
    cam.position.set(f[0](t) + Math.sin(t * .9) * r, f[1](t) + Math.sin(t * 1.3 + 1) * r, f[2](t));
    cam.up.set(Math.sin(t * .5) * .004, 1, 0); cam.fov = fg(t); cam.updateProjectionMatrix(); cam.lookAt(f[3](t), f[4](t), f[5](t)); cam.updateMatrixWorld();
  };
}

/* ---------- HẬU KỲ: quầng sáng, chỉnh màu ấm/lạnh, giấy, tối góc, lớp chữ ---------- */
export class MayChieu {
  constructor(canvas, w, h) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    this.r.setPixelRatio(1); this.r.setSize(w, h, false); this.r.outputColorSpace = THREE.LinearSRGBColorSpace;
    CO.w = w; CO.h = h; this.w = w; this.h = h; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(45, w / h, .1, 2000);
    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
    this.c = new EffectComposer(this.r, rt); this.c.addPass(new RenderPass(this.scene, this.cam));
    // Lưới an toàn: một điểm ảnh NaN hay vô cực sẽ bị bloom loang thành đốm màu lạ, nên chặn trước khi vào bloom
    this.c.addPass(new ShaderPass(new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c=texture2D(tDiffuse,vUv); float s=c.r+c.g+c.b; gl_FragColor=(s<3000.&&s>-3000.)?vec4(clamp(c.rgb,0.,60.),1.):vec4(0.,0.,0.,1.); }', depthTest: false, depthWrite: false })));
    // Bloom nhoè theo số điểm ảnh: vẽ 4K mà để nguyên thì quầng hẹp đi một nửa. Giữ lớp bloom ở cỡ 1080p để mọi độ phân giải giống nhau.
    const bloom = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), .34, .55, .9), co = bloom.setSize.bind(bloom), k = Math.min(1, 1080 / Math.min(w, h)); bloom.setSize = () => co(w * k, h * k); this.c.addPass(bloom);
    this.cuoi = new ShaderPass(new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, tChu: { value: null }, uT: G.uTime, uAm: G.uAm, uToi: { value: 1 }, uTL: { value: w / h } },
      vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: /* glsl */`uniform sampler2D tDiffuse,tChu; uniform float uT,uAm,uToi,uTL; varying vec2 vUv;
      float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb;
       float L=dot(c,vec3(.25,.65,.1)), den=smoothstep(.12,.6,c.r-c.b);                 // đèn lửa giữ màu ấm, chỉ cảnh xung quanh nguội đi
       c=mix(mix(mix(vec3(L),c,.62)*vec3(.74,.9,1.18),c,den),c*vec3(1.05,1.,.95),uAm); c=max(c-.006,0.)*1.06;
       vec3 a=vec3(.68); c=mix(c,a+(1.-a)*(1.-exp(-(max(c,a)-a)/(1.-a))),step(a,c));   // nén vùng sáng, giữ màu vùng giữa
       vec2 q=vUv-.5; c*=1.-.55*smoothstep(.35,.95,length(q*vec2(uTL*.62,1.)));
       c=pow(max(c,0.),vec3(1./2.2));
       vec2 g=vUv*vec2(uTL,1.); c*=.965+.07*n(g*420.)*n(g*90.+4.);                     // thớ giấy đứng yên
       c+=(h(gl_FragCoord.xy+fract(uT)*517.)-.5)*.018; // hạt phim
       vec4 k=texture2D(tChu,vUv); c=(c*(1.-k.a)+k.rgb)*uToi; gl_FragColor=vec4(c,1.); }` }));
    this.c.addPass(this.cuoi);
  }
  ve() { G.uPx.value = 2 * Math.tan(this.cam.fov * Math.PI / 360) / this.h; this.c.render(); }
}
