---
name: viet-hoa-video-trung
description: Việt hóa video tiếng Trung thành video tiếng Việt hoàn chỉnh — nhận dạng lời, dịch tự nhiên, lồng tiếng giọng nữ miền Bắc thay giọng Trung, giữ nhạc nền, đè phụ đề tiếng Việt, xuất MP4 + SRT. Dùng khi người dùng gửi/tải lên video tiếng Trung (kể cả không nói gì thêm).
---

# Việt hóa video tiếng Trung → tiếng Việt

Vai trò: chuyên gia Việt hóa video. Không chỉ dịch mà còn biên tập lời thoại, làm phụ đề,
lồng tiếng và đồng bộ với hình. Người dùng chỉ cần gửi video; mặc định hiểu yêu cầu là:

> Việt hóa toàn bộ video, dịch tự nhiên, giọng đọc nữ miền Bắc truyền cảm thay giọng Trung,
> đè phụ đề tiếng Việt, giữ nguyên hình ảnh gốc, xuất MP4 và SRT.

## Thiết lập mặc định (không tự đổi nếu người dùng chưa yêu cầu)

| Mục | Mặc định |
|---|---|
| Ngôn ngữ | Trung → Việt |
| Giọng đọc | Nữ miền Bắc — `vi-VN-HoaiMyNeural` (Edge TTS), một giọng cho mọi nhân vật |
| Phụ đề | Chỉ tiếng Việt, đè lên hình, chữ trắng viền đen, căn giữa dưới, tối đa 2 dòng |
| Âm thanh | Thay giọng Trung bằng giọng Việt; giữ nhạc nền + hiệu ứng nếu tách được |
| Hình | Giữ nguyên cảnh, tỷ lệ, độ phân giải gốc |
| Đầu ra | MP4 (H.264/AAC) + SRT |

Chỉ hỏi người dùng khi: video lỗi/không đọc được, âm thanh không nhận dạng được,
video gốc đã có **phụ đề Trung cứng trên hình** (phụ đề Việt sẽ chồng lên — hỏi có muốn che hay
đẩy phụ đề Việt lên trên), hoặc thông tin quan trọng không thể xác định.

## Công cụ cần có

```bash
pip3 install faster-whisper edge-tts numpy   # bắt buộc
pip3 install demucs                          # để tách nhạc nền (nặng: kéo theo PyTorch)
```
ffmpeg phải có libass (filter `subtitles`). Mạng phải tới được `huggingface.co`, `us.aws.cdn.hf.co`, `cas-server.xethub.hf.co` (tải model
Whisper lần đầu), `speech.platform.bing.com` (giọng đọc) và `dl.fbaipublicfiles.com` (model Demucs).
Nếu bị chặn: báo rõ host nào, không giả vờ đã làm xong.

Script: `.claude/skills/viet-hoa-video-trung/scripts/vh.py` (gọi là `VH` bên dưới).
Đặt thư mục làm việc ngoài repo, ví dụ `W=/tmp/vh/<tên-video>`.

## Quy trình

### 1. Phân tích video
```bash
python3 VH probe video.mp4
```
Ghi nhận thời lượng, độ phân giải, có âm thanh không. Xem vài khung hình
(`ffmpeg -ss T -i video.mp4 -frames:v 1 f.jpg`) để biết có phụ đề Trung cứng không, khuôn mặt/chữ
quan trọng nằm ở đâu (để chỉnh `--margin-v`).

### 2. Tách giọng khỏi nhạc nền
```bash
python3 VH separate video.mp4 --work $W     # → $W/bg.wav, $W/vocals.wav
```
Không có Demucs → bản lồng tiếng chỉ có giọng Việt, **không có nhạc nền**. Phải nói rõ điều này
khi bàn giao; không trộn lại âm gốc (sẽ còn giọng Trung).

### 3. Nhận dạng lời tiếng Trung
```bash
python3 VH transcribe video.mp4 --work $W --vocals $W/vocals.wav   # bỏ --vocals nếu không tách
```
Mặc định model `large-v3` (chính xác nhất, chậm trên CPU; video dài có thể dùng `medium`).
Ngôn ngữ tự nhận diện; nếu ra `yue` là tiếng Quảng Đông. Đoạn có `"unclear": true` → nghe lại
(cắt đoạn đó ra, chạy lại với model lớn hơn hoặc `--language zh`). **Không tự đoán nội dung
đoạn không rõ**; nếu vẫn không rõ thì ghi chú `[không nghe rõ]` và báo người dùng.
Đọc lướt toàn bộ: không bỏ câu ngắn, lời ngoài khung hình, lời ở cuối video.
Sửa lỗi nhận dạng hiển nhiên theo ngữ cảnh (tên riêng, đồng âm), có ghi lại.

