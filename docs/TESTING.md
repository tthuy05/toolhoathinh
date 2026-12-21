# Kiểm chứng trên Windows

Môi trường thử ngày 21/12/2026 dùng Intel Core i5-12500H, Node 24.20.0, FFmpeg/ffprobe 9.0.2, Skia CPU và eSpeak NG WASM. Không dùng khóa API thật. Số đo phụ thuộc tải máy, không phải cam kết tốc độ.

| Lệnh | Kết quả |
|---|---|
| .\setup.bat | npm ci cài theo lock, build manifest và doctor thành công |
| .\doctor.bat | Đọc được giọng Việt và Anh, H.264/AAC, CPU và đĩa |
| .\start.bat | Kiểm tra HTTP thành công với STUDIO_NO_BROWSER=1. Chrome được mở riêng bằng Playwright |
| npm.cmd run build | Kiểm tra cú pháp các module, phân tích fixture và tạo data/manifest.json. Web dùng module trực tiếp |
| npm.cmd test | 14/14 gồm giọng thật, 30 fps, kiểm tra không gọi fetch khi Local, model giả, budget, thu hồi quyền, DOCX, ZIP traversal, timing và cache |
| node tests/restart.js | Dừng server thử ở cảnh hai rồi khởi động lại, dùng lại cảnh một. Hủy và chặn origin lạ thành công. Dùng cổng 4187 |
| node tests/browser.js | Cần Chrome và server cổng 4173. Tạo dự án Lớp học của Minh, phát video thật, đổi camera, tái dùng 4/5 cảnh. Kiểm tra chiều rộng 390 px. Tạo dự án mới mỗi lần chạy |
| node smoke.js | Bốn MP4 thực tế, giải mã bằng FFmpeg và kiểm tra ffprobe. Xem data/samples theo tên tệp đầu vào |
| node tests/long.js | 42 cảnh lặp, 960×540, 3.430 khung, 142,92 giây, nhạc bật, dùng lại 35 cảnh. Thời gian 23,07 giây ở lần thử đầu |

## Đo bốn mẫu

Tất cả dùng 24 fps, H.264 yuv420p, AAC. Thời gian từ lần dựng không tái dùng clip, trước lần chỉnh cuối vị trí người dẫn và độ sáng chuyển cảnh. Xem data/qa.log và data/last.log ở máy thử.

| Mẫu | Kích thước | Số khung | Thời lượng | Dựng |
|---|---|---:|---:|---:|
| vietnamese_rural_story | 1280×720 | 490 | 20,42 s | 12,83 s |
| modern_dialogue | 720×1280 | 292 | 12,17 s | 8,53 s |
| english_story | 1920×1080 | 214 | 8,92 s | 10,32 s |
| educational_short | 1280×720 | 240 | 10,00 s | 7,27 s |

Dựng riêng một mẫu bằng `node smoke.js modern_dialogue 720`. Có thể xem video trong data/samples/modern_dialogue/film.mp4. Muốn xác minh lại, chạy `ffprobe -v error -show_streams -show_format data/samples/modern_dialogue/film.mp4`.

Đã xem khung trích từ cả bốn video. Kiểm tra cận mặt An, động tác đưa sách, hai nhân vật ngồi, lời thoại trong lớp, cảnh công viên, chữ trên bảng và phụ đề. Sửa vị trí sách khi zoom, động tác ngồi sau gật đầu, người dẫn che chữ và thanh cuộn ngang trên màn hình nhỏ. Nghe đoạn tiếng Việt từ giây 8,6. Giọng có âm sắc tổng hợp rõ. Ảnh kiểm tra nằm trong data/create.png, data/result.png, data/lesson.jpg, data/park.jpg, data/class.jpg và data/story.jpg. Một số ảnh là từ bước kiểm tra trước lần chỉnh cuối.

Không thử API trả phí hoặc daemon Ollama thật. Các kiểm tra provider dùng phản hồi giả và kiểm tra số lượt. Chưa đo giới hạn 30 phút, tải nhiều máy, hay kiểm tra mọi tổ hợp động tác và bối cảnh.
