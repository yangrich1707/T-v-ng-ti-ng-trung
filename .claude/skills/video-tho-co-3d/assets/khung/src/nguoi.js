// NHÂN VẬT: hình phẳng viền vàng vẽ bằng canvas, dựng đứng và luôn quay mặt về máy quay.
import * as THREE from 'three';
import { V, CO, gl, vatLieu, rng } from './loi.js';
const VANG = '#f0c765', DA = '#e6b48c', TOC = '#17121f';
const ve = (c, d, to, net = 3, vien = VANG) => { const p = new Path2D(d); if (to) { c.fillStyle = to; c.fill(p); } if (net) { c.strokeStyle = vien; c.lineWidth = net; c.lineJoin = c.lineCap = 'round'; c.stroke(p); } };
const hoa = (c, x, y, r, m = VANG) => { c.fillStyle = m; for (let i = 0; i < 5; i++) { const a = i * 1.2566; c.beginPath(); c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * .62, 0, 7); c.fill(); } };
const dam = (h, k) => '#' + new THREE.Color(h).lerp(new THREE.Color(k < 0 ? '#050816' : '#ffffff'), Math.abs(k)).getHexString();

// Khung vẽ 256x512, chân ở y=500. kieu: nu | nam | tre ; kiểu Việt: si (áo ngũ thân, khăn vấn) | co (áo tứ thân, nón quai thao) | ngoi (học trò ngồi đọc bên án thư); phu: quat | o | den | ganh | (không)
export function veNguoi(c, { kieu = 'nu', ao = '#2f74b5', phu = '', hoaVan = true }) {
  if (kieu === 'si' || kieu === 'co' || kieu === 'ngoi') { veViet(c, kieu, ao, phu); return; }
  c.save();
  if (kieu === 'tre') { c.translate(128, 500); c.scale(.56, .56); c.translate(-128, -500); }
  if (kieu === 'nam') {
    ve(c, 'M96 488 L98 500 L124 500 L124 484 Z M134 484 L134 500 L162 500 L160 488 Z', '#0d0f1c', 2);
    ve(c, 'M90 150 Q128 128 166 150 Q178 300 176 488 Q128 498 80 488 Q80 300 90 150 Z', ao);
    ve(c, 'M128 150 L112 190 L112 262 M128 150 L146 190 M112 280 L106 488 M146 280 L152 488 M128 286 L128 490', null, 2);
    ve(c, 'M84 262 L172 262 L172 280 L84 280 Z', '#1a1524', 2); for (const x of [104, 128, 152]) { c.fillStyle = VANG; c.fillRect(x - 5, 267, 10, 8); }
    ve(c, 'M166 152 Q196 190 204 236 Q210 300 190 322 Q166 312 152 262 Q150 210 156 176 Z', dam(ao, -.16)); ve(c, 'M90 152 Q66 190 66 240 Q66 292 82 312 Q98 300 100 250 Z', dam(ao, -.16));
    ve(c, 'M116 120 L116 146 Q128 156 140 146 L140 120 Z', DA, 0); ve(c, 'M102 84 Q102 128 128 132 Q156 128 156 84 Z', DA, 0);
    ve(c, 'M98 90 Q96 50 128 46 Q162 50 160 90 Q128 80 98 90 Z', TOC, 2); ve(c, 'M108 54 Q128 30 150 54 Z', TOC, 2); ve(c, 'M98 84 Q66 88 58 116 M160 84 Q190 86 200 108', null, 4);
  } else {
    if (kieu === 'tre') { ve(c, 'M100 440 L100 500 L122 500 L122 440 Z M134 440 L134 500 L156 500 L156 440 Z', dam(ao, .2), 3); ve(c, 'M84 196 Q128 170 172 196 L190 446 Q128 462 66 446 Z', ao, 4); ve(c, 'M84 300 L172 300 M128 190 L128 300', null, 4); }
    else {
      ve(c, 'M104 236 Q92 360 52 494 Q128 510 212 496 Q166 360 152 236 Z', ao); // váy
      ve(c, 'M150 250 Q190 380 246 498 Q214 502 196 492 Q160 380 144 262 Z', dam(ao, .14), 2);
      ve(c, 'M112 246 Q104 380 84 496 M122 246 Q118 380 112 500 M132 246 Q136 380 142 500 M142 246 Q152 380 172 498', null, 2);
      if (hoaVan) for (let i = 0; i < 6; i++) hoa(c, 72 + i * 25, 478 - (i % 2) * 8, 4.5);
      ve(c, 'M96 150 Q128 134 158 150 L154 240 Q128 250 102 240 Z', dam(ao, .06)); ve(c, 'M102 226 L154 226 L153 244 L103 244 Z', dam(ao, -.35), 2);
    }
    const ty = kieu === 'tre' ? 50 : 0;
    ve(c, `M154 ${152 + ty} Q188 ${190 + ty} 196 ${232 + ty} Q204 ${300 + ty} 182 ${340 + ty * .2} Q160 ${318 + ty * .3} 146 ${256 + ty} Q144 ${200 + ty} 148 ${170 + ty} Z`, dam(ao, .1)); ve(c, `M98 ${152 + ty} Q70 ${196 + ty} 70 ${246 + ty} Q66 ${300 + ty * .5} 84 ${326 + ty * .3} Q104 ${300 + ty * .5} 108 ${250 + ty} Z`, dam(ao, .1));
    c.save(); c.translate(0, ty); if (kieu !== 'tre') ve(c, 'M104 84 Q90 150 100 214 Q112 222 120 210 L122 110 Z', TOC, 0);
    ve(c, 'M118 120 L118 146 Q128 158 140 146 L140 120 Z', DA, 0); ve(c, 'M104 82 Q104 130 132 134 Q156 128 156 84 Q130 60 104 82 Z', DA, 0);
    ve(c, 'M100 108 Q90 52 130 48 Q166 52 158 92 Q146 72 128 74 Q110 84 108 122 Z', TOC, 2);
    if (kieu === 'tre') for (const x of [100, 156]) { c.fillStyle = TOC; c.beginPath(); c.arc(x, 48, 17, 0, 7); c.fill(); c.strokeStyle = VANG; c.lineWidth = 3; c.stroke(); }
    else { ve(c, 'M106 50 Q100 14 128 18 Q158 14 152 50 Q128 38 106 50 Z', TOC, 2); ve(c, 'M110 40 Q128 26 148 40 M150 34 Q176 30 182 52 M182 52 L182 74 M108 34 Q84 30 78 50 M78 50 L78 68', null, 3); hoa(c, 128, 24, 6); hoa(c, 152, 40, 4); }
    c.restore();
  }
  if (phu === 'quat') { ve(c, 'M196 236 L204 300', null, 5); c.fillStyle = '#c23a3a'; c.beginPath(); c.arc(194, 206, 32, 0, 7); c.fill(); c.strokeStyle = VANG; c.lineWidth = 4; c.stroke(); hoa(c, 194, 206, 9); }
  if (phu === 'o') { ve(c, 'M192 300 L160 20', null, 5); ve(c, 'M64 52 Q150 -34 250 40 Q226 34 210 46 Q188 30 166 44 Q142 32 122 48 Q94 38 64 52 Z', dam(ao, -.12), 3); ve(c, 'M158 4 L122 48 M158 4 L166 44 M158 4 L210 46', null, 2); }
  if (phu === 'den') { const y = kieu === 'tre' ? 40 : 0; ve(c, `M186 ${300 + y} L236 ${262 + y} L236 ${286 + y}`, null, 4); const g = c.createRadialGradient(236, 312 + y, 2, 236, 312 + y, 24); g.addColorStop(0, '#fff0b8'); g.addColorStop(1, '#ff7a2a'); c.fillStyle = g; c.beginPath(); c.ellipse(232, 312 + y, 19, 24, 0, 0, 7); c.fill(); c.strokeStyle = VANG; c.lineWidth = 3; c.stroke(); ve(c, `M232 ${288 + y} L232 ${336 + y} M232 ${336 + y} L232 ${356 + y}`, null, 2); }
  if (phu === 'ganh') { ve(c, 'M6 176 Q128 146 250 176', null, 6); for (const x of [22, 234]) { ve(c, `M${x} 172 L${x - 16} 250 M${x} 172 L${x + 16} 250`, null, 2); ve(c, `M${x - 20} 250 L${x + 20} 250 L${x + 14} 292 L${x - 14} 292 Z`, '#8a4a1f', 3); hoa(c, x - 8, 244, 7, '#ff9fb4'); hoa(c, x + 9, 242, 7, '#ffd36b'); } }
  c.restore();
}

