#!/usr/bin/env python3
"""Kiểm tra chất lượng dữ liệu học (CHỈ ĐỌC — không sửa file nào trong data/).

Cách chạy:  python3 -I tools/audit_data.py <thư-mục-nguồn> > tools/BAO-CAO-DU-LIEU.md
Thư mục nguồn cần complete.min.json (complete-hsk-vocabulary). Không có thì bỏ qua phần đối chiếu HSK.
"""
import json, os, re, sys, unicodedata
from collections import Counter, defaultdict

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SRC = sys.argv[1] if len(sys.argv) > 1 else None
D = lambda n: os.path.join(ROOT, "data", n)


def rows_of(path):
    out = []
    for line in open(path, encoding="utf-8"):
        line = line.strip()
        if line.startswith("[") and line.endswith("],"):
            out.append(json.loads(line[:-1]))
    return out


def norm_py(s):
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z]", "", s.replace("ü", "v"))


def tone_py(s):  # giữ dấu thanh, bỏ cách/hoa
    return re.sub(r"[\s'’·-]", "", s.lower()).replace("u:", "ü")


P = print
P("# Báo cáo kiểm tra dữ liệu\n")
P("Tạo bằng `tools/audit_data.py` (chỉ đọc, không sửa dữ liệu gốc).\n")

# ================================================================ Tiếng Trung
zh = rows_of(D("zh-words.js"))
P("## 1. Tiếng Trung — `data/zh-words.js`\n")
lv = Counter(r[0] for r in zh)
P(f"- Tổng: **{len(zh)}** từ · " + " · ".join(f"HSK{k}: {lv[k]}" for k in sorted(lv)))
dup = [w for w, n in Counter(r[1] for r in zh).items() if n > 1]
P(f"- Từ trùng lặp (cùng chữ Hán xuất hiện ≥2 lần): **{len(dup)}** {dup[:20] if dup else ''}")
empty = [r[1] for r in zh if not r[2] or not r[3]]
P(f"- Thiếu pinyin hoặc nghĩa tiếng Việt: **{len(empty)}** {empty[:20] if empty else ''}")
numpy = [r[1] for r in zh if re.search(r"\d", r[2])]
P(f"- Pinyin còn số (chưa chuyển dấu): **{len(numpy)}** {numpy[:20] if numpy else ''}")
nonhan = [r[1] for r in zh if not re.fullmatch(r"[㐀-鿿豈-﫿…·（）()a-zA-Z]+", r[1])]
P(f"- Mục có ký tự lạ ngoài chữ Hán: **{len(nonhan)}** {nonhan[:20] if nonhan else ''}")
EN_WORDS = re.compile(r"\b(the|of|and|is|are|was|with|for|used|particle|classifier|measure word)\b", re.I)
eng_vi = [f"{r[1]}: {r[3]}" for r in zh if EN_WORDS.search(r[3] or "")]
P(f"- Nghĩa tiếng Việt còn từ tiếng Anh (the, of, used, particle…): **{len(eng_vi)}** {eng_vi[:20] if eng_vi else ''}")

