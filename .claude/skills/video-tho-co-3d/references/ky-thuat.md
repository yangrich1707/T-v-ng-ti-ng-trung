# Kỹ thuật: bộ khung và các bẫy

Mục lục: [Nguyên tắc](#nguyên-tắc) · [Hàm chính](#hàm-chính) · [Rồng, cá, pháo hoa](#rồng-cá-pháo-hoa) · [Cột cờ và quốc kỳ](#cột-cờ-và-quốc-kỳ-srccot-cojs) · [Hoàng thành và kỹ xảo](#hoàng-thành-và-kỹ-xảo) · [Nhạc](#nhạc) · [Viết mô-đun mới](#viết-mô-đun-mới) · [Hiệu ứng lấy làm gốc](#hiệu-ứng-lấy-làm-gốc) · [Bẫy đã gặp](#bẫy-đã-gặp) · [Tốc độ](#tốc-độ)

## Nguyên tắc
**Mọi thứ là hàm của `t`.** Không `x += v`, không `Math.random()` (dùng `rng(hạt)`), không đọc đồng hồ. Nhờ vậy tua tới đâu cũng đúng hình, nhiều tiến trình vẽ song song được, và chạy lại chỉ vẽ phần thiếu. Hạt, cánh hoa, đèn trời, pháo hoa đều tính vị trí trực tiếp trong vertex shader từ `uTime`.

Không dùng đèn chiếu thật của Three.js. Ánh ấm được vẽ thẳng trong shader, nên nhanh và giữ chất tranh phẳng.

Đơn vị: 1 = 1 mét. `+y` lên trên, máy quay nhìn về `−z`. Mặt nước `y=0`, mặt đất `y=1`. Nhà `lau()` đã có bệ cao 1 m nên đặt ở `y=0`; cây và người đặt ở `y=1`.

## Hàm chính
```js
const net = new Net(hạt); net.ve([V(..), V(..)], { r: .035, cong: false, mau: '#fff', tre: 0..1, du: 0, nhon: 1, min: 20 });
// r bán kính (m) · cong nối cong · mau nhân với màu vàng · tre thời điểm vẽ trong mô-đun · du đung đưa · nhon đầu thon
// min số đoạn tối thiểu: đường cong nhỏ sẽ nhìn gần ở 4K (hoa văn, vòm) cần 20–48, nếu không sẽ gấp khúc
const mang = new Mang(); mang.tu(a,b,c,d, màu, kiểu, rộng, cao); mang.hop(x,y,z, w,h,d, màu);   // kiểu 1 = cửa sổ giấy sáng, 2 = lòng nhà rực sáng (uv 0..1), 3 = vảy tự sáng có viền vàng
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

## Rồng, cá, pháo hoa
```js
const d = new DuongBay([{ t: 32.5, p: [0, 7.8, -71] }, ...]);           // mốc theo giây, tự làm mượt
const rg = rong(d, { len: 29, co: 1.4 }); scene.add(rg.nhom);           // mỗi khung: rg.ve(t). Dài thật = len * co
const ca = caChep(d2, { co: 1.75 });                                     // bơi hết đường thì thu nhỏ rồi biến mất
rg.uon.mat(-4.7, -.2, 0)                                                 // điểm gắn theo đầu rồng (ngọc, quầng sáng)
buiVang(d, từ, đến, n, { len }) · phaoHoa(..., { lieu: true, co }) · phaoSen(tâm, t, { R }) → vệt, gộp vào vetSang
hao(R, màu, lõi).dat(điểm, sáng) · vongNuoc(điểm, t, R) · hoaDang([{x,z,co}], từ).ve(t) · denTroi(..., hạt, từGiây)
```
- Rồng dựng nằm thẳng một lần (x dọc thân, 0 ở cổ, âm về mõm), mỗi khung uốn mọi đỉnh theo đường bay. Muốn con vật khác (phượng, rắn) thì dựng hình thẳng rồi đưa vào `Uon`.
- Phần thân chưa tới mốc đầu tiên của đường bay thì bán kính bằng 0, nên rồng chui ra được từ một ô cửa nhỏ. Đặt mốc đầu đúng giữa ô cửa.
- Khoảng cách giữa các mốc quyết định tốc độ. Rồng 40 m trong ví dụ bay khoảng 9–20 m/s lúc cao trào, 4–5 m/s khi lượn nền cho tên phim. Khúc ngoặt phải rộng hơn hẳn bề dày thân, nếu không vảy phía trong chồng lên nhau.
- Pháo hoa đặt xa hơn rồng (phía sau), cách nhau ít nhất 0,15 s và lệch chỗ. Nổ chồng năm quả một lúc thì cả khung cháy trắng.
- Ví dụ trọn cảnh: cuối `kich-ban/van-mieu.js`.

**Quay cận:** `rong(d, { can: true })` thay da mảng phẳng bằng da vẽ bằng công thức (vảy xếp lớp, viền vàng, đốt bụng), sát mặt vẫn nét nhưng nặng hơn, chỉ dùng cho con rồng được soi gần. `uon.diem(s, y, z)` cho điểm cạnh thân ở cách cổ `s` mét để đặt máy quay lướt dọc thân. `matRong(R)` là tấm mắt rời, gắn vào `uon.mat(-.9*co, .42*co, .45*co)`; `u.uMo` mở mi, `u.uGian` giãn con ngươi, `u.uSao`, `u.uDo` hiện ngôi sao rồi nhuộm đỏ để khớp sang lá cờ.

**Mờ chuyển động:** kịch bản trả thêm `mo(t)` = số hình trộn vào một khung. Máy lướt rất nhanh cần 12–14, rồng bay thường cần 3, cảnh tĩnh trả 1. Ít quá thì hiện thành nhiều bóng lặp chứ không mờ. Thời gian vẽ nhân lên đúng bấy nhiêu lần, nên chỉ bật ở đoạn cần.

**Thời gian âm:** muốn chèn mở đầu mà không dời mọi mốc cũ thì đặt `t = tp - MO` đầu hàm `ve`, cho phần mở đầu chạy ở `t < 0` (`kich-ban/van-mieu.js`).

## Cột cờ và quốc kỳ (`src/cot-co.js`)
`cotCo()` trả `{net, mang, den, co}`; `co` là điểm buộc mép trên lá cờ. `coToQuoc({ dai, tu, gio })` bay về `+x`. Cờ theo bản vẽ chuẩn: rộng bằng 2/3 dài, nền `#da251d`, đầu cánh sao cách tâm 1/5 chiều dài. `SAO5` là hàm GLSL ngôi sao năm cánh dùng lại được. Giữ cờ nguyên màu và không để pháo hoa, rồng hay chữ che lên. Cột cờ xây 1805–1812, còn văn bia khắc năm 1484: đặt chung khung là lựa chọn nghệ thuật, hãy nói ra khi bàn giao.

## Hoàng thành và kỹ xảo
Cách ghép trọn vẹn nằm trong `kich-ban/hoang-thanh.js`. Mọi hàm đều là hàm của `t`; mô-đun trả `.ve(t)` hoặc uniform `.u` để kịch bản điều khiển.
```js
tuongVom(mang, q, x0, x1, H, [{x, a, y1}], màu, GACH)       // tường khoét nhiều cửa vòm; q(x,y) → điểm 3D
const T = meshTuong(hình, { lan, tam }); T.u.uDen.value = 12.5      // đèn hắt bật lan từ uTam
T.u.uChieu.value = 1; T.u.uKieu.value = 1.5; T.u.uLo.value[0].set(x, y, R, giâyTrúng)   // trình chiếu, đổi hoa văn, vết đạn
sanUot(w, d, x, y, z).u.uLang · bongNguoi([{p, k, cao}], { tu, den }) · tiaDen(ds).u.uS · khoi(ds) · manhVo(ds, { roi, song, kinh, san })
meshAnhSang(hình, từ, dài, cao)        // dựng công trình bằng ánh sáng từ dưới lên; muốn tan đi thì kéo uTu cho (t − uTu) nhỏ dần; uLanh = 1 màu ma mị
hoaDa(rồng, tâm).u.uNut (0..1 vết nứt vàng lan) , .u.uRuc · hoKhaoCo({ tang:[{y, ten, the, mau, vat}], day }).ve(t, yMáy)
thanhPho({ lo, xa, tranh }).u.uLon     // bán kính thành phố đã mọc · minhChau(R).dat(p, s)
```
- **Rơi thẳng xuống:** `camera.lookAt` suy biến khi nhìn đúng trục y. Đặt `camera.rotation.set(...)` cho đoạn rơi, và cho máy xoay nhẹ để thấy tốc độ.
- **Đoạn rơi/lao nhanh cần `mo(t)` 8**, máy lướt vừa cần 4–5. Dưới mức đó chữ và hiện vật hiện thành nhiều bóng.
- **Vết lõm trên tường** chỉ tô tối thì giống vết bẩn. Cần mép trên che bóng, mép dưới hứng sáng, và bỏ các nét vàng chạy qua lỗ.
- **Đám đông bóng đen** phải tách hai ống quần hoặc tà áo; vẽ thân liền một khối thì giống bia tập bắn.
- **Đầu rồng quay cận:** `rong(d, { can: true, mat: true })` có mắt thật. Để máy thấy **nghiêng một bên mặt**; quay từ dưới cằm thì chỉ thấy một mảng cam.

## Nhạc
`dan.py` viết nốt bằng Python, chơi bằng fluidsynth với bộ tiếng MuseScore General hoặc FluidR3 (giấy phép MIT/CC0), rồi trộn, làm vang và đưa về −14 LUFS, đỉnh −1,2 dB.
```python
from dan import Ban, dan_bau, phao, gio, nuoc, hut
b = Ban(47.5, 96); b.be('tranh', 'Koto', 1.3, -.25, .3)      # tên bè, nhạc cụ, độ to, trái/phải, vang; som= cho bè nhả tiếng chậm
b.cau('tranh', 5.0, [(74, .5), (76, .5), (78, 1)], v=90)      # từ giây 5, [(nốt MIDI, số phách)]
b.hop('day', 7.5, [62, 66, 69], 2.5, 80); b.to('day', 7.5, 10, 60, 120)   # hợp âm, to dần
b.tieng(dan_bau([(0, 74, 1), (.3, 69, .6)]), 25.6, .2); b.tong = [(0, 0), (8, 4)]; b.xuat('nhac.wav')
```
- Bộ tiếng không có nhạc cụ Việt: đàn tranh lấy koto, tam thập lục lấy dulcimer, sáo lấy flute, nhị lấy violin; đàn bầu tự tổng hợp có luyến. Nói đúng như vậy khi bàn giao, đừng ghi là thu đàn thật.
- Dây, kèn và hợp xướng nhả tiếng chậm 20–80 ms. Không cho vào sớm (`som`) thì giai điệu lệch sau trống.
- In `--rieng` để xem dB từng bè theo ô. Lỗi đã gặp: đàn bầu ở đoạn lắng lại to nhất phim, vì tiếng tự tổng hợp không cùng thang âm lượng với tiếng mẫu. Kiểm lại dB từng ô của bản cuối: đoạn lắng phải thấp hơn cao trào ít nhất 6 dB.
- Tiếng động có sẵn trong `dan.py`: `vun` (kính hoặc đá vỡ, chỉnh bằng dải tần), `dai_bac`, `nut_da`, `phao`, `nuoc`, `gio`, `am_tram`, `hut`. Giữ chúng nhỏ hơn nhạc; đại bác để 0,6 đã át cả dàn, 0,45 là vừa.
- Trước cú đánh lớn chừa 0,15–0,3 s lặng, cú đánh sẽ mạnh hơn hẳn.
- Nén AAC làm đỉnh âm vọt thêm khoảng 1 dB (đo được −0,1 dBFS từ bản −1,2), lên mạng bị nén lần nữa là rè. `xuat.mjs` đã chặn đỉnh trước khi nén; đo lại file MP4 cuối, đỉnh nên dưới −1 dBFS.
- Nhớ trả `to()` (expression) về mức cũ sau khi cho nhỏ dần, nếu không bè đó im tới hết bài.

## Viết mô-đun mới
1. Vẽ bằng **ít nét chủ đạo**: viền ngoài, gờ chính, vài nét chất liệu. Khoảng 300–700 nét cho một tòa nhà chính, dưới 50 cho vật nền.
2. Nét dày cho viền (`r` .08–.13), mảnh cho chi tiết (.02–.035). Chênh lệch này tạo cảm giác vẽ tay.
3. Mảng màu đặt ngay sau nét 2–3 cm để không chập mặt.
4. Trả `den` là các điểm treo đèn để đèn đi theo nhà.
5. Người: thêm kiểu trong `veNguoi`, khung 256×512, chân ở y=500. Nhân vật chính dùng `oPx: 512`.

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
| Pháo hoa vừa nổ đã thành cục trắng | Trăm tia chồng lên nhau ở tâm. Hạ sáng trong 0,45 s đầu (`vetSang` đã có) |
| Một vật biến mất mà không báo lỗi | Chú thích `//` ở giữa một dòng JavaScript dài nuốt luôn lệnh phía sau. Phim Văn Miếu từng mất biển 文廟門 vì vậy. Đặt chú thích ở cuối dòng, và soi lại ảnh sau khi thêm chú thích |
| Quầng sáng ở xa hiện đè lên vật trong suốt phía trước | Vật trong suốt không ghi độ sâu. Cho quầng vẽ trước (`renderOrder` nhỏ hơn) hoặc bật `depthWrite` khi vật đã lấp kín khung |
| `xuat.mjs` đứng im không báo gì | Kịch bản lỗi khi nạp. Giờ nó dừng ngay và in lỗi; nếu vẫn treo, thử một khung nhỏ với `--luong 1` |
| Một đốm màu lạ chớp lên ở một khung rồi mất | Mảng rất mỏng nhìn nghiêng: MSAA ngoại suy varying ra ngoài khoảng của nó, bình phương lên thành số khổng lồ rồi bloom loang ra. Trong shader mới, `clamp` varying màu trước khi dùng. `MayChieu` có thêm một lớp chặn trước bloom |
| Chữ hoặc hoa văn vỡ ô vuông, gấp khúc ở 4K | Ảnh nhỏ che mất lỗi này. Trước khi xuất bản cuối, chụp vài khung ở 3840×2160 và cắt xem ở tỉ lệ 1:1 |

## Tốc độ
Đo trên máy ảo 4 nhân, không GPU, cảnh `mau.js`: khoảng 0,1 s/khung ở 480×270, 0,65 s ở 1280×720, khoảng 0,7–0,8 s ở 3840×2160 khi chạy `--luong 4` (phim 27–35 giây mất chừng 12–15 phút, cộng vài phút ghép ffmpeg). Ổ đĩa: mỗi khung 4K 3–4 MB, cả phim khoảng 3 GB. Chậm hơn thì giảm theo thứ tự: số lầu dựng đủ chi tiết, `day` của cây liễu, kích thước ảnh phản chiếu `nuoc(..., px)`. Máy có GPU: thêm `--gpu`.
