# Mây Studio 8.1 · Hoạt hình 2D

[Viết lời dẫn từ chủ đề, biên tập và kiểm tra phim](docs/STORY.md)

Tạo phim minh họa từ kịch bản tiếng Việt hoặc tiếng Anh trên Windows. Ứng dụng chạy trên máy, dùng CPU và mở trong trình duyệt.

[Video nghiệm thu và kết quả](docs/ACCEPTANCE.md) · [Phạm vi 150 bài thử](docs/ASSET_COVERAGE.md) · [Hàng loạt](docs/PRODUCTION.md)

Trên máy đã dựng mẫu, mở **data/v4/index.html** bằng Chrome để xem phim, phụ đề, ảnh bìa và báo cáo ngay cả khi máy chủ đã tắt. Các tệp này và giọng đọc nằm ngoài Git.

## Bắt đầu

Máy thử dùng Windows, Node.js 24.20.0 kèm npm, FFmpeg và ffprobe 9.0.2 có libx264 và AAC trong PATH. Cài Node.js 24 LTS và FFmpeg nếu thiếu. Không cần Python, Godot, GPU hay tài khoản dịch vụ.

Nhấp đúp **start.bat**. Nếu chưa cài thư viện, ứng dụng chạy setup.bat qua npm theo package-lock.json, cần mạng ở bước này. Trình cài không tự tải mô hình. Vào **Cài đặt** xem phiên bản, cổng, dung lượng, bộ mã hóa và giọng có sẵn. Nếu thiếu giọng và đồng ý tải về, chạy riêng lệnh tương ứng trong PowerShell ở thư mục này, sau đó tải lại trang.

- Tiếng Việt, gồm Quang Huy, khoảng 77 MB · `npm.cmd run voices:install`
- Tiếng Anh Mỹ, Bryce, khoảng 64 MB · `npm.cmd run voices:install:en`

