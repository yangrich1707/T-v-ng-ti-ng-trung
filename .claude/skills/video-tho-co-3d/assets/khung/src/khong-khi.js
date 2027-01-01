// KHÔNG KHÍ: trời, trăng, núi, mây, nước, đèn lồng, đèn trời, pháo hoa, sao rơi vẽ thành phố, cánh hoa.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { V, G, CO, gl, mau, vatLieu, Net, Mang, meshNet, meshMang, rng, GLSL } from './loi.js';

const ins = (base, n, at) => { const g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); g.instanceCount = n; for (const [k, [a, s]] of Object.entries(at)) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a), s)); return g; };
const QUAD = new THREE.PlaneGeometry(1, 1);
const khongCat = (m) => { m.frustumCulled = false; return m; };
const CONG = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

export function troi() {
  const m = khongCat(new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), vatLieu(
    'varying vec3 vP; void main(){vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
    /* glsl */`varying vec3 vP; void main(){ vec3 d=normalize(vP); float e=clamp(d.y,0.,1.);
     float n=fbm(vec3(d.x*9.,d.y*3.,d.z*9.)), s=fbm(vec3(d.x*40.,d.y*4.,d.z*40.));
     vec3 c=mix(${gl('#1f2c70')},${gl('#080d30')},smoothstep(0.,.55,e+n*.25-.1)); c=mix(c,${gl('#3a2563')},smoothstep(.45,.8,n)*(1.-e)*.5*uAm); c*=.8+.45*s;
     vec3 q=d*170.; float h=h31(floor(q)); float st=step(.9965,h)*smoothstep(.45,.05,length(fract(q)-.5)); c+=st*(.5+.5*sin(uTime*2.+h*900.))*${gl('#fff0c8')};
     c+=uFlash*(.35+.65*n)*smoothstep(.9,.1,e); gl_FragColor=vec4(c,1.);}`, {}, { side: THREE.BackSide, depthWrite: false, depthTest: false }))); m.renderOrder = -10; return m;
}

// Trăng ở vô cực: đi theo máy quay. huong: vector hướng từ máy quay
export function trang(huong, co = 62) {
  const d = huong.clone().normalize();
  const m = khongCat(new THREE.Mesh(QUAD, vatLieu(
    /* glsl */`uniform vec3 uH; uniform float uCo; varying vec2 vQ; void main(){ vQ=position.xy*2.; vec3 z=normalize(uH),x=normalize(cross(vec3(0,1,0),z)),y=cross(z,x);
      gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+uH*800.-x*position.x*uCo*6.+y*position.y*uCo*6.,1.);}`,
    /* glsl */`varying vec2 vQ; void main(){ float r=length(vQ)*3., a=atan(vQ.y,vQ.x); float n=fbm(vec3(vQ*7.,2.)), dia=smoothstep(.52,.5,r);
      vec3 c=mix(${gl('#b9a877')},${gl('#fff3cf')},smoothstep(.3,.62,n))*1.12*dia; float A=dia;
      float vien=smoothstep(.03,.0,abs(r-.52)); c=mix(c,${gl('#2a2440')},vien*.7);
      for(int i=0;i<4;i++){float f=float(i),R=.72+f*.2; float cung=smoothstep(.1,.3,sin(a*(2.+f)+f*2.1+uTime*(.05+.02*f))+.35); float v=smoothstep(.016,.006,abs(r-R-.01*vn(vec3(a*6.,f,1.))))*cung*(.75-f*.14); c+=${gl('#ffeeb8')}*v; A=max(A,v);}
      float q=exp(-max(r-.5,0.)*1.9)*.42*smoothstep(2.9,1.6,r)*(1.-dia); c+=${gl('#8fa2e6')}*q; gl_FragColor=vec4(c,A);}`,
    { uH: { value: d }, uCo: { value: co } }, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }))); m.renderOrder = -9; return m;
}

