# Mây Studio · Auto 2D Animation Studio

Tạo phim minh họa từ kịch bản tiếng Việt hoặc tiếng Anh trên Windows. Ứng dụng chạy trên máy, dùng CPU và mở trong trình duyệt.

## Bắt đầu

Máy thử dùng Windows, Node.js 24.20.0 kèm npm, FFmpeg và ffprobe 9.0.2 có libx264 và AAC trong PATH. Cài Node.js 24 LTS và FFmpeg nếu thiếu. Không cần Python, Godot, GPU hay tài khoản dịch vụ.

Trong PowerShell tại thư mục dự án, chạy lần lượt

~~~powershell
.\setup.bat
.\doctor.bat
.\start.bat
~~~

Lần đầu cần mạng để npm cài gói theo package-lock.json. Những lần sau chỉ cần nhấp đúp start.bat. Máy đã cài xong có thể dùng ngay. Mở [Mây Studio](http://127.0.0.1:4173) nếu trình duyệt chưa tự mở. Để đổi cổng, đặt $env:STUDIO_PORT='4180' trước khi chạy. Chỉ chạy một máy chủ cho cùng thư mục data. Ctrl+C ở cửa sổ chạy máy chủ để dừng. Đóng tab vẫn tiếp tục dựng.

## Dựng video đầu tiên

1. Chọn **Tạo video**, chọn mẫu **Ông và An** hoặc nhập TXT, MD, DOCX. Dán văn bản trực tiếp cũng được. Nên ghi rõ tên người nói và dùng dấu ngoặc kép cho lời thoại nhiều câu.
2. Chọn 540p để thử nhanh, 720p hoặc 1080p để xuất. Mặc định ngang 16:9, 24 fps. Đánh dấu **Dọc 9:16** nếu cần. Bấm **Tạo video**.
3. Xem video tại **Dự án** và tải MP4, SRT, JSON. Chọn một cảnh, đổi hành động, giọng, đạo cụ hoặc máy quay rồi bấm **Lưu và dựng bản mới**. Phần Nhân vật dùng dáng và mã ngoại hình để giữ nhận dạng. Dùng nút lên xuống để đổi thứ tự.
4. Các bản xuất đã kiểm tra được lưu ở `data/<mã dự án>/<số bản>/film.mp4`. Cùng thư mục có film.srt, storyboard.json, timeline.json và ảnh từng cảnh. Không sửa trực tiếp trong cache. Sửa kịch bản sẽ lập lại phân cảnh bằng quy tắc. Nhập storyboard.json từ ứng dụng để phục hồi lựa chọn cảnh trên cùng phiên bản. Ảnh người dùng cần còn trong thư viện.
5. Trong Thư viện có thể nhập PNG hoặc ZIP chứa manifest.json dạng `{"images":["anh.png"]}` cùng các tệp được liệt kê. Đây là ảnh minh họa tĩnh. Chọn mã ảnh trong mục giọng kể và hình ảnh. Giới hạn tệp 6 MB, mỗi cạnh ảnh 3.000 px. Chỉ nhập nội dung bạn có quyền sử dụng.

Ví dụ

> Lan bước ra sân và mỉm cười.  
> Lan: “Chào Minh! Bạn đang đọc gì vậy?”  
> Minh: “Mình đang đọc truyện.”  
> Minh đưa quyển sách cho Lan.

## Chế độ và dữ liệu

- Local là mặc định. Giọng eSpeak NG đã đi kèm gói cài. Không gửi nội dung ra dịch vụ ở chế độ này. Thử giọng trước, chọn ngôn ngữ rõ ràng nếu văn bản không dấu.
- Ollama là tùy chọn. Dùng model đã cài cục bộ trên 127.0.0.1:11434. Nếu lỗi, ứng dụng dùng quy tắc.
- OpenAI mặc định tắt. Backend chỉ đọc OPENAI_API_KEY từ môi trường lúc chạy. Không điền khóa vào mã, kịch bản hoặc file dự án. Để dùng, bật quyền trong Cài đặt, chọn Hybrid hoặc OpenAI, nhập model, giá trên một triệu token, ngày giá, ngân sách USD và giới hạn lượt, token rồi cho phép riêng lần dựng. Hybrid chỉ gửi cảnh có độ tin cậy thấp. OpenAI gửi từng cảnh để chọn chỉ dẫn minh họa. Chi phí hiển thị là ước tính. Tắt quyền sẽ chặn lượt mới, lượt đã gửi có thể tính phí. Dựng lại dùng phân cảnh hiện có, không tự gọi trả phí. Không hỗ trợ cloud TTS, ảnh hoặc video.
- Dữ liệu dự án, bản nháp trình duyệt và SQLite lưu cục bộ dưới dạng đọc được. Thư mục làm việc này nằm trong OneDrive. Windows có thể đồng bộ các tệp theo cấu hình của bạn. Với kịch bản riêng tư, đặt cả thư mục ứng dụng ngoài vùng đồng bộ trước khi dùng. Chỉ dùng trên máy cá nhân tin cậy, tránh chia sẻ cổng qua proxy.
- Giới hạn 30.000 ký tự, 400 cảnh, 50 nhân vật, tối đa hai nhân vật hiện cùng cảnh, 30 phút đầu ra, một tác vụ dựng tại một thời điểm. Chưa kiểm chứng sát ngưỡng 30 phút. Quy tắc có thể nhận nhầm vai và chọn một động tác chính khi câu có nhiều hành động. Giọng tổng hợp có âm sắc máy. Khớp miệng theo biên độ, không theo âm vị.

Xem [kiểm thử](docs/TESTING.md), [khắc phục sự cố](docs/TROUBLESHOOTING.md), [tài nguyên](docs/ASSET_LICENSES.md) và [kiến trúc](docs/ARCHITECTURE.md).
