# Dùng ứng dụng trên Windows

Ứng dụng chạy hoàn toàn trên máy bạn: không cần tài khoản, hosting hay Claude Code.
Cần Internet chỉ khi xem video YouTube (và giọng đọc “Online” của Edge nếu bạn chọn).

## 1. Python (một lần)

Không cần làm trước: khi bấm đúp `START-WINDOWS.bat` mà máy chưa có Python, file sẽ hỏi **“Cài Python tự động? Y/N”** — nhấn **Y** (cần Internet, vài phút). Nếu máy không hỗ trợ cài tự động, trang tải Python tự mở và làm theo hướng dẫn dưới đây.


1. Kiểm tra: bấm phím Windows, gõ `cmd`, Enter, rồi gõ `py --version`.
   Thấy `Python 3.8` trở lên (ví dụ `Python 3.13.1`) là đã có, chuyển sang bước 2.
2. Chưa có: mở https://www.python.org/downloads/ → **Download Python 3.x** → chạy file cài.
   **Quan trọng:** ở màn hình đầu tiên, đánh dấu ô **“Add python.exe to PATH”**, rồi bấm **Install Now**.
   (Hoặc mở Microsoft Store, tìm “Python 3.13”, bấm **Get**.)

## 2. Lấy mã nguồn về máy (một lần)

- **Cách đơn giản:** tải thẳng **https://github.com/yangrich1707/T-v-ng-ti-ng-trung/archive/refs/heads/main.zip**.
  (Đừng dùng nút *Code → Download ZIP* trên trang repo khi nhánh mặc định chưa phải `main` — nó sẽ tải bản cũ.)
  Bấm chuột phải file ZIP → **Extract All…** → chọn nơi cố định, ví dụ `Documents\HocNgoaiNgu-App`.
- **Nếu có Git:** `git clone -b main https://github.com/yangrich1707/T-v-ng-ti-ng-trung.git` (cập nhật sau này bằng `git pull`).

## 3. Mở ứng dụng (mỗi lần học)

1. Vào thư mục vừa giải nén, **bấm đúp `START-WINDOWS.bat`**.
2. Lần đầu Windows có thể hiện “Windows protected your PC” → **More info** → **Run anyway** (hoặc hộp “Open File – Security Warning” → **Run**).
   Nếu tường lửa hỏi cho phép Python: chọn **Cancel/Hủy** cũng được — máy chủ chỉ chạy trong máy, không cần mạng ngoài.
3. Cửa sổ đen hiện **“ỨNG DỤNG HỌC NGOẠI NGỮ — ĐANG CHẠY”** và **Chrome** (nếu có, nếu không thì trình duyệt mặc định) tự mở
   **http://localhost:8790/app/**. Trang cũ vẫn ở **http://localhost:8790/**.
4. **Giữ cửa sổ đen mở** trong lúc học (có thể thu nhỏ).

Mẹo: chuột phải `START-WINDOWS.bat` → **Send to → Desktop (create shortcut)** để có biểu tượng trên màn hình nền.

## 4. Dừng an toàn

Nhấn **Ctrl+C** trong cửa sổ đen (hoặc bấm ✕ đóng cửa sổ). Dữ liệu đã lưu ngay khi bạn học, nên dừng lúc nào cũng không mất.

## 5. Microphone và giọng đọc

- Lần đầu ghi âm, trình duyệt hỏi quyền micro → **Allow/Cho phép**.
  Lỡ chặn: bấm biểu tượng ổ khóa/cài đặt cạnh thanh địa chỉ → Microphone → Allow → tải lại trang.
- Giọng tiếng Trung: **Settings → Time & language → Language & region → Add a language → 中文(简体)**, đánh dấu *Text-to-speech*.
  Edge có sẵn giọng “Online (Natural)” rất tự nhiên (cần Internet). Chọn giọng trong ứng dụng: **Cài đặt → Giọng đọc**.

## 6. Dữ liệu và sao lưu

- Dữ liệu học nằm trong trình duyệt (IndexedDB) của **địa chỉ http://localhost:8790** — luôn mở bằng file START để đúng địa chỉ này.
  Mở bằng `127.0.0.1`, cổng khác, trình duyệt khác hoặc tab ẩn danh = một kho trống (dữ liệu không mất, chỉ là ở chỗ khác).
- Ứng dụng **tự sao lưu ra ổ đĩa** vào `Documents\HocNgoaiNgu-DuLieu` (khi mở và mỗi 10 phút nếu có thay đổi, mỗi ngày một file).
  Bản này còn nguyên kể cả khi bạn xóa dữ liệu duyệt web hay gỡ trình duyệt.
- **Cài đặt → Sao lưu trên ổ đĩa → Sao lưu kèm ghi âm**: bản đầy đủ (gồm bản ghi âm), không bao giờ bị ghi đè.
- Khôi phục: **Cài đặt → Sao lưu trên ổ đĩa →** chọn bản → **Khôi phục → Gộp**.

Xem thêm: [Chuyển dữ liệu giữa Windows và Mac](CHUYEN-MAY.md) · [Giới hạn theo trình duyệt](GIOI-HAN-TRINH-DUYET.md)

## Gặp lỗi

| Thông báo | Cách xử lý |
|---|---|
| “CHƯA TÌM THẤY PYTHON 3.8…” | Làm lại bước 1, nhớ đánh dấu *Add python.exe to PATH*; đóng và mở lại file START |
| “cổng 8790 đang bị chương trình khác dùng” | Tắt chương trình đó hoặc khởi động lại máy. Không đổi cổng — đổi cổng sẽ không thấy dữ liệu cũ |
| “ĐANG CHẠY sẵn” | Đã có một cửa sổ máy chủ khác — dùng nó; trình duyệt được mở lại |
| Trang trắng / không tải | Kiểm tra cửa sổ đen còn mở; tải lại trang (Ctrl+F5) |
