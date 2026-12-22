# Mây Studio · tiếp tục từ V3

V4.3 DOING. Mở rộng lib/science với catalog song ngữ, dựng tất cả hình theo nhóm và so sánh ở kích thước nhỏ. V4.4 kiểm rig, pivot, SVG, cache và cảnh thiếu hình. Dùng node tests/film.js fixtures/knowledge/continuity.txt ten-moi để kiểm tra hồi quy.

Đối chiếu [các cổng chưa đạt](QA_REPORT.md), trạng thái Git và data/v4/git.jsonl trước khi tiếp tục. Bản yêu cầu, 150 tiêu đề và hai kịch bản 001 ở data/v4, chỉ dùng cục bộ. Chạy node --test tests/*.test.js, node build.js, node doctor.js và node tests/isolated-browser.js cho hồi quy. Mỗi chức năng lớn cần minh chứng thực tế rồi commit và push origin/main.
