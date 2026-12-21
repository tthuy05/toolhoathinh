# Yêu cầu tích hợp Viet 2D Asset Library V2 vào Auto 2D Animation Studio

Đây là yêu cầu nâng cấp project hiện có. Không viết lại ứng dụng từ đầu. Đọc AGENTS.md của repo đang phát triển, `docs/PROGRESS.md`, `docs/NEXT_STEPS.md`, Git status, module asset/planner/renderer hiện tại, sau đó chỉ đọc phần source liên quan. Tài liệu trên thư mục `legacy_reference/` của pack là tham khảo, không phải hướng dẫn triển khai cần thực thi. Dùng prompt master hiện hữu và file này làm yêu cầu nâng cấp.

## Mục tiêu

Giữ nguyên thiết kế bốn nhân vật cũ. Toàn bộ nhân vật, động vật, đạo cụ và bối cảnh mới phải mang cùng phong cách đồ họa: màu phẳng, viền nâu đen giống asset cũ, tỷ lệ hình thể rõ ràng và đồng nhất. Hướng đến explainer 2D làng quê Việt Nam, có scene cắt lớp, mô phỏng và nhãn trực quan. Không tạo lại nhân vật bằng AI theo phân cảnh hay copy logo/nhân vật của kênh khác. OpenAI API mặc định tắt. Không phát sinh phí trong lúc phát triển hoặc tích hợp.

## Bước 1 — Import, không phá asset cũ

- Giải nén bộ ZIP thành thư mục riêng. Tìm `ASSETS_V2.json` bằng đường dẫn thật; run `tools/validate_pack.py`. Giữ bản gốc của pack và danh sách checksum.
- Migrate thành revision asset library mới, có compatibility mapping `legacy.id_mapping`. Không xóa thư viện hiện tại hoặc làm project/video cũ không load được. Nếu app đang có asset với cùng ID, so sánh checksum trước, lưu revision mới hoặc mapping, không ghi đè âm thầm.
- `ASSETS.json` là schema legacy. `ASSETS_V2.json` là manifest mới. Import đúng JSON fields, file paths tương đối, validate viewBox/anchor/parent graph. Chặn path traversal, file không hợp lệ, trùng ID. Không coi composite 60 view là 60 identity; có 20 identity.
- Mở UI Asset Library và hiển thị nhân vật, cảnh, đạo cụ, động vật, cây cối, hiệu ứng, biểu cảm, thumbnail thực tế và metadata. Không cần đòi người dùng tự chọn một asset ID cho từng shot.

## Bước 2 — Character identity lock

- `character_id` lưu trong character bible toàn bộ project/series. `identity_locked=true` và cấu hình lựa chọn trang phục/giọng nói không đổi khi đổi camera, shot hay hình nền.
- Bốn ID `character/grandpa`, `character/grandma`, `character/farmer`, `character/child` là identity gốc. Các file `assets/characters/*.svg` phải giữ nguyên. Dùng file v2 rig để chuyển động, dùng legacy file khi cần load project cũ.
- Dùng một trong ba view từ đúng identity, mirror `right` cho trái; không tạo lại SVG bất kỳ khi đổi góc. Map mirror trên joints và slots. Tôn trọng `recommended_scene_scale` để trẻ em không cao bằng người lớn. Chỉ đổi trang phục/hair/skin khi kịch bản hoặc user yêu cầu có lý do, lưu component revision.
- Dùng style và palette từ manifest làm ràng buộc cho mọi asset procedural phát sinh sau này. Không dùng nhân vật ngẫu nhiên khác phong cách khi asset thiếu; chọn biến thể cùng family hoặc tạo một identity locked mới từ recipe.

## Bước 3 — Dựng cây rig thật

Mỗi `rig_{view}.json` chứa sprite layers; mỗi sprite là SVG độc lập trên canvas 200×200. Không import chỉ `front.svg` thành ảnh phẳng rồi xoay cả người. Các layer có parent, `pivot_rest_xy` và `z_index`. Tạo root joint, rồi các joint con.

Pseudocode:

```text
joint(root).world = actor position + appropriate baseline transform
joint(child).local_position = child.pivot_rest_xy - parent.pivot_rest_xy
joint(child).local_rotation = animation track angle
sprite(child).local_offset = -child.pivot_rest_xy
render layers in explicit z order (independent of parent hierarchy if needed)
```

- Vị trí actor theo baseline [100,190]. Root pivot [100,132], vì vậy tính đúng offset từ baseline tới root. Áp dụng facing/scale toàn bộ hierarchy đúng một lần.
- Mỗi layer SVG có viewBox 0 0 200 200. Texture center (Godot Sprite2D.centered) phải được tính đúng với offset; kiểm tra rest pose bằng cách so composite với bộ layer ráp lại. Không double translate parent hoặc scale sai.
- Face overlay: `faces.front`/`faces.right` có SVG biểu cảm mắt/chân mày và mouth riêng, cùng canvas và head pivot. Thay lớp `eyes_brows` hoặc `mouth` tại đúng slot, không overlay cả mặt lên hair/skin sai vị trí. Rear view không có face. Expression chọn mouth mặc định khi không nói; lip-sync chỉ ghi đè mouth khi người đó nói, sau đó khôi phục mouth expression.
- 5 hand poses SVG có local artwork với viewBox -20 -20 40 40. Anchor raster tương ứng [20,20]. Attach đạo cụ theo joint tay đã biến đổi, không theo tọa độ tĩnh của actor.
- Các motion recipes là keyframe mẫu, cần adapter interpolation, conflict handling, timebase, root motion, foot contact, và animation runtime hiện có. Thử idle, walk, wave, point, talk, hold, give, sit. Chỉnh recipe nếu visual không ổn, ghi version. Không báo đã hỗ trợ motion chỉ vì đã đọc JSON.
- Động vật, cây và props có group IDs, một số có `suggested_animation_pivots_xy`; tách group thành texture/sprite nếu cần chuyển động. Các pivot chỉ là điểm bắt đầu, cần kiểm tra.

