# Báo cáo 3 — Nội dung Shadowing tiếng Trung

Ngày rà soát: 05/12/2026. **Chưa sửa dữ liệu.**

Shadowing tiếng Trung lấy nội dung từ hai nơi, kiểm tra được ở mức khác nhau:

| Nguồn nội dung | Nằm ở đâu | Đã kiểm tra được? |
|---|---|---|
| **Kho câu** (Shadowing Studio, Luyện câu, Luyện nghe) | `data/hsk1.js … hsk5.js`, 1.385 câu | **Có** — dữ liệu nằm trong repo |
| **Transcript video** (YouTube hoặc video trên máy) | IndexedDB trong trình duyệt **trên máy bạn** | **Không** — tôi không truy cập được trình duyệt của bạn; chỉ kiểm tra được **logic xử lý** |

## 1. Kho câu — đã kiểm tra

| Hạng mục | Cách kiểm tra | Phạm vi | Kết quả |
|---|---|---|---|
| Chữ Hán, tách từ, từ mới `*` | Script | 1.385 câu (100%) | Không trùng câu; mọi câu có từ mới; mọi câu có nghĩa Việt và câu Anh |
| Pinyin ghi đè tay `[..]` | Liệt kê toàn bộ 72 chỗ + xem tay ngữ cảnh | 100% | Đúng, trừ 1 điểm không nhất quán (P2) |
| Pinyin tự tính (pinyin-pro, lúc chạy) | Chạy đúng thuật toán của ứng dụng (`addPinyin`) trên **40 câu ngẫu nhiên có chữ đa âm**, xem tay từng âm tiết | 40 câu | Không sai âm/thanh chính; **thiếu thanh nhẹ có hệ thống** (P1) |
| Ngắt câu | Kho câu là câu đơn đã soạn sẵn; dấu câu tách riêng | 100% | Không có vấn đề |
| Bản dịch tiếng Việt | Xem tay 40 câu ở trên | 40 câu (2,9%) | 0 sai nghĩa; 1 lệch sắc thái nhỏ (P3) |
| Từ vựng của câu | Mỗi câu có đúng một từ mới đánh dấu, liên kết tới thẻ từ | 100% | Đúng |
| Ngữ pháp | Kiểm tra cấu trúc dữ liệu | — | **Không có** dữ liệu ngữ pháp nào cho câu (P4) |

### Lỗi và đề xuất

| # | Nội dung hiện tại | Vấn đề | Nội dung đề xuất | Lý do | Nguồn đối chiếu |
|---|---|---|---|---|---|
| P1 | Pinyin trên câu do pinyin-pro tính: 朋友 `péng yǒu`, 时候 `shí hòu`, 晚上 `wǎn shàng`, 月亮 `yuè liàng`, 下去 `xià qù` | Thiếu **thanh nhẹ** — trong khi thẻ từ cùng ứng dụng ghi đúng `péng you`, `shí hou`… Khi luyện nói theo pinyin, người học sẽ đọc nặng âm tiết lẽ ra phải nhẹ | Sửa logic (không sửa dữ liệu): với từ có trong kho từ vựng và chỉ có một cách đọc, dùng pinyin của kho từ vựng; pinyin-pro chỉ dùng cho từ ngoài kho và để quyết định biến điệu 一/不 | Thanh nhẹ là đặc điểm phát âm quan trọng; kho từ vựng đã được soát tay | So sánh trực tiếp 2 nguồn trong ứng dụng; quy ước 《现代汉语词典》 |
| P2 | `多少[duō_shǎo] 钱` (3 câu) | Kho từ vựng ghi 多少 `duō shao`; câu ghi đè `duō shǎo` | `多少[duō_shao]` cho nghĩa “bao nhiêu” (giữ `duō shǎo` trong 不管过多少年 cũng được) | Nhất quán; duōshǎo là nghĩa “ít nhiều” | 《现代汉语词典》 — TB, cần xác minh |
| P3 | 互联网改变了**人们**交流的方式 → “Internet đã thay đổi cách **chúng ta** giao tiếp với nhau.” | 人们 = “mọi người” | “Internet đã thay đổi cách mọi người giao tiếp.” | Sắc thái nhỏ, không sai nghĩa | Xem tay |
| P4 | Không có trường ngữ pháp cho câu | Không giải thích được cấu trúc (把, 被, 是…的, 越来越…) khi Shadowing | Không tự viết hàng loạt. Nếu muốn: thêm ghi chú ngữ pháp **cho từng điểm ngữ pháp HSK** (danh sách điểm ngữ pháp trong chuẩn HSK 3.0), bạn duyệt từng ghi chú | Bạn yêu cầu không tự tạo nội dung chưa xác minh | — |
| P5 | Âm thanh câu mẫu = **giọng máy** (Web Speech) | Không phải giọng người bản ngữ; chất lượng thanh điệu phụ thuộc giọng cài trên máy | Giữ, nhưng ghi rõ ngay trên màn Shadowing (hiện chỉ ghi trong Cài đặt → bảng chức năng) | Trung thực về nguồn âm thanh | `app/js/core/audio.js` |

