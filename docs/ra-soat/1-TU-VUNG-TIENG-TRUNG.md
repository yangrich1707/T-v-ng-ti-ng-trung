# Báo cáo 1 — Từ vựng tiếng Trung

Phạm vi: `data/zh-words.js` (HSK 1–6, 5.363 từ) và `data/zh-words-79.js` (HSK 7–9, 5.580 từ). Ngày rà soát: 05/12/2026. **Chưa sửa dữ liệu.**

## 1. Đã kiểm tra những gì, bằng cách nào

| Hạng mục | Cách kiểm tra | Phạm vi |
|---|---|---|
| Trùng lặp, ô trống, pinyin còn số | Script đọc toàn bộ file | 100% (10.943 từ) |
| Pinyin + thanh điệu | So từng từ với **pinyin-pro** (thư viện tính pinyin theo ngữ cảnh), phân loại khác biệt, rồi **xem tay từng mục khác thanh** | 100% tự động; 60 mục “khác thanh” + 133 mục “khác âm tiết” xem tay |
| Từ loại | Thống kê toàn bộ; xem tay trong mẫu | 100% / mẫu |
| Nghĩa tiếng Việt | **Xem tay mẫu ngẫu nhiên**: 60 từ HSK 1–6, 30 từ HSK 7–9; cộng với các từ đa âm bị đánh dấu ở trên | ~150 từ (≈1,4%) |
| Ví dụ + bản dịch | Đếm số từ có câu ví dụ thật trong kho câu | 100% |
| Nghĩa phụ / ngữ cảnh / cách dùng | Kiểm tra cấu trúc dữ liệu | 100% |

**Nguồn đối chiếu và giới hạn — cần đọc trước khi duyệt:**
- Tôi **không** có quyền tra trực tiếp 《现代汉语词典》 (bản 7) hay danh sách chính thức GF0025-2021 trong phiên này. Các nhận định “đúng/sai” dưới đây dựa trên kiến thức từ điển của tôi (Claude) và ghi rõ mức tin cậy. Những mục ghi “cần xác minh” thì **không nên sửa** cho tới khi bạn (hoặc tôi, ở bước sửa) đối chiếu được từ điển giấy/điện tử.
- pinyin-pro **không phải đáp án**: nó sai nhiều với thanh nhẹ và từ đa âm. Nó chỉ dùng để tìm chỗ cần nhìn lại.

## 2. Kết quả tổng quát

| Chỉ số | HSK 1–6 | HSK 7–9 |
|---|---|---|
| Trùng chữ Hán | 0 | 0 |
| Thiếu pinyin / nghĩa Việt | 0 | 0 |
| Thiếu từ loại | **150** | **266** |
| Pinyin khác pinyin-pro chỉ ở **thanh nhẹ** | 157 (dữ liệu đúng quy ước từ điển) | 129 (phần lớn đúng; 1 lỗi — xem E3) |
| Khác ở **biến điệu 一/不** | 82 (dữ liệu ghi thanh gốc — đúng quy ước từ điển) | 105 |
| Khác thanh thật sự | 23 → xem tay: **2 nghi sai** | 37 → xem tay: **~10 nghi sai/không khớp nghĩa** |
| Khác âm tiết (đa âm, 儿化…) | 81 → xem tay: không có lỗi pinyin | 52 → xem tay: **5 nghi sai** |
| Lỗi định dạng pinyin | 1 (viết liền) | 3 (chữ hoa sai, ký hiệu `˙`, viết liền) |
| Từ có câu ví dụ thật | HSK1 231/506 · HSK2 327/750 · HSK3 338/953 · HSK4 294/972 · HSK5 195/1059 · **HSK6 0/1123** | **0/5580** |
| Mẫu nghĩa Việt xem tay | 60 từ: 0 sai nghĩa, 1 sai từ loại, 3 thiếu nghĩa thường dùng | 30 từ: **3 sai/lệch nghĩa**, 2 thiếu nghĩa chính |

Danh sách đầy đủ 666 mục pinyin khác pinyin-pro: [`phu-luc/A1-pinyin-tieng-trung.tsv`](phu-luc/A1-pinyin-tieng-trung.tsv).

