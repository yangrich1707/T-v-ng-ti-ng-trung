const w=require("./load.js"),P=w.py;
const strip=s=>s.normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/ü/g,"v").replace(/[^a-zv]/g,"");
const tonal=s=>s.normalize("NFC").toLowerCase().replace(/[\s'’·\-]/g,"");
const out={};
function run(name,rows){
  const r={n:rows.length,pos:{},emptyPos:0,toneMismatch:[],syllMismatch:[],markPlace:[],longVi:0,viSamples:[],enInVi:[],qmark:[],dupe:0};
  const seen=new Set();
  for(const row of rows){
    const [lv,hz,py,vi,en,pos]=row;
    if(seen.has(hz)) r.dupe++; seen.add(hz);
    r.pos[pos||"(trống)"]=(r.pos[pos||"(trống)"]||0)+1; if(!pos) r.emptyPos++;
    const pp=P.pinyin(hz,{type:"string"}); // context-aware
    const all=P.pinyin(hz,{type:"array",multiple:false});
    if(strip(pp)!==strip(py)) r.syllMismatch.push([hz,py,pp]);
    else if(tonal(pp)!==tonal(py)) r.toneMismatch.push([hz,py,pp]);
    // tone mark placement: syllables
    for(const syl of py.normalize("NFC").split(/[\s'’]+/)){
      const m=syl.match(/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/g); if(m&&m.length>1) r.markPlace.push([hz,py]);
    }
    if(vi.length>120) r.longVi++;
    if(/\b(the|of|and|used|particle|to)\b/i.test(vi)) r.enInVi.push([hz,vi]);
    if(/[?？]{1}$|\?\?/.test(vi)) r.qmark.push([hz,vi]);
  }
  out[name]=r;
  console.log(`== ${name}: ${r.n} từ, trùng ${r.dupe}, POS trống ${r.emptyPos}, khác âm tiết ${r.syllMismatch.length}, chỉ khác thanh ${r.toneMismatch.length}, >1 dấu/âm tiết ${r.markPlace.length}, nghĩa Việt >120 ký tự ${r.longVi}, còn từ Anh ${r.enInVi.length}`);
  console.log("POS:",JSON.stringify(r.pos));
}
run("zh-words",w.ZH_WORDS); run("zh-words-79",w.ZH_WORDS_79);
require("fs").writeFileSync("zh-out.json",JSON.stringify(out,null,1));
