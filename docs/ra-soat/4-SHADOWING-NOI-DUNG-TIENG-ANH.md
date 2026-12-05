# Báo cáo 4 — Nội dung Shadowing tiếng Anh

Ngày rà soát: 05/12/2026. **Chưa sửa dữ liệu.**

| Nguồn nội dung | Nằm ở đâu | Đã kiểm tra được? |
|---|---|---|
| **Kho câu tiếng Anh** (Shadowing Studio, Luyện câu, Luyện nghe) | Cột tiếng Anh của `data/hsk1.js … hsk5.js` (1.385 câu — là bản tiếng Anh của cùng các câu tiếng Trung) | **Có** |
| **Transcript video** | IndexedDB trên máy bạn | **Không** — chỉ kiểm tra logic |

## 1. Kho câu — đã kiểm tra

| Hạng mục | Cách kiểm tra | Phạm vi | Kết quả |
|---|---|---|---|
| Câu tiếng Anh, ngắt câu | Script + xem tay 40 câu | 100% / 40 câu | Câu ngắn, đúng ngữ pháp; không có câu trùng |
| Bản dịch tiếng Việt | Xem tay 40 câu | 2,9% | 0 sai nghĩa (bản Việt dịch từ câu Trung, khớp câu Anh) |
| IPA trên từng từ | Chạy đúng thuật toán của ứng dụng (`tokensOf` trong `sentkit.js`) trên **toàn bộ 10.753 từ** của kho câu | 100% | **21,6% từ không có IPA**; nhiều từ có IPA cụt/sai (xem dưới) |
| Trọng âm | Kiểm tra cách lấy IPA | — | Chỉ có trọng âm **từ** (theo từ điển), **không có trọng âm câu / dạng yếu** |
| Từ vựng / collocation / ngữ pháp | Kiểm tra cấu trúc dữ liệu | — | Mỗi câu có 1 từ mới `*`; **không có** collocation hay ghi chú ngữ pháp |
| Cấp độ câu | Đọc mã `content.js` | — | Cấp CEFR của câu là **ước lượng** từ cấp HSK (đã ghi “≈” trên giao diện) |

### Lỗi và đề xuất

| # | Nội dung hiện tại | Vấn đề | Nội dung đề xuất | Lý do | Nguồn đối chiếu |
|---|---|---|---|---|---|
| E1 | IPA trên câu tra theo mặt chữ trong `en-words.js` | 2.327/10.753 từ (21,6%) không có IPA. Nhiều nhất: *is* (352 lần), *has* (87), *are* (83), *was* (41), *Chinese* (39), *don't* (33), *today* (33), *I'm* (21), *years*, *children* | (1) Tra thêm dạng biến đổi thông dụng (-s, -ed, -ing, viết tắt) **chỉ khi dạng đó có trong từ điển nguồn**; (2) bổ sung IPA cho từ thiếu theo quyết định D1 (báo cáo 2) | Không tự sinh IPA cho dạng biến đổi | Đếm trên dữ liệu |
| E2 | 370 từ có IPA rỗng hoặc bị cắt khi hiện trên câu (vd *understand* → rỗng; *television* → `'teli`; *communication* → `kə`) | Lỗi tách chuỗi theo dấu phẩy (báo cáo 2, mục 3) | Sửa logic tách biến thể | IPA cụt gây hiểu sai cách đọc | Chạy thuật toán trên dữ liệu |
| E3 | IPA trên câu lấy từ en-words, kể cả các mục sai (vd *health* `'hi:liɳ`, *could* `kæn`, *these* `ðis`, *which* `wit`, *what* `w t`, *with* `wi`) | Lỗi dữ liệu báo cáo 2 hiện thẳng lên câu Shadowing. *what, with, could, these, which* là từ rất thường gặp trong câu | Sửa theo báo cáo 2 (nhóm 4.1, 4.2) | | Báo cáo 2 |
| E4 | IPA trên câu là dạng **từ điển** từng từ: *the* `ði:`, *and* `ænd`, *to* `tu:`, *a* `ei`, *of* `ɔv` (lấy biến thể đầu tiên = dạng mạnh) | Khi nói, các từ chức năng gần như luôn ở **dạng yếu** (/ðə/, /ən/, /tə/, /ə/, /əv/). Shadowing theo IPA hiện tại dạy đọc từng từ rời, nặng — đi ngược mục tiêu Shadowing | Hiện dạng yếu cho nhóm từ chức năng (danh sách ~40 từ, mỗi từ có dạng yếu ghi trong từ điển) và ghi chú “dạng yếu khi nói nhanh”; **không** tự gán trọng âm câu | Dạng yếu có trong chính dữ liệu (biến thể thứ 2–3); không phải nội dung tự tạo | Dữ liệu en-words (vd `ði:, ði, ðə`) |
| E5 | IPA là giọng Anh (UK) kiểu cũ; giọng máy đọc mặc định ưu tiên `en-US` | Nghe Mỹ, nhìn phiên âm Anh (vd *can't* /kɑːnt/ vs /kænt/) | Theo quyết định D2 (báo cáo 2): chọn một giọng chuẩn, hoặc hiện nhãn UK/US | | `app/js/core/audio.js` (điểm ưu tiên en-US 100, en-GB 95) |
| E6 | Không có collocation / ngữ pháp cho câu | Bạn yêu cầu kiểm tra; dữ liệu không có | Không tự viết hàng loạt. Có thể làm sau, có nguồn và bạn duyệt | | — |

## 2. Transcript video tiếng Anh — chỉ kiểm tra được logic

| Hạng mục | Cách hoạt động hiện tại | Đánh giá |
|---|---|---|
| Nguồn | Bạn dán/tải phụ đề, hoặc nhận dạng giọng nói (Whisper) cho video trên máy | Nội dung đúng/sai phụ thuộc nguồn; **chưa có nhãn “tự động”** cho phụ đề máy tạo (giống V1 báo cáo 3) |
| Phụ đề tự động của YouTube (bạn dán vào) | Gộp các dòng lặp kiểu VTT tự động | Phụ đề tự động YouTube thường **không có dấu câu, không viết hoa** → câu dài, khó Shadowing; có nút Sửa câu để chỉnh |
| IPA cho transcript | **Không có** dòng IPA (chỉ tiếng Trung có dòng pinyin) | Chỉ khi chạm vào từ mới thấy IPA từ kho từ vựng — và chịu cùng lỗi dữ liệu báo cáo 2 |
| Trọng âm | Không có | — |
| Bản dịch | Chỉ khi bạn nhập SRT bản dịch hoặc gõ tay; không tự dịch | Đúng nguyên tắc |
| Tra từ | Tách theo dấu cách; tra mặt chữ chữ thường. Dạng biến đổi (*went, studies*) không tra được → hiện “chưa có trong kho” | Hạn chế; không sai dữ liệu |

| # | Nội dung hiện tại | Vấn đề | Nội dung đề xuất | Lý do | Nguồn đối chiếu |
|---|---|---|---|---|---|
| V1 | Phụ đề tiếng Anh do máy nhận dạng không có nhãn | Như báo cáo 3, V1 | Nhãn “Phụ đề tự động — chưa kiểm tra” | | `youtube.js` |
| V2 | Tra từ *went, studies, children* → “chưa có trong kho” | Từ có trong kho dưới dạng gốc (*go, study, child*) | Tra thêm dạng gốc khi từ điển nguồn có bảng biến đổi; nếu không chắc thì hiện “có thể là dạng của …?” để bạn chọn | Không tự đoán âm thầm | Đọc mã `lookup()` |
