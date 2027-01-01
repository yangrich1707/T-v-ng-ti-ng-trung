// CỘT CỜ HÀ NỘI (1805–1812) và QUỐC KỲ VIỆT NAM.
// Số đo thật: ba tầng đế vuông 42,5 m · 27 m · 12,8 m, cao 3,1 · 3,7 · 5,1 m; thân bát giác cao 18,2 m, cạnh đáy 2,13 m; lầu vọng canh 3,3 m; cán cờ 8 m.
import * as THREE from 'three';
import { V, Net, Mang, vatLieu } from './loi.js';
// Khoảng cách tới ngôi sao năm cánh chuẩn (cánh thẳng, góc trong = 0,382 bán kính); âm là bên trong
export const SAO5 = /* glsl */`float sao5(vec2 p,float r){ const vec2 k1=vec2(.809016994,-.587785252), k2=vec2(-.809016994,-.587785252); p.x=abs(p.x); p-=2.*max(dot(k1,p),0.)*k1; p-=2.*max(dot(k2,p),0.)*k2; p.x=abs(p.x); p.y-=r; vec2 ba=.381966*vec2(.587785252,.809016994)-vec2(0.,1.); float h=clamp(dot(p,ba)/dot(ba,ba),0.,r); return length(p-ba*h)*sign(p.y*ba.x-p.x*ba.y); }`;

