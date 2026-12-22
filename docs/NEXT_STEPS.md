# Mây Studio · tiếp tục từ V3

Tiếp theo kiểm giọng Piper nam VI và EN, giữ chung hình giữa hai bản G01, hoàn thiện các họ chuyển động và sơ đồ V4.6–7 khác, V5–8 và ma trận P1–14.

Đối chiếu [các cổng chưa đạt](QA_REPORT.md), trạng thái Git và data/v4/git.jsonl trước khi tiếp tục. Bản yêu cầu, 150 tiêu đề và hai kịch bản 001 ở data/v4, chỉ dùng cục bộ. Chạy node --test tests/*.test.js, node build.js, node doctor.js và node tests/isolated-browser.js cho hồi quy. Mỗi chức năng lớn cần minh chứng thực tế rồi commit và push origin/main.
