#!/usr/bin/env python3
"""Dựng dữ liệu cho trang Từ vựng (data/zh-words.js, data/en-words.js).

Cách chạy:  python3 -I tools/build_words.py <thư-mục-nguồn>

Thư mục nguồn cần có (tải về một lần):
  complete.min.json        https://github.com/drkameleon/complete-hsk-vocabulary  (cấp HSK 3.0, pinyin, nghĩa Anh)
  CVDICT.u8                https://github.com/ph0ngp/CVDICT  (nghĩa tiếng Việt cho từ tiếng Trung, CC BY-SA 4.0)
  cefrj-vocabulary-profile-1.5.csv   https://github.com/openlanguageprofiles/olp-en-cefrj  (cấp CEFR A1–B2)
  TudienAnhVietBeta.tab    https://github.com/catusf/tudien  (IPA + nghĩa tiếng Việt cho từ tiếng Anh)
  en_50k.txt               https://github.com/hermitdave/FrequencyWords  (tần suất, để xếp dễ → khó)
"""
import csv, json, os, re, sys

SRC = sys.argv[1] if len(sys.argv) > 1 else "."
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")
P = lambda name: os.path.join(SRC, name)

# ---------------------------------------------------------------- Tiếng Trung
ZH_LEVELS = range(1, 7)  # HSK 3.0 cấp 1–6
POS_ZH = {"n": "danh từ", "v": "động từ", "a": "tính từ", "d": "phó từ", "p": "giới từ", "c": "liên từ",
          "r": "đại từ", "m": "số từ", "q": "lượng từ", "u": "trợ từ", "y": "trợ từ ngữ khí", "e": "thán từ",
          "i": "thành ngữ", "l": "cụm từ", "t": "từ chỉ thời gian", "f": "từ chỉ phương hướng",
          "s": "từ chỉ nơi chốn", "nr": "tên riêng", "ns": "địa danh", "nz": "danh từ riêng", "vn": "động từ",
          "an": "tính từ", "ad": "phó từ", "vd": "động từ"}


def load_cvdict():
    d = {}
    for line in open(P("CVDICT.u8"), encoding="utf-8"):
        if line.startswith("#"):
            continue
        m = re.match(r"^(\S+) (\S+) \[([^\]]+)\] /(.*)/\s*$", line)
        if not m:
            continue
        trad, simp, py, defs = m.groups()
        d.setdefault(simp, []).append((py.replace("u:", "v"), defs, trad))
    return d


SKIP = re.compile(r"^(LT:|xem |cũng viết là|cũng đọc là|biến thể|dạng (cổ|phồn)|viết tắt của|cách viết|như |CL:|Taiwan pr\.|"
                  r"dùng trong |tiếng Đài Loan|\(Đài Loan\)|lượng từ: ?\S+$)", re.I)
NOISE = [
    (r"\s*[;,]?\s*(cũng đọc là|cũng viết là|tiếng Đài Loan đọc là|Đài Loan đọc là)\s*\S*", ""),
    (r"\s*[;,]?\s*[Ll]ượng từ: ?[㐀-鿿,、 ]+\)?", ""),
    (r"\(phát âm thông tục\s*\)", ""),
    (r"\s*\(LT: ?[^)]*\)", ""),
    (r"\((hình thức|dạng) (kết hợp|liên kết|ràng buộc)\)\s*", ""),
    (r"\(từ mượn\)\s*", ""),
    (r"\(\s*\)", ""),
]


def strip_refs(s):
    s = re.sub(r"(\S+?)\|(\S+?)\[[^\]]+\]", r"\2", s)   # 超級市場|超级市场[chao1 ...] → 超级市场
    s = re.sub(r"\[[^\]]+\]", "", s)                      # bỏ pinyin trong ngoặc vuông
    for a, b in NOISE:
        s = re.sub(a, b, s)
    if s.count("(") != s.count(")"):                      # ngoặc lẻ: "đường 条)" → "đường"
        s = re.sub(r"\s*\S*[()]\S*", "", s) if s.count("(") + s.count(")") == 1 else s
    return s.replace("()", "").strip(" ;,")


def is_variant(defs):
    return all(SKIP.match(x.strip()) for x in defs.split("/") if x.strip())


JUNK = re.compile(r"\((văn học|cổ|cũ|văn cổ|thông tục|tiếng lóng|phương ngữ|tiếng địa phương|nghĩa bóng|từ Mỹ|nghĩa Mỹ|từ cổ|hiếm)\)|\.\.\.|…", re.I)