## 2. Transcript video — chỉ kiểm tra được logic

| Hạng mục | Cách hoạt động hiện tại (đọc mã + kiểm thử tự động) | Đánh giá |
|---|---|---|
| Nguồn transcript | Bạn dán/tải SRT/VTT/văn bản, **hoặc** máy tạo bằng nhận dạng giọng nói (faster-whisper, chạy trên máy) với video trên máy. Ứng dụng không tự lấy phụ đề YouTube | Đúng nguyên tắc. Nội dung đúng hay sai phụ thuộc file bạn đưa vào — tôi **không** kiểm tra được |
| Phụ đề tự tạo (ASR) | Lưu định dạng `asr` nhưng **giao diện không cho biết** transcript là máy nhận dạng, chưa ai soát | **Lỗi trình bày (V1)** — xem bên dưới |
| Chữ phồn thể → giản thể | ASR chuyển bằng OpenCC `t2s`; transcript bạn dán thì giữ nguyên | Hợp lý |
| Pinyin của transcript | pinyin-pro tính cho **cả dòng**, không ghi nhãn “tự động” | Cùng vấn đề thanh nhẹ P1 + từ đa âm có thể sai trong câu tự do (rủi ro cao hơn kho câu vì không có chỗ ghi đè tay). **V2** |
| Ngắt câu | Theo mốc thời gian của file phụ đề / theo đoạn mà Whisper trả về. Không tự gộp/tách theo dấu câu | Câu có thể bị cắt giữa chừng (đặc tính của Whisper và phụ đề YouTube) — có nút Sửa câu/thời gian để chỉnh tay |
| Bản dịch | Chỉ khi bạn nhập SRT bản dịch hoặc gõ tay. **Không tự dịch** | Đúng nguyên tắc |
| Tách từ để tra | `Intl.Segmenter` của trình duyệt (Chrome có; Safari bản cũ không có → tra từng chữ) | Tách từ có thể sai với từ ghép HSK cao; không ảnh hưởng dữ liệu |
| Tra từ trong transcript | Từ có trong kho → hiện pinyin + nghĩa của kho; không có → hiện pinyin tự tạo + ghi “(pinyin tự tạo, chưa có nghĩa)” | Đúng nguyên tắc, nhãn rõ |
| Từ vựng/ngữ pháp rút từ video | **Chưa có** chức năng tự rút danh sách từ vựng hay ngữ pháp của cả video | Báo cáo 5, mục thiếu chức năng |

### Lỗi và đề xuất

| # | Nội dung hiện tại | Vấn đề | Nội dung đề xuất | Lý do | Nguồn đối chiếu |
|---|---|---|---|---|---|
| V1 | Transcript tạo bằng nhận dạng giọng nói hiển thị giống hệt transcript bạn tự nhập | Người học có thể tin chữ máy nghe là đúng 100%. Whisper tiếng Trung thường sai đồng âm (的/得, 在/再), tên riêng, câu nói nhanh | Hiện nhãn cố định “Phụ đề tự động — chưa kiểm tra” trên đầu transcript, và đánh dấu từng dòng “đã sửa tay” khi bạn sửa | Không để nội dung chưa xác minh trông như đã xác minh | Mã `youtube.js` (`setLines(ls, "asr")`) |
| V2 | Dòng pinyin trên transcript không có nhãn | Pinyin là máy tính, có thể sai thanh nhẹ/đa âm | Ghi nhãn nhỏ “pinyin tự động”; áp dụng cùng cách sửa P1 | Như trên | Mã `sentence.js` (`pinyinLine`) |
| V3 | Kiểm thử ASR (t13) dùng **giọng máy đọc** 3 câu ngắn rõ ràng | Chưa đo độ chính xác trên video thật có nhạc nền, nhiều người nói | Khi bạn thử trên Mac, chọn một video ngắn có phụ đề Trung chuẩn để so; tôi sẽ đo tỉ lệ sai ký tự (CER) nếu bạn gửi được cả hai | Không báo cáo độ chính xác khi chưa đo | `tools/tests/t13.js` |
