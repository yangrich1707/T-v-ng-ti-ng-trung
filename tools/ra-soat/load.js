const fs=require("fs"),vm=require("vm"),R=require("path").join(__dirname,"../../")+"/";
const ctx={window:{}};ctx.globalThis=ctx;vm.createContext(ctx);
for(const f of ["zh-words.js","zh-words-79.js","en-words.js","ielts-core.js","ielts-core-2.js","hsk1.js","hsk2.js","hsk3.js","hsk4.js","hsk5.js"]) vm.runInContext(fs.readFileSync(R+"data/"+f,"utf8"),ctx);
vm.runInContext(fs.readFileSync(R+"vendor/pinyin-pro.js","utf8"),ctx);
module.exports=ctx.window; module.exports.py=ctx.pinyinPro||ctx.window.pinyinPro;
