# Trạng thái dự án

## 8.0 · TESTED

Mã ứng dụng f782cf3 đã đẩy và đối chiếu với origin/main. [Bàn giao](ACCEPTANCE.md) gồm 18 MP4, sáu bản lô, ba bộ đăng, các mốc và giới hạn. Chạy lại 156/156 và 150/150. Xem [điểm tiếp tục](NEXT_STEPS.md) và các phiếu cục bộ. Phần bên dưới giữ lịch sử tại từng checkpoint.

V3 đã qua M0–M6 trên Windows. Sáu bản MP4 đã qua giải mã và đối chiếu nguồn. Xem [báo cáo V3](QA_V3.md), [hướng dẫn](../README.md) và [checkpoint](NEXT_STEPS.md).

## Mốc V2 ngày 21/12/2026

Đã tích hợp Việt 2D V2 vào ứng dụng hiện có, xuất hai phim và kiểm tra tương thích. Xem [số đo](TESTING.md) và [điểm tiếp tục](NEXT_STEPS.md).

## Ứng dụng trước V2

- M0–M2 đã chạy thiết lập Windows, bốn dáng nhân vật, 16 bối cảnh theo từ khóa, 32 đạo cụ, chuyển động theo khớp và camera. Một số bối cảnh dùng cùng bố cục.
- M3–M4 đã chạy quy tắc song ngữ, hai vai, giọng thật ngoại tuyến, chuyển động miệng theo biên độ, phụ đề, hiệu ứng, nhạc và MP4. Kiểm tra nhà cung cấp tùy chọn bằng test giả.
- M5–M6 đã chạy UI Chrome, lịch sử bản dựng, sửa cảnh, SQLite, worker, hủy và khôi phục. Thư viện nhận PNG hoặc gói ZIP ảnh tĩnh. 
- M7 đã dựng bốn mẫu và bài thử 142,92 giây. Xem TESTING.md. Phạm vi kiểm chứng là ứng dụng chạy local trên máy này. Chưa kiểm tra OpenAI thật, Ollama thật hoặc phim 30 phút.
- Khi bắt đầu tích hợp, nhánh main chưa có commit. Đã lưu phiên bản ứng dụng ban đầu tại 61fe1c2, giữ data và node_modules ngoài Git.

## add verified viet v2 asset library

Mốc trước đã xác minh origin/main (61fe1c2). validate_pack.py và tests/pack.test.js đạt. 1.467 tệp gốc được khóa SHA-256, UI Chrome kiểm tra 20 nhân vật, chuyển góc nhìn và các nhóm ảnh.

## add locked identities and articulated svg rigs

Mốc trước đã xác minh origin/main (b83bfd4). tests/rig.test.js đạt 3/3. So 60 tư thế nghỉ với composite, sai lệch trung bình lớn nhất 0,000119 trên thang kênh 0–255. Kiểm tra mirror tay và ID gốc.

## animate joints and sync faces to speech

Mốc trước đã xác minh origin/main (99a3268). tests/motion.test.js đạt 3/3. Đã xem data/v2-poses.png, kiểm tra chân trụ, 12 tư thế, chuyển sách, thay khẩu hình theo người nói.

## render layered viet scenes in both aspect ratios

Mốc trước đã xác minh origin/main (a2652a0). Đã dựng và xem 30 layout, tests/scenes.test.js đạt. Tách riêng group chuyển động, parallax, vị trí bốn vai, vùng phụ đề.

## connect viet storyboard planning and video export

Mốc trước đã xác minh origin/main (9309ce2). Đã xuất clip dọc V2 34,96 s, 720×1280 H.264 AAC. tests/director.test.js đạt 3/3, Chrome tạo, phát, chỉnh góc, dùng lại 1/2 cảnh và tải 4 loại tệp. Local không gọi API.

## fix viet framing and balance captions