if SRC and os.path.exists(os.path.join(SRC, "complete.min.json")):
    src = json.load(open(os.path.join(SRC, "complete.min.json"), encoding="utf-8"))
    by = {}
    for w in src:
        n = [int(x[1:]) for x in w["l"] if x.startswith("n")]
        by[w["s"]] = (min(n) if n else None, w)
    P("\n### Đối chiếu với danh sách HSK 3.0 (complete-hsk-vocabulary, nhãn `new-1…new-7`)\n")
    notin, wrong_lv, py_bad = [], [], []
    for r in zh:
        e = by.get(r[1])
        if not e or e[0] is None:
            notin.append(r[1]); continue
        if e[0] != r[0]:
            wrong_lv.append(f"{r[1]} (dữ liệu HSK{r[0]}, nguồn HSK{e[0]})")
        forms = {tone_py(f["i"]["y"]) for f in e[1]["f"]}
        mine = [tone_py(p) for p in r[2].split("/")]
        if not any(m in forms or m.rstrip("r") in {f.replace("er", "") for f in forms} for m in mine):
            py_bad.append(f"{r[1]} {r[2]} ↔ nguồn: {' / '.join(f['i']['y'] for f in e[1]['f'])}")
    P(f"- Từ trong dữ liệu nhưng KHÔNG có trong HSK 3.0: **{len(notin)}** {notin[:20] if notin else ''}")
    P(f"- Cấp trong dữ liệu khác cấp HSK 3.0: **{len(wrong_lv)}**")
    for x in wrong_lv[:30]:
        P(f"  - {x}")
    P(f"- Pinyin khác mọi cách đọc trong nguồn: **{len(py_bad)}** (thường là hiệu đính tay có chủ đích trong `tools/zh_fix.tsv`, cần xem lại)")
    for x in py_bad[:40]:
        P(f"  - {x}")
    have = {r[1] for r in zh}
    src_lv = Counter(e[0] for e in by.values() if e[0])
    miss = defaultdict(list)
    for s, (l, _) in by.items():
        if l and l <= 6 and s not in have:
            miss[l].append(s)
    P(f"- Từ HSK 3.0 cấp 1–6 trong nguồn: " + " · ".join(f"HSK{k}: {src_lv[k]}" for k in range(1, 7)) + f" (tổng {sum(src_lv[k] for k in range(1, 7))})")
    P(f"- Từ HSK 1–6 của nguồn CHƯA có trong dữ liệu: **{sum(len(v) for v in miss.values())}** — chủ yếu do CVDICT không có nghĩa tiếng Việt nên bị bỏ qua khi dựng (không tự bịa nghĩa)")
    for k in sorted(miss):
        P(f"  - HSK{k} ({len(miss[k])}): {'、'.join(miss[k][:25])}{' …' if len(miss[k]) > 25 else ''}")
    P(f"- Bậc 7–9 trong nguồn: **{src_lv[7]}** từ")
    if os.path.exists(D("zh-words-79.js")):
        z79 = rows_of(D("zh-words-79.js"))
        dup79 = sorted({r[1] for r in z79} & have)
        P(f"- `data/zh-words-79.js` (mới): **{len(z79)}** từ bậc 7–9, nghĩa tiếng Việt **tự động** từ CVDICT, chưa soát tay; {src_lv[7] - len(z79)} từ bỏ qua vì CVDICT không có nghĩa. Trùng với cấp 1–6: {len(dup79)} {dup79[:10] if dup79 else ''}")
else:
    P("\n_(Không có complete.min.json — bỏ qua đối chiếu HSK.)_")

# ================================================================ Câu
P("\n## 2. Kho câu — `data/hsk1.js … hsk5.js`\n")
sent = []
for n in range(1, 6):
    txt = open(D(f"hsk{n}.js"), encoding="utf-8").read()
    m = re.search(r"\[\s*\[.*\]\s*\]", txt, re.S)
    for line in txt.splitlines():
        line = line.strip().rstrip(",")
        if line.startswith("[") and line.endswith("]"):
            try:
                r = json.loads(line)
                if isinstance(r, list) and len(r) >= 4 and isinstance(r[0], int):
                    sent.append(r)
            except Exception:
                pass
key = lambda s: re.sub(r"[\s*]|\[[^\]]*\]", "", s)
c = Counter(key(r[2]) for r in sent)
dupk = [k for k, v in c.items() if v > 1]
P(f"- Tổng: **{len(sent)}** câu · trùng câu tiếng Trung: **{len(dupk)}** {dupk[:10] if dupk else ''} (ứng dụng mới chỉ giữ một bản)")
P(f"- Thiếu nghĩa Việt / câu Anh: **{sum(1 for r in sent if not r[1] or not r[3])}**")
P(f"- Câu không có từ mới đánh dấu `*` (tiếng Trung): **{sum(1 for r in sent if '*' not in r[2])}** · (tiếng Anh): **{sum(1 for r in sent if '*' not in r[3])}**")
P("- Cấp câu tiếng Anh trong ứng dụng là **ước lượng** từ cấp HSK của câu (không phải CEFR chính thức) — đã ghi rõ “≈” trên giao diện.")

