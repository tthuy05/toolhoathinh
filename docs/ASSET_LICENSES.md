# Nguồn tài nguyên

| Thành phần | Nguồn và điều kiện |
|---|---|
| Việt 2D V2 | Người dùng cung cấp Viet_2D_Asset_Library_V2.zip. Giữ nguyên tệp gốc trong packs/viet-v2 và [ghi chú nguồn](../packs/viet-v2/ASSET_ORIGIN.md). Xem [danh sách SHA-256](../packs/viet-v2.lock.json). |
| Hình kiến thức V3 | Ba hình lá, giọt nước và bánh xe do dự án vẽ bằng các đường SVG cố định trong [factory.js](../lib/knowledge/factory.js), dùng màu của V2. Các lớp mặt cắt, mũi tên và nhãn do [illustrate.js](../lib/knowledge/illustrate.js) vẽ khi chạy. Không dùng ảnh ngoài hay mã SVG từ kịch bản. |
| Lời kể thử V3 | A, B, C dựa trên đoạn mẫu được cung cấp trong yêu cầu V3, bổ sung lời kể ở A và B. D và E là kịch bản mới trong [fixtures/knowledge](../fixtures/knowledge). Không đưa tệp nhập riêng của người dùng vào Git. |
| Một ngày ở làng | Kịch bản thử viết cho quá trình tích hợp V2 trong fixtures/scripts/viet_v2_day.txt. |
| Hình người 4 dáng, cảnh, sách, lá, đồng hồ của bộ dựng cũ | Vẽ bằng mã trong lib/art.js cho dự án. |
| Hiệu ứng, nhạc | Sóng tổng hợp và giai điệu trong lib/audio.js. Không dùng bản thu ngoài. |
| Các biểu tượng đạo cụ khác, chữ | Gọi Segoe UI Emoji và Arial cài trên Windows. Không kèm tệp font. Áp dụng điều khoản font hệ thống của máy sử dụng. |
| Bốn kịch bản thử | Trích từ tài liệu đặc tả người dùng cung cấp, dùng kiểm tra dự án. |
| Giọng Việt Piper | Mô hình [CakeByVPBank, Piper v3 tiếng Việt](https://huggingface.co/CakeByVPBank/piper-pgl-v4-vi_VN-version39_epoch39), nguồn ghi MIT. Phiên bản `8ea50134bea762f6a1faac671e1a33c41871289c`. Trình cài tải ONNX và JSON vào data/voices và kiểm tra SHA-256 trong lib/voice-model.js. Git không lưu trọng số. |
| Phát âm và giọng cơ bản | @echogarden/espeak-ng-emscripten 0.3.5, GPL-3.0 theo metadata của gói. Xem node_modules/@echogarden/espeak-ng-emscripten/COPYING và [nguồn](https://github.com/echogarden-project/espeak-ng-emscripten). |
| Thực thi mô hình | onnxruntime-node 1.23.2 và @bufbuild/protobuf 2.17.0. Phiên bản và điều kiện phân phối ghi trong package-lock.json và giấy phép từng gói. |
| Skia qua @napi-rs/canvas | Xem package.json và LICENSE của gói cài theo package-lock.json. |
| FFmpeg và ffprobe | Dùng bản trên PATH của máy. Không kèm binary. Kiểm tra ffmpeg -L trước khi phân phối lại. |
| Ảnh nhập | Người dùng quản lý quyền của ảnh và nội dung nhập. Không tự cấp phép lại. |

Danh sách recipe nằm trong data/manifest.json sau build. Khi đóng gói phân phối cần rà soát điều khoản thư viện và tài sản đi kèm, đặc biệt GPL.

Cảnh ao và họa tiết mới trong lib/science/pond.js và style.js do dự án vẽ bằng Canvas. Dùng lại SVG gốc và màu V2, giữ điều kiện sử dụng gốc. Mẫu pond.txt trích từ fixture B trong kho.

lib/science/drawings.js chứa các mẫu gốc vẽ cho dự án bằng lệnh Canvas, dùng trong video và ảnh bìa của dự án. Không nhúng ảnh, font hoặc mã bên ngoài trong các mẫu. catalog.js phân biệt mẫu gốc với các mục review-pack để người xuất bản kiểm tra quyền của bộ tài nguyên đã nhập.

lib/science/duck.js sử dụng đường viền thân, cánh và mốc cánh từ gói V2 do người dùng cung cấp. Khớp cổ, chân màng, cận cảnh, vịt lặn cách điệu và chuyển động được vẽ cho dự án. Cùng điều kiện xem xét quyền của gói nguồn.
