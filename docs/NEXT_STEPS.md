# Điểm tiếp tục sau khi tích hợp Việt 2D V2

Đã hoàn thành các bước trong [INTEGRATE_CODEX.md](../packs/viet-v2/INTEGRATE_CODEX.md). Thư viện đang dùng phiên bản `viet-v2-7744b8001ad2`. Các mốc mã nguồn đến `2d7d7ea` đã được đẩy và đối chiếu với `origin/main`. Xem [PROGRESS.md](PROGRESS.md) để tìm thay đổi theo chức năng.

## Mở kết quả

- Từ `start.bat`, mở **Dự án** và chọn **Một ngày ở làng · Việt 2D V2** nếu đang dùng dữ liệu của máy thử. Bản trong ứng dụng là 960×540, 20 cảnh.
- Phim 720p nằm trong `data/samples/v2-village/film.mp4` và `data/samples/v2-vertical/film.mp4`. Mở `storyboard.jpg` cạnh mỗi phim để xem khung có mốc thời gian.
- Khi dùng bản sao mới từ Git, chạy `setup.bat`, `node viet-smoke.js`, `node viet-smoke.js --vertical` và `node tests/qa-v2.js`. Các bản xuất và SQLite không lưu trong Git.

## Khi cần thay đổi

Đọc [kiến trúc](ARCHITECTURE.md) và module liên quan trong `lib/v2/`. Giữ nguyên gói nguồn. Với thay đổi hình ảnh hoặc thời gian, cập nhật phiên bản khóa clip trong `lib/render.js`. Chạy lại [các bài kiểm tra](TESTING.md) và xem khung hình thực. Ngữ nghĩa cảnh và hướng sơ đồ phụ thuộc cách viết lời dẫn. Chưa thử giới hạn phim 30 phút hoặc dịch vụ trả phí.
