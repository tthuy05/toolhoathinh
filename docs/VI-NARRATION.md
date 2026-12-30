# Thuyết minh tiếng Việt trong Mây Studio

## Nghe và sửa cách đọc

1. Chọn **Phim kiến thức**, chọn tiếng Việt và nghe thử giọng Quang Huy. Có thể bắt đầu ở tốc độ 129. Giảm tốc độ nếu câu có nhiều thuật ngữ.
2. Giữ nguyên chữ muốn hiển thị trong kịch bản. Mở **Tùy chỉnh phát âm** để thêm cách đọc riêng cho dự án. Mỗi dòng có một dấu bằng, phân biệt hoa thường. Hệ thống ưu tiên cụm dài và dùng cách đọc của dự án khi trùng khóa mặc định.
3. Nghe thử cả câu chứa từ cần chỉnh. Xuất lại vào bản mới để nhận âm thanh và mốc thời gian mới. Video MP4 đã xuất vẫn giữ nguyên.

Ví dụ cho ô tiếng Việt

```text
H₂O = nước
NASA = na xa
Mây Studio = Mây xờ tu đi ô
```

| Kịch bản và phụ đề | Giọng đọc mặc định |
| --- | --- |
| 1.670 km/h | một nghìn sáu trăm bảy mươi ki lô mét trên giờ |
| −12,05 °C | âm mười hai phẩy không năm độ xê |
| 340 m/s | ba trăm bốn mươi mét trên giây |
| 4–8 °C | bốn đến tám độ xê |
| 1,5 × 10⁻³ m | một phẩy năm nhân mười mũ âm ba mét |
| CO₂, O₂, H₂O | xê ô hai, ô xi, hát hai ô |
| PGS. TS. An | phó giáo sư tiến sĩ An |

Theo quy ước tiếng Việt, dấu chấm trước nhóm ba chữ số trong `1.670` phân cách hàng nghìn. Hãy viết `1,670` nếu muốn đọc phần thập phân. Viết rõ ngày, tháng, năm dạng `02/09/1945`. Dạng `2/9` được đọc như phân số. Các ký hiệu đa nghĩa, công thức phức tạp và tên riêng chưa có trong từ điển cần nghe thử theo ngữ cảnh.

## Nhịp đọc và kiểm tra

- Đoạn tổng hợp dài tối đa 24 tiếng tách theo khoảng trắng sau khi mở rộng cách đọc. Ưu tiên chỗ chuyển ý và dấu câu. Câu hỏi có nhấn giọng, cụm đo lường được đọc chậm hơn. Khi năm tiếng liên tiếp quá nhanh, Quang Huy thử đọc lại một lượt chậm hơn.
- Dữ liệu giọng và đồng hồ âm vị dùng chung bộ nhớ đệm có phiên bản. Khi nối các đoạn hoặc rút ngắn hơi thở đầu câu, đồng hồ cũng dịch theo. Với phim kiến thức tiếng Việt, phụ đề và hành động dùng cùng mốc. Khi số mốc không khớp, phần mềm dùng khoảng nghỉ hoặc ước lượng.
- Trước khi trộn hiệu ứng, từng cảnh được kiểm tra tiếng nói, mức tín hiệu, vỡ tiếng, mốc âm vị, âm tiết gần như im lặng và khoảng nghỉ. Nếu bị chặn, xem số cảnh trong thông báo, nghe thử câu, sửa ký hiệu hoặc chia câu rồi dựng lại.
- Trong `quality.json`, `voiceQuality.checked` là số cảnh đã kiểm tra, `maxGapMs` là khoảng lặng dài nhất giữa các phần có tiếng. Trên 950 ms có cảnh báo, trên 1.800 ms dừng xuất. `wordTiming` cho biết mức sử dụng mốc âm vị. Xem `audioLevels` và `avDeltaMs` để kiểm tra bản ghép. Các phép đo không thể xác nhận từng thanh điệu hoặc ý nghĩa của từ.

## Chọn giọng nam chạy tại máy

Nghe đối chiếu sáu câu ngắn có số liệu, tên vật thể và phụ âm dễ mất. Đánh giá theo cảm nhận về độ rõ và nhịp đọc. Đây là mẫu nhỏ, chưa có phép đo tỷ lệ sai từ với người chấm độc lập.

| Giọng thử | Nhận xét |
| --- | --- |
| [Piper tiếng Việt của Cake](https://huggingface.co/CakeByVPBank/piper-pgl-v4-vi_VN-version39_epoch39), giọng số 2 | Quang Huy có chất giọng nam tự nhiên nhất trong các mẫu đã nghe. Có thể nuốt “chấm”, nên áp dụng hiệu chỉnh âm vị riêng cho giọng này. |
| [Piper VIVOS x_low](https://huggingface.co/rhasspy/piper-voices/blob/main/vi/vi_VN/vivos/x_low/MODEL_CARD) | Các mẫu nam ngắt cứng và đôi chỗ sai vần. Chỉ dùng để đối chiếu. |
| [Piper 25hours_single và vais1000](https://huggingface.co/rhasspy/piper-voices/tree/main/vi/vi_VN) | Mẫu nghe thiên về giọng nữ. 25hours_single có tạp âm, vais1000 đọc đều kiểu bản tin. |
| eSpeak NG tiếng Việt | Dễ nghe ra giọng máy và nhịp đều. Vẫn dùng được ở các luồng hiện có. |

Mây Studio tiếp tục dùng mô hình Quang Huy có sẵn. Các mô hình đối chiếu không nằm trong bản thay đổi. Chạy `node --test tests/vi-speech.test.js tests/vi-audio.test.js` để kiểm tra riêng hoặc `npm.cmd test` để chạy cả bộ. Bài tổng hợp bằng Piper thật cần có sẵn giọng tiếng Việt trên máy.
