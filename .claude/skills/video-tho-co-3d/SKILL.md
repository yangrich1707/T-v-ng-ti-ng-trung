---
name: video-tho-co-3d
description: Dựng video 3D minh họa thơ cổ hoặc câu chuyện cổ phong theo phong cách nét vàng trên nền chàm (鎏金, 国风, tranh sơn mài, đêm hoa đăng) bằng Three.js, máy quay bay liền một cú, chữ thư pháp hiện theo nhạc, xuất MP4. Dùng khi người dùng muốn "làm video thơ Đường/thơ Tống", "video cổ phong 3D", "video kiểu nét vàng", "làm video giống mẫu này" kèm một clip có lầu các, đèn lồng, trăng, chữ Hán dọc; khi muốn video kiểu này về di tích Việt Nam (Văn Miếu – Quốc Tử Giám, Hoàng thành Thăng Long, Đoan Môn, Cột cờ Hà Nội, đình chùa, thành cổ, cung điện), kể cả khi họ chỉ gửi một thư mục ảnh di tích; hoặc đưa một bài thơ và muốn có video, kể cả khi không nhắc tới 3D hay Three.js. Không dùng để dịch, lồng tiếng hay làm phụ đề cho video có sẵn.
---

# Video thơ cổ 3D

Biến một bài thơ hoặc câu chuyện một di tích thành phim ngắn 10–60 giây: thế giới 3D thật dựng bằng code, máy quay bay xuyên qua, chữ thơ rơi đúng nhịp nhạc. Ưu điểm so với AI tạo video: chữ Hán luôn đúng, kiến trúc không biến dạng, sửa được từng chi tiết.

Thứ làm video hay là **một ý đạo diễn**, không phải số lượng hiệu ứng. Dành công sức cho bước 1 trước khi viết code.

## Bộ khung có sẵn (`assets/khung/`)

| File | Vai trò |
|---|---|
| `src/loi.js` | bút nét vàng `Net`, mảng màu `Mang`, máy quay `duongMay`, hậu kỳ `MayChieu` |
| `src/mo-dun.js` | `lau`, `cong`, `cau`, `lieu`, `thuyen`, `nhaNen`, `mai`, `lanCan` |
| `src/khong-khi.js` | trời, trăng, núi, mây, nước, đèn lồng, đèn trời, hoa đăng, pháo hoa (tròn, liễu rủ, hình sen), sao rơi vẽ nhà, cánh hoa |
| `src/rong.js` | `rong`, `caChep` uốn theo đường bay bất kỳ, `matRong` mắt rồng quay cận, `hinhCa` làm phù điêu, `buiVang` bụi vàng theo sau |
| `src/cot-co.js` | `cotCo` Cột cờ Hà Nội đúng số đo, `coToQuoc` quốc kỳ Việt Nam đúng quy cách, bay trong gió |
| `src/van-mieu.js` | kiến trúc Việt: `khueVan`, `congChinh`, `nhaGian`, `nhaBia`, `biaRua`, `tuong`, `lanCanDa`, `cayCo`, `coHoi`, `bien`, `chomKhue` |
| `src/hoang-thanh.js` | kiến trúc thành quách: `doanMon`, `cuaBac` (có hai vết đạn), `themRong` thềm rồng đá, `dienKinhThien` (phỏng dựng), `hauLau`, `thuyenNgu`, tường nhiều cửa vòm `tuongVom`, tường nhận trình chiếu `vatTuong` |
| `src/ky-xao.js` | kỹ xảo dùng lại được: sân ướt phản chiếu, khói, mảnh vỡ, tia đèn sân khấu, đám đông bóng đen, dựng/tan công trình bằng ánh sáng, đá nứt vàng, hố khảo cổ rơi qua từng triều, thành phố mọc lan, minh châu |
| `src/nguoi.js`, `src/chu.js` | người phẳng viền vàng, chữ thư pháp, phụ đề, câu hỏi lớn lúc mở đầu (`hoi`), chữ tên phim cỡ lớn (`lon`), chớp toàn khung (`choi`) |
| `kich-ban/toi-gian.js` | khung ~35 dòng để bắt đầu bài mới (静夜思) |
| `kich-ban/mau.js` | ví dụ đầy đủ (生查子·元夕, 27,5 giây, 8 câu) |
| `kich-ban/van-mieu.js` | ví dụ di tích Việt Nam (Văn Miếu, 47,5 giây: mắt rồng hoá thành sao trên lá cờ, lời văn bia 1442, đèn tắt rồi sáng lại, cá chép hoá rồng, pháo hoa) |
| `kich-ban/hoang-thanh.js` | ví dụ dài và nhiều kỹ xảo nhất (Hoàng thành Thăng Long, 55 giây, 1010 → nay → rơi qua 13 thế kỷ → 1882 → 1886 → rồng đá tỉnh giấc) |
| `dan.py`, `kich-ban/*.nhac.py` | dàn nhạc bằng nhạc cụ thu mẫu thật, và hai bản nhạc ví dụ viết riêng cho hai phim trên |
| `xuat.mjs`, `nhac.py`, `kiem-tra.sh` | xuất video, nhạc tổng hợp nhanh, kiểm tra lỗi |

Cần Node, ffmpeg, Python có numpy, Playwright kèm Chromium. Không cần GPU để xuất; có GPU thì xem trước mượt hơn.

## Quy trình

### 1. Chốt ý đạo diễn và kịch bản
Đọc `references/dao-dien.md`. Viết kịch bản dạng bảng (giây, câu thơ, hình, máy quay, nhạc) và **một câu** nói rõ ý đạo diễn. Cho người dùng xem bảng trước khi dựng nếu họ chưa nói rõ mong muốn; nếu họ bảo cứ làm thì làm luôn.

