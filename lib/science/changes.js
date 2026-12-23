const { PI, sin, cos } = Math;
function face({ p, dot, line, u, b, path }, type) {
  dot(-84, 0, 32, p.skin, 40, p.ink);
  dot(84, 0, 32, p.skin, 40, p.ink);
  dot(0, 1, 105, p.skin, 132, p.ink);
  path(
    "M-105 -20Q-135 -149 -3 -149Q113 -152 105 -13Q79 -42 73 -77Q2 -22 -67 -46L-105 -20Z",
    p.wood,
  );
  for (let k of [-1, 1]) {
    if (type === "blush") {
      dot(k * 41, -8, 7, p.ink, 10);
      dot(k * 62, 32, 33, p.tile + "88", 5 + 17 * u);
    } else
      line([
        [k * 20, -5],
        [k * 37, 0],
        [k * 58, -9],
      ]);
  }
  if (type === "yawn") dot(0, 64, 16 + 21 * u, p.ink, 5 + 40 * u);
  else
    line([
      [-20, 66],
      [0, 70],
      [20, 66],
    ]);
}
export const changes = [
  [
    "rainfall",
    "legacy/effects/cloud drop",
    "mây|clouds?",
    "giọt mưa|mưa rơi|rain falls|raindrops?",
    "Mưa từ đám mây",
    "Rain from a cloud",
    ({ p, cloud, icon, time, bed }) => {
      bed(p.meadow, 131);
      cloud(0, -88, 212, p.metal);
      for (let i = 0; i < 25; i++)
        icon(
          1,
          ((i * 91) % 413) - 209,
          -70 + 198 * ((i * 0.19 + time * 0.7) % 1),
          47,
        );
    },
    "land",
  ],
  [
    "suspension",
    "legacy/effects/cloud drop",
    "mây|clouds?",
    "lơ lửng|hạt nước nhỏ|tiny droplets|suspended",
    "Hạt nước nhỏ trong mây",
    "Tiny droplets in a cloud",
    ({ p, cloud, dot, time, route }) => {
      cloud(-28, -8, 239);
      for (let i = 0; i < 80; i++)
        dot(151 * cos(i * 1.9), 54 * sin(i * 7 + time) - 24, 4, p.deep);
      route([214, 149], [222, 42], [214, -88]);
    },
    "land",
  ],
  [
    "thunder",
    "lightning",
    "sấm|thunder",
    "chớp|âm thanh|lightning|flash",
    "Chớp trước, tiếng sấm sau",
    "Flash before thunder",
    ({ icon, u, p, ripple, cloud }) => {
      cloud(-146, -85, 135, p.metal);
      if (u < 0.38) icon(0, -134, 10, 257);
      if (u > 0.35) ripple(-39, 33, 135 + 137 * u, p.sun);
    },
    "night",
  ],
  [
    "scatterSnow",
    "snow",
    "tuyết|snow",
    "ánh sáng|trắng|white|light",
    "Ánh sáng trong lớp tuyết",
    "Light in snow",
    ({ icon, p, line, u }) => {
      for (let j = 0; j < 6; j++)
        icon(0, -272 + j * 105, 43 + 17 * sin(j * 2), 161);
      line(
        [
          [-225, -163],
          [-81, 0],
          [-124, 77],
          [14, 21],
          [82, 77],
          [149, -119],
        ],
        p.honey,
        7,
        u,
      );
    },
  ],
  [
    "condense",
    "dew leaf",
    "sương|dew",
    "đọng|lá|giọt|leaf|drops?",
    "Sương đọng trên lá",
    "Dew on a leaf",
    ({ icon, p, dot, u }) => {
      icon(1, 0, 0, 528);
      for (let i = 0; i < 6; i++)
        dot(
          -108 + 41 * i,
          -26 + 21 * sin(i * 3),
          3 + 13 * u,
          p.sky,
          4 + 11 * u,
          p.deep,
        );
    },
  ],
  [
    "pressure",
    "legacy/effects/wind",
    "gió|không khí|wind|air",
    "áp suất|khí áp|pressure",
    "Từ áp suất cao đến thấp",
    "From high to low pressure",
    ({ rect, dot, p, route, b }) => {
      for (let i = 0; i < 2; i++) {
        rect(-339 + i * 435, -135, 243, 270, i ? p.sky : p.far, 23);
        for (let n = 0; n < (i ? 12 : 50); n++)
          dot(
            -308 + i * 435 + ((n * 81) % 182),
            -102 + ((n * 37) % 202) + b * 7,
            7,
            p.foam,
          );
      }
      route([-121, 0], [0, 0], [131, 0]);
    },
  ],
  [
    "hail",
    "ice legacy/effects/cloud",
    "mưa đá|hạt băng|hail",
    "rơi|mây|lớn|fall(?:s|ing)?|cloud",
    "Hạt băng rơi từ mây",
    "Hailstones falling",
    ({ cloud, p, dot, time, bed, u }) => {
      bed(p.far, 145);
      cloud(-12, -83, 241, p.metal);
      for (let i = 0; i < 15; i++)
        dot(
          ((i * 79) % 419) - 231,
          -62 + 199 * ((time * 0.8 + i * 0.27) % 1),
          4 + (i % 9) + u * 9,
          p.foam,
          5 + (i % 9) + u * 9,
          p.deep,
        );
    },
  ],
  [
    "twister",
    "cyclone",
    "lốc xoáy|vòi rồng|tornado",
    "xoay|xoáy|phễu|rotate(?:s)?|funnel",
    "Cột khí xoáy",
    "Rotating air column",
    ({ icon, p, cloud, bed, time, dot }) => {
      bed(p.sand, 134);
      cloud(-10, -94, 227, p.metal);
      icon(0, 0, 12, 297);
      for (let i = 0; i < 19; i++) {
        let a = i + time * 7;
        dot((107 + 3 * i) * sin(a), 117 - i * 10 + 19 * cos(a), 6, p.wood);
      }
    },
  ],
  [
    "seaBreeze",
    "legacy/effects/wind legacy/effects/sun",
    "gió biển|bờ biển|sea breeze",
    "biển vào|vào đất liền|vào bờ|toward land|onshore",
    "Gió từ biển vào đất liền",
    "Onshore breeze",
    ({ icon, p, rect, route }) => {
      rect(-365, 74, 402, 103, p.deep);
      rect(37, 74, 332, 103, p.sand);
      icon(1, 255, -94, 133);
      route([-266, 33], [121, 33], [121, -90], [-247, -90], [-247, -11]);
    },
    "land",
  ],
  [
    "tears",
    "onion eye drop",
    "hành tây|onion",
    "cay|nước mắt|mắt|tears?|eyes?",
    "Mắt chảy nước",
    "Watery eyes",
    ({ icon, u, p, dot }) => {
      icon(0, -193, 22, 268);
      icon(1, 181, -40, 251);
      for (let i = 0; i < 9; i++)
        dot(-98 + i * 22, -53 + 16 * sin(i + 8 * u), 6, p.purple);
      icon(2, 202, 20 + 108 * u, 113);
    },
  ],
  [
    "pop",
    "corn",
    "bắp rang|hạt ngô|bỏng ngô|popcorn|kernel",
    "nổ|bung|bật|pop(?:s|ping)?|burst",
    "Hạt bắp bung ra",
    "Kernel popping open",
    ({ icon, u, p, dot, rays }) => {
      icon(0, -216, 17, 211);
      const f = Math.min(1, Math.max(0, (u - 0.32) * 5));
      dot(132, 75 - f * 99, 49, p.honey, 64, p.wood);
      if (f) {
        for (let j = 0; j < 7; j++)
          dot(
            132 + 52 * f * cos(j),
            75 - f * 99 + 44 * f * sin(j),
            58 * f,
            p.cloud,
            54 * f,
            p.sand,
          );
        rays(132, 75 - f * 99, 132);
      }
    },
  ],
  [
    "cookRice",
    "rice props/pot",
    "gạo|cơm|rice",
    "hút nước|nấu|chín|absorbs?|cook(?:s|ed)?",
    "Gạo hút nước khi nấu",
    "Rice taking up water",
    ({ icon, rect, p, dot, u }) => {
      icon(1, -218, 22, 254);
      rect(-31, -117, 370, 259, p.sky, 29);
      for (let i = 0; i < 12; i++)
        dot(
          26 + 85 * (i % 4),
          -74 + 87 * Math.floor(i / 4),
          21 + 17 * u,
          p.cloud,
          11 + 12 * u,
          p.wood,
          -0.43,
        );
    },
  ],
  [
    "dough",
    "bread",
    "bánh mì|khối bột|dough|bread",
    "nở|bóng khí|phồng|rises?|bubbles?",
    "Bọt khí trong khối bột",
    "Bubbles in dough",
    ({ icon, dot, p, u }) => {
      icon(0, -184, 0, 261);
      dot(152, 80 - 64 * u, 156, p.sand, 59 + 73 * u, p.wood);
      for (let i = 0; i < 13; i++)
        dot(
          152 + 94 * cos(i * 2),
          80 - 64 * u + (31 + 54 * u) * sin(i * 5),
          5 + 12 * u,
          p.cloud,
        );
    },
  ],
  [
    "browning",
    "apple",
    "táo|apple",
    "nâu|thâm|mặt cắt|brown(?:s|ing)?|cut surface",
    "Màu trên mặt cắt",
    "Colour of a cut apple",
    ({ p, icon, dot, u, c }) => {
      icon(0, -185, -3, 288);
      dot(161, 7, 113, p.cloud, 128, p.tile);
      c.save();
      c.globalAlpha = u * 0.76;
      dot(161, 7, 110, p.wood, 125);
      c.restore();
      for (let d of [-1, 1]) dot(161 + 18 * d, 15, 7, p.ink, 14);
    },
  ],
  [
    "iceFloat",
    "ice liquid",
    "nước đá|viên đá lạnh|ice cube|ice",
    "nổi|mặt nước|floats?|surface",
    "Băng nổi trong nước",
    "Floating ice",
    ({ p, rect, b }) => {
      rect(-321, 6, 642, 170, p.deep, 13);
      rect(-106, -19 + b * 3, 212, 153, p.foam, 21);
      rect(-318, 6, 636, 161, p.shallows + "95", 13);
    },
  ],
  [
    "eggSet",
    "egg props/pot",
    "trứng|eggs?",
    "luộc|đông|boil(?:ed|ing)?|sets?",
    "Lòng trắng đông lại",
    "Egg white setting",
    ({ icon, dot, c, p, u }) => {
      icon(1, -209, -5, 239);
      dot(144, 0, 109, p.sand, 145, p.wood);
      c.save();
      c.globalAlpha = 0.2 + 0.8 * u;
      dot(144, 0, 99, p.cloud, 135);
      c.restore();
      dot(143, 26, 63, p.honey, 64, p.ink);
    },
  ],
  [
    "denseHoney",
    "honey",
    "mật ong|honey",
    "đường|ít nước|sugar|water",
    "Minh họa hỗn hợp nhiều đường",
    "Sugar-rich mixture",
    ({ icon, dot, p, b }) => {
      icon(0, -166, 0, 289);
      dot(148, 0, 151, p.sun, 151, p.wood);
      for (let i = 1; i < 65; i++) {
        const r = 15 * Math.sqrt(i);
        dot(
          148 + r * cos(2.4 * i) + b * 2,
          r * sin(2.4 * i),
          10,
          i % 9 ? p.honey : p.deep,
          10,
          p.wood,
        );
      }
    },
  ],
  [
    "freezeFood",
    "snow apple",
    "thực phẩm|thức ăn|miếng táo|food",
    "đông|tinh thể băng|freeze(?:s)?|ice crystals",
    "Tinh thể băng trong thực phẩm",
    "Ice crystals in food",
    ({ p, icon, u, rect }) => {
      icon(1, -219, 1, 246);
      rect(-19, -142, 343, 287, p.rose, 25);
      for (let i = 0; i < 8; i++)
        icon(0, 27 + (i % 4) * 81, -66 + 123 * Math.floor(i / 4), 19 + 67 * u);
    },
  ],
  [
    "yawn",
    "person",
    "miệng|người|mouth|person",
    "ngáp|yawn(?:s|ing)?",
    "Miệng mở khi ngáp",
    "Mouth opening in a yawn",
    (q) => face(q, "yawn"),
  ],
  [
    "goosebumps",
    "skin hair",
    "da gà|lông tay|goosebumps|body hair",
    "nổi|dựng|đứng|stand|rise|raised",
    "Lông dựng lên",
    "Hair rising",
    ({ p, rect, dot, u, line }) => {
      rect(-347, 17, 694, 141, p.skin, 17);
      for (let i = -2; i <= 2; i++) {
        const x = i * 125;
        dot(x, 22, 38, p.skin, 11 + 19 * u);
        line(
          [
            [x, 50],
            [x, 8],
            [x + 92 * (1 - u), -42 - 85 * u],
          ],
          p.ink,
          5,
        );
      }
    },
  ],
  [
    "hiccup",
    "person",
    "nấc|hiccups?",
    "thân|ngực|giật|chest|jerk",
    "Cử động khi nấc",
    "Hiccup movement",
    ({ icon, u, p, line }) => {
      const y = Math.exp(-((u - 0.5) ** 2) * 146);
      icon(0, 0, 17 - y * 35, 387);
      for (let k of [-1, 1])
        line(
          [
            [139 * k, 102],
            [164 * k, 61 - 35 * y],
            [153 * k, 25],
          ],
          p.tile,
          7,
          0.2 + 0.8 * u,
        );
    },
  ],
  [
    "sneeze",
    "nose",
    "mũi|nose",
    "hắt hơi|sneez(?:e|ing)",
    "Luồng khí khi hắt hơi",
    "Airflow in a sneeze",
    ({ p, icon, u, line }) => {
      icon(0, -99, -41, 291);
      for (let k = -2; k <= 2; k++)
        line(
          [
            [-74, 38],
            [110, 60 + 31 * k],
            [282, 81 + 46 * k],
          ],
          p.deep,
          6,
          u,
        );
    },
  ],
  [
    "ridges",
    "fingerprint hand",
    "vân tay|ngón tay|fingerprint",
    "đường vân|vân|rãnh|ridges?|curves?",
    "Những đường vân",
    "Fingertip ridges",
    ({ icon, dot, p, u }) => {
      icon(1, -166, 0, 274);
      dot(155, 0, 153, p.cloud, 153, p.abyss);
      icon(0, 155, 0, 244 + 98 * u);
    },
  ],
  [
    "dream",
    "person",
    "mơ|giấc mơ|dream(?:s|ing)?",
    "ngủ|mơ|sleep(?:ing)?|dream",
    "Minh họa giấc mơ",
    "A dream · illustration",
    (q) => {
      const { draw, dot, p, cloud, b } = q;
      draw(-142, 55, 0.76, () => face(q, "sleep"), -0.39);
      dot(-11, -12, 10, p.cloud);
      dot(17, -32, 16, p.cloud);
      cloud(176, -59, 136 + b * 6);
      dot(176, -79, 34, p.sun);
    },
    "night",
  ],
  [
    "blush",
    "person skin",
    "má|mặt|cheeks?|face",
    "đỏ|hồng|ửng|blush(?:es)?|red",
    "Má ửng hồng",
    "Flushed cheeks",
    (q) => face(q, "blush"),
  ],
  [
    "aroma",
    "nose apple",
    "mùi|mũi|nose|smell",
    "thức ăn|táo|hương|food|apple",
    "Hương từ thức ăn",
    "Aroma from food",
    ({ p, icon, time, dot }) => {
      icon(0, 211, -31, 222);
      icon(1, -203, 15, 249);
      for (let i = 0; i < 33; i++) {
        const u = (i * 0.31 + time * 0.43) % 1;
        dot(-142 + 326 * u, 18 + 22 * cos(i + 9 * u), 5, p.wood);
      }
    },
  ],
  [
    "greyHair",
    "hair",
    "tóc|sợi tóc|hair",
    "bạc|màu xám|trắng|gr[ae]y|white",
    "Các sợi tóc bạc dần",
    "Gradual greying",
    ({ line, p, u, rect }) => {
      rect(-272, 101, 542, 58, p.skin, 11);
      for (let i = 0; i < 12; i++) {
        let x = -211 + i * 38;
        line(
          [
            [x, 113],
            [x - 26, 0],
            [x - 31, -66],
            [x - 8, -126],
          ],
          i < 12 * u ? p.gray : p.ink,
          14,
        );
      }
    },
  ],
];