# ================================================================ Tiếng Anh
P("\n## 3. Tiếng Anh — `data/en-words.js`, `data/ielts-core*.js`\n")
en = rows_of(D("en-words.js"))
CE = {1: "A1", 2: "A2", 3: "B1", 4: "B2"}
lv = Counter(r[0] for r in en)
P(f"- `en-words.js`: **{len(en)}** từ · " + " · ".join(f"{CE.get(k, k)}: {lv[k]}" for k in sorted(lv)))
exact = [w for w, n in Counter(r[1] for r in en).items() if n > 1]
P(f"- Trùng y hệt mặt chữ: **{len(exact)}** {exact[:20] if exact else ''}")
ci = defaultdict(list)
for r in en:
    ci[r[1].lower()].append(r[1])
cig = {k: v for k, v in ci.items() if len(v) > 1}
P(f"- Trùng khi bỏ phân biệt hoa/thường: **{len(cig)}** nhóm — " + "; ".join("/".join(v) for v in list(cig.values())[:20]) + " (là từ khác nhau, ứng dụng giữ riêng)")
ws = [r[1] for r in en if r[1] != r[1].strip() or "  " in r[1]]
P(f"- Từ có khoảng trắng thừa: **{len(ws)}** {ws[:10] if ws else ''}")
noipa = [r[1] for r in en if not r[2]]
P(f"- Thiếu IPA: **{len(noipa)}** {noipa[:25] if noipa else ''}")
badipa = [f"{r[1]} {r[2]}" for r in en if r[2] and re.search(r"[A-Z0-9]|[а-я]", r[2])]
P(f"- IPA có ký tự đáng ngờ (chữ hoa/số): **{len(badipa)}** {badipa[:15] if badipa else ''}")
novi = [r[1] for r in en if not r[4]]
P(f"- Thiếu nghĩa tiếng Việt: **{len(novi)}** {novi[:20] if novi else ''}")
html = [r[1] for r in en if re.search(r"<[^>]+>|&\w+;", (r[4] or "") + (r[5] or "") + (r[6] or ""))]
P(f"- Còn thẻ HTML/ký tự mã hóa trong nghĩa/ví dụ: **{len(html)}** {html[:15] if html else ''}")
noex = sum(1 for r in en if not r[5])
P(f"- Không có câu ví dụ: **{noex}** từ")
mis = []
for r in en:
    if r[5]:
        base = r[1].lower().split()[0][:max(3, len(r[1]) - 2)]
        if base not in r[5].lower():
            mis.append(f"{r[1]}: “{r[5][:60]}”")
P(f"- Câu ví dụ không chứa từ (kể cả dạng biến đổi gần): **{len(mis)}**")
for x in mis[:15]:
    P(f"  - {x}")
core = rows_of(D("ielts-core.js")) + rows_of(D("ielts-core-2.js"))
have = {r[1] for r in en}
P(f"- Bộ IELTS cốt lõi: **{len(core)}** mục, trùng mặt chữ với en-words: {sum(1 for r in core if r[1] in have)} (gộp vào cùng từ), chỉ có trong IELTS: {sum(1 for r in core if r[1] not in have)} (cấp “chưa xác định”)")
cdup = [w for w, n in Counter(r[1] for r in core).items() if n > 1]
P(f"- Trùng bên trong bộ IELTS: **{len(cdup)}** {cdup[:10] if cdup else ''}")
P("- C1/C2: **không có** trong dữ liệu (CEFR-J chỉ tới B2). Không tự gán C1/C2.")