// Núi lớp kiểu thanh lục: dải cong quanh tầm nhìn, sống núi viền vàng
export function nui(R, cao, mauTren, seed, day = 0) {
  const n = 260, P = [], U = [], I = [], r = rng(seed), ph = Array.from({ length: 7 }, () => r() * 7);
  for (let i = 0; i <= n; i++) { const a = Math.PI * .5 + Math.PI * 2 * i / n /* chỗ nối nằm sau lưng máy quay */, x = a * 5; let h = .45 + .25 * Math.sin(x + ph[0]) + .16 * Math.sin(x * 2.3 + ph[1]) + .1 * Math.sin(x * 4.7 + ph[2]) + .05 * Math.sin(x * 9.1 + ph[3]); h = Math.max(.12, h) * cao; P.push(Math.cos(a) * R, day, Math.sin(a) * R, Math.cos(a) * R, day + h, Math.sin(a) * R); U.push(a * R, h, a * R, 0); if (i < n) { const k = i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const m = khongCat(new THREE.Mesh(g, vatLieu('varying vec2 vUv; varying vec3 vP; void main(){vUv=uv;vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+vec3(cameraPosition.x,0.,cameraPosition.z)*.7,1.);}',
    /* glsl */`varying vec2 vUv; varying vec3 vP; uniform float uCao; void main(){ float d=vUv.y; float n=fbm(vP*.05);
     vec3 c=mix(${gl(mauTren)},${gl('#111a4a')},smoothstep(0.,uCao*.75,d+n*8.))*(.75+.5*n); c=mix(c,uFog,smoothstep(uCao*.35,uCao*.95,d)*.6); c+=uFlash*.18;
     float x=vUv.x/9.+vn(vec3(d*.09,floor(vUv.x/9.),1.))*.5, id=floor(x); float vach=smoothstep(.045,.02,abs(fract(x)-.5))*smoothstep(uCao*(.25+.4*h11(id)),0.,d);
     float song=smoothstep(1.,.35,d); c=mix(c,${gl('#d9a649')},max(song*.9,vach*.4)*mix(.6,1.,uAm)); gl_FragColor=vec4(c,1.);}`, { uCao: { value: cao } }, { side: THREE.DoubleSide, depthWrite: false }))); m.renderOrder = -8 + (600 - R) * .001; return m;
}

export function may(ds) { // ds: [{p:[x,y,z], s}] mây cuộn nét vàng mờ
  const net = new Net(77); for (const { p, s } of ds) for (const [dx, k] of [[-1.5, .7], [0, 1], [1.5, .75]]) { const q = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * Math.PI * 3.6, r = s * k * (1 - i / 30); q.push(V(p[0] + dx * s + Math.cos(a + 3.6) * r * -1, p[1] + Math.sin(a + 3.6) * r * .8, p[2])); } net.ve(q, { r: .16, mau: '#c9bfe6', tre: 0 }); net.ve([V(p[0] + dx * s - s * 2, p[1] - s * (.85 + k * .2), p[2]), V(p[0] + dx * s + s * 1.6, p[1] - s * (.9 + k * .22), p[2])], { r: .1, mau: '#c9bfe6', tre: 0 }); }
  const m = meshNet(net.hinh(2), -9, 1, 2.2); return khongCat(m);
}

export function nuoc(w, d, z, px = Math.round(Math.max(768, CO.w / 2))) {
  const sh = { name: 'Nuoc', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 vT; varying vec3 vW; void main(){vT=textureMatrix*vec4(position,1.); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: GLSL + /* glsl */`uniform vec3 color; uniform sampler2D tDiffuse; varying vec4 vT; varying vec3 vW;
     void main(){ vec2 u=vT.xy/vT.w; float D=distance(vW,cameraPosition); float f=clamp(18./D,.15,1.);
      float s1=vn(vec3(vW.x*.9,vW.z*2.6,uTime*.55))-.5, s2=vn(vec3(vW.x*2.8,vW.z*9.,uTime*.9+5.))-.5; vec2 e=vec2(s1*.012+s2*.006,(s1+s2)*.02)*f;
      vec3 c=vec3(0.); for(int i=-2;i<=2;i++){float k=float(i); c+=texture2D(tDiffuse,clamp(u+e+vec2(k*.0012*f,k*.0065*f),.001,.999)).rgb;} c/=5.;  // nhoè dọc như tranh
      c*=vec3(.5,.52,.64); c+=${gl('#0a1236')}*.7; float vet=smoothstep(.66,.86,vn(vec3(vW.x*.35,vW.z*3.2,uTime*.25))); c+=${gl('#3b4f9c')}*vet*.1*f; gl_FragColor=vec4(suong(c,D*.8),1.);}` };
  const m = new Reflector(new THREE.PlaneGeometry(w, d), { textureWidth: px, textureHeight: Math.round(px * 9 / 16), shader: sh, multisample: 0, clipBias: .003 });
  Object.assign(m.material.uniforms, G); m.rotation.x = -Math.PI / 2; m.position.z = z; return m;
}

// Đèn lồng: ds [{p:Vector3, r, bat: giây bật}]
export function denLong(ds, { rieng = false } = {}) { // rieng: không tắt theo sangDen
  const n = ds.length, g = new THREE.Group(), A = { aP: [ds.flatMap((d) => [d.p.x, d.p.y, d.p.z]), 3], aX: [ds.flatMap((d, i) => [d.r ?? .42, d.bat, (i * .618) % 1]), 3] };
  const du = 'vec3 p0=aP; float s=sin(uTime*1.3+aX.z*20.)*.06; p0.xz+=s*aX.x;';
  g.add(khongCat(new THREE.Mesh(ins(new THREE.SphereGeometry(1, 20, 14), n, A), vatLieu(`attribute vec3 aP,aX; varying vec3 vO,vN; varying float vS,vD,vH; void main(){${du} vO=position; vH=aX.z; vS=smoothstep(aX.y,aX.y+.5,uTime)${rieng ? '' : '*sangDen(aP)'}; float an=smoothstep(aX.y-1.6,aX.y-.9,uTime);
    vec3 q=position*vec3(1.,1.08,1.)*aX.x*an; vN=normal; vec4 w=vec4(p0+q,1.); vec4 v=viewMatrix*w; vD=-v.z; gl_Position=projectionMatrix*v;}`,
    /* glsl */`varying vec3 vO,vN; varying float vS,vD,vH; void main(){ float a=atan(vO.z,vO.x); float gan=smoothstep(.9,.985,abs(cos(a*5.))); float nap=step(.9,abs(vO.y));
     float mat=abs(dot(normalize(mat3(viewMatrix)*vN),vec3(0,0,1))); vec3 c=mix(${gl('#ff6a1c')},${gl('#ffc566')},pow(mat,1.4))*(.95+.5*pow(mat,3.))*(.94+.06*sin(uTime*5.+vH*60.)); c=mix(${gl('#5c1a14')}*.7,c,vS);
     c=mix(c,${gl('#ffd98a')}*(.6+.7*vS),gan*.55); c=mix(c,${gl('#d79a34')},nap); gl_FragColor=vec4(suong(c*mix(.8,1.,uAm),vD*.6),1.);}`))));
  // tua đỏ + dây
  g.add(khongCat(new THREE.Mesh(ins(QUAD, n, A), vatLieu(`attribute vec3 aP,aX; varying vec2 vQ; varying float vD; void main(){${du} vQ=uv; float an=smoothstep(aX.y-1.6,aX.y-.9,uTime); vec3 z=normalize(cameraPosition-p0),x=normalize(cross(vec3(0,1,0),z)); vec3 w=p0+x*position.x*aX.x*.5*an+vec3(0,-1.1-.55+position.y*1.1,0)*aX.x*an; vec4 v=viewMatrix*vec4(w,1.); vD=-v.z; gl_Position=projectionMatrix*v;}`,
    `varying vec2 vQ; varying float vD; void main(){ float k=abs(fract(vQ.x*5.)-.5); if(k<.18||abs(vQ.x-.5)>.18+.3*(1.-vQ.y)) discard; gl_FragColor=vec4(suong(mix(${gl('#8c1410')},${gl('#ff5a2a')},vQ.y),vD),1.);}`))));
  // quầng: tắt dần sát mặt đất (y = 1), nếu không đất sẽ cắt quầng thành một đường ngang cứng
  const q = khongCat(new THREE.Mesh(ins(QUAD, n, A), vatLieu(`attribute vec3 aP,aX; varying vec2 vQ; varying float vS,vY; void main(){${du} vQ=position.xy*2.; vY=p0.y+position.y*aX.x*9.; vS=smoothstep(aX.y,aX.y+.5,uTime)${rieng ? '' : '*sangDen(aP)'}; vec4 v=viewMatrix*vec4(p0,1.); v.xy+=position.xy*aX.x*9.; v.z+=aX.x; gl_Position=projectionMatrix*v; vS*=exp(-max(-v.z,0.)*.006)*smoothstep(1.,5.,-v.z);}`,
    `varying vec2 vQ; varying float vS,vY; void main(){ float r=length(vQ); if(r>1.) discard; gl_FragColor=vec4(${gl('#ff7a22')}*vS*smoothstep(.95,1.5,vY)*.3*pow(1.-r,2.4)*mix(.6,1.,uAm),1.);}`, {}, CONG))); q.renderOrder = 5; g.add(q); return g;
}

// Đèn trời (Khổng Minh): trôi lên vô tận trong hộp [x0,x1,y0,y1,z0,z1]
export function denTroi(n, hop, seed = 4, tu = -1e4) { // tu: giây bắt đầu hiện dần
  const r = rng(seed), a = [], b = []; for (let i = 0; i < n; i++) { a.push(hop[0] + (hop[1] - hop[0]) * r(), r() * (hop[3] - hop[2]), hop[4] + (hop[5] - hop[4]) * r()); b.push(.45 + .5 * r(), r(), .5 + r() * .9); }
  const m = khongCat(new THREE.Mesh(ins(QUAD, n, { aP: [a, 3], aX: [b, 3] }), vatLieu(/* glsl */`attribute vec3 aP,aX; uniform vec2 uY; varying vec2 vQ; varying float vH,vD; void main(){ vQ=position.xy*2.; vH=aX.y; float y=uY.x+mod(aP.y+uTime*aX.z,uY.y-uY.x); vec3 p=vec3(aP.x+sin(uTime*.3+aX.y*9.)*1.5,y,aP.z);
     vec4 v=viewMatrix*vec4(p,1.); vD=-v.z; float s=max(aX.x,uPx*vD*1.6); v.xy+=position.xy*s*7.; gl_Position=projectionMatrix*v;}`,
    /* glsl */`uniform float uTu; varying vec2 vQ; varying float vH,vD; void main(){ vec2 q=vQ*3.5; float w=.62-.14*(q.y<0.?-q.y:0.)+.05*q.y; float than=smoothstep(.06,.0,max(abs(q.x)-w*.75,abs(q.y)-.85)); float r=length(vQ);
     vec3 c=mix(${gl('#ffc871')},${gl('#ff7c24')},smoothstep(-.8,.9,q.y))*1.35*than*(.9+.1*sin(uTime*4.+vH*80.)); c+=${gl('#ff7418')}*.16*pow(max(0.,1.-r),2.6); gl_FragColor=vec4(c*exp(-vD*.0022)*mix(.85,1.,uAm)*smoothstep(uTu+vH*2.5,uTu+vH*2.5+1.5,uTime),1.);}`, { uTu: { value: tu }, uY: { value: new THREE.Vector2(hop[2], hop[3]) } }, CONG))); m.renderOrder = 4; return m;
}

// Vệt sáng dùng chung: pháo hoa (kieu 0), sao rơi bay về đích để vẽ nét (kieu 1), tia phóng lên (kieu 2)
export function vetSang(ds) {
  const A = { aO: [[], 3], aV: [[], 3], aDich: [[], 3], aT: [[], 4], aMau: [[], 3] }, c = mau('#fff');
  for (const d of ds) { A.aO[0].push(...d.o.toArray()); A.aV[0].push(...d.v.toArray()); A.aDich[0].push(...(d.dich ?? V()).toArray()); A.aT[0].push(d.t, d.song, d.kieu, d.co ?? .12); c.set(d.mau ?? '#ffe3a6'); A.aMau[0].push(c.r, c.g, c.b); }
  const m = khongCat(new THREE.Mesh(ins(QUAD, ds.length, A), vatLieu(/* glsl */`attribute vec3 aO,aV,aDich,aMau; attribute vec4 aT; varying vec2 vQ; varying vec3 vM; varying float vA;
    vec3 vt(float t){ if(aT.z>3.5){ vec3 p=aO+aV*(1.-exp(-1.75*t)); p.y-=.85*t*t; return p; } /* 4: pháo liễu rủ */ if(aT.z>2.5){float k=clamp(t/aT.y,0.,1.),e=pow(smoothstep(.3,1.,k),1.6), g=aV.x+k*(4.+4.*aV.y); vec3 p=mix(aO+vec3(0.,(9.+8.*aV.y)*(1.-pow(1.-k,1.7)),0.),aDich,e); return p+vec3(cos(g),.25*sin(g*1.7),sin(g))*aV.z*sin(3.1416*k);} /* 3: khí sáng dâng lên trời */ if(aT.z>1.5){float k=clamp(t/aT.y,0.,1.); return mix(aO,aDich,1.-(1.-k)*(1.-k));} vec3 p=aO+aV*(1.-exp(-2.9*t)); if(aT.z<.5){p.y-=1.5*t*t; return p;} p.y-=1.2*t*t; float k=clamp(t/aT.y,0.,1.); return mix(p,aDich,k*k*k*(k*(k*6.-15.)+10.)); }
    void main(){ float t=uTime-aT.x; vQ=vec2(position.y*2.,position.x+.5); if(t<0.||t>aT.y){gl_Position=vec4(2.,2.,2.,1.);return;}
     float duoi=aT.z>3.5?.62:aT.z>2.5?.07+.1*aV.y:aT.z<.5?.16:(aT.z<1.5?.11:.22); vec4 a=projectionMatrix*viewMatrix*vec4(vt(max(t-duoi,0.)),1.), b=projectionMatrix*viewMatrix*vec4(vt(t),1.); if(a.w<.5||b.w<.5){gl_Position=vec4(2.,2.,2.,1.);return;}
     vec2 tl=vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.), d=(b.xy/b.w-a.xy/a.w)*tl; float L=length(d); d=L>1e-5?d/L:vec2(0,1); vec2 n=vec2(-d.y,d.x);
     float s=max(aT.w*projectionMatrix[1][1]/b.w,uPx*projectionMatrix[1][1]*1.3); vec4 p=mix(a,b,position.x+.5); p.xy+=(n*position.y*s*2.+d*position.x*s)/tl*p.w; gl_Position=p;
     float k=t/aT.y, moi=mix(.2,1.,smoothstep(0.,.45,t)); /* lúc mới nổ các tia chồng lên nhau: hạ sáng để không cháy trắng */ vA=aT.z>3.5?moi*smoothstep(1.,.45,k)*(.62+.38*sin(t*26.+aO.x+aV.x*7.)*smoothstep(.25,.5,k)):aT.z>2.5?smoothstep(0.,.08,k)*smoothstep(1.,.86,k)*(.6+.4*sin(t*7.+aV.x*9.))*(1.-smoothstep(uTat-.2,uTat+1.4,uTime)*step(aT.x,uTat+1.5))*mix(smoothstep(6.,14.,b.w),1.,step(aT.w,.0301)*(1.-smoothstep(.7,1.2,t))):aT.z<.5?moi*pow(max(0.,1.-k),1.3)*(.7+.3*sin(t*40.+aO.x)):(aT.z<1.5?smoothstep(1.,.93,k):1.-k*.6); vM=aMau; }`,
    /* glsl */`varying vec2 vQ; varying vec3 vM; varying float vA; void main(){ float ngang=max(0.,1.-abs(vQ.x)); float th=pow(max(0.,vQ.y),2.2), xa=(vQ.y-.88)*9.; float dau=exp(-xa*xa)*ngang*ngang; float bo=smoothstep(1.,.9,vQ.y+.06*vQ.x*vQ.x); th*=bo; dau*=bo; gl_FragColor=vec4(vM*vA*(ngang*ngang*th*.8+dau*2.2),1.);}`, {}, CONG))); m.renderOrder = 6; return m;
}
export function phaoHoa(o, t, { R = 16, n = 170, mau: m = ['#ffe9b8', '#c9b6ff'], song = 2.4, seed = 1, phong = true, lieu = false, co = .16 } = {}) { // lieu: tia vàng rủ dài như cành liễu
  const r = rng(seed * 13 + 5), ds = []; for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u), k = R * (.55 + .45 * Math.sqrt(r())); ds.push({ o, v: V(Math.cos(a) * s * k, u * k, Math.sin(a) * s * k), t, song: song * (.7 + .5 * r()), kieu: lieu ? 4 : 0, co, mau: m[(r() * m.length) | 0] }); }
  if (phong) ds.push({ o: V(o.x + 2, 1, o.z), v: V(), dich: o, t: t - 1.1, song: 1.1, kieu: 2, co: .22 }); return ds;
}
// Pháo hoa nở thành đoá sen, quay mặt về phía +z/−z
export function phaoSen(o, t, { R = 15, song = 3, seed = 3, co = .2, n = 26 } = {}) {
  const r = rng(seed), ds = [], them = (x, y, m, k = 1) => ds.push({ o, v: V(x * R, y * R, (r() - .5) * R * .12), t: t + .02 * r(), song: song * k * (.92 + .12 * r()), kieu: 0, co: co * (.8 + .5 * r()), mau: m });
  const canh = (goc, dai, rong, m1, m2, dy) => { for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const u = i / (n - 1), w = Math.sin(Math.PI * Math.pow(u, .8)) * rong * s, x = Math.sin(goc) * dai * u + Math.cos(goc) * w, y = Math.cos(goc) * dai * u - Math.sin(goc) * w; them(x, y + dy, u > .72 ? m1 : m2); if (i % 3 === 0) them(x * .97 - Math.cos(goc) * w * .5, y + dy + Math.sin(goc) * w * .5, m2, .8); } };
  for (const g of [-1.32, 1.32]) canh(g, .98, .13, '#ff6fa6', '#ffb3cf', -.3); for (const g of [-.86, .86]) canh(g, 1.0, .17, '#ff7fb0', '#ffc4da', -.32); for (const g of [-.42, .42]) canh(g, 1.06, .19, '#ff8fba', '#ffd6e4', -.34); canh(0, 1.12, .21, '#ffa6c8', '#ffe9f0', -.36);
  for (let i = 0; i < 46; i++) { const a = (i / 45 - .5) * 2.5; them(Math.sin(a) * .36, -.36 + .1 * Math.cos(a) + .05 * r(), '#ffdf80', 1.1); } for (let i = 0; i < 70; i++) { const u = i / 69 * 2 - 1; them(u * 1.05, -.5 - .1 * Math.cos(u * 1.5) + .05 * Math.sin(u * 14), '#7fe8b0', .9); }
  ds.push({ o: V(o.x + 1, 4, o.z), v: V(), dich: o, t: t - 1.1, song: 1.1, kieu: 2, co: .3 }); return ds;
}
// Lấy điểm đầu nét của mô-đun đã đặt để sao rơi đáp đúng chỗ, đúng lúc nét bắt đầu vẽ
export function saoVe(mesh, start, dur, n, nguon, seed = 3) {
  const r = rng(seed), g = mesh.geometry, P = g.attributes.position, U = g.attributes.aU, T = g.attributes.aTre, ds = []; mesh.updateMatrixWorld();
  for (let i = 0, thu = 0; i < n && thu < n * 60; thu++) { const k = (r() * P.count) | 0; if (U.getX(k) > .01) continue; const d = V().fromBufferAttribute(P, k).applyMatrix4(mesh.matrixWorld), den = start + T.getX(k) * .72 * dur, gan = [...nguon].sort((a, b) => Math.hypot(a.p.x - d.x, a.p.z - d.z) - Math.hypot(b.p.x - d.x, b.p.z - d.z)), o = gan[r() < .8 ? 0 : 1] /* chùm gần nhất: rơi thẳng xuống như mưa */; const song = den - o.t; if (song < .5) { i++; continue; } const a = r() * 6.283, u = r() * 1.6 - .6, R = 5 + 9 * r(); ds.push({ o: o.p, v: V(Math.cos(a) * R, u * R * .8 + 3, Math.sin(a) * R), dich: d, t: o.t, song, kieu: 1, co: .06 + .05 * r(), mau: r() < .75 ? '#ffe3a0' : '#fff6e0' }); i++; } return ds;
}

