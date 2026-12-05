# Báo cáo 2 — Từ vựng tiếng Anh

Phạm vi: `data/en-words.js` (6.837 từ, cấp CEFR-J A1–B2, nghĩa từ catusf/tudien) và `data/ielts-core.js` + `ielts-core-2.js` (410 từ viết tay). Trong ứng dụng hai bộ được gộp thành 6.925 từ. Ngày rà soát: 05/12/2026. **Chưa sửa dữ liệu.**

## 1. Đã kiểm tra những gì, bằng cách nào

| Hạng mục | Cách kiểm tra | Phạm vi |
|---|---|---|
| IPA — hệ ký hiệu, ký tự hỏng | Script quét toàn bộ | 100% |
| IPA — phụ âm và trọng âm | So tự động với **CMU Pronouncing Dictionary** (126.052 mục), rồi **xem tay** mọi mục lệch | 6.336 từ có trong CMU; 299 mục lệch phụ âm + 94 mục lệch trọng âm xem tay |
| Logic hiển thị IPA | Đọc mã `app/js/core/content.js`, `app/js/views/sentkit.js` + chạy lại đúng thuật toán trên dữ liệu | 100% |
| Từ loại, nghĩa tiếng Việt | Thống kê + **xem tay mẫu**: 50 từ en-words, 20 từ IELTS | ~1% |
| Ví dụ + bản dịch, collocation | Đếm + kiểm tra cấu trúc | 100% |

**Nguồn đối chiếu và giới hạn — cần đọc trước khi duyệt:**
- **Chưa đối chiếu trực tiếp Oxford/Cambridge.** Hai từ điển này có bản quyền và không có bộ dữ liệu mở; tôi không tra tự động hàng loạt. CMUdict là phát âm **Anh–Mỹ**, nên chỉ dùng để *phát hiện* chỗ nghi sai (phụ âm thiếu, sai từ), **không dùng làm đáp án**. Nhiều mục lệch trọng âm là khác biệt Anh–Mỹ hợp lệ và đã được loại khi xem tay.
- IPA đề xuất trong bảng là **giọng Anh (UK) kiểu Cambridge**, viết theo kiến thức của tôi — mức tin cậy cao với từ thông dụng, nhưng **nên kiểm tra lại trên Cambridge/Oxford trước khi ghi** (tôi có thể làm việc này ở bước sửa cho từng nhóm bạn duyệt).

## 2. Kết quả tổng quát

| Chỉ số | Kết quả |
|---|---|
| Hệ ký hiệu IPA của en-words | **Kiểu cũ** của từ điển Anh–Việt: `ai, ei, ou` (thay vì aɪ, eɪ, əʊ), `i` thay ɪ, `ɔ` thay ɒ, trọng âm `'` (dấu nháy) thay `ˈ`, trọng âm phụ `,` (dấu phẩy) thay `ˌ`. 0/6.003 mục dùng ký hiệu hiện đại. |
| Bộ IELTS (410 từ) | Ký hiệu hiện đại kiểu Cambridge (ˈ ˌ ɪ ʊ əʊ eɪ) — tốt |
| Thiếu IPA | **834 từ** (A1: 49 · A2: 133 · B1: 268 · B2: 384), kể cả từ rất cơ bản: *today, information, kitchen, weekend, airport, Internet* |
| IPA hỏng (mất ký tự) | **29 từ** — vd *what* `w t`, *welcome* `'welk m`, *upon* `'p n` |
| IPA là **chính chữ viết** (không phải phiên âm) | **80 từ** — vd *problem* `problem`, *pronunciation* `pronunciation`, *project*, *flower* |
| IPA của **từ khác** (gán nhầm) | **≈100 từ** đã xác định khi xem tay — vd *health* `'hi:liɳ` (healing), *could* `kæn` (can), *broad* `broutʃ` (brooch), *eligible* `i'liminəbl` |
| Ký hiệu sai có hệ thống | `ɳ` (n quặt lưỡi) dùng thay `ŋ`: **257 từ**; `ʤ` dùng thay `ʒ`: **35 từ** (*pleasure* `'pleʤə`, *television*, *decision*…) |
| Hai trọng âm chính trong một từ | 164 từ (vd *seaside* `'si:'said`) — quy ước cũ, không phải ký hiệu IPA chuẩn |
| Từ loại | Không có ô trống; nhiều từ ghi nhiều từ loại (vd “tính từ, danh từ, động từ”) — đúng nguồn |
| Nghĩa tiếng Việt (mẫu 70 từ) | 0 sai nghĩa; 1 lệch từ loại (*backward* phó từ ↔ nghĩa “lạc hậu” là tính từ) |
| Có câu ví dụ | **811/6.925 từ (11,7%)** — 472 từ en-words + 410 từ IELTS (trùng một phần) |
| Collocation / nghĩa theo ngữ cảnh | **Không có trường dữ liệu nào** cho các mục này |