function veViet(c, kieu, ao, phu) {
  const TR = '#cfd3e4';
  if (kieu === 'si') {
    ve(c, 'M100 420 L95 490 L124 490 L127 430 Z M131 430 L134 490 L162 490 L158 420 Z', TR, 2); ve(c, 'M90 486 L90 500 L126 500 L126 488 Z M132 488 L132 500 L168 500 L166 486 Z', '#14121f', 2);
    ve(c, 'M94 152 Q128 132 162 152 Q170 290 182 440 Q128 458 74 440 Q86 290 94 152 Z', ao); ve(c, 'M150 300 L166 444 M106 300 L90 444', null, 2); // tà áo
    ve(c, 'M128 148 Q150 168 156 206 L160 300', null, 3); for (const [x, y] of [[134, 154], [150, 176], [156, 208], [158, 246], [160, 286]]) { c.fillStyle = VANG; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); } // năm khuy
    ve(c, 'M164 154 Q190 192 200 250 Q204 288 196 312 L172 314 Q170 262 152 214 Z', dam(ao, -.14)); ve(c, 'M92 154 Q68 196 64 250 Q60 290 68 314 L92 312 Q94 262 106 212 Z', dam(ao, -.14)); ve(c, 'M176 314 Q184 330 194 312 Z M70 314 Q80 330 90 312 Z', DA, 0);
    ve(c, 'M116 116 L114 146 Q128 156 142 146 L140 116 Z', DA, 0); ve(c, 'M113 138 Q128 152 143 138 L144 152 Q128 164 112 152 Z', dam(ao, .12), 2); ve(c, 'M103 82 Q102 126 128 131 Q155 126 154 82 Z', DA, 0);
    ve(c, 'M96 88 Q90 46 128 42 Q166 46 160 88 Q128 66 96 88 Z', '#161a33', 3); ve(c, 'M97 78 Q128 54 159 78 M98 68 Q128 46 158 68 M102 58 Q128 42 154 58', null, 2);
    if (phu === 'sach') { ve(c, 'M170 270 L214 262 L220 322 L176 330 Z', '#d9c79a', 3); ve(c, 'M182 282 L208 278 M184 294 L210 290 M186 306 L212 302', null, 2, '#7a4a2a'); }
    if (phu === 'den') { ve(c, 'M184 312 L228 262 L228 284', null, 4); const g = c.createRadialGradient(226, 312, 2, 226, 312, 26); g.addColorStop(0, '#fff0b8'); g.addColorStop(1, '#ff7a2a'); c.fillStyle = g; c.beginPath(); c.ellipse(226, 312, 20, 25, 0, 0, 7); c.fill(); c.strokeStyle = VANG; c.lineWidth = 3; c.stroke(); ve(c, 'M226 287 L226 337 M226 337 L226 356', null, 2); }
  } else if (kieu === 'co') {
    ve(c, 'M98 262 Q88 380 74 488 Q128 502 182 488 Q168 380 158 262 Z', '#1c1d38'); ve(c, 'M112 270 L100 490 M128 270 L128 494 M144 270 L156 490', null, 2); ve(c, 'M96 486 L96 500 L124 500 L124 490 Z M132 490 L132 500 L160 500 L160 486 Z', '#14121f', 2);
    ve(c, 'M96 152 Q84 300 62 456 Q84 466 100 458 Q112 300 116 200 Z M160 152 Q172 300 194 456 Q172 466 156 458 Q144 300 140 200 Z', ao); ve(c, 'M96 152 Q128 138 160 152 L150 262 L106 262 Z', ao); ve(c, 'M110 148 L128 214 L146 148 Q128 158 110 148 Z', '#c8433a', 2); // yếm
    ve(c, 'M102 248 L154 248 L156 268 L100 268 Z', '#d8a23c', 2); ve(c, 'M120 268 Q112 330 108 380 M134 268 Q142 330 148 372', null, 5, '#5fb58a');
    ve(c, 'M162 154 Q188 194 190 240 Q186 276 160 284 L148 262 Q164 236 148 200 Z', dam(ao, -.12)); ve(c, 'M94 154 Q68 194 66 240 Q70 276 96 284 L108 262 Q92 236 108 200 Z', dam(ao, -.12));
    ve(c, 'M117 116 L115 146 Q128 156 141 146 L139 116 Z', DA, 0); ve(c, 'M104 82 Q103 126 128 131 Q154 126 153 82 Z', DA, 0); ve(c, 'M100 96 Q96 56 128 54 Q160 56 156 96 Q150 74 128 72 Q106 74 100 96 Z', TOC, 2);
    ve(c, 'M40 66 Q44 42 128 34 Q212 42 216 66 Q208 84 128 88 Q48 84 40 66 Z', '#c9b27e', 4); ve(c, 'M58 66 Q128 50 198 66 M84 76 Q128 66 172 76', null, 2); ve(c, 'M62 80 Q72 130 92 168 M194 80 Q184 130 164 168', null, 3, '#c8433a'); ve(c, 'M92 168 L88 206 M92 168 L96 206 M164 168 L160 206 M164 168 L168 206', null, 3, '#c8433a');
  } else { // ngồi xếp bằng sau án thư, cúi đọc
    ve(c, 'M52 486 Q44 424 92 402 L166 402 Q212 424 204 486 Z', ao); ve(c, 'M92 312 Q128 292 164 312 L172 420 L84 420 Z', ao); ve(c, 'M128 306 Q148 322 150 360', null, 3);
    ve(c, 'M164 314 Q196 346 192 392 Q184 420 150 424 L146 406 Q166 392 156 354 Z', dam(ao, -.14)); ve(c, 'M92 314 Q60 346 64 392 Q72 420 106 424 L110 406 Q90 392 100 354 Z', dam(ao, -.14));
    ve(c, 'M118 284 L116 308 Q128 316 140 308 L138 284 Z', DA, 0); ve(c, 'M104 250 Q102 290 126 298 Q152 292 152 250 Z', DA, 0); ve(c, 'M97 262 Q90 218 128 214 Q166 218 159 262 Q128 246 97 262 Z', '#161a33', 3); ve(c, 'M98 250 Q128 232 158 250 M100 240 Q128 222 156 240 M106 230 Q128 216 150 230', null, 2);
    ve(c, 'M24 432 L232 432 L236 446 L20 446 Z', '#7a2418', 4); ve(c, 'M34 446 Q42 474 30 500 L48 500 Q52 474 50 446 Z M222 446 Q214 474 226 500 L208 500 Q204 474 206 446 Z', '#5a1712', 3); ve(c, 'M50 452 Q128 470 206 452', null, 3);
    ve(c, 'M82 430 Q104 412 128 424 Q152 412 174 430 L170 436 Q150 424 128 434 Q106 424 86 436 Z', '#f0e2bc', 3); ve(c, 'M94 426 L116 424 M140 424 L162 426', null, 2, '#7a4a2a'); ve(c, 'M108 418 Q112 428 120 424 M148 418 Q144 428 136 424', null, 3, DA);
    ve(c, 'M196 432 L198 418 L216 418 L218 432 Z M204 418 L204 404 L210 404 L210 418', '#b98a3a', 2); // đế đèn dầu
    c.globalCompositeOperation = 'source-atop'; const g = c.createRadialGradient(207, 396, 6, 207, 396, 190); g.addColorStop(0, 'rgba(255,190,90,.85)'); g.addColorStop(.35, 'rgba(255,140,60,.42)'); g.addColorStop(1, 'rgba(20,10,60,.28)'); c.fillStyle = g; c.fillRect(0, 0, 256, 512); c.globalCompositeOperation = 'source-over'; // ánh đèn hắt từ bên phải
  }
}

