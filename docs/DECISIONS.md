# Quyết định triển khai

- Node 24, SQLite tích hợp, Express, Zod và ES module thuần dùng chung một runtime. Máy ban đầu không có Python và Godot. Skia CPU cho phép dựng không cần cửa sổ đồ họa hay model ngoài. Chi phí là phải tự viết chuyển động, tương tác và bố cục.
- Piper dùng một mô hình có 5 giọng Việt ở 22.050 Hz, chạy bằng ONNX Runtime trên CPU. eSpeak NG WASM tách âm vị đầu vào và cung cấp giọng cơ bản Việt, Anh. Mô hình tải lúc cài đặt, không tải trong lúc dựng. Giữ nguyên giọng đã chọn khi mở bản cũ. Nếu thiếu mô hình, báo cách cài hoặc chọn eSpeak.
- Dùng thời lượng do mô hình tạo cho chính lượt phát đó. Lưu cùng WAV để khi mở lại hoặc khôi phục tác vụ, hình miệng khớp với tiếng của bản đang dùng. Mỗi lần tổng hợp Piper từ đầu có thể cho nhịp hơi khác nhau.
- Giữ bản xuất MP4, không lưu hàng nghìn ảnh PNG. Một worker và cache riêng dự án giúp giới hạn RAM và tránh dùng nhầm dữ liệu. Preview dùng ảnh thật và video đã xuất.
- OpenAI chỉ được gọi ở bước phân cảnh có quyền. Không dùng khóa thật trong kiểm thử. Máy chủ không tự nạp .env.
- Dự án nằm trong OneDrive. Git theo dõi mã nguồn, thư viện và kịch bản thử. Dữ liệu người dùng, SQLite, video dựng ra và thông tin đăng nhập nằm ngoài các commit.
- V2 dùng thư mục và revision riêng. Giữ nguyên các tệp gốc, thay đổi chuyển động và sơ đồ trong mã dựng để có thể đối chiếu với bản phát hành ban đầu. Dự án cũ tiếp tục dùng lib/art.js.
