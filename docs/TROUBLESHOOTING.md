# Khắc phục sự cố

- Nếu thiếu giọng hoặc sai mã kiểm tra, chạy `npm.cmd run voices:install` từ thư mục dự án khi máy có mạng, sau đó tải lại trang. Bộ cài kiểm tra cả cấu hình và trọng số trong `data/voices`. Không cần tài khoản. Nếu muốn dùng eSpeak, chọn bộ đọc cơ bản và bỏ lựa chọn Piper cố định của vai hoặc cảnh.
- Nếu một vai phát giọng khác với dự kiến, xem **Giọng đọc** ở cảnh trước, sau đó xem **Giọng cố định** của vai và **Bộ đọc tiếng Việt**. Cảnh lời dẫn dùng giọng kể.
- Nếu **Kiểm tra khẩu hình** báo thiếu dữ liệu, bản xuất có thể được dựng trước khi hỗ trợ âm vị hoặc đang tắt giọng. Chọn V2, bật giọng đọc và lưu một bản mới. Nhập lời thoại dạng `An: “Cháu chào ông!”` để gắn lời với người nói.

- Nếu thấy “Sai checksum”, so sánh tệp được báo lỗi với bản gốc trong Viet_2D_Asset_Library_V2.zip. Giữ nguyên tên, cấu trúc và xuống dòng trong packs/viet-v2. Chạy lại `npm.cmd run build` sau khi khôi phục tệp. Tránh tự cập nhật mã băm để bỏ qua lỗi.
- Nếu giao diện mở một bản nháp cũ, chọn **Làng quê Việt · V2** hoặc mẫu **Một ngày ở làng · V2**. Muốn tiếp tục một loạt phim, chọn **Nhân bản** ở tập trước và giữ tên vai.
- Khi thiếu mũi tên trên sơ đồ, kiểm tra **Sơ đồ** có đang tắt và câu dẫn có nêu hướng hay chưa. Với câu phức tạp, tách mỗi hướng chuyển động thành một câu riêng.

- Lệnh node không tồn tại hoặc thiếu node:sqlite. Cài Node.js 24 LTS và mở lại PowerShell. Dùng npm.cmd nếu PowerShell chặn npm.ps1.
- Thiếu giọng, lỗi WASM hoặc không tải được canvas. Dừng server, chạy lại .\setup.bat trên máy có mạng. Kiểm tra .\doctor.bat và khoảng trống ổ đĩa.
- Không tìm thấy FFmpeg. Thêm thư mục bin chứa cả ffmpeg.exe và ffprobe.exe vào PATH của người dùng, mở terminal mới và chạy .\doctor.bat. Cần encoder libx264 và aac.
- Trình duyệt không mở. Vào http://127.0.0.1:4173. Tên máy localhost khác Host được cho phép. Khi cần đổi cổng, dừng server trước.
- Không có lời kể. Kiểm tra ô Giọng đọc, nút Nghe thử và âm lượng trình duyệt. Văn bản không dấu nên đặt ngôn ngữ thủ công. Nếu máy thiếu Segoe UI Emoji có thể không thấy một số đạo cụ.
- Dựng bị dừng. Kiểm tra data/render.log, dung lượng và tiến trình đang chạy. Khởi động lại để tiếp tục tác vụ dở hoặc chọn Dựng lại. Cache lỗi có thể xóa trong dự án khi tác vụ dừng. Xóa dự án sẽ xóa cả bản xuất, hãy tải video cần giữ trước.
- Ollama không phản hồi. Kiểm tra daemon trên cổng 11434, tên model đã cài và tài nguyên máy. Chọn Local để tiếp tục. OpenAI cần giá, ngày, hạn mức và quyền riêng mỗi job. Không đưa khóa vào báo cáo lỗi.