**Đánh giá:** HSK 1–6 chất lượng tốt (đã soát tay trước đây). HSK 7–9 là dịch **tự động** từ CVDICT và đúng như đã ghi trên giao diện “chưa soát tay”: tỉ lệ lỗi trong mẫu ≈ 10–17% (3–5/30). Mẫu nhỏ nên con số này chỉ là ước lượng thô, không phải tỉ lệ chính xác.

## 3. Lỗi và đề xuất

Mức tin cậy: **Cao** = chắc chắn theo quy chuẩn phổ biến · **TB** = khá chắc, nên đối chiếu từ điển trước khi sửa · **Cần xác minh** = phụ thuộc nghĩa mà HSK chọn.

### E1. Lỗi định dạng pinyin (an toàn để sửa)

| Nội dung hiện tại | Vấn đề | Nội dung đề xuất | Lý do | Nguồn đối chiếu |
|---|---|---|---|---|
| 奥运会 `Aò yùn huì` | Viết hoa + dấu thanh đặt sai chữ (chữ hoa A, dấu trên o) | `ào yùn huì` (hoặc `Àoyùnhuì` nếu muốn viết hoa tên riêng) | Quy tắc đặt dấu: a/e nhận dấu trước; “Aò” không phải pinyin hợp lệ | Quy tắc chính tả pinyin (汉语拼音方案) — Cao |
| 闺女 `guī ˙nü` | Dùng dấu chấm `˙` (kiểu chú âm Đài Loan) trong pinyin | `guī nü` | Ứng dụng biểu thị thanh nhẹ bằng không dấu; ký tự `˙` làm hỏng so khớp khi gõ pinyin ở chế độ nghe chép | Quy ước pinyin đại lục — Cao |
| 没法儿 `méifǎr` (HSK 4) | Viết liền, các từ khác viết tách âm tiết | `méi fǎr` | Thống nhất cách tách âm tiết trong toàn bộ dữ liệu | Nhất quán nội bộ — Cao |
| 大笔 `dàbǐ` (7–9) | Viết liền | `dà bǐ` | Như trên | Nhất quán nội bộ — Cao |

### E2. Pinyin/nghĩa HSK 1–6 nghi sai (2 mục)

| Nội dung hiện tại | Vấn đề | Nội dung đề xuất | Lý do | Nguồn đối chiếu |
|---|---|---|---|---|
| 下载 `xià zǎi` · “tải xuống” | Cách đọc chuẩn hiện hành là xiàzài; nghĩa Anh trong chính dữ liệu ghi “also pr. [xià zài]” | `xià zài` | 《现代汉语词典》 bản 7 ghi xiàzài; zǎi là cách đọc khẩu ngữ cũ | 《现代汉语词典》 — TB, cần xác minh |
| 杆 `gǎn` · “cán, cột, gậy” · lượng từ | Pinyin gǎn (cán bút, lượng từ cho súng) nhưng nghĩa “cột” là gān | Nếu giữ nghĩa “cột, sào”: `gān` + từ loại `danh từ`; nếu giữ `gǎn`: nghĩa “cán; (lượng từ) cây (súng, cân)” | Pinyin và nghĩa phải cùng một cách đọc | Kiến thức từ điển — Cần xác minh nghĩa HSK chọn |

Các mục còn lại trong 23 mục “khác thanh” (变为 biàn wéi, 理发 lǐ fà, 心脏 xīn zàng, 踏实 tā shi, 只得 zhǐ dé, 挨打 ái dǎ, 正当 zhèng dàng, 倒车 dào chē…) **dữ liệu đúng, pinyin-pro sai** → không sửa.

### E3. HSK 7–9: pinyin không khớp nghĩa / chọn sai cách đọc

