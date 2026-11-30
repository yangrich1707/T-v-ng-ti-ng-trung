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

- **1385 câu**, xếp từ dễ tới khó, câu dài dần theo cấp:

  | Cấp | Số câu | Tiếng Anh |
  |-----|-------:|-----------|
  | HSK 3.0 cấp 1 | 231 | A1 |
  | HSK 3.0 cấp 2 | 327 | A2 |
  | HSK 3.0 cấp 3 | 338 | B1 |
  | HSK 3.0 cấp 4 | 294 | IELTS 5.0–5.5 |
  | HSK 3.0 cấp 5 | 195 | IELTS 6.0 |

  Mỗi câu có một **từ mới** (màu cam). Từ mới tiếng Trung được đối chiếu với danh sách từ HSK 3.0 (2021) để đúng cấp.
  Từ cấp 3 trở lên, câu xoay quanh các chủ đề hay gặp trong IELTS: giáo dục, việc làm, môi trường, công nghệ, sức khỏe, xã hội.
- Tiếng Trung: gõ **pinyin không dấu** (vd: `nihao`, `ü` gõ `v` hoặc `u`) hoặc gõ thẳng chữ Hán.
- **Gõ cả câu** hoặc **Chỉ gõ từ mới** (nhanh hơn với câu dài).
- Câu nào gõ sai hoặc phải xem gợi ý sẽ vào mục **Cần ôn lại**. Làm lại đúng hết thì câu tự rời mục.
- Bấm ★ để lưu câu muốn xem lại. Tiến độ được lưu trên trình duyệt.
- Phím tắt: `Enter` kiểm tra / câu tiếp, `Shift+Enter` gợi ý, `Ctrl+Enter` (macOS: `⌘+Enter`) nghe đọc.

## Cấu trúc thư mục

| File | Nội dung |
|------|----------|
| `index.html`, `style.css`, `app.js` | Giao diện và logic luyện tập |
| `data/hsk1.js` … `data/hsk5.js` | Dữ liệu câu theo cấp — thêm câu mới vào đây |
| `vendor/pinyin-pro.js` | Thư viện chuyển chữ Hán → pinyin (MIT) |

## Thêm câu mới

Mở file của cấp tương ứng trong `data/` và thêm một dòng `[cấp, "câu tiếng Việt", "câu tiếng Trung", "câu tiếng Anh"]`:
các từ cách nhau bằng dấu cách, dấu `*` đặt ở đầu từ mới, dấu câu viết tách riêng.
Nếu pinyin tự động bị sai với chữ đa âm, ghi đè bằng ngoặc vuông: `长[zhǎng]`, `得[de]`, `名字[míng_zi]`.

## Đóng góp

Mọi góp ý, bổ sung hoặc sửa lỗi từ vựng đều được hoan nghênh. Bạn có thể mở **Issue** hoặc gửi **Pull Request**.

## Giấy phép

_Chưa xác định._