Mốc trước đã xác minh origin/main (72caa13). Đã so khung đầu, giữa từng cảnh và cuối trích từ hai MP4 H.264 AAC bằng tests/qa-v2.js. Bản ngang 1.828 khung và dọc 839 khung. Chỉnh khoảng trống ở ao, sân gà, ngắt phụ đề và bỏ vùng trong suốt khi lưu texture. 28/28 test đạt. Chrome phát lại cả dự án cũ và V2. Đã kiểm tra khôi phục sau khi ngắt và xuất lại từ cache 20/20, 9/9 cảnh. Nhân bản V2 giữ vai theo tên ở dự án gốc.

## keep absent characters across episodes

Mốc trước đã xác minh origin/main (d332ca3). Lưu các vai vắng mặt ngoài danh sách diễn viên từng tập. 29/29 test đạt. Chrome đã đổi giọng An, nhân bản tập không có An, xuất và nhập lại storyboard rồi nhân bản tập có An trở lại. Nhân vật và giọng miền Trung được giữ nguyên. Chạy lại tests/restart.js cho phong cách cũ thành công.

## test mixed queue recovery and preview

Mốc trước đã xác minh origin/main (7046622). Đã chạy tests/restart.js với cả hai thứ tự dự án V2 và cũ. Tải được ảnh JPEG xem trước trong lúc dựng. Sau khi ngắt máy chủ ở cảnh thứ hai, cả hai tác vụ hoàn tất, tác vụ đầu tái dùng một cảnh. Đã thử hủy và kiểm tra Origin.

## Bàn giao

Đã xác minh 2d7d7ea trên origin/main. Cập nhật README và tài liệu kỹ thuật. Chạy lại kiểm tra cả hai MP4. Chrome đã phát từ giữa phim với dự án cũ và mẫu V2 sau khi tải phiên bản máy chủ mới. Các bản xuất, dữ liệu kiểm thử và cơ sở dữ liệu tiếp tục nằm trong data trên máy.

## add local Vietnamese Piper voices

Mốc trước đã xác minh origin/main (68d5524). Cài 5 giọng từ mô hình Piper bằng npm.cmd run voices:install. Xác minh SHA-256, chạy CPU, lấy thời lượng âm vị theo từng lần tạo giọng và lưu cùng WAV. Hỗ trợ chọn giọng và nghe thử. 31/31 bài kiểm thử đạt, Chrome đã phát, chỉnh, nhân bản và nhập lại storyboard. npm audit không báo lỗi với gói chạy thực tế.

## sync V2 lips with timed phonemes

Mốc trước đã xác minh origin/main (f924d99). Âm vị lấy từ chính lần chạy Piper hoặc từ sự kiện eSpeak. Cộng khoảng đệm 100 ms vào mốc theo mẫu PCM. V2 ưu tiên âm khép môi ngắn, trả biểu cảm lúc nghỉ và chỉ tác động lên nhân vật đang thoại. Bổ sung dữ liệu âm vị trong timeline. 36/36 bài kiểm thử đạt, gồm 24 và 30 fps cùng góc sau.

## verify lip sync in rendered samples

Mốc trước đã xác minh origin/main (9a012f1). MP4 720p mới dài 65,29 giây và 30,75 giây. Đã trích 8 khung cận mặt An và làm clip so sánh 16,08 giây từ hai bản ngang. Độ lệch lớn nhất trong phép đối chiếu PCM với âm thanh giải mã là 2 mẫu ở 22.050 Hz. Cache dùng lại 20/20 và 9/9 cảnh. Đã phát cả bản 1 và 2 của dự án mẫu trong Chrome, kiểm tra lại nghe thử và khôi phục storyboard.

## Kiểm tra khẩu hình trong trình phát

Đã đối chiếu mốc 15188b2 trên origin/main. Trình phát V2 đọc timeline theo bản dựng khi mở mục kiểm tra. Có thể xem người nói, giọng, âm vị và khẩu hình, chuyển đến lời thoại và tiến lùi một khung. Chrome đã phát bản 2, về bản 1 rồi trở lại bản 2. Thử màn hình rộng và 390 px. 37/37 bài kiểm thử đạt. Kiểm thử trình duyệt riêng cũng xác nhận nghe thử, xuất video, sửa cảnh và nhập lại storyboard.

## Bàn giao giọng Việt