def shorten(vi, limit=30):
    """Rút gọn nghĩa tự động: tối đa 2 nghĩa, mỗi nghĩa tối đa 3 từ đồng nghĩa, bỏ nghĩa cổ/lóng."""
    out_r = []
    for part in vi.split(" ‖ "):
        senses = [x.strip() for x in part.split(";") if x.strip()]
        good = [x for x in senses if not JUNK.search(x)] or senses[:1]
        keep = []
        for sn in good:
            items = [i.strip() for i in re.split(r",(?![^(]*\))", sn) if i.strip()]
            sn = ", ".join(dict.fromkeys(items[:3]))
            if sn.count("(") != sn.count(")"):
                sn = re.sub(r"\s*\(.*$", "", sn).strip() or sn
            if len(sn) > 40:   # nghĩa giải thích dài: bỏ phần trong ngoặc
                sn = re.sub(r"\s*\([^)]*\)", "", sn).strip() or sn
            if keep and (len("; ".join(keep + [sn])) > limit or len(keep) >= 2):
                break
            if sn not in keep:
                keep.append(sn)
        out_r.append("; ".join(keep))
    return " ‖ ".join(out_r)


def clean_vi_zh(defs, limit=70):
    senses = [x.strip() for x in defs.split("/") if x.strip()]
    keep = [strip_refs(x) for x in senses if not SKIP.match(x.strip())]
    keep = [x for x in keep if x and not SKIP.match(x)]
    if any(not s.startswith("họ ") for s in keep):
        keep = [s for s in keep if not s.startswith("họ ")]  # bỏ nghĩa "họ ..." (tên họ) nếu còn nghĩa khác
    out = []
    for s in keep:
        s = re.sub(r"\s+", " ", s)
        if len(s) > 60 and out:          # nghĩa phụ quá dài: bỏ, không cắt cụt giữa chừng
            continue
        if s in out:
            continue
        if out and len("; ".join(out + [s])) > limit:
            break
        out.append(s)
    return "; ".join(out)


TONES = {"a": "āáǎà", "e": "ēéěè", "i": "īíǐì", "o": "ōóǒò", "u": "ūúǔù", "ü": "ǖǘǚǜ"}


def fix_numbered(py):
    """Sửa pinyin còn số (vd 'xiàohuar5', 'yǒukòngr5') thành dạng có dấu, tách âm tiết bằng dấu cách."""
    if not re.search(r"\d", py):
        return py
    py = re.sub(r"r5$", "r", py)
    def one(m):
        syl, t = m.group(1), int(m.group(2))
        if t == 5 or t == 0:
            return syl
        for v in ("a", "e", "ou"):
            if v in syl:
                i = syl.index(v)
                return syl[:i] + TONES[v[0]][t - 1] + syl[i + 1:]
        for i in range(len(syl) - 1, -1, -1):
            if syl[i] in TONES:
                return syl[:i] + TONES[syl[i]][t - 1] + syl[i + 1:]
        return syl
    return re.sub(r"([a-zü]+)(\d)", one, py).strip()


VARIANT_EN = re.compile(r"^(old |archaic |ancient |erhua )?variant of|^used in |^surname |^see |^\(archaic\)|^\(old\)|"
                        r"^Taiwan pr\.|^\(Tw\)|^\(literary\) (variant|same as)", re.I)
WEAK_EN = re.compile(r"archaic|literary|dialect|classical|old\)|bound form|loanword|onomat|Taiwan", re.I)


def load_fix(name):
    """Bảng hiệu đính tay: chữ<TAB>pinyin chính<TAB>nghĩa tiếng Việt (để trống cột = giữ bản tự động)."""
    fix = {}
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), name)
    if os.path.exists(path):
        for line in open(path, encoding="utf-8"):
            line = line.rstrip("\n")
            if not line.strip() or line.startswith("#"):
                continue
            parts = (line.split("\t") + ["", "", "", ""])[:4]
            old = fix.get(parts[0], ["", "", ""])
            fix[parts[0]] = [n or o for n, o in zip(parts[1:], old)]   # dòng sau chỉ ghi đè các cột có nội dung
    return fix


def form_score(x):
    ms = [m for m in x["m"] if not VARIANT_EN.match(m)]
    n = sum(len(m.split(";")) for m in ms)
    weak = sum(1 for m in ms if WEAK_EN.search(m))
    part = 3 if any("particle" in m.lower() or "classifier" in m.lower() for m in ms) else 0
    return n - weak * 1.5 + part


