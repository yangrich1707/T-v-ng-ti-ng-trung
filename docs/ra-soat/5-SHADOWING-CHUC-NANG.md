# Báo cáo 5 — Chức năng và trải nghiệm Shadowing

Ngày rà soát: 05/12/2026. Mã nguồn tại commit `221df4e` (nhánh `claude/peaceful-planck-h11ibp`). **Chưa sửa mã.**

## 1. Đã kiểm tra bằng cách nào

| Cách | Chi tiết | Giới hạn |
|---|---|---|
| Đọc mã | `views/shadowing.js`, `views/youtube.js`, `views/sentkit.js`, `core/transcript.js`, `core/audio.js`, `core/recorder.js`, `core/sentence.js`, `tools/server/media.py`, `transcribe.py` | — |
| Chạy lại kiểm thử tự động hôm nay | `t5` (luyện câu/nghe + ghi âm), `t6` (Shadowing Studio 7 chế độ), `t7` (trình phát YouTube **giả lập**: đồng bộ, chạm câu, lặp, A–B), `t12` (toàn ứng dụng qua máy chủ Python) — **tất cả đạt, 0 lỗi console** | Chromium thử nghiệm: **giọng đọc giả lập** (không có giọng thật), **micro giả** của Chromium |
| Kiểm thử bổ sung hôm nay | Chế độ Blind: bấm “Hiện chữ” → sau 0,3 giây chữ hết mờ (đúng) | — |
| Kiểm thử trước đó (không chạy lại hôm nay) | `t13` video trên máy + tạo phụ đề: 11/11 đạt ở commit `221df4e`, trong container Linux | Chưa chạy trên Mac thật |
| Trên máy thật của bạn (Mac, Chrome) | Bạn đã xác nhận: ứng dụng mở được, video YouTube phát được | **Chưa xác nhận**: đồng bộ transcript với video YouTube thật, giọng đọc thật, micro thật, tạo phụ đề trên Mac |

## 2. Bảng chức năng theo yêu cầu của bạn

### 2a. Shadowing Studio (câu mẫu từ kho câu, giọng máy)

| Chức năng | Có không | Kết quả kiểm tra | Ghi chú |
|---|---|---|---|
| Nghe (Listen) | Có | t6 đạt | |
| Nghe và nhắc lại (Repeat) | Có | t6 đạt: phát → khoảng lặng = độ dài câu × 1–1,6 → tự sang câu | |
| Shadowing (nói đè, ghi âm cùng lúc) | Có | t6 đạt: lưu 1 bản ghi/câu | Cần tai nghe, nếu không micro thu cả tiếng loa |
| Blind (ẩn chữ) | Có | t6 + kiểm tra bổ sung đạt | |
| Chậm 0,6× / Lặp câu 3–5–10–∞ lần | Có | t6 đạt (tốc độ 0,6 truyền đúng tới bộ đọc) | |
| Lặp **đoạn** nhiều câu | **Không** | — | Chỉ lặp từng câu |
| Highlight theo câu | Không cần (mỗi lần một câu) | — | |
| Highlight **theo từ** khi đọc | **Không** | — | Giọng máy có sự kiện `boundary` nhưng không ổn định giữa các giọng; chưa làm |
| Chạm để nghe lại | Có (nút ▶ / “Nghe mẫu”, phím cách) | t6 đạt | |
| Tốc độ | Có: 0,6× (Slow) + tốc độ chung trong Cài đặt | | |
| Ghi âm + nghe lại + so sánh mẫu → của tôi | Có | t5/t6 đạt (micro giả) | |
| Chấm điểm phát âm | **Không** (đúng yêu cầu) | — | Không có điểm giả nào trong mã |

### 2b. Shadowing với video (YouTube hoặc video trên máy)

| Chức năng | Có không | Kết quả kiểm tra | Ghi chú |
|---|---|---|---|
| Đồng bộ transcript ↔ video | Có — đọc thời gian video **mỗi 200 ms** | t7 (giả lập): ở giây 2,6 sáng đúng câu 2; t13 (video thật trên máy): đúng | Chậm tối đa ~0,2 s; chưa thử với YouTube thật trên máy bạn |
| Highlight câu đang phát + tự cuộn | Có | t7/t13 đạt | Chỉ theo **câu**, không theo từ (phụ đề không có thời gian từng từ) |
| Chạm câu → tua tới câu | Có | t7: chạm câu 4 → 6,4 s, sáng câu 4; t13: đạt | |
| Lặp câu | Có (nút, phím L) | t7: giữ trong [6, 8) s | Xem lỗi F2 |
| Lặp đoạn A–B | Có | t7: giữ trong [0, 4) s | |
| Tốc độ | 0,5× · 0,75× · 1× | | Không có 1,25× (không cần cho Shadowing) |
| Chế độ **Nghe** | Có (phát bình thường) | | |
| Chế độ **Nghe và nhắc lại** (tự dừng sau mỗi câu) | **Không** | — | Phải tự bấm dừng — xem F4 |
| Chế độ **Shadowing** (ghi âm liên tục cùng video) | **Một phần**: ghi âm từng câu bằng nút micro | | |
| Chế độ **Blind** (ẩn transcript) | **Một phần**: ẩn được pinyin và bản dịch, **không ẩn được chữ** | | Xem F4 |
| Ghi âm + nghe lại + phát đúng đoạn video để so | Có | t7: “so sánh” tua video về đầu câu (2,3 s) | |
| Tra từ khi chạm | Có | | Hạn chế tiếng Anh: không tra dạng biến đổi (báo cáo 4, V2) |
| Rút danh sách từ vựng / ngữ pháp của video | **Không** | — | |
| Chấm điểm phát âm | **Không** (đúng yêu cầu) | — | |

