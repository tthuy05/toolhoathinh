# Mây Studio · tiếp tục từ V3

G05 ruộng lúa, G06 nước ngầm rồi G07–10, G12, G14–15, P4/P5 và các cổng V5–8. Chưa đạt toàn bộ nghiệm thu.

Đối chiếu [các cổng chưa đạt](QA_REPORT.md), trạng thái Git và data/v4/git.jsonl trước khi tiếp tục. Bản yêu cầu, 150 tiêu đề và hai kịch bản 001 ở data/v4, chỉ dùng cục bộ. Chạy node --test tests/*.test.js, node build.js, node doctor.js và node tests/isolated-browser.js cho hồi quy. Mỗi chức năng lớn cần minh chứng thực tế rồi commit và push origin/main.
