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
        _, simp, py, defs = m.groups()
        d.setdefault(simp, []).append((py.replace("u:", "v"), defs))
    return d


SKIP = re.compile(r"^(LT:|xem |cũng viết là|biến thể|dạng (cổ|phồn)|viết tắt của|cách viết|như |CL:|Taiwan pr\.)", re.I)


def strip_refs(s):
    s = re.sub(r"(\S+?)\|(\S+?)\[[^\]]+\]", r"\2", s)   # 超級市場|超级市场[chao1 ...] → 超级市场
    s = re.sub(r"\[[^\]]+\]", "", s)                      # bỏ pinyin trong ngoặc vuông
    return s.replace("()", "").strip()


def is_variant(defs):
    return all(SKIP.match(x.strip()) for x in defs.split("/") if x.strip())


def clean_vi_zh(defs, limit=70):
    senses = [x.strip() for x in defs.split("/") if x.strip()]
    keep = [strip_refs(x) for x in senses if not SKIP.match(x)]
    keep = [x for x in keep if x]
    if any(not s.startswith("họ ") for s in keep):
        keep = [s for s in keep if not s.startswith("họ ")]  # bỏ nghĩa "họ ..." (tên họ) nếu còn nghĩa khác
    out = []
    for s in keep:
        s = re.sub(r"\s+", " ", s)
        if len(s) > 48:                       # nghĩa quá dài: cắt ở dấu phẩy / dấu cách gần nhất
            cut = s[:48]
            s = (cut[:cut.rfind(",")] if "," in cut else cut[:cut.rfind(" ")]) + "…"
        if s in out:
            continue
        if out and len("; ".join(out + [s])) > limit:
            break
        out.append(s)
    return "; ".join(out)


VARIANT_EN = re.compile(r"^(old |archaic |ancient )?variant of", re.I)


def build_zh():
    cv = load_cvdict()
    data = json.load(open(P("complete.min.json"), encoding="utf-8"))
    rows, missing = [], []
    for w in data:
        lv = [int(x[1:]) for x in w["l"] if x.startswith("n")]
        if not lv or min(lv) not in ZH_LEVELS:
            continue
        L = min(lv)
        fs = [x for x in w["f"] if x["m"] and not VARIANT_EN.match(x["m"][0])] or w["f"]
        low = [x for x in fs if not x["i"]["n"][:1].isupper()] or fs  # tránh cách đọc dùng làm họ
        readings = []
        for x in low:
            if x["i"]["n"] not in [r["i"]["n"] for r in readings]:
                readings.append(x)
        cands = [(p, d) for p, d in cv.get(w["s"], []) if not is_variant(d)]
        if not cands and w["s"].endswith("儿") and len(w["s"]) > 1:   # 面条儿 → 面条
            cands = [(p + " r5", d) for p, d in cv.get(w["s"][:-1], []) if not is_variant(d)]
        glosses = []
        for x in readings:
            py_num = x["i"]["n"].replace("u:", "v")
            pick = (next((d for p, d in cands if p == py_num), None)
                    or next((d for p, d in cands if p.lower() == py_num.lower()), None))
            if pick is None and w["s"].endswith("儿"):
                base = py_num.rsplit(" ", 1)[0]
                pick = next((d for p, d in cands if p.lower().startswith(base.lower())), None)
            if pick is None and len(readings) == 1 and cands:
                pick = cands[0][1]
            g = clean_vi_zh(pick, 70 if len(readings) == 1 else 40) if pick else ""
            if g and glosses:  # cách đọc phụ: chỉ giữ khi có nghĩa riêng đáng kể
                weak = re.search(r"viết tắt|hình thức kết hợp|^họ ", g) or not (
                    len(x["m"]) >= 2 or "particle" in x["m"][0].lower())
                if weak or len(glosses) >= 3:
                    continue
            if g:
                glosses.append((x, g))
        if not glosses:
            missing.append(w["s"])
            continue
        for x, _ in glosses:  # bỏ ghi chú "erhua variant of ..." và nối âm 儿: wán r → wánr
            x["m"] = [m for m in x["m"] if not m.lower().startswith("erhua variant")] or x["m"]
            x["i"]["y"] = re.sub(r" r$", "r", x["i"]["y"])
        f = glosses[0][0]
        vi = " ‖ ".join(g for _, g in glosses)
        py = " / ".join(x["i"]["y"] for x, _ in glosses)
        en = "; ".join(f["m"][:3]) if len(glosses) == 1 else " ‖ ".join("; ".join(x["m"][:2]) for x, _ in glosses)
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
        d.setdefault(head.strip().lower(), body)
    return d


