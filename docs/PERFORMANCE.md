# Hiệu năng

R0 dùng [số đo V3](QA_V3.md) để đối chiếu. Windows i5-12500H, 16 GiB RAM, RTX 3050 Laptop 4 GiB, driver 537.70. FFmpeg/FFprobe 9.0.2. Chưa kiểm NVENC bằng mã hóa thật. Đường mặc định là CPU. Chrome với kho dự án trống ở R0, mẫu A, 8 cảnh đều trượt cache, tới cảnh cuối mất 43,651 s trước khi ghép và kiểm cuối.

Mục tiêu so sánh trên cùng máy, 720p24, cùng mẫu, đo thời gian toàn bộ cả ghép và kiểm. A mới không quá 48 s (mốc 39,83 s cộng khoảng 20% cho kiểm tra hình), B không quá 149 s (mốc 124,12 s). Khi chỉ đổi một cảnh, cần giữ cache các cảnh độc lập. Đo riêng với giọng mới, kích thước và hướng khung khác. Không dùng lần ghép DEBCA có 103/113 lượt trúng làm mốc dựng mới. Dùng thư mục mới cho bài 3–5 phút.

## Phim dài · CPU 720p24, H.264/AAC, Quang Huy

Cùng máy, mỗi bài dùng thư mục cache riêng trống trước lần đầu, xuất ra thư mục mới khi chạy lại. Thời gian đo bằng performance.now từ lúc lập cảnh tới khi có báo cáo sau giải mã. RSS là đỉnh của tiến trình Node, không bao gồm FFmpeg/Piper. Hai bài có lúc chạy song song công việc kiểm thử nên không xem là benchmark máy rảnh.

| Bài | Dài | Mới | Dựng lại | RSS MiB mới / lại | Hit video và giọng khi dựng lại |
| --- | --- | --- | --- | --- | --- |
| P4 · 126 | 98,625 s | 80,54 s | 7,56 s | 487 / 209 | 27/27 |
| P5 · 124 | 191,917 s | 154,04 s | 13,12 s | 527 / 234 | 52/52 |

Dùng node tests/film.js fixtures/knowledge/rain-journey.txt p5-cold2 720 wide journey02 124 với tên mới, rồi p5-warm2 cùng cache, tương tự water-garden.txt với p4-cold2, p4-warm2, garden02 và 126. Chạy node tests/check-long.js p4-cold2 p4-warm2 p5-cold2 p5-warm2. Kết quả đã kiểm ở data/v4/p4-cold, p4-warm, p5-cold và p5-warm. Mỗi cặp trùng SHA-256 MP4, không gọi fetch. Từng lần cold có 0 hit giọng, 0 hit cảnh và không dùng lại bản ghép.