def build_zh():
    cv = load_cvdict()
    fix = load_fix("zh_fix.tsv")
    data = json.load(open(P("complete.min.json"), encoding="utf-8"))
    rows, missing = [], []
    for w in data:
        lv = [int(x[1:]) for x in w["l"] if x.startswith("n")]
        if not lv or min(lv) not in ZH_LEVELS:
            continue
        L = min(lv)
        fs = [x for x in w["f"] if x["m"] and not all(VARIANT_EN.match(m) for m in x["m"])]
        fs = [x for x in fs if not x["i"]["n"][:1].isupper()] or fs or w["f"]  # tránh cách đọc dùng làm họ
        # gộp theo cách đọc, mỗi cách đọc giữ dạng chữ (phồn thể) có nhiều nghĩa nhất
        by_py = {}
        for x in fs:
            k = x["i"]["n"].lower()
            if k not in by_py or form_score(x) > form_score(by_py[k]):
                by_py[k] = x
        readings = sorted(by_py.values(), key=form_score, reverse=True)
        f_fix = fix.get(w["s"])
        force_py = f_fix[0][1:] if f_fix and f_fix[0].startswith("=") else ""
        if f_fix and f_fix[0] and not force_py:  # cách đọc chính do hiệu đính tay chỉ định
            want = [p.strip() for p in f_fix[0].split("/")]
            norm = lambda y: y.replace(" ", "").lower()
            if not any(norm(p) == norm(x["i"]["y"]) for p in want for x in readings):
                print("  ! zh_fix: không khớp cách đọc", w["s"], f_fix[0], [x["i"]["y"] for x in readings])
            readings.sort(key=lambda x: (want.index(next(p for p in want if norm(p) == norm(x["i"]["y"])))
                                         if any(norm(p) == norm(x["i"]["y"]) for p in want) else 99))
        cands = [(p, d, t) for p, d, t in cv.get(w["s"], []) if not is_variant(d)]
        if not cands and w["s"].endswith("儿") and len(w["s"]) > 1:   # 面条儿 → 面条
            cands = [(p + " r5", d, t) for p, d, t in cv.get(w["s"][:-1], []) if not is_variant(d)]
        glosses = []
        for x in readings:
            py_num = x["i"]["n"].replace("u:", "v")
            same = ([(p, d, t) for p, d, t in cands if p == py_num]
                    or [(p, d, t) for p, d, t in cands if p.lower() == py_num.lower() and not d.startswith("họ ")])
            pick = (next((d for p, d, t in same if t == x["t"]), None) or next((d for p, d, t in same), None))
            if pick is None and w["s"].endswith("儿"):
                base = py_num.rsplit(" ", 1)[0]
                pick = next((d for p, d, t in cands if p.lower().startswith(base.lower())), None)
            if pick is None and len(readings) == 1 and cands:
                pick = cands[0][1]
            g = clean_vi_zh(pick, 56) if pick else ""
            if g and glosses:  # cách đọc phụ: chỉ giữ khi thật sự thông dụng
                if form_score(x) < 4 or WEAK_EN.search(" ".join(x["m"][:2])) or len(glosses) >= 2 or re.search(r"viết tắt|hình thức kết hợp|^họ ", g):
                    continue
                g = clean_vi_zh(pick, 36)
            if g:
                glosses.append((x, g))
        if not glosses and f_fix and f_fix[1]:      # từ điển không có: dùng nghĩa hiệu đính tay
            x0 = dict(w["f"][0]); x0["i"] = dict(x0["i"]); x0["m"] = [f_fix[2] or ""]
            glosses = [(x0, f_fix[1])]
        if not glosses:
            missing.append(w["s"])
            continue
        for x, _ in glosses:  # bỏ ghi chú "erhua variant of ..." và nối âm 儿: wán r → wánr
            x["m"] = [m for m in x["m"] if not VARIANT_EN.match(m)] or x["m"]
            x["i"]["y"] = re.sub(r" r$", "r", x["i"]["y"])
        f = glosses[0][0]
        if f_fix and f_fix[0] and "/" not in f_fix[0]:
            glosses = glosses[:1]       # hiệu đính chỉ ghi một cách đọc → chỉ hiện cách đọc đó
        vi = shorten(" ‖ ".join(g for _, g in glosses), 30 if len(glosses) == 1 else 22)
        if force_py:
            glosses = glosses[:1]
            glosses[0][0]["i"]["y"] = force_py
        py = " / ".join(fix_numbered(x["i"]["y"]).replace("u:", "ü") for x, _ in glosses)
        if f_fix and "/" in f_fix[0]:
            py = f_fix[0]                # hai cách đọc do hiệu đính chỉ định
        en = "; ".join(f["m"][:3]) if len(glosses) == 1 else " ‖ ".join("; ".join(x["m"][:2]) for x, _ in glosses)
        if not (f_fix and len(f_fix) > 2 and f_fix[2]):   # nghĩa tiếng Anh phụ: gọn, tối đa ~45 ký tự
            parts = []
            for p_ in re.split(r"\s*‖\s*", en):
                items = [re.sub(r"\s*\((used|of|esp|lit|fig|coll|literary|old)[^)]*\)", "", i).strip() for i in p_.split(";")]
                items = [i for i in items if i]
                keep = []
                for i in items:
                    if keep and len("; ".join(keep + [i])) > 45:
                        break
                    keep.append(i)
                parts.append("; ".join(keep[:3]))
            en = " ‖ ".join(parts)
        if f_fix and f_fix[1]:
            vi = f_fix[1]
        if f_fix and len(f_fix) > 2 and f_fix[2]:
            en = f_fix[2]
        ps = [p for p in w.get("p", []) if p in POS_ZH]
        ps = [p for p in ps if p not in ("nr", "ns", "nz")] or ps
        pos = POS_ZH[ps[0]] if ps else ""
        rows.append((L, w.get("q", 99999), [L, w["s"], py, vi, en, pos]))
    rows.sort(key=lambda r: (r[0], r[1]))
    return [r[2] for r in rows], missing


