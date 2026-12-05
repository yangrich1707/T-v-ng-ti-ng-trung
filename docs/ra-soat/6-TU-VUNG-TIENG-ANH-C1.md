# Báo cáo 6 — Từ vựng tiếng Anh trình độ C1 (riêng)

Ngày rà soát: 05/12/2026. **Chưa sửa dữ liệu. Không đổi cấp CEFR của từ nào.**

## 0. Điều cần biết trước: dữ liệu hiện tại **không có nhóm C1**

| Sự thật | Căn cứ |
|---|---|
| **0/6.925 từ** trong ứng dụng mang nhãn C1 | Cấp của `en-words.js` lấy từ CEFR-J Wordlist 1.5, danh sách này **chỉ có A1–B2** |
| Bộ IELTS (410 từ) có 3 mức “B1 / B2 · IELTS 5.5–6.0 / IELTS 6.5+” nhưng đều ghi **“(ước lượng)”** | Mức IELTS là băng điểm do người soạn ước lượng, **không phải CEFR**. 94 từ “IELTS 6.5+” **không được** coi là C1 |
| Danh sách lọc cấp trong mã (`content.js`) có sẵn mục “C1”, “C2” | Chỉ dùng cho từ bạn tự thêm; kho có sẵn không có từ nào thuộc hai mục này |

Vì vậy tôi **không thể “rà soát nhóm C1 hiện có”** — nhóm đó không tồn tại. Để làm đúng yêu cầu mà không tự gán nhãn, tôi tìm một nguồn C1 có căn cứ và đối chiếu.

### Căn cứ C1 đã dùng

- **Octanove Vocabulary Profile C1/C2, bản 1.0** (Octanove Labs, phần mở rộng C1/C2 của CEFR-J; **giấy phép CC BY-SA 4.0**; tải từ kho `openlanguageprofiles/olp-en-cefrj`). Có 1.111 mục C1 và 1.025 mục C2, **tính theo từng từ loại/nghĩa**, không theo mặt chữ.
- **Chưa đối chiếu** English Vocabulary Profile (Cambridge) và Oxford 5000: hai nguồn này chỉ tra trực tuyến từng từ, có bản quyền, tôi không tải hàng loạt. Bạn nói ưu tiên các nguồn này, nên mỗi mục dưới đây **cần kiểm tra lại trên EVP/Oxford** trước khi gắn nhãn.
- Octanove và EVP/Oxford **không phải lúc nào cũng cùng cấp**. Ví dụ *innovation*: CEFR-J ghi B2, Octanove ghi C1. Tôi **giữ nguyên B2** (không hạ, không nâng) và chỉ ghi lại chỗ hai nguồn khác nhau.

### Kết quả khớp

| Nhóm | Số mục | Ý nghĩa |
|---|---|---|
| **A** — Octanove xếp C1 **đúng từ loại** đang có trong ứng dụng | 56 | Đánh giá nghĩa theo tiêu chuẩn C1 (mục 2) |
| **B** — Từ đã có ở cấp thấp, nhưng Octanove xếp C1 cho **một từ loại/nghĩa khác** (vd *house* A1 = “ngôi nhà”; *house* (động từ) C1 = “chứa, cung cấp chỗ ở”) | 57 | Từ **vẫn giữ cấp cũ**; nghĩa C1 hiện bị thiếu (mục 3) |
| **C** — Từ trong bộ IELTS **không có căn cứ C1** ở bất kỳ nguồn nào tôi có (vd *mitigate, exacerbate, undermine, unprecedented, albeit*) | 65 | **Không gắn C1.** Có thể là B2 hoặc C1 trong EVP — cần tra (mục 6) |
| C2 theo Octanove trong bộ IELTS (*curriculum, fluctuate, pedestrian, vocational, deterrent, surge, cognitive, redundant…*) | 9 | Ngoài phạm vi C1, chỉ ghi nhận |

**Về nội dung đề xuất:** collocation, word family, ví dụ và bản dịch trong các bảng dưới đây là **do tôi soạn** dựa trên kiến thức từ điển, **chưa** chép từ Oxford Collocations hay Cambridge. Chúng là bản nháp để bạn duyệt, không được tự ghi vào dữ liệu. Ví dụ “hiện có” (bộ IELTS) được ghi rõ là hiện có.

## 1. Lỗi logic phát hiện thêm (ảnh hưởng trực tiếp nhóm C1)

