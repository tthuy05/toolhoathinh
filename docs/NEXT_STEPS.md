# Checkpoint V3

M0 đến M6 đã hoàn tất và đã dựng thử các mẫu. Kết quả, giới hạn và lệnh tái lập trong [QA_V3.md](QA_V3.md). Thư mục data không đi theo Git.

- Mở `start.bat` để dùng ứng dụng. Phiên kiểm thử V3 hiện tại dùng cổng 4174. Máy chưa cài thư viện chạy `setup.bat` trước.
- Kiểm tra nhanh bằng `node build.js`, `node --test tests/*.test.js` và `node tests/qa-knowledge.js` nếu đã có sáu tệp.
- Để dựng lại từ đầu, xem [các lệnh mẫu](../README.md). Tên thư mục đầu ra nằm trong bảng benchmark. Dùng cổng đang chạy khi thử trình duyệt.
- Khi mở rộng sau này, ưu tiên phân biệt đại từ, hỗ trợ nhiều vật cầm cùng lúc và tăng số minh họa cho câu hỏi trừu tượng. Chưa thử tới giới hạn 30 phút.