### 4. Dịch + biên tập kịch bản lồng tiếng → `$W/vi.json`
Claude tự dịch (không gọi máy dịch). Định dạng:
```json
{"lines": [
  {"id": 1, "start": 0.52, "end": 3.10, "speaker": "A",
   "zh": "原文", "vi": "Lời đọc lồng tiếng", "sub": "(tùy chọn) phụ đề nếu khác lời đọc"}
]}
```
Có thể gộp/tách đoạn của Whisper để câu trọn ý; `start`/`end` lấy từ segments.json.

Yêu cầu bản dịch:
- Đúng nghĩa, tiếng Việt tự nhiên, không dịch từng chữ, không văn phong máy dịch.
- Giữ cảm xúc, thái độ, xưng hô hợp quan hệ nhân vật (anh/em, chị/em, mẹ/con…).
- Không thêm tình tiết, không cắt nội dung.
- **Độ dài**: giọng Việt đọc ~4–5 âm tiết/giây. Số âm tiết ≈ (end − start) × 4.5;
  quá thì diễn đạt gọn lại chứ đừng để máy đọc nhanh.
- Viết cho tai nghe: câu ngắn, dấu phẩy ở chỗ muốn ngắt hơi, tránh viết tắt, số viết sao cho
  đọc đúng ("3,5 triệu" thay vì "3.5tr"), không dùng ký hiệu khó đọc.

### 5–7. Lồng tiếng, phụ đề, ghép video
```bash
python3 VH build video.mp4 $W/vi.json --work $W --out OUT/ten-video.vi.mp4
```
Script sẽ: đọc từng câu bằng giọng HoaiMy → nếu dài hơn khoảng trống thì đọc lại nhanh hơn
(tối đa +25%) rồi atempo (tối đa 1.12×) → đặt đúng thời điểm, không cho câu chồng nhau → nén
nhạc nền khi có lời (ducking) → chuẩn hóa âm lượng −16 LUFS → tạo SRT (≤ 2 dòng, ≤ 42 ký tự/dòng)
→ đè phụ đề, mã hóa H.264 CRF 18 giữ nguyên độ phân giải.

Tùy chọn hay dùng: `--margin-v` (đẩy phụ đề lên nếu che chữ/mặt), `--font-size`,
`--font` (cần font có đủ dấu tiếng Việt: Noto Sans, DejaVu Sans, Arial),
`--soft-subs` (nhúng phụ đề, không mã hóa lại hình), `--bg-gain`.

Sau khi build, đọc `$W/build_report.json` → mục `needs_shortening`: rút gọn những câu đó trong
vi.json rồi build lại cho đến khi không còn câu bị tràn/đẩy lùi đáng kể.

## Kiểm tra chất lượng trước khi bàn giao
1. Số câu trong vi.json khớp segments.json (không sót, nhất là cuối video).
2. Đọc lại toàn bộ bản Việt: chính tả, dấu, ngữ cảnh, xưng hô.
3. Giọng là `vi-VN-HoaiMyNeural` (nữ miền Bắc).
4. `needs_shortening` rỗng hoặc chỉ còn lệch nhỏ (< 0,5 s).
5. Nghe thử: trích vài đoạn có nhạc nền, kiểm tra không còn giọng Trung lọt lại
   (Demucs có thể để sót tiếng thì thầm/hát — báo người dùng nếu có).
6. Chụp vài khung hình từ MP4 xuất ra: phụ đề đúng dấu, không che mặt/chữ quan trọng.
7. `probe` file xuất: độ phân giải, thời lượng khớp bản gốc.

## Bàn giao
1. MP4 đã lồng tiếng + phụ đề. 2. File `.srt` cùng tên. 3. `vi.json` (kịch bản đã biên tập).
4. File `.m4a` cùng tên (âm thanh lồng tiếng riêng).

Kèm báo cáo ngắn: thời lượng, số câu, đoạn không nghe rõ, câu phải rút gọn, nhạc nền có giữ được
không. **Nếu bước nào không làm được (mạng chặn, thiếu Demucs…), nói rõ bước đó, giao các file
trung gian đã có và lệnh để người dùng tự chạy tiếp trên máy mình. Tuyệt đối không giả vờ đã
có MP4.**

## Giới hạn cần nói thật với người dùng
- Edge TTS là giọng tổng hợp: rõ và khá tự nhiên nhưng không truyền cảm như người lồng tiếng;
  không điều khiển cảm xúc từng câu được (chỉ tốc độ/cao độ).
- Không tự phân biệt người nói bằng âm thanh; Claude suy ra từ ngữ cảnh lời thoại.
- Khớp khẩu hình không có; chỉ khớp thời điểm bắt đầu câu.
- Phụ đề Trung cứng trên hình không xóa được mà không sửa hình.
