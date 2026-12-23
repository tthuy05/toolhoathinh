# Mây Studio 8.0 · Bàn giao trên Windows

[Hướng dẫn](../README.md) · [Hàng loạt](PRODUCTION.md) · [Bằng chứng theo mốc](QA_REPORT.md) · [Ma trận 150](ASSET_COVERAGE.md) · [Hiệu năng](PERFORMANCE.md) · [Phòng chiếu trên máy thử](../data/v4/index.html)

Nhánh main tiếp tục từ `955ea1e`. Mã ứng dụng đã kiểm ở `f782cf3`, build Windows trong thư mục gốc `6ed7b9319cfd1603`. Thay đổi sau mốc này chỉ là tài liệu. Mở bằng start.bat, nhập tệp và chọn **Tạo video**. Chỉ dùng liên kết 127.0.0.1 do trình khởi động in ra. Thư mục data, mô hình, dữ liệu thử và video nằm ngoài Git.

## Đối chiếu các tiêu chí

| Phạm vi | Kết quả | Căn cứ và giới hạn |
|---|---|---|
| R0 · giữ dự án | PASS | Không thay thế repo. Ba hàng jobs và năm bản xuất khớp bản sao SQLite V3 sau nâng lược đồ. Xem data/v4/v3-baseline.db và live-check.mjs. Giữ video cũ, dựng mẫu vào thư mục riêng. |
| P1 · hồi quy | PASS kỹ thuật | A–D thử mới và dựng lại. Có thử sáu người riêng. V1 sửa góc quay giữ 4/5 cảnh. V2 kiểm thư viện, giọng, khẩu hình, chỉnh sửa, continuity và nhập storyboard. Mẫu cũ còn cảnh báo đối chiếu nghĩa, D vẫn có một trích dẫn. |
| V4.1–4.2 · phong cách và nhận diện | PASS | Kiểm 1.467 tệp V2, 60 tư thế, vai, vật trao tay, vịt trắng và vịt lặn. Dùng cùng bảng màu. Không đánh đồng danh tính khi chuyển loài. [Quyền và nguồn](ASSET_LICENSES.md) ghi rõ trạng thái review-pack. |
| V4.3–4.4 · tài nguyên | PASS | 132 mục, 15 nhóm. Kiểm bằng asset-doctor, dựng ảnh, alias, vector dự phòng, cache và dữ liệu hỏng. Cần xem quyền 30 mục trước khi xuất bản. |
| V4.5 · bố cục | PASS | Hai tỷ lệ, camera, lớp, mặt nước và vùng an toàn. Xem G01 và cặp 103. |
| V4.6 · chuyển động | PASS | Các bài chuyển người, sách, chân vịt, đàn kiến, tắc kè, rễ và cơ cấu ròng rọc. Chốt thời gian qua WAV. Hình minh họa có các đoạn tĩnh chủ đích. |
| V4.7 · cơ chế | PASS | G01 đủ 8 ý, G02–15 và P4–5 có mặt cắt, chi tiết, dòng, so sánh, nhiều bước, chu trình và giả định. Sơ đồ định tính. |
| V5.1–5.3 · nguồn, nghĩa và đạo diễn | PASS trên ca thử | TXT, MD, DOCX, dán, đối chiếu câu, chủ thể, phủ định, hướng, tình huống giả định. Giữ cảnh báo khi chỉ có trích dẫn. Bộ quy tắc vẫn có thể nhầm từ đa nghĩa. |
| V5.4 · P10–11 | PASS cục bộ và hợp đồng mô phỏng | Mặc định Local, 0 lần gọi API tính phí, 0 USD. Kiểm quyền riêng từng lần, giới hạn token, lượt và dự toán, dữ liệu lỗi, injection, thời gian chờ, hủy và bảo vệ khóa. OpenAI và Ollama thật UNVERIFIED. Không gọi dịch vụ trả phí. |
| V5.5 · QA và sửa | PASS trên ca thử | Phân biệt ánh xạ nguồn và đối chiếu hình. Báo cáo từng cảnh, loại vấn đề, sửa có giới hạn, mã lỗi và chặn bản lỗi nặng. So g02-2-mix với g02-2-final. Phép so điểm ảnh không tự xác nhận khoa học. |
| V6.1 · giọng | PASS | Đã tổng hợp và nghe hai giọng nam ngoại tuyến. Phát âm riêng theo ngôn ngữ. Miệng người minh họa nghỉ khi có người kể. Thiếu mô hình sẽ có hướng dẫn. |
| V6.2–6.3 · P2–3 | PASS | Hai bản TXT gốc, retime, nhãn bản địa, SRT, VTT và định dạng riêng. Bản dịch phải được cung cấp. Thử thêm cặp diễn đạt khác của ròng rọc. Ngôn ngữ ngoài VI/EN và tự dịch NOT_APPLICABLE với cấu hình hiện có. |
| V7.1 · P6 | PASS | Danh sách 150 tiêu đề không tự sinh tác vụ. Lô 6 bản bên dưới xuất thật. Thử tạm dừng, tiếp tục, lỗi một bản và thử lại. Nhận CSV UTF-8/JSON, Excel cần lưu CSV. |
| V7.2 · P7–8 | PASS | Buộc dừng máy chủ thử ở TTS, dựng cảnh, ghép. Phục hồi giữ lần lượt 1, 1, 3 cảnh, một bản xuất. Thử hủy, sửa câu, tốc độ, phụ đề, đổi tiếng và dựng riêng cảnh. |
| V7.3 · P9, P12 | PASS CPU | Lỗi mô hình, codec, thiếu chỗ mô phỏng, tệp hỏng, khóa cache, dọn có bảo vệ. Thử NVENC thật không khả dụng với driver này, thành công NVENC UNVERIFIED. Không sửa driver. |
| V7.4 · Windows và P13 | PASS | Cài lại từ Git ở thư mục tách biệt, Windows start.bat, Chrome ở 390 và 1320/1366 px. Kiểm Origin, đường dẫn, SVG, kiểm tệp tải. Một máy chủ giữ một kho, chỉ lắng nghe loopback. Mở, phát và tải không cần duyệt từng cảnh. |
| V8.1–8.3 · bộ đăng | PASS | Gói nội dung, PNG ngang và dọc, chỉnh tiêu đề và mô tả, clipboard, MP4, nguồn, credits và đối chiếu SHA. Không đăng lên mạng. Mở Explorer tự động UNVERIFIED. |
| P4–5 · độ dài và độ toàn vẹn | PASS | Hai kịch bản riêng được dựng từ đầu và lặp lại cùng cấu hình. 98,625 và 191,917 giây. P5 có bảy nhóm minh họa. Giữ bản đo và bản tinh chỉnh cuối. |
| P14 · độ phủ | PASS trong phạm vi kiểm hình | 150/150 đoạn hai câu, 15 loạt đều 10 PASS, không thiếu dòng, 300 cảnh và 600 hình. 15 phim đại diện, trong đó G01 có hai bản. Không suy rộng sang 150 phim hoàn chỉnh. |
| Nghiệm thu hình và tiếng | PASS trên mẫu | Tự chấm 80–88/100 sau khi xem hình trích và nghe các đoạn mẫu. Kiểm bằng FFprobe và giải mã toàn bộ phim. Không có đánh giá biên tập độc lập. |
| Hồi quy và tài liệu | PASS | [Lệnh thử](TESTING.md), [kiến trúc](ARCHITECTURE.md), [tiến độ](PROGRESS.md), [điểm tiếp tục](NEXT_STEPS.md). 156/156 kiểm thử cuối. Các bài Chrome, lưu trữ và khôi phục chạy riêng. |
| Git | PASS đến mã ứng dụng | origin/main, xác nhận từng lần đẩy bằng ls-remote. Lịch sử và phiếu ghi nhận cuối trên máy trong data/v4/git.jsonl. Xem thêm git log 955ea1e..HEAD. |