# ---------------------------------------------------------------- Tiếng Anh
CEFR = {"A1": 1, "A2": 2, "B1": 3, "B2": 4}
POS_EN = {"noun": ["danh từ"], "verb": ["động từ", "ngoại động từ", "nội động từ"], "adjective": ["tính từ"],
          "adverb": ["phó từ"], "preposition": ["giới từ"], "conjunction": ["liên từ"], "pronoun": ["đại từ"],
          "determiner": ["từ hạn định", "tính từ", "mạo từ"], "interjection": ["thán từ"], "number": ["số từ", "tính từ", "danh từ"]}
POS_LABEL = {"noun": "danh từ", "verb": "động từ", "adjective": "tính từ", "adverb": "phó từ", "preposition": "giới từ",
             "conjunction": "liên từ", "pronoun": "đại từ", "determiner": "từ hạn định", "interjection": "thán từ",
             "number": "số từ", "be-verb": "động từ", "do-verb": "động từ", "have-verb": "động từ", "modal auxiliary": "động từ khuyết thiếu",
             "infinitive-to": "giới từ"}


def load_envi():
    d = {}
    for line in open(P("TudienAnhVietBeta.tab"), encoding="utf-8"):
        if "\t" not in line:
            continue
        head, body = line.rstrip("\n").split("\t", 1)
        k = head.strip().lower()
        # Một từ có thể có nhiều mục (mục rút gọn từ từ điển chuyên ngành): giữ mục đầy đủ nhất
        if len(body) > len(d.get(k, "")):
            d[k] = body
    return d


def parse_envi(body):
    """Trả về (ipa, sections); section = [nhãn từ loại, [[nghĩa, [ví dụ...]], ...]]."""
    parts = body.split("<br>")
    ipa = ""
    if parts and parts[0].strip().startswith("/"):
        ipa = parts[0].strip()
        parts = parts[1:]
    sections, cur = [], None
    for p in parts:
        t = p.strip()
        if t.startswith("*"):
            cur = [t.lstrip("* ").strip(), []]
            sections.append(cur)
        elif t.startswith("-"):
            if cur is None:
                cur = ["", []]
                sections.append(cur)
            cur[1].append([t.lstrip("- ").strip(), []])
        elif t.startswith("▫") and cur is not None and cur[1]:
            cur[1][-1][1].append(t.lstrip("▫ ").strip())
    return ipa, sections


VI_CHARS = re.compile(r"[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]", re.I)
EN_SET = set()     # 5000 từ tiếng Anh thông dụng nhất
VI_PLAIN = set()   # chữ tiếng Việt không dấu, lấy từ phần nghĩa của từ điển


def split_example(line, head):
    """'to found a new city xây dựng một thành phố mới' → ('to found a new city', 'xây dựng một thành phố mới')."""
    toks = line.split()
    i = next((k for k, t in enumerate(toks) if VI_CHARS.search(t)), None)
    if not i:
        return None
    while i > 1 and toks[i - 1].strip(",.!?").lower() in VI_PLAIN and toks[i - 1].strip(",.!?").lower() not in EN_SET:
        i -= 1  # lùi qua chữ tiếng Việt không dấu ("hy sinh cho", "sai lầm"...)
    en, vi = " ".join(toks[:i]).strip(" ;,"), " ".join(toks[i:]).strip(" ;,")
    stem = head.lower()[:max(3, len(head) - 2)]
    if not en or not vi or stem not in en.lower() or len(en) > 90 or "(" in en[:1]:
        return None
    return en, vi