Danh sách đầy đủ 1.628 mục IPA cần xem: [`phu-luc/A2-ipa-tieng-anh.tsv`](phu-luc/A2-ipa-tieng-anh.tsv) (nhóm 1–7).

**Đánh giá thẳng:** phần IPA của `en-words.js` là điểm yếu lớn nhất trong toàn bộ dữ liệu. Ngoài ~250 lỗi cụ thể, hệ ký hiệu cũ khiến IPA trong ứng dụng không giống IPA người học thấy trên Oxford/Cambridge (`ai` ≠ `aɪ`). Sửa lẻ từng lỗi vẫn để lại bộ ký hiệu cũ — xem **Quyết định D1** ở cuối.

## 3. Lỗi logic trong ứng dụng (ảnh hưởng tất cả các từ, không phải dữ liệu)

| Nội dung hiện tại | Vấn đề | Nội dung đề xuất | Lý do | Nguồn đối chiếu |
|---|---|---|---|---|
| `content.js`: khi một từ có trong cả en-words và bộ IELTS, giữ IPA của en-words, chỉ lấy IPA IELTS khi en-words trống | IPA **tốt** của IELTS bị IPA **cũ/sai** che mất ở **289 từ**. Vd *health*: hiện `'hi:liɳ`, IELTS có sẵn `helθ` | Ưu tiên IPA của bộ IELTS khi có | Bộ IELTS viết tay, ký hiệu hiện đại | Đọc mã + chạy thử trên dữ liệu |
| `sentkit.js`: IPA trên từng từ trong câu = `ipa.split(/[,;/]/)[0]` | Dấu phẩy vừa là dấu **trọng âm phụ** vừa là dấu **phân cách biến thể**. 309 từ bắt đầu bằng `,` (vd *understand* `,ʌndə'stænd`) → IPA rỗng; 61 từ có `,` ở giữa bị cắt cụt (vd *television* → `'teli`, *communication* → `kə`) | Sửa tách biến thể chỉ theo `", "` / `;` / `/`; đổi trọng âm phụ sang `ˌ` (nếu chọn chuẩn hóa ký hiệu) | Hiện 370 từ hiển thị IPA rỗng hoặc cụt trong Luyện câu/Shadowing | Chạy lại đúng thuật toán của ứng dụng trên dữ liệu |
| IPA trong câu tra theo mặt chữ, không tra dạng biến đổi | 21,6% từ trong câu tiếng Anh không có IPA (2.327/10.753), nhiều nhất là *is, has, are, was, don't, I'm, years, children* | Thêm tra dạng biến đổi thông dụng **chỉ khi từ điển có** (không tự sinh IPA) | Xem báo cáo 4 | Đếm trên kho câu |

## 4. Lỗi dữ liệu IPA (mẫu tiêu biểu — danh sách đầy đủ ở phụ lục A2)

### 4.1 IPA hỏng / mất ký tự (29 từ) — Cao

