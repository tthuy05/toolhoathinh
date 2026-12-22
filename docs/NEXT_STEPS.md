# Mây Studio · tiếp tục từ V3

V4.1 DOING. Nối palette và rig trong lib/v2/pack.js vào cấu hình phong cách, vẽ bộ so sánh nhiều cỡ. Sau đó V4.2 kiểm nhân vật và vật cầm theo nhịp. Giữ git sạch cho packs/viet-v2.

Đối chiếu [các cổng chưa đạt](QA_REPORT.md), trạng thái Git và data/v4/git.jsonl trước khi tiếp tục. Bản yêu cầu, 150 tiêu đề và hai kịch bản 001 ở data/v4, chỉ dùng cục bộ. Chạy node --test tests/*.test.js, node build.js, node doctor.js và node tests/isolated-browser.js cho hồi quy. Mỗi chức năng lớn cần minh chứng thực tế rồi commit và push origin/main.
