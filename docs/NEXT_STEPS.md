# Mây Studio 8.0 · bàn giao

Ứng dụng trên main, mã đã kiểm f782cf3. Đối chiếu [tiêu chí và đường dẫn phim](ACCEPTANCE.md), [ma trận](ASSET_COVERAGE.md) và [các lệnh thử](TESTING.md). Bản đo, video và bộ đăng lưu riêng ngoài Git. Phiếu SHA sau khi đẩy ở data/v4/git.jsonl, checkpoint cục bộ ở data/v4/checkpoint.json.

1. Để xem kết quả, mở data/v4/index.html bằng Chrome. Tệp gốc, nguồn và bản tiếng Anh 001 ở cùng thư mục. Dùng [hướng dẫn](../README.md) hoặc [sản xuất theo lô](PRODUCTION.md) khi nhập nội dung mới. Danh sách chỉ có tiêu đề chờ lời kể.
2. Khi bàn giao, bản mới chạy riêng trên 4180 trong data/v4/studio-8/data. Chính sách máy chặn dừng máy chủ trước ở 4173. Không chạy hai máy chủ trên cùng dữ liệu. Sau khi phiên cũ đóng, start.bat từ thư mục gốc chạy bản hiện tại trên kho gốc. Phiên thử không tự nhập dự án vào kho gốc.
3. Trước khi phát hành, rà quyền gói V2, lời dịch và các hình định tính. Không kích hoạt dịch vụ trả phí nếu chưa có đồng ý riêng. Máy này dùng CPU. Nếu thay driver, kiểm lại bằng node doctor.js. Nếu sửa bộ dựng, chạy node --test tests/*.test.js, node build.js, node tests/coverage.js 1 150 và kiểm lại các phim ảnh hưởng.
