# Viết lời dẫn từ chủ đề

## Dùng trên máy

Mở Mây Studio, tạo dự án **Kiến thức** rồi mở **Viết lời dẫn từ chủ đề** ngay trên ô kịch bản. Chọn một chủ đề trong thư viện, hoặc nhập câu hỏi riêng và dán tư liệu cùng ngôn ngữ. Ưu tiên câu hỏi cụ thể, mỗi ý một dòng có chủ ngữ rõ ràng. Khi dùng tư liệu riêng, ghi tên tài liệu ở ô **Nguồn đối chiếu**. Máy không tải nội dung từ liên kết.

Chọn người xem, cách kể và số giây từ 90 đến 300. Nhấn **Tạo lời dẫn**. Xem câu hỏi chính, các tiêu chí, nguồn và lý do nếu bản nháp bị chặn. Khi đã có lời kể, dùng nút tạo dự án và phần xem trước, dựng phim như bình thường. **Khôi phục lời trước** trả lại lời dẫn vừa bị thay. Gõ trực tiếp vào kịch bản sẽ chuyển sang chế độ thủ công. Chế độ thủ công giữ luồng cũ, không áp dụng điểm của lời kể trước đó.

Bộ kể có sáu lựa chọn gồm khám phá, theo diễn biến, ứng dụng, đối chiếu, hành trình và theo nhân vật. Có thể chọn tự động. Các cách kể dùng chung nguồn, thay đổi thứ tự thông tin, câu mở, chỗ giải đáp và nhịp đọc. Các giai đoạn có quan hệ thời gian được giữ cùng nhau. Hệ thống không tự dịch hai bản lời.

## Tư liệu trên máy

- Thư viện tích hợp chứa các nhóm dữ kiện có liên kết đối chiếu trong `lib/story/library.json`. Máy dùng nguồn theo đúng ngôn ngữ. Bản tiếng Việt dùng giọng Quang Huy. Bản tiếng Anh dùng giọng tiếng Anh của dự án.
- Để dùng kho tư liệu riêng, tạo thư mục `data/story-sources` trong thư mục ứng dụng. Chỉ đặt các tệp TXT UTF-8 dành cho việc kể chuyện vào đó. Đặt tên theo nội dung và nguồn. Bật **Tìm trong thư mục data/story-sources**. Tư liệu dán trực tiếp được ưu tiên.
- Trình tìm kiếm xét tối đa 100 tệp hợp lệ theo tên, tối đa 30.000 ký tự mỗi tệp. Máy không đi vào thư mục con hoặc theo liên kết tượng trưng. Trình tìm kiếm ưu tiên từ hiếm xuất hiện trong tên và nội dung, bỏ kết quả đồng hạng khó phân biệt. Mỗi lần chỉ lấy một tài liệu. Khi tạo dự án, nội dung đã chọn được lưu cùng dự án để lần dựng sau còn dùng được. Chỉ dùng tài liệu được phép lưu và không chứa thông tin nhạy cảm.
- Chủ đề thiếu dữ kiện có thể bị chặn. Không tăng thời lượng bằng câu lặp. Tư liệu y tế, tài chính, pháp lý hoặc an toàn mà bộ lọc nhận ra cần người có chuyên môn thẩm định. Điểm tự động không kiểm chứng tính đúng đắn của tài liệu tự nhập.

## Làm nhiều tập

Trong mục sản xuất hàng loạt, bật **Viết lời từ tiêu đề và tư liệu**, chọn một ngôn ngữ mỗi lô, chọn thời lượng và khung hình. Nhập tiêu đề đúng cột. Ô kịch bản cùng ngôn ngữ là nơi nhập dữ kiện. Có thể để trống nếu tiêu đề đã có nguồn phù hợp. Bấm **Kiểm tra** trước khi **Tạo tất cả**. Mỗi tập lỗi được ghi riêng. Các tập khác vẫn có thể vào hàng đợi.

Bản ngang và dọc của cùng tập dùng cùng lời. Trong lô, máy đối chiếu cách mở, lối kể, câu hỏi, từ chuyển ý, ví dụ so sánh, phần kết và các câu nguồn đã dùng. Chế độ thủ công vẫn hỗ trợ các biến thể song ngữ có bản hình chung.

## Đọc kết quả

`POST /api/story` nhận chủ đề `topic`, tư liệu `notes`, `source`, `language`, `style`, `audience`, `goal`, `seconds` và tùy chọn `local`. `GET /api/story/library` trả về tiêu đề và ngôn ngữ tích hợp. Khi tạo dự án, gửi yêu cầu kể trong `options.story` với `preset` là `knowledge`. Máy tính lại bản kể, không dùng điểm do trình duyệt gửi lên.

Chín tiêu chí gồm mở đầu, tò mò, lời kể, liên kết, dễ hiểu, căn cứ, khả năng minh họa, nhịp và phần kết. Điểm tối đa tương ứng là 15, 15, 15, 15, 10, 10, 10, 5, 5. Ngưỡng 85 là điều kiện cần. Mâu thuẫn phát hiện được, câu hỏi chưa có lời giải hoặc thiếu hình minh họa phù hợp vẫn có thể chặn dựng. Máy chỉ sửa các câu bị đánh dấu, thử tối đa ba lượt và giữ bản tốt nhất theo thang điểm.

Storyboard lưu vai trò, mục đích, dữ kiện, hành động, đối tượng, góc nhìn và liên kết tới cảnh sau. Khi dựng, máy đo âm thanh thật và điều chỉnh tốc độ trong giới hạn. Mốc `speechStart` và `speechEnd` trong `timeline.json` tính theo giây từ đầu phim. Phụ đề dùng mốc âm vị khi khớp. Với giọng không có mốc từ, máy tìm khoảng nghỉ gần điểm chia ước lượng. `phones`, `pauses` và `estimated` cho biết cách căn mốc của từng cảnh.

Trước khi đăng, xem các cảnh có nhãn `review` trong `quality.json`. Một số chủ thể nằm bên trong sơ đồ nên máy không nhận diện được từng thành phần. Kiểm tra bằng mắt quan hệ nhân quả, ví dụ, tỷ lệ mô phỏng và câu kết. Nghe tên riêng, số liệu, khoảng nghỉ, âm đầu và vị trí xuống phụ đề. Thử với người xem mới để biết họ dừng ở đâu, hiểu gì sau 10 giây và có nhớ được kết quả cuối phim hay không.

## Kiểm thử

Chạy trong PowerShell từ thư mục gốc với các phụ thuộc và giọng đã có sẵn.

```powershell
node --test tests/*.test.js
node tests/isolated-browser.js story-browser
node tests/story-films.js kiem-tra-01
```

Lệnh cuối dựng từng chủ đề tích hợp vào `data/story-check/kiem-tra-01`. Dùng tên mới cho mỗi lượt chạy để giữ bản cũ. Thư mục cache có thể dùng lại. Bài kiểm tra so sánh văn bản phụ đề với lời kể, kiểm tra mốc khung hình, độ dài luồng tiếng và hình, mức âm lượng, độ phân giải và kết quả giải mã. Báo cáo được cập nhật sau mỗi phim.

Bộ kiểm thử đầu vào gồm 53 chủ đề trong nhóm kiểm tra đa dạng. Có 10 chủ đề thư viện, 40 trường hợp tư liệu quá ít và ba tài liệu dài. Những bài riêng kiểm tra chủ đề hư cấu, trình tự năm tháng, lô bị trùng và từ chối dữ kiện không đủ căn cứ. Không suy ra tỷ lệ giữ chân người xem từ các phép thử này.
