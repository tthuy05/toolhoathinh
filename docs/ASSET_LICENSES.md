# Nguồn tài nguyên

| Thành phần | Nguồn và điều kiện |
|---|---|
| Việt 2D V2 | Người dùng cung cấp Viet_2D_Asset_Library_V2.zip. Giữ nguyên tệp gốc trong packs/viet-v2 và [ghi chú nguồn](../packs/viet-v2/ASSET_ORIGIN.md). Xem [danh sách SHA-256](../packs/viet-v2.lock.json). |
| Một ngày ở làng | Kịch bản thử viết cho quá trình tích hợp V2 trong fixtures/scripts/viet_v2_day.txt. |
| Hình người 4 dáng, cảnh, sách, lá, đồng hồ của bộ dựng cũ | Vẽ bằng mã trong lib/art.js cho dự án. |
| Hiệu ứng, nhạc | Sóng tổng hợp và giai điệu trong lib/audio.js. Không dùng bản thu ngoài. |
| Các biểu tượng đạo cụ khác, chữ | Gọi Segoe UI Emoji và Arial cài trên Windows. Không kèm tệp font. Áp dụng điều khoản font hệ thống của máy sử dụng. |
| Bốn kịch bản thử | Trích từ tài liệu đặc tả người dùng cung cấp, dùng kiểm tra dự án. |
| Giọng đọc | @echogarden/espeak-ng-emscripten 0.3.5, GPL-3.0 theo metadata của gói. Xem node_modules/@echogarden/espeak-ng-emscripten/COPYING và https://github.com/echogarden-project/espeak-ng-emscripten. |
| Skia qua @napi-rs/canvas | Xem package.json và LICENSE của gói cài theo package-lock.json. |
| FFmpeg và ffprobe | Dùng bản trên PATH của máy. Không kèm binary. Kiểm tra ffmpeg -L trước khi phân phối lại. |
| Ảnh nhập | Người dùng quản lý quyền của ảnh và nội dung nhập. Không tự cấp phép lại. |

Danh sách recipe nằm trong data/manifest.json sau build. Khi đóng gói phân phối cần rà soát điều khoản thư viện và tài sản đi kèm, đặc biệt GPL.
