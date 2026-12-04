# Báo cáo kiểm thử — ứng dụng mới `app/` (nhánh `claude/peaceful-planck-h11ibp` → `main`)

Ngày 04/12/2026. Kiểm thử tự động bằng Playwright + Chromium: **desktop 1280×860** và **iPhone 13 (giả lập)**, có chế độ tối.
Chromium giả lập **không phải Safari thật**. Giọng đọc, micro, cài PWA và trình phát YouTube thật phải được thử trên iPhone sau khi có đường dẫn GitHub Pages.

## 1. Đã làm trong đợt này

| Phần | Nội dung | Kết quả kiểm thử |
|---|---|---|
| **Luyện câu**: đọc & ghi âm | 1.385 câu mỗi ngôn ngữ, lọc theo cấp, theo Chưa học / Cần ôn / Câu khó / ★. Ẩn/hiện bản dịch và pinyin (zh) hoặc IPA theo từ điển (en). Nghe, nghe chậm 0,6×, ghi âm, nghe lại, so sánh “mẫu → của tôi”, tự đánh giá 3 mức để xếp lịch ôn | ✅ Ghi âm 1,7 giây được lưu (audio/mp4); bật/tắt pinyin và dịch không làm mất bản đang ghi; ★/Câu khó được lưu |
| **Luyện câu**: nghe chép | Giữ cách chơi của trang cũ: gõ từng từ bằng pinyin không dấu hoặc chữ Hán, an toàn với bộ gõ tiếng Trung, Enter kiểm tra, Shift+Enter gợi ý, gõ cả câu hoặc chỉ từ mới, tự đọc khi xong | ✅ Gõ đúng hết → “đúng hết, ôn lại sau 2 ngày”; gõ sai → ô rung đỏ; gợi ý → câu vào mục Câu khó |
| **Luyện nghe** | Nghe hiểu (nghe → hiện câu và dịch → tự đánh giá) và nghe điền từ. Tốc độ 0,6/0,8/1/1,2×, đếm số lần nghe, luôn hiện hoặc ẩn transcript và bản dịch, tiến độ nghe | ✅ Điền sai → báo lỗi; điền đúng → “Chính xác!”; tiến độ “Đã luyện nghe 1/1.385 câu” |
| **Shadowing Studio** | 7 chế độ: Listen, Repeat, Shadowing (ghi âm trong lúc phát), Recording, Blind (chữ bị làm mờ), Slow (0,6×), Loop (3/5/10 lần hoặc không giới hạn). Tùy chọn tự ghi âm trong khoảng lặng, tự chuyển câu. Lịch sử luyện; tiếp tục phiên dở sau khi tải lại | ✅ Cả 7 chế độ chạy đúng trình tự; Repeat tự ghi âm 1,5 giây; Shadowing ghi âm trong lúc phát; tiếp tục đúng câu 2/5 |
| **YouTube Shadowing** | Dán link (watch, youtu.be, shorts, embed, live) → trình phát nhúng chính thức. Transcript lấy từ: văn bản dán từ “Hiện bản chép lời”, file SRT/VTT, hoặc văn bản thường rồi bấm “Đánh dấu” để gắn thời gian. Highlight và tự cuộn theo video, chạm câu để nhảy tới, lặp câu, lặp đoạn A–B, tốc độ 0,5/0,75/1×, sửa mốc thời gian (lấy thời điểm hiện tại, nhích ±0,2 giây, kiểm tra hợp lệ), thêm/xóa câu, pinyin, tách từ và tra nghĩa, bản dịch (file SRT/VTT khớp theo thời gian hoặc gõ tay), ghi âm từng câu và so sánh với đoạn video gốc, tiến độ theo video, nhớ vị trí xem, xuất SRT | ✅ Mọi thao tác chạy đúng với **trình phát giả lập** (xem mục 3) |
| **Dữ liệu** | Kiểm tra toàn bộ dữ liệu (`tools/audit_data.py` → `tools/BAO-CAO-DU-LIEU.md`). Bổ sung **5.580 từ HSK 3.0 bậc 7–9** vào file mới `data/zh-words-79.js` | ✅ Không sửa file dữ liệu cũ nào |
| Cài đặt | Bảng tình trạng tính năng cập nhật. Quản lý bản ghi âm (số lượng, dung lượng, xóa tất cả). Lệnh “Xóa dữ liệu” giữ lại ghi âm | ✅ |
| Tổng quan | Thêm lối vào Luyện câu, Luyện nghe, Shadowing, YouTube | ✅ |

