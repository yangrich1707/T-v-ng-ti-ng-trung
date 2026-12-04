# Từ vựng tiếng Trung

Dự án hỗ trợ học và ôn tập **từ vựng tiếng Trung** dành cho người Việt.

## Mục tiêu

- Tập hợp từ vựng tiếng Trung kèm **chữ Hán**, **pinyin** và **nghĩa tiếng Việt**.
- Sắp xếp từ vựng theo chủ đề hoặc theo cấp độ (ví dụ: HSK 1–6).
- Giúp việc ôn tập có hệ thống và dễ tra cứu.

## Định dạng dữ liệu dự kiến

| Chữ Hán | Pinyin | Nghĩa tiếng Việt | Ví dụ |
|---------|--------|------------------|-------|
| 你好 | nǐ hǎo | xin chào | 你好，我叫小明。 |
| 谢谢 | xièxie | cảm ơn | 谢谢你的帮助。 |

## Cách dùng: chạy trên máy tính (Windows / macOS)

Không cần hosting, tài khoản hay Claude Code. Cần Python 3.8+ (hướng dẫn cài có trong tài liệu).

| Máy | Cách mở | Hướng dẫn |
|---|---|---|
| Windows | bấm đúp **`START-WINDOWS.bat`** | [docs/HUONG-DAN-WINDOWS.md](docs/HUONG-DAN-WINDOWS.md) |
| macOS | bấm đúp **`START-MAC.command`** | [docs/HUONG-DAN-MAC.md](docs/HUONG-DAN-MAC.md) |

Trình duyệt tự mở **http://localhost:8790/app/** (ứng dụng mới); trang cũ ở **http://localhost:8790/**.
Dừng: Ctrl+C trong cửa sổ máy chủ. Sao lưu tự động ra `Documents/HocNgoaiNgu-DuLieu` (ngoài thư mục mã nguồn, không đưa lên GitHub).
Chuyển dữ liệu giữa hai máy: [docs/CHUYEN-MAY.md](docs/CHUYEN-MAY.md) · Giới hạn trình duyệt: [docs/GIOI-HAN-TRINH-DUYET.md](docs/GIOI-HAN-TRINH-DUYET.md) · Tự kiểm tra: [docs/KIEM-TRA-TREN-MAY-THAT.md](docs/KIEM-TRA-TREN-MAY-THAT.md)

> Dự án **không** triển khai lên GitHub Pages (chưa từng bật). Mã nguồn công khai, dữ liệu học chỉ nằm trên máy bạn.

## Trang cũ

Có hai trang, chuyển qua lại bằng thanh **Luyện câu / Từ vựng** ở trên cùng:

- **Luyện câu** (`index.html`): nghe – chép cả câu Việt → Trung → Anh.
- **Từ vựng** (`tu-vung.html`): luyện từng từ một.

Nút **Giọng đọc** (ở hàng tùy chọn) để chọn giọng đọc tiếng Trung / tiếng Anh, chỉnh tốc độ và nghe thử; trang tự chọn giọng Phổ thông chuẩn tốt nhất trên máy (không dùng giọng Quảng Đông) và có hướng dẫn cài giọng chuẩn cho iPhone, Mac, Android, Windows.

Lần đầu mở mỗi trang sẽ có bảng **Cách học** (mở lại bằng nút `?`). Góc trên hiện số câu/từ đã học hôm nay và số ngày học liên tiếp.


## Ứng dụng mới — `app/`

Chạy song song với trang cũ tại http://localhost:8790/app/ (mở bằng file START ở trên).

- Tách riêng tiếng Trung (HSK 3.0, gồm 7–9) và tiếng Anh (CEFR): tổng quan, từ vựng, ôn tập SRS, **Luyện câu** (đọc, nghe–chép), **Luyện nghe**, **Shadowing** (7 chế độ, ghi âm, so sánh), **YouTube Shadowing** (transcript do bạn dán/tải lên), thống kê, cài đặt.
- Dữ liệu cá nhân lưu trong IndexedDB của trình duyệt + **tự sao lưu ra ổ đĩa**; Cài đặt → Sao lưu trên ổ đĩa để khôi phục hoặc chuyển máy.
- Chuyển tiến độ từ trang cũ (cùng địa chỉ localhost:8790): dữ liệu cũ được sao lưu nguyên văn trước và **không bị sửa/xóa**.
- Báo cáo kiểm thử: [docs/kiem-thu/BAO-CAO-KIEM-THU.md](docs/kiem-thu/BAO-CAO-KIEM-THU.md).

## Trang Từ vựng

Hiện **nghĩa tiếng Việt**, bạn gõ lại từ. Ô gợi ý cho biết từ có mấy chữ / mấy chữ cái; bấm Gợi ý để mở dần từng chữ.

| Bộ từ | Số từ | Cấp |
|-------|------:|-----|
| Tiếng Trung · HSK 3.0 | 5363 | cấp 1–6: 506 / 750 / 953 / 972 / 1059 / 1123 từ; nghĩa **soát tay toàn bộ** |
| Tiếng Anh · IELTS cốt lõi | 410 (đợt 1–2) | B1 / B2 / học thuật 6.5+: 114 / 202 / 94 từ, **soạn tay**: một nghĩa chính + câu ví dụ đúng nghĩa; lọc theo 12 chủ đề IELTS (gồm Truyền thông, Du lịch, Đô thị, Pháp luật, Mô tả biểu đồ Task 1) |
| Tiếng Anh · mở rộng | 6837 | A1 / A2 / B1 / B2: 1047 / 1237 / 2139 / 2414 từ (B2 ≈ IELTS 5.5–6.5); nghĩa **hiệu đính tay toàn bộ**, ngắn gọn |

