# Tiếp tục công việc

Chạy .\doctor.bat, npm.cmd test, node tests/restart.js và node smoke.js. Khi server chạy ở 4173, chạy node tests/browser.js bằng Chrome. Xem TESTING.md cho số liệu. Không chạy hai server cùng thư mục dữ liệu.

Phần mở rộng còn lại nếu cần vượt phạm vi đã thử

- lib/plan.js và lib/render.js đang ưu tiên một động tác chính và tối đa hai vai. Bổ sung phân rã câu phức và lịch diễn nhiều vai trước khi thêm cảnh đám đông.
- lib/art.js dùng hình vẽ theo công thức, một số đạo cụ là glyph hệ thống. Cần thêm động tác chuyên biệt cho thao tác phức tạp. Ảnh người dùng chỉ là lớp tĩnh.
- lib/audio.js dùng eSpeak NG. Có thể bổ sung nhà cung cấp giọng tự nhiên hơn khi có model với điều kiện sử dụng phù hợp.
- lib/provider.js đã có kiểm thử giả. Chỉ kiểm chứng provider trả phí thực với quyền và hạn mức cụ thể.
- Máy thử có data/samples và dự án mẫu Lớp học của Minh. Khi giao source sang máy khác, chạy lại setup và smoke để tạo mẫu.