def clean_sense(s):
    s = re.sub(r"^(\([^)]*\)\s*)+", "", s)        # bỏ nhãn đầu câu: (từ Mỹ,nghĩa Mỹ), (thông tục)...
    s = re.sub(r"\((từ Mỹ|nghĩa Mỹ|thông tục|từ lóng|văn học|thơ ca|từ cổ|nghĩa bóng)[^)]*\)", "", s)
    s = re.sub(r"<[^>]*>", "", s)                 # <bóng>, <nghĩa bóng>...
    s = re.sub(r"\((nhiếp ảnh|quân sự|hàng hải|hàng không|kỹ thuật|[^()]{0,18} học|thể dục,thể thao|pháp lý|thương nghiệp|"
               r"kinh tế|rađiô|từ hiếm[^)]*|Ê-cốt|tiếng địa phương|nghĩa xấu|nghĩa đen|đùa cợt|mỉa mai|khinh[^)]*|"
               r"sân khấu|ngành in|ngành mỏ|săn bắn|đánh bài|tôn giáo|thần thoại[^)]*|điện ảnh|điện|toán|y)\)", "", s)
    s = s.replace("bộm", "").replace("()", "")
    s = re.sub(r"\s+", " ", s).strip(" ;,")
    return s


PIVOT = {}


def build_pivot(cv):
    """Từ HSK (CC-CEDICT, có tần suất) → nghĩa tiếng Anh chính xác → nghĩa tiếng Việt (CVDICT).
    Dùng để biết nghĩa nào của một từ tiếng Anh là nghĩa phổ biến (vd bank → 银行 → ngân hàng)."""
    data = json.load(open(P("complete.min.json"), encoding="utf-8"))
    for w in sorted(data, key=lambda x: x.get("q", 99999)):
        for f in w["f"]:
            if f["i"]["n"][:1].isupper():
                continue
            vis = [d for p, d, *_ in cv.get(w["s"], []) if p == f["i"]["n"] and not is_variant(d)]
            if not vis:
                continue
            first_vi = [strip_refs(x.strip()) for x in vis[0].split("/") if x.strip() and not SKIP.match(x.strip())]
            for m in f["m"][:4]:
                m = m.lower().strip()
                m = re.sub(r"^to ", "", m)
                if re.fullmatch(r"[a-z][a-z' -]*", m):
                    PIVOT.setdefault(m, [])
                    if len(PIVOT[m]) < 4:
                        PIVOT[m].append([v for v in first_vi[:3] if v])


def pivot_hits(text, head):
    """Số cụm nghĩa tiếng Việt (lấy qua tiếng Trung) xuất hiện trong text; trọng số cao cho từ phổ biến hơn."""
    score = 0
    for rank, vis in enumerate(PIVOT.get(head.lower(), [])):
        for v in vis:
            for part in re.split(r"[;,]", v):
                part = part.strip().lower()
                if len(part) >= 3 and part in text.lower():
                    score += 4 - rank
                    break
    return score


def section_score(sec):
    # khối nghĩa phổ biến thường có nhiều nghĩa và có câu ví dụ; khối nghĩa hiếm (từ đồng hình) thì ít
    return len(sec[1]) + 2 * sum(len(x[1]) for x in sec[1])


def usable(raw):
    return not raw.startswith("(") and "bộm" not in raw


