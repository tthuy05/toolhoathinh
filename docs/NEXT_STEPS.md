# Mây Studio · tiếp tục từ V3

V4.4 DOING. Kiểm định SVG và dữ liệu chuyển động của lib/science/catalog.js, tạo tài nguyên theo seed, cache an toàn, báo giới hạn khi thiếu tài nguyên. Sau đó V4.5 bố cục và V4.6 chuyển động trước khi thử G01. Kiểm lại bằng node tests/atlas.js và node tests/isolated-browser.js atlas-browser.

Đối chiếu [các cổng chưa đạt](QA_REPORT.md), trạng thái Git và data/v4/git.jsonl trước khi tiếp tục. Bản yêu cầu, 150 tiêu đề và hai kịch bản 001 ở data/v4, chỉ dùng cục bộ. Chạy node --test tests/*.test.js, node build.js, node doctor.js và node tests/isolated-browser.js cho hồi quy. Mỗi chức năng lớn cần minh chứng thực tế rồi commit và push origin/main.
