# Phạm vi minh họa

R0 đọc packs/viet-v2/ASSETS_V2.json qua lib/v2/pack.js và node build.js. viet-v2-7744b8001ad2, 1.467 tệp, 5.300.540 byte, kiểm SHA-256. Giữ [nguồn và quyền](ASSET_LICENSES.md). Có 20 nhân vật × 3 hướng, 926 lớp, 14 mẫu động tác, 15 cảnh × 2 tỷ lệ. Trong 92 mục có 25 SVG cũ, 5 bàn tay, 11 con vật, 30 đồ vật, 5 nhà, 5 cây, 11 hiệu ứng. V3 thêm lá, giọt nước, bánh xe. Có pivot gợi ý chưa đồng nghĩa đã có động tác. Ví dụ vịt có nhóm đầu, cánh, chân và thân nhưng chưa chèo hay rỉa lông.

| Nhóm | Có ở R0 | Khoảng trống tiêu biểu |
|---|---|---|
| 01 Vật nuôi | Vịt, gà, chó, mèo, gia súc | Chân màng, lông |
| 02 Côn trùng | Chưa có loài riêng | Kiến và đường đi |
| 03 Dưới nước | Hai cá, ao | Mang và dòng nước |
| 04 Cây | Cau, chuối, lúa, sen, rau, rễ | Dòng lên thân |
| 05 Làng | Sân, nhà, giếng, ruộng | Mương cá |
| 06 Đất | Mặt cắt đất | Tầng nước |
| 07 Thời tiết | Mưa, mây, nắng | Tán sắc |
| 08 Bếp | Nồi, bát, bếp | Hai lớp chất lỏng |
| 09 Cơ thể | Tay theo tư thế | Da ngón tay |
| 10 Hằng ngày | Giọt, gió | Phơi quần áo |
| 11 Cơ khí | Xe đạp, bơm, bánh xe | Dây và trục |
| 12 Sản xuất | Bó lúa | Tách vỏ |
| 13 Không gian | Mặt trời | Bóng nhật thực |
| 14 Sinh tồn | Chưa có tắc kè | Bàn chân bám |
| 15 Giả định | Có cây | Cặp trước và sau |

Tệp data/v4/topics.json có 150 tiêu đề riêng tư. Chưa tính thành kịch bản hoặc kết quả kiểm thử. Hai TXT ở data/v4/001.vi.txt và 001.en.txt mỗi bản có 8 đoạn gốc.

## V4.3 · Danh mục có hình thật

node tests/atlas.js xuất data/v4/atlas/index.json, sheet-0.jpg đến sheet-2.jpg. 132 mục với alias VI và EN, nhãn, loại, nguồn, revision, viewBox và các mốc. 30 từ V2, 3 từ V3, 99 vector mới. Số mục của nhóm 01 đến 15 lần lượt là 10, 11, 7, 11, 9, 10, 9, 11, 7, 7, 11, 13, 6, 9, 1. Kịch bản giả định có thể dùng lại hình từ nhóm khác. Đây là kiểm tra tài nguyên. 150 kịch bản và vận động cơ chế phải nghiệm thu riêng. Còn thiếu một số chi tiết chuyên biệt như mang, lông tơ và chuyển động chân màng.
