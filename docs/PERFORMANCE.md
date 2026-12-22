# Hiệu năng

R0 dùng [số đo V3](QA_V3.md) để đối chiếu. Windows i5-12500H, 16 GiB RAM, RTX 3050 Laptop 4 GiB, driver 537.70. FFmpeg/FFprobe 9.0.2. Chưa kiểm NVENC bằng mã hóa thật. Đường mặc định là CPU. Chrome với kho dự án trống ở R0, mẫu A, 8 cảnh đều trượt cache, tới cảnh cuối mất 43,651 s trước khi ghép và kiểm cuối.

Mục tiêu so sánh trên cùng máy, 720p24, cùng mẫu, đo thời gian toàn bộ cả ghép và kiểm. A mới không quá 48 s (mốc 39,83 s cộng khoảng 20% cho kiểm tra hình), B không quá 149 s (mốc 124,12 s). Khi chỉ đổi một cảnh, cần giữ cache các cảnh độc lập. Đo riêng với giọng mới, kích thước và hướng khung khác. Không dùng lần ghép DEBCA có 103/113 lượt trúng làm mốc dựng mới. Dùng thư mục mới cho bài 3–5 phút.
