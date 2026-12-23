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

Ở mốc R0, tệp data/v4/topics.json có 150 tiêu đề riêng tư. Chưa tính thành kịch bản hoặc kết quả kiểm thử. Hai TXT ở data/v4/001.vi.txt và 001.en.txt mỗi bản có 8 đoạn gốc.

## V4.3 · Danh mục có hình thật

node tests/atlas.js xuất data/v4/atlas/index.json, sheet-0.jpg đến sheet-2.jpg. 132 mục với alias VI và EN, nhãn, loại, nguồn, revision, viewBox và các mốc. 30 từ V2, 3 từ V3, 99 vector mới. Số mục của nhóm 01 đến 15 lần lượt là 10, 11, 7, 11, 9, 10, 9, 11, 7, 7, 11, 13, 6, 9, 1. Kịch bản giả định có thể dùng lại hình từ nhóm khác. Đây là kiểm tra tài nguyên. 150 kịch bản và vận động cơ chế phải nghiệm thu riêng. Ở bước lập danh mục còn thiếu một số chi tiết chuyên biệt như mang, lông tơ và chuyển động chân màng.

## P14 · kết quả kiểm tra từng chủ đề

[150 trường hợp và dữ liệu cảnh](../data/v4/coverage/report-1-150.json) · [Tổng hợp](../data/v4/coverage/summary.json) · [Trình xem cục bộ](../data/v4/index.html). Đường dẫn dữ liệu chỉ có trên máy nghiệm thu. Không đưa tên tập hoặc kịch bản riêng vào Git.

| Loạt | Mã | PASS | PARTIAL | FAIL | BLOCKED | Phim đại diện |
|---|---|---:|---:|---:|---:|---|
| 01 Vật nuôi | [001–010](../data/v4/coverage/sheet-1.jpg) | 10 | 0 | 0 | 0 | [G01](../data/v4/g01-vi9/film.mp4) |
| 02 Côn trùng | [011–020](../data/v4/coverage/sheet-11.jpg) | 10 | 0 | 0 | 0 | [G02](../data/v4/g02-2-final/film.mp4) |
| 03 Dưới nước | [021–030](../data/v4/coverage/sheet-21.jpg) | 10 | 0 | 0 | 0 | [G03](../data/v4/g03-2-final/film.mp4) |
| 04 Cây cối | [031–040](../data/v4/coverage/sheet-31.jpg) | 10 | 0 | 0 | 0 | [G04](../data/v4/g04-2-final/film.mp4) |
| 05 Làng quê | [041–050](../data/v4/coverage/sheet-41.jpg) | 10 | 0 | 0 | 0 | [G05](../data/v4/g05-1-final/film.mp4) |
| 06 Địa chất | [051–060](../data/v4/coverage/sheet-51.jpg) | 10 | 0 | 0 | 0 | [G06](../data/v4/g06-2-final/film.mp4) |
| 07 Thời tiết | [061–070](../data/v4/coverage/sheet-61.jpg) | 10 | 0 | 0 | 0 | [G07](../data/v4/g07-1-final/film.mp4) |
| 08 Căn bếp | [071–080](../data/v4/coverage/sheet-71.jpg) | 10 | 0 | 0 | 0 | [G08](../data/v4/g08-1-final/film.mp4) |
| 09 Cơ thể | [081–090](../data/v4/coverage/sheet-81.jpg) | 10 | 0 | 0 | 0 | [G09](../data/v4/g09-1-final/film.mp4) |
| 10 Hằng ngày | [091–100](../data/v4/coverage/sheet-91.jpg) | 10 | 0 | 0 | 0 | [G10](../data/v4/g10-1-final/film.mp4) |
| 11 Cơ khí | [101–110](../data/v4/coverage/sheet-101.jpg) | 10 | 0 | 0 | 0 | [G11](../data/v4/g11-1-final/film.mp4) |
| 12 Sản xuất | [111–120](../data/v4/coverage/sheet-111.jpg) | 10 | 0 | 0 | 0 | [G12](../data/v4/g12-1-final/film.mp4) |
| 13 Thiên văn | [121–130](../data/v4/coverage/sheet-121.jpg) | 10 | 0 | 0 | 0 | [G13](../data/v4/g13-1-final/film.mp4) |
| 14 Sinh tồn | [131–140](../data/v4/coverage/sheet-131.jpg) | 10 | 0 | 0 | 0 | [G14](../data/v4/g14-1-final/film.mp4) |
| 15 Giả định | [141–150](../data/v4/coverage/sheet-141.jpg) | 10 | 0 | 0 | 0 | [G15](../data/v4/g15-2-final/film.mp4) |
| Tổng | 001–150 | 150 | 0 | 0 | 0 | 15 loạt |

Mỗi dòng là hai câu thử tiếng Việt do nhóm phát triển soạn để quan sát một ý. Ví dụ lá phản xạ ánh sáng và ánh sáng tán xạ trong khí quyển phải đi vào hai mẫu khác nhau. Nguồn chỉ có tiêu đề vẫn nằm ở trạng thái chờ. Các hình cơ thể nêu biểu hiện có thể quan sát, không suy ra nguyên nhân y khoa. Các sơ đồ thời gian, mùa, lực, thủy triều và chuyển pha đơn giản hóa kích thước hoặc tốc độ. Chưa thẩm định biên tập cho 150 bài đầy đủ. Bản dịch dài khác cần kiểm lại thuật ngữ, căn câu và nội dung.

### Cách lặp lại trên máy nghiệm thu

- Chạy `node tests/coverage.js 1 150` từ thư mục dự án. Tệp topics.json và năm tệp mini-NN.txt trong data/v4 chỉ có trên máy thử. Dòng có dạng `recipe asset1 asset2|Câu thứ nhất. Câu thứ hai.` và cùng thứ tự với mã tập. Chạy trên máy khác với chính tài nguyên trong Git bằng `node --test tests/studies.test.js` và các kịch bản trong fixtures/knowledge.
- Mỗi kịch bản đi qua bộ phân cảnh thật, preflight, chuẩn bị tài nguyên và vẽ ở 18% và 79% từng cảnh, chặn fetch. So loại hình, hành động từng bước, sự có mặt hoặc vắng mặt theo giả định, số vệ tinh, mã tài nguyên, ngôn ngữ và nhãn, vùng ký tự, độ phủ nguồn, điểm ảnh thay đổi. 300 cảnh, 600 hình. Hai hình tĩnh có chủ đích là cận bàn chân 136 và nền đất 143. Kiểm nhãn và xác nhận cảnh kế cận có chuyển động. Mở 001.jpg đến 150.jpg để đối chiếu cả hai cảnh. Mỗi sheet chỉ trích cảnh thứ nhất của mười tập.
- Kiểm tra độc lập cả hai ngôn ngữ, cách diễn đạt khác và phủ định từng nhóm ở tests/studies.test.js. Các cảnh vượt quy tắc có thể rơi về hình khái quát hoặc trích dẫn có cảnh báo. Cần kiểm lại trước khi phát hành. Quy tắc điểm ảnh chỉ cho biết có thay đổi, không phán đoán chất lượng nghệ thuật. Xem [kiểm phim thực](QA_REPORT.md).