Chạy `.\doctor.bat` để kiểm tra ngoài giao diện. Sau khi cài, Local dùng được ngoại tuyến. Mở [Mây Studio](http://127.0.0.1:4173) nếu trình duyệt chưa tự mở. Để đổi cổng, đặt $env:STUDIO_PORT='4180' trước khi chạy. Chỉ chạy một máy chủ cho cùng thư mục data. Đóng tab vẫn tiếp tục dựng. Muốn dừng máy chủ, vào **Cài đặt → Đóng Mây Studio**. Chờ dựng xong hoặc tạm dừng các tác vụ trước khi đóng. Lần sau mở lại bằng start.bat.

Từ 8.1, start.bat kiểm tra cả thư mục dữ liệu khi tìm máy chủ đã mở. Nếu cổng mặc định thuộc kho khác, ứng dụng thử 4174 và 4175. Bản nháp và thiết lập nằm riêng theo kho trong từng trình duyệt và cổng. Nếu từng dùng 8.0, mở Cài đặt trên cổng cũ để chép bản nháp và thiết lập cũ vào đúng kho. Thao tác cần xác nhận và giữ lại bản 8.0.

## Tạo video kiến thức

1. Chọn **Tạo video**. Dự án mới dùng **Video kiến thức · một giọng nam**. Mở một bản nháp đã lưu có thể khôi phục chế độ khác.
2. Dán nội dung hoặc bấm **Nhập tệp** để chọn TXT, MD hay DOCX. Có thể chọn **Ròng rọc** để thử. Viết câu tự nhiên, dùng dòng trống để chuyển chương. Không cần gắn thẻ nhân vật.
3. Giọng mặc định là **Quang Huy**, Piper tiếng Việt `vi-piper-2`, cao độ 50. Bấm **Nghe thử**, chỉnh tốc độ, âm lượng, phụ đề và tỷ lệ dọc nếu muốn. **Lưu mặc định** lưu thiết lập trên trình duyệt. **Nhân bản** giữ giọng, tốc độ, âm lượng và nhận diện nhân vật cùng tên trong loạt phim.
4. Muốn kiểm tra hình trước, bấm **Xem phân cảnh**. Dùng phím ← →, chọn ảnh hoặc nhảy thẳng tới số cảnh. **Sửa lời** chọn đoạn văn tương ứng trong kịch bản khi xác định được vị trí. Đọc các lưu ý về cảnh cần hình minh họa. Ảnh tĩnh được vẽ tại máy theo khổ, phụ đề và chế độ hiện tại. Nhịp tạm tính theo số từ, chưa tổng hợp tiếng. Có thể bỏ qua bước này.
5. Bấm **Tạo video** một lần. Xem tiến độ, phát phim, tải MP4 hoặc SRT. Tắt phụ đề sẽ bỏ chữ ghi trực tiếp lên hình, vẫn giữ tệp SRT riêng. Mở **Kiểm tra chất lượng** để xem ảnh từng cảnh và cảnh báo. Trình sửa phân cảnh cho phép thay góc máy, hướng nhìn, tâm trạng, ánh sáng và thời gian giữ hình.
6. Khi muốn dựng lại, chọn **Sửa kịch bản** hoặc **Dựng lại**. Ứng dụng lưu phiên bản, dùng lại các cảnh không đổi. Xóa cache sẽ khiến lần dựng sau cần tính lại.

Xem phân cảnh dùng được cho cả hội thoại. Mỗi lần nạp tối đa sáu ảnh, không lưu dự án hay ghi cache ảnh. Nếu chọn Ollama hoặc OpenAI, bản xem trước vẫn dùng quy tắc Local. Đóng cửa sổ xem trước để kiểm tra thiết lập và cấp quyền trước khi dựng bằng dịch vụ đã chọn.

Ứng dụng đọc cả phần lời trong ngoặc kép bằng giọng kể, không đổi lời thoại thành lời gián tiếp. Chữ và dấu trong nguồn được giữ làm phụ đề. Bản phát âm riêng mở rộng một số đơn vị và chữ viết tắt. Các vai minh họa giữ nét mặt, không nhép theo người kể. Chọn **Nâng cao · hội thoại** để dùng nhiều giọng và khẩu hình âm vị như trước.

Chế độ local dùng mô hình và hình vẽ trên máy. Ollama và OpenAI là tùy chọn trong phần nâng cao. Mô hình chỉ được chọn trong các gợi ý hợp lệ của từng cảnh. Bộ quy tắc xác định hướng mũi tên. Chế độ kiến thức hỗ trợ đến sáu vai trong khung, phù hợp nhất với chủ đề làng quê, cây trồng, nước, sinh hoạt và đồ vật trong thư viện. Nếu thiếu minh họa, công cụ có thể dùng thẻ trích đoạn hoặc tư thế nghỉ và báo lý do.

Thử kịch bản [ròng rọc tiếng Anh](fixtures/knowledge/lift.en.txt) với khung dọc. Cảnh đầu giới thiệu cơ cấu, hai cảnh sau kéo dây và nâng vật. Với các câu như “Đừng kéo dây” hoặc “Stop pulling”, kiện hàng giữ vị trí. Mẫu minh họa ròng rọc cố định. Khi đổi chủ đề, nên nêu rõ vật mới rồi kiểm tra hình trước khi xuất.

### Hai ngôn ngữ và nhiều tập

Chọn tiếng Việt hoặc tiếng Anh theo văn bản. Có thể nhập bản tiếng Anh đi kèm để dựng nhiều phiên bản chung cảnh với nhịp đọc riêng. Kiểm tra ghép đoạn và từ điển phát âm trước khi dựng nếu cần. Ứng dụng không tự dịch khi thiếu bản lời.

Trong **Hàng loạt**, nhập nhiều tệp như 001.vi.txt và 001.en.txt, kiểm tra thiết lập rồi chọn **Tạo tất cả**. Xem [hướng dẫn CSV, lưu cấu hình và thử lại](docs/PRODUCTION.md). Trong **Dự án**, chọn **Bộ nhớ đệm** để ghim hoặc xem trước tệp có thể dọn. Mặc định giữ tệp lần dựng gần nhất. Giữ tác vụ ở trạng thái tạm dừng nếu muốn tiếp tục sau. Không tắt máy để chờ xuất phim. Mở lại start.bat để kiểm tra và tiếp tục sau sự cố.

### Chuẩn bị đăng

Mở bản dựng kiến thức đã hoàn tất, chọn **Bộ đăng video**, kiểm tra tiêu đề, mô tả trích từ phần mở đầu và thẻ gợi ý. Điền URL nguồn công khai và ghi công nếu có. **Xem ảnh bìa** để chọn tư thế, hoặc bỏ chọn chữ tiêu đề. **Tạo bộ đăng** sao chép đúng phiên bản hiện tại vào `data/<mã dự án>/exports/` và kiểm tra lại phim. Cần dung lượng cho thêm một bản MP4. Có thể tải từng tệp hay mở thư mục. Nút sao chép dùng clipboard của máy. Ứng dụng không gửi video đi, hãy rà soát bản quyền và nội dung trước khi đăng. [Các điều khoản cần lưu ý](docs/ASSET_LICENSES.md).

### Tự dựng mẫu và đối chiếu kết quả

~~~powershell
node knowledge.js A 720
node knowledge.js B 720
node knowledge.js C 720
node knowledge.js C 1080 vertical
node knowledge.js D 720
node knowledge.js DEBCA 720
node tests/qa-knowledge.js
~~~

Nếu đã có bản xuất, knowledge.js tạo thư mục có hậu tố thời gian. Lệnh kiểm tra V3 mặc định đọc các bản ban đầu. Thư mục `data/samples/v3-b-720-wide` chứa phim B, `film.srt`, `storyboard.json`, `timeline.json`, `quality.json`, `frames.jpg` và `benchmark.json`. Kiểm tra riêng mẫu B bằng `node tests/qa-knowledge.js b-720-wide`. Tệp `acceptance.json` ghi kết quả kiểm tra độc lập. Xem [số đo, nguồn và giới hạn V3](docs/QA_V3.md).

## Giọng Việt và khẩu hình trong chế độ hội thoại

- Chọn **Piper · tự chia giọng theo vai** ở **Bộ đọc tiếng Việt**. Ứng dụng dùng CPU trên máy sau khi cài, không cần khóa API. Bản nháp mới dùng Piper nếu đã cài mô hình. Dự án cũ giữ cấu hình trước đó đến khi bạn lưu bản mới.
- Mở **Giọng kể và hình ảnh** để thử câu đầu của kịch bản. Trong **Nhân vật**, chọn giọng cho từng vai và bấm **Nghe thử**. Lựa chọn ở từng cảnh được ưu tiên trước giọng của vai. Chọn **Tự động** cho cảnh và **Tiếng Việt** cho vai để dùng bộ đọc chung.
- Trong mẫu làng quê, Ngọc Lan đọc lời kể, Minh Anh đọc lời bà, Quang Huy đọc lời ông và Thu Hà đọc lời An. Còn có giọng Yến Nhi để chọn. An dùng giọng đã nâng cao độ. Tốc độ mặc định 155 là mức tham chiếu, số từ thực tế phụ thuộc giọng, dấu câu và độ dài câu.
- Với phim V2 mới, mở **Kiểm tra khẩu hình** bên dưới trình phát. Bấm **Đến lời thoại** để dừng ở khung bắt đầu nói, dùng **Khung trước** và **Khung sau** để so người nói, âm vị và dáng miệng. Số khung trong giao diện tính từ 1. Phim cũ vẫn phát được. Chọn **Lưu và dựng bản mới** để tạo dữ liệu âm vị cho phiên bản mới.
- Nếu tải giọng thất bại, chạy `npm.cmd run voices:install` rồi tải lại trang. Có thể chọn **eSpeak NG** để dùng giọng cơ bản đi kèm.

## Dựng phim với thư viện Việt 2D V2

1. Trong **Tạo video**, chọn mẫu **Một ngày ở làng · V2**. Với kịch bản riêng, chọn phong cách **Làng quê Việt · V2**. Giữ chế độ **Local** để dựng hoàn toàn trên máy.
2. Chọn độ phân giải và đánh dấu **Dọc 9:16** nếu muốn. Bấm **Tạo video**. Ứng dụng tự chọn diễn viên, đạo cụ, góc máy và bố cục. Bản dọc có bố cục riêng cho từng bối cảnh.
3. Trong **Dự án**, mở **Nhân vật** để đặt giọng cho từng vai. Có thể chỉnh **Góc nhân vật** và **Sơ đồ** theo cảnh. Chọn **Lưu và dựng bản mới** để giữ cả bản trước.
4. Bấm **Nhân bản** khi làm tập tiếp theo. Dùng lại tên để nhân vật giữ nguyên ngoại hình và giọng đã đặt, kể cả khi vắng mặt ở tập giữa. Tệp `storyboard.json` cũng lưu những vai này.

V2 có 20 nhân vật, mỗi nhân vật có ba góc nhìn. Góc trái dùng bản lật của góc phải. Có tối đa bốn người trong một cảnh. **Thư viện** hiển thị hình thật của các vai, 15 bối cảnh, biểu cảm, khẩu hình, đạo cụ, cây, con vật và hiệu ứng. Các dự án tạo bằng phong cách cũ vẫn dùng bộ dựng cũ.

Khi viết lời dẫn cho sơ đồ, nêu rõ đối tượng và hướng. Ví dụ “Trong hình cắt lớp ngôi nhà mùa hè, luồng gió thổi từ trái sang phải.” Bộ dựng chỉ minh họa nội dung kịch bản. Nên kiểm tra hướng mũi tên và nhãn khi làm phim giải thích.

### Xuất lại hai phim mẫu với Piper ở 720p

~~~powershell
node viet-smoke.js --piper
node viet-smoke.js --piper --vertical
node tests/qa-v2.js --piper
node tests/qa-speech.js
~~~

Mẫu ngang nằm ở `data/samples/v2-village-piper/`, mẫu dọc rút gọn ở `data/samples/v2-vertical-piper/`. Mỗi thư mục có MP4, SRT, storyboard và timeline. Sau khi kiểm tra có thêm `storyboard.jpg`, ảnh cận mặt `visemes.jpg` và số đo `sync.json`. Chạy lại sẽ cập nhật đầu ra của hai mẫu này. Bỏ `--piper` để dựng vào thư mục riêng bằng eSpeak NG. Lệnh `node tests/compare-voices.js` ghép các câu thoại từ hai phim ngang có sẵn thành `v2-village-piper/compare.mp4`. Xem [kịch bản](fixtures/scripts/viet_v2_day.txt) và [kết quả đo](docs/TESTING.md).

## Nhập kịch bản và quản lý bản xuất

1. Chọn **Tạo video**, chọn mẫu **Ông và An** hoặc nhập TXT, MD, DOCX. Dán văn bản trực tiếp cũng được. Nên ghi rõ tên người nói và dùng dấu ngoặc kép cho lời thoại nhiều câu.
2. Chọn 540p để thử nhanh, 720p hoặc 1080p để xuất. Mặc định ngang 16:9, 24 fps. Đánh dấu **Dọc 9:16** nếu cần. Bấm **Tạo video**.
3. Xem video tại **Dự án** và tải MP4, SRT, JSON. Chọn một cảnh, đổi hành động, giọng, đạo cụ hoặc máy quay rồi bấm **Lưu và dựng bản mới**. Các phong cách cũ dùng dáng và mã ngoại hình để giữ nhận dạng. Dùng nút lên xuống để đổi thứ tự.
4. Các bản xuất đã kiểm tra được lưu ở `data/<mã dự án>/<số bản>/film.mp4`. Cùng thư mục có film.srt, storyboard.json, timeline.json và ảnh từng cảnh. Không sửa trực tiếp trong cache. Sửa kịch bản sẽ lập lại phân cảnh bằng quy tắc. Nhập storyboard.json từ ứng dụng để phục hồi lựa chọn cảnh trên cùng phiên bản. Ảnh người dùng cần còn trong thư viện.
5. Trong Thư viện có thể nhập PNG hoặc ZIP chứa manifest.json dạng `{"images":["anh.png"]}` cùng các tệp được liệt kê. Đây là ảnh minh họa tĩnh. Chọn mã ảnh trong mục giọng kể và hình ảnh. Giới hạn tệp 6 MB, mỗi cạnh ảnh 3.000 px. Chỉ nhập nội dung bạn có quyền sử dụng.

Ví dụ

> Lan bước ra sân và mỉm cười.  
> Lan: “Chào Minh! Bạn đang đọc gì vậy?”  
> Minh: “Mình đang đọc truyện.”  
> Minh đưa quyển sách cho Lan.

## Chế độ và dữ liệu

- Local là mặc định. Piper và eSpeak NG tổng hợp âm thanh trên máy. Không gửi nội dung ra dịch vụ ở chế độ này. Thử giọng trước, chọn ngôn ngữ rõ ràng nếu văn bản không dấu.
- Ollama là tùy chọn. Dùng model đã cài cục bộ trên 127.0.0.1:11434. Nếu lỗi, ứng dụng dùng quy tắc.
- OpenAI mặc định tắt. Máy chủ nhận OPENAI_API_KEY từ môi trường lúc chạy hoặc khóa phiên tạm trong Cài đặt. Không điền khóa vào mã, kịch bản hoặc file dự án. Để dùng, bật quyền trong Cài đặt, chọn Hybrid hoặc OpenAI, nhập model, giá trên một triệu token, ngày giá, ngân sách USD và giới hạn lượt, token rồi cho phép riêng lần dựng. Hybrid chỉ gửi cảnh có độ tin cậy thấp. OpenAI gửi từng cảnh để chọn chỉ dẫn minh họa. Chi phí hiển thị là ước tính. Tắt quyền sẽ chặn lượt mới, lượt đã gửi có thể tính phí. Dựng lại dùng phân cảnh hiện có, không tự gọi trả phí. Không hỗ trợ cloud TTS, ảnh hoặc video.
- Dữ liệu dự án, bản nháp trình duyệt và SQLite lưu cục bộ dưới dạng đọc được. Thư mục làm việc này nằm trong OneDrive. Windows có thể đồng bộ các tệp theo cấu hình của bạn. Với kịch bản riêng tư, đặt cả thư mục ứng dụng ngoài vùng đồng bộ trước khi dùng. Chỉ dùng trên máy cá nhân tin cậy, tránh chia sẻ cổng qua proxy.
- Giới hạn 30.000 ký tự, 400 cảnh, 30 phút đầu ra, một tác vụ dựng tại một thời điểm. V2 có 20 danh tính cho một loạt phim, tối đa bốn vai cùng cảnh. Bộ dựng cũ cho phép 50 vai, tối đa hai vai cùng cảnh. Chưa kiểm chứng sát ngưỡng 30 phút. Quy tắc có thể nhận nhầm vai. Giọng tổng hợp có thể đọc sai chữ viết tắt và tên riêng. V2 ghép các âm vị có dáng môi gần nhau vào cùng một hình miệng. Bộ dựng cũ dùng biên độ.

Xem [kiểm thử](docs/TESTING.md), [khắc phục sự cố](docs/TROUBLESHOOTING.md), [tài nguyên](docs/ASSET_LICENSES.md) và [kiến trúc](docs/ARCHITECTURE.md).