| Nội dung hiện tại | Vấn đề | Nội dung đề xuất | Lý do | Nguồn đối chiếu |
|---|---|---|---|---|
| 延误 `yán wu` | Ghi thanh nhẹ cho 误 | `yán wù` | 延误 không phải từ có khinh thanh | Kiến thức từ điển — Cao |
| 咽 `yān` · “họng; hầu” · **động từ** | Từ loại động từ nhưng nghĩa là danh từ | `yàn` · “nuốt” · động từ (hoặc giữ `yān` “họng” + đổi từ loại thành danh từ) | Nghĩa động từ của 咽 đọc yàn | Kiến thức từ điển — Cần xác minh nghĩa HSK chọn |
| 驮 `duò` · “hàng hóa mà động vật thồ chở” · **động từ** | Như trên | `tuó` · “thồ, chở trên lưng” · động từ | duò là danh từ (hàng thồ) | Như trên |
| 哄 `hòng` · “huyên náo; ồn ào” · động từ | Nghĩa danh từ, cách đọc ít dùng | `hǒng` · “dỗ dành; lừa” | Nghĩa thông dụng nhất của 哄 là hǒng | Như trên |
| 卷子 `juǎn zi` · “bánh hấp; nem cuốn” | Nghĩa hiếm; nghĩa thông dụng là “bài thi” | `juàn zi` · “bài thi, đề thi” | 卷子 trong môi trường học tập = 试卷 | Như trên |
| 扛 `gāng` · “giơ cao bằng hai tay” | Cách đọc và nghĩa hiếm | `káng` · “vác (trên vai); gánh vác” | káng là nghĩa thông dụng | Như trên |
| 拽 `yè` · “kéo; lôi” | Cách đọc yè rất hiếm | `zhuài` · “kéo, lôi” | Nghĩa “kéo” thông dụng đọc zhuài | Kiến thức từ điển — TB |
| 下调 `xià diào` · “giáng chức” | Nghĩa ít gặp hơn | `xià tiáo` · “điều chỉnh giảm (giá, lãi suất)” — hoặc giữ cả hai | Văn bản HSK 7–9 (kinh tế, tin tức) chủ yếu dùng xiàtiáo | Cần xác minh |
| 泄露 `xiè lù` | Cách đọc chuẩn là xièlòu | `xiè lòu` | 《现代汉语词典》 ghi xièlòu | TB, cần xác minh |
| 壳 `qiào` · “vỏ” | qiào là cách đọc văn viết (地壳); khẩu ngữ là ké | `ké` (giữ `qiào` như cách đọc phụ) | Người học gặp ké nhiều hơn | Cần xác minh |
| 搂 `lōu` · “kéo về phía mình” | Nghĩa thông dụng là “ôm” (lǒu) | `lǒu` · “ôm” | Như trên | Cần xác minh |
| 曲 `qū` · “cong; vẹo” · **danh từ** | Nghĩa là tính từ nhưng ghi danh từ | Từ loại `tính từ`; hoặc `qǔ` · “khúc nhạc, bài hát” · danh từ | Pinyin/nghĩa/từ loại phải cùng một cách đọc | Cần xác minh |

### E4. Nghĩa tiếng Việt sai/thiếu (trong mẫu đã xem tay)

| Nội dung hiện tại | Vấn đề | Nội dung đề xuất | Lý do | Nguồn đối chiếu |
|---|---|---|---|---|
| 制服 (7–9) · “chế ngự; kiểm soát” · **danh từ** | Từ loại danh từ nhưng chỉ có nghĩa động từ; thiếu nghĩa phổ biến nhất | “đồng phục; chế ngự, khuất phục” | 制服 thường gặp nhất với nghĩa “đồng phục” | Kiến thức từ điển — Cao |
| 芬芳 (7–9) · “nước hoa; thơm phức” · danh từ | “nước hoa” gây hiểu sai (nước hoa = 香水) | “thơm ngát; hương thơm” · tính từ | Nghĩa văn chương: hương thơm | Cao |
| 下台 (7–9) · “rời khỏi sân khấu; mất uy tín” | Thiếu nghĩa chính trong tin tức | “rời sân khấu; từ chức, mất chức” | | TB |
| 哦 (7–9) `o` · chỉ có nghĩa trợ từ cuối câu | Thiếu nghĩa thán từ “ồ, à (hiểu ra)” (ò) | Thêm “ồ, à (chợt hiểu)” | | TB |
| 漫游 (7–9) · “du lịch vòng quanh” | Thiếu nghĩa “chuyển vùng (điện thoại)” | Thêm nghĩa | | TB |
| 多样 (HSK 4) · từ loại **số từ** | Sai từ loại | `tính từ` | “đa dạng” là tính từ | Cao |
| 时刻 (HSK 3) · “thời gian; thời điểm” | Thiếu nghĩa phó từ rất hay gặp | Thêm “luôn luôn, lúc nào cũng (时刻准备着)” | | TB |
| 晚会 (HSK 2) · “buổi dạ tiệc” | Lệch nhẹ: 晚会 là buổi biểu diễn/dạ hội văn nghệ | “dạ hội, buổi liên hoan văn nghệ buổi tối” | | TB |