## 3. Lỗi và đề xuất

| # | Nội dung hiện tại | Vấn đề | Nội dung đề xuất | Lý do | Nguồn đối chiếu |
|---|---|---|---|---|---|
| F1 | Thông báo micro (`recorder.js`): “Hãy mở ứng dụng qua địa chỉ **GitHub Pages**” | Sai với cách dùng đã chốt (chạy trên máy, http://localhost:8790) | “Hãy mở ứng dụng bằng START-MAC.command / START-WINDOWS.bat (địa chỉ http://localhost:8790/app/)” | Hướng dẫn sai làm người dùng đi lạc | Đọc mã |
| F2 | Lặp câu kiểm tra thời gian mỗi 200 ms, quay lại khi `t ≥ kết thúc − 0,05 s` | Có thể phát lố **tới ~0,2 s** sang đầu câu sau rồi mới quay lại — nghe thấy âm đầu câu sau | Khi đang lặp: kiểm tra dày hơn (~50 ms) hoặc dừng sớm theo thời gian còn lại; với video trên máy dùng sự kiện của thẻ video | Lặp câu là thao tác dùng nhiều nhất khi Shadowing | Đọc mã `tick()`; t7 không đo được vì video giả lập |
| F3 | `speak()` chờ sự kiện `onend` của giọng máy, **không có thời hạn** | Nếu trình duyệt không bắn `onend` (đã gặp ở một số giọng Chrome), phiên Shadowing đứng ở “Đang phát mẫu…” mãi | Thêm thời hạn = ước lượng độ dài câu × 3 (tối thiểu 8 s); hết hạn thì báo “Giọng đọc không phản hồi” và cho bấm lại | Rủi ro, **chưa tái hiện** được vì máy kiểm thử không có giọng thật | Đọc mã `audio.js` |
| F4 | Màn video chỉ có: phát, lặp, ghi âm từng câu | Thiếu 2 chế độ bạn liệt kê: **Nghe và nhắc lại** (tự dừng cuối mỗi câu, chờ bạn nói, rồi chạy tiếp) và **Blind** (ẩn chữ, chỉ hiện khi bấm) | Thêm 2 chế độ này cho màn video, dùng lại khoảng lặng và cơ chế ẩn chữ của Shadowing Studio | Đúng yêu cầu chức năng | So sánh yêu cầu ↔ mã |
| F5 | Phụ đề tự tạo không có nhãn (báo cáo 3/4, V1) | Người học không biết đó là máy nghe | Nhãn “Phụ đề tự động — chưa kiểm tra”; dòng đã sửa tay được đánh dấu | Không trình bày nội dung chưa xác minh như đã xác minh | `youtube.js` |
| F6 | Shadowing Studio chỉ lặp từng câu | Không luyện được một đoạn hội thoại liền mạch | Thêm tùy chọn “lặp cả phiên” (các câu đã chọn nối nhau) | Yêu cầu “lặp theo câu hoặc đoạn” | So sánh yêu cầu ↔ mã |
| F7 | Pinyin/IPA trên câu Shadowing | Thiếu thanh nhẹ (zh), IPA rỗng/cụt/dạng mạnh (en) | Xem báo cáo 3 (P1) và 4 (E1–E4) | | |

## 4. Những gì chưa thể khẳng định (cần bạn thử trên Mac)

1. **YouTube thật + transcript bạn dán**: câu có sáng đúng lúc không, chạm câu có tua đúng không.
2. **Giọng đọc thật** trong Shadowing Studio: giọng Trung/Anh nào được chọn, có bị đứng (F3) không.
3. **Micro thật**: xin quyền, ghi âm, nghe lại.
4. **Tạo phụ đề trên Mac** (YouTube → Video trên máy → Tạo phụ đề): cài bộ nhận dạng có thành công không (Mac Intel có rủi ro thiếu gói cài sẵn), mất bao lâu, chữ nhận dạng đúng đến đâu.

Danh sách thử nhanh từng bước đã có ở `docs/KIEM-TRA-TREN-MAY-THAT.md`.
