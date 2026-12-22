# Mây Studio · tiếp tục từ V3

Ưu tiên P3 G01 dọc 1080p, căn lời theo bản hình chung và giao diện nhiều bản. Tiếp tục các họ chuyển động và sơ đồ V4.6–7, V5–8 và P1–14.

Đối chiếu [các cổng chưa đạt](QA_REPORT.md), trạng thái Git và data/v4/git.jsonl trước khi tiếp tục. Bản yêu cầu, 150 tiêu đề và hai kịch bản 001 ở data/v4, chỉ dùng cục bộ. Chạy node --test tests/*.test.js, node build.js, node doctor.js và node tests/isolated-browser.js cho hồi quy. Mỗi chức năng lớn cần minh chứng thực tế rồi commit và push origin/main.