### E5. Thiếu dữ liệu (không phải lỗi, nhưng bạn yêu cầu kiểm tra)

| Nội dung hiện tại | Vấn đề | Đề xuất | Lý do | Nguồn |
|---|---|---|---|---|
| 150 + 266 từ không có từ loại (vd 一些, 岁, 女, 分钟, 夜, 正好) | Ô trống | Điền từ loại theo danh sách HSK 3.0 nếu nguồn có; nếu không, để trống (không tự gán) | Nguyên tắc không tự tạo | complete-hsk-vocabulary |
| Không có trường “nghĩa phụ/ngữ cảnh”, “cách sử dụng” | Cấu trúc dữ liệu không có các trường này; nghĩa phụ đang gộp trong ô nghĩa bằng dấu `;` và `‖` | Không thêm trường bằng nội dung tự viết. Nếu muốn, có thể bổ sung **có nguồn** (CVDICT có nhiều nghĩa hơn bản rút gọn) | Bạn yêu cầu không tự tạo | — |
| HSK 6 (1.123 từ) và HSK 7–9 (5.580 từ) **không có câu ví dụ nào**; HSK 1–5 có ví dụ cho ~1.385 từ | Ví dụ chỉ lấy từ kho câu có sẵn (không bịa) | Giữ nguyên; muốn có thêm phải có nguồn câu thật (vd Tatoeba, CC BY) — cần bạn quyết định | | — |

### E6. Không nhất quán giữa thẻ từ và câu (ảnh hưởng Shadowing)

| Nội dung hiện tại | Vấn đề | Đề xuất | Lý do | Nguồn |
|---|---|---|---|---|
| Thẻ từ: 朋友 `péng you`, 时候 `shí hou`; trong câu (pinyin-pro tính lúc chạy): `péng yǒu`, `shí hòu` | Cùng một từ hiện hai cách ghi; câu thiếu thanh nhẹ | Khi hiển thị câu, ưu tiên pinyin của từ trong kho từ vựng nếu từ chỉ có một cách đọc; chỉ dùng pinyin-pro cho phần còn lại | Thanh nhẹ là điểm phát âm quan trọng khi luyện nói | Xem báo cáo 3 |
| Thẻ từ: 一起 `yī qǐ`; trong câu: `yì qǐ` | Thẻ từ ghi thanh gốc, câu ghi thanh đã biến điệu | Giữ cả hai (đều đúng quy ước), nhưng ghi chú trên thẻ từ: “一/不 đổi thanh khi nói” | Tránh người học tưởng có lỗi | Quy ước giáo trình |

## 4. Không phải lỗi (đã xem và giữ nguyên)

- 157 + 129 mục thanh nhẹ (东西 dōng xi, 朋友 péng you…): dữ liệu theo quy ước từ điển, tốt hơn pinyin-pro. Ngoại lệ đáng xem lại cho nhất quán (mức thấp): 队伍 `duì wǔ` (từ điển ghi duì wu), 发脾气 `fā pí qì` trong khi 脾气 ghi `pí qi`, 懒得 `lǎn dé` (thường ghi lǎnde).
- 48 + 57 mục “nghĩa Việt có chữ giống tiếng Anh” là báo động giả (chữ “to”, “toàn” của tiếng Việt).
- Các từ đa âm ghi hai cách đọc `de / dì`, `zhǐ / zhī`… là cố ý, đúng.
