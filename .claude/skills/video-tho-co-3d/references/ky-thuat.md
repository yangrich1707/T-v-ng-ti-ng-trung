# Kỹ thuật: bộ khung và các bẫy

Mục lục: [Nguyên tắc](#nguyên-tắc) · [Hàm chính](#hàm-chính) · [Viết mô-đun mới](#viết-mô-đun-mới) · [Hiệu ứng lấy làm gốc](#hiệu-ứng-lấy-làm-gốc) · [Bẫy đã gặp](#bẫy-đã-gặp) · [Tốc độ](#tốc-độ)

## Nguyên tắc
**Mọi thứ là hàm của `t`.** Không `x += v`, không `Math.random()` (dùng `rng(hạt)`), không đọc đồng hồ. Nhờ vậy tua tới đâu cũng đúng hình, nhiều tiến trình vẽ song song được, và chạy lại chỉ vẽ phần thiếu. Hạt, cánh hoa, đèn trời, pháo hoa đều tính vị trí trực tiếp trong vertex shader từ `uTime`.

Không dùng đèn chiếu thật của Three.js. Ánh ấm được vẽ thẳng trong shader, nên nhanh và giữ chất tranh phẳng.

Đơn vị: 1 = 1 mét. `+y` lên trên, máy quay nhìn về `−z`. Mặt nước `y=0`, mặt đất `y=1`. Nhà `lau()` đã có bệ cao 1 m nên đặt ở `y=0`; cây và người đặt ở `y=1`.

## Hàm chính
```js
const net = new Net(hạt); net.ve([V(..), V(..)], { r: .035, cong: false, mau: '#fff', tre: 0..1, du: 0, nhon: 1, min: 20 });
// r bán kính (m) · cong nối cong · mau nhân với màu vàng · tre thời điểm vẽ trong mô-đun · du đung đưa · nhon đầu thon
// min số đoạn tối thiểu: đường cong nhỏ sẽ nhìn gần ở 4K (hoa văn, vòm) cần 20–48, nếu không sẽ gấp khúc
const mang = new Mang(); mang.tu(a,b,c,d, màu, kiểu, rộng, cao); mang.hop(x,y,z, w,h,d, màu);   // kiểu 1 = cửa sổ giấy sáng, 2 = lòng nhà rực sáng (uv 0..1)
meshNet(net.hinh(), bắtĐầu, kéoDài, sáng); meshMang(mang.hinh(), bắtĐầu, kéoDài, giâyBậtĐèn);

lau({ tang, rong, sau, cao, thu, seed, c1, c2 }) · cong({ rong }) · cau({ dai, cao, rong }) · lieu({ cao, tan, day }) · thuyen() · nhaNen()
// đều trả { net, mang, den:[điểm treo đèn] }, mặt tiền hướng +z; dùng lại hình học cho nhiều bản sao

troi() · trang(hướng, cỡ) · nui(bánKính, cao, màu, hạt) · may([{p,s}]) · nuoc(w,d,z) · denLong([{p,r,bat}]) · denTroi(n,[x0,x1,y0,y1,z0,z1])
phaoHoa(tâm, t, {R,n,mau,song}) · saoVe(mesh, bắtĐầu, kéoDài, n, chùm) → mảng vệt → gộp vào MỘT vetSang(ds)
canhHoa(n, từ, đến, màu) · damDong(kiểuNgười, [{p,loai,cao,lat,di,tu,den}])
duongMay([{t, tu:[x,y,z], nhin:[x,y,z], goc, dung}])(camera, t)     // dung:true = dừng hẳn tại mốc
ngonDen(điểm, caoSàn, từ) ngọn đèn dầu · domDom(n, hộp, từ, đến) · vetSang kiểu 3 = hạt sáng dâng lên rồi tụ về `dich`
G.uTat / G.uLai / G.uLoi   // đèn tắt từ xa vào tâm từ giây uTat, sáng lan từ tâm ra ở giây uLai; vật có { rieng: true } không bị tắt
G.uAm 1 ấm → 0 lạnh · G.uFlash ánh pháo hoa hắt lên trời · G.uFogDen độ dày sương
```

## Kiến trúc Việt Nam (`src/van-mieu.js`)
`khueVan() · congChinh() · nhaGian({gian,rong,sau,cao,kin}) · nhaBia({dai}) · dinhBia() · biaRua() · cayCo({cao,tan})` trả `{net, mang, den}`, mặt đất ở `y=0` nên đặt ở `y=1`. `tuong`, `lanCanDa` vẽ thẳng vào `net, mang` đưa vào. `chuBia` khắc chữ phát sáng lên bia, `bien` làm biển chữ (tự viết phải sang trái), `coHoi` cờ ngũ sắc, `nocRong` lưỡng long chầu nguyệt.

Khác mái Trung Hoa ở ba điểm: ngói nung nâu đỏ `#b9552f` chứ không xanh ngọc, mái dốc ít cong hơn (`cong: 1.3`), đầu đao là ngọn mây cuộn. Kiểu người Việt trong `damDong`: `si` (áo ngũ thân, khăn vấn), `co` (áo tứ thân, nón quai thao), `ngoi` (học trò bên án thư).

Chữ Hán phồn thể: `font: '"Yuji Boku","Ma Shan Zheng"'`. Yuji Boku có đủ phần lớn chữ phồn thể, chữ thiếu (ví dụ 污) tự lấy từ font sau. Riêng Ma Shan Zheng thiếu nhiều chữ phồn thể.

## Viết mô-đun mới
1. Vẽ bằng **ít nét chủ đạo**: viền ngoài, gờ chính, vài nét chất liệu. Khoảng 300–700 nét cho một tòa nhà chính, dưới 50 cho vật nền.
2. Nét dày cho viền (`r` .08–.13), mảnh cho chi tiết (.02–.035). Chênh lệch này tạo cảm giác vẽ tay.
3. Mảng màu đặt ngay sau nét 2–3 cm để không chập mặt.
4. Trả `den` là các điểm treo đèn để đèn đi theo nhà.
5. Người: thêm kiểu trong `veNguoi`, khung 256×512, chân ở y=500. Nhân vật chính dùng `oPx: 512`.

Rồng, cá: thân là đường cong `P(s, t)` theo thời gian, mỗi khung tính lại các vòng thân rồi cập nhật buffer; đầu là nhóm nét riêng đặt theo tiếp tuyến ở `s=1`. Bộ khung chưa có sẵn hai mô-đun này.

## Hiệu ứng lấy làm gốc
- **Nét tự vẽ:** mỗi đỉnh mang `aU` (0→1 dọc nét) và `aTre`. Fragment bỏ điểm có `aU` lớn hơn tiến độ, làm sáng đoạn sát đầu bút.
- **Sao rơi thành nhà:** `saoVe` lấy điểm đầu của từng nét làm đích và cho hạt đáp đúng lúc nét đó bắt đầu vẽ. Mắt tự nối nhân quả.
- **Lên màu:** mảng hiện thành bóng chàm trước, rồi mới lên màu, cuối cùng bật đèn. Ba nhịp tách nhau khoảng 0,8 s.
- **Nước:** `Reflector` với nhiễu kéo ngang và nhòe dọc 5 mẫu.

## Bẫy đã gặp
| Hiện tượng | Nguyên nhân và cách chữa |
|---|---|
| Cháy trắng lúc thành phố đang vẽ | Hàng nghìn đầu bút cùng phát sáng qua bloom. Giữ độ sáng đầu bút ≤1,5, ngưỡng bloom ≥0,9 |
| Chữ vàng chìm vào mái vàng | Cần dải tối mềm sau cột chữ (`LopChu` đã có) |
| Áo trắng thành cục sáng, mất viền | Dùng màu áo trung tính như `#b4c4e2`; `damDong` đã chặn mức sáng tối đa |
| Lên 4K thì quầng sáng teo lại, người và bóng nước mờ | Những thứ này tính theo điểm ảnh. Bloom đã khóa ở cỡ 1080p; `damDong` và `nuoc` tự tăng cỡ theo `CO.w/CO.h`. Hiệu ứng mới có kích thước theo điểm ảnh thì cũng phải nhân theo `CO` |
| Nét xa nhấp nháy | Nét mảnh hơn 1 điểm ảnh. Shader giữ tối thiểu ~0,6 px và giảm sáng bù lại |
| Máy quay xuyên đèn, mái, cành | Chỉ lộ khi chạy. Dùng `kiem-tra.sh`; đáy vật phải cách đường bay ≥1 m |
| Dải núi đứt đoạn giữa hình | Chỗ nối của vòng núi rơi vào hướng nhìn; giữ chỗ nối ở `+z` |
| Quầng đèn bị cắt ngang bởi mặt đất | Quầng là tấm phẳng cắm xuống đất; cho tắt dần khi gần `y=1` (`denLong` đã có) |
| Cánh hoa to bằng cái đĩa | Hạt quá gần ống kính, bỏ hạt dưới 4,5 m |
| Chữ vuông hoặc thiếu nét | Font chưa nạp: gọi `await chu.nap()` trước khi vẽ. Chữ hiếm có thể không có trong font, hãy xem ảnh |
| Hỏng cả shader sau khi sửa | Ghi chú `//` chen giữa dòng GLSL nuốt phần còn lại; dùng `/* */`. `xuat.mjs` dừng ngay khi gặp lỗi shader |
| Uniform không cập nhật | `material.clone()` và `UniformsUtils.clone` cắt liên kết với `G`. Tạo vật liệu mới bằng `vatLieu()` |
| Hình cũ lẫn hình mới | Khung đã xuất được giữ lại để làm tiếp; `xuat.mjs` so dấu vân tay của `src/`, kịch bản và `index.html` rồi tự vẽ lại khi code đổi |
| Vệt sáng thành mảng to, đom đóm thành cái đĩa | Hạt bay sát ống kính. Cho mờ dần khi cách máy dưới 3–6 m |
| Ánh sáng dâng lên trông như mưa sao bay ngang | Đuôi vệt quá dài và hạt đi thẳng tới đích. Cho dâng thẳng đứng trước, tụ về đích ở nửa sau, đuôi dưới 0,2 s |
| Chữ hoặc hoa văn vỡ ô vuông, gấp khúc ở 4K | Ảnh nhỏ che mất lỗi này. Trước khi xuất bản cuối, chụp vài khung ở 3840×2160 và cắt xem ở tỉ lệ 1:1 |

## Tốc độ
Đo trên máy ảo 4 nhân, không GPU, cảnh `mau.js`: khoảng 0,1 s/khung ở 480×270, 0,65 s ở 1280×720, khoảng 0,7–0,8 s ở 3840×2160 khi chạy `--luong 4` (phim 27–35 giây mất chừng 12–15 phút, cộng vài phút ghép ffmpeg). Ổ đĩa: mỗi khung 4K 3–4 MB, cả phim khoảng 3 GB. Chậm hơn thì giảm theo thứ tự: số lầu dựng đủ chi tiết, `day` của cây liễu, kích thước ảnh phản chiếu `nuoc(..., px)`. Máy có GPU: thêm `--gpu`.
