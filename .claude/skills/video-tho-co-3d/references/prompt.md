# Bộ prompt làm video thơ cổ 3D

Chép nguyên khối, thay phần trong ngoặc vuông.

## 1. Đã cài skill: prompt ngắn

**Giao trọn gói**
```
Dùng skill video-tho-co-3d. Làm video cho bài thơ:
[dán nguyên văn chữ Hán, tên bài, tác giả]
Dài [20–30] giây, khổ [ngang, 4K 3840×2160], có phụ đề tiếng Việt.
Không khí: [ấm áp đêm hội / cô tịch / hào sảng].
Cho tôi xem bảng kịch bản và ý đạo diễn trước, tôi duyệt rồi mới dựng.
```

**Có video mẫu**
```
Dùng skill video-tho-co-3d. Xem video đính kèm, học nhịp cắt, bố cục và cách chuyển động máy quay,
rồi làm một video MỚI cho bài [tên bài]. Không chép lại cảnh và không dùng nhạc của video mẫu.
```

**Di tích Việt Nam, kèm ảnh**
```
Dùng skill video-tho-co-3d. Ảnh trong file zip là [tên di tích]. Dựng lại bằng 3D theo ảnh, không dán ảnh vào phim.
Mở đầu bằng một câu hỏi gây tò mò và một cảnh mạnh ngay giây đầu. Nhạc soạn riêng, hợp [trang nhã / hùng tráng].
Mỗi năm tháng, sự kiện trên màn hình phải có nguồn; chỗ nào phỏng dựng thì ghi rõ. Xuất 4K.
```

**Không có thơ, chỉ có ý**
```
Dùng skill video-tho-co-3d. Tôi muốn video về [chủ đề, ví dụ: người đi xa nhớ nhà đêm Trung thu].
Đề xuất 3 bài thơ ngắn hợp chủ đề, mỗi bài kèm một ý đạo diễn một câu. Tôi chọn rồi bạn dựng.
```

## 2. Chưa có skill: prompt đầy đủ
Dán vào một công cụ AI chạy được code (Claude Code hoặc tương tự).
```
Bạn là đạo diễn kiêm lập trình đồ họa. Dựng một phim ngắn 3D bằng Three.js, xuất ra MP4, cho bài thơ:
[dán nguyên văn chữ Hán, tên bài, tác giả]

PHONG CÁCH
- Thế giới 3D thật, một cú máy liền không cắt, [25] giây, 3840×2160 (4K), 30 fps.
- Nền xanh chàm đậm. Mọi vật viền bằng nét vàng 3D hơi run tay, dày mỏng khác nhau. Bên trong là mảng màu phẳng
  như bột màu: mái xanh ngọc, cột đỏ son, cửa giấy cam phát sáng.
- Người là hình phẳng viền vàng, không vẽ mặt, luôn hướng về máy quay.
- Trời có trăng lớn với các vòng cung đứt đoạn, núi xếp lớp viền vàng, mây cuộn, đèn trời trôi lên.
- Mặt nước phản chiếu, nhòe dọc như tranh. Quầng sáng vừa phải, có hạt giấy nhẹ.
- Chữ Hán thư pháp nhũ vàng, cột dọc từ phải sang trái, hiện từng chữ từ trên xuống, có dải tối mềm phía sau để dễ đọc.
  Phụ đề tiếng Việt nhỏ ở giữa dưới.

ĐẠO DIỄN
- Tìm câu thơ là chỗ rẽ của bài và để máy quay tự làm động tác của câu đó (ngoảnh lại, ngước lên, cúi xuống, lùi xa).
- Mở đầu: pháo hoa hoặc sao rơi xuống, chạm tới đâu nét vàng vẽ thành nhà tới đó; rồi lên màu; rồi đèn bật lan dần.
- Nhịp nhanh ở giữa, chậm và vắng ở cuối. Sau khoảnh khắc chính giữ máy gần như đứng yên ít nhất 1,5 giây.

KỸ THUẬT BẮT BUỘC
- Mọi chuyển động là hàm của thời gian t, không cộng dồn, không Math.random() thiếu hạt giống, để vẽ từng khung độc lập.
- Nét vàng là ống hình học, hiện dần theo chiều dài bằng shader. Không dùng đèn chiếu thật.
- Nhà, cổng, cầu, cây là hàm có tham số, dùng lại nhiều lần.
- Camera đi theo các mốc thời gian nối mượt, khớp nhịp nhạc [96] BPM, mỗi câu thơ bắt đầu đúng phách.
- Xuất bằng Chromium ẩn từng khung rồi ghép bằng ffmpeg. Không quay màn hình.
- Nhạc: tự tổng hợp bằng code theo ngũ cung, hoặc dùng file tôi gửi.

CÁCH LÀM
1. Đưa bảng kịch bản (giây, câu thơ, hình, máy quay, nhạc) và một câu nêu ý đạo diễn. Chờ tôi duyệt.
2. Dựng khối thô và đường máy quay. Chụp 8–12 khung, tự xem và liệt kê lỗi trước khi sửa.
3. Xuất bản nhỏ 480p, dò các khung nhảy bất thường để bắt lỗi máy quay xuyên vật.
4. Đạt rồi mới xuất bản cuối. Nói thật những gì chưa đạt.
```

## 3. Prompt chỉnh sửa
Nói bằng hình ảnh, mỗi lần 1–3 ý, kèm số giây.
```
Giây 6–9: bay chậm lại một nửa, hạ máy thấp sát mặt nước.
Giây 12: giữ yên thêm 1 giây trước khi ngước lên.
Chữ cột 3 bị chìm vào mái nhà, dời sang trái hoặc làm tối phía sau.
Bớt một nửa đèn trời, trăng to gấp rưỡi.
Cảnh cuối lạnh và vắng hơn: bỏ người qua lại, chỉ còn nhân vật và một ngọn đèn.
Xuất thêm bản dọc 2160×3840, đặt lại góc máy cho nhân vật nằm giữa.
```
Nếu kết quả "đẹp mà nhạt", hãy sửa ý đạo diễn, đừng thêm hiệu ứng:
```
Cảnh đã đẹp nhưng chưa có khoảnh khắc nào đáng nhớ. Đề xuất 3 cách khác để máy quay diễn câu "[câu thơ]",
chỉ dùng những gì đã có trong cảnh.
```

## 4. Đường tắt: AI tạo video
Hợp khi chỉ cần vài giây làm nền. Chữ Hán sẽ sai, kiến trúc dễ biến dạng khi máy bay xa, và khó sửa từng chi tiết; vì vậy tạo cảnh không chữ rồi thêm chữ bằng phần mềm dựng.
```
Cinematic continuous camera flight through an ancient Chinese lantern-festival town at night, stylized 3D illustration,
every building outlined in hand-drawn raised gold lines, flat gouache colors inside: teal roofs, vermilion columns,
glowing orange paper windows. Deep indigo sky, huge moon with broken concentric arcs, layered mountains with thin gold
ridgelines, sky lanterns drifting up, canal with painterly vertical reflections, faceless flat paper-cut figures in Hanfu
with gold outlines. Camera glides low over the water, under strings of red lanterns, rises over an arched bridge and
settles on [nhân vật, hành động]. No text, no captions, no watermark, no cuts.
```