| Nội dung hiện tại | Vấn đề | Đề xuất | Lý do | Nguồn |
|---|---|---|---|---|
| Khi một từ có trong cả `en-words` và bộ IELTS, ứng dụng giữ **từ loại và nghĩa của en-words**, chỉ lấy từ bộ IELTS cờ IELTS + chủ đề (+ ví dụ nếu en-words trống) | 161/322 từ trùng có nghĩa khác nhau, 65 từ khác từ loại. Vd *pose*: ứng dụng hiện **danh từ · “tạo dáng; đặt ra”**, trong khi bộ IELTS có sẵn **động từ · “gây ra (mối đe dọa, vấn đề)”** — đúng nghĩa C1 mà người học IELTS cần | Hiện **cả hai nghĩa** (nghĩa chung + nghĩa IELTS) thay vì bỏ một bên; không xóa dữ liệu nào | Không bên nào luôn tốt hơn (vd *subject*: en-words “môn học; chủ đề” đầy đủ hơn IELTS) nên không thể chọn một bên | Đọc `content.js` + so trên dữ liệu |

## 2. Nhóm A — 56 mục C1 đúng từ loại

Viết tắt cấp: CEFR-J A1–B2 · “≈” = mức IELTS ước lượng · OVP = Octanove. Mức: **Cao** = chắc chắn · **TB** = nên kiểm tra từ điển.

### 2.1 Từ học thuật / IELTS (18 từ chỉ có trong bộ IELTS + 4 từ trùng)

