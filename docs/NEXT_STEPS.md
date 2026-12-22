# Điểm tiếp tục sau nâng cấp giọng Việt

Đã tích hợp năm giọng Piper chạy cục bộ, khẩu hình theo âm vị V2, nghe thử theo vai và trình kiểm tra từng khung. 37/37 bài kiểm thử đã đạt. Xem [hướng dẫn](../README.md), [kiến trúc](ARCHITECTURE.md) và [kết quả đo](TESTING.md).

## Mở kết quả trên máy đã dựng

- Mở **Một ngày ở làng · Việt 2D V2** trong **Dự án**. Bản 2 dùng Piper, 1280×720. Bản 1 giữ giọng cũ ở 960×540. Dưới video chọn **Kiểm tra khẩu hình** rồi **Đến lời thoại**.
- Mở `data/samples/v2-village-piper/compare.mp4` để nghe đối chiếu ngắn. Hai phim chính nằm trong `data/samples/v2-village-piper/` và `data/samples/v2-vertical-piper/`, tên `film.mp4`. Mỗi thư mục có cả phụ đề, JSON, ảnh trích từ phim và số đo âm thanh.
- Trên máy mới chạy `setup.bat` để tải mô hình và cài gói. Dùng các lệnh trong [TESTING.md](TESTING.md) để dựng lại hai mẫu. Trọng số, phim và SQLite nằm ngoài Git.

## Khi thay đổi giọng hoặc khẩu hình

Xem `lib/voice-model.js`, `lib/piper.js`, `lib/audio.js`, `lib/visemes.js` và `web/lips.js`. Khi đổi cách tổng hợp, tăng phiên bản cache tiếng nói. Khi đổi cách lấy mẫu khẩu hình, tăng phiên bản khóa hình trong `lib/render.js`. So sánh WAV và timeline, nghe lại đoạn có nhiều người, kiểm tra các khung khép môi và khoảng nghỉ trên cả hai tỷ lệ.
