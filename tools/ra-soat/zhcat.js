const o=require(require("path").resolve("zh-out.json"));
const V="aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ";
const syl=s=>s.normalize("NFC").toLowerCase().match(new RegExp(`[^${V}\\s'’]*[${V}]+(?:ng(?![${V}])|n(?![${V}])|r(?![${V}]))?`,"g"))||[];
const toned=x=>/[̀-ͯ]/.test(x.normalize("NFD"));
const res={};
for(const k of ["zh-words","zh-words-79"]){const r=o[k];
 const cat={sandhi:[],neutral:[],other:[]};
 for(const [hz,py,pp] of r.toneMismatch){
  if(/[一不]/.test(hz)){cat.sandhi.push([hz,py,pp]);continue;}
  const a=syl(py),b=syl(pp); let neutral=a.length===b.length;
  if(neutral) for(let i=0;i<a.length;i++) if(a[i]!==b[i]&&toned(a[i])&&toned(b[i])) neutral=false;
  (neutral?cat.neutral:cat.other).push([hz,py,pp]);
 }
 res[k]=cat;
 console.log(`#${k} sandhi:${cat.sandhi.length} neutral:${cat.neutral.length} other:${cat.other.length}`);
 console.log("OTHER:",cat.other.map(x=>x.join("|")).join("; "));
 console.log("NEUTRAL sample:",cat.neutral.slice(0,30).map(x=>x.join("|")).join("; "));
 console.log("SANDHI sample:",cat.sandhi.slice(0,8).map(x=>x.join("|")).join("; "));
 console.log("SYLL:",r.syllMismatch.map(x=>x.join("|")).join("; "));
 console.log("MARK:",JSON.stringify(r.markPlace));
}
require("fs").writeFileSync("zhcat.json",JSON.stringify(res,null,1));
