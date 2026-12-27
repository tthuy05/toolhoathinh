# Mây Studio 8.1 · sau nghiệm thu

Mốc 8.0 đã kiểm f782cf3. Xem [cập nhật sau nghiệm thu](PROGRESS.md). Đối chiếu [tiêu chí và đường dẫn phim](ACCEPTANCE.md), [ma trận](ASSET_COVERAGE.md) và [các lệnh thử](TESTING.md). Bản đo, video và bộ đăng lưu riêng ngoài Git. Phiếu SHA sau khi đẩy ở data/v4/git.jsonl, checkpoint cục bộ ở data/v4/checkpoint.json.

1. Để kiểm tra kịch bản trước khi xuất, bấm Xem phân cảnh, nhảy đến cảnh cần kiểm rồi chọn Sửa lời. Chạy node tests/isolated-browser.js storyboard-browser để thử lại đến lúc xuất MP4. Hai phim mới 8.1 nằm trong data/v4/studio-81/vi và data/v4/studio-81/en. Để xem bộ phim nghiệm thu 8.0, mở data/v4/index.html bằng Chrome. Tệp gốc, nguồn và bản tiếng Anh 001 ở cùng thư mục. Dùng [hướng dẫn](../README.md) hoặc [sản xuất theo lô](PRODUCTION.md) khi nhập nội dung mới. Danh sách chỉ có tiêu đề chờ lời kể.
2. Mở start.bat từ thư mục gốc. Từ 8.1 có thể đóng máy chủ nhàn rỗi trong Cài đặt. Hai phiên 8.0 đã đóng. Mẫu thử trong data/v4/studio-8/data vẫn ở kho riêng. Kiểm lại việc tách kho bằng node tests/desktop-browser.js.
3. Trước khi phát hành, rà quyền gói V2, lời dịch và các hình định tính. Không kích hoạt dịch vụ trả phí nếu chưa có đồng ý riêng. Máy này dùng CPU. Nếu thay driver, kiểm lại bằng node doctor.js. Nếu sửa bộ dựng, chạy node --test tests/*.test.js, node build.js, node tests/coverage.js 1 150 và kiểm lại các phim ảnh hưởng.
