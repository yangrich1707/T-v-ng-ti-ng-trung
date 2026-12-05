# Công cụ rà soát dữ liệu (CHỈ ĐỌC — không sửa `data/`)

Dùng để tạo lại số liệu trong `docs/ra-soat/`. Chạy trong một thư mục tạm (các script ghi file kết quả `*.json` vào thư mục hiện tại):

```bash
node /đường-dẫn/tools/ra-soat/zh.js        # pinyin so với pinyin-pro, từ loại, nghĩa → zh-out.json
node /đường-dẫn/tools/ra-soat/zhcat.js     # phân loại khác biệt pinyin → zhcat.json
python3 -m venv venv && ./venv/bin/pip install cmudict
node -e 'const w=require("/đường-dẫn/tools/ra-soat/load.js");require("fs").writeFileSync("en.json",JSON.stringify({E:w.EN_WORDS,I:w.IELTS_CORE}))'
./venv/bin/python -I /đường-dẫn/tools/ra-soat/encheck.py   # IPA so với CMUdict → enrep.json, remain.json
```

CMUdict là từ điển phát âm **tiếng Anh Mỹ** (giấy phép BSD) — chỉ dùng để phát hiện chỗ nghi lỗi (phụ âm, trọng âm), không dùng làm đáp án.
