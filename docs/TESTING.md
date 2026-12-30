# Kiểm chứng trên Windows

[Kiểm tra bộ kể chuyện và dựng 10 phim bằng giọng cục bộ](STORY.md#kiểm-thử)

## Bộ kiểm thử 8.0

Chạy trong PowerShell từ thư mục gốc. Các bài tạo phim cần giọng đã cài. Dùng thư mục thử tách biệt và tránh ghi tên bản dựng trùng. Trình kiểm thử trình duyệt dùng Chrome qua Playwright, mở máy chủ riêng và dừng tiến trình nó tạo. Một số phép thử tạo lại ảnh và báo cáo thử gần nhất. Riêng publish-browser kiểm thao tác sao chép thực nên thay đổi clipboard Windows.

```powershell
node build.js
node doctor.js
node asset-doctor.js
node --test tests/*.test.js
node tests/desktop-browser.js
node tests/viet-browser.js
foreach ($suite in 'browser','storyboard-browser','knowledge-browser','atlas-browser','framing-browser','source-browser','provider-browser','narration-browser','variants-browser','batch-browser','publish-browser') {
  node tests/isolated-browser.js $suite
  if ($LASTEXITCODE) { throw $suite }
}
foreach ($stage in '--tts','--shot','--mux') {
  node tests/restart.js --knowledge $stage
  if ($LASTEXITCODE) { throw $stage }
}
node tests/incremental.js
```

Trên máy thử có dữ liệu riêng, chạy thêm các lệnh sau. Tên P4 và P5 chỉ các bản đo trước khi chỉnh âm. Các bản có đuôi -final dùng để xem. Khi thiếu dữ liệu riêng, xem [ma trận](ASSET_COVERAGE.md) và dùng mẫu tổng hợp trong fixtures/knowledge.

```powershell
node tests/compare-variants.js g01-vi9 g01-en4 pond
node tests/check-long.js p4-cold p4-warm p5-cold p5-warm
node tests/coverage.js 1 150
node tests/packet.js
```

Bằng chứng trong data/v4 gồm suite8.log (156/156), coverage8.log (150/150), verify-final.log và final-0.log đến final-17.log (18 lệnh riêng, gồm hai doctor, trình duyệt và khôi phục), v1-final.log, publish4.log, build8.log, live8-check.log và accept-final.log. Chuỗi kiểm tra 18 lệnh chạy trong đợt hồi quy trước chỉnh chi tiết cuối. Sau chỉnh đã chạy lại toàn bộ unit, kiểm theo chủ đề, build, các bản phim ảnh hưởng, gói đăng và nhập TXT thực ở phiên mới. Chi tiết từng bản xuất tại [bàn giao](ACCEPTANCE.md).


Kết quả mới nhất về giọng kể, kiểm thử trình duyệt, benchmark và video kiến thức nằm trong [báo cáo V3](QA_V3.md).

Môi trường thử ngày 21/12/2026 dùng Intel Core i5-12500H, Node 24.20.0, FFmpeg/ffprobe 9.0.2, Skia CPU và eSpeak NG WASM. Không dùng khóa API thật. Số đo phụ thuộc tải máy, không phải cam kết tốc độ.

## Giọng Việt Piper và khẩu hình V2

Đã kiểm tra bản cài mới qua `npm.cmd ci` và `node install-voices.js` trong thư mục thử riêng. Sau khi tải và kiểm tra mô hình, các lượt dựng mẫu chạy trên CPU. Cả 37 bài kiểm thử đều đạt với mô hình đã cài. Trên máy thiếu mô hình, bài thử năm giọng sẽ được đánh dấu bỏ qua.

~~~powershell
npm.cmd run voices:install
npm.cmd run build
npm.cmd test
npm.cmd run test:v2-ui
node viet-smoke.js --piper
node viet-smoke.js --piper --vertical
node tests/qa-v2.js --piper
node tests/qa-speech.js
~~~

| Tệp trong data/samples | Cảnh | Khung | Thời lượng | Dựng lần đầu | Dựng lại | Dung lượng |
|---|---:|---:|---:|---:|---:|---:|
| v2-village-piper/film.mp4 | 20 | 1.567 | 65,29 s | 119,12 s | 6,59 s, 20/20 clip | 64.485.057 byte |
| v2-vertical-piper/film.mp4 | 9 | 738 | 30,75 s | 52,53 s | 3,75 s, 9/9 clip | 18.740.156 byte |
| v2-village-piper/compare.mp4 | 2 đoạn lặp với mỗi bộ đọc | 386 | 16,08 s | | | 2.801.105 byte |

Hai lần dựng mẫu chạy đồng thời trong hai thư mục riêng. Bản 2 dựng độc lập trong ứng dụng có 1.568 khung, dài 65,33 giây, 1280×720, 24 fps. Sai khác một khung giữa hai lần tổng hợp Piper đến từ nhịp đọc. Các lần dùng lại cùng cache giữ nguyên âm thanh và mốc. Bản 1 trong ứng dụng vẫn dài 76,17 giây ở 960×540.

- Đã thử cả năm giọng, câu có dấu thanh và khoảng nghỉ, tốc độ, cao độ, cache hỏng, chặn mạng khi tổng hợp và nhánh âm vị eSpeak. Kiểm tra khép môi ngắn ở 24 và 30 fps, vai im lặng, góc sau, trả lại biểu cảm. Các cảnh thoại mẫu có lời bà, An và ông. Lời kể không điều khiển miệng diễn viên.
- `tests/qa-speech.js` so sánh đoạn đầu từng cảnh của âm thanh AAC đã giải mã với PCM 22.050 Hz đã trộn trước khi ghép. Tương quan nhỏ nhất 0,99993. Độ lệch lớn nhất đo được là 2 mẫu ở phim ngang, 1 mẫu ở đoạn dọc. Số đo chỉ kiểm tra đồng bộ khi ghép âm thanh. Độ đúng của từng âm vị chưa được đối chiếu với bản gán nhãn thủ công của chuyên gia.
- Đã nghe lời kể, lời bà, An và ông từ các MP4, xem ảnh `visemes.jpg` của cả hai tỷ lệ và xem khung đầu, giữa từng cảnh, khung cuối. Đã kiểm tra nút tiến lùi một khung, chuyển tới lời thoại và chuyển bản 2 → 1 → 2 trên Chrome, bao gồm màn hình rộng 390 px.
- Khi đã có cả hai phim ngang, chạy `node tests/compare-voices.js` để tạo clip so sánh trong `v2-village-piper`. Máy thử giữ phim eSpeak trước nâng cấp. Nếu chưa có phim eSpeak, chạy `node viet-smoke.js` trước. Khi đó cả hai bản mới đều sử dụng dữ liệu âm vị V2.

## Việt 2D V2 trước khi thêm Piper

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
