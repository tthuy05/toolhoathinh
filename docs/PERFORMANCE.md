# Hiệu năng

R0 dùng [số đo V3](QA_V3.md) để đối chiếu. Windows i5-12500H, 16 GiB RAM, RTX 3050 Laptop 4 GiB, driver 537.70. FFmpeg/FFprobe 9.0.2. Khi đo R0 chưa kiểm NVENC bằng mã hóa thật. Đường mặc định là CPU. Chrome với kho dự án trống ở R0, mẫu A, 8 cảnh đều trượt cache, tới cảnh cuối mất 43,651 s trước khi ghép và kiểm cuối.

Mục tiêu so sánh trên cùng máy, 720p24, cùng mẫu, đo thời gian toàn bộ cả ghép và kiểm. A mới không quá 48 s (mốc 39,83 s cộng khoảng 20% cho kiểm tra hình), B không quá 149 s (mốc 124,12 s). Khi chỉ đổi một cảnh, cần giữ cache các cảnh độc lập. Đo riêng với giọng mới, kích thước và hướng khung khác. Không dùng lần ghép DEBCA có 103/113 lượt trúng làm mốc dựng mới. Dùng thư mục mới cho bài 3–5 phút.

## Phim dài · CPU 720p24, H.264/AAC, Quang Huy

Cùng máy, mỗi bài dùng thư mục cache riêng trống trước lần đầu, xuất ra thư mục mới khi chạy lại. Thời gian đo bằng performance.now từ lúc lập cảnh tới khi có báo cáo sau giải mã. RSS là đỉnh của tiến trình Node, không bao gồm FFmpeg/Piper. Hai bài có lúc chạy song song công việc kiểm thử nên không xem là benchmark máy rảnh.

| Bài | Dài | Mới | Dựng lại | RSS MiB mới / lại | Hit video và giọng khi dựng lại |
| --- | --- | --- | --- | --- | --- |
| P4 · 126 | 98,625 s | 80,54 s | 7,56 s | 487 / 209 | 27/27 |
| P5 · 124 | 191,917 s | 154,04 s | 13,12 s | 527 / 234 | 52/52 |

Dùng node tests/film.js fixtures/knowledge/rain-journey.txt p5-cold2 720 wide journey02 124 với tên mới, rồi p5-warm2 cùng cache, tương tự water-garden.txt với p4-cold2, p4-warm2, garden02 và 126. Chạy node tests/check-long.js p4-cold2 p4-warm2 p5-cold2 p5-warm2. Kết quả đã kiểm ở data/v4/p4-cold, p4-warm, p5-cold và p5-warm. Mỗi cặp trùng SHA-256 MP4, không gọi fetch. Từng lần cold có 0 hit giọng, 0 hit cảnh và không dùng lại bản ghép.

## Đợt xuất cuối

So sánh trong [bảng phim](ACCEPTANCE.md). Đo trên Windows với FFmpeg 9.0.2 và libx264. Các phim chính dùng fast. G01 trước lần ghép âm cuối mất 77,44 giây Việt và 165,99 giây Anh khi tính lại 23 cảnh với giọng đã có. Dùng lại cả 23 cảnh và giọng mất 10,17 và 14,30 giây. Đây là so hai bước sửa, không phải đo cold ban đầu.

P4 và P5 có bản dựng mới thật và bản ấm riêng ở bảng trên. Lần chỉnh kết thúc dùng cùng dữ liệu giọng từ cache. P4 giữ 26/27 cảnh, thay hơi nước ở cảnh 22, 11,91 giây. P5 giữ 49/52, đổi cảnh 24, 30, 52, mất 26,67 giây. Đã bao gồm khâu kiểm tra phim. Thông số mỗi lần ở benchmark.json. maxRSS là đỉnh tiến trình, có thể gồm các phim trước trong cùng luồng đo. Đối chiếu SHA-256 luồng H.264 và văn bản SRT ở comparison.json của từng phim có hậu tố -final. Giữ phụ đề khi chỉ chỉnh chi tiết hoặc âm thanh.

## Mã hóa và sửa cục bộ

node doctor.js kiểm tra danh sách FFmpeg rồi thử H.264 NVENC trên 12 khung YUV 720p24. Có thể đặt STUDIO_ENCODER=cpu trước start.bat để luôn dùng libx264. RTX 3050 Laptop trên máy kiểm tra báo Required 13.1, Found 12.1, do đó kết quả là CPU. Không nâng driver. Chưa xác minh tốc độ hay chất lượng NVENC thành công. Khi mã hóa phần cứng lỗi giữa chừng, dựng lại bằng CPU với khóa cache khác cho cả phim. Khâu vẽ vẫn là Skia CPU. Trường encodedFps gồm cả vẽ và chờ ống truyền nên không dùng để so riêng bộ mã hóa.

node tests/incremental.js tạo 8 bản thử mới trong đường dẫn OneDrive có dấu. Xem data/v4/Thử dựng JEZ3YV/report.json. 3 cảnh 540p24, fast, 197 khung, lần đầu 3,793 giây, lần sau 0,509 giây, trùng SHA-256. Thay câu giữa 1,107 giây, 2 cảnh và 2 câu giọng cũ. Trộn lại nhạc và âm lượng 0,67 giây, giữ 3 cảnh và giọng, làm mới bản ghép. Tắt phụ đề ghi trên hình vẫn giữ 3 giọng. Đổi tốc độ đọc hay chuyển sang tiếng Anh tạo lại cả 3 giọng và cảnh. Phá một đoạn MP4 cache, lần kế 1,06 giây, dựng lại đúng đoạn hỏng, khôi phục SHA-256 phim ban đầu. Đây là kết quả cho mẫu nhỏ trên máy thử.

## P1 · dựng lại bốn kịch bản gốc

Tốc độ đọc 155, standard 720p24 trên CPU. Node tests/film.js với tên và cache riêng theo mẫu. Windows, cùng máy, có lúc chạy cùng bài thử ngắn. Số mới gồm lập cảnh và giải mã phim, bản V3 ghi riêng thời gian lập cảnh nên chỉ so gần đúng. Có dao động thời lượng tổng hợp giọng mới. Mỗi lần dựng mới không trúng cache, lần dựng lại trùng SHA-256, đủ lượt dùng lại hình và giọng, không gọi mạng. Thư mục data/v4/p1-a-cold, p1-a-warm, tương tự b, c, d. Xem data/v4/p1.log và p1-inspect.jpg.

| Mẫu | V3 đầu (s) | Mới (s) | Lại (s) | Video (s) | Cảnh | Đỉnh Node mới / lại (MiB) |
| --- | --- | --- | --- | --- | --- | --- |
| A | 39,83 | 20,23 | 1,57 | 19,79 | 8 | 607 / 164 |
| B | 124,12 | 47,60 | 3,27 | 70,96 | 25 | 594 / 178 |
| C | 26,31 | 16,29 | 1,21 | 20,96 | 7 | 616 / 165 |
| D | 408,42 | 134,18 | 8,35 | 201,38 | 67 | 747 / 244 |
