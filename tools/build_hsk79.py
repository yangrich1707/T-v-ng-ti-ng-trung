#!/usr/bin/env python3
"""Dựng data/zh-words-79.js: từ vựng HSK 3.0 bậc 7–9 (một bậc chung theo chuẩn GF0025-2021).

Cách chạy:  python3 -I tools/build_hsk79.py <thư-mục-nguồn>
Thư mục nguồn cần complete.min.json và CVDICT.u8 (xem tools/build_words.py).

Dùng lại đúng quy trình của build_words.py (chọn cách đọc, lấy nghĩa CVDICT, rút gọn nghĩa) nhưng cho bậc 7–9.
KHÁC với cấp 1–6: nghĩa tiếng Việt ở đây là TỰ ĐỘNG từ CVDICT, CHƯA được soát tay (không có trong zh_fix.tsv).
Không ghi đè file dữ liệu nào khác.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_words as bw

bw.ZH_LEVELS = range(7, 8)   # "new-7" = bậc 7–9 trong complete-hsk-vocabulary
if len(sys.argv) > 1:
    bw.SRC = sys.argv[1]

if __name__ == "__main__":
    rows, missing = bw.build_zh()
    for r in rows:
        r[0] = 7
    out = os.path.join(bw.OUT, "zh-words-79.js")
    bw.write_js(out, "ZH_WORDS_79", rows,
                "// Từ vựng HSK 3.0 bậc 7–9 (một bậc chung), xếp theo tần suất. Tạo bằng tools/build_hsk79.py.\n"
                "// [7, chữ Hán, pinyin, nghĩa tiếng Việt, nghĩa tiếng Anh, từ loại]\n"
                "// Cấp HSK, pinyin, nghĩa Anh: complete-hsk-vocabulary (CC-CEDICT). Nghĩa tiếng Việt: CVDICT (Phong Phan, CC BY-SA 4.0) —\n"
                "// TỰ ĐỘNG, CHƯA SOÁT TAY như cấp 1–6. Trang cũ không dùng file này.\n")
    print("hsk7-9", len(rows), "không có nghĩa tiếng Việt (bỏ qua):", len(missing), missing[:30])
