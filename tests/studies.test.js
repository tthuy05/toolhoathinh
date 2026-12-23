import test from "node:test";
import assert from "node:assert/strict";
import { parse } from "./chapters.js";
test("space studies keep their phase across cuts and distinguish the two assumptions", () => {
  const [first, next] = parse(
    "Trái Đất có ngày và đêm. Nửa Trái Đất hướng về Mặt Trời là ban ngày.",
  );
  assert.deepEqual(
    [first.from, first.to, next.from, next.to],
    [0, 0.5, 0.5, 1],
  );
  for (const [s, n] of [
    ["Giả sử Trái Đất không có Mặt Trăng.", 0],
    ["Giả sử Trái Đất có hai Mặt Trăng.", 2],
  ]) {
    const [model] = parse(s);
    assert.equal(model.hypothesis, true);
    assert.equal(model.count, n);
  }
  assert.notEqual(
    parse("Vì sao bầu trời tán xạ ánh sáng xanh?")[0]?.action,
    "blueSky",
  );
});
test("green leaf reflection and blue atmospheric scattering stay distinct", () => {
  const shots = parse(
    "Lá cây phản xạ ánh sáng xanh lục. Ánh sáng xanh từ lá cây đi ra ngoài. Ánh sáng xanh bị tán xạ trong khí quyển.",
  );
  assert.deepEqual(
    shots.map((s) => s.action),
    ["leafLight", "leafLight", "blueSky"],
  );
});
const cases = [
  [
    "moonPhase",
    "Pha của Mặt Trăng thay đổi.",
    "Observe the phases of the Moon.",
    "Mặt Trăng chưa có phần sáng.",
  ],
  [
    "huddle",
    "Chim cánh cụt xích lại gần nhau.",
    "Penguins huddle together.",
    "Chim cánh cụt không tụm lại.",
  ],
  [
    "emptySea",
    "Nếu biển không còn cá thì dưới nước rất khác.",
    "Imagine an ocean without fish.",
    "Biển không còn cá.",
  ],
  ["oxidize", "Sắt dần có gỉ.", "Iron rusts.", "Sắt chưa gỉ."],
  [
    "windRotor",
    "Cánh của cối xay gió xoay chậm.",
    "The windmill turns.",
    "Cối xay gió không quay.",
  ],
  [
    "latex",
    "Chén hứng mủ từ cây cao su.",
    "Latex drips into a cup.",
    "Mủ cao su chưa chảy.",
  ],
  [
    "condense",
    "Trên lá có sương mai.",
    "Dew drops collect on a leaf.",
    "Trên lá chưa đọng sương.",
  ],
  ["dough", "Bánh mì phồng lên.", "The dough rises.", "Khối bột chưa nở."],
  ["blush", "Mặt ửng hồng.", "The cheeks blush.", "Má không đỏ."],
  [
    "fold",
    "Cây xấu hổ gập lá.",
    "Mimosa leaflets fold.",
    "Cây xấu hổ chưa cụp lá.",
  ],
  [
    "runoff",
    "Trời mưa trên mái nhà.",
    "Rain drains from the roof.",
    "Mái nhà không có mưa.",
  ],
  [
    "slip",
    "Đứt gãy có hai phía trượt tương đối.",
    "The rocks slip along a fault.",
    "Đứt gãy chưa dịch chuyển.",
  ],
  [
    "dustBath",
    "Gà mái phủi cát trên sân.",
    "The hen takes a dust bath.",
    "Gà không tắm bụi.",
  ],
  [
    "homeFlight",
    "Con ong vừa trở về tổ.",
    "The bee returns to its hive.",
    "Con ong chưa trở về tổ.",
  ],
  [
    "surface",
    "Cá voi vươn lên mặt nước.",
    "The whale surfaces for air.",
    "Cá voi chưa ngoi lên.",
  ],
];
for (const [expected, vi, en, no] of cases)
  test(
    "recognize alternative wording without animating a denial · " + expected,
    () => {
      for (const text of [vi, en])
        assert.equal(parse(text)[0]?.action, expected, text);
      assert.notEqual(parse(no)[0]?.action, expected);
    },
  );