def pick_senses(sections, poss, head):
    """Trả về (nghĩa tiếng Việt, (ví dụ tiếng Anh, nghĩa ví dụ)).
    Mỗi từ loại lấy khối nghĩa tốt nhất (từ đồng hình như "found": khối có ví dụ thắng khối nghĩa hiếm),
    rồi ghép nghĩa chính của từng từ loại (vd "kind": tử tế + loại)."""
    groups = []
    for p in poss:
        labs = POS_EN.get(p, [])
        secs = [sec for sec in sections if any(sec[0].startswith(l) for l in labs) and sec not in [g for g in groups]]
        if secs:
            best = max(secs, key=lambda sec: (pivot_hits(" ".join(x[0] for x in sec[1]), head), section_score(sec)))
            if best not in groups:
                groups.append(best)
    if not groups:
        groups = sorted(sections, key=section_score, reverse=True)[:1]
    per = 3 if len(groups) == 1 else (2 if len(groups) == 2 else 1)
    out = []
    if PIVOT.get(head.lower()):  # từ loại có nghĩa khớp tín hiệu đứng trước
        groups.sort(key=lambda sec: -pivot_hits(" ".join(x[0] for x in sec[1]), head))
    for sec in groups:
        n = 0
        senses = sorted(sec[1], key=lambda x: -pivot_hits(x[0], head))
        for raw, _ in senses:
            if not usable(raw):
                continue
            s = clean_sense(raw)
            if not s or s in out or len(s) > 70:
                continue
            if out and len("; ".join(out + [s])) > 80:
                break
            out.append(s); n += 1
            if n >= per:
                break
    if not out:  # chỉ còn nghĩa có nhãn: lấy nghĩa đầu tiên sau khi bỏ nhãn
        for sec in groups:
            for raw, _ in sec[1]:
                s = clean_sense(raw.replace("bộm", ""))
                if s:
                    out = [s[:80]]
                    break
            if out:
                break
    # Ví dụ: ưu tiên nghĩa phổ biến nhất (đã xếp theo tín hiệu), câu chứa đúng từ, dài 3–12 chữ
    form = re.compile(r"\b" + re.escape(head.lower()) + r"(s|es|d|ed|ing)?\b")
    cands = []
    for gi, sec in enumerate(groups):
        for si, (raw, exs) in enumerate(sorted(sec[1], key=lambda x: -pivot_hits(x[0], head))):
            for e in exs:
                sp = split_example(e, head)
                if not sp or not form.search(sp[0].lower()) or ";" in sp[0]:
                    continue
                n = len(sp[0].split())
                cands.append((gi * 10 + si + (0 if 3 <= n <= 12 else 5), sp))
    # Ví dụ phải minh họa đúng nghĩa đang hiển thị: bản dịch có chung ít nhất một cụm 2 chữ với phần nghĩa
    shown = " ".join(out).lower()
    def overlaps(vi):
        w = re.findall(r"\w+", vi.lower())
        return any(f"{a} {b}" in shown for a, b in zip(w, w[1:])) or any(len(x) >= 4 and x in shown.split() for x in w)
    cands = [c for c in cands if overlaps(c[1][1]) and not re.search(r"\d", c[1][1])]
    ex = min(cands, key=lambda c: c[0])[1] if cands else None
    # Từ điển cũ thiếu nghĩa hiện đại (vd pollution → chỉ có "sự làm ô uế"): chèn nghĩa phổ biến lấy qua tiếng Trung
    piv = PIVOT.get(head.lower())
    if piv and piv[0] and pivot_hits(" ".join(out), head) == 0:
        first = piv[0][0].split(";")[0].strip()
        if first and len(first) <= 40:
            out.insert(0, first)
            while len("; ".join(out)) > 80 and len(out) > 1:
                out.pop()
    return "; ".join(out), (ex or ("", ""))


def load_sentence_examples():
    """Từ mới tiếng Anh (dấu *) trong bộ câu Luyện câu → (câu tiếng Anh, câu tiếng Việt)."""
    out = {}
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")
    for i in range(1, 6):
        for line in open(os.path.join(root, f"hsk{i}.js"), encoding="utf-8"):
            if not line.startswith("["):
                continue
            lv, vi, zh, en = json.loads(line.rstrip().rstrip(","))
            target = next((t[1:] for t in en.split() if t.startswith("*")), "").lower()
            sent = re.sub(r" ([,.!?;:])", r"\1", en.replace("*", ""))
            out.setdefault(target, (sent, vi))
    return out


# Ghi đè nghĩa cho một số từ rất thông dụng mà từ điển cũ xếp nghĩa chưa hợp lý cho người học
OVERRIDE_VI = {
    "pollution": "sự ô nhiễm; chất gây ô nhiễm",
    "table": "cái bàn; bảng, bảng biểu",
    "light": "ánh sáng; đèn; nhẹ; sáng (màu)",
    "present": "món quà; hiện tại; có mặt; trình bày, giới thiệu",
    "kind": "loại, kiểu; tử tế, tốt bụng",
    "book": "quyển sách; đặt (vé, phòng, chỗ)",
    "bank": "ngân hàng; bờ (sông, hồ)",
    "like": "thích; giống như",
    "close": "đóng; gần; thân thiết",
    "fine": "khỏe, ổn; tốt, đẹp (trời); tiền phạt; phạt tiền",
    "mean": "có nghĩa là; định, có ý; keo kiệt, xấu tính",
    "left": "bên trái; còn lại (quá khứ của leave)",
    "post": "bưu điện, thư từ; bài đăng; chức vụ; đăng (bài)",
    "state": "tình trạng, trạng thái; nhà nước, bang; phát biểu, nói rõ",
    "issue": "vấn đề; số (báo, tạp chí); phát hành, cấp",
    "career": "sự nghiệp; nghề nghiệp",
    "challenge": "thử thách, thách thức; thách thức (ai)",
    "economy": "nền kinh tế; sự tiết kiệm",
    "match": "trận đấu; que diêm; hợp với, phù hợp",
    "watch": "đồng hồ đeo tay; xem, theo dõi",
    "point": "điểm; ý chính; chỉ, chỉ vào",
    "order": "thứ tự; đơn đặt hàng; gọi món; ra lệnh",
    "spring": "mùa xuân; suối; lò xo; nhảy lên",
    "ring": "cái nhẫn; vòng tròn; reo, rung (chuông); gọi điện",
    "play": "chơi; chơi (nhạc cụ, thể thao); vở kịch",
    "run": "chạy; điều hành, quản lý",
    "change": "thay đổi; sự thay đổi; tiền thừa, tiền lẻ",
    "date": "ngày tháng; cuộc hẹn hò",
}


