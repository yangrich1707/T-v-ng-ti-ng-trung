# Rà soát dữ liệu từ vựng và Shadowing — 05/12/2026

**Trạng thái: chỉ báo cáo. Chưa sửa bất kỳ dữ liệu gốc nào trong `data/`, chưa sửa mã ứng dụng.** Mỗi nhóm sửa sẽ chỉ làm sau khi bạn duyệt nhóm đó, và kiểm tra lại sau khi sửa.

| Báo cáo | Nội dung | Mức độ vấn đề |
|---|---|---|
| [1 — Từ vựng tiếng Trung](1-TU-VUNG-TIENG-TRUNG.md) | 10.943 từ HSK 1–9 | HSK 1–6 tốt (2 nghi sai pinyin, vài thiếu nghĩa). HSK 7–9 dịch tự động: ~10–17% lỗi trong mẫu, ~15 lỗi pinyin/nghĩa đã chỉ ra |
| [2 — Từ vựng tiếng Anh](2-TU-VUNG-TIENG-ANH.md) | 6.925 từ | **IPA là điểm yếu lớn nhất**: ký hiệu cũ, 834 thiếu, ~250 lỗi cụ thể, 2 lỗi logic hiển thị |
| [3 — Shadowing tiếng Trung (nội dung)](3-SHADOWING-NOI-DUNG-TIENG-TRUNG.md) | 1.385 câu + logic transcript | Câu và bản dịch tốt; pinyin trên câu thiếu thanh nhẹ; phụ đề tự tạo thiếu nhãn |
| [4 — Shadowing tiếng Anh (nội dung)](4-SHADOWING-NOI-DUNG-TIENG-ANH.md) | 1.385 câu + logic transcript | 21,6% từ trên câu không có IPA; IPA dạng mạnh thay vì dạng yếu |
| [5 — Chức năng Shadowing](5-SHADOWING-CHUC-NANG.md) | Studio + video | Chạy đúng trong kiểm thử; thiếu chế độ Nhắc lại/Blind cho video; 1 thông báo sai; 2 rủi ro |
| [6 — Từ vựng tiếng Anh C1 (riêng)](6-TU-VUNG-TIENG-ANH-C1.md) | 113 mục có căn cứ C1 (Octanove) + 65 từ IELTS không có căn cứ | **Dữ liệu không có nhãn C1 nào**; 9 lỗi từ loại; nhiều nghĩa C1 bị thiếu; nghĩa IELTS bị nghĩa cũ che |

Phụ lục (mở bằng Excel/Numbers): [`phu-luc/A1-pinyin-tieng-trung.tsv`](phu-luc/A1-pinyin-tieng-trung.tsv) (666 dòng), [`phu-luc/A2-ipa-tieng-anh.tsv`](phu-luc/A2-ipa-tieng-anh.tsv) (1.628 dòng).
Công cụ để chạy lại: `tools/ra-soat/` (chỉ đọc).

## Những gì tôi KHÔNG làm được trong lần này (nói thẳng)

- **Không đối chiếu trực tiếp Oxford, Cambridge, 《现代汉语词典》.** Đã dùng: CMUdict (tiếng Anh Mỹ, dữ liệu mở) để phát hiện lỗi IPA; pinyin-pro để phát hiện chỗ pinyin cần nhìn lại; còn lại là xem tay bằng kiến thức từ điển của tôi. Mỗi lỗi đều ghi mức tin cậy; mục “cần xác minh” chưa nên sửa.
- **Nghĩa tiếng Việt chỉ xem tay theo mẫu** (~220 từ / 17.868), không phải toàn bộ. Tỉ lệ lỗi nêu ra là ước lượng từ mẫu nhỏ.
- **Không xem được transcript video của bạn** — chúng nằm trong trình duyệt trên Mac của bạn. Chỉ kiểm tra được cách ứng dụng xử lý.
- **Không thử được giọng đọc thật, micro thật, YouTube thật** trong máy kiểm thử (dùng giọng/micro/YouTube giả lập).

## Đề xuất thứ tự sửa (mỗi nhóm chờ bạn duyệt)

1. **Sửa lỗi logic** (không đụng dữ liệu): ưu tiên IPA bộ IELTS; tách dấu phẩy IPA; thông báo micro; nhãn “phụ đề tự động”; thời hạn giọng đọc; lặp câu chính xác hơn. Rủi ro thấp, sửa được ngay.
2. **Lỗi dữ liệu chắc chắn, sửa máy móc**: `ɳ`→`ŋ` (257), `ʤ`→`ʒ` (35), 4 lỗi định dạng pinyin, 29 IPA hỏng, ~30 IPA gán nhầm từ đã liệt kê kèm đề xuất.
3. **Quyết định D1/D2** (báo cáo 2) rồi mới xử lý toàn bộ cột IPA tiếng Anh và 834 từ thiếu IPA.
4. **HSK 7–9**: sửa ~15 mục đã chỉ ra; muốn soát toàn bộ 5.580 từ thì làm theo lô 200–300 từ, mỗi lô bạn duyệt.
5. **Chức năng mới** (chế độ Nhắc lại/Blind cho video, lặp đoạn ở Studio, pinyin câu dùng kho từ vựng, dạng yếu IPA) — làm sau khi dữ liệu ổn.

Mọi bước sửa: giữ nguyên ID (ID của từ dựa trên mặt chữ, không dựa trên IPA/pinyin/nghĩa), không xóa từ, không đụng tiến độ học.