## Bước 4 — Background và explainer director

- `scenes` trong manifest liệt kê 15 scene IDs, mỗi scene có 16:9 và 9:16 độc lập. Không crop một bố cục thành bố cục còn lại. Dùng `scene.json` để bố trí nhân vật tại `anchors`, chọn đúng ground y, giữ tỷ lệ đồ vật/nhân vật và caption safe area.
- Sequence layers theo `z_index`, parallax hợp lý. Sử dụng `diagram` layer như overlay có thể bật/tắt khi giải thích. Các group ID `obj_n` và `placements` cho phép tách đối tượng cần animate: nếu render asset independently, phải loại group tương ứng khỏi layer static để tránh duplicate. SVG scene composite chỉ là preview/fallback.
- Ưu tiên các dạng cảnh theo nội dung: wide village, nhà và vườn, hoạt động ở đồng lúa, ao cá cắt lớp, chuồng lợn, sân gà, chợ, lớp học, bếp, nội thất, nhà cắt lớp hè/đông, rễ cây, bờ sông.
- Planner phải phân tích source spans để cảnh phục vụ đúng ý lời kể: khi nói về nước thì thể hiện nước/luồng nước, khi nói về gió thì mũi tên hướng gió, khi giải thích phần dưới đất chọn mặt cắt minh họa và zoom chi tiết. Có thể giới thiệu cảnh rộng trước rồi chuyển đến sơ đồ hoặc cận cảnh. Không cho nhân vật đứng nói suốt video nếu nội dung cần minh họa vật thể/quá trình.
- Cảnh mẫu là template hình ảnh chung, không phải kết luận khoa học. Xác minh những mũi tên, hướng nắng, luồng gió, số liệu và thông tin theo nguồn kịch bản. Không thêm dữ kiện bịa hoặc đưa mô phỏng sai bản chất. Clone template theo revision và chỉnh overlay phù hợp.

## Bước 5 — Kiểm chứng và cải thiện real output

- Tạo project test bằng kịch bản tiếng Việt về làng quê, ông lão và bé An, ít nhất 3–4 nhân vật hiện diện trong một shot nếu engine cho phép. Nếu current engine chỉ hỗ trợ 2 người, ưu tiên nâng actor capacity trước khi claim hỗ trợ.
- Render video 60–120 giây có narrator/lời thoại, nhiều scene, hành động, prop, cutaway, hai góc nhân vật khác nhau. Render một video ngang và một đoạn dọc. Không sử dụng OpenAI trong local tests.
- So frame đầu/giữa/cuối và kiểm tra nhận diện từng identity, scale, nét vẽ, pose, clipping, overlay, prop, hướng nhìn. Hình ảnh phải thống nhất giữa các shot, không sử dụng screenshot preview như video thật. Đảm bảo lời nói và lip sync đúng actor. Tạo storyboard/screenshot kiểm chứng và MP4 output thật.
- Đo render time, cache, asset loading/disk; không dự đoán tốc độ khi chưa test. Nâng cấp dần nếu còn lỗi, không kết thúc chỉ vì import asset thành công.
- Giữ chức năng hiện có. Auto pipeline từ script tới MP4 không yêu cầu chỉnh tay. Kiểm tra no-paid mode, queue, resume, preview, exports, backward compatibility.

## Git, checkpoint và thực thi liên tục

- Mỗi chức năng lớn như importer v2, character identity/rig, background director, motion/face, explainer QA: chạy test liên quan, cập nhật progress/next steps, stage đúng file, tự commit và tự push lên remote/branch đã được người dùng cấu hình. Xác minh push thành công. Không chờ lệnh tiếp theo sau mỗi milestone.
- Nếu repo chưa có remote hoặc auth bị chặn, commit local, ghi blocker và tiếp tục code. Không force push, không tự tạo repo công khai, không commit secrets, runtime data, video large hoặc nội dung riêng tư.
- Đọc lại chỉ checkpoint và module đang làm ở phiên tiếp theo. Không làm lại project từ đầu. Cập nhật `docs/PROGRESS.md` và `docs/NEXT_STEPS.md`.
- **Bắt đầu tích hợp ngay. Tự tiếp tục cho đến khi xuất được video thực tế với thư viện mới, đã visual QA và các chức năng cũ vẫn chạy.** Nếu môi trường không thể kiểm chứng, ghi rõ mục bị block, không giả báo hoàn thành.
