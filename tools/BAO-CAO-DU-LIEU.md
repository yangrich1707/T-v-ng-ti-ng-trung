# Báo cáo kiểm tra dữ liệu

Tạo bằng `tools/audit_data.py` (chỉ đọc, không sửa dữ liệu gốc).

## 1. Tiếng Trung — `data/zh-words.js`

- Tổng: **5363** từ · HSK1: 506 · HSK2: 750 · HSK3: 953 · HSK4: 972 · HSK5: 1059 · HSK6: 1123
- Từ trùng lặp (cùng chữ Hán xuất hiện ≥2 lần): **0** 
- Thiếu pinyin hoặc nghĩa tiếng Việt: **0** 
- Pinyin còn số (chưa chuyển dấu): **0** 
- Mục có ký tự lạ ngoài chữ Hán: **0** 
- Nghĩa tiếng Việt còn từ tiếng Anh (the, of, used, particle…): **0** 

### Đối chiếu với danh sách HSK 3.0 (complete-hsk-vocabulary, nhãn `new-1…new-7`)

- Từ trong dữ liệu nhưng KHÔNG có trong HSK 3.0: **0** 
- Cấp trong dữ liệu khác cấp HSK 3.0: **0**
- Pinyin khác mọi cách đọc trong nguồn: **14** (thường là hiệu đính tay có chủ đích trong `tools/zh_fix.tsv`, cần xem lại)
  - 车上 chē shang ↔ nguồn: chē shàng
  - 这时候 zhè shí hou ↔ nguồn: zhè shíhòu
  - 不一会儿 bù yī huìr ↔ nguồn: bù yīhuǐr5
  - 见过 jiàn guo ↔ nguồn: jiànguò
  - 笑话儿 xiào huar ↔ nguồn: xiàohuar5
  - 有空儿 yǒu kòngr ↔ nguồn: yǒukòngr5
  - 能不能 néng bu néng ↔ nguồn: néng bùnéng
  - 没法儿 méifǎr ↔ nguồn: méifǎr5
  - 名牌儿 míng páir ↔ nguồn: míngpáir5
  - 有劲儿 yǒu jìnr ↔ nguồn: yǒujìnr5
  - 城里 chéng li ↔ nguồn: chénglǐ
  - 差一点儿 chà yì diǎnr ↔ nguồn: chà yī diǎn r
  - 小偷儿 xiǎo tōur ↔ nguồn: xiǎotōur5
  - 胡同儿 hú tòngr ↔ nguồn: hútòngr5
- Từ HSK 3.0 cấp 1–6 trong nguồn: HSK1: 506 · HSK2: 750 · HSK3: 953 · HSK4: 972 · HSK5: 1059 · HSK6: 1123 (tổng 5363)
- Từ HSK 1–6 của nguồn CHƯA có trong dữ liệu: **0** — chủ yếu do CVDICT không có nghĩa tiếng Việt nên bị bỏ qua khi dựng (không tự bịa nghĩa)
- Bậc 7–9 trong nguồn: **5606** từ
- `data/zh-words-79.js` (mới): **5580** từ bậc 7–9, nghĩa tiếng Việt **tự động** từ CVDICT, chưa soát tay; 26 từ bỏ qua vì CVDICT không có nghĩa. Trùng với cấp 1–6: 0 

## 2. Kho câu — `data/hsk1.js … hsk5.js`

- Tổng: **1385** câu · trùng câu tiếng Trung: **0**  (ứng dụng mới chỉ giữ một bản)
- Thiếu nghĩa Việt / câu Anh: **0**
- Câu không có từ mới đánh dấu `*` (tiếng Trung): **0** · (tiếng Anh): **0**
- Cấp câu tiếng Anh trong ứng dụng là **ước lượng** từ cấp HSK của câu (không phải CEFR chính thức) — đã ghi rõ “≈” trên giao diện.

## 3. Tiếng Anh — `data/en-words.js`, `data/ielts-core*.js`

- `en-words.js`: **6837** từ · A1: 1047 · A2: 1237 · B1: 2139 · B2: 2414
- Trùng y hệt mặt chữ: **0** 
- Trùng khi bỏ phân biệt hoa/thường: **4** nhóm — it/IT; may/May; Miss/miss; March/march (là từ khác nhau, ứng dụng giữ riêng)
- Từ có khoảng trắng thừa: **0** 
- Thiếu IPA: **834** ['OK', 'today', 'real', 'later', 'mine', 'TV', 'information', 'girlfriend', 'boyfriend', 'kitchen', 'closed', 'bathroom', 'mommy', 'weekend', 'airport', 'glasses', 'carefully', 'pizza', 'Internet', 'smoking', 'guitar', 'neighbor', 'math', 'basketball', 'burger']
- IPA có ký tự đáng ngờ (chữ hoa/số): **4** ["either 'aiðə,(Mỹ)'i:ðə", 'vase vɑ:z, Mỹ veis, veiz', "neither 'naiðə, (Mỹ) 'ni:ðə", 'trait trei, (Mỹ) treit']
- Thiếu nghĩa tiếng Việt: **0** 
- Còn thẻ HTML/ký tự mã hóa trong nghĩa/ví dụ: **0** 
- Không có câu ví dụ: **6365** từ
- Câu ví dụ không chứa từ (kể cả dạng biến đổi gần): **0**
- Bộ IELTS cốt lõi: **410** mục, trùng mặt chữ với en-words: 322 (gộp vào cùng từ), chỉ có trong IELTS: 88 (cấp “chưa xác định”)
- Trùng bên trong bộ IELTS: **0** 
- C1/C2: **không có** trong dữ liệu (CEFR-J chỉ tới B2). Không tự gán C1/C2.