## 2. Kết quả kiểm tra dữ liệu (tóm tắt — chi tiết ở `tools/BAO-CAO-DU-LIEU.md`)

- **5.363 từ tiếng Trung, cấp 1–6**: khớp **100%** với danh sách HSK 3.0 (complete-hsk-vocabulary). 0 từ sai cấp, 0 từ thừa, 0 từ thiếu, 0 từ trùng, 0 mục thiếu pinyin hoặc nghĩa. Có 14 từ có pinyin khác nguồn, đều do cách viết thanh nhẹ hoặc nhi hóa (ví dụ 车上 chē shang ↔ nguồn chē shàng). Đây là chỉnh sửa tay có chủ đích nên tôi **không tự sửa**; danh sách nằm trong báo cáo để bạn xem.
- **HSK 7–9**: nguồn có 5.606 từ. Đã thêm 5.580 từ; 26 từ bị bỏ qua vì từ điển CVDICT không có nghĩa tiếng Việt (không tự bịa nghĩa). **Cấp độ đáng tin cậy** vì lấy từ danh sách chính thức. **Nghĩa tiếng Việt là tự động, chưa soát tay**: giao diện gắn nhãn “nghĩa tự động”, và bạn sửa được bằng nút Sửa (dữ liệu gốc vẫn giữ nguyên).
- **6.925 từ tiếng Anh**: 0 từ trùng y hệt; 4 cặp chỉ khác hoa/thường (it/IT, may/May, Miss/miss, March/march) là những từ khác nhau nên được giữ riêng. 0 từ thiếu nghĩa, 0 chỗ còn mã HTML. **834 từ thiếu IPA** và **6.365 từ không có câu ví dụ**: đây là thiếu sót của nguồn, tôi không tự điền khi chưa có nguồn tin cậy. Không có C1/C2.
- **Kho câu**: 1.385 câu, 0 câu trùng, 0 câu thiếu bản dịch. Cấp câu tiếng Anh là **ước lượng** (giao diện ghi “≈”).

## 3. Tổng hợp kiểm thử

| Hạng mục | Kết quả |
|---|---|
| Kiểm thử cũ (chuyển dữ liệu, từ vựng, ôn tập, sao lưu, offline, trang cũ) chạy lại | ✅ không có hồi quy |
| localStorage của trang cũ giống hệt trước và sau | ✅ |
| File trang cũ, `data/` cũ, `tools/` cũ, `vendor/`: 0 thay đổi so với `main` | ✅ |
| `main` không bị đụng tới (0f29baa); merge sẽ là fast-forward | ✅ |
| Lỗi console qua mọi kịch bản (desktop + iPhone) | **0** |
| Tràn ngang trên iPhone (mọi màn hình) | Không (đã sửa lỗi tràn ở Luyện nghe và Thống kê) |
| Offline (mất mạng, tải lại trang): Từ vựng, Luyện câu, Luyện nghe, Shadowing, danh sách YouTube | ✅ chạy được; trình phát YouTube báo rõ “cần kết nối mạng” |
| Tải lần đầu (máy cục bộ) | ~0,3 giây; **~1,4 MB** (trước là ~845 KB; phần tăng thêm là dữ liệu HSK 7–9) |

