# Mây Studio · tiếp tục từ V3

G07–10, G12, G14–15. Cân dòng phụ đề tránh từ đơn cuối dòng. P4/P5, V5–8 và kiểm thực tế 150 chủ đề vẫn đang mở.

Đối chiếu [các cổng chưa đạt](QA_REPORT.md), trạng thái Git và data/v4/git.jsonl trước khi tiếp tục. Bản yêu cầu, 150 tiêu đề và hai kịch bản 001 ở data/v4, chỉ dùng cục bộ. Chạy node --test tests/*.test.js, node build.js, node doctor.js và node tests/isolated-browser.js cho hồi quy. Mỗi chức năng lớn cần minh chứng thực tế rồi commit và push origin/main.
