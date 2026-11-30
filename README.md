# Từ vựng tiếng Trung

Dự án hỗ trợ học và ôn tập **từ vựng tiếng Trung** dành cho người Việt.

> ⚠️ Dự án đang ở giai đoạn khởi tạo. Các mục dưới đây là định hướng ban đầu và sẽ được cập nhật khi có mã nguồn/nội dung thực tế.

## Mục tiêu

- Tập hợp từ vựng tiếng Trung kèm **chữ Hán**, **pinyin** và **nghĩa tiếng Việt**.
- Sắp xếp từ vựng theo chủ đề hoặc theo cấp độ (ví dụ: HSK 1–6).
- Giúp việc ôn tập có hệ thống và dễ tra cứu.

## Định dạng dữ liệu dự kiến

| Chữ Hán | Pinyin | Nghĩa tiếng Việt | Ví dụ |
|---------|--------|------------------|-------|
| 你好 | nǐ hǎo | xin chào | 你好，我叫小明。 |
| 谢谢 | xièxie | cảm ơn | 谢谢你的帮助。 |

**Xem trang web:** https://yangrich1707.github.io/T-v-ng-ti-ng-trung/

## Cách học

Mỗi câu hiện **tiếng Việt** ở trên, bên dưới là các ô trống để gõ lại câu **tiếng Trung**, rồi câu **tiếng Anh**.

- Tiếng Trung: gõ **pinyin không dấu** (vd: `nihao`, `ü` gõ `v` hoặc `u`) hoặc gõ thẳng chữ Hán.
- Gõ đúng thì tự chuyển sang ô sau. `Enter` để kiểm tra, `Shift+Enter` để xem gợi ý, `Ctrl+Enter` để nghe đọc.
- Từ màu cam là **từ mới** của câu. Câu được xếp từ dễ tới khó: HSK1 → HSK5, tiếng Anh A1 → B2 (khoảng IELTS 6.0).
- Bấm ★ để lưu câu khó, rồi ôn lại trong mục "Đã đánh dấu". Tiến độ được lưu trên trình duyệt.

## Cấu trúc thư mục

| File | Nội dung |
|------|----------|
| `index.html`, `style.css`, `app.js` | Giao diện và logic luyện tập |
| `data.js` | Dữ liệu câu — thêm câu mới vào đây |
| `vendor/pinyin-pro.js` | Thư viện chuyển chữ Hán → pinyin (MIT) |

## Thêm câu mới

Mở `data.js` và thêm một dòng `[cấp HSK, "câu tiếng Việt", "câu tiếng Trung", "câu tiếng Anh"]`:
các từ cách nhau bằng dấu cách, dấu `*` đánh dấu từ mới, dấu câu viết tách riêng.
Nếu pinyin tự động bị sai với chữ đa âm, ghi đè bằng ngoặc vuông: `长[zhǎng]`, `名字[míng_zi]`.

## Đóng góp

Mọi góp ý, bổ sung hoặc sửa lỗi từ vựng đều được hoan nghênh. Bạn có thể mở **Issue** hoặc gửi **Pull Request**.

## Giấy phép

_Chưa xác định._
