const { sin, cos, PI } = Math;
export const fauna = [
  [
    "dustBath",
    "animals/chicken_hen",
    "gà|hens?|chickens?",
    "bụi|đất|cát|dust|sand",
    "Tắm bụi",
    "Dust bath",
    ({ icon, p, bed, dot, b, time }) => {
      bed(p.sand, 45);
      icon(0, 0, -10, 303, b * 0.15);
      for (let i = 0; i < 26; i++) {
        const f = (i * 0.31 + time * 1.3) % 1;
        dot(
          (i % 2 ? 1 : -1) * (75 + f * 184),
          74 - (100 + (i % 7) * 19) * sin(f * PI),
          4 + (i % 6),
          p.wood,
        );
      }
    },
    "land",
  ],
  [
    "crow",
    "animals/chicken_hen legacy/effects/sun",
    "gà trống|roosters?",
    "gáy|bình minh|crow(?:s|ing)?|dawn",
    "Tiếng gáy lúc bình minh",
    "Dawn call",
    ({ p, bed, icon, ripple, u, b, path }) => {
      bed(p.meadow);
      icon(1, -239, 39 - 113 * u, 185);
      icon(0, 6, -16, 286, -0.14 + b * 0.04);
      path("M-49 20Q-154 -153 -176 10Q-127 -48 -124 76Q-101 27 -56 58", p.reed);
      ripple(162, -62, 99, p.abyss);
    },
    "land",
  ],
  [
    "dimVision",
    "animals/cat eye",
    "mèo|cats?",
    "đồng tử|ánh sáng yếu|thiếu sáng|tối mờ|pupil|dim light",
    "Đồng tử khi ánh sáng yếu",
    "Pupil in dim light",
    ({ icon, p, dot, u }) => {
      icon(0, -181, 5, 293);
      dot(146, 1, 140, p.cloud);
      dot(146, 1, 105, p.meadow, 110, p.ink);
      dot(146, 1, 10 + 73 * u, p.ink, 89);
      dot(114, -52, 15, p.cloud);
    },
    "night",
  ],
  [
    "righting",
    "animals/cat",
    "mèo|cats?",
    "xoay|tiếp đất|hạ chân|righting|land(?:s|ing)?|turns over",
    "Xoay mình khi rơi",
    "Turning in midair",
    ({ icon, u, bed, p, line }) => {
      bed(p.meadow, 131);
      icon(0, -184 + 311 * u, -81 + 142 * u, 215, (1 - u) * PI);
      line(
        [
          [-228, -43],
          [-180, 10],
          [-120, 47],
          [-48, 82],
        ],
        p.wood,
        4,
        u,
      );
    },
    "land",
  ],
  [
    "pant",
    "animals/dog",
    "chó|dogs?",
    "lưỡi|thở gấp|pant(?:s|ing)?|tongue",
    "Thở và bay hơi",
    "Panting and evaporation",
    ({ p, icon, b, dot, path, time, line }) => {
      icon(0, -184, 12, 310);
      path("M-60 0Q-51 19 -43 14Q-36 9 -54 -3Z", p.rose);
      path("M33 -62Q137 -33 249 -62Q247 123 143 121Q38 115 33 -62Z", p.rose);
      line(
        [
          [142, -36],
          [143, 71 + 6 * b],
        ],
        p.tile,
        4,
      );
      for (let i = 0; i < 12; i++)
        dot(
          65 + ((i * 41) % 164),
          -55 - 102 * ((i * 0.24 + time * 0.7) % 1),
          4 + (i % 5),
          p.deep,
        );
    },
  ],
  [
    "ruminate",
    "animals/cow leaf",
    "bò|cow|cattle",
    "nhai lại|miệng|ruminat(?:es|ion)|cud",
    "Thức ăn trở lại miệng",
    "Cud returns to the mouth",
    ({ p, icon, route, dot, u }) => {
      icon(0, -186, 0, 315);
      dot(169, 70, 83, p.sand, 57, p.ink);
      dot(171, -119, 71, p.rose, 25, p.ink);
      route([172, 61], [151, 4], [156, -67], [169, -111]);
      icon(1, 155, 52 - 165 * u, 64);
    },
  ],
  [
    "wallow",
    "animals/pig",
    "lợn|heo|pigs?",
    "bùn|mud|wallow(?:s|ing)?",
    "Ngâm mình trong bùn",
    "Mud wallow",
    ({ p, icon, dot, u, b, bed }) => {
      bed(p.meadow, 78);
      dot(0, 85, 311, p.wood, 79);
      icon(0, 0, -45 + 90 * u, 320, 0.035 * b);
      dot(0, 115, 272, p.wood, 47);
      for (let i = -3; i <= 3; i++) dot(86 * i, 99 + b * 7, 24, p.soil, 4);
    },
    "land",
  ],
  [
    "tailRelease",
    "lizard",
    "thằn lằn|lizard",
    "rụng|đứt|tách|rời|detach(?:es)?|shed(?:s)?",
    "Phần đuôi tách ra",
    "Tail separation",
    ({ icon, u, p, dot }) => {
      dot(0, 30, 340, p.meadow, 122);
      icon(0, -22 + 141 * u, -1, 390, 0, 1, { shed: u });
    },
  ],
  [
    "perch",
    "bird",
    "chim|birds?",
    "dây điện|cùng dây|đường dây|power line|same wire",
    "Hai chân trên cùng một dây",
    "Both feet on one wire",
    ({ icon, p, line, dot, b }) => {
      line(
        [
          [-371, 78],
          [0, 94],
          [371, 78],
        ],
        p.ink,
        8,
      );
      icon(0, 0, -18, 248, 0.018 * b);
      for (const x of [-28, 30]) {
        line(
          [
            [x, 29],
            [x, 86],
          ],
          p.wood,
          7,
        );
        dot(x, 89, 16, p.sun, 7, p.ink);
      }
    },
    "land",
  ],
  [
    "chambers",
    "nest ant",
    "tổ kiến|ant nest",
    "ngăn|buồng|khoang|hầm|chamber|tunnel",
    "Lối đi và các khoang",
    "Nest chambers",
    nest,
  ],
  [
    "combCells",
    "comb bee",
    "ong|honeycomb|bees?",
    "lục giác|sáu cạnh|hexagon(?:s|al)?",
    "Các ô sáu cạnh",
    "Six-sided cells",
    ({ icon, u, b }) => {
      icon(0, 41, 0, 400);
      icon(1, -284 + 185 * u, -94 + 66 * u + b * 10, 143);
    },
  ],
  [
    "homeFlight",
    "bee comb flower",
    "ong|bees?",
    "về tổ|trở về|đường về|returns?|back to the hive",
    "Đường về tổ",
    "Flight back to the hive",
    ({ icon, p, u, line, b }) => {
      icon(2, -281, 50, 200);
      icon(1, 252, 13, 249);
      const pts = Array.from({ length: 40 }, (_, i) => [
        -258 + 12 * i,
        -30 - 62 * sin((PI * i) / 39),
      ]);
      line(pts, p.wood, 4, u);
      icon(0, -258 + 468 * u, -30 - 62 * sin(PI * u) + b * 6, 128);
    },
    "land",
  ],
  [
    "scentTrail",
    "mosquito skin",
    "muỗi|mosquito(?:es)?",
    "mùi|hơi thở|tín hiệu|odor|scent",
    "Dấu vết mùi",
    "Odour cues",
    ({ icon, u, dot, p, time }) => {
      icon(1, 231, 34, 230);
      for (let i = 0; i < 32; i++) {
        const f = (time * 0.4 + i * 0.37) % 1;
        dot(160 - 402 * f, 20 + 40 * sin(i + 5 * f), 3 + (i % 6), p.honey);
      }
      icon(0, -245 + 305 * u, -31, 198);
    },
  ],
  [
    "flash",
    "firefly",
    "đom đóm|firefl(?:y|ies)",
    "sáng|chớp|flash(?:es)?|glow(?:s)?",
    "Ánh sáng ở bụng",
    "Light from the abdomen",
    ({ icon, dot, p, c, b }) => {
      for (let j = 0; j < 4; j++) {
        c.save();
        c.globalAlpha = 0.09 * (1 + b);
        dot(-115, 0, 60 + j * 30, p.sun);
        c.restore();
      }
      icon(0, 12, 0, 374);
      dot(-113, 0, 16 + 7 * b, p.sun);
    },
    "night",
  ],
  [
    "wingScales",
    "butterfly",
    "bướm|butterfl(?:y|ies)",
    "vảy|màu|scales|colo[u]?r",
    "Vảy nhỏ trên cánh",
    "Scales on a wing",
    ({ icon, p, dot, b }) => {
      icon(0, -170, 12, 352);
      dot(178, 0, 148, p.cloud, 148, p.ink);
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 4; i++)
          dot(
            110 + i * 43 + (j % 2) * 11,
            -89 + j * 43,
            21,
            [p.honey, p.coral, p.deep][(i + j) % 3],
            34,
            p.ink,
            b * 0.07,
          );
    },
  ],
  [
    "spinWeb",
    "spider web",
    "nhện|spiders?",
    "tơ|giăng|silk|spins?",
    "Kéo sợi tơ",
    "Drawing out silk",
    ({ icon, line, p, u }) => {
      icon(1, -194, 0, 337);
      line(
        [
          [-187, -41],
          [45 + 176 * u, -41],
        ],
        p.abyss,
      );
      icon(0, 99 + 176 * u, -41, 218);
    },
  ],
  [
    "groom",
    "fly",
    "ruồi|fly|flies",
    "xoa|chân trước|cọ|rub(?:s|bing)?|forelegs",
    "Cọ hai chân trước",
    "Rubbing forelegs",
    ({ icon, p, line, b, dot }) => {
      icon(0, -176, 0, 324);
      dot(174, 0, 141, p.haze, 144, p.reed);
      for (let k of [-1, 1])
        line(
          [
            [170 + k * 93, -61],
            [170 + k * 62, -32],
            [170 + k * 8, 32 + k * 32 * b],
            [179 + k * 5, 83 + k * 31 * b],
          ],
          p.ink,
          13,
        );
    },
  ],
  [
    "mound",
    "tunnel termite",
    "mối|termites?",
    "tổ mối|hầm|buồng|tunnel|chamber",
    "Đường hầm trong tổ mối",
    "Termite galleries",
    nest,
  ],
  [
    "fishRest",
    "animals/fish_carp weed",
    "cá(?! voi)|fish",
    "nghỉ|ít cử động|đứng yên|rest(?:s|ing)?",
    "Chuyển động khi nghỉ",
    "Resting in water",
    ({ icon, b, bed, p }) => {
      bed(p.sand, 116);
      icon(1, -267, 44, 178);
      icon(1, 262, 25, 225);
      icon(0, 10, 39 + 5 * b, 345, b * 0.023);
    },
    "sea",
  ],
  [
    "senseRipple",
    "animals/fish_silver rock",
    "cá(?! voi)|fish",
    "nước đục|dao động|đường bên|vibrations|lateral line",
    "Dao động trong nước",
    "Water vibrations",
    ({ icon, ripple, p, b, dot }) => {
      icon(1, 201, 61, 164);
      ripple(150, 0, 208);
      icon(0, -149, b * 9, 344);
      for (let i = 0; i < 10; i++)
        dot(-237 + 19 * i, b * 9, 4, p.sun, 4, p.ink);
    },
    "sea",
  ],
  [
    "electricField",
    "reef_fish",
    "cá(?! voi)|fish",
    "phát điện|xung điện|electric pulse",
    "Minh họa xung điện",
    "Electric pulse model",
    ({ icon, ripple, p, b }) => {
      ripple(0, 0, 185, p.honey);
      icon(0, 0, b * 6, 415, 0, 1, { electric: true });
    },
    "sea",
  ],
  [
    "salinity",
    "reef_fish animals/fish_carp",
    "cá biển|cá nước ngọt|reef fish|freshwater fish",
    "nước ngọt|độ mặn|muối|salinity|salt",
    "So sánh lượng muối",
    "Salt in two habitats",
    ({ icon, rect, p, dot, b }) => {
      for (let i = 0; i < 2; i++) {
        let x = i ? 184 : -184;
        rect(x - 171, -154, 342, 310, i ? p.shallows : p.sky, 24);
        for (let n = 0; n < (i ? 42 : 4); n++)
          dot(
            x - 154 + ((n * 73) % 304),
            -131 + ((n * 113) % 265) + b * 7,
            4,
            p.cloud,
          );
        icon(1 - i, x, -13 + b * 5, 283);
      }
    },
  ],
  [
    "verticalSwim",
    "animals/fish_carp",
    "cá(?! voi)|fish",
    "nổi lên|bơi lên|ngoi lên|swims up|rises",
    "Bơi lên gần mặt nước",
    "Swimming upward",
    ({ icon, u, route, rect, p }) => {
      rect(-360, -157, 720, 314, p.shallows, 19);
      icon(0, -125 + 184 * u, 89 - 167 * u, 238, -0.33);
      route([138, 100], [207, 0], [239, -112]);
    },
  ],
  [
    "dissolve",
    "salt liquid",
    "nước biển|muối|seawater|salt",
    "hòa tan|tan trong|dissolv(?:e|es|ed)",
    "Muối hòa tan",
    "Dissolved salt",
    ({ icon, p, rect, dot, u }) => {
      icon(0, -219, 16, 243);
      rect(-44, -135, 379, 271, p.shallows, 22);
      for (let i = 0; i < 48; i++)
        dot(
          142 + u * (((i * 73) % 326) - 163),
          106 - u * ((i * 31) % 224),
          5,
          p.cloud,
          5,
          p.deep,
        );
    },
  ],
  [
    "pigment",
    "octopus",
    "bạch tuộc|octopus",
    "đổi màu|đốm|sắc tố|colo[u]?r|spots",
    "Các đốm màu thay đổi",
    "Changing colour patches",
    ({ icon, u, bed, p }) => {
      bed(p.sand, 107);
      icon(0, 0, -12, 391, 0, 1, { spots: u });
    },
    "sea",
  ],
  [
    "surface",
    "whale",
    "cá voi|whales?",
    "mặt nước|ngoi|thở|breath(?:es)?|surfac(?:e|es)",
    "Ngoi lên lấy hơi",
    "Surfacing for air",
    ({ icon, u, rect, p, line }) => {
      rect(-380, -40, 760, 218, p.deep, 20);
      icon(0, -125 + 185 * u, 79 - 131 * u, 312, -0.17);
      if (u > 0.68)
        for (let i = -2; i <= 2; i++)
          line(
            [
              [102, -86],
              [106 + 14 * i, -152 + 4 * i * i],
            ],
            p.foam,
            6,
            (u - 0.68) / 0.32,
          );
    },
    "land",
  ],
  [
    "winterLake",
    "ice animals/fish_silver",
    "mặt hồ|hồ nước|nước hồ|lake",
    "đóng băng|lớp băng|ice|freezes",
    "Nước dưới lớp băng",
    "Water beneath ice",
    ({ icon, u, rect, p, b }) => {
      rect(-360, -93, 720, 268, p.deep, 19);
      rect(-360, -122, 720, 28 + 49 * u, p.foam, 13);
      icon(1, 94 - 126 * u, 57 + b * 4, 245);
    },
    "sea",
  ],
];
function nest({ icon, p, dot, line, u, rect }) {
  rect(-366, -130, 732, 304, p.soil, 20);
  line(
    [
      [-33, -130],
      [-11, -53],
      [-168, 47],
      [172, 74],
      [124, -50],
      [-15, -55],
    ],
    p.sand,
    41,
  );
  for (const [x, y] of [
    [-168, 47],
    [172, 74],
    [124, -50],
  ])
    dot(x, y, 77, p.sand, 51);
  icon(1, -168 + 340 * u, 47 + 27 * u, 79);
  icon(1, 129, -50, 78);
  icon(1, -11 - 157 * u, -53 + 100 * u, 71);
}
