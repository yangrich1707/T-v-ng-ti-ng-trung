# Dùng ứng dụng trên macOS

Ứng dụng chạy hoàn toàn trên máy bạn: không cần tài khoản, hosting hay Claude Code.
Cần Internet chỉ khi xem video YouTube.

## 1. Python (một lần)

Không cần làm trước: nếu máy chưa có Python, bấm đúp `START-MAC.command` sẽ hiện hộp thoại cài của Apple — bấm **Install**, chờ xong rồi bấm đúp lại. Kiểm tra bằng tay nếu muốn:


Mở **Terminal** (Spotlight ⌘+Space → gõ “Terminal”) và gõ `python3 --version`.

- Thấy `Python 3.8` trở lên (macOS thường có 3.9 trở lên) → xong.
- Nếu hiện hộp thoại cài **“Command Line Developer Tools”** → bấm **Install/Cài đặt**, chờ vài phút.
- Hoặc tải bản macOS tại https://www.python.org/downloads/ và cài như ứng dụng bình thường.

## 2. Lấy mã nguồn về máy (một lần)

- **Cách đơn giản:** tải thẳng **https://github.com/yangrich1707/T-v-ng-ti-ng-trung/archive/refs/heads/main.zip**.
  (Đừng dùng nút *Code → Download ZIP* trên trang repo khi nhánh mặc định chưa phải `main` — nó sẽ tải bản cũ.)
  Bấm đúp file ZIP để giải nén, rồi kéo thư mục vào nơi cố định, ví dụ `Documents/HocNgoaiNgu-App`.
- **Nếu có Git:** `git clone -b main https://github.com/yangrich1707/T-v-ng-ti-ng-trung.git` (cập nhật bằng `git pull`).

## 3. Mở ứng dụng (mỗi lần học)

1. **Bấm đúp `START-MAC.command`.**
2. Lần đầu macOS có thể báo *“không thể mở vì từ nhà phát triển không xác định”* (file tải từ Internet):
   **chuột phải (Control+bấm) vào file → Open → Open**. Chỉ cần làm một lần.
   (macOS 15 trở lên: vào **System Settings → Privacy & Security**, kéo xuống, bấm **Open Anyway**.)
3. Nếu báo *“không có quyền thực thi”* (permission denied): mở Terminal, gõ `chmod +x ` (có dấu cách), kéo file `START-MAC.command` vào cửa sổ Terminal, Enter.
4. Cửa sổ Terminal hiện **“ỨNG DỤNG HỌC NGOẠI NGỮ — ĐANG CHẠY”** và **Chrome** (nếu có, nếu không thì trình duyệt mặc định) mở
   **http://localhost:8790/app/**. Trang cũ vẫn ở **http://localhost:8790/**.
5. **Giữ cửa sổ Terminal mở** trong lúc học.

Mẹo: kéo `START-MAC.command` vào Dock (bên phải vạch ngăn) để mở nhanh.

## 4. Dừng an toàn

Nhấn **Control+C** trong cửa sổ Terminal (hoặc đóng cửa sổ, chọn *Terminate*). Dữ liệu đã lưu ngay khi học, không mất.

## 5. Microphone và giọng đọc

- Lần đầu ghi âm: trình duyệt hỏi quyền micro → **Allow**. Nếu macOS hỏi cho phép trình duyệt dùng micro → **OK**
  (kiểm tra ở **System Settings → Privacy & Security → Microphone**).
- Giọng đọc: **System Settings → Accessibility → Spoken Content → System Voice → Manage Voices**,
  tải giọng **Chinese (China mainland)** (ví dụ Tingting/Lili, bản *Enhanced/Premium* hay hơn) và giọng tiếng Anh.
  Chọn giọng trong ứng dụng: **Cài đặt → Giọng đọc**.

## 6. Dữ liệu và sao lưu

- Dữ liệu học nằm trong trình duyệt của **địa chỉ http://localhost:8790**: luôn mở bằng file START.
  Safari và Chrome là **hai kho riêng** — nên chọn một trình duyệt cố định.
- Ứng dụng **tự sao lưu ra ổ đĩa** vào `Documents/HocNgoaiNgu-DuLieu` (khi mở và mỗi 10 phút nếu có thay đổi).
- **Cài đặt → Sao lưu trên ổ đĩa → Sao lưu kèm ghi âm** để có bản đầy đủ. Khôi phục: chọn bản → **Khôi phục → Gộp**.

Xem thêm: [Chuyển dữ liệu giữa Windows và Mac](CHUYEN-MAY.md) · [Giới hạn theo trình duyệt](GIOI-HAN-TRINH-DUYET.md)

## Gặp lỗi

| Thông báo | Cách xử lý |
|---|---|
| “CHƯA TÌM THẤY PYTHON 3.8…” | Làm bước 1, rồi bấm đúp lại file START |
| “cổng 8790 đang bị chương trình khác dùng” | Tắt chương trình đó hoặc khởi động lại máy. Không đổi cổng |
| “ĐANG CHẠY sẵn” | Đã có cửa sổ máy chủ khác — dùng nó |
| Trang trắng | Kiểm tra cửa sổ Terminal còn mở; tải lại trang (⌘+Shift+R) |