**Những gì máy kiểm thử KHÔNG kiểm được** (cần bạn thử trên iPhone):
1. **Trình phát YouTube**: đã thử với **YouTube thật**. Trình phát tải được, `onReady` chạy, lấy đúng tiêu đề video (ảnh `anh/2-y7-player-that.jpg`). Phần phát hình/âm thanh (máy chủ googlevideo) bị chặn trong môi trường kiểm thử, nên **tua, đồng bộ, lặp câu trên video thật vẫn CHƯA KIỂM CHỨNG**; các phần này mới chỉ kiểm bằng trình phát giả lập. Khi không vào được YouTube, ứng dụng báo lỗi rõ ràng kèm nút “Thử lại”.
2. **Giọng đọc thật**: máy kiểm thử không có giọng đọc, nên Shadowing dùng giọng giả lập trong script test. Khi thiết bị chưa có giọng đọc, ứng dụng hiện hướng dẫn cài giọng.
3. **Micro thật**: kiểm thử dùng micro giả của Chromium. Cần thử trên iPhone: hộp xin quyền, ghi âm trong lúc giọng máy đang đọc (iOS có thể giảm âm lượng giọng đọc khi micro đang bật).

## 4. Hạn chế còn lại

- Ứng dụng **không chấm điểm phát âm**; bạn tự nghe và so sánh. Chấm điểm cần dịch vụ API trả phí.
- **Không tự lấy phụ đề YouTube**: đây là giới hạn về điều khoản sử dụng, không phải lỗi. Bản dịch transcript chỉ nhập từ file hoặc gõ tay; dịch tự động cần API trả phí.
- Câu mẫu dùng giọng máy, không phải giọng người bản ngữ.
- Nếu tải lại trang **ngay trong lúc đang ghi âm**, bản đang ghi sẽ mất. Chuyển sang màn khác thì vẫn được lưu.
- Bản ghi âm chỉ nằm trên thiết bị này; muốn mang sang máy khác thì dùng “Xuất file → Kèm ghi âm”.
- Nghĩa HSK 7–9 chưa soát tay; tiếng Anh còn 834 từ thiếu IPA; chưa có C1/C2.
- Tiến độ của câu dùng chung một lịch ôn cho Đọc, Nghe chép và Luyện nghe (cùng một câu).
- Hoãn theo kế hoạch: viết chữ Hán theo nét, đồng bộ nhiều thiết bị.

## 5. Kiểm tra trước khi merge vào `main` (04/12/2026)

| Yêu cầu | Kết quả |
|---|---|
| A1–A3. Trang cũ giữ nguyên | `index.html`, `tu-vung.html`, `app.js`, `tu-vung.js`, `common.js`, `style.css`, `data/` cũ, `vendor/`, `tools/` cũ: **0 dòng thay đổi** so với `main`. Ứng dụng mới chỉ nằm trong `app/`; file mới ngoài `app/` gồm `data/zh-words-79.js`, `tools/*.py`, `tools/tests/`, `docs/` (trang cũ không dùng các file này) |
| A4. Dữ liệu trình duyệt | Ứng dụng mới **không ghi** localStorage (chỉ đọc khóa cũ khi chuyển dữ liệu; kiểm thử xác nhận localStorage giống hệt trước/sau). Dữ liệu riêng nằm trong IndexedDB `hocngoaingu-app`; trang cũ không dùng IndexedDB → không xung đột |
| A5. Service worker | Đăng ký với `scope: "./"` từ `app/` → phạm vi `/T-v-ng-ti-ng-trung/app/`. Trang cũ không dùng service worker. Kiểm thử: trang cũ **không bị** service worker điều khiển, 0 lỗi |
| B1–B3. Đường dẫn | Mọi đường dẫn trong `app/` là tương đối (`css/…`, `js/…`, `../data/…`, `../vendor/…`); 137 câu lệnh import đều trỏ tới file có thật; không có đường dẫn bắt đầu bằng `/`. Kiểm thử chạy dưới đường dẫn giống GitHub Pages `/T-v-ng-ti-ng-trung/app/` |
| B4. PWA + cache | `manifest.webmanifest`: `start_url`/`scope` = `./`, icon 192/512/SVG, apple-touch-icon 180. Danh sách cache khớp đúng file thật (không thiếu, không thừa). Offline: các màn học chạy được |
| B5. Console | 0 lỗi qua toàn bộ kịch bản (t1–t10) |