// Cánh hoa bay quanh máy quay
export function canhHoa(n, tu, den, mauH = ['#ffb3c6', '#ffe2b0', '#ffffff'], seed = 8) {
  const r = rng(seed), a = [], b = [], c = [], k = mau('#fff'); for (let i = 0; i < n; i++) { a.push(r() * 30 - 15, r() * 14, r() * 30 - 15); b.push(r(), r(), .06 + r() * .07); k.set(mauH[(r() * mauH.length) | 0]); c.push(k.r, k.g, k.b); }
  return khongCat(new THREE.Mesh(ins(QUAD, n, { aP: [a, 3], aX: [b, 3], aMau: [c, 3] }), vatLieu(/* glsl */`attribute vec3 aP,aX,aMau; uniform vec2 uK; varying vec2 vQ; varying vec3 vM; void main(){ vQ=position.xy*2.; vM=aMau; float hien=smoothstep(uK.x,uK.x+2.,uTime+aX.x)*(1.-smoothstep(uK.y-1.,uK.y,uTime));
    vec3 g=vec3(uTime*(.5+aX.x*.5)+sin(uTime+aX.y*9.)*.5,-uTime*(.55+aX.y*.4),sin(uTime*.7+aX.x*9.)*.6); vec3 c0=cameraPosition; vec3 p=mod(aP+g-c0+vec3(15.,7.,15.),vec3(30.,14.,30.))-vec3(15.,7.,15.)+c0;
    float q=uTime*(1.5+aX.x*2.)+aX.y*20.; vec2 s=vec2(position.x*abs(cos(q))*.55+position.y*.15,position.y); s=mat2(cos(q*.6),-sin(q*.6),sin(q*.6),cos(q*.6))*s*aX.z*1.35*hien; vec4 v=viewMatrix*vec4(p,1.); v.xy+=s; if(-v.z<4.5) v.xy=vec2(1e4); /* quá sát ống kính thì bỏ */ gl_Position=projectionMatrix*v;}`,
    `varying vec2 vQ; varying vec3 vM; void main(){ if(length(vQ)>1.) discard; gl_FragColor=vec4(vM*(.75+.3*vQ.y)*mix(.7,1.,uAm),1.);}`, { uK: { value: new THREE.Vector2(tu, den) } }, { side: THREE.DoubleSide })));
}