Đã xác minh 32ecfcb trên origin/main. Cập nhật README, nguồn mô hình, kiến trúc, cách khắc phục lỗi và kết quả kiểm chứng. Kiểm tra bản cài riêng, năm giọng CPU, hai MP4 720p, clip nghe đối chiếu và dự án mẫu có đủ hai phiên bản. Hai lệnh kiểm tra video và âm thanh đều đạt sau lần xuất lại từ cache.

## record explainer baseline

Mốc trước đã xác minh origin/main (bd8d906). M0. Xác nhận 37/37, build.js kiểm 1.467 tệp, 926 lớp. Kiểm tra MP4 và nghe giọng số 2. Không có AGENTS.md ở gốc. Máy i5-12500H, RTX 3050 Laptop, RAM khoảng 16 GiB, trống 162 GB.

## add offline knowledge narration

Mốc trước đã xác minh origin/main (4274728). M1 · node --test tests/knowledge.test.js đạt 2/2. node knowledge.js A 540 xuất data/samples/v3-a-540-wide/film.mp4 440 frame, 18,33 s, 8/8 đoạn vi-piper-2, không viseme. Xem data/m1.jpg thấy sách đến tay An quá sớm, giới hạn bốn người, sẽ sửa ở M2–3.

## plan visual beats from Vietnamese narration

Mốc trước đã xác minh origin/main (0f1444b). M2 · node --test tests/knowledge.test.js đạt 4/4. Kiểm tra tám ảnh data/showAw.jpg từ fixture A, sách đúng chủ và đủ năm vai. Mẫu B–D trong fixtures/knowledge, phân cảnh lưu ý, trích đoạn, offset, hành động và cảnh báo. Chỉ cho provider gợi ý góc máy ở V3.

## stage group actions and prop handoffs

Mốc trước đã xác minh origin/main (59d02e1). M3 · 6/6 test V3. node knowledge.js A 720 xuất data/samples/v3-a-720-wide/film.mp4 440 frame trong 47,82 s. Xem data/m3.jpg và kiểm tra khung dọc. Giữ rig V2, dùng slot tay để chuyển quyển sách, bố trí đến sáu vai. Chưa có inset trang sách.

## add reusable vector diagram assets

Mốc trước đã xác minh origin/main (f3e80b0). M4a · 7/7 test V3 với node --test tests/knowledge.test.js, xem PNG tại data/diagrams. Thêm ba hình giới hạn palette V2 có revision, hash, thumbnail và nhóm Hình kiến thức trong thư viện. Không nhận mã SVG từ input.

## animate cross sections and comparisons

Mốc trước đã xác minh origin/main (86d1a95). M4b · 9/9 test V3, gồm chuyển động theo vùng ảnh khi khóa camera. node knowledge.js C 1080 vertical xuất data/samples/v3-c-1080-vertical/film.mp4, H.264/AAC, 508 frame, 21,17 s, dựng 96,54 s. Soát ảnh dọc data/m4c.jpg và mẫu đất, ao, lá data/showBw.jpg. Đang chạy lần lượt D B A C 720p.

## validate narration and repair cached shots