| Từ (cấp hiện tại · OVP) | Hiện tại | Đề xuất | Collocation · word family · phân biệt với từ B2 | Ví dụ | Lý do |
|---|---|---|---|---|---|
| **sustainable** (B2≈ · C1 adj) | tính từ · bền vững | tính từ · **bền vững (không làm cạn kiệt tài nguyên); có thể duy trì lâu dài** | *sustainable development / growth / energy / tourism; environmentally sustainable; financially sustainable*. Họ từ: sustain (v), sustainability (n). ≠ *sustained* (liên tục, kéo dài: sustained effort) | Hiện có: “We need more sustainable ways of producing food.” → “Chúng ta cần những cách sản xuất lương thực bền vững hơn.” — đúng | Thiếu nghĩa “có thể duy trì được” (*a sustainable pace* = nhịp độ giữ được lâu) — TB |
| **detrimental** (6.5+≈ · C1) | tính từ · gây hại, gây tổn hại | Giữ; thêm **“(trang trọng)”** | *detrimental **to** sth* (giới từ bắt buộc); *a detrimental effect / impact on*; *potentially / seriously detrimental*. Trang trọng hơn *harmful* (B1) | Hiện có — đúng | Ghi nhãn văn phong để người học không dùng trong nói thường ngày — Cao |
| **alleviate** (6.5+≈ · C1) | động từ · làm giảm nhẹ, xoa dịu | Giữ | *alleviate poverty / pain / suffering / symptoms / pressure / congestion*. ≠ *eliminate* (loại bỏ hẳn); ≈ *ease, relieve* (B2) | Hiện có — đúng | Thêm phân biệt: alleviate **không** có nghĩa giải quyết hết — lỗi hay gặp trong IELTS Writing — Cao |
| **ethical** (6.5+≈ · C1) | tính từ · thuộc về đạo đức | tính từ · **(thuộc) đạo đức; hợp đạo đức, có đạo đức** | *ethical issues / concerns / dilemma / standards; ethically acceptable*. Trái nghĩa *unethical*. Dễ nhầm **ethnic** (dân tộc) | Hiện có — đúng | Thiếu nghĩa đánh giá “hợp đạo đức” (*ethical investment* = đầu tư có đạo đức) — Cao |
| **sedentary** (6.5+≈ · C1) | tính từ · ít vận động | Giữ | *sedentary lifestyle / job / behaviour*. Đi với chủ đề sức khỏe | Hiện có — đúng | Không cần sửa |
| **drawback** (6.5+≈ · C1) | danh từ · nhược điểm, mặt hạn chế | Giữ | *the main / major / only drawback **of** / **to** sth*. ≈ *disadvantage* (B2) nhưng tự nhiên hơn trong bài viết | Hiện có — đúng | Không cần sửa |
| **coverage** (B2≈ · C1) | danh từ · sự đưa tin (của báo chí) | danh từ · **sự đưa tin; phạm vi bảo hiểm; vùng phủ sóng; mức bao phủ (chương trình học, tiêm chủng)** | *media / news coverage; insurance coverage; mobile coverage; vaccine coverage* | Hiện có — đúng | Từ đa nghĩa, đang chỉ có 1 nghĩa — Cao |
| **itinerary** (B2≈ · C1) | danh từ · lịch trình chuyến đi | Giữ | *plan / draw up an itinerary*. Hẹp hơn *schedule* (B1): chỉ dùng cho chuyến đi | Hiện có — đúng | Không cần sửa |
| **gadget** (B2≈ · C1) | danh từ · thiết bị công nghệ nhỏ | danh từ · **đồ dùng/thiết bị nhỏ tiện ích** (không nhất thiết là công nghệ: *kitchen gadget*) | *the latest gadgets; kitchen / electronic gadgets* | Hiện có — đúng | Nghĩa hiện tại hẹp hơn nghĩa gốc — TB |
| **credible** (6.5+≈ · C1) | tính từ · đáng tin, có uy tín | Giữ | *credible source / evidence / threat / witness*. Danh từ *credibility*. Dễ nhầm **credulous** (cả tin), **creditable** (đáng khen) | Hiện có — đúng | Thêm cặp dễ nhầm — Cao |
| **sprawl** (6.5+≈ · C1 n + v) | danh từ · sự mở rộng tràn lan (của đô thị) | **danh từ, động từ** · (n) sự lan rộng lộn xộn; (v) **nằm/ngồi duỗi dài; trải dài lộn xộn** | *urban / suburban sprawl; a sprawling city; sprawl on the sofa* | Hiện có — đúng. Thêm: “He sprawled on the sofa after work.” → “Anh ấy nằm duỗi dài trên sofa sau giờ làm.” | Thiếu từ loại động từ mà OVP xếp C1 — Cao |
| **juvenile** (6.5+≈ · C1 n + adj) | tính từ · (thuộc) vị thành niên | **tính từ, danh từ** · (adj) vị thành niên; **(chê) trẻ con, non nớt**; (n, pháp lý) người chưa thành niên | *juvenile crime / offender / court; juvenile behaviour* | Hiện có — đúng | Thiếu nghĩa chê bai (sắc thái C1) và danh từ — Cao |
| **marginally** (6.5+≈ · C1) | trạng từ · không đáng kể, rất ít | trạng từ · **nhẹ, một chút** | *rise / fall / increase marginally; marginally higher / better* (IELTS Writing Task 1) ≈ *slightly* (B1) | Hiện có: “Exports rose marginally in 2019.” → đề xuất dịch “Xuất khẩu **tăng nhẹ** năm 2019.” (thay “tăng không đáng kể”) | “Không đáng kể” mang sắc thái coi nhẹ, *marginally* chỉ mô tả mức độ — TB |
| **plummet** (6.5+≈ · C1) | động từ · giảm mạnh, lao dốc | Giữ | *prices / sales / numbers plummeted; plummet **from** X **to** Y*. Mạnh hơn *drop, fall sharply* (Task 1) | Hiện có — đúng | Không cần sửa |
| **monotonous** (6.5+≈ · C1) | tính từ · đơn điệu, nhàm chán | Giữ | *monotonous work / routine / voice*. Mạnh và trang trọng hơn *boring* (A1), nhấn vào sự **lặp lại** | Hiện có — đúng | Thêm phân biệt — Cao |
| **degradation** (6.5+≈ · C1) | danh từ · sự suy thoái | danh từ · **sự suy thoái (môi trường, đất…); sự làm mất phẩm giá** | *environmental / land / soil degradation*. ≈ *deterioration* (B2) | Hiện có — đúng | Thiếu nghĩa thứ hai — TB |
| **hence** (6.5+≈ · C1) | trạng từ · do đó, vì thế | trạng từ (trang trọng) · **do đó, vì thế; (sau khoảng thời gian) kể từ bây giờ** | Cấu trúc đặc biệt: ***hence* + cụm danh từ** (*hence the delay*). Dùng trong Writing; tránh trong Speaking | Hiện có: “…, hence the delay.” → “…, do đó mới chậm trễ.” — đúng | Ghi chú cấu trúc + văn phong — Cao |
| **thereby** (6.5+≈ · C1) | trạng từ · nhờ đó, qua đó | Giữ, thêm “(trang trọng)” | ***thereby* + V-ing** (*thereby reducing…*). ≠ *therefore* (nối hai mệnh đề) | Hiện có — đúng | Ghi chú cấu trúc — Cao |
| **pose** (B2 · C1 v) | **danh từ** · tạo dáng; đặt ra | **động từ, danh từ** · (v) **gây ra, đặt ra (mối đe dọa, thách thức, câu hỏi)**; tạo dáng; (n) tư thế | *pose a threat / risk / challenge / problem / question* | Bộ IELTS có sẵn: “Climate change poses a serious threat to coastal cities.” — bị ẩn (mục 1) | **Sai từ loại** (nghĩa là động từ, ghi danh từ) — Cao |
| **innovation** (B2 · C1) | danh từ · sự đổi mới | danh từ · sự đổi mới; **sáng kiến, cái mới** (đếm được) | *technological innovation; drive / foster / encourage innovation* | Bộ IELTS có sẵn — đúng | CEFR-J B2 ↔ OVP C1: **giữ B2** — TB |
| **innovative** (B2 · C1) | tính từ · đổi mới, sáng tạo | Giữ | *innovative approach / solution / design* | — | Không cần sửa |
| **exotic** (B2 · C1) | tính từ · ngoại lai, kỳ lạ | tính từ · **lạ và hấp dẫn (vì đến từ nơi xa)** | *exotic fruit / food / location / species* (*exotic species* = loài ngoại lai) | Bộ IELTS có sẵn: “…exotic fruits in Thailand.” | “Kỳ lạ” thiếu sắc thái **hấp dẫn** — TB |