// Ngọn đèn dầu: lửa nhỏ, quầng lớn, vệt sáng trên sàn cao san. Không tắt theo sangDen
export function ngonDen(p, san, tu, R = 3.4) {
  const g = new THREE.Group(), U = { uP: { value: p }, uR: { value: R }, uSan: { value: san }, uTu: { value: tu } }, lua = 'float lua=.9+.07*sin(uTime*9.)+.05*sin(uTime*23.+1.);';
  const a = khongCat(new THREE.Mesh(QUAD, vatLieu('uniform vec3 uP; uniform float uR; varying vec2 vQ; varying float vY; void main(){ vQ=position.xy*2.; vY=uP.y+vQ.y*uR; vec4 v=viewMatrix*vec4(uP,1.); v.xy+=vQ*uR; v.z+=.25; gl_Position=projectionMatrix*v; }',
    /* glsl */`uniform float uR,uSan,uTu; varying vec2 vQ; varying float vY; void main(){ ${lua} float r=length(vQ); if(r>1.) discard; vec2 q=vQ*uR/vec2(.045,.09); q.y-=.25; q.x*=1.+max(q.y,0.)*.9; q.x+=sin(uTime*7.)*.12*max(q.y,0.); float l=smoothstep(1.,.55,length(q)); vec3 c=${gl('#fff0c0')}*l*1.7+${gl('#ff8a30')}*(.5*pow(1.-r,3.2)+.5*exp(-r*uR*5.))*lua; gl_FragColor=vec4(c*smoothstep(uTu,uTu+1.,uTime)*mix(smoothstep(uSan-.05,uSan+.55,vY),1.,l),1.); }`, U, CONG))); a.renderOrder = 7;
  const b = khongCat(new THREE.Mesh(QUAD, vatLieu('uniform vec3 uP; uniform float uR,uSan; varying vec2 vQ; void main(){ vQ=position.xy*2.; gl_Position=projectionMatrix*viewMatrix*vec4(uP.x+vQ.x*uR*.9,uSan+.03,uP.z+vQ.y*uR*.9,1.); }', `uniform float uTu; varying vec2 vQ; void main(){ ${lua} float r=length(vQ); if(r>1.) discard; gl_FragColor=vec4(${gl('#ff9a44')}*.5*pow(1.-r,2.)*lua*smoothstep(uTu,uTu+1.,uTime),1.); }`, U, { ...CONG, side: THREE.DoubleSide }))); b.renderOrder = 6; g.add(a, b); return g;
}
// Đom đóm lập loè trong hộp [x0,x1,y0,y1,z0,z1], hiện từ giây tu tới den
export function domDom(n, hop, tu, den, seed = 6) {
  const r = rng(seed), a = [], b = []; for (let i = 0; i < n; i++) { a.push(hop[0] + (hop[1] - hop[0]) * r(), hop[2] + (hop[3] - hop[2]) * r(), hop[4] + (hop[5] - hop[4]) * r()); b.push(r(), r(), r()); }
  const m = khongCat(new THREE.Mesh(ins(QUAD, n, { aP: [a, 3], aX: [b, 3] }), vatLieu(/* glsl */`attribute vec3 aP,aX; uniform vec2 uK; varying vec2 vQ; varying float vA; void main(){ vQ=position.xy*2.; float t=uTime*(.35+.3*aX.z); vec3 p=aP+vec3(sin(t+aX.x*40.)*.9+sin(t*2.3+aX.y*9.)*.3,sin(t*1.4+aX.y*30.)*.5,cos(t*.9+aX.z*20.)*.9); vA=smoothstep(uK.x+aX.x*1.2,uK.x+aX.x*1.2+.8,uTime)*(1.-smoothstep(uK.y-.8,uK.y,uTime))*pow(max(0.,.5+.5*sin(uTime*(1.6+aX.y)+aX.z*30.)),2.);
     vec4 v=viewMatrix*vec4(p,1.); vA*=smoothstep(2.5,5.,-v.z); float s=max(.13,uPx*-v.z*5.); v.xy+=vQ*s; gl_Position=projectionMatrix*v; }`, `varying vec2 vQ; varying float vA; void main(){ float r=length(vQ); if(r>1.) discard; gl_FragColor=vec4((${gl('#f2ffb0')}*smoothstep(.3,.1,r)*1.3+${gl('#b6e04a')}*.35*pow(1.-r,2.))*vA,1.); }`, { uK: { value: new THREE.Vector2(tu, den) } }, CONG))); m.renderOrder = 7; return m;
}