| Nội dung hiện tại | Vấn đề | Nội dung đề xuất (UK) | Lý do | Nguồn đối chiếu |
|---|---|---|---|---|
| what `w t` | Mất nguyên âm | /wɒt/ | Ký tự ɒ bị mất khi chuyển mã từ nguồn | CMUdict (phụ âm khớp) + kiến thức từ điển |
| welcome `'welk m` | Mất ə | /ˈwelkəm/ | Như trên | Như trên |
| usually `'ju: u li` | Mất ʒ, ə | /ˈjuːʒuəli/ | Như trên | Như trên |
| upon `'p n` | Mất ə, ɒ | /əˈpɒn/ | | |
| urgent `' :d  nt` | Mất ɜ, ʒ, ə | /ˈɜːdʒənt/ | | |
| weird `wi d` | | /wɪəd/ | | |
| wink `wi k` | Mất ŋ | /wɪŋk/ | | |
| with `wi` · wish `wi` · wing `wi` | Mất phụ âm cuối | /wɪð/ · /wɪʃ/ · /wɪŋ/ | | |
| without `wi' aut` · within `wi' in` | Mất ð | /wɪˈðaʊt/ · /wɪˈðɪn/ | | |

Toàn bộ 29 mục (whatever, upstairs, usual, unusual, wisdom, wizard, unwanted, upward, willingness, westward, western, whereas, utterly, wilderness, unreasonable, willingly, unreliable, unsuccessful, unsuitable, well-balanced, untalented, unusualness…) ở phụ lục nhóm 1. Lỗi tập trung ở các từ bắt đầu bằng **u/w** → có vẻ một đoạn của file nguồn bị lỗi mã hóa.

### 4.2 IPA của từ khác (gán nhầm) — Cao

| Nội dung hiện tại | Vấn đề | Nội dung đề xuất (UK) | Lý do | Nguồn đối chiếu |
|---|---|---|---|---|
| health `'hi:liɳ` | IPA của *healing* | /helθ/ (bộ IELTS đã có đúng) | Gán nhầm dòng | CMUdict + IELTS core |
| could `kæn` | IPA của *can* | /kʊd/ | | CMUdict |
| these `ðis` | IPA của *this* | /ðiːz/ | | CMUdict |
| which `wit` | Thiếu tʃ | /wɪtʃ/ | | CMUdict |
| everyone `'evribɔdi` | IPA của *everybody* | /ˈevriwʌn/ | | CMUdict |
| thought `ðou` | IPA của *though* | /θɔːt/ | | CMUdict |
| lost `lu:z` | IPA của *lose* | /lɒst/ | | CMUdict |
| beer `bi:n` | IPA của *bean* | /bɪə(r)/ | | CMUdict |
| known `nou` | IPA của *know* | /nəʊn/ | | CMUdict |
| paid `pei` | IPA của *pay* | /peɪd/ | | CMUdict |
| lend `end` | IPA của *end* | /lend/ | | CMUdict |
| shell `ʃelf` | IPA của *shelf* | /ʃel/ | | CMUdict |
| bend `bentʃ` | IPA của *bench* | /bend/ | | CMUdict |
| broad `broutʃ` | IPA của *brooch* | /brɔːd/ | | CMUdict |
| blend `bli:p` | IPA của *bleep* | /blend/ | | CMUdict |
| feat `fi:st` | IPA của *feast* | /fiːt/ | | CMUdict |
| model `moud` | IPA của *mode* | /ˈmɒdl/ | | CMUdict |
| silence `'sailidʤ` | IPA của *silage* | /ˈsaɪləns/ | | CMUdict |
| chapter `'tʃæps` | IPA của *chaps* | /ˈtʃæptə(r)/ | | CMUdict |
| pepper `'pepə'ri:nou` | IPA của *pepperoni* | /ˈpepə(r)/ | | CMUdict |
| lab `lə'bɔrətəri` | IPA của *laboratory* | /læb/ | | CMUdict |
| eligible `i'liminəbl` | IPA của *eliminable* | /ˈelɪdʒəbl/ | | CMUdict |
| devastate `di:'væljueit` | IPA của *devaluate* | /ˈdevəsteɪt/ | | CMUdict |
| genius `'dʤenitiv` | IPA của *genitive* | /ˈdʒiːniəs/ | | CMUdict |
| therapy `,θerə'pju:tiks` | IPA của *therapeutics* | /ˈθerəpi/ | | CMUdict |
| pumpkin `'pʌmp,hænd` | Sai hoàn toàn | /ˈpʌmpkɪn/ | | CMUdict |
| stereotype `'stiəri'ɔskəpi` | IPA của *stereoscopy* | /ˈsteriətaɪp/ | | CMUdict |
| displace `dis'pitiəs` | IPA của *despiteous* | /dɪsˈpleɪs/ | | CMUdict |
| lawmaker `'lɔ:,givə` | IPA của *lawgiver* | /ˈlɔːmeɪkə(r)/ | | CMUdict |
| playmate `'plei,felou` | IPA của *playfellow* | /ˈpleɪmeɪt/ | | CMUdict |
| commemorate `kə'memə'reiʃn` | IPA của *commemoration* | /kəˈmeməreɪt/ | | CMUdict |
| urban `:'bein` | IPA (hỏng) của *urbane* | /ˈɜːbən/ | | CMUdict |
| colleague `kɔ'li:g` | Trọng âm sai | /ˈkɒliːɡ/ (bộ IELTS đã đúng) | | CMUdict + IELTS core |
| acute `'əkju:t` · humane `'hju:mein` | Trọng âm sai | /əˈkjuːt/ · /hjuːˈmeɪn/ | | CMUdict |
| illustrate `i'ləstreit` · instinct `in'stiɳkt` · phoenix `fi'niks` · novelist `'nɔvə'list` | Trọng âm sai | /ˈɪləstreɪt/ · /ˈɪnstɪŋkt/ · /ˈfiːnɪks/ · /ˈnɒvəlɪst/ | | CMUdict |

