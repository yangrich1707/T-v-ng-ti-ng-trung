# Giai đoạn 1 — Phân tích

## Dự án hiện tại
Repo `T-v-ng-ti-ng-trung` là dự án **từ vựng tiếng Trung** và mới chỉ có README + CLAUDE.md, chưa có mã nguồn.
Ứng dụng IELTS tạm được đặt trong thư mục `ielts-app/` để không lẫn với dự án tiếng Trung.

## Dữ liệu lộ trình
`data/roadmap.json` gồm 96 buổi, trích nguyên văn từ hai ảnh. Đã kiểm tra bằng script:
- Có đủ 96 buổi, không trùng ngày, ngày nào cũng rơi vào T2–T6.
- 8 buổi được đánh dấu đã học, khớp với "8/96" trong ảnh.
- Điểm bài tập gốc: Bài 4 đạt 76%, Bài 5 đạt 72%.
- Phân bổ: ngữ pháp 23, ôn tập 18, Writing 12, từ vựng 10, Listening 8, Reading 8, Speaking 8, thi thử 6, phát âm 3.
- Những ô bị cắt chữ được đánh dấu ở trường `unclear`. Có 2 ô **cần xác nhận**: 03/02 (Reading 1) và 31/03 (Writing 11).

## Kiến trúc đề xuất
- Next.js (App Router) + TypeScript + Tailwind + shadcn/ui + Lucide + Recharts.
- Supabase: Postgres, Auth với một tài khoản, RLS gắn theo `auth.uid()`, migrations SQL.
- Lộ trình gốc là file JSON chỉ đọc. Phần chỉnh sửa và mở rộng lưu riêng thành lớp đè (overlay) trong DB, nên bản gốc không bao giờ bị sửa.
- Dữ liệu học tập dùng ID do client sinh (UUID) và upsert, nhờ vậy không tạo bản ghi trùng.
  Có hàng đợi offline lưu ở IndexedDB, đẩy lên khi có mạng lại. Mỗi bản ghi có `updated_at` để không lấy dữ liệu cũ ghi đè dữ liệu mới.
- AI (tạo bài tập, chấm Writing/Speaking) chạy qua API route phía server, key nằm trong `.env.local`.
  Kết quả tạo ra được lưu vào DB, mỗi bài chỉ tạo một lần.
- Báo cáo thứ 7 được tạo lúc mở app nếu tuần đó chưa có báo cáo. Không dùng tác vụ nền.
