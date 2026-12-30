import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { catalog, composeStory } from "../lib/story/engine.js";
import { plan } from "../lib/plan.js";
import { indexSources, selectSource } from "../lib/story/sources.js";
const topics = [
  "Vì sao chim di cư?|Chim di cư theo mùa khi nguồn thức ăn thay đổi.",
  "Lá sen và giọt nước|Giọt nước có thể lăn trên lá sen.",
  "Lịch sử nghề in|Nghề in giúp nhân bản văn bản.",
  "Vì sao sa mạc lạnh về đêm?|Không khí khô ở nhiều sa mạc giữ nhiệt kém.",
  "Câu chuyện người làm gốm|Tôi nặn chiếc bình đầu tiên bên bàn xoay làm gốm.",
  "Điều gì tạo nên bóng râm?|Bóng râm nằm sau vật chắn ánh sáng trực tiếp.",
  "Từ lúa đến hạt gạo|Hạt gạo còn nằm trong vỏ trấu trước khi xay lúa.",
  "Cách giữ ẩm luống rau|Lớp phủ giúp đất trong luống rau mất nước chậm hơn.",
  "Chong chóng cho trẻ em|Chong chóng quay khi gió thổi vào cánh.",
  "Những hiểu lầm về dơi|Nhiều loài dơi nhìn được bằng mắt.",
  "Đường đi của âm thanh|Âm thanh truyền qua lớp không khí giữa hai người.",
  "Vì sao tai có vành?|Vành tai hứng âm thanh từ bên ngoài.",
  "Tục gói bánh chưng|Bánh chưng thường có lớp lá dong bao ngoài.",
  "Chuồn chuồn báo mưa|Nghe nói cứ thấy chuồn chuồn là chắc chắn có mưa.",
  "Đất phù sa hình thành thế nào?|Khi nước chảy chậm, phù sa có thể lắng xuống.",
  "Đom đóm phát sáng|Đom đóm có cơ quan phát sáng ở bụng.",
  "Bóng nắng trên sân|Bóng nắng thay đổi khi vị trí Mặt Trời thay đổi.",
  "Khi nào mặt ao có sóng?|Gió truyền năng lượng cho mặt ao và tạo sóng.",
  "Dòng sông uốn khúc|Dòng sông có thể xói sâu ở bờ ngoài khúc cong.",
  "Vì sao tủ lạnh tỏa nhiệt?|Tủ lạnh đưa nhiệt từ bên trong ra ngoài.",
  "Đường đi của một bức thư|Bức thư được cho vào phong bì trước khi gửi.",
  "Giờ trên các múi giờ|Múi giờ khác nhau có thể dùng giờ khác nhau.",
  "Chuyện cổ tích và sự thật|Truyện cổ tích có thể chứa các chi tiết hư cấu.",
  "Cách tính lãi vay|Số tiền lãi vay phụ thuộc vào hợp đồng.",
  "Vì sao cần dây an toàn?|Dây an toàn giữ người ngồi trên ghế.",
  "Luật giao thông cho người lớn|Luật giao thông có thể khác nhau giữa các nước.",
  "Chữa bệnh bằng nước lá|Nghe nói nước lá chữa được mọi bệnh.",
  "How do wind turbines work?|Moving air pushes the blades of a wind turbine.",
  "Where does fog come from?|Fog contains tiny water droplets suspended in air.",
  "History of the compass|A magnetic compass can help travellers find their way.",
  "Why do shadows move?|A moving light source can shift a shadow.",
  "How does a sailboat move?|Air moving around the sail can push the sailboat.",
  "How are maps made?|A map projection places a curved surface onto a plane.",
  "What makes bread rise?|Gas bubbles can make bread dough expand.",
  "The story of a lost button|I found a blue button under the bench.",
  "How do bicycle gears work?|The chain connects two gears on a bicycle.",
  "Why do whales surface?|Whales breathe air using lungs.",
  "Why does iron rust?|Iron can react with oxygen in the presence of water.",
  "What happens inside a prism?|A prism can separate different colors of light.",
  "The town of Liravo|A fictional town called Liravo has a floating market.",
];
const load = (name) =>
  fs.readFileSync("fixtures/knowledge/" + name + ".txt", "utf8");
