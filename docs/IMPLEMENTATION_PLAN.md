# Kế hoạch
M0 Kiểm tra máy và chuẩn bị fixture. M1–2 dựng rig, cảnh, đạo cụ và kiểm tra ảnh.
M3 phân tích song ngữ và kiểm soát chi phí. M4 ghép giọng và xác minh MP4.
M5–6 kết nối UI với hàng đợi lưu bền, kiểm tra phục hồi và cache.
M7 xuất bốn mẫu, kiểm tra trên trình duyệt, ghi kết quả và giới hạn.

## Mở rộng Việt 2D V2 đã hoàn thành

Giữ bộ dựng ban đầu. Thêm phiên bản thư viện có kiểm tra SHA-256, danh tính cố định theo loạt phim, khớp và chuyển động, mặt và bàn tay, bối cảnh đa lớp, sơ đồ và phân cảnh theo lời kể. Đã xuất phim ngang và đoạn dọc, thử cả hai bộ dựng trên hàng đợi chung. Xem [nhật ký](PROGRESS.md) và [kiểm chứng](TESTING.md).

## V3 · Video kiến thức

M0 đã xác minh main và upstream tại bd8d906. Mẫu data/samples/v2-village-piper/film.mp4 có 1.567 khung 1280×720, H.264/AAC, 65,29 s. Khung đối chiếu data/v3-baseline.jpg và trích âm data/v3-male.wav. Các điểm cần cải thiện gồm phân nhiều giọng mặc định, cắt theo câu, ao luôn cắt lớp, 4 vị trí diễn viên, thiếu mưa trên lá, so sánh, kiểm tra bố cục và tự sửa theo cảnh.

1. M1 tách thuyết minh cố định, chuẩn hóa âm thanh và giữ chế độ hội thoại.
2. M2 gắn ý minh họa với nguồn, địa điểm, sự kiện và storyboard.
3. M3 đặt diễn viên và đạo cụ, kiểm tra hình ngang và dọc.
4. M4 dựng đối tượng và sơ đồ từ V2 cùng hình bổ sung theo mẫu.
5. M5 kiểm tra, sửa lỗi cục bộ, đo thời gian, kiểm tra queue và cache.
6. M6 xuất các phim A–D và thử dài hơn, kiểm chứng hình, tiếng, giao diện, tài liệu và đồng bộ.
