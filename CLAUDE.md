# Quy trình Git

- `main` là phiên bản ổn định. Ứng dụng chạy **trên máy người dùng** qua `START-WINDOWS.bat` / `START-MAC.command` (Python, http://localhost:8790) — không dùng GitHub Pages/hosting. **Không sửa hay push trực tiếp lên `main`.**
- Phát triển trên nhánh riêng; commit thường xuyên theo từng chức năng/mốc, push nhánh đó lên GitHub để sao lưu.
- Chỉ merge vào `main` khi người dùng đã kiểm tra và **đồng ý rõ ràng**. Trước khi merge: gửi báo cáo kiểm thử, ảnh chụp giao diện, danh sách chức năng đã chạy và còn hạn chế.
- Gặp xung đột Git: dừng lại, báo cho người dùng và đề xuất cách xử lý. Không force-push, không ghi đè.
- Không xóa, ghi đè hay làm mất dữ liệu có sẵn (`data/`, `tools/`, tiến độ học trong trình duyệt).

# Cấu trúc trong giai đoạn chuyển tiếp

- Trang cũ (`index.html`, `tu-vung.html`, `app.js`, `tu-vung.js`, `common.js`, `style.css`) giữ nguyên cho tới khi người dùng xác nhận chuyển.
- Ứng dụng mới nằm trong `app/` → http://localhost:8790/app/ (máy chủ: `tools/server/server.py`, chỉ thư viện chuẩn Python 3.8+).
- Cổng 8790 và tên máy `localhost` là cố định: đổi = trình duyệt coi là trang khác, không thấy dữ liệu.
- Bản sao lưu ghi ra `Documents/HocNgoaiNgu-DuLieu` (ngoài repo). Repo công khai: không bao giờ commit dữ liệu học/ghi âm.
- Ứng dụng mới **chỉ đọc** dữ liệu trong `data/` và các khóa localStorage cũ; dữ liệu của nó nằm trong IndexedDB riêng.

Trang cũ: http://localhost:8790/