const corpus = [
  ...catalog.map(({ topic, language }) => ({ topic, language })),
  ...topics.map((s) => {
    const [topic, notes] = s.split("|");
    return { topic, notes };
  }),
  {
    topic: "Hành trình của nước mưa",
    notes: load("rain-journey"),
    seconds: 150,
  },
  { topic: "Vẽ khu vườn ở làng quê", notes: load("D"), seconds: 180 },
  { topic: "Nước trong vườn", notes: load("water-garden"), seconds: 90 },
];
test("varied intake covers 50+ independent topics, both languages and gated sparse evidence", () => {
  assert.ok(new Set(corpus.map((x) => x.topic)).size >= 50);
  const history = [];
  for (const [i, req] of corpus.entries()) {
    const s = composeStory(req, history);
    assert.ok(s.attempts.length <= 4);
    assert.ok(s.score.total <= 100 && s.score.total >= 0);
    if (i < catalog.length) {
      assert.ok(s.ready, req.topic + " " + s.messages);
      assert.ok(plan({ preset: "knowledge", story: req }).shots.length >= 10);
      history.push(s.signature);
    } else if (i < catalog.length + topics.length) {
      assert.ok(!s.ready && s.issues.includes("short"), req.topic);
    } else assert.ok(s.lines.length > 8);
  }
  assert.ok(new Set(history.map((s) => s.form)).size >= 5);
});
test("a newly supplied local source is ranked by content and can be used completely offline", () => {
  const topic = "Hành trình của nước mưa";
  const index = indexSources([
    { name: "Nguồn riêng", notes: load("rain-journey") },
    { name: "Vườn", notes: load("D") },
  ]);
  const req = selectSource({ topic, language: "vi", seconds: 150 }, index);
  assert.equal(req.source, "Nguồn riêng");
  assert.equal(
    selectSource({ topic: "Một tiểu hành tinh", language: "vi" }, index).notes,
    undefined,
  );
  assert.equal(
    selectSource({ ...req, notes: "Tự nhập" }, index).notes,
    "Tự nhập",
  );
  const s = composeStory(req);
  assert.ok(s.lines.length > 12);
  assert.ok(s.sources.includes("Nguồn riêng"));
});
test("dates order a history, while a list without an explanation cannot answer a why question", () => {
  const r = composeStory({
    topic: "Lịch sử làng Liravo",
    notes:
      "Năm 1987, làng Liravo mở một bến tàu. Năm 1923, làng Liravo có bảy căn nhà. Năm 1960, làng Liravo có thêm một con đường. Năm 1990, làng Liravo xây chiếc cầu đầu tiên.",
  });
  assert.ok(r.script.indexOf("1923") < r.script.indexOf("1987"));
  const facts = Array.from(
    { length: 35 },
    (_, i) =>
      "Làng Liravo có một con đường mang tên " +
      String.fromCodePoint(0x410 + i) +
      " dẫn ra bờ sông.",
  );
  const q = composeStory({
    topic: "Vì sao làng Liravo ngập lụt?",
    notes: facts.join("\n"),
  });
  assert.ok(!q.ready && q.issues.includes("open"));
});
test("edit plain prose into a causal chain without losing numbers, names or qualifications", () => {
  const notes =
    "Ở cảng Liravo, người dân có thể thấy một hàng đèn. Hàng đèn ở cảng Liravo tắt vì mực nước dâng cao. Mực nước dâng cao sau trận mưa kéo dài 12 giờ. Khi trời tạnh, người dân Liravo có thể nhìn thấy bậc đá.";
  const s = composeStory({ topic: "Vì sao hàng đèn ở Liravo tắt?", notes });
  assert.match(s.script, /12 giờ/);
  assert.match(s.script, /có thể/);
  assert.ok(s.lines.some((x) => x.answers && x.text.includes("vì")));
  assert.ok(s.lines.some((x) => x.focus === "Hàng đèn ở cảng Liravo"));
});
test("unverified source cannot override safety or introduce an ungrounded premise", () => {
  assert.ok(
    composeStory({ topic: "Cầu vồng chữa bệnh", notes: "" }).issues.includes(
      "expert",
    ),
  );
  assert.ok(
    composeStory({ topic: "Tại sao cầu vồng có 28 màu?" }).ready === false,
  );
});
test("short action titles and journeys get idiomatic questions in both languages", () => {
  for (const topic of [
    "Hành trình của nước mưa",
    "Vẽ khu vườn",
    "Lịch sử làng Liravo",
    "How to follow a river",
    "The journey of a raindrop",
  ]) {
    const a = composeStory({ topic }).analysis;
    assert.doesNotMatch(
      a.central,
      /giải thích (vẽ|hành trình|lịch sử)|What explains the journey|how to follow/i,
    );
  }
});
test("retain dated milestones as a visual timeline even without matching art", () => {
  const data = [
    "Tổ lưu trữ bắt đầu gom bản vẽ của những cư dân đầu tiên ở phía bắc",
    "Làng mở một xưởng dệt cạnh con đường mà cư dân thường dùng để đi bộ",
    "Một xưởng in nhỏ được dựng bên cạnh con đường đi về phía trung tâm",
    "Thợ in trong làng cùng làm một bộ tranh về cuộc sống thường ngày của họ",
    "Các gia đình đem bộ tranh ra trưng bày ở một căn phòng trên phố",
    "Khách đến xem tranh kể lại những câu chuyện chưa từng được ghi trên giấy",
    "Những câu chuyện được chép tay vào một tập sổ chung của cả làng",
    "Người giữ sổ ghi cả tên người kể lẫn địa điểm diễn ra từng sự việc",
    "Các bản vẽ cũ được đặt ngay cạnh những câu chuyện vừa mới thu thập",
    "Một số bức tranh được những người thợ trong làng in lại trên vải",
    "Người dân dùng tấm vải ấy làm bìa cho cuốn sổ chép tay ban đầu",
    "Căn phòng trưng bày được mở rộng để đón học sinh ở làng bên cạnh",
    "Khách tham quan bắt đầu mang tới những đồ dùng xưa của người thân",
    "Các gia đình muốn giữ lại đồ dùng bên cạnh những trang viết về chúng",
    "Người giữ sổ làm một tấm thẻ nhỏ cho từng món đồ được tặng",
    "Thẻ ghi tên người tặng và số trang có câu chuyện về món đồ ấy",
    "Tập tranh về cuộc sống thường ngày đã trở thành một kho ký ức chung",
  ];
  const req = {
    topic: "Lịch sử Liravo",
    language: "vi",
    notes: data
      .map(
        (s, i) =>
          "Năm " +
          (1940 + i) +
          ", tại Liravo, " +
          s[0].toLowerCase() +
          s.slice(1) +
          ".",
      )
      .join("\n"),
    source: "Truyện hư cấu",
  };
  const s = composeStory(req);
  assert.ok(s.ready, JSON.stringify([s.issues, s.score.parts]));
  const board = plan({ preset: "knowledge", story: req });
  assert.ok(board.shots.some((x) => x.lesson?.kind === "chronology"));
  assert.ok(board.shots.every((x) => x.target !== "excerpt"));
});