export function cotCo({ seed = 301 } = {}) { // mặt đất y = 0, mặt chính +z. Trả thêm co: điểm buộc mép trên lá cờ
  const net = new Net(seed), mang = new Mang(), den = [], G1 = '#7d4636', G2 = '#9a5a41', G3 = '#a9664a'; let y = 0;
  [[42.5, 3.1, G1], [27, 3.7, G2], [12.8, 5.1, G3]].forEach(([c, h, m], k) => { const a = c / 2, b = a - .35; for (const [u, v] of [[[1, 0], [0, 1]], [[-1, 0], [0, -1]], [[0, -1], [1, 0]], [[0, 1], [-1, 0]]]) { // u dọc cạnh, v ra ngoài
      const q = (s, t, r = a, e = 0) => V(u[0] * s + v[0] * (r + e), y + t, u[1] * s + v[1] * (r + e)); mang.tu(q(-a, 0), q(a, 0), q(b, h, b), q(-b, h, b), [m, m, '#c07c58', '#c07c58']);
      for (const t of [.25, h - .45, h]) net.ve([q(-tr(t, h, a, b), t, tr(t, h, a, b), .04), q(tr(t, h, a, b), t, tr(t, h, a, b), .04)], { r: t === h ? .11 : .05 }); net.ve([q(a, 0, a, .03), q(b, h, b, .03)], { r: .1 });
      const n = Math.round(c / 1.5); for (let i = 0; i <= n; i++) { const s = -b + 2 * b * i / n; net.ve([q(s, h, b), q(s, h + .85, b)], { r: i % 4 ? .035 : .07, tre: .5 }); if (i < n) net.ve([q(s, h + .12, b), q(s + 2 * b / n, h + .78, b)], { r: .022, tre: .6 }); } net.ve([q(-b, h + .85, b), q(b, h + .85, b)], { r: .07, tre: .4 }); // lan can
      for (let i = 0; i < c * 1.1; i++) { const s = (net.r() * 2 - 1) * (b - 1), t = .5 + net.r() * (h - 1.2); net.ve([q(s, t, tr(t, h, a, b), .03), q(s + .5 + net.r() * .9, t, tr(t, h, a, b), .03)], { r: .016, tre: .7, mau: '#d09a68' }); } // mạch gạch
      if (k === 1) { const o = .03, vm = []; for (let i = 0; i <= 12; i++) { const g = Math.PI * i / 12; vm.push([Math.cos(g) * .95, 1.7 + Math.sin(g) * .95]); } const p = (s, t) => q(s, t, tr(t, h, a, b), o); mang.tu(p(-.95, 0), p(.95, 0), p(.95, 1.7), p(-.95, 1.7), '#ffb050', 2); for (let i = 0; i < 12; i++) mang.tam(p(0, 1.7), p(...vm[i]), p(...vm[i + 1]), '#ffb050', 2, [[.5, .5], [.6, .5], [.6, .6]]); net.ve([p(.95, 0), ...vm.map((w) => p(...w)), p(-.95, 0)], { r: .07, cong: true, min: 30 }); net.ve([p(-1.5, 2.95), p(1.5, 2.95), p(1.5, 3.35), p(-1.5, 3.35), p(-1.5, 2.95)], { r: .035 }); } // bốn cửa vòm
      den.push(q(-b + .2, h + 1.6, b), q(0, h + 1.6, b)); }
    mang.tu(V(-b, y + h, b), V(b, y + h, b), V(b, y + h, -b), V(-b, y + h, -b), '#8a5a48'); y += h; });
  const bac = (x, x2, y0, y1, z0, z1, w) => { for (let i = 0; i <= 9; i++) { const f = i / 9; net.ve([V(x + (x2 - x) * f, y0 + (y1 - y0) * f, z0 + (z1 - z0) * f), V(x + (x2 - x) * f + w, y0 + (y1 - y0) * f, z0 + (z1 - z0) * f)], { r: .035, tre: .6 }); } }; bac(-2, -2, 0, 3.1, 24.5, 21, 4); // thang gạch
  // thân bát giác thu dần, mỗi mặt có ô hoa thị và ô dẻ quạt sáng đèn
  const g8 = (i) => Math.PI / 8 + i * Math.PI / 4, vong = (r, h) => (i) => V(Math.cos(g8(i)) * r, h, Math.sin(g8(i)) * r), Y = y, R0 = 2.78, R1 = 2.05, H = 18.2; const d = vong(R0, Y), t = vong(R1, Y + H);
  for (let i = 0; i < 8; i++) { const c = i % 2 ? '#b87452' : '#a3614a'; mang.tu(d(i + 1), d(i), t(i), t(i + 1), [c, c, '#d08c62', '#d08c62']); net.ve([d(i), t(i)], { r: .075, tre: .2 }); const m = (f, s, e = .05) => { const a = d(i).lerp(t(i), f), b = d(i + 1).lerp(t(i + 1), f), n = V(Math.cos(g8(i + .5)), 0, Math.sin(g8(i + .5))); return a.lerp(b, .5 + s).addScaledVector(n, e); };
    for (let k = 0; k < 5; k++) { const f = .12 + k * .185, w = .15; if ((i + k) % 2) continue; mang.tu(m(f, w), m(f, -w), m(f + .034, -w * 1.25), m(f + .034, w * 1.25), '#ffc060', 2); net.ve([m(f, w, .07), m(f, -w, .07), m(f + .034, -w * 1.25, .07), m(f + .045, 0, .07), m(f + .034, w * 1.25, .07), m(f, w, .07)], { r: .03, tre: .5 }); } }
  for (const f of [0, .03, .97, 1]) { const r = R0 + (R1 - R0) * f, v = vong(r + .06, Y + H * f); net.ve(Array.from({ length: 9 }, (_, i) => v(i)), { r: f % 1 ? .035 : .08, tre: .3 }); }
  y = Y + H; { const a = vong(2.7, y), b = vong(2.7, y + .3), c = vong(1.75, y + .3), e = vong(1.75, y + 3), f = vong(2.5, y + 3), n = vong(.35, y + 4.1); for (let i = 0; i < 8; i++) { mang.tu(a(i + 1), a(i), b(i), b(i + 1), G2); mang.tu(c(i + 1), c(i), e(i), e(i + 1), '#8d4a38'); const g = (w, h2) => c(i).lerp(c(i + 1), w).multiply(V(1.03, 1, 1.03)).setY(y + .3 + h2); mang.tu(g(.72, .5), g(.28, .5), g(.28, 2.1), g(.72, 2.1), '#ffcf78', 2); net.ve([g(.72, .5), g(.28, .5), g(.28, 2.1), g(.72, 2.1), g(.72, .5)], { r: .035 }); mang.tu(f(i + 1), f(i), n(i), n(i + 1), '#b9552f'); net.ve([f(i), n(i)], { r: .06 }); net.ve([c(i), e(i)], { r: .05 }); net.ve([f(i), f(i + 1)], { r: .07 }); net.ve([b(i), b(i + 1)], { r: .07 }); net.ve([b(i), b(i).add(V(0, .8, 0))], { r: .04 }); net.ve([b(i).add(V(0, .8, 0)), b(i + 1).add(V(0, .8, 0))], { r: .04 }); mang.tu(b(i + 1), b(i), c(i), c(i + 1), '#8a5a48'); } }
  y += 4.1; const CAN = 9.6; net.ve([V(0, y - .2, 0), V(0, y + CAN, 0)], { r: .11, mau: '#fff4d8' }); net.ve([V(0, y + CAN, 0), V(0, y + CAN + .5, 0)], { r: .2, nhon: .2, cong: true, min: 10 });
  return { net, mang, den, co: V(.1, y + CAN - .15, 0) };
}
const tr = (t, h, a, b) => a + (b - a) * t / h;

