# VIET 2D — Bộ nhận diện video kiến thức dân gian

Bộ asset SVG gốc, tối giản để tái sử dụng qua nhiều video. Không phải phần mềm dựng video.

## Dùng ngay
1. Giải nén ZIP vào một thư mục riêng và mở bằng Codex hoặc Antigravity.
2. Gửi: `Thực hiện đầy đủ nhiệm vụ trong PROMPT_TEST.md. Tuân thủ AGENTS.md, dùng STORYBOARD_01.md và bộ assets có sẵn. Làm ra video MP4, không xây phần mềm.`
3. Dùng một Agent tại một thời điểm. Khi đổi Agent, dùng PROGRESS.md để tiếp tục.

## Tệp
- `assets/`: 25 SVG nền trong suốt, riêng lẻ; có nhóm chuyển động với ID ổn định.
- `ASSETS.json`: palette, kích thước, anchor và pivot.
- `PREVIEW.png`: hình xem nhanh 25 asset.
- `examples/`: ba SVG cảnh 9:16 và các bản PNG xem nhanh.
- `SCENES_PREVIEW.png`: bố cục 3 cảnh mẫu.
- `AGENTS.md`: quy chuẩn nhận diện và sản xuất tiết kiệm token.
- `STORYBOARD_01.md`: kịch bản, 8 cảnh, caption và nguồn.
- `PROMPT_TEST.md`: nhiệm vụ sản xuất video thử đầu tiên.

Tất cả SVG là đồ họa được tạo riêng cho bộ này, không trích tài nguyên của kênh tham khảo. Không có logo, nhạc, giọng đọc hoặc font đi kèm. Bộ tài nguyên đã được kiểm tra render tĩnh bằng CairoSVG. Chưa benchmark số token, chưa kiểm nghiệm video MP4 hoặc TTS trên máy của bạn. Cần dùng Agent để dựng, tạo giọng đọc và kiểm tra đầu ra.