Kiểm tra lại nguyên văn bài thơ và tên tác giả. Nếu không chắc một chữ, hỏi hoặc tra; chữ sai trong video thơ là lỗi nặng nhất.

Với di tích có thật: tìm ảnh chụp trước (Wikimedia Commons), đếm gian, trụ, lớp mái và ước kích thước từ người đứng trong ảnh rồi mới dựng. Công trình nổi tiếng mà sai tỉ lệ thì ai cũng nhận ra. Ảnh chỉ để tham khảo, không đưa vào phim nếu chưa xét giấy phép. Ảnh người dùng tự gửi cũng vậy: gói ảnh gom trên mạng thường có dấu bản quyền và mặt khách tham quan, hãy nói với họ là đã dựng lại thay vì dán ảnh. Ghi lại chỗ nào giản lược để nói khi bàn giao.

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
Hai cách, đều không vướng bản quyền. Nếu người dùng có nhạc riêng: đo nhịp trước, rồi chỉnh mốc kịch bản theo nhạc.

**Phim giao thật: viết cho dàn nhạc** (`dan.py`). Nhạc cụ là tiếng thu mẫu thật nên đầy và sang hơn hẳn. Chép `kich-ban/van-mieu.nhac.py` (trang nhã) hoặc `kich-ban/hoang-thanh.nhac.py` (hùng tráng, kèn và trống lớn) làm khung, soạn lại giai điệu và đặt từng cú đánh đúng giây trong kịch bản. Xem "Nhạc" trong `references/ky-thuat.md`.
```bash
apt-get install -y fluidsynth musescore-general-soundfont-lossless && python3 kich-ban/van-mieu.nhac.py nhac.wav --rieng
```

**Nháp, hoặc máy không cài thêm được: `nhac.py`** tổng hợp đàn tranh và trống, mỗi chữ thơ rơi đúng một nốt. Truyền đúng giây bắt đầu từng câu như trong kịch bản.
```bash
python3 nhac.py --dai 27.5 --bpm 96 --cau 2.5,5,7.5,10 --vang-tu 12.5 --no 1.55 --ra nhac.wav
```
Tùy chọn: câu dài ngắn khác nhau thì ghi `giây:số-chữ` (`--cau 15:7,18.125:9`); đoạn chưa có chữ cũng cần câu đàn, nếu không chỉ nghe thấy trống; `--chuong 1.25` tiếng chuông, `--im 25-28.7` khoảng lặng, `--sang-lai 28.75` đầy trở lại, `--thang 0,2,5,7,9` màu Bắc Việt Nam. Cho cao trào: `--hoi 35-37.5` trống hội dồn dần, `--cao-trao 37.5` từ đó trống và đàn dày nhất, `--nuoc`, `--gio` tiếng nước vỡ và gió lướt.

### 5. Kiểm tra chuyển động bằng bản nhỏ
Ảnh tĩnh không lộ lỗi chuyển động (máy quay xuyên đèn, vật bật tắt đột ngột). Xuất bản nhỏ rồi quét:
```bash
node xuat.mjs --phim <ten-bai> --w 480 --h 270 --fps 10 --nhac nhac.wav --ra thu.mp4 && bash kiem-tra.sh thu.mp4
```
Xem lại từng giây được báo. Chớp pháo hoa cũng bị báo và là bình thường; các mốc khác phải giải thích được hoặc sửa.

### 6. Xuất bản cuối (mặc định 4K)
Xuất thật ở 3840×2160, không phóng to từ bản nhỏ; chỉ hạ xuống 1080p khi người dùng yêu cầu. Chạy nền vì lâu. Mỗi khung độc lập nên dừng giữa chừng rồi chạy lại sẽ làm tiếp. Nếu code đã đổi, `xuat.mjs` tự bỏ khung cũ và vẽ lại từ đầu; vì vậy đừng sửa code trong lúc đang xuất bản cuối.
```bash
node xuat.mjs --phim <ten-bai> --w 3840 --h 2160 --fps 30 --crf 20 --nhac nhac.wav --ra <ten-bai>.mp4
```
Video dọc cho TikTok/Reels: `--w 2160 --h 3840`, nhưng phải chỉnh lại góc máy và cỡ chữ vì khung hẹp hơn nhiều.

### 7. Bàn giao
Gửi MP4. Nói rõ: thời lượng, độ phân giải, nhạc tự soạn hay nhạc của ai, điều gì chưa đạt. Không nghe được bằng tai thì nói rõ là nhạc mới chỉ được kiểm bằng số đo. Hỏi người dùng muốn đổi gì bằng từ ngữ hình ảnh ("chậm lại ở trăng", "ít đèn hơn"), không hỏi về code.

## Danh sách kiểm trước khi giao
- Chữ Hán đúng từng chữ, đúng thứ tự cột (phải sang trái), đọc được khi đè lên mái nhà.
- Khoảnh khắc đạo diễn nhìn là hiểu, không cần giải thích.
- Hai giây đầu có chuyển động mạnh, một câu hỏi hoặc hình lạ, và có tiếng ngay khung đầu (xem "Hai giây đầu" trong `references/dao-dien.md`).
- Có ít nhất một cảnh khiến người xem muốn tua lại. Phim đúng và đẹp nhưng đều đều thì vẫn bị chê nhạt (xem "Cao trào" trong `references/dao-dien.md`).
- Không khung nào cháy trắng; viền vàng trên áo sáng màu còn thấy.
- Máy quay không xuyên vật; không chỗ nào lộ mép nền.
- Chữ và chuyển cảnh rơi đúng phách.
