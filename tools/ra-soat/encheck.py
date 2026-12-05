import json,re,cmudict
d=cmudict.dict();D=json.load(open("en.json"))
CONS={'b':'B','d':'D','f':'F','g':'G','ɡ':'G','h':'HH','k':'K','l':'L','m':'M','n':'N','ŋ':'NG','ɳ':'NG','p':'P','r':'R','s':'S','ʃ':'SH','t':'T','θ':'TH','ð':'DH','v':'V','w':'W','j':'Y','z':'Z','ʒ':'ZH'}
AFF={'dʤ':'JH','tʃ':'CH','ʧ':'CH','dʒ':'JH','ʤ':'JH'}
VOW=set("aeiouæʌəɔɑɛɜɪʊɒ:ː")
def skel_ipa(s):
    s=s.replace("'","").replace("ˈ","").replace("ˌ","").replace(".","").replace("(r)","")
    out=[];i=0
    while i<len(s):
        two=s[i:i+2]
        if two in AFF: out.append(AFF[two]);i+=2;continue
        c=s[i]
        if c in AFF: out.append(AFF[c])
        elif c in CONS: out.append(CONS[c])
        i+=1
    return out
def skel_cmu(ph):
    out=[]
    for k,p in enumerate(ph):
        if p[-1].isdigit(): continue
        if p=='R' and (k+1==len(ph) or not ph[k+1][-1].isdigit()): continue  # non-rhotic
        out.append(p)
    return out
def norm(sk): return [x for x in sk if x not in ('R','HH','Y')]
def syl_ipa(s):
    s=s.replace("ˈ","'")
    # nuclei and stress
    nuc=0;stress=None;invowel=False
    for c in s:
        if c=="'": stress=nuc
        if c in VOW:
            if not invowel: nuc+=1;invowel=True
        else: invowel=False
    return nuc,stress
def stress_cmu(ph):
    v=[p for p in ph if p[-1].isdigit()]
    return len(v),[i for i,p in enumerate(v) if p[-1]=='1']
rep={"broken":[],"cons":[],"stress":[],"nocmu":0,"checked":0}
for src,rows in (("en-words",D["E"]),("ielts",D["I"])):
    for r in rows:
        word,ipa=r[1],r[2]
        if not ipa: continue
        key=word.lower()
        variants=[v.strip() for v in re.split(r"[,;]",ipa) if v.strip()]
        first=variants[0]
        if re.search(r"[A-Za-z]\s+[A-Za-z]",first.replace("Mỹ","")) and " " in first: rep["broken"].append((src,word,ipa))
        if key not in d or " " in key: rep["nocmu"]+=1;continue
        rep["checked"]+=1
        cm=d[key]
        ok=any(norm(skel_ipa(first))==norm(skel_cmu(p)) for p in cm)
        if not ok and not any(norm(skel_ipa(v))==norm(skel_cmu(p)) for v in variants for p in cm):
            rep["cons"].append((src,word,ipa," ".join(cm[0])))
        n,st=syl_ipa(first)
        if st is not None and n>1:
            good=False;comparable=False
            for p in cm:
                m,s1=stress_cmu(p)
                if m==n: comparable=True; good=good or (st in s1)
            if comparable and not good: rep["stress"].append((src,word,ipa," ".join(cm[0])))
json.dump(rep,open("enrep.json","w"),ensure_ascii=False,indent=0)
print({k:(len(v) if isinstance(v,list) else v) for k,v in rep.items()})

def loose(sk):
    s=" ".join(norm(sk))
    s=s.replace("T Y","CH").replace("D Y","JH").replace("ZH","JH").replace("S Y","SH").replace("Z Y","JH")
    return s.split()
def loose_cmu(p):
    out=[];ph=p
    for k,x in enumerate(ph):
        if x=='W' and k>0 and ph[k-1][-1].isdigit() and (k+1<len(ph) and ph[k+1][-1].isdigit()): continue
        out.append(x)
    return loose(skel_cmu(out))
remain=[]
for x in rep["cons"]:
    src,word,ipa,_=x
    cm=d[word.lower()]
    vs=[v.strip() for v in re.split(r"[,;]| - ",ipa) if v.strip()]
    if any(loose(skel_ipa(v))==loose_cmu(p) for v in vs for p in cm): continue
    remain.append(x)
json.dump(remain,open("remain.json","w"),ensure_ascii=False)
print("remain",len(remain))
