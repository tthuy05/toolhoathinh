# Kiểm chứng video kiến thức V3

## Đọc kết quả

Trên Windows, vào thư mục dự án, mở `start.bat`, chọn **Video kiến thức · một giọng nam** và mẫu **Từ vườn đến ao · V3**, rồi bấm **Tạo video**. Trong phiên kiểm thử này V3 chạy ở [cổng 4174](http://127.0.0.1:4174/). Cổng 4173 còn tiến trình V2, do chính sách chặn dừng tiến trình đó. Dùng một giao diện V3 để quản lý các bản dựng, tránh cùng sửa một dự án ở hai máy chủ.

Tất cả bản mẫu dưới đây là MP4 H.264 yuv420p 24 fps, AAC 48 kHz. Lời gốc tiếng Việt, Piper `vi-piper-2` (Quang Huy, nam miền Bắc), tốc độ 155, cao độ 50, âm lượng 100%, phụ đề bật. Xác định giọng theo [thông tin mô hình](https://huggingface.co/CakeByVPBank/piper-pgl-v4-vi_VN-version39_epoch39), chỉ số giọng khớp [cấu hình cục bộ](../lib/voice-model.js) và nghe thử. Mô hình chạy CPU. Script mẫu dùng local, khóa fetch trong CLI và không dùng API trả phí. Chi phí gọi API của phép thử là 0.

Tệp thực nằm dưới `data/samples/<thư mục>/film.mp4`. Các video, hình dựng và mô hình được giữ trên máy, không đưa vào Git.

| Bản | Thư mục | Kích thước | Giây | Frame | Đoạn / nhịp | Dựng đầu (s) | Cảnh dùng lại lần đầu |
|---|---|---|---:|---:|---:|---:|---:|
| A | v3-a-720-wide | 1280×720 | 18,33 | 440 | 8 / 11 | 39,83 | 0/8 |
| B | v3-b-720-wide | 1280×720 | 69,08 | 1658 | 25 / 28 | 124,12 | 0/25 |
| C | v3-c-720-wide | 1280×720 | 21,17 | 508 | 7 / 9 | 26,31 | 0/7 |
| C dọc | v3-c-1080-vertical | 1080×1920 | 21,17 | 508 | 7 / 9 | 96,54 | 0/7 |
| D | v3-d-720-wide | 1280×720 | 192,25 | 4614 | 67 / 78 | 408,42 | 0/67 |
| DEBCA | v3-debca-720-wide | 1280×720 | 316,29 | 7591 | 113 / 132 | 117,43 | 103/113 |

Thời gian dựng gồm chuẩn bị cảnh, đọc hoặc tạo giọng, vẽ, mã hóa, ghép và kiểm tra ở lần đo tương ứng. Thời gian lập phân cảnh ghi riêng. Bản dài nhất là một lượt dựng từ năm chương D, E, B, C, A khác nhau, có bước lập phân cảnh và phân giải lại các vai, dùng chung cache CLI. Số đo này chỉ đại diện cho tải có cache. Không nhân bản một clip để kéo dài. Thư mục dự án tạo từ giao diện có cache riêng. Piper có biến thiên lúc tổng hợp mới, ví dụ mẫu A tạo qua Chrome dài 18,75 s, dựng trong 44,08 s.

## Đo hiệu năng

Máy Windows, i5-12500H, RAM 16 GiB, Intel Xe và RTX 3050 Laptop. Dùng CPU với Skia, ONNX Runtime và libx264, preset fast. Không có phép so sánh GPU. Có lúc các bài kiểm thử ngắn cũng chạy trên máy. Đây là số đo thực tế của phiên chạy, không phải tốc độ bảo đảm.

| Lượt | Plan (ms) | TTS (s) | TTS dùng lại | Vẽ và lấy pixel (s) | Vẽ và mã hóa theo luồng (s) | RSS tối đa (MiB) |
|---|---:|---:|---:|---:|---:|---:|
| A | 248 | 0,04 | 8/8 | 32,32 | 34,21 | 452 |
| B | 89 | 15,87 | 21/25 | 92,56 | 98,20 | 566 |
| C ngang | 139 | 0,05 | 7/7 | 19,71 | 21,92 | 409 |
| D đầu | 230 | 19,56 | 63/67 | 350,97 | 367,46 | 657 |
| DEBCA đầu | 185 | 22,62 | 107/113 | 52,21 | 54,64 | 621 |

Đã thử đọc trước khi dựng để đo độ dài kịch bản. Cột TTS tính trong lượt dựng kể cả đọc cache. Hai cột vẽ chồng thời gian vì FFmpeg đọc đường ống trong lúc Skia dựng khung mới. RSS lấy từ tiến trình Node. Lần đầu dựng dọc được chạy trước khi thêm đầy đủ bộ đếm, nên chỉ có thời gian tổng. Dùng lại toàn bộ MP4 dọc kèm kiểm tra và giải mã mất 3,66 s.

Lượt sửa đầu của D dựng lại 7/67 cảnh trong 57,81 s. Sau khi điều chỉnh cách xếp nhãn, chạy lại D mất 31,35 s, chỉ phải dựng một cảnh. Lượt cập nhật DEBCA dùng lại cả 113 cảnh đã sửa, ghép và kiểm tra trong 40,16 s. Tệp `benchmark.json` luôn phản ánh lượt hiện tại. Log lượt trước ở `data/production-*.log`, `data/m4c.log`, `data/final-*.log`, `data/repaired-*.log` và `data/d-cold-timeline.json`.

## Kiểm tra hình và lời

- **A** có ông lão, An, bà cụ, người nông dân và người làm vườn. Đã sửa sách xuất hiện nhầm tay, khoảng cách lúc trao sách và vùng phóng to che mặt. Kiểm tra chủ sách trước và sau khi trao, năm vai cùng khung và không có dữ liệu nhép theo người kể.
- **B** có mây, lá, nước mưa, tiết diện rễ và ao. Kiểm tra khung lấy từ MP4, đường đi của giọt nước, vịt trên mặt ao và cá bơi trong vùng nước. Không có diễn viên người trong kịch bản này.
- **C** dùng cùng ảnh nhà và cùng tỷ lệ. Mũi tên thứ nhất sang phải, thứ hai sang trái. Bố cục ngang đặt cạnh nhau, dọc xếp trên dưới. Kiểm tra cầm, đi và tưới trong cùng một đoạn âm thanh.
- **D** dùng đủ 10 loại minh họa. Đã loại vai đi theo ngoài ngữ cảnh và giữ hình lá khi quay lại sách. Xem khoảng giây 100 và 110. QA tự căn lại chú thích ở cảnh 39, giữ cận cảnh và ba nhãn. Một cảnh báo ở cảnh 61, giây 170,75, là câu hỏi mở “Còn em, em sẽ chọn vẽ hình nào trước?”. Dùng thẻ trích đoạn và đọc nguyên văn. DEBCA có cùng cảnh báo và cùng lần tự sửa.
- **E** thêm cửa mở, đóng và bánh xe quay trong bản dài, sau phút 3 giây 12. Kiểm tra ảnh trích từ phim. Các ảnh đối chiếu nằm trong `data/a-film.jpg`, `data/b-film.jpg`, `data/m4c.jpg`, `data/d-fixed.jpg`, `data/d-labels.jpg`, `data/e-film.jpg`. Đã nghe mẫu nam và đoạn đầu, cuối phim D. Không xem và nghe thủ công từng giây.
- **Tất cả 6 bản** đạt kiểm tra FFprobe, giải mã toàn bộ với FFmpeg, đối chiếu SHA-256, số khung, tiếng và phụ đề cuối. `tests/qa-knowledge.js` so lại từng đoạn nguồn với timeline, đối chiếu SRT sau chuẩn hóa khoảng trắng và kiểm tra năng lượng từng khoảng lời trên âm thanh giải mã mono 16 kHz. Không có mẫu PCM bão hòa. Đỉnh cao nhất −2,87 dBFS. 100% là độ bao phủ lời gốc theo vị trí ký tự, không đo độ đúng ngữ nghĩa hay phát âm bằng nhận dạng giọng nói.

## Kiểm thử và tái lập

Chạy các lệnh [dựng mẫu](../README.md) trước khi kiểm tra cả sáu bản. Trong mỗi thư mục xuất, `quality.json` có số đo, lỗi và cảnh sửa, `frames.jpg` cho phép xem nhanh từng cảnh, `timeline.json` chứa thời gian, chủ vật, vị trí, nhịp và lớp minh họa. Kết quả kiểm tra độc lập kèm SHA-256 nằm ở `acceptance.json` và `data/acceptance.log`.

| Lệnh | Kết quả |
|---|---|
| `node build.js` | Đạt. Kiểm tra module và gói V2, 1.467 tệp và 926 lớp rig. |
| `node --test tests/*.test.js` | 51/51, gồm 37 bài cũ và 14 bài V3. Xem `data/v3-final-suite.log`. |
| `node tests/knowledge-export.js` | Đạt. Tệp lỗi đã được dựng lại đúng một cảnh, lần sửa góc máy giữ cache giọng và bản trước. |
| `node tests/restart.js --knowledge` | Đạt. Hàng đợi hỗn hợp, preview, dừng giữa chừng, tiếp tục từ cache, hủy và chặn origin ngoài. |
| `node tests/browser.js` và `node tests/viet-browser.js` | Đạt trên Chrome với dữ liệu thử riêng. Có phát phim, chỉnh một cảnh, khẩu hình và giữ danh tính V2 sau nhập lại. |
| `node tests/knowledge-browser.js` | Đạt. Dùng máy chủ V3 đang chạy, tạo một dự án A qua nhập MD, nghe thử, tạo phim, xem báo cáo, kiểm tra loạt phim, màn hình 390 px và thư viện. Đặt STUDIO_PORT theo cổng thực. |
| `node tests/qa-knowledge.js` | Đạt cả 6 tệp. Các ngưỡng độ dài nằm trong mã thử. |

Các bài kiểm thử nhà cung cấp dùng mock. Kiểm tra local có biến môi trường khóa giả vẫn không gọi mạng, Ollama không sẵn sàng quay về bộ quy tắc, cấu hình trả phí thiếu quyền hoặc vượt hạn mức bị chặn, rút quyền giữa tác vụ có hiệu lực. Không kiểm thử bằng tài khoản trả phí.

## Phạm vi và giới hạn

Phân tích tiếng Việt dựa trên mẫu câu, ngữ cảnh và tài nguyên hữu hạn. Mỗi đoạn lời có một bố cục chính. Các hành động trong đoạn chia thời gian theo mốc âm vị khi có thể, nếu thiếu mốc thì theo số từ. Câu có nhiều chủ thể, đồng âm, đại từ xa hoặc nhiều đạo cụ cùng lúc có thể bị hiểu sai. Cử chỉ minh họa và mô hình mặt cắt mang tính khái quát. Hành động lạ có thể dùng tư thế nghỉ. Sơ đồ không kiểm chứng kiến thức. Chất lượng phát âm của tên riêng và chữ viết tắt cần nghe lại trước phát hành.

QA kiểm tra tham chiếu, vùng an toàn, mốc thời gian, khung trống, tệp và cache. Kiểm thử chuyển động theo vùng ảnh khóa camera áp dụng cho tập đối tượng mẫu. Lỗi không thể khôi phục như sai khóa nhân vật, mất đoạn nguồn hay hỏng stream làm dừng tác vụ. Không tự tải tài nguyên thay thế, không dùng API trả phí để sửa. Chưa đo tới giới hạn 30 phút.