Khoảng 70 mục cùng loại khác (homeless, frozen, hidden, slightly, respond, magical, insane, forbidden, heavenly, creativity, Olympic, crisp, blackboard, forgive, whether, rolling, wedding, eighteen, cupboard, regularly, complex, weather `'weθə`, wither, usage, spinach, illuminate, media, literally, buzz, badge, tag, draft, memorial, purchase, salon, dearly, shaken, astonishing, unaware, indulge, chunk, irresistible, usher, blaze, clause, winding, accordingly, diplomat, paralysis, genre, upbringing, unsure, innovative, overtake, width, advancement, vibrate, finely, mumble, pastoral, motorist, Olympiad, inborn, rafter, oversize, soliloquy, subcontinent, ecological/technological/chronological/biological/philosophical/geographical/identical (thiếu đuôi -əl)…) nằm ở phụ lục nhóm 2, cột CMUdict cho thấy chỗ lệch.

### 4.3 Lỗi có hệ thống (sửa được hàng loạt, an toàn) — Cao

| Nội dung hiện tại | Vấn đề | Nội dung đề xuất | Lý do | Nguồn đối chiếu |
|---|---|---|---|---|
| 257 từ dùng `ɳ` (vd *nothing* `'nʌθiɳ`, *uncle* `'ʌɳkl`) | `ɳ` là âm n quặt lưỡi (tiếng Hindi), không có trong tiếng Anh | Thay `ɳ` → `ŋ` | Lỗi ký hiệu của nguồn | Bảng IPA (International Phonetic Association) |
| 35 từ dùng `ʤ` cho âm /ʒ/ (vd *pleasure* `'pleʤə`, *decision* `di'siʤn`, *garage*) | Đọc thành “dʒ” — sai âm | Thay bằng `ʒ` tại các vị trí đó (danh sách ở phụ lục nhóm 5) | | CMUdict (ZH) |
| 80 từ có IPA = chính chữ viết (*problem, program, promise, professional, provide, product, flower, floor, fly…*) | Không phải phiên âm | Điền IPA từ nguồn tin cậy, từng từ để bạn duyệt | Gần như toàn bộ bắt đầu bằng **pro-/fl-** → lỗi của nguồn | Phụ lục nhóm 4 |
| 834 từ thiếu IPA | Ô trống, ứng dụng hiện “Chưa có IPA” | Điền từ nguồn tin cậy (xem D1); **không tự sinh** | | Phụ lục nhóm 7 |

