import test from "node:test";
import assert from "node:assert/strict";
import { normalize, narration } from "../lib/knowledge/speech.js";
import { spokenNumbers } from "../lib/story/timing.js";
test("a shot boundary must not detach a unit or title from its reading", () => {
  const raw = "Đây là ".repeat(23) + "1.670 km/h là vận tốc ở gần xích đạo.";
  const rows = narration(raw);
  assert.ok(rows.some((x) => x.spoken.includes("1670 ki lô mét trên giờ")));
  const titled = "Đây là ".repeat(23) + "PGS. TS. An đang nói.";
  assert.ok(
    narration(titled).some((x) => x.spoken.includes("phó giáo sư tiến sĩ An")),
  );
  assert.equal(
    narration("Tại Q. Hai có cây xanh.", "vi", { "Q.": "quận" })[0].spoken,
    "Tại quận Hai có cây xanh.",
  );
  assert.equal(narration("Đèn LED. Trời tối.").length, 2);
});
const read = (t, d) => spokenNumbers(normalize(t, "vi", d), "vi");
test("measurements are spoken in Vietnamese before punctuation reaches Piper", () => {
  for (const [input, want] of [
    ["1.670 km/h", "một nghìn sáu trăm bảy mươi ki lô mét trên giờ"],
    ["−12,05 °C", "âm mười hai phẩy không năm độ xê"],
    ["0.25 mm", "không phẩy hai năm mi li mét"],
    ["4–8°C", "bốn đến tám độ xê"],
    [
      "1.000.025,05 kg",
      "một triệu không trăm hai mươi lăm phẩy không năm ki lô gam",
    ],
    ["1 250 m²", "một nghìn hai trăm năm mươi mét vuông"],
    ["340 m/s, 20 ms.", "ba trăm bốn mươi mét trên giây, hai mươi mi li giây."],
    ["0,5% và 10 kHz", "không phẩy năm phần trăm và mười ki lô héc"],
    ["1/2 lít", "một phần hai lít"],
    [
      "Ngày 02/09/1945",
      "Ngày hai tháng chín năm một nghìn chín trăm bốn mươi lăm",
    ],
    ["năm 2025", "năm hai nghìn không trăm hai mươi lăm"],
    ["100°C. Ở 0 °C.", "một trăm độ xê. Ở không độ xê."],
    ["1,5 × 10³ m", "một phẩy năm nhân mười mũ ba mét"],
    ["−5 °C – 10 °C", "âm năm độ xê đến mười độ xê"],
    [
      "1.013,25 hPa",
      "một nghìn không trăm mười ba phẩy hai năm héc tô pát can",
    ],
    ["9,81 m/s²", "chín phẩy tám một mét trên giây bình phương"],
    ["4 độ C và 32 độ F", "bốn độ xê và ba mươi hai độ ép"],
    ["1,5 × 10⁻³ m", "một phẩy năm nhân mười mũ âm ba mét"],
    ["2 m3 và 3 km2", "hai mét khối và ba ki lô mét vuông"],
    ["9,8 m/s^2", "chín phẩy tám mét trên giây bình phương"],
    ["7,2 ± 0,3 µg", "bảy phẩy hai cộng trừ không phẩy ba mi crô gam"],
    ["08:05:20", "tám giờ năm phút hai mươi giây"],
    ["1.5 V và 2 mA", "một phẩy năm vôn và hai mi li am pe"],
  ])
    assert.equal(read(input), want, input);
});
test("technical words, names and titles preserve source coordinates and overrides", () => {
  const text = "PGS. TS. An ở TP.HCM đo O₂, CO₂ và H₂O. NASA đo 4°C.".normalize(
    "NFD",
  );
  const rows = narration(text, "vi", { NASA: "na xa" });
  assert.equal(rows.length, 2);
  for (const r of rows)
    assert.equal(text.slice(r.sourceStart, r.sourceEnd), r.text);
  assert.equal(
    spokenNumbers(rows[0].spoken, "vi"),
    "phó giáo sư tiến sĩ An ở thành phố Hồ Chí Minh đo ô xi, xê ô hai và hát hai ô.",
  );
  assert.equal(read("NASA, Einstein và ADN."), "na sa, Anh xtanh và a đê en.");
  assert.equal(read("NASA", { NASA: "na xa" }), "na xa");
  assert.equal(read("H₂O", { "H₂O": "nước" }), "nước");
  assert.equal(read("2 kWh và 5 kW."), "hai ki lô oát giờ và năm ki lô oát.");
  assert.equal(
    read("đường số 105, năm 2001."),
    "đường số một trăm lẻ năm, năm hai nghìn không trăm lẻ một.",
  );
  assert.equal(
    read("Mây Studio, Sơn La, NASAdata."),
    "Mây Studio, Sơn La, NASAdata.",
  );
  assert.equal(
    read("0,005 s và 42°."),
    "không phẩy không không năm giây và bốn mươi hai độ.",
  );
});
test("the scientific notation stays inside a single shot and captions are verbatim", () => {
  const raw = "Nước ở −1,5°C. Tốc độ 1.670 km/h?";
  const rows = narration(raw);
  assert.deepEqual(
    rows.map((x) => x.text),
    ["Nước ở −1,5°C.", "Tốc độ 1.670 km/h?"],
  );
  assert.equal(
    spokenNumbers(rows[1].spoken, "vi"),
    "Tốc độ một nghìn sáu trăm bảy mươi ki lô mét trên giờ?",
  );
});