// Quốc kỳ: nền đỏ, sao vàng năm cánh ở giữa; rộng bằng 2/3 dài; đầu cánh sao cách tâm 1/5 chiều dài, góc trong 1/10. Sao vẽ bằng công thức nên nét ở mọi khoảng cách.
// Buộc cán tại gốc toạ độ (mép trên), cờ bay về +x. tu: giây bắt đầu hiện.
export function coToQuoc({ dai = 9, tu = -1e4, gio = 1 } = {}) {
  const rong = dai * 2 / 3, g = new THREE.PlaneGeometry(dai, rong, 120, 60).translate(dai / 2, -rong / 2, 0), m = new THREE.Mesh(g, vatLieu(/* glsl */`uniform float uL,uGio; varying vec2 vU; varying vec3 vN,vW; varying float vD;
    vec3 P(vec2 u){ float a=smoothstep(0.,.35,u.x)*(.35+.65*u.x), f=u.x*7.2-uTime*3.4+(1.-u.y)*.9; vec3 p=vec3(u.x*uL,(u.y-1.)*uL*.6667,0.); p.z+=uGio*uL*a*(.052*sin(f)+.026*sin(f*1.9+1.7+u.y*1.4)+.03*sin(uTime*1.1+u.y*2.)); p.y+=uGio*uL*a*(.012*sin(f*.8+2.)-.035*u.x); p.x-=uGio*uL*.018*a*(1.-cos(f*2.)); return p; }
    void main(){ vU=uv; vec3 p=P(uv), a=P(uv+vec2(.004,0.))-p, b=P(uv+vec2(0.,.004))-p; vN=mat3(modelMatrix)*cross(a,b); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vec4 v=viewMatrix*w; vD=-v.z; gl_Position=projectionMatrix*v; }`, /* glsl */`uniform float uTu,uL; varying vec2 vU; varying vec3 vN,vW; varying float vD;
    ${SAO5}
    void main(){ float h=smoothstep(uTu,uTu+1.2,uTime); if(h<=0.) discard; vec2 p=(vU-.5)*vec2(3.,2.); float s=sao5(p,.6), w=max(fwidth(s),1e-4), k=smoothstep(-w,w,-s);
     vec3 N=normalize(vN), C=normalize(cameraPosition-vW); if(dot(N,C)<0.) N=-N; float l=.5+.5*dot(N,normalize(vec3(-.45,.55,.7)*vec3(1.,1.,sign(C.z)))), g=pow(max(0.,dot(N,normalize(C+vec3(-.3,.5,.2)))),18.);
     vec2 v=abs(fract(vU*vec2(3.,2.)*190.)-.5); float vai=mix(1.,.93+.14*smoothstep(.2,.5,max(v.x,v.y)),smoothstep(.35,.0,max(fwidth(vU.x*570.),fwidth(vU.y*380.)))); /* thớ vải, chỉ hiện khi nhìn gần */
     vec3 c=mix(${'vec3(.70,.016,.012)'},${'vec3(1.,.83,.02)'},k)*(.34+.98*l*l)*vai+vec3(1.,.75,.4)*g*.09*(1.-k); gl_FragColor=vec4(suong(c*h,vD*.35),1.); }`, { uL: { value: dai }, uGio: { value: gio }, uTu: { value: tu } }, { side: THREE.DoubleSide })); m.frustumCulled = false; return m;
}
