# Giới hạn kỹ thuật theo trình duyệt (chạy tại http://localhost:8790)

Trình duyệt khuyến nghị: **Chrome** hoặc **Edge** (Windows và Mac). Safari dùng được nhưng có nhiều giới hạn hơn.

| Chức năng | Chrome / Edge | Safari (Mac) | Ghi chú |
|---|---|---|---|
| Mở ứng dụng, dữ liệu IndexedDB | Có | Có | Mỗi trình duyệt là một kho riêng |
| Micro (ghi âm) | Có — localhost được coi là an toàn | Có (Safari 14.1+) | Phải bấm “Cho phép” lần đầu; macOS còn hỏi quyền micro cho trình duyệt |
| Định dạng ghi âm | MP4 (Chrome/Edge mới), WebM (bản cũ) | MP4 | Bản WebM có thể không phát trong Safari |
| Giọng đọc (TTS) | Giọng hệ điều hành; Edge có giọng Online tự nhiên; Chrome có giọng Google (cần mạng) | Giọng macOS (tải thêm bản Enhanced) | Chất lượng phụ thuộc giọng đã cài, **không phải người thật** |
| YouTube nhúng | Có (cần Internet) | Có (cần Internet) | Video bị chủ sở hữu chặn nhúng sẽ báo lỗi 101/150 — mở trên YouTube |
| Tự phát âm thanh | Cần một lần bấm trước | Chặt hơn — thường phải bấm nút Phát | Quy định chống tự phát của trình duyệt |
| Dùng offline (trừ YouTube) | Có, khi máy chủ đang chạy | Có, khi máy chủ đang chạy | Máy chủ chạy trên chính máy nên không cần Internet |
| Giữ dữ liệu lâu dài | Giữ khi tắt trình duyệt/máy; có thể bị dọn khi ổ đĩa gần đầy | Giữ; Safari có thể dọn dữ liệu trang không dùng lâu | Bản tự sao lưu ra ổ đĩa bảo vệ cả hai trường hợp |
| Tab ẩn danh / Private | Kho tạm, **mất khi đóng** | Kho tạm, **mất khi đóng** | Không dùng chế độ này để học |

## Trạng thái kiểm chứng (ngày 2026-12-04)

Đã kiểm tra **tự động** trong môi trường Linux đám mây, bằng **Chromium 158** (không phải Windows/Mac thật):

- Máy chủ Python khởi động, phục vụ đúng kiểu file, chặn file ẩn/`.git`, chặn Host/Origin lạ, dừng sạch bằng Ctrl+C, báo “đang chạy sẵn” khi mở lần hai.
- Ứng dụng tải qua máy chủ Python, không lỗi console; `localhost` là ngữ cảnh an toàn (có getUserMedia, MediaRecorder, speechSynthesis).
- Sao lưu tự động khi mở, bản đầy đủ kèm ghi âm ra ổ đĩa, khôi phục sang trình duyệt trống (giả lập máy thứ hai) đúng số bản ghi, bản ghi âm khôi phục thành Blob, gộp lại không nhân đôi, không tự sao lưu kho trống, không ghi đè bản tốt sau khi xóa dữ liệu.

**CHƯA kiểm chứng** (cần bạn thử trên máy thật):

- Bấm đúp `START-WINDOWS.bat` trên Windows; `START-MAC.command` trên macOS (Gatekeeper, quyền thực thi).
- Micro thật, giọng đọc thật trên từng máy.
- **Phát video YouTube thật**, đồng bộ transcript/timestamp khi video phát, vòng lặp câu, Shadowing theo video — môi trường kiểm thử chặn máy chủ video của YouTube; trước đây mới xác nhận được trình phát tải và đọc được tiêu đề.
- Safari, Edge, Firefox (môi trường kiểm thử chỉ có Chromium).
- Bản ghi âm tạo trên Chrome phát trong Safari và ngược lại.

Danh sách tự kiểm tra: [KIEM-TRA-TREN-MAY-THAT.md](KIEM-TRA-TREN-MAY-THAT.md).