Mốc trước đã xác minh origin/main (8b1b94f). M5 · 49/49 node --test tests/*.test.js và node build.js đạt. node tests/knowledge-export.js kiểm thử ghi đè một clip cache hỏng, sửa một cảnh, giữ bản trước. node tests/restart.js --knowledge đạt queue, restart, resume, cancel. data/samples/v3-c-1080-vertical/quality.json đủ nguồn 100%, chạy nóng 3,66 s. Xem log data/v3all2.log, v3export.log, v3restart.log. App V3 chạy riêng cổng 4174 do chính sách chặn dừng server V2 trên 4173.

## simplify knowledge settings and previews

Mốc trước đã xác minh origin/main (8b10050). M6a · data/k-ui.log xác nhận Chrome tạo mẫu A từ MD, nghe thử, xem video, báo cáo, khóa loạt phim, giao diện di động, thư viện. tests/viet-browser.js và tests/browser.js đều PASS trong dữ liệu tạm, kể cả nhập lại storyboard V2. Ứng dụng hiện chạy tại 127.0.0.1 cổng 4174.

## fix scene continuity and step labels

Mốc trước đã xác minh origin/main (2719265). M6b · 51/51 node --test tests/*.test.js, node build.js đạt. Xem data/showDw.jpg xác nhận chỉ người làm vườn tưới rau, cận cảnh đủ ba nhãn. Giữ đúng hình chiếc lá trên trang. Tách chương bằng dòng trống, thêm mẫu E cửa và bánh xe. Kiểm tra giải mã PCM, nguồn, mốc cuối SRT bằng tests/qa-knowledge.js.

## open the running knowledge studio

Mốc trước đã xác minh origin/main (f0080cc). M6c · máy chủ V2 cũ trên cổng 4173 chưa dừng được. Khi không đặt STUDIO_PORT, launcher ưu tiên máy chủ V3 đang chạy cạnh cổng mặc định nếu phát hiện bản cũ. STUDIO_NO_BROWSER=1 node launch.js trả 127.0.0.1 cổng 4174. node build.js và kiểm tra kích thước trang trên Chrome 390 px đạt.

## M6 · Nghiệm thu trên Windows

Đã kiểm tra các mốc đến b0bb2a9 trên origin/main. Tệp data/acceptance.log ghi đủ sáu kết quả, data/acceptance-err.log rỗng. A 18,33 s, B 69,08 s, C 21,17 s ở cả hai tỷ lệ, D 192,25 s, DEBCA 316,29 s. Các tệp cuối có đủ lời gốc và SRT, một giọng Quang Huy, không nhép theo lời kể. Mẫu D và bản ghép có một cảnh báo dùng thẻ trích đoạn cho câu hỏi mở, một lần tự căn lại nhãn ở cảnh 39. Chi tiết thời gian và giới hạn trong [báo cáo](QA_V3.md).

## TESTED · add isolated browser and video checks

PUSHED · origin/main xác minh đến 955ea1e. R0 PASS. Xem docs/QA_REPORT.md, ASSET_COVERAGE.md và PERFORMANCE.md. 51/51, build, doctor, Chrome, 6 MP4 đã kiểm lại. Bản sao SQLite, G01 và 150 tiêu đề lưu riêng trong data/v4. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · add shared style and layered pond

PUSHED · origin/main xác minh đến 11ace5d. V4.1 TESTED. 51/51, build, tests/style.js và video pond2. Xem docs/QA_REPORT.md. Không thay gói gốc. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · track actors props and ducks across cuts

PUSHED · origin/main xác minh đến d29adde. V4.2 TESTED. 54/54, vidéo state2 và ảnh so sánh trong data/v4. Giao sách giữ vị trí, cập nhật người cầm, điểm đặt, nhận dạng vịt và trạng thái theo nhịp. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · add bilingual science asset library

PUSHED · origin/main xác minh đến cfc895a. V4.3 TESTED cho catalog. Kiểm tra 132 hình ở 3 mốc, Chrome có 15 nhóm mới, MP4 catalog giải mã được. Mức minh họa theo từng kịch bản cần kiểm riêng. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · validate assets and build missing illustrations

PUSHED · origin/main xác minh đến 8681f4f. V4.4 TESTED. 58/58. node asset-doctor.js xác nhận 132 tài nguyên, 30 mục có lưu ý về quyền. MP4 objects2 dùng lại 4/5 cảnh. Chi tiết trong QA_REPORT. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · reflow science diagrams for vertical video

PUSHED · origin/main xác minh đến b056fe4. V4.5 TESTED. 61/61. Năm bố cục ngang và dọc, kiểm khung MP4 và Chrome với lề dưới 8%. Xem data/v4/framing/matrix.jpg và browser.png. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · animate duck feet preening and diving

PUSHED · origin/main xác minh đến 5b93e6b. V4.6 · vịt. 64/64 rồi 6/6 sau sửa cuối bờ ao. Video duck3 19,67 s, đã xem đá, lông, chân và đường lặn, giữ 8/9 cảnh khi sửa. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · add feather and displacement diagrams

PUSHED · origin/main xác minh đến 01bf789. V4.7 phần mặt cắt ao, lớp lông, so sánh thể tích và giọt nước. Bản Việt thử dài 87,71 giây, cần kiểm lại nhịp đọc. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · add offline English narration

PUSHED · origin/main xác minh đến bd382dd. V6.1 Piper Bryce cùng Quang Huy, kiểm mã mô hình, âm thanh và dấu câu. 72/72, build và Chrome hai giọng. P2 đủ 92,96 s. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · share visual plans across translated scripts

PUSHED · origin/main xác minh đến f4b8bb2. G01 P2–P3. Cùng 23 cảnh, hai giọng, hai thời lượng và hai tỷ lệ hình. Đã so sánh nhận dạng, bản chữ, nhãn, sự kiện và giải mã toàn bộ hai MP4. 75/75. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · export language and aspect variants

PUSHED · origin/main xác minh đến 23fe62b. Đối chiếu lời Anh Việt, chọn bốn biến thể, tạo chung một lượt, tải riêng MP4/SRT/VTT. Kiểm Chrome hai bản thiết bị nâng và 5 test căn lời. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · track pulley travel and eclipse shadows

PUSHED · origin/main xác minh đến d9c0a02. G11 và G13 có clip thực, mốc chuyển động và ảnh kiểm tra. 8/8 test liên kết, hình học và bố cục, Chrome dựng lại cặp ròng rọc. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · animate individual ants along a trail

PUSHED · origin/main xác minh đến df908ec. G02 có 5 cá thể, đường cong, ra vào tổ, râu, chân, thức ăn đi cùng kiến. Hai test mới và MP4 22,75 giây. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · animate swimming and gill exchange

PUSHED · origin/main xác minh đến 39ece01. G03 cá chép 23,67 giây, kiểm bằng MP4, vây, đuôi, dừng, cận cảnh mang, xoay đầu và đàn cá bạc. 83/83 test. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · add root uptake and germination scenes

PUSHED · origin/main xác minh đến c5655f9. G04 và tua nhanh nảy mầm, hai khổ hình, hai phép thử chuyên biệt và hai phim ngoại tuyến. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · animate rice fields and fish trenches

PUSHED · origin/main xác minh đến 27c9513. G05, 562 khung, mực nước động và chuyển động cá trong mương. Kiểm 4/4 test liên quan. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · show groundwater infiltration and rock fractures

PUSHED · origin/main xác minh đến aa5f9b4. G06 mặt cắt nước ngầm, phóng to lỗ rỗng, khe đá, test hướng thấm và bộ kiểm hai khổ, hai ngôn ngữ. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · balance burned subtitle lines

PUSHED · origin/main xác minh đến 92a7836. Sửa ngắt dòng phụ đề, kiểm cảnh G06 cùng mốc 16,69 s. Hai tệp SRT trùng SHA-256. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · animate light paths through raindrops

PUSHED · origin/main xác minh đến d7328dc. G07 Khúc xạ, phản xạ và tách màu, 583 khung. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · animate oil and water separation

PUSHED · origin/main xác minh đến fa7b4b1. G08 Ổn định hai lớp, lắc nhẹ, giọt dầu và nhập lớp. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · show fingertip changes after soaking

PUSHED · origin/main xác minh đến 1c2f0da. G09 Hình bàn tay, ngâm, cận cảnh và so sánh trước sau. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · compare drying shirts in moving air

PUSHED · origin/main xác minh đến a0b2714. G10 Hai điều kiện phơi, gió và hình cận bay hơi. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · animate rice milling stages

PUSHED · origin/main xác minh đến c58049e. G12 Từ hạt thóc đến gạo trắng. Kiểm thứ tự bóc trấu và xát cám. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · animate gecko steps and toe contact

PUSHED · origin/main xác minh đến e8ffe29. G14 chuyển động tắc kè, kiểm cặp chân bám tường và điểm tiếp xúc. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · compare forest cover and exposed soil

PUSHED · origin/main xác minh đến 1b4793c. G15 hoàn thành phim giả định và lần lượt có MP4 đại diện G01–G15. Chưa hoàn thành ma trận 150 đề tài. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · reset scene context across long stories

PUSHED · origin/main xác minh đến 711646e. P4/P5 đầy đủ, sửa ngữ cảnh chuyển chủ đề, đối chiếu các bản dựng mới và dùng lại cache. 98/98 kiểm thử. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · detect script language and preview narration

PUSHED · origin/main xác minh đến f3129b8. V5.1 bảo toàn TXT BOM, CRLF và dấu, đối chiếu nguyên bản và lời đọc, nhận diện VI/EN, kiểm Chrome và 102 test. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · track subjects across actions and negation

PUSHED · origin/main xác minh đến bf5268f. V5.2 nhận diện thực thể, vai, tham chiếu, số lượng và phạm vi phủ định. 105/105 test và phim kiểm trao sách, đá chìm độc lập. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · separate hypothetical and real moon orbits

PUSHED · origin/main xác minh đến 19ddcad. Sơ đồ quỹ đạo song ngữ có trạng thái giả định và số vệ tinh theo lời. 4/4 test quỹ đạo và nhật thực đạt, kiểm tra 8 ảnh từ MP4. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · keep open questions tied to their subjects

PUSHED · origin/main xác minh đến 1b51835. 110/110 kiểm thử đạt. Tách ví dụ có giới hạn, câu hỏi mở và minh họa so sánh. Bảo toàn ngữ cảnh hai phim dài. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · guard storyboard requests with per-job consent

PUSHED · origin/main xác minh đến 9600b51. V5.4 và P11. 115/115 test đạt và Chrome dựng MP4 với đúng một phản hồi mô phỏng cho câu khó. Không gọi OpenAI thật. Đã sửa giữ cảnh ao khi sang chủ đề mới. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · audit decoded motion and visual coverage

PUSHED · origin/main xác minh đến 059f0b3. V5.5 118/118 test đạt. Đã đo 17 MP4, Chrome dựng lại riêng cảnh hai và dùng lại cảnh một. Có ba hồ sơ chất lượng, ảnh đối chiếu từ MP4 và báo cáo theo từng nhịp. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · illustrate preening and limit narration peaks

PUSHED · origin/main xác minh đến 6a8553f. Dựng lại và giải mã G01 hai ngôn ngữ. Nhãn tuyến dầu và giới hạn loài theo nguồn. Đo sau AAC, nghe mẫu và kiểm tra khung hình, 0 fetch. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · add pronunciation dictionaries to voice controls

PUSHED · origin/main xác minh đến 6e0c3c7. Từ điển phát âm theo ngôn ngữ cho đối chiếu nguồn, nghe thử và xuất một hoặc nhiều phiên bản. Hai lượt Chrome đạt và không gọi mạng. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · persist queue stages and recover interrupted renders

PUSHED · origin/main xác minh đến 7ad746b. V7.2, P8. Khóa SQLite theo tiến trình, lưu vị trí và giai đoạn, tạm dừng và hủy chờ worker xác nhận. Ba thử nghiệm ngắt máy chủ Windows đều khôi phục đúng một bản và chạy tiếp tác vụ khác. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · add batch rendering and episode backlog

PUSHED · origin/main xác minh đến 00e7009. V7.1 nhập nhiều tệp, lưu bản thiết lập, chờ nội dung, xem và điều khiển lô, tải báo cáo. Chrome dựng 6 bản từ 5 kịch bản. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · reuse rendered shots across audio mixes

PUSHED · origin/main xác minh đến fda9d40. V7.3 tách khóa âm thanh và hình, ghi tốc độ và kiểm tra bộ mã hóa thật. 129 bài đạt, 8 MP4 kiểm sửa cảnh. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · protect active files during cache cleanup

PUSHED · origin/main xác minh đến e6ed4f8. Dọn có xác nhận từng dự án theo tuổi và dung lượng. Ghim và bảo vệ lần dựng gần nhất. Giữ lịch sử API. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · check studio version on windows startup

PUSHED · origin/main xác minh đến 35c74b1. V7.4 start.bat nhận diện phiên bản, chẩn đoán, mẫu mới, kiểm tệp và giới hạn gọi local. Hồi quy V2 qua Chrome. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · export verified video packages locally

PUSHED · origin/main xác minh đến 59a6190. V8.1 kiểm phim, phụ đề và mã tệp, tải từng phần bộ đăng theo phiên bản và mở thư mục. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · generate cover choices from saved scenes

PUSHED · origin/main xác minh đến c095fa7. V8.2 chọn và tải ảnh 1280×720 hay 720×1280 từ cảnh lưu. Đã xem các ảnh tập 001 và 103. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · preview and copy localized posting text

PUSHED · origin/main xác minh đến 180aacc. V8.3 gói 001 song ngữ và 103 có ảnh, từ khóa, nguồn đúng đầu vào. Chrome sao chép và tải metadata thành công. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · animate animal behavior and insect habitats

PUSHED · origin/main xác minh đến e8f685f. P14 001–030 kiểm 60 cảnh nhỏ và MP4 fauna. Sửa nhận nhầm vai người và cá voi. Hồi quy 139/139. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · animate plant growth and earth processes

PUSHED · origin/main xác minh đến b3c61a0. P14 031–060. Hướng kéo gầu theo lời, giữ tiến trình giữa cảnh. Đã đo lại P1. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · illustrate weather food and body changes

PUSHED · origin/main xác minh đến f3611f5. P14 061–090 thêm sơ đồ thời tiết, thực phẩm và biểu hiện quan sát được. 145/145 đạt. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · animate machines and manufacturing steps

PUSHED · origin/main xác minh đến 980c43b. P14 091–120 đạt 30/30. Xác minh guồng nước, thang máy và xe đạp trên MP4, 148 bài kiểm thử đạt. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · animate lunar phases and wildlife behavior

PUSHED · origin/main xác minh đến 50c7539. P14 121–150 đạt 30/30. 16 kiểm thử chuyên đề đạt sau khi khóa chuyển động địa cầu qua điểm cắt. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · fix leaf reflection and verify topic coverage

PUSHED · origin/main xác minh đến 984afd0. P14 150/150 kịch bản nhỏ, 300 cảnh và 600 khung, 153/153 unit. V1 vẫn sửa riêng cảnh và dùng lại 4/5. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · match named objects and motion in diagrams

PUSHED · origin/main xác minh đến 7e5181c. P14 150/150 và 156/156, dựng lại 14 đoạn ngắn G02–G15 bằng bộ trộn mới. Kiểm mắt các đoạn đổi hình. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · document studio acceptance and final exports

PUSHED · origin/main xác minh đến f782cf3. Đã kiểm 18 phim chính, 6 bản hàng loạt, 3 gói đăng. Đã thử lại Chrome trên ứng dụng f782cf3, xác minh 49 phiếu mã đến mốc đó. Phiếu đồng bộ cục bộ ở data/v4/git.jsonl.

## TESTED · tách kho và đóng máy chủ 8.1

PUSHED đến 50f3c19. start.bat nhận diện đúng thư mục data, tab cũ không ghi được sang phiên khác, bản nháp tách theo kho. Cài đặt có lệnh đóng khi hàng đợi rảnh. 157/157, Chrome và khôi phục khi dựng đạt. Xem [QA](QA_REPORT.md) và phiếu đẩy tại data/v4/git.jsonl.

## TESTED · xem phân cảnh trước khi dựng

PUSHED đến 948d3f3. Thêm xem trước bằng bộ vẽ cục bộ, chọn cảnh và sửa lời, giữ thao tác tạo trực tiếp trên máy tính và màn hình nhỏ. node build.js, 160/160, kiểm Chrome và giải mã MP4 tiếng Việt đạt. Xem [QA](QA_REPORT.md). Bước tiếp theo là xử lý hành động ròng rọc trong lời kể nối tiếp và phủ định.

## TESTED · lệnh kéo, dừng và hạ ròng rọc

PUSHED đến f824b37. Duy trì vị trí tải qua các câu nối tiếp tiếng Anh và tiếng Việt, phân biệt tên cơ cấu với động tác, kiểm tra phủ định và đổi chủ đề. 163/163 kiểm thử, build, 150/150 kịch bản ngắn, Chrome và MP4 dọc tiếng Anh đã kiểm. Hai phim và số đo ở [QA](QA_REPORT.md). Phiếu nhận sau khi đẩy ở data/v4/git.jsonl.
