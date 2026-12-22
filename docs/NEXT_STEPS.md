# Mây Studio · tiếp tục từ V3

Bổ sung dấu hiệu thị giác cho tuyến dầu và giới hạn loài ở G01, kiểm tra mức tiếng, sau đó tiếp tục V6–8 và cổng P6–14.

Đối chiếu [các cổng chưa đạt](QA_REPORT.md), trạng thái Git và data/v4/git.jsonl trước khi tiếp tục. Bản yêu cầu, 150 tiêu đề và hai kịch bản 001 ở data/v4, chỉ dùng cục bộ. Chạy node --test tests/*.test.js, node build.js, node doctor.js và node tests/isolated-browser.js cho hồi quy. Mỗi chức năng lớn cần minh chứng thực tế rồi commit và push origin/main.
