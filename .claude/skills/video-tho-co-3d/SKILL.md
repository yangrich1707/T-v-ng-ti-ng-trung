---
name: video-tho-co-3d
description: Dựng video 3D minh họa thơ cổ hoặc câu chuyện cổ phong theo phong cách nét vàng trên nền chàm (鎏金, 国风, tranh sơn mài, đêm hoa đăng) bằng Three.js, máy quay bay liền một cú, chữ thư pháp hiện theo nhạc, xuất MP4. Dùng khi người dùng muốn "làm video thơ Đường/thơ Tống", "video cổ phong 3D", "video kiểu nét vàng", "làm video giống mẫu này" kèm một clip có lầu các, đèn lồng, trăng, chữ Hán dọc; hoặc đưa một bài thơ và muốn có video, kể cả khi không nhắc tới 3D hay Three.js. Không dùng để dịch, lồng tiếng hay làm phụ đề cho video có sẵn.
---

# Video thơ cổ 3D

Biến một bài thơ thành phim ngắn 10–40 giây: thế giới 3D thật dựng bằng code, máy quay bay xuyên qua, chữ thơ rơi đúng nhịp nhạc. Ưu điểm so với AI tạo video: chữ Hán luôn đúng, kiến trúc không biến dạng, sửa được từng chi tiết.

Thứ làm video hay là **một ý đạo diễn**, không phải số lượng hiệu ứng. Dành công sức cho bước 1 trước khi viết code.

## Bộ khung có sẵn (`assets/khung/`)

| File | Vai trò |
|---|---|
| `src/loi.js` | bút nét vàng `Net`, mảng màu `Mang`, máy quay `duongMay`, hậu kỳ `MayChieu` |
| `src/mo-dun.js` | `lau`, `cong`, `cau`, `lieu`, `thuyen`, `nhaNen`, `mai`, `lanCan` |
| `src/khong-khi.js` | trời, trăng, núi, mây, nước, đèn lồng, đèn trời, pháo hoa, sao rơi vẽ nhà, cánh hoa |
| `src/nguoi.js`, `src/chu.js` | người phẳng viền vàng, chữ thư pháp và phụ đề |
| `kich-ban/toi-gian.js` | khung ~35 dòng để bắt đầu bài mới (静夜思) |
| `kich-ban/mau.js` | ví dụ đầy đủ (生查子·元夕, 27,5 giây, 8 câu) |
| `xuat.mjs`, `nhac.py`, `kiem-tra.sh` | xuất video, tạo nhạc, kiểm tra lỗi |

Cần Node, ffmpeg, Python có numpy, Playwright kèm Chromium. Không cần GPU để xuất; có GPU thì xem trước mượt hơn.

## Quy trình

### 1. Chốt ý đạo diễn và kịch bản
Đọc `references/dao-dien.md`. Viết kịch bản dạng bảng (giây, câu thơ, hình, máy quay, nhạc) và **một câu** nói rõ ý đạo diễn. Cho người dùng xem bảng trước khi dựng nếu họ chưa nói rõ mong muốn; nếu họ bảo cứ làm thì làm luôn.

Kiểm tra lại nguyên văn bài thơ và tên tác giả. Nếu không chắc một chữ, hỏi hoặc tra; chữ sai trong video thơ là lỗi nặng nhất.

Nếu người dùng đưa clip mẫu: học nhịp, bố cục, kỹ thuật; không chép lại y nguyên cảnh, và không dùng lại nhạc của clip. Nói điều này với họ một câu.

### 2. Tạo dự án ngoài repo
```bash
cp -r <thư mục skill>/assets/khung "$W/phim" && cd "$W/phim" && npm install
cp kich-ban/toi-gian.js kich-ban/<ten-bai>.js
```

### 3. Dựng thô, xem ảnh tĩnh
Dựng khối chính và đường máy quay trước, chi tiết sau. Sau mỗi lần sửa, chụp vài mốc rồi **mở ảnh ra xem thật**:
```bash
node xuat.mjs --phim <ten-bai> --anh 1,3,5,8,12 --w 960 --h 540     # → bang.jpg và anh/*.jpg
```
Hàm, tham số và các lỗi hay gặp: `references/ky-thuat.md`. Đọc trước khi viết mô-đun mới hoặc sửa shader.

### 4. Nhạc
`nhac.py` tổng hợp đàn tranh và trống, mỗi chữ thơ rơi đúng một nốt, không vướng bản quyền. Truyền đúng giây bắt đầu từng câu như trong kịch bản. Nếu người dùng có nhạc riêng: đo nhịp trước, rồi chỉnh mốc kịch bản theo nhạc.
```bash
python3 nhac.py --dai 27.5 --bpm 96 --cau 2.5,5,7.5,10 --vang-tu 12.5 --no 1.55 --ra nhac.wav
```

### 5. Kiểm tra chuyển động bằng bản nhỏ
Ảnh tĩnh không lộ lỗi chuyển động (máy quay xuyên đèn, vật bật tắt đột ngột). Xuất bản nhỏ rồi quét:
```bash
node xuat.mjs --phim <ten-bai> --w 480 --h 270 --fps 10 --nhac nhac.wav --ra thu.mp4 && bash kiem-tra.sh thu.mp4
```
Xem lại từng giây được báo. Chớp pháo hoa cũng bị báo và là bình thường; các mốc khác phải giải thích được hoặc sửa.

### 6. Xuất bản cuối (mặc định 4K)
Xuất thật ở 3840×2160, không phóng to từ bản nhỏ; chỉ hạ xuống 1080p khi người dùng yêu cầu. Chạy nền vì lâu. Mỗi khung độc lập nên dừng giữa chừng rồi chạy lại sẽ làm tiếp. Nếu đã sửa code sau lần xuất trước, xóa thư mục `khung-*` của chính lần xuất đó, nếu không khung cũ và mới sẽ lẫn nhau.
```bash
node xuat.mjs --phim <ten-bai> --w 3840 --h 2160 --fps 30 --crf 20 --nhac nhac.wav --ra <ten-bai>.mp4
```
Video dọc cho TikTok/Reels: `--w 2160 --h 3840`, nhưng phải chỉnh lại góc máy và cỡ chữ vì khung hẹp hơn nhiều.

### 7. Bàn giao
Gửi MP4. Nói rõ: thời lượng, độ phân giải, nhạc tự tổng hợp hay nhạc của ai, điều gì chưa đạt. Hỏi người dùng muốn đổi gì bằng từ ngữ hình ảnh ("chậm lại ở trăng", "ít đèn hơn"), không hỏi về code.

## Danh sách kiểm trước khi giao
- Chữ Hán đúng từng chữ, đúng thứ tự cột (phải sang trái), đọc được khi đè lên mái nhà.
- Khoảnh khắc đạo diễn nhìn là hiểu, không cần giải thích.
- Không khung nào cháy trắng; viền vàng trên áo sáng màu còn thấy.
- Máy quay không xuyên vật; không chỗ nào lộ mép nền.
- Chữ và chuyển cảnh rơi đúng phách.