- Trong mỗi cấp, từ được xếp theo tần suất sử dụng: từ hay gặp trước, từ hiếm sau. Có thể chọn **Trộn ngẫu nhiên**.
- Tiếng Trung: gõ pinyin không dấu hoặc chữ Hán. Từ đa âm (行, 长, 得…) gõ cách đọc nào cũng được.
- Trả lời xong sẽ hiện chữ Hán + pinyin (hoặc từ tiếng Anh + phiên âm IPA), nút nghe và **câu ví dụ**.
  Từ tiếng Anh: ví dụ là câu tiếng Anh + nghĩa tiếng Việt, luôn **cùng nghĩa** với phần nghĩa hiển thị (không khớp thì không hiện ví dụ),
  kèm nút **Tra Cambridge ↗** mở trang từ điển Cambridge Anh–Việt của từ đó.
- Gõ sai, xem gợi ý hoặc bấm **Không biết** → từ vào mục **Cần ôn lại**. Trả lời đúng ngay lần đầu → từ được tính là đã thuộc và rời mục ôn lại.
- **Lặp lại ngắt quãng** (kiểu Anki): đúng ngay lần đầu → hẹn ôn sau 1 → 3 → 7 → 16 → 35 → 90 ngày; sai → ôn lại trong hôm nay. Nút **Ôn … từ đến hạn** / mục **Đến hạn ôn hôm nay** gom các từ cần ôn.
- **Cách trả lời**: gõ từ, hoặc **chọn đáp án** trong 4 lựa chọn (bấm hoặc phím 1–4), tiện học trên điện thoại.
- **Mục tiêu hằng ngày**: vòng tiến độ trên thanh đầu trang (bấm để đổi 10/20/30/50/100), chuỗi ngày học liên tiếp; nút **Âm thanh** bật/tắt tiếng báo đúng/sai (điện thoại rung khi sai).
- Trang nhớ vị trí bạn đang học ở từng cấp.

Dữ liệu từ vựng được tạo tự động bằng `tools/build_words.py` từ các nguồn mở:
cấp HSK 3.0 + pinyin ([complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary), dựa trên CC-CEDICT),
nghĩa Trung–Việt ([CVDICT](https://github.com/ph0ngp/CVDICT), Phong Phan, CC BY-SA 4.0),
cấp CEFR ([CEFR-J Wordlist 1.5](https://github.com/openlanguageprofiles/olp-en-cefrj), Tono Laboratory, TUFS),
nghĩa Anh–Việt + IPA ([Từ điển Anh-Việt β](https://github.com/catusf/tudien)),
tần suất ([FrequencyWords](https://github.com/hermitdave/FrequencyWords)).
Nghĩa hiệu đính tay nằm ở `tools/zh_fix.tsv` (toàn bộ HSK 1–3 và các chữ đơn HSK 4–6 bị sai) và `tools/en_fix.tsv` (toàn bộ A1–B2); nghĩa tự động được rút gọn còn tối đa 2 nghĩa chính. Toàn bộ từ vựng và 1.385 câu đã được đọc soát tay; từ có trong danh sách HSK/CEFR mà từ điển nguồn thiếu cũng đã được bổ sung tay — gặp từ nghĩa lạ hãy báo để sửa.

## Trang Luyện câu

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
| `index.html`, `app.js` | Trang Luyện câu |
| `style.css`, `common.js` | Giao diện và phần dùng chung (thống kê hôm nay, hướng dẫn, thông báo) |
| `data/hsk1.js` … `data/hsk5.js` | Dữ liệu câu theo cấp — thêm câu mới vào đây |
| `tu-vung.html`, `tu-vung.js` | Trang Từ vựng |
| `data/ielts-core.js`, `data/ielts-core-2.js` | Bộ IELTS cốt lõi soạn tay (đợt 1, đợt 2) |
| `data/zh-words.js`, `data/en-words.js` | Từ vựng HSK 3.0 và tiếng Anh A1–B2 (tạo bằng `tools/build_words.py`) |
| `vendor/pinyin-pro.js` | Thư viện chuyển chữ Hán → pinyin (MIT) |

## Thêm câu mới

Mở file của cấp tương ứng trong `data/` và thêm một dòng `[cấp, "câu tiếng Việt", "câu tiếng Trung", "câu tiếng Anh"]`:
các từ cách nhau bằng dấu cách, dấu `*` đặt ở đầu từ mới, dấu câu viết tách riêng.
Nếu pinyin tự động bị sai với chữ đa âm, ghi đè bằng ngoặc vuông: `长[zhǎng]`, `得[de]`, `名字[míng_zi]`.

## Đóng góp

Mọi góp ý, bổ sung hoặc sửa lỗi từ vựng đều được hoan nghênh. Bạn có thể mở **Issue** hoặc gửi **Pull Request**.

## Giấy phép

_Chưa xác định._