**Trạng thái GitHub Pages trước khi merge**: API GitHub trả về `has_pages: false`; truy cập thật `https://yangrich1707.github.io/T-v-ng-ti-ng-trung/` → **HTTP 404**. Tức là **GitHub Pages chưa được bật** cho repo này (cả trang cũ hiện cũng không có trên web). Nhánh mặc định của repo là `claude/bold-rubin-8g9g7t` (2 commit đầu tiên, đã nằm trong `main`).

Kịch bản kiểm thử được lưu trong `tools/tests/` (chạy: `node tools/tests/t4.js`, cần Playwright). `ttsstub.js`, `ytstub.txt` là bộ giả lập **chỉ dùng khi kiểm thử**.

## 6. Chạy trên máy tính bằng Python (2026-12-04)

Phương án mới: không dùng GitHub Pages/hosting. `START-WINDOWS.bat` / `START-MAC.command` → `tools/server/server.py` (thư viện chuẩn, Python 3.8+) → http://localhost:8790/app/.

Kiểm thử tự động `tools/tests/t11.js` (Linux, Chromium 158 — **không phải Windows/Mac thật**): 16/16 PASS
- máy chủ khởi động / dừng sạch bằng Ctrl+C / báo “đang chạy sẵn” khi mở lần hai; chặn `.git`, file ẩn, Host và Origin lạ
- `localhost` là ngữ cảnh an toàn: getUserMedia, MediaRecorder, speechSynthesis có mặt
- tự sao lưu ra ổ đĩa khi mở; bản đầy đủ kèm ghi âm; khôi phục sang trình duyệt trống đúng số bản ghi, ghi âm về lại dạng Blob; gộp lần hai không nhân đôi
- trình duyệt trống → hiện gợi ý khôi phục, và **không** tự sao lưu kho trống; sau khi xóa dữ liệu, bản tốt trong ngày không bị ghi đè
- trang cũ vẫn chạy ở `/`; 0 lỗi console
- t1–t7, t9, t10 chạy lại: 0 lỗi console, không tràn màn hình iPhone

Ảnh: `anh/3-l1-cai-dat-sao-luu-o-dia.jpg`, `anh/3-l2-goi-y-khoi-phuc.jpg`.

Chưa kiểm chứng: chạy file .bat trên Windows thật, .command trên Mac thật, micro/giọng đọc thật, YouTube phát thật, Safari/Edge/Firefox — xem `docs/GIOI-HAN-TRINH-DUYET.md`.

## 7. Video trên máy + tự tạo phụ đề (2026-12-04)

Mục YouTube → “Video trên máy”: chọn/kéo thả file video hoặc âm thanh → file được chép vào `HocNgoaiNgu-DuLieu/video/` → bấm “Tạo phụ đề” → máy tự nhận dạng giọng nói (faster-whisper, chạy trên máy) → câu có thời gian, pinyin, chạm để tua, lặp câu, ghi âm từng câu như video YouTube. Không tải gì từ YouTube.

Lần đầu: cài bộ nhận dạng vào `HocNgoaiNgu-DuLieu/.bo-nhan-dang/` (không đụng Python của máy) và tải mô hình (≈0,5 GB “Nhanh”, ≈1,5 GB “Chính xác hơn”).

Kiểm thử `tools/tests/t13.js` (Linux, Chromium, Internet thật để cài/tải mô hình): 11/11 PASS
- tải file lên → mở trình phát; video phát được (webm và mp4); tab “Tự tạo phụ đề” mặc định
- cài bộ nhận dạng + tải mô hình + nhận dạng đoạn 12 giây: 21 giây tổng; 4/4 câu tiếng Trung đúng nguyên văn, chữ giản thể, dấu câu tiếng Trung
- pinyin hiện; chạm câu → video tua đúng chỗ và câu sáng; tải lại trang vẫn còn transcript; 0 lỗi console
- máy chủ: phát file có tua (HTTP Range 206), chặn định dạng lạ và đường dẫn ngoài thư mục

Ảnh: `anh/4-v1-video-tren-may.jpg`, `anh/4-v2-phu-de-tu-dong.jpg`.

Chưa kiểm chứng: cài bộ nhận dạng trên Mac/Windows thật (đặc biệt Mac chip Intel), tốc độ trên máy thật, độ chính xác với video thật có nhạc nền/nhiều người nói.