### 2.2 Từ đã có, nghĩa/sắc thái chưa đủ cho C1

| Từ (cấp · OVP) | Hiện tại | Đề xuất | Collocation · phân biệt | Ví dụ đề xuất (Claude soạn) | Lý do |
|---|---|---|---|---|---|
| **imperative** (B2 · C1 adj + n) | **danh từ** · cấp bách | **tính từ, danh từ** · (adj, trang trọng) **cấp bách, bắt buộc**; (n) điều bắt buộc; (ngữ pháp) thức mệnh lệnh | *It is imperative **that** sb (should) do…; a moral / economic imperative* | “It is imperative that we act now.” → “Chúng ta bắt buộc phải hành động ngay.” | **Sai từ loại**: nghĩa “cấp bách” là tính từ — Cao |
| **exploit** (B2 · C1 v) | động từ · khai thác; bóc lột | động từ · khai thác, tận dụng; **bóc lột; lợi dụng** | *exploit resources / an opportunity / a weakness; exploit workers*. Danh từ *exploitation*. ≠ *explore* | “Some firms exploit cheap labour.” → “Một số công ty bóc lột lao động giá rẻ.” | Thêm “lợi dụng”; nghĩa tích cực/tiêu cực phụ thuộc ngữ cảnh — TB |
| **withdrawal** (B2 · C1) | danh từ · sự rút lui; rút tiền | danh từ · sự rút (quân, tiền, khỏi hiệp ước); **sự cai nghiện, hội chứng cai**; sự thu mình | *troop withdrawal; cash withdrawal; withdrawal **from** an agreement; withdrawal symptoms* | — | Thiếu nghĩa y học thường gặp — Cao |
| **conceive** (B2 · C1) | động từ · hình dung; thụ thai | động từ · **nghĩ ra, hình thành (ý tưởng, kế hoạch)**; hình dung; thụ thai | *conceive a plan / an idea; conceive **of** sth as…* | “The project was conceived in 2015.” → “Dự án được hình thành năm 2015.” | Thiếu nghĩa phổ biến nhất trong văn học thuật — Cao |
| **conceivable** (B2 · C1) | tính từ · có thể hình dung | Giữ; thêm “có thể xảy ra” | *every conceivable way; It is conceivable that…* | — | Đủ dùng — TB |
| **complexity** (B2 · C1) | danh từ · sự phức tạp | Giữ | *the complexity **of** the issue; add complexity* | — | Không cần sửa |
| **recollection** (B2 · C1) | danh từ · ký ức | danh từ · **sự nhớ lại; ký ức** | *have no recollection of; **to the best of my recollection*** (theo như tôi nhớ) | — | Thiếu nghĩa hành động nhớ — TB |
| **indispensable** / **dispensable** (B2 · C1) | không thể thiếu / không cần thiết | dispensable: **có thể bỏ đi được, không thiết yếu** | *indispensable **to** / **for**; an indispensable tool*. “Không cần thiết” quá mạnh cho *dispensable* | — | Sắc thái — TB |
| **allegation** (B2 · C1) | danh từ · lời cáo buộc | danh từ · lời cáo buộc **(chưa được chứng minh)** | *make / deny / investigate allegations of corruption* | — | Sắc thái “chưa chứng minh” là cốt lõi — Cao |
| **personification** (B2 · C1) | danh từ · phép nhân hóa | danh từ · phép nhân hóa; **hiện thân** | *the personification of evil / kindness* | “She is the personification of patience.” → “Cô ấy là hiện thân của sự kiên nhẫn.” | Thiếu nghĩa thường gặp ngoài văn học — Cao |
| **agonize** (B2 · C1) | động từ · đau khổ, day dứt | động từ · **day dứt, đắn đo mãi** | *agonize **over / about** a decision* | — | Nghĩa thường dùng là đắn đo khi quyết định — TB |
| **expedition** (B2 · C1) | danh từ · cuộc thám hiểm | Giữ; thêm “chuyến đi (có mục đích)” | *a shopping / fishing expedition; mount an expedition* | — | TB |
| **tomb** (B2 · C1) | danh từ · ngôi mộ, lăng | Giữ | — | — | Không cần sửa |
| **humble** (B2 · C1 adj + v) | tính từ · khiêm tốn | **tính từ, động từ** · khiêm tốn; **khiêm nhường, xuất thân thấp (humble origins)**; (v) làm bẽ mặt; (thể thao) đánh bại đội mạnh | *humble beginnings / background; a humbling experience* | — | Thiếu nghĩa “xuất thân bình dị” và động từ — Cao |
| **commission** (B2 · C1 n + v) | danh từ · ủy ban; tiền hoa hồng | **danh từ, động từ** · ủy ban; tiền hoa hồng; (v) **đặt làm, ủy thác (nghiên cứu, tác phẩm)** | *commission a report / study / painting; on commission* | “The government commissioned a report on poverty.” → “Chính phủ đặt làm một báo cáo về nghèo đói.” | Thiếu động từ rất hay gặp trong tin tức, học thuật — Cao |
| **cast** (B2 · C1 n + v) | danh từ, động từ · dàn diễn viên; ném | + **(v) chọn vai; cast doubt on** (gây nghi ngờ); **(n) bó bột** | *cast doubt / light / a shadow on; cast a vote; a plaster cast* | “The new evidence casts doubt on his story.” → “Bằng chứng mới khiến câu chuyện của anh ta bị nghi ngờ.” | Từ đa nghĩa, đang thiếu đúng các nghĩa C1 mà OVP ghi — Cao |
| **lap** (B2 · C1, “run a lap”) | danh từ · đùi; vòng (đua) | Đủ | *run / swim a lap; final lap* | — | Không cần sửa |
| **talkative** (B1 · C1) / **ecstatic** / **ecstasy** / **recite** (B1–B2 · C1) | nói nhiều / ngây ngất / niềm vui tột độ / đọc thuộc lòng | Giữ; *ecstasy* thêm nghĩa **“thuốc lắc (MDMA)”** | — | — | CEFR-J thấp hơn OVP: **giữ cấp CEFR-J** |
| **behind** (A1 · C1 prep: “the cause of”) | phó từ, giới từ · phía sau | + **đứng sau, là nguyên nhân của** | *the reason / idea / force behind sth; Who is behind the attack?* | “What is the reason behind this decision?” → “Lý do đằng sau quyết định này là gì?” | Thiếu nghĩa C1 hay dùng trong Writing — Cao |
| **rich** (A1 · C1: “fat/flavor”) | tính từ · giàu | + **(đồ ăn) béo, nhiều chất; đậm đà; giàu (tài nguyên): rich in** | *rich in vitamins / minerals; rich food / colour / history* | — | Đa nghĩa — Cao |
| **fit** (A2 · C1: “appropriate”) | vừa; khỏe mạnh | + **phù hợp, thích đáng** | *fit for purpose; see fit to do sth; fit to eat* | — | Cao |
| **nature** (A2 · C1: “basic quality”) | thiên nhiên; bản chất | Đủ; thêm cụm | *by nature; the nature of the problem; human nature* | — | Đã có nghĩa |
| **battery** (A2 · C1: “assault and battery”) | pin | + **(pháp lý) tội hành hung; một loạt (a battery of tests)** | *a battery of tests / questions* | — | TB |
| **drive** (A1 · C1 n + v) | lái xe | + **(n) động lực, nghị lực; chiến dịch; ổ đĩa; (v) thúc đẩy** | *drive growth / innovation; a recruitment drive; a strong drive to succeed* | “Exports drive economic growth.” → “Xuất khẩu thúc đẩy tăng trưởng kinh tế.” | Thiếu nghĩa học thuật quan trọng — Cao |
| **drill** (A2 · C1: “emergency practice”) | máy khoan; bài luyện tập | + **diễn tập (fire drill)** | *fire / safety drill* | — | TB |
| **resort** (B1 · C1 n “course of action” + v) | khu nghỉ dưỡng | + **(n) phương sách; (v) resort to** (buộc phải dùng đến) | ***as a last resort; resort to violence*** | “They resorted to legal action.” → “Họ buộc phải dùng đến biện pháp pháp lý.” | Thiếu nghĩa rất hay gặp — Cao |
| **jog** (B1 · C1: “cause to remember”) | chạy bộ | + **gợi lại (trí nhớ)** | ***jog sb's memory*** | — | TB |
| **wing**, **pupil**, **calf** (B1 · C1) | cánh / học sinh; con ngươi / con bê; bắp chân | *wing* + **phe, cánh (chính trị); dãy nhà, chái** | *left-wing / right-wing; the east wing* | — | pupil, calf đã có nghĩa C1 — đủ |
| **automatically** (A2 · C1) | tự động | + **theo phản xạ, vô thức** | *react / respond automatically* | — | TB |

