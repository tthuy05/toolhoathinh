const { sin, cos, PI } = Math;
export const land = [
  [
    "leafLight",
    "leaf",
    "lá cây|lá xanh|green leaf|leaves",
    "ánh sáng|màu xanh|xanh lục|light|green",
    "Ánh sáng từ lá",
    "Light from a leaf",
    ({ icon, route, p, line, u }) => {
      icon(0, 0, 69, 331);
      route([-252, -127], [-35, 21]);
      line(
        [
          [10, 21],
          [243, -133],
        ],
        p.darkgreen,
        13,
        u,
      );
    },
  ],
  [
    "lotusRoll",
    "plants/lotus drop",
    "lá sen|lotus",
    "giọt|trượt|lăn|drop|rolls",
    "Giọt nước trên lá sen",
    "Droplet on a lotus leaf",
    ({ icon, p, u, dot, line }) => {
      icon(0, -213, 0, 273);
      dot(111, 68, 206, p.green, 27, p.reed, 0.22);
      line(
        [
          [80, 64],
          [297, 110],
        ],
        p.darkgreen,
        4,
      );
      const x = -28 + 296 * u;
      dot(x, 7 + 0.22 * (x - 111), 39, p.shallows, 35, p.deep);
      dot(x - 16, -9 + 0.22 * (x - 111), 9, p.foam);
    },
  ],
  [
    "sunTrack",
    "flower legacy/effects/sun",
    "hướng dương|sunflowers?",
    "hướng|quay|nắng|mặt trời|turns?|sunlight",
    "Nụ non hướng về ánh sáng",
    "Young bud following light",
    ({ icon, p, u, line, dot, bed }) => {
      bed(p.meadow, 137);
      const x = 130 * (u - 0.5);
      line(
        [
          [0, 139],
          [0, 78],
          [x, -24],
        ],
        p.reed,
        14,
      );
      dot(-42, 74, 60, p.green, 20, p.reed, 0.55);
      dot(42, 94, 58, p.meadow, 23, p.reed, -0.45);
      icon(1, 500 * (u - 0.5), -90 - 31 * sin(u * PI), 123);
      dot(x, -29, 35, p.honey, 54, p.wood, 1.6 * u - 0.8);
      dot(x * 0.82, 1, 36, p.green, 24, p.reed);
    },
    "land",
  ],
  [
    "storeWater",
    "cactus drop",
    "xương rồng|cactus",
    "trữ|tích|thân|nước|stores?|stem",
    "Nước trong thân mọng",
    "Water in the stem",
    ({ icon, p, dot, u }) => {
      icon(0, -178, -3, 339);
      dot(155, 0, 121, p.green, 149, p.reed);
      dot(155, 0, 100, p.meadow, 129, p.reed);
      for (let i = 0; i < 7; i++)
        icon(1, 155 + 63 * sin(i * 2.1), -85 + i * 27, 24 + 27 * u);
    },
  ],
  [
    "shoot",
    "legacy/plants/bamboo",
    "tre|bamboo",
    "vươn|lóng|cao|grows?|shoot|stem",
    "Các lóng dài ra",
    "Lengthening internodes",
    ({ p, icon, rect, u, bed }) => {
      bed(p.sand, 138);
      icon(0, -197, -5, 186);
      for (let i = 0; i < 6; i++) {
        const h = 16 + 32 * u;
        rect(73, 140 - (i + 1) * h, 62, h, p.green, 8);
        rect(68, 139 - i * h, 72, 7, p.reed, 4);
      }
    },
  ],
  [
    "autumn",
    "leaf",
    "lá|leaves|leaf",
    "mùa thu|ngả vàng|đổi màu|autumn|turns yellow",
    "Sắc lá mùa thu",
    "Autumn colours",
    ({ p, dot, line, u }) => {
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 208;
        const a = +u * 2 - i + 1;
        dot(
          x,
          0,
          79,
          a > 1 ? p.honey : a > 0.3 ? p.sun : p.green,
          138,
          p.wood,
          0.26,
        );
        line(
          [
            [x - 40, 148],
            [x + 33, -123],
          ],
          p.wood,
          5,
        );
        for (let j = -2; j < 3; j++)
          for (let k of [-1, 1])
            line(
              [
                [x - j * 10, 38 * j],
                [x - j * 10 + 45 * k, 38 * j - 24],
              ],
              p.wood,
              2,
            );
      }
    },
  ],
  [
    "trapClose",
    "trap fly",
    "bắt ruồi|ăn côn trùng|flytrap",
    "ruồi|khép|đóng|bẫy|closes?|fly",
    "Hai thùy lá khép lại",
    "Closing leaf trap",
    ({ icon, u }) => {
      icon(1, 0, -134 + 117 * Math.min(1, 3 * u), 88);
      icon(0, 0, 4, 374, 0, 1, {}, Math.max(0, u - 0.3) * 1.49);
    },
  ],
  [
    "fold",
    "mimosa",
    "trinh nữ|xấu hổ|mimosa|sensitive plant",
    "cụp|gập|chạm|folds?|touch",
    "Các lá chét cụp lại",
    "Leaflets folding",
    ({ icon, u, p, line, dot }) => {
      icon(0, 0, 0, 385, 0, 1, {}, Math.max(0, u - 0.22) * 2);
      const x = -243 + 132 * sin(Math.min(1, u * 2) * PI);
      line(
        [
          [-350, -113],
          [x, -58],
        ],
        p.wood,
        13,
      );
      dot(x, -58, 12, p.honey);
    },
  ],
  [
    "gardenPlan",
    "buildings/house_detailed plants/areca_detailed plants/banana_detailed",
    "cau|chuối|areca|banana",
    "trước nhà|sau nhà|phía sau|in front|behind",
    "Bố trí cây quanh nhà",
    "Planting around a house",
    ({ p, icon, b, bed }) => {
      bed(p.meadow, 102);
      icon(2, 207, -17, 210, b * 0.021);
      icon(0, 0, 11, 344);
      icon(1, -226, -14, 154, b * 0.023);
    },
    "land",
  ],
  [
    "runoff",
    "buildings/house_detailed effects/rain",
    "mái ngói|mái nhà|mái dốc|roof",
    "mưa|chảy|thoát|rain|drains?",
    "Dòng nước trên mái dốc",
    "Runoff on a sloping roof",
    ({ icon, route, p, line, time }) => {
      icon(0, -192, 42, 312);
      line(
        [
          [17, 35],
          [155, -76],
          [342, 49],
        ],
        p.tile,
        18,
      );
      route([165, -103], [355, 27], [355, 125]);
      for (let j = 0; j < 36; j++) {
        let x = -330 + 19 * j,
          y = -168 + 84 * ((time * 2 + j * 0.21) % 1);
        line(
          [
            [x, y],
            [x - 2, y + 13],
          ],
          p.deep,
          3,
        );
      }
    },
  ],
  [
    "courtyard",
    "pond buildings/house_detailed",
    "ao|pond",
    "gần nhà|cạnh nhà|bên nhà|cạnh ao|by the house|near the house",
    "Ao cạnh nhà",
    "Pond beside a house",
    ({ icon, bed, p, dot, b }) => {
      bed(p.meadow, 18);
      icon(1, -180, -13, 345);
      icon(0, 152, 11, 373);
      dot(148, 74, 72 + 19 * b, null, 9, p.foam);
    },
    "land",
  ],
  [
    "potCooling",
    "legacy/props/jar",
    "chum|clay jar",
    "bay hơi|thành chum|thấm|evaporat(?:es|ion)|pores",
    "Hơi nước từ thành chum",
    "Evaporation from a jar",
    ({ icon, p, dot, time, rect, route }) => {
      icon(0, -210, 0, 278);
      rect(-14, -135, 111, 286, p.shallows, 14);
      rect(93, -135, 58, 286, p.soil, 6);
      for (let j = 0; j < 19; j++) {
        let f = (j * 0.32 + time * 0.35) % 1;
        dot(
          74 + 225 * f,
          109 - ((j * 31) % 139) - 123 * f * f,
          7 - f * 3,
          p.deep,
        );
      }
      route([85, 22], [193, 20], [242, -51], [267, -113]);
    },
  ],
  [
    "earthWall",
    "clay brick",
    "đất sét|đất nện|clay",
    "xếp|tường|viên gạch|wall|stack",
    "Tường từ các viên đất",
    "Building an earthen wall",
    ({ icon, p, u, rect }) => {
      icon(0, -217, 4, 214);
      for (let i = 0; i < 12; i++)
        rect(
          2 + (i % 3) * 103 - (Math.floor(i / 3) % 2) * 46,
          88 - Math.floor(i / 3) * 58 - (i === 11 ? 92 * (1 - u) : 0),
          98,
          52,
          p.tile,
          6,
        );
    },
  ],
  [
    "bund",
    "plants/rice_clump",
    "ruộng|rice field",
    "bờ ruộng|giữ nước|bờ đất|bunds?|holds water",
    "Bờ giữ nước trên ruộng",
    "Water retained by bunds",
    ({ icon, bed, rect, p, u }) => {
      bed(p.soil, 111);
      rect(-279, 91 - 44 * u, 558, 27 + 44 * u, p.shallows);
      for (let i = -2; i <= 2; i++) icon(0, i * 104, 46, 160);
      for (let x of [-341, 276]) rect(x, 15, 65, 128, p.soil, 14);
    },
    "land",
  ],
  [
    "stepField",
    "terraces plants/rice_clump",
    "bậc thang|terraces?",
    "sườn|tầng|bậc|slope|steps?",
    "Ruộng chia theo bậc",
    "Level terraces",
    ({ icon, p, rect, u }) => {
      icon(0, -195, 8, 335);
      for (let i = 0; i < 4; i++) {
        rect(6 + i * 85, 85 - i * 55, 92, 78 + i * 55, p.soil);
        rect(6 + i * 85, 85 - i * 55 - 10 * u, 81, 14 * u + 1, p.shallows);
        icon(1, 48 + i * 85, 60 - i * 55, 61);
      }
    },
  ],
  [
    "drawWater",
    "props/well",
    "giếng|well",
    "gầu|mực nước|kéo|bucket|water level",
    "Kéo gầu từ giếng",
    "Drawing water",
    ({ icon, p, rect, u, line }) => {
      icon(0, -173, 0, 301);
      for (let x of [39, 273]) rect(x, -76, 54, 249, p.wood, 6);
      rect(93, 52, 180, 121, p.shallows);
      const y = 85 - u * 214;
      line(
        [
          [182, -177],
          [182, y],
        ],
        p.ink,
      );
      rect(146, y, 75, 64, p.metal, 9);
      rect(146, y, 75, 10, p.abyss);
    },
  ],
  [
    "raisedFloor",
    "stilt",
    "nhà sàn|stilt house",
    "sàn|cột|nước|raised|posts|water",
    "Mặt sàn kê cao",
    "Raised floor",
    ({ icon, p, rect, u }) => {
      icon(0, 0, -16, 422);
      rect(-344, 148 - 47 * u, 688, 33 + 47 * u, p.deep + "b0", 9);
    },
    "land",
  ],
  [
    "wormRise",
    "worm effects/rain",
    "giun|giun đất|earthworms?",
    "mưa|mặt đất|bò lên|rain|surface",
    "Giun lên mặt đất",
    "Worm at the surface",
    ({ icon, u, bed, p, line, time }) => {
      bed(p.soil, 5);
      for (let i = 0; i < 29; i++) {
        let x = -331 + i * 23,
          y = -161 + 125 * ((time * 2 + i * 0.3) % 1);
        line(
          [
            [x, y],
            [x - 5, y + 15],
          ],
          p.deep,
        );
      }
      icon(0, -96 + 225 * u, 96 - 132 * u, 247, -0.35);
    },
    "land",
  ],
  [
    "collapse",
    "cave",
    "hố sụt|khoảng rỗng|sinkhole|cavity",
    "sụt|sập|lún|collaps(?:es|e)",
    "Mặt đất sụt vào khoang rỗng",
    "Collapse over a cavity",
    ({ p, rect, dot, u }) => {
      rect(-356, -77, 712, 249, p.soil, 13);
      dot(0, 44, 159, p.ink, 92);
      rect(-117, -77, 235, 101, p.ink);
      for (let i = -3; i <= 3; i++)
        rect(
          i * 34 - 16,
          -77 + 135 * u * (1 - 0.054 * i * i),
          34,
          48,
          p.meadow,
          6,
        );
    },
  ],
  [
    "cavern",
    "cave",
    "đá vôi|hang động|limestone|cave",
    "khe|nước|rộng|water|crack",
    "Nước qua khe đá vôi",
    "Water in a limestone crack",
    ({ icon, rect, p, u, route }) => {
      icon(0, -211, 0, 298);
      rect(-9, -128, 335, 276, p.wood, 14);
      const w = 14 + 70 * u;
      rect(141 - w / 2, -131, w, 226, p.abyss, 10);
      rect(142, 62, 190, w, p.abyss, 15);
      route([141, -169], [141, 87], [343, 87]);
    },
  ],
  [
    "rootCrack",
    "effects/root_system rock",
    "rễ cây|rễ nhỏ|roots?",
    "khe|đất cứng|nứt|crack|hard soil",
    "Rễ men theo khe nứt",
    "Roots following a crack",
    ({ p, rect, line, u, icon }) => {
      icon(0, -192, 1, 289);
      rect(20, -127, 319, 280, p.wood, 9);
      let pts = [
        [171, -153],
        [171, -67],
        [123, -12],
        [187, 59],
        [164, 142],
      ];
      line(pts, p.ink, 27);
      line(pts, p.cloud, 12, u);
    },
  ],
  [
    "humus",
    "decay worm",
    "đất|mùn|soil",
    "mùn|hữu cơ|humus|organic matter",
    "Mùn trong đất",
    "Humus in soil",
    ({ icon, rect, p, u, dot }) => {
      rect(-338, -32, 676, 206, p.soil, 17);
      rect(-338, -32, 676, 30 + 52 * u, p.wood, 13);
      icon(0, -128, -58, 180);
      icon(1, 161 - 119 * u, 84, 204);
      for (let i = 0; i < 40; i++)
        dot(
          -280 + ((i * 43) % 551),
          -54 + ((i * 41) % 134) * u,
          4 + (i % 5),
          p.ink,
        );
    },
  ],
  [
    "litter",
    "leaf decay",
    "lá|leaf|leaves",
    "chôn|vùi|phân hủy|mục|buried|decompos(?:e|es|ing)",
    "Lá mục trong đất",
    "Leaf breaking down",
    ({ rect, p, icon, dot, u }) => {
      rect(-355, -151, 710, 317, p.soil, 16);
      icon(0, -177, -6, 270);
      icon(1, 117, 4, 263 - 78 * u);
      for (let i = 0; i < 20; i++)
        dot(
          121 + (((i * 63) % 296) - 135) * u,
          82 + ((i * 47) % 80) * u,
          4 + (i % 6),
          p.wood,
        );
    },
  ],
  [
    "erupt",
    "volcano",
    "núi lửa|volcano",
    "phun|dung nham|trào|erupt(?:s|ion)?|lava",
    "Dòng dung nham",
    "Lava flow",
    ({ icon, time, p, line, cloud, u }) => {
      icon(0, 0, 24, 424);
      cloud(28 + 81 * u, -115, 63 + 33 * u, p.metal);
      for (let k of [-1, 1])
        line(
          [
            [0, -72],
            [58 * k, -60],
            [82 * k, 19],
            [129 * k, 88],
            [173 * k, 164],
          ],
          p.coral,
          13,
          u,
        );
    },
  ],
  [
    "slip",
    "fault",
    "đứt gãy|động đất|fault|earthquake",
    "trượt|dịch|rung|slip|move",
    "Hai khối đá dịch chuyển",
    "Slip along a fault",
    ({ icon, p, route, u }) => {
      icon(0, 0, 0, 416, 0, 1, {}, u * 1.5);
      route([-224, 89], [-224, -89]);
      route([224, -89], [224, 89]);
    },
  ],
  [
    "lattice",
    "diamond",
    "kim cương|diamond",
    "tinh thể|mạng|nguyên tử|lattice|crystal|carbon",
    "Minh họa liên kết quanh một nguyên tử",
    "Model of bonds around one atom",
    ({ p, icon, line, dot, u }) => {
      icon(0, -194, 0, 291);
      const bonds = [
        [173, -133],
        [51, 71],
        [252, 94],
        [166, 37],
      ];
      for (const [j, pos] of bonds.entries()) {
        line([[166, -12], pos], p.abyss, 7, u);
        dot(...pos, j === 3 ? 14 : 22, p.deep, 21, p.ink);
      }
      dot(166, -12, 28, p.metal, 28, p.ink);
    },
  ],
];