### 4.4 Không phải lỗi (đã xem và giữ nguyên)
Các mục lệch CMUdict vì khác biệt Anh–Mỹ hợp lệ: *garage* ˈɡærɑːʒ, *perfume* ˈpɜːfjuːm, *ballet* ˈbæleɪ, *debris* ˈdebriː, *vaccine* ˈvæksiːn, *advertisement* ədˈvɜːtɪsmənt, *education* ˌedjuˈkeɪʃn, *issue* ˈɪsjuː, *furthest* ˈfɜːðɪst, *booth* buːð… (UK dùng tj/dj, không có r cuối).

## 5. Nghĩa, ví dụ, collocation

| Nội dung hiện tại | Vấn đề | Nội dung đề xuất | Lý do | Nguồn đối chiếu |
|---|---|---|---|---|
| backward · phó từ · “lạc hậu; về phía sau” | “lạc hậu” là nghĩa tính từ | Từ loại “tính từ, phó từ” | | Kiến thức từ điển — TB |
| 6.114/6.925 từ không có câu ví dụ | Thiếu | Không tự viết câu. Có thể lấy câu thật có nguồn (vd Tatoeba CC BY 2.0) — cần bạn quyết định (D3) | Nguyên tắc không tự tạo | — |
| Không có trường collocation, nghĩa theo ngữ cảnh | Cấu trúc dữ liệu không có | Chỉ thêm khi có nguồn được phép dùng; Oxford Collocations Dictionary có bản quyền, không chép được | | — |
| Ví dụ hiện có (811) | Đã kiểm tra trước đây: mọi câu ví dụ đều chứa đúng từ (hoặc dạng biến đổi gần) | Giữ nguyên | | `tools/BAO-CAO-DU-LIEU.md` |

## 6. Quyết định cần bạn chọn trước khi sửa

- **D1 — Hệ ký hiệu IPA.**
  (a) Giữ ký hiệu cũ, chỉ sửa ~250 lỗi cụ thể + `ɳ`/`ʤ`.
  (b) **Khuyến nghị:** chuyển cả cột IPA sang ký hiệu hiện đại UK (giống Cambridge/Oxford và giống bộ IELTS), lấy từ một nguồn mở có giấy phép rõ ràng (vd **Wiktionary qua bản xuất kaikki.org, CC BY-SA**, có cả IPA UK và US), đối chiếu từng mục với dữ liệu cũ, và đưa bạn danh sách khác biệt trước khi ghi. Cách này cũng lấp được phần lớn 834 từ thiếu IPA.
  Phản biện cho (b): đổi toàn bộ cột là thay đổi lớn, Wiktionary cũng có lỗi; nhưng sửa lẻ theo (a) vẫn để lại `ai/ei/ou` không khớp với từ điển bạn dùng để đối chiếu.
- **D2 — Giọng chuẩn:** UK (khớp IELTS) hay US (khớp giọng đọc máy mặc định `en-US` trong ứng dụng)? Hiện IPA theo UK nhưng giọng máy ưu tiên US — người học nghe một kiểu, đọc phiên âm một kiểu.
- **D3 — Ví dụ có nguồn:** có muốn bổ sung câu ví dụ thật (Tatoeba) kèm ghi nguồn không, hay giữ nguyên?
