# Chuyển dữ liệu giữa Windows và Mac

Hai máy **không tự đồng bộ**. Mỗi máy (mỗi trình duyệt) có một kho dữ liệu riêng; bạn chuyển bằng file sao lưu.

## Thói quen khuyến nghị: “Rời máy thì lưu — đến máy thì khôi phục”

**Trước khi rời máy A**
1. Ứng dụng → **Cài đặt → Sao lưu trên ổ đĩa → Sao lưu kèm ghi âm** (hoặc *Không kèm ghi âm* nếu chỉ cần tiến độ, file nhỏ hơn).
2. Bấm **Mở thư mục** → vào `day-du` → chép file mới nhất (`day-du-…json`) sang USB / OneDrive / iCloud Drive / Google Drive / email cho chính mình.

**Khi đến máy B**
1. Chép file đó vào thư mục `Documents/HocNgoaiNgu-DuLieu/day-du/` của máy B.
2. Mở ứng dụng → **Cài đặt → Sao lưu trên ổ đĩa** → file vừa chép hiện trong danh sách → **Khôi phục → Gộp**.
   (Hoặc **Dữ liệu & sao lưu → Nhập bản sao lưu → Chọn file** — chọn file ở bất kỳ đâu.)

## Gộp hoạt động thế nào

- Với mỗi từ/câu: giữ bản **mới hơn** (theo thời điểm cập nhật). Học trên cả hai máy xen kẽ vẫn gộp đúng phần lớn trường hợp.
- Lịch sử ôn tập: cộng thêm những lượt chưa có, **không nhân đôi** khi nhập lại cùng file.
- Bản ghi âm, video, transcript: thêm những gì máy này chưa có.
- Trước mỗi lần nhập, ứng dụng tự tạo bản sao lưu nội bộ để quay lại được.

## Giới hạn cần biết (chưa xử lý)

- **Xóa không được chuyển sang máy kia.** Xóa một bản ghi âm/từ tự thêm trên máy A, rồi gộp file từ máy B (có mục đó) → mục đó xuất hiện lại.
- **Thay thế** (khác Gộp) xóa toàn bộ dữ liệu hiện tại rồi nạp file — chỉ dùng khi chắc file là bản mới nhất.
- Đồng hồ hai máy lệch nhiều có thể làm phép so “mới hơn” sai. Để giờ tự động trên cả hai máy.
- Bản ghi âm làm trên Chrome/Edge (định dạng WebM) có thể **không phát được trong Safari** — xem [giới hạn trình duyệt](GIOI-HAN-TRINH-DUYET.md).

## Có thể đặt thư mục sao lưu vào OneDrive/iCloud không?

Được — khi đó file tự sang máy kia, nhưng **việc khôi phục vẫn do bạn bấm**. Đặt biến môi trường `HOCNGOAINGU_DATA`
trỏ tới thư mục mong muốn trước khi chạy file START. Lưu ý: hai máy cùng ghi bản tự động *cùng tên trong cùng ngày*
vào một thư mục chung sẽ ghi đè nhau — vì vậy hãy dựa vào bản **đầy đủ** (tên có giờ phút, không bao giờ trùng) để chuyển máy.

## Không đưa dữ liệu lên GitHub

Repository là **công khai**. Thư mục `HocNgoaiNgu-DuLieu` nằm ngoài thư mục mã nguồn và đã được chặn trong `.gitignore`.
