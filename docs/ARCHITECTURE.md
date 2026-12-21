# Kiến trúc

Trình duyệt ở web/ gọi Express cùng origin trên loopback. POST yêu cầu header X-Studio, kiểm tra Host và Origin. API chỉ dùng UUID nội bộ, danh sách file được phép và revision đã xác minh. Ảnh nhập dùng ID SHA-256. ZIP được lọc tên, số lượng và tổng kích thước khai báo trước khi đọc trong RAM.

1. lib/import.js nhận UTF-8, Mammoth cho DOCX và PNG/ZIP. lib/plan.js dùng Zod xác thực cấu hình và sinh actors, shots, warning. Mỗi shot có nguồn văn bản, speaker, focus, place, action, voice, prop, light, camera, mood và transition. Mốc ký tự tính trên Unicode NFC.
2. lib/provider.js nhận từng cảnh và chỉ cho phép đổi bốn trường hợp lệ. Một hàng đợi chạy tuần tự. Gate kiểm tra lại quyền, ghi dự toán qua giao dịch SQLite đồng bộ trước khi gọi mạng. Khi lỗi không rõ mức sử dụng, giữ dự toán. Không lưu quyền qua restart.
3. server.js quản lý queue và worker.js dựng độc lập với giao diện. lib/store.js lưu trạng thái và các bảng chỉ mục SQLite phiên bản 1. Khi khởi động, job dở được xếp lại và kiểm tra clip đã có. Sao lưu khi server dừng bằng cách sao chép cả data.
4. lib/audio.js tạo PCM mono 22.050 Hz, dùng cache lời thoại, đo năng lượng trước trộn nhạc và hiệu ứng. lib/render.js biên dịch timeline theo fps, tính số khung hình nguyên, lưu trạng thái ghế và vật cầm.
5. lib/art.js vẽ trực tiếp bằng Skia. Khung RGBA đi qua pipe đến FFmpeg. Clip được xác minh rồi đổi tên. Cache riêng từng dự án, khóa theo thông số, diễn viên, trạng thái đầu cảnh và phiên bản renderer. FFmpeg concat video, mã hóa AAC một lần, kiểm tra ffprobe, decode và phát hiện khung đen. File hoàn chỉnh xuất hiện sau khi kiểm tra.
6. Giao diện đọc /api/jobs và /api/jobs/:id, tải /file/:id/:rev/:name. Dự án lưu lịch sử bản dựng. data/render.log ghi checkpoint và xoay khi trên 1 MB. data/manifest.json được tạo bằng npm run build.
