import test from "node:test";
import assert from "node:assert/strict";
import { parse } from "./chapters.js";
const cases = [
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