def vi_overlap(sentence_vi, sense):
    """Mức trùng giữa câu dịch và một nghĩa: số cụm 2 chữ chung; nghĩa chỉ có 1 chữ thì xét nguyên chữ."""
    sw = re.findall(r"\w+", sentence_vi.lower())
    sense = sense.lower()
    score = sum(1 for a, b in zip(sw, sw[1:]) if f"{a} {b}" in sense)
    first = re.split(r"[;,(]", sense)[0].strip()
    if not score and first and " " not in first and first in sw:
        score = 1
    return score


def align_example(secs, out, ex_en, ex_vi):
    """Bảo đảm nghĩa hiển thị và câu ví dụ là CÙNG MỘT NGHĨA.
    Câu dùng nghĩa khác (vd master: nghĩa 'chủ nhân', câu 'nắm vững') → đưa nghĩa của câu lên đầu;
    không tìm được nghĩa khớp → bỏ câu ví dụ."""
    if not ex_en:
        return out, ex_en, ex_vi
    if any(vi_overlap(ex_vi, o) for o in out):
        return out, ex_en, ex_vi
    best, best_score = None, 0
    for sec in secs:
        for raw, _ in sec[1]:
            if not usable(raw):
                continue
            c = clean_sense(raw)
            sc = vi_overlap(ex_vi, c)
            if c and len(c) <= 70 and sc > best_score:
                best, best_score = c, sc
    if not best:
        return out, "", ""
    new = [best] + [o for o in out if o != best]
    while len("; ".join(new)) > 80 and len(new) > 1:
        new.pop()
    return new, ex_en, ex_vi


