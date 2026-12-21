# Khắc phục sự cố

- Lệnh node không tồn tại hoặc thiếu node:sqlite. Cài Node.js 24 LTS và mở lại PowerShell. Dùng npm.cmd nếu PowerShell chặn npm.ps1.
- Thiếu giọng, lỗi WASM hoặc không tải được canvas. Dừng server, chạy lại .\setup.bat trên máy có mạng. Kiểm tra .\doctor.bat và khoảng trống ổ đĩa.
- Không tìm thấy FFmpeg. Thêm thư mục bin chứa cả ffmpeg.exe và ffprobe.exe vào PATH của người dùng, mở terminal mới và chạy .\doctor.bat. Cần encoder libx264 và aac.
- Trình duyệt không mở. Vào http://127.0.0.1:4173. Tên máy localhost khác Host được cho phép. Khi cần đổi cổng, dừng server trước.
- Không có lời kể. Kiểm tra ô Giọng đọc, nút Nghe thử và âm lượng trình duyệt. Văn bản không dấu nên đặt ngôn ngữ thủ công. Nếu máy thiếu Segoe UI Emoji có thể không thấy một số đạo cụ.
- Dựng bị dừng. Kiểm tra data/render.log, dung lượng và tiến trình đang chạy. Khởi động lại để tiếp tục tác vụ dở hoặc chọn Dựng lại. Cache lỗi có thể xóa trong dự án khi tác vụ dừng. Xóa dự án sẽ xóa cả bản xuất, hãy tải video cần giữ trước.
- Ollama không phản hồi. Kiểm tra daemon trên cổng 11434, tên model đã cài và tài nguyên máy. Chọn Local để tiếp tục. OpenAI cần giá, ngày, hạn mức và quyền riêng mỗi job. Không đưa khóa vào báo cáo lỗi.