// Đám đông. mauNguoi: danh sách kiểu; ds: [{p, loai, cao, lat, di:[vx,vz], tu, den}]
export function damDong(mauNguoi, ds, { oPx = 256, rieng = false } = {}) { // rieng: không tối đi theo sangDen
  if (Math.min(CO.w, CO.h) > 1200) oPx *= 2; // 4K: vẽ người nét gấp đôi
  const cot = Math.ceil(Math.sqrt(mauNguoi.length * 2)), hang = Math.ceil(mauNguoi.length / cot), cv = document.createElement('canvas'); cv.width = cot * oPx; cv.height = hang * oPx * 2; const c = cv.getContext('2d');
  mauNguoi.forEach((m, i) => { c.save(); c.translate((i % cot) * oPx, Math.floor(i / cot) * oPx * 2); c.scale(oPx / 256, oPx / 256); c.beginPath(); c.rect(0, 0, 256, 512); c.clip(); veNguoi(c, m); c.restore(); });
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tx.premultiplyAlpha = true;
  const n = ds.length, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.attributes = { ...q.attributes }; g.instanceCount = n;
  const a = (k, s, f) => g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(ds.flatMap(f)), s));
  a('aP', 3, (d) => d.p.toArray()); a('aX', 4, (d, i) => [d.loai % cot, Math.floor(d.loai / cot), d.lat ? -1 : 1, d.cao ?? 1.72]); a('aT', 4, (d) => [d.tu ?? 0, d.den ?? 999, d.di?.[0] ?? 0, d.di?.[1] ?? 0]);
  const vs = (bong) => /* glsl */`attribute vec3 aP; attribute vec4 aX,aT; uniform vec2 uO; varying vec2 vUv,vQ; varying float vA,vD,vSd; void main(){ vSd=${rieng ? '1.' : 'sangDen(aP)'}; vQ=position.xy*2.; vec3 p=aP; float ph=aP.x*3.7+aP.z; float v0=length(aT.zw); p.xz+=aT.zw*(uTime-aT.x);
    vA=smoothstep(aT.x,aT.x+1.2,uTime)*(1.-smoothstep(aT.y-1.,aT.y,uTime)); float h=aX.w*512./490.; vec3 z=cameraPosition-p; z.y=0.; z=normalize(z); vec3 x=cross(vec3(0,1,0),z);
    vUv=(vec2(aX.x,uO.y-1.-aX.y)+uv)/uO; if(aX.z<0.) vUv.x=(aX.x+1.-uv.x)/uO.x;
    ${bong ? 'p+=x*position.x*aX.w*.7+z*position.y*aX.w*.34+vec3(0,.02,0);' : 'float nh=step(.01,v0)*abs(sin(uTime*4.2+ph))*.035; float ng=sin(uTime*(v0>.01?4.2:1.1)+ph)*.012; p+=x*(position.x*h*.5+ng*(position.y+.5)*h)+vec3(0,(position.y+.5)*h-.03+nh,0);'}
    vec4 v=viewMatrix*vec4(p,1.); vD=-v.z; gl_Position=projectionMatrix*v; }`;
  const u = { uO: { value: new THREE.Vector2(cot, hang) }, uTx: { value: tx } }, grp = new THREE.Group();
  const b = new THREE.Mesh(g, vatLieu(vs(true), 'varying vec2 vQ; varying float vA; void main(){float r=length(vQ); gl_FragColor=vec4(0.,0.,.02,.55*vA*smoothstep(1.,.2,r));}', u, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const m = new THREE.Mesh(g, vatLieu(vs(false), /* glsl */`uniform sampler2D uTx; varying vec2 vUv,vQ; varying float vA,vD,vSd; void main(){ vec4 k=texture2D(uTx,vUv); float a=k.a; if(a<.02||vA<=0.) discard; vec3 c=k.rgb/max(a,.001);
     if(fbm(vec3(vUv*60.,3.))>vA*1.3) discard; float vang=smoothstep(.12,.35,c.r-c.b)*step(.35,c.r); c*=mix(vec3(.55,.62,.95),vec3(1.12,1.,.92),uAm*.85+.15)*(.82+.3*fbm(vec3(vUv*90.,1.)))+vang*.3; c=min(c,vec3(.8,.78,.82))*mix(.22,1.,vSd); gl_FragColor=vec4(suong(c,vD),a); }`, u, { alphaToCoverage: true }));
  for (const k of [b, m]) { k.frustumCulled = false; grp.add(k); } b.renderOrder = 1; m.renderOrder = 2; return grp;
}