def parse_envi(body):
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
        elif t.startswith("-") and cur is not None:
            cur[1].append(t.lstrip("- ").strip())
        elif t.startswith("-") and cur is None:
            cur = ["", [t.lstrip("- ").strip()]]
            sections.append(cur)
    return ipa, sections


def clean_sense(s):
    s = re.sub(r"^(\([^)]*\)\s*)+", "", s)        # bỏ nhãn đầu câu: (từ Mỹ,nghĩa Mỹ), (thông tục)...
    s = re.sub(r"\((từ Mỹ|nghĩa Mỹ|thông tục|từ lóng|văn học|thơ ca|từ cổ|nghĩa bóng)[^)]*\)", "", s)
    s = s.replace("()", "")
    s = re.sub(r"\s+", " ", s).strip(" ;,")
    return s


def pick_senses(sections, poss):
    wanted = [lab for p in poss for lab in POS_EN.get(p, [])]
    chosen = [sec for sec in sections if any(sec[0].startswith(w) for w in wanted)] or sections[:1]
    out = []
    for sec in chosen:
        for raw in sec[1]:
            if raw.startswith("("):     # nghĩa chuyên ngành / tiếng lóng: ưu tiên thấp
                continue
            s = clean_sense(raw)
            if not s or s in out or len(s) > 80:
                continue
            if out and len("; ".join(out + [s])) > 70:
                break
            out.append(s)
        if out:
            break
    if not out:  # chỉ còn nghĩa có nhãn: lấy nghĩa đầu tiên sau khi bỏ nhãn
        for sec in chosen:
            for raw in sec[1]:
                s = clean_sense(raw)
                if s:
                    return s[:80]
    return "; ".join(out)


def build_en():
    envi = load_envi()
    freq = {}
    for i, line in enumerate(open(P("en_50k.txt"), encoding="utf-8")):
        w = line.split(" ")[0]
        freq.setdefault(w, i)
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
    for head, w in words.items():
        body = envi.get(head.lower())
        if not body:
            missing.append(head)
            continue
        ipa, secs = parse_envi(body)
        vi = pick_senses(secs, w["pos"])
        if not vi:
            missing.append(head)
            continue
        pos = ", ".join(dict.fromkeys(POS_LABEL.get(p, p) for p in w["pos"]))
        rank = freq.get(head.lower(), 60000 + len(head))
        ipa = ipa.strip("/").split("/")[0].strip()
        rows.append((w["lv"], rank, [w["lv"], head, ipa, pos, vi]))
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
    zh, zmiss = build_zh()
    write_js(os.path.join(OUT, "zh-words.js"), "ZH_WORDS", zh,
             "// Từ vựng HSK 3.0 cấp 1–6, xếp theo cấp rồi theo tần suất (dễ → khó). Tạo bằng tools/build_words.py.\n"
             "// [cấp, chữ Hán, pinyin, nghĩa tiếng Việt, nghĩa tiếng Anh, từ loại]\n"
             "// Nghĩa tiếng Việt: CVDICT (Phong Phan, CC BY-SA 4.0). Cấp HSK, pinyin, nghĩa Anh: complete-hsk-vocabulary (CC-CEDICT).\n")
    en, emiss = build_en()
    write_js(os.path.join(OUT, "en-words.js"), "EN_WORDS", en,
             "// Từ vựng tiếng Anh CEFR A1–B2 (≈ IELTS 6.0), xếp theo cấp rồi theo tần suất (dễ → khó). Tạo bằng tools/build_words.py.\n"
             "// [cấp 1=A1 2=A2 3=B1 4=B2, từ, IPA, từ loại, nghĩa tiếng Việt]\n"
             "// Cấp: CEFR-J Wordlist 1.5 (Tono Laboratory, TUFS). Nghĩa: Từ điển Anh-Việt β (catusf/tudien). Tần suất: FrequencyWords.\n")
    print("zh", len(zh), "missing", len(zmiss), zmiss[:30])
    print("en", len(en), "missing", len(emiss), emiss[:40])
