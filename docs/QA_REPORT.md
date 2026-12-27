# Nghiệm thu Mây Studio

Xem [bảng trạng thái cuối cùng](ACCEPTANCE.md) và [150 bài kiểm tra](ASSET_COVERAGE.md). Các đoạn dưới ghi lại trạng thái từng lần chạy, gồm cả bản lỗi để đối chiếu trước và sau.

## R0 · PASS tại 955ea1e

Windows, node 24.20.0. Đã sao lưu SQLite qua backup sang data/v4/v3-baseline.db, xác nhận 3 dự án đã hoàn thành. Chạy node --test tests/*.test.js (51/51), node build.js (1.467 file) và node doctor.js (errors rỗng). Log trong data/v4/{tests0,build0,doctor0}.log. Chạy node tests/qa-knowledge.js kiểm tra lại sáu MP4 A/B/C/C dọc/D/DEBCA, có giải mã, đối chiếu nguồn và timeline. Xem data/v4/regression.log và [báo cáo gốc](QA_V3.md). D còn một thẻ chữ ở cảnh 61.

node tests/isolated-browser.js mở máy chủ riêng với SQLite mới, web cùng revision và giọng local dùng chung. Chrome nhập mẫu A dưới dạng MD, thử giọng, tạo và phát video thật, kiểm báo cáo, trình sửa, sao chép, màn hình 390 và 1320 px, thư viện. PASS, usage rỗng. Giữ MP4 tại data/ui-3XvyEq/data/a48a43f3-2814-42d7-8f5a-37d8ef98a982/1/film.mp4. Chỉ dừng tiến trình thử nghiệm do test tạo.

## Xem và nghe mẫu V3

Trích khung từ H.264 ở giây ghi dưới mỗi ô. Nghe mẫu A 4,1–9,1 s, B 43–49 s. Giọng nam rõ, có tiếng lấy hơi giữa câu. Các điểm đánh giá dưới đây dựa vào mẫu trích, có tính chủ quan.

```
node tests/film-frames.js data/samples/v3-a-720-wide/film.mp4 data/v4/A.jpg 0.2 3.6 4.75 5.55 6.3 8.4 10.3 13.4 18.1
node tests/film-frames.js data/samples/v3-b-720-wide/film.mp4 data/v4/B.jpg 0.1 19.8 35 43.4 44.5 46.8 49.1 51.5 54.8 58.5 61 68.8
```

| Mẫu | Khớp lời | Nhất quán | Bố cục | Chuyển động | Giải thích | Nhịp | Âm thanh và chữ | Điểm |
|---|---|---|---|---|---|---|---|---|
| A | 3 | 3 | 3 | 3 | 4 | 3 | 4 | 64 |
| B | 3 | 4 | 3 | 2 | 3 | 2 | 4 | 60 |

Tính theo trọng số 25/15/15/15/10/10/10, mỗi cột 0–5. Cả hai còn dưới 80.

| Mốc | Quan sát | Việc cần sửa |
|---|---|---|
| A 0,2–3,6 | Bàn dịch sang trái so với cửa và che chum dù sân không đổi | Giữ tọa độ trong cảnh |
| A 6,3–8,4 | Sau khi trao sách, ông và An đột ngột cách xa hơn | Lưu điểm đứng qua nhịp |
| A 10,3 | Bà đi phía phải xa khung cửa trong lúc lời kể nói đi từ cửa | Neo đường đi vào cửa |
| A 18,1 | Hai người quay ra khán giả, mắt chưa hướng vào sách | Khóa mục tiêu nhìn |
| B 44,5–46,8 | Vịt nhỏ giữa hàng rào, gợn nước rất khó phân biệt | Tách tương phản và phóng chi tiết |
| B 51,5 | Nhãn cá đặt trên đất, đuôi cá được khoanh rất nhỏ | Neo nhãn theo cá, cận cảnh đuôi |
| B 58,5 | Kể góc nhìn từ dưới lên nhưng vẫn mặt cắt ngang | Thay góc theo ý |
| B 68,8 | Trở về toàn cảnh vườn nhà nhưng hình chỉ cho thấy một phần nhà sát mép trái | Đổi khuôn hình kết |

## Các cổng còn lại tại R0 (lịch sử)

UNVERIFIED đến khi có minh chứng. Ghi kết quả kế tiếp theo mã, giữ mốc R0 để đối chiếu.

| Mốc | Trạng thái | Điều kiện |
|---|---|---|
| V4.1–4.2 | UNVERIFIED | Đồng nhất nét, vị trí, người, loài và chuyển đồ |
| V4.3–4.5 | UNVERIFIED | 15 nhóm, tạo và kiểm tra tài nguyên, bố cục ngang dọc |
| V4.6–4.7 | UNVERIFIED | Chuyển động, sơ đồ, tám ý của tập 001 |
| V5.1–5.5 | UNVERIFIED | Import, diễn giải theo ngữ cảnh, giới hạn AI, QA và sửa |
| V6.1–6.3 | UNVERIFIED | Hai giọng, bản dịch, dùng lại hình và căn theo âm thanh |
| V7.1–7.4 | UNVERIFIED | Hàng đợi, phục hồi, hiệu năng, Chrome và Windows |
| V8.1–8.3 | UNVERIFIED | Gói xuất, ảnh bìa, nội dung đăng cục bộ |
| FINAL | UNVERIFIED | P1–14, G01–15, 150 fixture, bản dài dựng mới, checklist mục 15 |

## V4.1 · PASS kiểm tra phong cách

Chạy node tests/style.js. Xem data/v4/style/proof.jpg và 12 PNG gốc, 3 cảnh × ngang/dọc × 720/1080. Vịt, nhà và ông ở ba hướng giữ mẫu V2. Bảy bảng màu chung viền mực, tương phản chữ trên nền đặc 13,02. Kích thước rig và tỉ lệ giữ nguyên theo pack. Cảnh xa giảm tương phản, vật chính rõ, mặt cắt đứng tách lớp dưới nước.

node tests/film.js fixtures/knowledge/pond.txt pond2 tạo data/v4/pond2/film.mp4, 9,46 s, 227 khung 1280×720, H.264 và AAC, 0 fetch, 9,34 s có cache tiếng, vẽ mới bốn cảnh. Xem pond1/actual.jpg và pond2/actual.jpg trích từ MP4. So B 51,5 s với pond2 4,9 và 6,4 s, cá lớn hơn, nhãn đã đi cùng cá. Tách đường bơi khỏi chân vịt sau lần đầu và giảm nhảy vị trí ở đường cắt. Chân vẫn là lớp V2, chưa có chuyển động chèo và dừng. Chưa chấm G01.

## V4.2 · PASS trên mẫu kiểm tra

Chạy node tests/film.js fixtures/knowledge/continuity.txt state2. 28,21 s, 720p24, 13 cảnh, 49,41 s với cache tiếng, 0 fetch. So data/v4/state1/actual.jpg và data/v4/state2/actual.jpg. Trao lúc 6,14 s, An mở sách ở 8 s, sách trên nền tại 11,15 s, nhặt lại 13,63 s. 15,8 s đủ sáu người và giữ bàn sau khi sửa. Từ 19,7 đến 25 s giữ một con vịt qua bờ, xuống nước, cận và rộng. 27,4 s thấy hai cá thể. Kiểm identity hash, trạng thái ghế và điểm đặt bằng tests/continuity.test.js ở hai tỷ lệ cho cảnh bàn. 54/54. Chrome phát lại hai dự án cũ từ máy chủ V3 cổng 4174 (65,33 s và 18,75 s). Còn phải kiểm lại trên máy chủ mới khi đổi kho. Nhịp bước xuống nước hiện chỉ nội suy vị trí, cần khớp chân ở V4.6.

## V4.3 · PASS catalog 15 nhóm

node tests/atlas.js kiểm 396 lượt vẽ, viền và alias. Sửa lá trinh nữ vượt khung khi gập, phân biệt từ glass theo nhóm và làm rõ hình gương, kính, kim loại. node tests/isolated-browser.js atlas-browser mở Chrome, nạp đủ 132 PNG 384 px, tìm từ không dấu và English, kiểm khung 1280/390. Xem data/v4/atlas/library.png. node tests/atlas-film.js tạo và giải mã catalog.mp4 22,5 s, 540 khung 720p24. Xem frames.jpg đủ 15 nhóm. Video danh mục không có lời, không tính thay các tập G01–15.

## V4.4 · PASS cho các mẫu kiểm thử

node asset-doctor.js đối chiếu gói V2 và 132 bản ghi, 7 mốc mỗi hình, 0 lỗi. data/v4/asset-doctor.json có biên ảnh thực, key và 30 nguồn review-pack. tests/factory.test.js kiểm 8 yêu cầu đồng thời, sửa cache hỏng, đổi seed, dùng lại VI/EN, từ chối SVG ngoài tập con, nguồn không rõ, pivot sai và đường dẫn giả. 58/58 toàn bộ.

node tests/film.js fixtures/knowledge/objects.txt objects2. data/v4/objects2/film.mp4 dài 10,375 s, 4/5 cảnh dùng lại sau khi đổi nền thẻ chữ. actual.jpg ở objects1 và objects2. 0,6 và 2,9 s sinh bãi sỏi và khóm hoa. 4,85 s tắc kè, 6,5 s chỉ minh họa tổng thể mắt, 9,8 s giữ chữ có cảnh báo. Đây là bài kiểm tra fallback và không đủ xác nhận khớp lời cho các cơ chế.

## V4.5 · PASS với năm bố cục

node --test tests/layout.test.js thử transform cha con, vùng cắt, va chạm, khung chữ, lề 0, 6, 12% cho bốn sơ đồ với hai ngôn ngữ. data/v4/framing/matrix.jpg ghép ảnh ngang và dọc. Chạy node tests/film.js fixtures/knowledge/framing.txt frames-tall 720 vertical và frames-wide2 ở 720 ngang. Hai video trong data/v4, mỗi bản 15,25 s, 366 khung, H.264/AAC. Bản dọc 21,71 s, bản ngang 6,65 s với 2/5 cảnh dùng lại. Đã xem actual.jpg của cả hai. Sửa thùng quá sát trục cuối đường kéo, giảm hành trình trong tọa độ mẫu từ 65 còn 39 và dời mũi tên. Đối chiếu 9,35 và 12,3 s. Nhật thực đổi trục đặt ba thiên thể, không cắt hình ngang để làm dọc.

node tests/isolated-browser.js framing-browser dựng và phát thật từ Chrome, xem data/v4/framing/browser.png. Kho thử riêng data/ui-sLa66Z. Lề 8% cho sơ đồ được ghi vào snapshot. 61/61 hồi quy. Phạm vi nhãn tiếng Anh hiện là thử bố cục, chưa xác nhận giọng Anh. Mẫu ao thường và sáu người tiếp tục dùng bộ dựng V2 với bố cục riêng.

## V4.6 · vịt

node tests/film.js fixtures/knowledge/duck.txt duck3. File data/v4/duck3/film.mp4 có tiếng Việt, 472 khung, 19,67 s, 1280×720, 24 fps, decode thành công. Lần đầu 18,45 s. Sau khi sửa tiếp xúc với thức ăn, giữ đá ở đáy, thêm hình phóng to chân, lần sửa cuối giữ đường bờ khi lặn chỉ dựng lại cảnh 8, hết 4,56 s. Xem actual.jpg của duck1, duck2, duck3. Đá chìm 4,8–6,4 s. Mỏ về cánh 7,7 s, phóng to chân 9,22 s, hai chân thay đổi 10,55–12,41 s và ngừng tại 13,7–14,31 s. 16,26 s mỏ vịt lặn chạm thức ăn, 18,42 s về vịt trắng. Mốc động tác nằm trong đoạn tiếng, phân pha theo tỷ lệ, chưa phải căn từ chính xác. Chưa thay cho G01 đủ tám ý.

## V4.7 · lớp lông và thể tích

G01, bản nháp Việt. 23 cảnh theo đúng file riêng. Bộ thử plumage + duck 6/6, gồm hai khổ hình và cả hai ngôn ngữ cho nhãn. Lần đầu lỗi tham chiếu nút mũi tên khi không có hình phóng to, đã sửa và kiểm bằng cách vẽ cả tám loại. Ảnh từ video ở data/v4/g01-vi2/actual.jpg (79,04 s), g01-vi3/actual.jpg và g01-vi4/actual.jpg (87,71 s). Nhãn ở bản đầu che một phần viên đá, đã đổi vị trí và thêm kiểm tra giao nhau. Bản cuối kiểm lại vùng nước tô sáng ở 24,23 s, lông giữ khí 34 s, hai thể tích 37,67 s, sợi đan 46,19 s, giọt trượt 54,27–56,41 s. H.264/AAC 1280×720, 24 fps, 2105 khung, không mất đoạn nguồn. Chạy lại mất 33,46 s với 14/23 cảnh và 23/23 mốc thời gian từ cache, 0 fetch. P2 còn thiếu nhịp đoạn và xử lý tiếng lấy hơi, P3 chưa chạy.

## V6.1 · G01 Việt, P2

data/v4/g01-vi6/film.mp4, film.srt, quality.json, timeline.json, actual.jpg. Lệnh node tests/film.js data/v4/001.vi.txt g01-vi6 720 wide shared 129 (đổi tên khi chạy lại). Một giọng vi-piper-2, 23/23 đoạn, 0 cuộc gọi fetch. FFprobe H.264 2231 khung ở 24 fps, 92,95833 s, AAC 92,95852 s. Giải mã hết, −20,6 LUFS, true peak −3,5 dBFS. Bản g01-vi5 60,08 s với cache giọng, lần sửa giảm tiếng lấy hơi dùng lại cả 23 cảnh, 10,64 s gồm ghép và kiểm tra. Nghe đoạn chuyển lực đẩy 13–23 s trước và sau, vẫn còn hơi thở nhẹ. Không cắt mẫu. Ảnh thật 5,30 và 6,92 s cho đá chìm, 17,19–25,77 s lực và thể tích, 36,29–58,42 s lông, 61,98–70,64 s chân và dừng, 76,14–80,54 s lặn rồi nổi, 90,54 s về cùng vịt trắng. Tự chấm 4/5, 5/5, 4/5, 4/5, 4/5, 4/5, 4/5 theo thứ tự mục 13, tổng 83. Mô hình lớp lông giản lược, chuyển nhịp theo câu, thời điểm cụm từ ước lượng.

Đã nghe hai mẫu nam 22050 Hz chạy CPU. node tests/isolated-browser.js knowledge-browser và narration-browser kiểm tra tạo, nghe thử, video và báo cáo. Bản Anh thử ròng rọc 6,71 s, ảnh data/v4/bryce-browser.png. Hồi quy ban đầu sai danh sách giọng eSpeak, đã tách Bryce chỉ cho thuyết minh. 72/72 test, không bỏ qua. node build.js đạt.

## V6.2 · Hai bản G01 từ cùng một bản hình

node tests/compare-variants.js g01-vi7 g01-en2 pond. Chạy lại 75/75, gồm sửa lỗi tham chiếu chung làm thay đổi bản hình khi thử phục hồi tài nguyên hỏng. Các giá trị sau do bài kiểm tra xuất ra. Thư mục gốc data/v4. Mỗi thư mục có storyboard, timeline, quality, benchmark, MP4 và SRT.

- g01-vi7 trùng SHA-256 với g01-vi6, vì vậy dùng các khung thật g01-vi6/actual.jpg. 24 cue, 92,958 s. Cache 23/23, 7,07 s.
- g01-en1 có đường nối cắt qua cổ vịt ở 78,21 s. Bản g01-en2 chỉ dựng lại một cảnh, từ 176,55 s xuống 16,63 s. H.264/AAC, 1080×1920, 2928 khung, 122,00 s, 37 cue, −20,8 LUFS, đỉnh −2,1 dBFS. Không cuộc gọi fetch. Nghe lời đầu và hết câu cuối. Bản dọc dùng khoảng trống dưới chân vịt. Xem g01-en2/actual.jpg ở 7,58 và 9,95 s đá chìm, 22,21–33,54 s lực và chiếm chỗ, 45,73–75,33 s lông và rỉa lông, 78,21–88,48 s chân màng chèo và dừng, 96,04–103,08 s lặn kiếm ăn, 108,02–118,50 s tổng kết. Tự chấm 4/5, 5/5, 4/5, 4/5, 4/5, 4/5, 4/5, tổng 83. Có khoảng trời rộng trên khung dọc, một số hình phóng to che một phần đá nền, chú thích theo cụm từ chỉ ước lượng.
- g01-en2/pair.json ghi ID chung d3b6fe3134ddbdf1e48367b0, so 23 cặp cảnh và trạng thái, giải mã lại và kiểm mọi cue với prose. Hệ thống dùng đúng hai bản người dùng, không tự dịch. Không coi cảnh báo thuật ngữ là công cụ xác minh bản dịch.

## V6.3 · Xuất nhiều phiên bản

Chọn Video kiến thức, Tiếng Việt, Local và mở Xuất nhiều phiên bản dưới ô nhập. Chọn khổ hình và ngôn ngữ, nhập bản Anh nếu cần, dùng Xem đối chiếu rồi Tạo các phiên bản. Có thể tách thủ công bằng ký tự | giữa các cảnh bản Anh. Bốn biến thể được kiểm tra trước và lưu trong một giao dịch, dựng tuần tự. Hỗ trợ tải MP4, SRT và VTT qua từng liên kết. Nút Tạo video đơn vẫn hoạt động độc lập.

node tests/isolated-browser.js variants-browser. Chrome nhập hai đoạn diễn đạt khác nhau về ròng rọc, ghép hai câu Anh cho một cảnh. Cảnh báo thuật ngữ ở câu hai do dùng từ wheel thay cho pulley. Tải thành công cả tệp video thật, kiểm trạng thái HTTP SRT và nội dung WebVTT, không lỗi giao diện, kiểm chiều rộng 390 px. data/v4/variants-form.png và variants-ready.png, dữ liệu hai job trong data/ui-dHH9qO. Khung MP4 ở lift-vi.jpg (1280×720, 8,125 s) và lift-en.jpg (720×1280, 11,708 s) cho thấy tải đi lên khi dây bên phải đi xuống, nhãn đúng ngôn ngữ. Đây là thử nghiệm đổi ngôn ngữ. Cảnh đầu chuyển động lại ở cảnh sau, cần phân pha kéo theo nguồn trước khi chấm G11.

## V4.6–7 · G11 và G13

Hai kịch bản minh họa tự viết, 1280×720, 24 fps, H.264/AAC, giọng Việt tốc độ 129. Mỗi phim 7 cảnh, kiểm tra đủ khung qua FFprobe và FFmpeg, 0 fetch, không có cảnh chưa minh họa. Trong mỗi thư mục có film.mp4, SRT, VTT, storyboard, timeline, quality, benchmark và actual.jpg trích từ MP4. Chấm theo thứ tự các tiêu chí mục 13.

- G11 fixtures/knowledge/pulley.txt → data/v4/g11-1, 24,25 s, dựng 22,49 s. So với bản lift-en.jpg, bánh xe đứng yên lúc giới thiệu, khoanh trục 4,77 s, dây chạy và vật đi lên 11,03–16,40 s, giữ cao tại 17,63–22,48 s. Điểm 5/5, 5/5, 4/5, 4/5, 4/5, 4/5, 4/5, tổng 88. Sơ đồ giữ cùng góc nhìn, chủ đích cho thấy độ dời của hai đầu dây. Không mô phỏng lực. Kiểm lại cặp diễn đạt khác nhau trên Chrome bằng tests/isolated-browser.js variants-browser, data/ui-P7q7ud, 7,42 s Việt và 11,38 s Anh.
- G13 fixtures/knowledge/eclipse.txt → data/v4/g13-1, 29,04 s, dựng 27,38 s. Mặt Trăng lệch rồi đi vào giữa ở 14,08–17,10 s, điểm tối khoanh trên phần Trái Đất hướng về Mặt Trời tại 19,69–23,13 s, ra khỏi hàng tại 28,91 s. Điểm 4/5, 5/5, 4/5, 4/5, 4/5, 4/5, 4/5, tổng 83. Sơ đồ định tính không theo tỉ lệ, không phân biệt vùng nửa tối, có nhãn giới hạn minh họa. Kiểm 25 thời điểm mỗi cảnh ở cả hai bố cục và lề cực trị.

## V4.6 · G02

fixtures/knowledge/ants.txt. Bản thử data/v4/g02-1/actual.jpg bị mất cá thể lúc quay về. Sửa đường đi hai chiều, giữ từng cá thể theo quãng đường và pha chân riêng. Dời nhãn tránh đường đi, kiểm 61 thời điểm mỗi cảnh, cả hai khổ, lề 0 và 12. node --test tests/colony.test.js đạt 2/2.

data/v4/g02-2/film.mp4, actual.jpg, quality.json và timeline.json. 546 khung, 22,75 s, 720p24, H.264/AAC, giải mã hết, 0 fetch. 1,50–6,60 s rời tổ, 8,85 s sáu chân và râu, 13,01–15,15 s lần lượt đổi hướng, 18,03–22,43 s về tổ. Điểm 4/5, 4/5, 4/5, 4/5, 4/5, 4/5, 4/5, tổng 80. Hình nhìn từ trên, thấy lá ở viền, chưa vẽ rõ gốc cây. Đường chấm biểu thị đường đi, không phải độ đậm hay số liệu hóa học.

## V4.6 · G03

fixtures/knowledge/gills.txt. Dùng giải thích về [cấu tạo và chức năng của cá, Đại học Hawaii](https://manoa.hawaii.edu/exploringourfluidearth/biological/fish/structure-and-function-fish) để kiểm chiều nước qua mang và ô xy từ nước vào máu. Các chấm biểu diễn quá trình định tính. Hình phóng to là sơ đồ, không mô phỏng vi thể theo tỷ lệ.

data/v4/g03-1/actual.jpg còn hai nhãn rời. data/v4/g03-2/film.mp4 và actual.jpg thêm phần phóng to ở 16,48 s. 1,21–4,29 s vây và đuôi, 10,96 s nắp mang, 13,34–19,13 s chiều nước, 20,87–23,23 s xoay rồi bơi đi. H.264/AAC, 1280×720, 568 khung, 23,67 s. Giải mã toàn phim, không thiếu đoạn, 0 fetch. 83/83 test gồm hướng bơi sau khi quay, dừng, khác pha trong đàn và 51 mẫu vị trí mỗi khổ hình. Tự chấm 4/5, 4/5, 4/5, 4/5, 4/5, 4/5, 4/5, tổng 80. Tư thế chính diện khi quay là mẫu cách điệu ngắn.

## V4.6–7 · G04

fixtures/knowledge/roots.txt kiểm cơ chế theo [WSU](https://askdruniverse.wsu.edu/2024/03/14/plants-need-water/). Bản g04-1 thiếu chi tiết mạch dẫn. data/v4/g04-2/film.mp4 và actual.jpg có mặt cắt dần hiện rễ 3,42–6,13 s, dòng vào rễ 8,40 s, phóng to mạch gỗ 11,13 s, nước đến lá 14,52 s và thoát hơi 18,15 s. Cùng một cây. Mũi tên biểu thị chiều nước, không đo vận tốc. H.264/AAC 720p24, 553 khung, 23,04 s, giải mã hết, 0 fetch. Nghe mẫu 9–14 s. Điểm lần lượt 4/5, 4/5, 4/5, 4/5, 4/5, 4/5, 4/5, tổng 80. Hạn chế là vệt hơi nhỏ và nền đồi lặp lại.

Thử bổ sung fixtures/knowledge/sprout.txt, data/v4/sprout-1/film.mp4 và actual.jpg, 335 khung, 13,96 s, 0 fetch. 1,42–13,80 s từ hạt đến hai lá. node --test tests/growth.test.js 2/2. Đối chiếu hướng đi mạch dẫn, cùng gốc cây, năm giai đoạn, lề phụ đề và nhãn tiếng Anh.

## V4.6–7 · G05

fixtures/knowledge/paddy.txt, đối chiếu [FAO, mô hình lúa cá](https://www.fao.org/4/a0823e/a0823e.pdf#page=19). Sửa mực nước che bông lúa khi dựng dọc, kiểm 61 thời điểm/cảnh mỗi khổ, hai mức lề. node --test tests/paddy.test.js tests/gills.test.js 4/4, kể cả khi ruộng không có cá.

data/v4/g05-1/film.mp4, actual.jpg, sample.wav. 562 khung H.264/AAC, 720p24, 23,42 s, 0 fetch, giải mã toàn bộ. 2,21–6,50 s chênh độ sâu, 10,50 s rễ và cá, 12,70–14,93 s vây, đuôi và quãng bơi, 15,61–19,05 s nước rút, 21,33 s cùng thửa ruộng. Nghe mẫu 15–20 s. Tự chấm từng tiêu chí 4/5, tổng 80. Hình mặt cắt định tính, chỉ thấy một khóm khi chuyển cận và không minh họa người canh tác.

## V4.6–7 · G06

fixtures/knowledge/aquifer.txt, đối chiếu [USGS](https://www.usgs.gov/water-science-school/science/how-do-hydrologists-locate-groundwater). node --test tests/aquifer.test.js kiểm đường thấm, phủ định, VI/EN, hai tỷ lệ và 37 thời điểm/cảnh.

data/v4/g06-1/film.mp4, actual.jpg, sample.wav. H.264/AAC 720p24, 547 khung, 22,79 s, giải mã hết, 0 fetch. 1,31 s mưa, 2,98–5,72 s nước thấm, 9,25 s phóng to, 12,88 s vùng bão hòa, 16,69 s khe nứt, 20,94 s bổ sung nước. Nghe 14–19 s. Tự chấm từng tiêu chí 4/5, tổng 80. Hình các hạt đá hơi đều, dòng cuối phụ đề ở 16,69 s chỉ còn một từ.

### G06 · cân dòng phụ đề

node --test tests/caption.test.js 1/1. Đổi phiên bản cache video có phụ đề, giữ cache giọng. data/v4/g06-2/film.mp4, actual.jpg. Cùng 547 khung, hai dòng cân bằng ở 16,69 s, SHA-256 của film.srt không đổi. Điểm giữ 80, hạn chế còn lại là kết cấu sỏi lặp.

## V4.6–7 · G07

fixtures/knowledge/rainbow.txt, node --test tests/rainbow.test.js. Đối chiếu [Met Office](https://weather.metoffice.gov.uk/learn-about/weather/optical-effects/rainbows). Kiểm giao điểm với mặt giọt và đối xứng qua pháp tuyến. data/v4/g07-1/film.mp4, actual.jpg, sample.wav. 720p24 H.264/AAC, 24,29 s, 583 khung, giải mã hết, 0 fetch. 4,63 s nắng chiếu vào giọt, 7,71–14,40 s đổi hướng rồi phản xạ trong, 16,85–19,18 s tách màu, 21,92 s cung màu. Nghe đoạn 12–17 s. Tự chấm 4/5 mỗi tiêu chí, tổng 80. Độ tách màu được phóng đại để nhìn rõ, hình định tính, không dùng để đọc góc hay chiết suất.

## V4.6–7 · G08

fixtures/knowledge/oil.txt, node --test tests/oil.test.js. Đối chiếu [ACS](https://www.acs.org/middleschoolchemistry/lessonplans/chapter5/lesson7.html). data/v4/g08-1/film.mp4, actual.jpg, sample.wav. 720p24 H.264/AAC, 563 khung, 23,46 s, giải mã hết, 0 fetch. 1,50–7,65 s hai lớp, 10,60–12,70 s lắc, 15,10 s phóng to giọt dầu, 17,78–21,92 s nổi lên và tách lớp. Nghe 10–15 s. Tự chấm 4/5 mỗi tiêu chí, tổng 80. Mô hình hạt định tính, kích thước và thời gian tách lớp chỉ minh họa.

## V4.6–7 · G09

fixtures/knowledge/fingers.txt, node --test tests/fingers.test.js. Chỉ tái hiện hiện tượng quan sát [Library of Congress](https://www.loc.gov/everyday-mysteries/browse-all-questions/item/why-do-fingers-and-toes-wrinkle-in-the-bathtub/), không diễn giải cơ chế hay tư vấn y khoa. data/v4/g09-1/film.mp4, actual.jpg, sample.wav. 720p24 H.264/AAC, 595 khung, 24,79 s, giải mã hết, 0 fetch. 2,02–7,15 s hạ bàn tay, 7,94–11,47 s nếp nhăn dần hiện, 14,02 s cận, 16,48–23,77 s đối chiếu. Nghe 8–13 s. Tự chấm 4/5 mỗi tiêu chí, tổng 80. Hai cảnh cuối giữ hình so sánh, chuyển nhấn từng bên.

## V4.6–7 · G10

fixtures/knowledge/laundry.txt, node --test tests/laundry.test.js. Đối chiếu [West Texas A&M](https://www.wtamu.edu/~cbaird/sq/2015/03/06/when-hang-drying-clothes-which-is-faster-indoors-or-outdoors/). data/v4/g10-1/film.mp4, actual.jpg, sample.wav. 720p24 H.264/AAC, 514 khung, 21,42 s, giải mã hết, 0 fetch. 1,79–5,17 s cùng độ ướt, 7,48–9,68 s vải lay khi có gió, 11,94–14,98 s ký hiệu hơi ẩm, 21,12 s đối chiếu kết quả. Nghe 11–16 s. Tự chấm 4/5 mỗi tiêu chí, tổng 80. Màu đậm nhạt và giọt biểu thị độ ẩm tương đối giữa hai áo, không đo thời gian khô.

## V4.6–7 · G12

fixtures/knowledge/milling.txt, node --test tests/milling.test.js. Đối chiếu [FAO](https://www.fao.org/4/ac344e/ac344e.htm). data/v4/g12-1/film.mp4, actual.jpg, sample.wav. H.264/AAC 720p24, 546 khung, 22,75 s, giải mã hết, 0 fetch. 1,40–4,38 s bông lúa và hạt, 7,81 s tách vỏ, 11,38 s gạo lứt, 14,58 s xát cám, 17,85–21,02 s gạo trắng và đối chiếu. Nghe 9–14 s. Tự chấm 4/5 mỗi tiêu chí, tổng 80. Mô hình lớp hạt, không mô phỏng dây chuyền hay tỷ lệ khối lượng.

## V4.6–7 · G14

fixtures/knowledge/gecko.txt. Đối chiếu [Berkeley](https://people.eecs.berkeley.edu/~ronf/zesch/project/gecko.html). node --test tests/gecko.test.js kiểm 61 thời điểm mỗi cảnh, hai chân chéo bám tại chỗ, khi dừng cả bốn chân không trượt. Hình bàn chân và các đầu tiếp xúc mang tính sơ đồ, số lượng và tỉ lệ chỉ minh họa.

data/v4/g14-1/film.mp4, actual.jpg, sample.wav. 569 khung H.264/AAC 720p24, 23,71 s, giải mã hết, 0 fetch. 0,11–2,72 s leo, 4,35 s dừng, 7,23 s bàn chân, 10,83–16,38 s đầu sợi tiếp xúc, 19,08–23,43 s giữ vị trí rồi tiếp tục leo. Nghe mẫu 10–15 s. Tự chấm 4/5 mỗi tiêu chí, tổng 80. Cảnh giữ vị trí tĩnh có chủ đích.

## V4.6–7 · G15

fixtures/knowledge/forest.txt, đối chiếu [FAO](https://www.fao.org/4/t0389e/T0389E02.htm). node --test tests/forest.test.js kiểm nhãn giả định, phương chuyển động và thứ tự trước sau. data/v4/g15-1/actual.jpg khó thấy chiều nước. Tăng tương phản dòng chảy và mũi tên rồi xuất lại.

data/v4/g15-2/film.mp4, actual.jpg, sample.wav. 561 khung H.264/AAC 720p24, 23,38 s, giải mã hết, 0 fetch. 1,58–4,56 s rừng và tán lá, 7,50 s rễ giữ đất, 11,15 s giả định đất trống, 13,80–18,16 s hạt đất trôi theo nước, 21,04 s đối chiếu cùng cơn mưa. Nghe 14–19 s. Tự chấm 4/5 mỗi tiêu chí, tổng 80. Mô hình chỉ nêu khả năng xói mòn, không dự đoán mức thiệt hại.

## P4 và P5 · kịch bản dài

98/98 test. Hai lỗi lập cảnh đã sửa. Sau giai đoạn mở lá không tiếp tục vẽ hạt. Khi nhắc chủ thể mới, ưu tiên nó trước phép suy diễn từ cảnh cũ. Kiểm node tests/check-long.js p4-cold p4-warm p5-cold p5-warm, xem [hiệu năng](PERFORMANCE.md). Kiểm chuỗi nguồn nguyên vẹn, thời gian và sự kiện gắn với từng đối tượng, giọng, cache, mã hóa và giải mã. Kịch bản mới xuyên suốt, không ghép MP4 cũ. Dùng các nguồn đã dẫn ở G03–G07, G12 và G15.

- P4 · fixtures/knowledge/water-garden.txt, data/v4/p4-cold/film.mp4, actual.jpg, sample.wav. 2.367 khung. 1,73–17,77 s đất và khe đá, 26,60–44,52 s nảy mầm, 48,13–61,21 s chuyển sang cây đã lớn và phóng to mạch gỗ, 69,04–98,33 s vận chuyển, thoát hơi, ôn lại. Nghe 48–53 s. Điểm theo thứ tự rubric 4, 5, 4, 4, 4, 4, 4, tổng 83. Phần ôn lặp góc nhìn.
- P5 · fixtures/knowledge/rain-journey.txt, data/v4/p5-cold/film.mp4, actual.jpg, ending.jpg, sample.wav. 4.606 khung. 2,10–23,25 s giả định rừng, 26,81–41,50 s nước ngầm, 49,35–83,81 s rễ và cây, 96,52–108,69 s mương, 117,94–140,70 s cá và mang, 142,60–162,10 s xay xát, 166,15–191,71 s cầu vồng. Nghe 109–114 s. Điểm 4, 5, 4, 4, 4, 4, 4, tổng 83. Chuyển từ đồng ruộng sang bầu trời khá nhanh.
- FFmpeg freezedetect -56 dB từ 2 s báo 7 và 20 đoạn biến đổi ít. So riêng vùng hình không có phụ đề ở 4 mẫu/s trong changes.json thấy P4 cảnh 8 giữ hình hạt trước khi chuyển giai đoạn, P5 cảnh 4 đất trống và 40, 42, 44, 45 hạt thóc, gạo lứt, gạo trắng, hình so sánh có chủ đích tĩnh. Các đoạn còn lại có thay đổi cục bộ, gồm cả đường tia sáng và mũi tên qua mang. Đo khác biệt ảnh không thay thế kiểm nội dung.

## V5.1 · nguồn kịch bản và giọng

102/102 test. Kiểm TXT UTF-8 BOM/không BOM, Markdown, DOCX, từ chối tệp rỗng, nhị phân, sai mã, hỏng, XLSX và quá giới hạn. Ô nhập giữ câu hỏi mở đầu. Các vị trí tính theo chỉ số UTF-16, giữ CRLF trong tệp khi chưa sửa, chuẩn hóa NFC trong lời đọc. Dòng Markdown bắt đầu bằng # và khối mã có hàng rào được liệt kê ở phần đối chiếu, không đọc. Chỉ nhận lời thuyết minh, cảnh báo mốc phụ đề và chỉ dẫn dựng được nhận biết. DOCX dùng văn bản thuần do Mammoth tách ra, không suy luận chỉ dẫn từ kiểu chữ. Nhận diện VI/EN là ước lượng theo từ và dấu, có thể sai với tên riêng hoặc tiếng Việt không dấu. Ưu tiên ngôn ngữ chỉ định, không đổi giọng giữa câu.

node tests/isolated-browser.js source-browser chạy Chrome, data/v4/source-en.png, data/ui-tBQIIu. Tự chọn Bryce, chuyển Quang Huy khi dán tiếng Việt, tôn trọng chọn tay, giữ nguồn CRLF khi dựng phim 5,04 s. node tests/isolated-browser.js variants-browser đạt ở data/ui-WLXqQG, VI 7,96 s và EN 11,38 s. Kiểm tải MP4, VTT, SRT và chiều rộng điện thoại.

## V5.2 · chủ thể và trạng thái

105/105 test gồm phủ định, đại từ, lượng từ, cụm từ nhiều nghĩa và tách hai hành động trong một câu. Giữ bằng chứng theo vị trí trong nguồn tại board.concepts. Kiểm đặt sách đúng chủ, hướng dòng từ rễ lên lá, vịt vẫn nổi và đá chìm độc lập ở VI và EN. Giới hạn là đại từ còn phụ thuộc vật thể gần nhất, không suy diễn được hết câu nhiều nghĩa.

fixtures/knowledge/scope.txt, data/v4/scope-1/film.mp4, actual.jpg. 20,08 s, 720p24, giải mã hết, 0 fetch. 4,19 s chưa trao, 6,81 s chuyển quyền, 7,33–8,32 s An hạ sách, 9,94 s vẫn đúng vị trí. Sửa lỗi đổi sang cảnh vườn do từ dưới đất. 11,86–14,07 s viên đá chìm, 15,69–19,84 s vịt bơi rồi ngừng chèo. Cảnh quan sát ở 9,94 s vẫn ít cử động đầu.

### V5.3 · Quỹ đạo và giả định

`node --test tests/orbit.test.js tests/mechanics.test.js` đạt 4/4. `orbit-1/film.mp4` 22,375 s, 537 hình 720p, AAC. Đã đối chiếu 8 mốc trong `orbit-1/actual.jpg` với 6 câu. Vệ tinh chuyển vị trí, dừng lúc nói về tỷ lệ, xuất hiện hai vật có nhãn giả định rồi còn một ở đoạn thực tế. Chỉ là hình minh họa vị trí, không mô phỏng động lực học nhiều vật. Các cảnh vùng bóng của G13 giữ sơ đồ nhật thực.

### V5.3 · Câu hỏi, phạm vi và đối chiếu

`focus-1/film.mp4` 19,167 s, 460 hình, AAC, 0 fetch. Kiểm tra ảnh giữa từng câu trong `focus-1/actual.jpg`. Một con cá minh họa ngoại lệ, câu hỏi về bạch tuộc không tự khẳng định nguyên nhân đổi màu, hai vật liệu đặt cạnh nhau. Phạm vi giới hạn và câu hỏi có nhãn VI/EN. Khi thiếu cơ chế hoặc chỉ lấy chủ thể đầu tiên, báo cảnh cần xem. Sửa ba lỗi hồi quy phát hiện khi chạy lần đầu gồm phủ định và hai chương dài. `node --test tests/*.test.js` đạt 110/110.

### V5.4, P11 · Ranh giới phân cảnh tùy chọn

- `node --test tests/*.test.js` đạt 115/115. OFF, key có sẵn, thiếu quyền, hạn mức 0/quá thấp, huỷ, thời gian chờ, JSON lỗi, schema lạ, injection, trùng request, cache và strict mode. Dự trù theo cận byte cộng dự phòng và giá người dùng nhập, giới hạn từng yêu cầu và tổng ngân sách ước tính. Đây không phải báo giá của nhà cung cấp. Chỉ một lần thử, giữ phần dự trù nếu thiếu usage.
- `node tests/isolated-browser.js provider-browser` qua Chrome. Khóa thử ngẫu nhiên trong bộ nhớ, kiểm tra xóa và đổi ngôn ngữ thu hồi đồng ý. Môi trường thử chặn fetch trên máy chủ và worker. Audit chỉ một mock cho câu khó, không gửi câu vịt. `data/ui-5U7wur/data/86c39dc1-8c46-4de1-9acc-c13842a67a34/1` chứa MP4 thật 4,54 s, giải mã và trích 1,0 và 3,4 s. Câu hai có ong và bướm, phản hồi mock chọn minh họa bướm nên chỉ khớp một phần.
- Local là mặc định. Chọn Cài đặt để cấp khóa phiên hoặc khởi động với OPENAI_API_KEY trên máy chủ. Xóa trong ứng dụng chỉ xóa bản trong RAM của máy chủ. Nhập khóa bằng ô mật khẩu chỉ trên máy tin cậy. Không lưu khóa ở Web Storage. Chọn Hybrid hoặc AI trong Nâng cao, điền giới hạn và giá, tính dự trù, đồng ý cho một lần dựng. Phiếu hết hạn sau 10 phút, thay đổi cấu hình hoặc nguồn phải tính lại. Hủy hoặc tắt sẽ chặn lượt mới và báo dừng request hiện hành. Lượt đã gửi vẫn có thể tính phí.
- Dùng [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs) với Responses, enum theo câu, kiểm tra lại cục bộ. Chưa thử dịch vụ trả phí thật. Chế độ AI hỗ trợ từng câu kèm ngữ cảnh liền kề trong video kiến thức. Phạm vi gợi ý giới hạn trong intent, chủ thể cục bộ và khung hình. Không tự gửi thiếu sót sang cloud trong chế độ Local.

### V5.5 · Kiểm tra lời, hình, chuyển động và âm lượng

- 118/118 test, `node tests/isolated-browser.js provider-browser` PASS. Chrome tạo hai bản tại `data/ui-6X4WIJ/data/aab11fa8-fdea-49ad-b689-1b75fa62dfd5`. Cảnh chỉ minh họa bướm được ghi thiếu ong. Lời đủ 100%, 1/2 nhịp có hình khớp quy tắc (20/48 ký tự nguồn). Bấm dựng lại cảnh 2, dùng lại cảnh 1, tải được bản 1. Cả hai phiên bản dùng chung tổng cộng một phản hồi giả lập. Bản 2 đo -20,7 LUFS, -4,7 dBTP, chênh lệch cuối 0 ms.
- Chạy kiểm tra lại 17 MP4 đã xuất gồm cả hai ngôn ngữ G01, G02–15 và P5 cold. Bằng chứng tại `data/v4/<lần dựng>/audit/metrics.json` và `motion-*.jpg`. G01 VI -20,6 LUFS và -3,5 dBTP, EN -20,8 LUFS và -2,1 dBTP. G15 và P5 báo sai cảnh chuyển sang sườn trống. Đã xem bảng ảnh và tách trạng thái đổi ở điểm cắt khỏi mưa/xói mòn cần chuyển động. Kiểm tra lại cả hai không còn cảnh bị đánh dấu nhầm.
- Mặc định Tiêu chuẩn. Nháp và Cao dùng cùng bản hình, khác nén và kích thước mẫu kiểm tra. Chỉ số hình là độ phủ theo quy tắc đối chiếu đối tượng, cảnh, nhịp và cảnh báo, có thể thiếu hoặc dư. Đo khác biệt điểm ảnh theo vùng và mốc sự kiện, bỏ dải phụ đề và mép chuyển cảnh khi xét đứng hình. Thử dựng lại cảnh bị đứng một lần, thất bại thì ghi diagnostic. Chuyển động nền vẫn có thể che lỗi chuyển động vật thể. Kiểm tra bằng mắt vẫn cần thiết.

### G01 · Đối chiếu lại sau kiểm tra ngữ nghĩa và âm thanh

- Gắn chú thích tuyến dầu vào gốc đuôi, minh họa dầu phân bố trên lông. Chỉ hiển thị khi nguồn nêu rõ. Gắn giới hạn theo loài trước khi chuyển sang cá thể lặn. `node --test tests/pond-cue.test.js tests/duck.test.js` 5/5. Kiểm tra thủ công `g01-vi8/cues.jpg` và `g01-en3/cues.jpg`. Ba trang motion mỗi bản giống hệt bản ghép cuối.
- Tăng mức lời và giảm đỉnh lớn trước khi ghép. True peak bản EN ban đầu chạm 0 dBTP sau AAC. Thêm bộ giới hạn lấy mẫu 192 kHz có bù trễ, ghép lại từ 23 đoạn hình đã xác thực mỗi bản. `node tests/compare-variants.js g01-vi9 g01-en4 pond` đạt. VI 92,958 s 1280×720, 24 cue, -16,1 LUFS, -2,8 dBTP. EN 122 s 1080×1920, 37 cue, -16,5 LUFS, -2,7 dBTP. Đều có 23 cảnh, chênh lệch kết thúc 0 ms và 0 fetch. Đã nghe đoạn chải lông hai ngôn ngữ. Âm cuối từ “vịt” trong câu này khá nhẹ. Không thay đổi lời nguồn. Lưu `pair.json` tại bản Anh. Chỉ số ánh xạ đủ 23 nhịp là kiểm tra theo quy tắc.

### V6 · Từ điển theo ngôn ngữ

- Mở Tùy chỉnh phát âm. Mỗi dòng theo mẫu `AI = ây ai`, tối đa 100 mục mỗi ngôn ngữ, phân biệt hoa thường. Dùng đối chiếu lời đọc hoặc nghe thử trước khi lưu mặc định. Từ điển không sửa phụ đề hay tự dịch.
- `node --test tests/lexicon.test.js` đạt. Chrome qua `tests/isolated-browser.js` với source-browser và variants-browser xác nhận sửa đổi phát âm, chặn dòng trùng, chuyển ngôn ngữ không lẫn từ điển, kiểm tra script gốc. Dựng MP4 đơn 5,04 s và cặp VI 7,33 s 1280×720 / EN 11,375 s 720×1280, tải MP4 thật, kiểm tra phụ đề, cả hai harness báo 0 fetch phía server.

### V7.2 · Kiểm tra ngắt và mở lại trên Windows

- `node --test tests/queue.test.js` đạt 3/3. Một bộ điều phối cho mỗi kho SQLite. Kiểm tra tiến trình đang sở hữu trước khi tiếp quản, heartbeat 5 giây. Bảo toàn thứ tự, phiên bản, trạng thái dừng, sự kiện theo lần chạy, chỉ ghi 100% khi đủ tệp. Đối chiếu kích thước và SHA256 MP4 có thông tin QA. File tạm có mã riêng theo lượt.
- `node tests/restart.js --knowledge` chạy với từng cờ `--tts`, `--shot`, `--mux`. Đã ngắt ba máy chủ thử riêng tại Tổng hợp âm thanh, Dựng hình, Ghép và kiểm tra. SQLite ghi gián đoạn và đúng hai lần chạy cho mỗi video, kết thúc chỉ một bản xuất, dùng lại lần lượt 1, 1 và 3 cảnh. Hàng đợi tiếp tục chạy thoại, hủy và kiểm tra origin đạt. Nhật ký `data/v4/recovery-*.log`. Không tắt các phiên người dùng.
- Khi tạm dừng hoặc hủy, công đoạn đồng bộ đang chạy có thể cần hoàn tất trước khi nhận cờ dừng. Hàng đợi không khởi động tác vụ tiếp theo trong thời gian này. Khi mở lại chỉ khôi phục cục bộ, không cấp lại quyền API.

## V7.1 · P6 · lô ngoại tuyến

PASS trên Windows, node tests/isolated-browser.js batch-browser, data/v4/batch2.log, batch-report.json và batch-done.png. Chrome dựng 5 kịch bản thử thuộc 5 loạt, 5 bản VI ngang 960×540 và 1 bản EN dọc 540×960, 4,75–6,83 giây, loudness từ −16,4 đến −15,8 LUFS. Tổng dựng báo cáo 18,29 giây. Không fetch từ máy chủ. Kiểm tra bảng ở 390 px và desktop. Kiểm tra lại cảnh vịt từ MP4 của tập thử 001. Bản sửa nằm trong data/ui-yyD2kZ/data/69ac85d6-3b84-4f77-88e4-14c0f7448707/2.

Cố ý trả 400 cho TXT rỗng, cách ly một đoạn quá dài, giữ một tập chờ, chặn đường ghi tập đầu bằng file trong thư mục thử. Sửa thông báo Windows ENOTDIR, các bản còn lại hoàn tất trước khi thử lại và thành công ở revision 2. Kiểm tra nhập lại không tạo bản trùng. Danh sách riêng 150 tiêu đề 15 loạt tạo 0 job. CSV UTF-8 thay cho XLSX, xem [hướng dẫn](PRODUCTION.md). Hồi quy 127/127.

## P7, P9, P12 · kiểm tra thay đổi và sửa cache

PASS 8 lần dựng và giải mã trong tests/incremental.js. Xem [số đo](PERFORMANCE.md) và bảng khung hình edit/motion-1.jpg với vịt, kiến, cá. Sửa một câu giữ 2/3 cảnh, trộn lại âm thanh giữ 3/3. Bản đầu giữ nguyên sau khi kiểm tra cache hỏng. Bộ kiểm thử 129/129 gồm mô phỏng thiếu dung lượng, thiếu FFmpeg hoặc codec, mô hình thiếu và sai mã kiểm tra. Máy thật thử NVENC thất bại do driver, libx264 làm việc. UNVERIFIED cho phần cứng mã hóa thành công.

## P9 · dọn bộ nhớ đệm

PASS 131/131. Kiểm tra thời hạn, giữ dung lượng đích, ghim, chặn xóa khi tác vụ đang chạy hoặc tạm dừng, thay tệp sau khi xem trước, thư mục junction Windows và tệp lạ. Ghi cache tạm trước khi đổi tên. Chrome trên DB thử data/ui-scoEbj dựng hai phiên bản, ghim rồi bỏ ghim, xác nhận không dọn tệp đang tham chiếu, bỏ chọn bảo vệ và xác nhận dọn trong dữ liệu thử. Còn nguyên lịch sử API mô phỏng và phim của lần đầu. Xem data/v4/storageChrome.log. Không xóa dữ liệu của người dùng.

## V7.4 · Windows và giao diện

PASS 133/133 và build 1467 tệp thư viện. node tests/desktop-browser.js mở launch.js với cơ sở dữ liệu thử, chạy lại start.bat trên Windows, kiểm tra phiên bản mã nguồn, dùng lại đúng cổng thử, từ chối POST sai Origin hoặc thiếu X-Studio. Chrome ở 390 và 1320 px không tràn ngang, xem được chẩn đoán và chọn mẫu ròng rọc. Xem data/v4/desk2.log và desktop-390.png. Chưa thử cài lại npm từ thư mục trống. Gỡ bước tự tải giọng trong setup.bat.

node tests/viet-browser.js PASS trên Windows Chrome. Xem thư viện, nghe Piper, dựng và phát hội thoại, xem khẩu hình và tiến lùi 1/24 giây, sửa hướng nhìn giữ một cảnh, thử giọng cố định theo nhân vật, nhập storyboard và tạo tập tiếp theo. Log data/v4/v2browser.log. knowledge.js giữ lại bản mẫu V3 có sẵn.

## V8.1 · xuất bộ đăng

PASS node tests/packet.js tạo ba thư mục trong data/v4/packets-D0v4wb, G01 16×9 VI, 9×16 EN và G11 VI. FFprobe, đối chiếu SHA-256 từng phim với đầu ra đã giải mã, so chữ với timeline. Mỗi bộ gồm manifest và 7 tệp. Chưa có ảnh bìa ở bước này. Chrome tests/isolated-browser.js publish-browser tạo hai bộ từ một bản xuất, tải và đọc manifest, tải MP4, kiểm lại danh sách sau reload và hiển thị ở 390 px, 404 cho tệp không được phép. data/v4/packet1.log, không có fetch từ máy chủ. Nút Explorer chưa kiểm trực tiếp.

## V8.2 · ảnh bìa

PASS kiểm trực quan data/v4/packets-d0sqMc/inspect.jpg. Hai ảnh 001 khóa cùng vịt, đá, mặt nước, tiêu đề Việt ngang và Anh dọc. 103 tăng kích thước cơ cấu theo giới hạn các nút và nhãn, tránh tách cụm vật nặng. Chọn ảnh theo hành động, chủ thể, độ phức tạp và vị trí trong phim, dựng lại tư thế từ timeline không kèm phụ đề. Trường hợp tiêu đề một từ quá dài để đặt an toàn sẽ bỏ chữ và giữ nguyên tiêu đề trong manifest. Hai test bố cục và xếp hạng đạt. Chrome data/v4/covers1.log kiểm lựa chọn thứ hai, tải PNG và kích thước 1280×720, không fetch. Hiển thị trên từng nền tảng bên ngoài chưa kiểm.

## V8.3 · bộ đăng và nội dung

PASS data/v4/packets-kZILVU gồm ba thư mục may-01-001 (Việt, Anh) và may-11-103. Mỗi bộ có 10 tệp gồm ảnh, JSON UTF-8, văn bản, phụ đề, báo cáo và MP4 trùng SHA-256. G01 nhập bốn URL do người dùng cung cấp, G11 không đặt nguồn. Mô tả trích câu mở đầu, có thể sửa. Đã kiểm tra không nhận URL có mật khẩu hoặc token thường gặp. Chrome trên Windows sao chép tiêu đề, mô tả, ghi công và URL thử, so với bản TXT sau chuẩn hóa CRLF, tải lại metadata, ảnh và MP4. data/v4/publish4.log, 0 fetch từ server. Chưa thử đăng trên nền tảng ngoài và không tích hợp đăng tự động. Khi thử clipboard trên Chrome đã ghi đè clipboard bằng văn bản thử.

## P14 · nhóm 01–03

node tests/coverage.js 1 30 kiểm 30 cặp câu tổng hợp trong data/v4/mini-01.txt với điều kiện riêng về hành động và thực thể, kiểm nguồn và so khung ở 18% và 79%. PASS 30/30 trên phạm vi mini, không suy ra trả lời được mọi câu hỏi. Xem data/v4/coverage/report-1-30.json và sheet-1, sheet-11, sheet-21. Đã sửa trường hợp “chú lợn” ra người, “cá voi” ra cá chép, tránh gán cơ chế khi chỉ hỏi. Đổi hình phát điện sang sơ đồ thân dài trung tính. tests/studies.test.js kiểm diễn đạt khác, tiếng Anh và phủ định.

Phim kiểm tra thêm data/v4/fauna-1/film.mp4 và actual.jpg, gà gáy 4 s, giũ bụi 7,1 s, lợn ngâm bùn 9,5 s, ong bay về tổ 11,7–13,8 s và đom đóm 20–21,1 s. Đoạn mở đầu dùng minh họa mặt trời đơn giản. Chưa dùng phim phụ này làm minh chứng thay G01–G03. Hồi quy 139/139. So lại hành động của G01 hai bản, A–D, P4 và P5 không đổi.

## P14 · nhóm 04–06

PASS 60/60 cộng dồn trên fixture hai câu. Xem data/v4/coverage/report-1-60.json. Sửa chiều gầu theo lời kể, vị trí chân lúa và sơ đồ hố sụt, giữ tiến trình thay đổi qua hai câu. Bản kiểm tra 9×16 data/v4/terrace-1/film.mp4 và actual.jpg cho thấy gầu hạ ở 5,9–7,1 s, kéo lên ở 8,4–10,2 s. Bố cục dọc còn nhiều khoảng trống quanh mô hình. Hồi quy trước sửa chi tiết 142/142.

## P1 · dựng mới và kiểm cache

Xem [mốc tốc độ](PERFORMANCE.md) và data/v4/p1-inspect.jpg trích H.264. A trao sách 6,3 s và đủ năm người theo kịch bản ở 18,5 s. B ao lúc 49 và 69,6 s. C hai mũi tên ngược chiều 6,5 s. D đối chiếu giọt và cá 66 và 135,7 s. Kiểm SHA-256 của cả 8 MP4 bằng data/v4/p1-check.mjs. PASS kỹ thuật. Bốn phim giữ cảnh sinh hoạt V3, bộ kiểm tra đối chiếu nghĩa bảo thủ vẫn cảnh báo 37,6 / 34,4 / 44,6 / 32,9 phần trăm đơn vị nguồn có đủ bằng chứng hình tự động. D giữ một câu hỏi mở bằng trích dẫn cảnh 61. Chưa tính các mẫu hồi quy cũ như phim vàng mới.

## P14 · nhóm 07–09

PASS 30/30 fixture hai câu theo data/v4/coverage/report-61-90.json. Sửa bộ phủ định nhầm “không khí”, tách đường vân khỏi nếp nhăn do ngâm nước. Với dầu ăn dùng cả bước lắc và bước để yên để kiểm chuyển trạng thái thay vì hai mô tả tĩnh. Các cảnh cơ thể chỉ thể hiện hiện tượng, không suy luận chẩn đoán hoặc giải thích nguyên nhân chưa rõ.

Phim phụ data/v4/change-1/film.mp4 và actual.jpg cho thấy sương lớn dần lúc 1,1–4,5 s, chớp và sóng âm 9,2–12,1 s, bột nở 14,5–17,9 s, mặt cắt táo đổi màu 20,1–22,1 s. 145/145. Đối chiếu loại cảnh và hành động 22 bản dựng của G01–15, P1, P4, P5 bằng data/v4/diff.mjs không thay đổi.

## P14 · nhóm 10–12

30/30 kịch bản hai câu trong data/v4/coverage/report-91-120.json. Tách âm tiết sô-cô-la khỏi danh xưng nhân vật. Phim data/v4/workshop-1/film.mp4 dài 26,208 s, 629 hình, AAC 48 kHz, lệch 0 ms. Kiểm actual.jpg trích MP4 thấy bánh guồng trong dòng chảy lúc 4,1–7 s, cabin lên và đối trọng xuống lúc 9,7–12,5 s, xe lăn trên đường 15,6–18,1 s và hai công đoạn hứng mủ, dệt sợi lúc 21,1–24 s. 148/148, data/v4/diff.mjs không phát hiện đổi loại cảnh hoặc hành động ở 22 bản trước.

## P14 · nhóm 13–15

PASS 30/30 ở data/v4/coverage/report-121-150.json. 136 giữ cận bàn chân và 143 giữ hình đất trống có nhãn đúng trước khi minh họa dòng chảy. Kiểm riêng 0 và 2 Mặt Trăng, nhãn giả định, câu phủ định và diễn đạt khác VI/EN. Đã sửa quỹ đạo tránh chồng hình và nối góc quay giữa các câu, kiểm lại 16/16 trong tests/studies.test.js.

Xem data/v4/horizons-1/actual.jpg trước và horizons-2/actual.jpg sau, từ MP4 thật dài 26,000 s, 624 khung 720p, 0 fetch. Góc quay không nhảy tại 2,66–2,80 s, trăng lớn dần 6,9–12,3 s, bảy con chim giữ đội hình 13,7–19,6 s, chim cánh cụt tụ lại 20,4–25,7 s. Các sơ đồ định tính và mô hình qua thời gian chỉ minh họa điều kiện trong lời.

## P14 · PASS trong phạm vi thử hình

[Ma trận 15 nhóm](ASSET_COVERAGE.md). Lần chạy chung đầu 149/150 do nhầm ánh sáng xanh lục từ lá sang bầu trời ở 031. Đã ràng buộc ngữ cảnh khí quyển và thêm kiểm tra hồi quy. Sau sửa, node tests/coverage.js 1 150 đạt 150/150, giữ nguyên đầu vào 031. Có 300 cảnh, hai khung mỗi cảnh, 0 cảnh dùng thẻ trích dẫn, 0 cảnh báo preflight, tất cả đúng phép kiểm hành động. Đối chiếu 22 bản dựng bằng data/v4/diff.mjs không đổi loại và hành động. 153/153 kiểm thử đạt. Bổ sung chọn rõ phong cách đời đầu trong phép thử Chrome cũ vì hiện mặc định là V2. node tests/isolated-browser.js browser đạt, 4/5 cảnh dùng lại, xem data/v4/v1-final.log và data/ui-Y2eT4t. Không ghi đè ảnh thử cũ.

## Đối chiếu lại các chi tiết sau khi cân âm

Bản trộn trung gian dùng lời gốc, hình giống từng byte trong luồng H.264 và SRT. Bộ QA mới báo thiếu chi tiết. Tách động từ “bò tiếp” khỏi con vật, “hạt đất” khỏi hạt giống, “mũi tên” khỏi mũi người, vải khỏi tơ. Ghi nhận các bộ phận thực sự có trên hình khi thấu kính, góc nhìn hay giai đoạn thay đổi. Cụm sau mưa chỉ thời gian. Người quan sát thấy nhật thực là điểm nhìn. Mỗi nhãn có kiểm tra đối chứng. Giữ cảnh báo khi thiếu chủ thể.

Bổ sung rễ ở cạnh cửa tổ, hơi từ lá trong cùng cảnh nước đi lên, nông dân V2 trên bờ xa và giọt nước ở cảnh tổng kết cầu vồng khi lời nhắc đến. Đã xem actual.jpg của g02-2-final lúc 1,4–22,4 s, g04-2-final lúc 20,5–22 s, g05-1-final lúc 21,33 s và g07-1-final lúc 21,7–23 s. Điểm giữ 80. Góc nhìn kiến vẫn là từ trên, rễ khuất một phần bên mép. Nhân vật trên bờ ở xa nên nét mặt nhỏ. Các hình giọt nước vẫn là minh họa định tính. 14 phim G02–15 mới giữ nguyên phụ đề, -16,3 đến -16 LUFS, true peak tối đa -2,8 dBTP, không cảnh báo. Dữ liệu lần lượt ở data/v4/review.log, finalize.log, suite8.log (156/156), coverage8.log (150/150).

## FINAL · bản 8.0 đã kiểm

[Ma trận nghiệm thu, 18 phim, sáu bản lô và các bộ đăng](ACCEPTANCE.md). Mã f782cf3. Build, doctor, 132 mục tài nguyên, 156/156 bài kiểm thử và 150/150 kịch bản nhỏ. Bản cài tách biệt tại data/v4/setup-7e5181c dùng setup.bat với npm_config_offline=true và kho npm sẵn có, cài 117 gói, khởi động qua start.bat, Chrome ở 4196, không tải mô hình. npm cảnh báo boolean@3.2.0 đã cũ và script cài onnxruntime-node. Máy thử chính đã tổng hợp thành công bằng cả hai mô hình. Một máy hoàn toàn mới vẫn cần tải phụ thuộc và cài giọng có đồng ý.

Đợt hồi quy data/v4/verify-final.log đạt 18/18, bao gồm Chrome, P2–P6, phục hồi TTS, hình và ghép. Lô cuối ở data/ui-kjLmAV, ID và bản ghi mới trong data/v4/batch-report.json. Lần xuất P4 và P5 sau chỉnh hình và tiếng giữ nguyên SRT, xem ảnh actual.jpg ở p4-cold-final (78,6–80,9 s) và p5-cold-final (87,2, 113,6 và 190 s). Nghe lại mẫu g05-1-final, p4-cold-final và câu cuối p5-cold-final. Đối chiếu lại actual.jpg G01 cả hai bản. Điểm giữ 83. Tổng 20.118 khung 18 MP4, kiểm toàn luồng, nguồn, SHA-256, không lệch cuối hình và tiếng theo mili giây. Xem data/v4/accept-final.log. Kiểm Chrome trên trang phòng chiếu, 201 tham chiếu đều tồn tại, phát được G01 VI/EN, P5 và bản dọc 103. Gói mới trong data/v4/packets-vGovvp.

Kiểm lại Firefox không nằm trong phạm vi. Chrome chạy bản f782cf3 thật trên loopback 4180. Nhập paddy.txt và bấm tạo một lần, tạo 24,958 s, có nông dân, không gọi ra ngoài, xem data/v4/live8-check.log. Dữ liệu tách biệt do chính sách chặn thao tác dừng tiến trình trước. Ba dự án trong kho gốc khớp bản sao lưu V3. Không công bố nội dung hay tải phim lên Git.

## Khởi động và tắt máy chủ 8.1

node --test tests/*.test.js đạt 157/157. node tests/desktop-browser.js mở lại đúng kho và từ chối kho khác khi cổng chỉ định bận. Chrome 1320 và 390 px, thử nhập nháp 8.0, hủy xác nhận, từ chối sai phiên và sai nguồn, chặn đóng lúc chạy. Bài thử ban đầu bấm khi tác vụ còn đang tạm dừng nên nhận 409. Đã chờ trạng thái paused thực sự rồi xác minh tiến trình thoát mã 0, SQLite giữ tác vụ và không còn khóa điều phối. node tests/restart.js --knowledge --shot khôi phục sau gián đoạn với một cảnh dùng lại. Nhật ký trong data/v4 gồm suite81.log, desktop81.log và recover81.log.

## Cửa sổ phân cảnh 8.1

node build.js và 160/160 kiểm thử đạt. node tests/isolated-browser.js storyboard-browser chạy Chrome với máy chủ chặn mạng ngoài. 1366×768 và 390×844 đều thấy nút tạo ngay, không tràn ngang. Đã thử VI, EN dọc, hội thoại, kịch bản có tiêu đề Markdown và CRLF, chọn cảnh 8 qua trang thứ hai rồi sửa đúng đoạn gốc. Thử chọn Ollama vẫn chỉ xem Local. Chưa tạo video thì hàng đợi rỗng, không thêm thư mục cache. Bài thử đọc ảnh quá sớm khi CPU bận đã được sửa để đợi JPEG hiển thị.

Một lần bấm tạo tại cửa sổ xem trước, Quang Huy đọc hai cảnh. [Phim ngang](../data/v4/studio-81/vi/film.mp4) 960×540, 24 fps, 145 khung, H.264 và AAC cùng 6,042 s khi làm tròn đến mili giây. FFmpeg giải mã hết, [ảnh lấy từ MP4](../data/v4/studio-81/vi/actual.jpg) cho thấy kiện hàng đi lên khi dây bên phải đi xuống. Phủ nguồn 100%, không gọi ra ngoài. Khi xem trực tiếp lift.en.txt đã phát hiện cảnh nối tiếp bị mất ròng rọc. Theo dõi ở mục tiếp theo.

## Chuyển động ròng rọc và kiểm tra lại 8.1

Trước sửa, ba ca mới của tests/mechanics.test.js đều lỗi. Với fixtures/knowledge/lift.en.txt, “pulley” làm kiện hàng đi lên ở cảnh đầu. Ở cảnh hai bộ dựng chuyển sang thẻ chữ rồi mất liên kết chuyển động. Câu “Đừng kéo dây” cũng làm kiện hàng di chuyển sai. Sau sửa, 5/5 bài cơ cấu đạt. Đã thử cả hạ trước khi nâng, phủ định, giữ nguyên, xe đạp, rèm và tải tệp.

Chạy lại từ Chrome tới MP4 trong kho thử riêng. [Bản dọc Bryce](../data/v4/studio-81/en/film.mp4) có ba cảnh, 540×960, 24 fps, 11,333 s, 272 khung. Đã giải mã đầy đủ, [xem ảnh trích](../data/v4/studio-81/en/actual.jpg) và nghe lại hai phim. Nhãn tiếng Anh khớp phía kéo và phía tải, kiện hàng đứng yên trong phần giới thiệu. Mức nâng trên timeline chuyển từ 0 sang 0,5 rồi 1. Cả hai phim dùng giọng máy, vẫn có thể nghe nhịp ngắt đều. Đây là hai kịch bản riêng. Không có lời bị bỏ qua hay cảnh thiếu minh họa theo báo cáo từng phim.

node build.js đạt, 163/163 kiểm thử qua. Chạy lại node tests/coverage.js 1 150 đạt 150/150 kịch bản ngắn. Nhật ký trong data/v4 gồm suite81-final.log, coverage81.log, build81-final.log. checks81b.log ghi nhận thành công cho knowledge, provider giả lập và source. Khi mã thay đổi giữa hai lần mở trong bài desktop, bộ khởi động đã chặn phiên cũ. Chạy lại trên cùng bản mã đạt cả desktop và storyboard ở checks81c.log, không có yêu cầu ra mạng. Thử hủy xem trước sau 100, 700 và 1180 ms rồi xem lại thành công, xem abort81.log. Chạy start.bat hai lần trên cùng kho giữ cùng phiên ở 4173. Số phiên bản của ba dự án gốc lần lượt là 2, 1, 2 theo thứ tự mã dự án, nội dung trong SQLite khớp sao lưu V3 (live81-check.log).

node tests/viet-browser.js đạt toàn bộ kiểm tra thư viện V2, nghe thử Piper, phát và bước từng khung khẩu hình, sửa góc nhìn, dùng lại cache, giữ giọng và ngoại hình qua tập tiếp theo, nhập lại storyboard. Xem viet81.log.
