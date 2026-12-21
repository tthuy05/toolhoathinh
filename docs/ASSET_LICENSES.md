# Nguồn tài nguyên

| Thành phần | Nguồn và điều kiện |
|---|---|
| Hình người 4 dáng, cảnh, sách, lá, đồng hồ minh họa | Vẽ bằng mã trong lib/art.js cho dự án. Không nhập nhân vật hoặc đồ họa bên thứ ba. |
| Hiệu ứng, nhạc | Sóng tổng hợp và giai điệu trong lib/audio.js. Không dùng bản thu ngoài. |
| Các biểu tượng đạo cụ khác, chữ | Gọi Segoe UI Emoji và Arial cài trên Windows. Không kèm tệp font. Áp dụng điều khoản font hệ thống của máy sử dụng. |
| Bốn kịch bản thử | Trích từ tài liệu đặc tả người dùng cung cấp, dùng kiểm tra dự án. |
| Giọng đọc | @echogarden/espeak-ng-emscripten 0.3.5, GPL-3.0 theo metadata của gói. Xem node_modules/@echogarden/espeak-ng-emscripten/COPYING và https://github.com/echogarden-project/espeak-ng-emscripten. |
| Skia qua @napi-rs/canvas | Xem package.json và LICENSE của gói cài theo package-lock.json. |
| FFmpeg và ffprobe | Dùng bản trên PATH của máy. Không kèm binary. Kiểm tra ffmpeg -L trước khi phân phối lại. |
| Ảnh nhập | Người dùng quản lý quyền của ảnh và nội dung nhập. Không tự cấp phép lại. |

Danh sách recipe nằm trong data/manifest.json sau build. Khi đóng gói phân phối cần rà soát điều khoản thư viện và tài sản đi kèm, đặc biệt GPL.