## 3. Nhóm B — 57 từ có nghĩa C1 ở **từ loại khác** (từ giữ cấp cũ)

Tất cả đều cùng một vấn đề: nghĩa C1 **không có** trong ô nghĩa. Đề xuất: **thêm nghĩa**, giữ nguyên cấp. Collocation/ví dụ do Claude soạn.

| Từ (cấp) | Hiện tại | Nghĩa C1 cần thêm (OVP) | Collocation tiêu biểu |
|---|---|---|---|
| man (A1) | người đàn ông | (v) **trực, điều khiển (vị trí, thiết bị)** | *man the desk / phones; manned flight* |
| house (A1) | ngôi nhà | (v) **chứa, là nơi đặt; cho ở** | *The museum houses 5,000 works.* |
| class (A1) | lớp học | (v) **xếp loại, coi là** | *be classed as* |
| ground (A1) | mặt đất | (v) **dựa trên; cấm bay; cấm túc** | *be grounded in research* |
| contest (A1) | cuộc thi | (v) **phản đối, tranh chấp; tranh cử** | *contest a decision / an election* |
| engineer (A1) | kỹ sư | (v) **dàn dựng, sắp đặt (khéo léo)** | *engineer a deal* |
| perfect (A2) | hoàn hảo | (v) **hoàn thiện** | *perfect a technique* |
| till (A2) | cho đến khi | (n) **quầy/ngăn kéo thu tiền** | *pay at the till* |
| voice (A2) | giọng nói | (v) **bày tỏ** | *voice concerns / opposition* |
| condition (A2) | điều kiện | (v) **tác động, định hình; luyện cho quen** | *be conditioned by* |
| desert (A2) | sa mạc | (v) **bỏ rơi; đào ngũ** | *desert one's family* |
| tone (A2) | giọng điệu | (v) **làm săn chắc; tone down: giảm nhẹ** | *tone down the language* |
| tune (A2) | giai điệu | (v) **lên dây; dò kênh; điều chỉnh** | *tune in; fine-tune* |
| harvest (A2) | mùa gặt | (v) **thu hoạch; thu thập (dữ liệu…)** | *harvest crops / data* |
| orphan (A2) | trẻ mồ côi | (v) **làm mồ côi** | *be orphaned* |
| bloom (A2) | hoa; nở hoa | (v) **nở; phát triển rực rỡ** | *in full bloom* |
| landscape (A2) | phong cảnh | (v) **tạo cảnh quan** | *landscaped gardens* |
| automatic (A2) | tự động | (v) — **nghi lỗi trong OVP** (*automatic* không có động từ; có thể là *automate*) | Không thêm; cần tra EVP |
| chart (A2) | biểu đồ | (v) **ghi lại, theo dõi; vẽ bản đồ** | *chart the progress / rise of* |
| hanging (B1) | treo lơ lửng | (n) **sự treo cổ; tấm treo tường** | *wall hangings* |
| signal (B1) | tín hiệu | (v) **báo hiệu, cho thấy** | *signal a change / shift* |
| firm (B1) | công ty; chắc chắn | (v) **làm săn chắc; firm up: chốt** | *firm up plans* |
| recall (B1) | nhớ lại | (n) **sự thu hồi (sản phẩm); trí nhớ** | *product recall; total recall* |
| aboard (B1) | trên (tàu) — phó từ | (giới từ) **lên/trên** + thêm từ loại giới từ | *aboard the ship* |
| launch (B1) | ra mắt; phóng | (n) **sự ra mắt; xuồng máy** | *product launch* |
| absolute (B1) | tuyệt đối | (n) **điều tuyệt đối** | *moral absolutes* |
| brief (B1) | ngắn gọn | (v) **chỉ dẫn, thông báo tóm tắt** | *brief sb on sth; briefing* |
| burst (B1) | nổ tung | (n) **cơn, tràng, đợt** | *a burst of energy / laughter* |
| institute (B1) | viện | (v) **thiết lập, tiến hành** | *institute reforms / proceedings* |
| pace (B1) | nhịp độ | (v) **đi tới đi lui; điều chỉnh tốc độ** | *pace yourself* |
| puzzle (B1) | câu đố | (v) **làm bối rối** | *be puzzled by* |
| bald (B1) | hói | (v) **bị hói dần** | *balding* |
| lodge (B1) | nhà nghỉ | (v) **nộp (đơn); mắc kẹt; ở trọ** | *lodge a complaint / an appeal* |
| craft (B1) | nghề thủ công | (v) **chế tác tỉ mỉ** | *well-crafted* |
| frost (B1) | sương giá | (v) **phủ sương giá** | *frosted glass* |
| dependent (B1) | phụ thuộc | (n) **người phụ thuộc (về tài chính)** | *claim dependents* |
| paddle (B1) | mái chèo | (v) **chèo; lội nước** | — |
| boast (B1) | khoe khoang | (n) **lời khoe**; **(v, C1) có (điều đáng tự hào)** | *The city boasts three universities.* |
| contract (B2) | hợp đồng | (v) **co lại; mắc (bệnh); ký hợp đồng thuê** | *contract a disease* |
| campaign (B2) | chiến dịch | (v) **vận động** | *campaign for / against* |
| stock (B2) | hàng tồn kho; cổ phiếu | (v) **bày bán, trữ hàng** | *stock up on* |
| shed (B2) | nhà kho nhỏ; rụng (lá) — **danh từ** | (v) **rụng, lột; loại bỏ; cắt giảm** + thêm từ loại động từ | *shed light on; shed jobs / weight* |
| plague (B2) | bệnh dịch | (v) **gây khốn đốn** | *be plagued by problems* |
| rally (B2) | cuộc mít tinh | (v) **tập hợp; phục hồi (giá)** | *rally support; shares rallied* |
| sketch (B2) | bản phác họa — **động từ** | (n) **bản phác thảo; tiểu phẩm hài** + sửa từ loại | *comedy sketch* |
| anchor (B2) | mỏ neo; người dẫn bản tin | (v) **thả neo; neo giữ; dẫn chương trình** | *be anchored in* |
| tread (B2) | bước đi | (n) **bước chân; gai lốp** | *tread carefully* |
| awe (B2) | sự kính sợ | (v) **làm kính phục** | *be awed by; awe-inspiring* |
| usher (B2) | người dẫn chỗ — **động từ** | (v) **dẫn; usher in: mở ra (thời kỳ)** + sửa từ loại | *usher in a new era* |
| exhaust (B2) | làm kiệt sức; khí thải — **danh từ** | (v) **làm cạn kiệt (tài nguyên)** + thêm từ loại động từ | *exhaust resources / options* |
| scramble (B2) | tranh giành; trứng bác | (n) **cuộc tranh giành** | *a scramble for tickets* |
| refresh (B2) | làm mới — **danh từ** | (v) **làm sảng khoái; refresh one's memory** + sửa từ loại | *refresh the page* |
| splatter (B2) | bắn tung tóe — **danh từ** | (v) + sửa từ loại | — |
| query (B2) | câu hỏi | (v) **chất vấn, nghi vấn** | *query a bill / decision* |
| stagger (B2) | loạng choạng — **danh từ** | (v) **loạng choạng; làm sửng sốt; bố trí so le** + sửa từ loại | *staggering cost; staggered hours* |