def build_en():
    envi = load_envi()
    freq = {}
    for i, line in enumerate(open(P("en_50k.txt"), encoding="utf-8")):
        w = line.split(" ")[0]
        freq.setdefault(w, i)
        if i < 5000:
            EN_SET.add(w)
    # Dạng biến đổi của từ khác (found ← find, left ← leave): không mượn câu ví dụ theo mặt chữ
    other_form = set()
    for line in open(P("inflection-eng.tab"), encoding="utf-8"):
        if "\t" in line:
            lemma, forms = line.rstrip("\n").split("\t", 1)
            for f in forms.split("|"):
                if f != lemma:
                    other_form.add(f.lower())
    for body in envi.values():
        for part in body.split("<br>"):
            t = part.strip()
            if t.startswith("-"):
                for tok in re.findall(r"[a-zA-Z]+", t):
                    VI_PLAIN.add(tok.lower())
    sent_ex = load_sentence_examples()
    build_pivot(load_cvdict())
    words = {}
    for r in csv.DictReader(open(P("cefrj-vocabulary-profile-1.5.csv"), encoding="utf-8")):
        if r["CEFR"] not in CEFR:
            continue
        head = r["headword"].split("/")[0].strip()
        if not re.fullmatch(r"[A-Za-z][A-Za-z' -]*", head):
            continue
        w = words.setdefault(head, {"lv": 9, "pos": []})
        w["lv"] = min(w["lv"], CEFR[r["CEFR"]])
        if r["pos"] not in w["pos"]:
            w["pos"].append(r["pos"])
    rows, missing = [], []
    fix = load_fix("en_fix.tsv")
    for head, w in words.items():
        body = envi.get(head.lower())
        f = fix.get(head)
        if f and f[0] == "-":           # dạng chia của động từ khác: không đưa vào bộ từ
            continue
        if not body and f and f[0]:     # từ điển không có: dùng nghĩa hiệu đính tay, không có IPA
            body = ""
        if body is None:
            missing.append(head)
            continue
        ipa, secs = parse_envi(body) if body else ("", [])
        if f and f[0]:                  # nghĩa hiệu đính tay: ví dụ phải khớp đúng nghĩa này
            vi, (ex_en, ex_vi) = pick_senses(secs, w["pos"], head)
            if f[1]:
                ex_en, ex_vi = f[1], f[2]
            elif not head[0].isupper() and head.lower() not in other_form and head.lower() in sent_ex:
                ex_en, ex_vi = sent_ex[head.lower()]
            elif not (ex_en and vi_overlap(ex_vi, f[0]) and re.match(r"^[A-Z].*[.?!]$", ex_en)
                      and head.lower()[:max(3, len(head) - 2)] in ex_en.lower()):
                ex_en, ex_vi = "", ""
            pos = ", ".join(dict.fromkeys(POS_LABEL.get(p, p) for p in w["pos"]))
            rank = freq.get(head.lower(), 60000 + len(head))
            ipa = ipa.strip("/").split("/")[0].strip()
            rows.append((w["lv"], rank, [w["lv"], head, ipa, pos, f[0], ex_en, ex_vi]))
            continue
        vi, (ex_en, ex_vi) = pick_senses(secs, w["pos"], head)
        dict_ex = (ex_en, ex_vi)
        out = vi.split("; ") if vi else []
        if head.lower() in OVERRIDE_VI:   # nghĩa ghi đè tay: dùng làm chuẩn để căn ví dụ
            out = [OVERRIDE_VI[head.lower()]]
            if not (ex_en and vi_overlap(ex_vi, out[0])):
                ex_en, ex_vi = "", ""
        if head.lower() not in other_form and head.lower() in sent_ex:   # câu hiện đại của bộ Luyện câu: ưu tiên
            s_en, s_vi = sent_ex[head.lower()]
            if head.lower() in OVERRIDE_VI:
                out2 = out if vi_overlap(s_vi, out[0]) else out
                s_en, s_vi = (s_en, s_vi) if vi_overlap(s_vi, out[0]) else ("", "")
            else:
                out2, s_en, s_vi = align_example(secs, out, s_en, s_vi)
            if s_en:
                out, ex_en, ex_vi = out2, s_en, s_vi
        vi = shorten("; ".join(out))
        if ex_en and not any(vi_overlap(ex_vi, o) for o in out):   # luật cuối: ví dụ phải cùng nghĩa với phần nghĩa
            ex_en, ex_vi = "", ""
        if not vi:
            missing.append(head)
            continue
        pos = ", ".join(dict.fromkeys(POS_LABEL.get(p, p) for p in w["pos"]))
        rank = freq.get(head.lower(), 60000 + len(head))
        ipa = ipa.strip("/").split("/")[0].strip()
        rows.append((w["lv"], rank, [w["lv"], head, ipa, pos, vi, ex_en, ex_vi]))
    rows.sort(key=lambda r: (r[0], r[1]))
    return [r[2] for r in rows], missing


def write_js(path, var, rows, header):
    with open(path, "w", encoding="utf-8") as f:
        f.write(header)
        f.write(f"window.{var} = [\n")
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + ",\n")
        f.write("];\n")


if __name__ == "__main__":
    ONLY = sys.argv[2] if len(sys.argv) > 2 else "all"
    zh, zmiss = build_zh()
    write_js(os.path.join(OUT, "zh-words.js"), "ZH_WORDS", zh,
             "// Từ vựng HSK 3.0 cấp 1–6, xếp theo cấp rồi theo tần suất (dễ → khó). Tạo bằng tools/build_words.py.\n"
             "// [cấp, chữ Hán, pinyin, nghĩa tiếng Việt, nghĩa tiếng Anh, từ loại]\n"
             "// Nghĩa tiếng Việt: CVDICT (Phong Phan, CC BY-SA 4.0). Cấp HSK, pinyin, nghĩa Anh: complete-hsk-vocabulary (CC-CEDICT).\n")
    en, emiss = build_en()
    write_js(os.path.join(OUT, "en-words.js"), "EN_WORDS", en,
             "// Từ vựng tiếng Anh CEFR A1–B2 (≈ IELTS 6.0), xếp theo cấp rồi theo tần suất (dễ → khó). Tạo bằng tools/build_words.py.\n"
             "// [cấp 1=A1 2=A2 3=B1 4=B2, từ, IPA, từ loại, nghĩa tiếng Việt, câu ví dụ tiếng Anh, nghĩa câu ví dụ]\n"
             "// Cấp: CEFR-J Wordlist 1.5 (Tono Laboratory, TUFS). Nghĩa: Từ điển Anh-Việt β (catusf/tudien). Tần suất: FrequencyWords.\n")
    print("zh", len(zh), "missing", len(zmiss), zmiss[:30])
    print("en", len(en), "missing", len(emiss), emiss[:40])
