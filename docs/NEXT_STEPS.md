# Mây Studio · tiếp tục từ V3

V5.5 tách độ phủ lời và hình, kiểm tra sự kiện từ video giải mã, báo cáo chi tiết và hồ sơ chất lượng. Sau đó tiếp tục V6–V8, P6–P14.

Đối chiếu [các cổng chưa đạt](QA_REPORT.md), trạng thái Git và data/v4/git.jsonl trước khi tiếp tục. Bản yêu cầu, 150 tiêu đề và hai kịch bản 001 ở data/v4, chỉ dùng cục bộ. Chạy node --test tests/*.test.js, node build.js, node doctor.js và node tests/isolated-browser.js cho hồi quy. Mỗi chức năng lớn cần minh chứng thực tế rồi commit và push origin/main.