**Lỗi từ loại phát hiện trong nhóm này (Cao):** *pose, imperative, shed, sketch, usher, exhaust, refresh, splatter, stagger* — ô từ loại không khớp nghĩa đang ghi. Đây là lỗi của dữ liệu nguồn, không phụ thuộc vào chuyện có gắn C1 hay không.

## 4. Dùng trong IELTS Academic

| Từ | Writing | Speaking | Ghi chú |
|---|---|---|---|
| hence, thereby, albeit | Phù hợp | Tránh (quá trang trọng) | Cấu trúc: *hence* + N; *thereby* + V-ing |
| plummet, marginally, surge, plateau | **Task 1** (mô tả số liệu) | Ít dùng | *surge, plateau* có trong bộ IELTS; OVP xếp *surge* C2 |
| detrimental, alleviate, mitigate, exacerbate, pose a threat | **Task 2** | Được, nếu tự nhiên | Lỗi hay gặp: *alleviate* ≠ giải quyết triệt để |
| drawback, credible, sustainable, ethical | Task 2 | Được | — |
| sedentary, monotonous, gadget, itinerary | Ít | **Phù hợp Speaking** (lối sống, công việc, du lịch) | — |

## 5. Những cặp dễ nhầm cần ghi chú trong ứng dụng

credible / credulous / creditable · ethical / ethnic · exploit / explore · sustainable / sustained · indispensable / dispensable · hence / thus / therefore / thereby · alleviate / eliminate · juvenile / youthful / childish · degradation / deterioration · marginally / slightly / significantly.

