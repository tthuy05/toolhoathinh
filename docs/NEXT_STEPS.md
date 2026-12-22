# Mây Studio · tiếp tục từ V3

Tạo và tải biến thể VI/EN trong giao diện, thử thiết bị nâng. Sau đó các họ chuyển động và sơ đồ còn thiếu, V5, V7–8 và ma trận nghiệm thu.

Đối chiếu [các cổng chưa đạt](QA_REPORT.md), trạng thái Git và data/v4/git.jsonl trước khi tiếp tục. Bản yêu cầu, 150 tiêu đề và hai kịch bản 001 ở data/v4, chỉ dùng cục bộ. Chạy node --test tests/*.test.js, node build.js, node doctor.js và node tests/isolated-browser.js cho hồi quy. Mỗi chức năng lớn cần minh chứng thực tế rồi commit và push origin/main.
