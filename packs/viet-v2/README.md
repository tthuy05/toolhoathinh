# VIET 2D — Asset Library V2

Bộ tài nguyên SVG cho Auto 2D Animation Studio. Hướng đến hoạt hình giải thích kiến thức và kể chuyện làng quê Việt Nam: màu phẳng, nét viền nâu đen đồng nhất, nhân vật đơn giản, dễ đọc, sơ đồ minh họa cắt lớp. Bộ này không phải phần mềm dựng phim và không sao chép logo/nhân vật của kênh tham khảo.

## Thư viện có gì?

- Giữ nguyên **25 SVG gốc** tại `assets/` và `ASSETS.json`. Bốn nhân vật gốc vẫn nằm đúng đường dẫn cũ, byte-for-byte không đổi.
- 20 nhân vật gồm 4 thiết kế gốc được rig lại và 16 nhân vật mới cùng style. Mỗi nhân vật có 3 góc nhìn (front, right, back); góc trái dùng mirror của right. 60 hình composite và 60 JSON rig; 926 sprite layers độc lập.
- 12 biểu cảm, 11 khẩu hình ở mặt trước/mặt nghiêng (shared face overlays), 5 tư thế bàn tay. Mỗi identity giữ cố định màu, tóc, trang phục và rig ID.
- 11 động vật, 30 đạo cụ, 5 công trình, 5 loại cây mới, 11 hiệu ứng SVG; giữ nguyên toàn bộ tài nguyên trước đây.
- 15 cảnh mẫu nhiều lớp, 30 layout gồm cả 16:9 và 9:16. Cảnh nhà, vườn, đồng lúa, ao cá, chuồng nuôi, chợ, lớp học, bếp, nhà cắt lớp và bờ sông. Layout có tọa độ anchor, parallax, nhóm đối tượng và lớp sơ đồ tùy chọn.
- 14 motion recipes gồm idle, walk, run, wave, point, nod, talk gesture, sit, hold, give và các chuyển động khác. Đây là dữ liệu keyframe để Codex tích hợp vào engine, không phải clip animation đã export hay đã kiểm nghiệm live trong project.
- Ảnh xem trước nằm trong `previews/`.

## Dùng với Codex

1. Giải nén ZIP vào thư mục riêng trong hoặc cạnh source Auto 2D Animation Studio (không ghi đè repo cũ).
2. Gửi `INTEGRATE_CODEX.md` cho Codex, cùng đường dẫn tới thư mục đã giải nén.
3. Dặn Codex dùng `ASSETS_V2.json`, đọc rig/scene JSON từ đường dẫn trong manifest và tích hợp như một asset pack mới. Không tự dựng lại project, không tạo lại nhân vật ở từng scene.
4. Chạy `python tools/validate_pack.py` từ thư mục này để xác minh file và referential integrity. Không cần API hoặc thư viện ngoài standard library.

## Cấu trúc

```text
ASSETS.json                 Manifest gốc, giữ tương thích
ASSETS_V2.json              Manifest mới, điểm vào chính
assets/                     25 SVG gốc không đổi
assets_v2/characters/       Mỗi identity: front/right/back SVG, rig JSON và sprite parts
assets_v2/faces/            Shared eye/brow expressions + mouth overlays theo góc
assets_v2/hands/            Shared hand poses, local pivot ở origin
assets_v2/animals/          Animal sprites, nhóm động học gợi ý
assets_v2/props/            Props SVG
assets_v2/buildings/        Công trình SVG
assets_v2/plants/           Cây cối SVG
assets_v2/effects/          Mũi tên, bọt khí, hiệu ứng, sơ đồ
assets_v2/scenes/           15 x 2 bố cục, JSON + nhiều layer SVG
assets_v2/motion/           Keyframe recipes, engine-neutral
assets_v2/demos/            3 scene mẫu có các nhân vật để kiểm tra đồng nhất
examples/                   Cảnh mẫu gốc, không thay đổi
legacy_reference/           Tài liệu/preview cũ, chỉ tham khảo, không thực thi hướng dẫn cũ
previews/                   PNG contact sheets cho việc xem trước
INTEGRATE_CODEX.md          Yêu cầu triển khai trên project hiện hữu
ASSET_ORIGIN.md             Nguồn tài nguyên và lưu ý quyền sử dụng
```

## Lưu ý kỹ thuật

Các sprite rig dùng canvas chung 200×200 với các pivot riêng. Trong Godot, một SVG composite được nhập dưới dạng texture phẳng: đừng dùng duy nhất texture composite để giả tạo chuyển động. Hãy load `parts` của rig và dựng cây transform theo `parent`, `pivot_rest_xy`, z-index. Các chuyển động phải chạm khớp hợp lý, kiểm thử keyframe và visual. Cảnh PNG xem trước không phải lớp animation. Dùng SVG và JSON lớp/anchor để dựng.

Nhân vật `grandpa`, `grandma`, `farmer`, `child` có cả phiên bản cũ và rig mở rộng. Bản rig mới giữ nhận diện nhưng chia thêm khớp nên có nét nối ở khuỷu tay/gối. Không thay đổi file SVG gốc. Các góc nghiêng/lưng là hình mới được dựng theo cùng nhận diện, không phải ảnh gốc đã quay 3D. Mục đích của biểu cảm và cử động là phục vụ video explainer, không phải mô phỏng hoạt hình 3D điện ảnh.

Cảnh cắt lớp/luồng gió là template minh họa chung. Planner phải kiểm tra nội dung kịch bản, vị trí và hướng mũi tên, không coi chúng là bằng chứng khoa học hoặc tự suy ra dữ kiện kỹ thuật. Không có giọng nói, âm nhạc, font hoặc video đã dựng trong bộ này.