## 6. Nhóm C — 65 từ trong bộ IELTS **không có căn cứ C1**

literacy, workload, emission, renewable, disposable, automation, obesity, ageing, migrate, inequality, housing, congestion, infrastructure, globalisation, exacerbate, mitigate, allocate, undermine, prioritise, emphasise, epidemic, biodiversity, depletion, urbanisation, obsolete, dependence, predominantly, compelling, neighbourhood, smartphone, censorship, landmark, overcrowded, offence, deter, respectively, freelance, landfill, immune, processed, bias, intrusive, authentic, influx, amenity, rehabilitation, plateau, comparable, subsequently, disparity, rote, plagiarism, holistic, cutting-edge, vulnerable, unprecedented, burnout, irreversible, chronic, longevity, marginalised, cohesion, affluent, albeit, advocate.

Nhiều từ trong số này *có thể* là C1 trong English Vocabulary Profile (vd *exacerbate, undermine, unprecedented, albeit*), nhưng tôi **không có căn cứ đã kiểm tra** nên không gắn nhãn. Muốn xếp cấp chính xác cho nhóm này phải tra EVP từng từ.

## 7. Cần bạn quyết định

1. **Có muốn hiện nhãn C1 trong ứng dụng không?** Nếu có, tôi đề xuất **thêm** một nhãn phụ “C1 (Octanove)” ở cạnh cấp CEFR-J, **không thay** cấp hiện tại. Ví dụ *innovation*: “B2 · C1 theo Octanove”. Như vậy không hạ cấp, không đổi phân loại, và luôn ghi rõ nguồn. Octanove dùng giấy phép CC BY-SA 4.0, nên phải ghi nguồn trong ứng dụng.
2. **Có cho tôi tra English Vocabulary Profile / Oxford từng từ không?** Phạm vi là 56 + 57 mục ở trên, cộng 65 từ nhóm C. Việc này là tra cứu để đối chiếu, không chép nội dung từ điển vào ứng dụng.
3. **Thứ tự sửa đề xuất:**
   - (a) 9 lỗi từ loại: an toàn, có căn cứ rõ.
   - (b) Lỗi logic mục 1: hiện cả nghĩa IELTS.
   - (c) Bổ sung nghĩa còn thiếu cho nhóm A/B: từng lô, bạn duyệt.
   - (d) Collocation và ví dụ: chỉ thêm khi bạn đồng ý dùng bản do tôi soạn, kèm nhãn “do Claude soạn”, hoặc có nguồn mở.
