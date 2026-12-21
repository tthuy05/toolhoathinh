# Kiểm chứng trên Windows

Môi trường thử ngày 21/12/2026 dùng Intel Core i5-12500H, Node 24.20.0, FFmpeg/ffprobe 9.0.2, Skia CPU và eSpeak NG WASM. Không dùng khóa API thật. Số đo phụ thuộc tải máy, không phải cam kết tốc độ.

## Việt 2D V2

Chạy từ thư mục dự án sau khi thiết lập. Chạy hai lệnh restart lần lượt vì chúng dùng chung cổng 4187. Kiểm thử Chrome dùng cổng 4193 và cơ sở dữ liệu tạm.

~~~powershell
npm.cmd run build
npm.cmd test
node tests/restart.js --viet
node tests/restart.js
npm.cmd run test:v2-ui
node viet-smoke.js
node viet-smoke.js --vertical
node tests/qa-v2.js
~~~

- Đã chạy `tools/validate_pack.py` từ thư mục `packs/viet-v2`. Build Node kiểm tra 1.467 tệp, 5.300.540 byte và 926 lớp khớp. Lần kiểm tra gói ghi nhận 1,146 giây. Không cần Python để chạy ứng dụng.
- 29/29 bài kiểm thử tự động đạt. So 60 tư thế nghỉ với hình mẫu ở kích thước 200×200. Sai khác tuyệt đối trung bình lớn nhất theo kênh xấp xỉ 0,000119 trên thang 0–255. Kiểm tra khớp, lật cả vị trí tay, bước chân, chuyển sách, biểu cảm khi ngừng nói, 30 bố cục, chú thích và ánh xạ mã cũ.
- Chrome xem thư viện, dựng và phát MP4, đổi góc một cảnh, tái dùng 1/2 clip và tải bốn loại tệp. Thử giọng miền Trung cho An, nhân bản tập không có An, xuất và nhập lại storyboard của tập này, nhân bản tập có An trở lại. Đúng mã nhân vật và giọng. Máy chủ chính cũng phát được dự án cũ 5 cảnh và dự án V2 20 cảnh.
- Xếp hàng hai phong cách, kiểm tra ảnh JPEG xem trước, ngắt máy chủ ở cảnh thứ hai, mở lại và chờ cả hai hoàn tất. Cả hai thứ tự đều dùng lại clip đầu tiên. Đã thử hủy và chặn Origin lạ.
- Kiểm thử Local chặn và đếm `fetch` tới dịch vụ ngoài, kể cả khi có khóa giả. Hai lần dựng mẫu đều ghi nhận 0 lượt. Không sử dụng API trả phí.

### Số đo từ MP4

| Mẫu | Cảnh | Khung | Thời lượng | Dựng, 0 clip dùng lại | Chuẩn bị hình | Dựng lại | MP4 |
|---|---:|---:|---:|---:|---:|---:|---:|
| v2-village 1280×720 | 20 | 1.828 | 76,17 s | 122,505 s | 1,539 s, 10 lần nạp bố cục | 7,963 s, 20/20 clip | 74.253.031 byte |
| v2-vertical 720×1280 | 9 | 839 | 34,96 s | 49,177 s | 0,960 s, 4 lần nạp bố cục | 4,850 s, 9/9 clip | 20.874.790 byte |

Cả hai dùng H.264 yuv420p, 24 fps và AAC. Bản dọc dùng một phần kịch bản, với bố cục 9:16 riêng. Thời gian chuẩn bị hình nằm trong thời gian dựng, gồm nạp lớp, chuẩn bị khớp và bố trí nhân vật. Khi dùng lại toàn bộ clip, không cần nạp các lớp. Lần không dùng lại clip vẫn có thể dùng giọng đã tổng hợp. Tổng dung lượng thư mục tại thời điểm đo lần đầu lần lượt là 236.510.831 và 67.914.103 byte, gồm cả tệp trung gian và cache từ các lần thử trước. Xem `report.json` và `cache-report.json` trong từng thư mục mẫu. Chạy lại hai lệnh `viet-smoke.js` để đo khi đã có cache.

FFmpeg giải mã phim, kiểm tra khung đen và ffprobe xác nhận luồng. `tests/qa-v2.js` đối chiếu số khung với timeline, kiểm tra trạng thái miệng của từng vai theo dữ liệu âm thanh, trích khung đầu, giữa mỗi cảnh và khung cuối thành `storyboard.jpg`. Đã xem hai bảng khung hình, kiểm tra riêng cảnh ao cá, sách, cây, mũi tên gió và nước, điều chỉnh lề và phụ đề dọc, nghe lời thoại của An tại giây 17,2. Khẩu hình dựa trên biên độ, chưa xác định từng âm vị.

## Kiểm tra bộ dựng ban đầu trước khi tích hợp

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