// Quầng sáng tròn đặt ở đâu cũng được: m.dat(điểm, độ sáng) mỗi khung
export function hao(R, mauH = '#ffc46a', loi = .12) {
  const u = { uP: { value: V() }, uR: { value: R }, uS: { value: 0 }, uM: { value: mau(mauH) } }, m = khongCat(new THREE.Mesh(QUAD, vatLieu('uniform vec3 uP; uniform float uR; varying vec2 vQ; void main(){ vQ=position.xy*2.; vec4 v=viewMatrix*vec4(uP,1.); v.xy+=vQ*uR; gl_Position=projectionMatrix*v; }', `uniform float uS; uniform vec3 uM; varying vec2 vQ; void main(){ float r=length(vQ); if(r>1.) discard; gl_FragColor=vec4((uM*(.55*pow(1.-r,2.6)+.25*pow(1.-r,8.))${loi ? `+vec3(1.,.95,.8)*smoothstep(${loi.toFixed(3)},${(loi * .5).toFixed(3)},r)*1.4` : ''})*uS,1.); }`, u, { ...CONG, depthTest: true }))); m.renderOrder = 7; m.visible = false;
  m.dat = (p, s) => { m.visible = s > .002; u.uP.value.copy(p); u.uS.value = s; }; return m;
}
// Vòng sóng loang trên mặt nước từ điểm p, bắt đầu ở giây t
export function vongNuoc(p, t, R = 9, song = 2.6) {
  const m = khongCat(new THREE.Mesh(new THREE.PlaneGeometry(2 * R, 2 * R).rotateX(-Math.PI / 2), vatLieu('varying vec2 vQ; varying vec3 vW; void main(){ vQ=uv*2.-1.; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', `uniform float uT,uD; varying vec2 vQ; varying vec3 vW; void main(){ float k=(uTime-uT)/uD; if(k<0.||k>1.) discard; float r=length(vQ)+.02*vn(vW*2.), a=0.; for(int i=0;i<4;i++){ float q=k*1.25-float(i)*.13; if(q>0.){ float x=(r-q)*34.; a+=exp(-x*x)*(1.-.2*float(i)); } } gl_FragColor=vec4(${gl('#ffe0a0')}*a*(1.-k)*(1.-k)*smoothstep(1.,.8,r),1.); }`, { uT: { value: t }, uD: { value: song } }, { ...CONG, side: THREE.DoubleSide }))); m.position.set(p.x, .07, p.z); m.renderOrder = 3; return m;
}
// Hoa đăng: sen giấy thắp nến trôi trên nước. ds: [{x, z, co}]
export function hoaDang(ds, tu, seed = 17) {
  const r = rng(seed), g = new THREE.Group(), a = [], b = [], M = [], MAU = [['#ff7aa8', '#ffc0d4'], ['#ffd0dc', '#fff0e4'], ['#ffb25a', '#ffe2a0']];
  for (const [c1, c2] of MAU) { const net = new Net(seed++), mang = new Mang(); for (const [n, rr, h, c] of [[9, .62, .2, c1], [8, .48, .36, c2], [6, .3, .46, c2]]) for (let i = 0; i < n; i++) { const t = i / n * 6.283 + h, w = 2.1 / n, p = (q, k, y) => V(Math.cos(t + q) * rr * k, y, Math.sin(t + q) * rr * k), A = p(0, .2, .05), B = p(-w * .5, .72, h * .5), C = p(0, 1, h), D = p(w * .5, .72, h * .5); mang.tam(A, B, C, [c2, c, c1], 3, [[0, 0], [1, 0], [1, 1]]); mang.tam(A, C, D, [c2, c1, c], 3, [[0, 0], [1, 1], [0, 1]]); net.ve([A, B, C, D, A], { r: .012 }); } M.push([net.hinh(), mang.hinh()]); }
  const nhom = ds.map(({ x, z, co = 1 }, i) => { const o = new THREE.Group(), [gn, gm] = M[i % 3]; o.add(meshMang(gm, tu, 1, tu), meshNet(gn, tu, 1)); o.scale.setScalar(co); o.rotation.y = r() * 6; o.position.set(x, .03, z); g.add(o); a.push(x, .03, z); b.push(co, r(), r()); return o; });
  const q = khongCat(new THREE.Mesh(ins(QUAD, ds.length, { aP: [a, 3], aX: [b, 3] }), vatLieu('attribute vec3 aP,aX; varying vec2 vQ; varying float vS,vH; void main(){ vQ=position.xy*2.; vH=aX.y; vec3 p=aP+vec3(.25*sin(uTime*.5+aX.y*6.283),.42*aX.x+.03*sin(uTime*1.4+aX.z*6.283),.25*cos(uTime*.42+aX.y*6.283)); vS=sangDen(aP); vec4 v=viewMatrix*vec4(p,1.); v.xy+=vQ*1.9*aX.x; v.z+=.35; gl_Position=projectionMatrix*v; }', `uniform float uTu; varying vec2 vQ; varying float vS,vH; void main(){ float r=length(vQ); if(r>1.) discard; gl_FragColor=vec4((${gl('#ffb060')}*.5*pow(1.-r,3.)+${gl('#fff0c0')}*smoothstep(.07,.03,r)*1.3)*vS*(.9+.1*sin(uTime*8.+vH*50.))*smoothstep(uTu,uTu+1.,uTime),1.); }`, { uTu: { value: tu } }, CONG))); q.renderOrder = 6; g.add(q);
  g.ve = (t) => nhom.forEach((o, i) => { const h = b[i * 3 + 1], k = b[i * 3 + 2]; o.position.set(a[i * 3] + .25 * Math.sin(t * .5 + h * 6.283), .03 + .03 * Math.sin(t * 1.4 + k * 6.283), a[i * 3 + 2] + .25 * Math.cos(t * .42 + h * 6.283)); }); return g;
}