### Phiên đang mở khi bàn giao

Phiên đã mở ở 4173 giữ nguyên dữ liệu ban đầu, dùng bản 8.0 trước sửa chi tiết cuối. Chính sách máy chặn yêu cầu dừng tiến trình đó. Bản cuối đã được chạy và kiểm riêng tại [4180](http://127.0.0.1:4180) với kho độc lập trong data/v4/studio-8/data. Có [mẫu ruộng lúa](http://127.0.0.1:4180/#job/5b92d766-5497-4643-8264-46df5781c4fa) tại đây. Không tự sao chép hoặc hợp nhất công việc giữa hai kho. Khi phiên cũ đã đóng, ví dụ sau khi Windows khởi động lại, mở start.bat từ thư mục gốc để dùng mã mới trên kho gốc. Nhãn trạng thái bên trên áp dụng cho mã đã kiểm và sản phẩm đã lưu.

## Phim đã xuất

Các đường dẫn ở đây dùng trên máy nghiệm thu. [Phòng chiếu](../data/v4/index.html) mở bằng Chrome và không cần máy chủ. [Chỉ số và SHA-256](../data/v4/films-final.json) lấy từ tệp thật. [Nhật ký](QA_REPORT.md) có đối chiếu theo giây, nhận xét và các bản trước. Mỗi thư mục phim chứa film.mp4, film.srt, film.vtt, storyboard.json, timeline.json, quality.json, evidence.json, benchmark.json và actual.jpg. Một số hình trích được dùng lại sau khi đối chiếu SHA-256 luồng H.264 trước và sau. Khi hình thay đổi, trích lại từ bản xuất mới.

Cả 18 phim dùng H.264 yuv420p và AAC mono 48 kHz, 24 fps. G01 EN dọc 1080 × 1920, Piper Bryce `en-piper-bryce`. Các bản còn lại ngang 1280 × 720, Piper Quang Huy `vi-piper-2`. Đều ở cấu hình fast. Các cột thời gian tính bằng giây. “Dựng” là lần xuất cuối, “Hình” là số cảnh dùng lại trên tổng số. Lần cuối sử dụng lại toàn bộ giọng. “Mức” là LUFS tích hợp. Điểm chủ quan theo thứ tự khớp lời, nhận diện, bố cục, chuyển động, giải thích, nhịp và âm thanh/chữ. Mỗi tiêu chí 4/5 cho các bản 80 điểm. 83 có nhận diện 5/5. 88 có thêm khớp lời 5/5. Không dùng điểm này làm chứng nhận kiến thức.

| Phim | Dài | Dựng | Hình | Mức | Điểm | Ghi nhận |
|---|---:|---:|---:|---:|---:|---|
| [G01 VI · Vì sao vịt nổi trên mặt nước?](../data/v4/g01-vi9/film.mp4) | 92,96 | 10,17 | 23/23 | -16,1 | 83 | Mặt cắt lông giản lược. Âm cuối “vịt” hơi nhẹ ở đoạn rỉa lông. |
| [G01 EN · Why can ducks float on water?](../data/v4/g01-en4/film.mp4) | 122,00 | 14,30 | 23/23 | -16,5 | 83 | Khung dọc có nhiều khoảng trời. Mốc từ trong câu là ước lượng. |
| [G02 · Đường đi của đàn kiến](../data/v4/g02-2-final/film.mp4) | 22,75 | 13,82 | 0/7 | -16,2 | 80 | Rễ cây chỉ hiện một phần bên mép khung. |
| [G03 · Nước qua mang cá](../data/v4/g03-2-final/film.mp4) | 23,67 | 2,91 | 8/8 | -16,3 | 80 | Tư thế chính diện khi cá quay được cách điệu. |
| [G04 · Nước lên ngọn cây](../data/v4/g04-2-final/film.mp4) | 23,04 | 5,33 | 6/7 | -16,2 | 80 | Vệt hơi nhỏ, nền đồi lặp. |
| [G05 · Cá giữa ruộng lúa](../data/v4/g05-1-final/film.mp4) | 23,42 | 7,11 | 5/6 | -16,2 | 80 | Nhân vật trên bờ xa có kích thước nhỏ. |
| [G06 · Nước ngầm](../data/v4/g06-2-final/film.mp4) | 22,79 | 2,24 | 6/6 | -16,1 | 80 | Kết cấu sỏi lặp. |
| [G07 · Cầu vồng sau mưa](../data/v4/g07-1-final/film.mp4) | 24,29 | 5,19 | 6/7 | -16 | 80 | Độ tách màu phóng đại để dễ quan sát. |
| [G08 · Dầu và nước](../data/v4/g08-1-final/film.mp4) | 23,46 | 2,48 | 7/7 | -16 | 80 | Kích thước giọt và thời gian tách lớp mang tính minh họa. |
| [G09 · Ngón tay ngâm nước](../data/v4/g09-1-final/film.mp4) | 24,79 | 2,30 | 6/6 | -16 | 80 | Hai cảnh cuối giữ hình so sánh, đổi phía nhấn. |
| [G10 · Gió và áo đang phơi](../data/v4/g10-1-final/film.mp4) | 21,42 | 2,24 | 6/6 | -16,1 | 80 | Độ đậm của áo biểu thị độ ẩm tương đối. |
| [G11 · Ròng rọc cố định](../data/v4/g11-1-final/film.mp4) | 24,25 | 2,58 | 7/7 | -16,2 | 88 | Giữ góc máy cố định để so độ dời hai đầu dây. |
| [G12 · Từ lúa đến gạo](../data/v4/g12-1-final/film.mp4) | 22,75 | 2,38 | 7/7 | -16,3 | 80 | Phóng to lớp hạt, không mô phỏng dây chuyền. |
| [G13 · Nhật thực](../data/v4/g13-1-final/film.mp4) | 29,04 | 2,45 | 7/7 | -16,2 | 83 | Sơ đồ giản lược, chưa phân biệt vùng nửa tối. |
| [G14 · Tắc kè bám tường](../data/v4/g14-1-final/film.mp4) | 23,71 | 5,24 | 7/7 | -16,1 | 80 | Có đoạn tĩnh để nhìn rõ điểm bám. |
| [G15 · Sườn đồi khi mất cây](../data/v4/g15-2-final/film.mp4) | 23,38 | 6,66 | 6/6 | -16,1 | 80 | Chỉ minh họa khả năng xói mòn. |
| [P4 · Nước trong vườn](../data/v4/p4-cold-final/film.mp4) | 98,63 | 11,91 | 26/27 | -16,1 | 83 | Phần ôn lặp góc nhìn. |
| [P5 · Hành trình của mưa](../data/v4/p5-cold-final/film.mp4) | 191,92 | 26,67 | 49/52 | -16,1 | 83 | Chuyển từ đồng ruộng sang bầu trời khá nhanh. |

Tổng 20.118 khung. Chênh lệch cuối hai luồng đo được 0 ms ở cả 18 phim, true peak từ −3,2 đến −2,2 dBTP. Đã đối chiếu nguồn, giọng, số khung, tỷ lệ, kiểm SRT/VTT và giải mã cả hai luồng đến hết bằng FFmpeg với -xerror. Mốc bên trong từng câu là ước lượng theo giọng. G01 VI và EN có cùng master, 23 cảnh, 24 và 37 cue.

### Lô kiểm thử P6

[Danh sách tác vụ](../data/v4/batch-report.json) · [Đường dẫn tương đối](../data/v4/batch-films.json). 5 kịch bản thử, 5 loạt, 6 MP4 24 fps. Thử quy trình, không chấm phim ngắn theo thang mỹ thuật. Tập 001 thử lại đến bản 2. Tập 108 chỉ có tiêu đề, tập 150 sai nội dung, tệp rỗng bị chặn. Cặp 103 dùng chung master, 0 lượt gọi dịch vụ. Thời gian dưới đây là trường seconds trong báo cáo lô, không phải thời gian chờ cả hàng đợi.

| Tập và bản | Khung hình | Dài | Dựng | Giọng Piper | Hình |
|---|---|---:|---:|---|---:|
| [001 · vi-wide](../data/ui-kjLmAV/data/1a2aa62d-2fc6-4b2f-98eb-d3e76fa519ef/2/film.mp4) | 960 × 540 | 5,17 | 7,81 | vi-piper-2 | 0/2 |
| [011 · vi-wide](../data/ui-kjLmAV/data/ad72e757-6af8-4a55-8274-f45117f6ebbe/1/film.mp4) | 960 × 540 | 5,54 | 4,13 | vi-piper-2 | 0/2 |
| [021 · vi-wide](../data/ui-kjLmAV/data/2fbdcc36-e580-420b-b509-6c31acdbac38/1/film.mp4) | 960 × 540 | 4,13 | 6,63 | vi-piper-2 | 0/2 |
| [034 · vi-wide](../data/ui-kjLmAV/data/c6436a8c-9153-4a49-81d1-75b43c09e7c0/1/film.mp4) | 960 × 540 | 5,29 | 7,94 | vi-piper-2 | 0/2 |
| [103 · vi-wide](../data/ui-kjLmAV/data/aa660688-88ef-4310-8b87-0d05e99f22be/1/film.mp4) | 960 × 540 | 6,04 | 8,29 | vi-piper-2 | 0/2 |
| [103 · en-tall](../data/ui-kjLmAV/data/1334abd1-9870-49c9-9477-bbb704d60633/1/film.mp4) | 540 × 960 | 6,75 | 7,47 | en-piper-bryce | 0/2 |

### Gói đăng cục bộ P13

- [001 tiếng Việt](../data/v4/packets-vGovvp/may-01-001-vi-sao-vit-co-the-noi-tren-mat-nuoc-vi-16x9-r1-3b916dd3e98d/project-manifest.json) · [Bìa](../data/v4/packets-vGovvp/may-01-001-vi-sao-vit-co-the-noi-tren-mat-nuoc-vi-16x9-r1-3b916dd3e98d/thumbnail-16x9.png)
- [001 tiếng Anh](../data/v4/packets-vGovvp/may-01-001-why-can-ducks-float-on-water-en-9x16-r1-6d8fb3b3b0ca/project-manifest.json) · [Bìa](../data/v4/packets-vGovvp/may-01-001-why-can-ducks-float-on-water-en-9x16-r1-6d8fb3b3b0ca/cover-9x16.png)
- [103 tiếng Việt](../data/v4/packets-vGovvp/may-11-103-rong-roc-giup-nang-vat-nang-bang-cach-nao-vi-16x9-r1-36cc65f2ada5/project-manifest.json) · [Bìa](../data/v4/packets-vGovvp/may-11-103-rong-roc-giup-nang-vat-nang-bang-cach-nao-vi-16x9-r1-36cc65f2ada5/thumbnail-16x9.png)

Ba bộ đã so hash từng tệp. 001 giữ bốn nguồn đi kèm và không đọc URL. Gói 103 để trống nguồn khi không được nhập. Chưa tải lên nền tảng. Rà quyền dùng tài nguyên và nội dung trước khi phát hành.
