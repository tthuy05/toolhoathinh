# Quyết định triển khai

- Node 24, SQLite tích hợp, Express, Zod và ES module thuần dùng chung một runtime. Máy ban đầu không có Python và Godot. Skia CPU cho phép dựng không cần cửa sổ đồ họa hay model ngoài. Chi phí là phải tự viết chuyển động, tương tác và bố cục.
- eSpeak NG WASM đóng gói dữ liệu Việt và Anh trong npm, chạy offline. Giọng còn cơ học. Có thể thay nhà cung cấp ở lib/audio.js nếu có giọng khác phù hợp.
- Giữ bản xuất MP4, không lưu hàng nghìn ảnh PNG. Một worker và cache riêng dự án giúp giới hạn RAM và tránh dùng nhầm dữ liệu. Preview dùng ảnh thật và video đã xuất.
- OpenAI chỉ được gọi ở bước phân cảnh có quyền. Không dùng khóa thật trong kiểm thử. Máy chủ không tự nạp .env.
- Dự án nằm trong OneDrive. Không đưa nội dung cá nhân vào Git. Chưa thực hiện gửi mã ra remote.
