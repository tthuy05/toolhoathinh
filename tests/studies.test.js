import test from "node:test";
import assert from "node:assert/strict";
import { parse } from "./chapters.js";
const cases = [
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
