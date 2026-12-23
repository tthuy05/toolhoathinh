# Sản xuất theo lô trên Windows

Trong **Hàng loạt**, chọn **Nhập danh sách** cho bảng mới hoặc **Nhập nhiều kịch bản** để ghép tệp với danh sách đang mở. Dùng 001.vi.txt và 001.en.txt cho một cặp. Có thể trộn TXT, MD và DOCX. Mã số đầu tên giúp ghép vào đúng tập. Nếu chưa có bảng, mỗi nhóm mười số cùng loạt. Kiểm tra lại mã và ngôn ngữ trước khi dựng. Nút **Xuất danh sách** lưu bản sao JSON gồm nội dung, nên giữ riêng.

Với Excel, xuất riêng trang tiêu đề thành CSV UTF-8 có các cột STT, Series, Tiêu đề tiếng Việt, Tiêu đề tiếng Anh. Dùng dấu phẩy hoặc chấm phẩy. Để đưa cả lời kể vào, dùng bảng như sau hoặc mảng JSON cùng tên trường.

```csv
topic_id,series_id,title_vi,title_en,script_vi,script_en,quality,targets,notes
001,01,Cây non,Seedling,Cây non mọc lên từ đất.,A seedling grows out of the soil.,standard,vi-wide|en-tall,Kiểm tra
002,01,Lá cây,Leaves,,,,,
```

Chỉ script_vi và script_en là lời đọc. Tập chỉ có tiêu đề chờ nội dung. Ứng dụng không mở đường dẫn trong bảng. Mỗi danh sách tối đa 150 tập, mỗi bản ngôn ngữ tối đa 30.000 ký tự và 400 đoạn ngắn, dữ liệu gửi tối đa 30 MB. Dùng quality fast, standard hoặc fine. targets cho phép ghép vi-wide, vi-tall, en-wide, en-tall bằng dấu |. Để trống hai trường này để theo thiết lập của loạt.

Chọn cấu hình có sẵn, đổi thông số và **Lưu danh sách** để giữ phiên bản mới. **Kiểm tra** để xem lỗi và trùng lặp. **Tạo tất cả** chốt thông số của từng phiên bản và chạy lần lượt tại máy, mỗi lần một video. Có thể chọn tạm dừng khi xếp hàng để sắp thứ tự. Khi trùng nội dung và cấu hình trong loạt, mặc định dùng lại dự án. Chọn dựng thêm nếu cần bản độc lập.

Trong **Tiến độ lô** có thao tác theo lô và theo tập. Thời gian còn lại là ước tính theo tiến độ đã đo. Sửa nguyên nhân lỗi rồi thử lại. Bản cũ vẫn nằm trong lịch sử. Tệp sai định dạng phải sửa trước khi nhập lại. Tải **Báo cáo JSON** và từng MP4, SRT, QA ngay trong danh sách. Đường dẫn /file trong báo cáo dùng trên cùng máy chủ cục bộ. Khi tắt máy công việc dừng và ứng dụng kiểm tra lại các cảnh có thể dùng khi mở lại.
