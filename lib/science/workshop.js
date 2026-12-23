const { sin, cos, PI } = Math;
function foam({ p, icon, dot, u, time }, sphere) {
  icon(0, -195, 43, 247);
  const n = sphere ? 1 : 13;
  for (let i = 0; i < n; i++) {
    const r = sphere ? 106 + 33 * u : 23 + (i % 4) * 4;
    const x = sphere ? 135 : 39 + ((i * 51) % 263),
      y = sphere ? 0 : 139 - 269 * ((time * 0.21 + 0.23 * i) % 1);
    dot(x, y, r, p.shallows + "74", r, p.abyss);
    dot(x - 0.39 * r, y - 0.46 * r, 0.19 * r, p.foam);
  }
}
function rotate({ draw, line, dot, p }, x, y, r, a) {
  dot(x, y, r, p.haze, r, p.ink);
  draw(
    x,
    y,
    1,
    () => {
      for (let i = 0; i < 8; i++)
        line(
          [
            [0, 0],
            [r * cos((i * PI) / 4), r * sin((i * PI) / 4)],
          ],
          p.deep,
          3,
        );
    },
    a,
  );
  dot(x, y, 9, p.honey, 9, p.ink);
}
function grain({ dot, p }, x, y, col = p.cloud) {
  for (let i = 0; i < 30; i++)
    dot(x + 8 * (i % 10) - 33, y - 9 * Math.floor(i / 10), 6, col, 5, p.wood);
}
export const workshop = [
  [
    "soapFoam",
    "soap",
    "xà phòng(?!.*hình cầu)|soap(?!.*spherical)",
    "bọt|bubbles?|foam",
    "Bọt xà phòng",
    "Soap foam",
    (q) => foam(q, false),
  ],
  [
    "sphere",
    "soap",
    "bong bóng|bubble",
    "cầu|tròn|spherical|round",
    "Màng bao quanh không khí",
    "A spherical film",
    (q) => foam(q, true),
  ],
  [
    "oxidize",
    "metal",
    "sắt|kim loại|iron",
    "gỉ|rỉ sét|rust(?:s|ing)?",
    "Vết gỉ trên sắt",
    "Rust on iron",
    ({ p, icon, u, dot, rect }) => {
      icon(0, -198, 0, 277);
      rect(-18, -111, 334, 222, p.metal, 25);
      for (let i = 0; i < 42; i++)
        dot(
          6 + ((i * 89) % 277),
          -85 + ((i * 41) % 165),
          1 + (5 + (i % 18)) * u,
          i % 2 ? p.tile : p.wood,
          2 + (i % 12) * u,
        );
    },
  ],
  [
    "mirrorRay",
    "mirror",
    "gương|mirror",
    "phản xạ|tia sáng|phản chiếu|reflect(?:s|ion)?|light ray",
    "Tia tới và tia phản xạ",
    "Incident and reflected rays",
    ({ p, icon, rect, line, route }) => {
      icon(0, -222, 9, 283);
      rect(-86, 94, 421, 27, p.deep, 8);
      line(
        [
          [119, -158],
          [119, 94],
        ],
        p.metal,
      );
      route([-68, -112], [119, 94], [306, -112]);
    },
  ],
  [
    "shadowLength",
    "person legacy/effects/sun",
    "bóng|shadow",
    "mặt trời|dài|ngắn|sun|length",
    "Độ dài của bóng",
    "Shadow length",
    ({ p, icon, bed, dot, u }) => {
      bed(p.sand, 129);
      const len = 123 - 79 * u;
      dot(len - 42, 133, len, p.wood, 13);
      icon(0, -42, 42, 224);
      icon(1, -301 + 178 * u, -11 - 116 * u, 124);
    },
    "land",
  ],
  [
    "echo",
    "person",
    "tiếng vang|echo|âm thanh",
    "vọng|dội|trở lại|tường|returns?|wall",
    "Âm phản xạ trở về",
    "Returning echo",
    ({ icon, rect, p, dot, u, line }) => {
      icon(0, -227, 20, 308);
      rect(239, -165, 45, 331, p.wood);
      line(
        [
          [-191, -68],
          [235, -45],
          [-191, -21],
        ],
        p.abyss,
        5,
        u,
      );
      dot(-191 + 426 * (1 - Math.abs(2 * u - 1)), -68 + 47 * u, 14, p.honey);
    },
  ],
  [
    "heatFlow",
    "metal wood hand",
    "kim loại|metal",
    "truyền nhiệt|nhiệt|heat",
    "Minh họa truyền nhiệt",
    "Heat transfer model",
    ({ icon, p, line, u }) => {
      for (let i = 0; i < 2; i++) {
        const x = i ? 184 : -184;
        icon(i, x, 75, 225);
        icon(2, x, -58, 154, PI);
        for (let n of [-1, 0, 1])
          line(
            [
              [x + 21 * n, 2],
              [x + 21 * n, 10 + u * (i ? 28 : 73)],
            ],
            p.tile,
            6,
          );
      }
    },
  ],
  [
    "afterglow",
    "star",
    "vật|ngôi sao|miếng dán|sticker|object",
    "phát sáng|dạ quang|glows?",
    "Ánh sáng trong bóng tối",
    "Glow in darkness",
    ({ p, icon, c, dot, u }) => {
      for (let j = 0; j < 6; j++) {
        c.save();
        c.globalAlpha = 0.08 * (1 - u * 0.85);
        dot(0, 0, 91 + j * 22, p.sun);
        c.restore();
      }
      icon(0, 0, 0, 236);
    },
    "night",
  ],
  [
    "fogGlass",
    "glass drop",
    "kính|glass",
    "mờ|hơi nước|đọng|mist|fog(?:s|gy)?",
    "Giọt nhỏ bám trên kính",
    "Droplets on glass",
    ({ icon, p, dot, rect, u }) => {
      icon(0, -211, 0, 237);
      rect(-25, -141, 343, 283, p.sky, 16);
      for (let j = 0; j < 88; j++)
        dot(
          ((j * 101) % 317) - 11,
          ((j * 43) % 243) - 123,
          2 + u * (4 + (j % 6)),
          p.foam,
          3 + u * (6 + (j % 9)),
          p.shallows,
        );
    },
  ],
  [
    "windRotor",
    "windmill",
    "cối xay gió|windmill",
    "quay|cánh|turns?|blades?",
    "Gió làm quay cánh",
    "Wind turns the blades",
    ({ icon, p, bed, time, line }) => {
      bed(p.meadow, 137);
      icon(0, 79, -9, 370);
      for (let i = 0; i < 5; i++) {
        const x = -342 + ((time * 110 + i * 37) % 159);
        line(
          [
            [x, -126 + i * 41],
            [x + 119, -126 + i * 41],
          ],
          p.deep,
          5,
        );
      }
    },
    "land",
  ],
  [
    "waterRotor",
    "waterwheel",
    "guồng|bánh xe nước|waterwheel|water wheel",
    "quay|chảy|cánh|turns?|flow",
    "Nước đẩy các cánh",
    "Water drives the paddles",
    ({ icon, p, rect, route, time }) => {
      rect(-374, 97, 748, 69, p.deep, 15);
      icon(0, 0, -5, 354, 0, 1, {}, -time);
      route([-311, 134], [0, 134], [309, 134]);
    },
  ],
  [
    "tension",
    "bridge",
    "cầu treo|suspension bridge",
    "cáp|tải|dây|cables?|load",
    "Mặt cầu và dây treo",
    "Deck and hangers",
    ({ p, icon, u, rect, line }) => {
      icon(0, 0, -13, 445);
      const x = -166 + 332 * u;
      rect(x - 24, 30, 48, 32, p.tile, 4);
      for (const k of [-1, 1])
        line(
          [
            [0, 62],
            [0, -13],
            ...Array.from({ length: 16 }, (_, j) => [
              (k * 118 * (j + 1)) / 16,
              -13 - 149 * ((j + 1) / 16) ** 2,
            ]),
          ],
          p.honey,
          5,
          u,
        );
    },
  ],
  [
    "ballast",
    "rails rock",
    "đường ray|tà vẹt|tracks|railway",
    "đá dăm|đỡ|tải|ballast|supports?",
    "Tà vẹt trên lớp đá dăm",
    "Sleepers on ballast",
    ({ icon, p, rect, route }) => {
      icon(0, -215, 7, 237);
      for (let i = 0; i < 19; i++)
        icon(1, 18 + (i % 7) * 48, 39 + 38 * Math.floor(i / 7), 65);
      rect(1, -24, 336, 39, p.wood);
      for (const x of [72, 246]) {
        rect(x - 23, -69, 46, 50, p.metal);
        route([x, -142], [x, -29], [x + 25, 75]);
      }
    },
  ],
  [
    "rounded",
    "plane",
    "máy bay|plane|airplane",
    "cửa sổ|bo tròn|window|rounded",
    "Góc cửa sổ bo tròn",
    "Rounded window corners",
    ({ p, icon, rect, u, line }) => {
      icon(0, -176, 11, 336);
      rect(37, -149, 237, 298, p.metal, 81);
      rect(56, -132, 199, 264, p.sky, 66);
      const pts = Array.from({ length: 21 }, (_, i) => [
        189 + 76 * sin((i * PI) / 40),
        -64 - 77 * cos((i * PI) / 40),
      ]);
      line(pts, p.tile, 11, u);
    },
  ],
  [
    "hull",
    "ship liquid",
    "tàu thép|tàu thủy|ship",
    "nổi|chiếm chỗ|mực nước|floats?|displaces?",
    "Thân tàu ở mặt nước",
    "Hull at the waterline",
    ({ icon, p, b, rect, route }) => {
      rect(-351, 52, 702, 119, p.shallows);
      icon(0, 0, -19 + 6 * b, 376);
      for (let x of [-74, 74]) route([x, 148], [x, 73]);
    },
  ],
  [
    "cooling",
    "fridge",
    "tủ lạnh|fridge|refrigerator",
    "nhiệt|tỏa|heat|cools?",
    "Nhiệt truyền ra ngoài",
    "Heat moving out",
    ({ icon, p, route, line, u }) => {
      icon(0, -124, 2, 372);
      for (let i = -1; i <= 1; i++)
        route(
          [-98, i * 71],
          [97, i * 71],
          [201, i * 71 - 27],
          [262, i * 71 - 53],
        );
      line(
        [
          [42, -131],
          [42, 124],
        ],
        p.coral,
        11,
        u,
      );
    },
  ],
  [
    "counterweight",
    "elevator",
    "thang máy|elevator",
    "đối trọng|đi lên|lên cao|counterweight|rises?",
    "Cabin và đối trọng",
    "Car and counterweight",
    (q) => {
      const { icon, line, u, rect, p } = q,
        y = 44 - 117 * u;
      line(
        [
          [-64, y],
          [-64, -112],
          [64, -112],
          [64, -69 - y],
        ],
        p.ink,
        7,
      );
      rotate(q, 0, -112, 63, u * 1.86);
      icon(0, -64, y + 64, 151);
      rect(42, -69 - y, 45, 94, p.wood, 7);
    },
  ],
  [
    "bikeRide",
    "props/bicycle wheel",
    "xe đạp|bicycles?|bike",
    "bánh|chuyển động|lăn|rolls?|wheels?",
    "Bánh xe lăn trên đường",
    "Wheels rolling along a road",
    (q) => {
      const { p, u, bed, line, rect } = q,
        x = -133 + 266 * u;
      bed(p.far, 104);
      for (let k of [-1, 1]) rotate(q, x + 119 * k, 29, 75, (266 * u) / 75);
      line(
        [
          [x - 119, 29],
          [x - 35, -89],
          [x, 29],
          [x - 119, 29],
          [x, 29],
          [x + 78, -78],
          [x - 35, -89],
        ],
        p.tile,
        10,
      );
      line(
        [
          [x + 119, 29],
          [x + 61, -138],
          [x + 103, -138],
        ],
        p.ink,
        9,
      );
      rect(x - 72, -107, 72, 13, p.ink, 7);
    },
    "land",
  ],
  [
    "paperSheet",
    "paper",
    "giấy|paper",
    "sợi|bột giấy|ép|fibres?|pulp",
    "Ép lớp xơ sợi",
    "Pressing a sheet of fibres",
    ({ icon, p, rect, u, line }) => {
      for (let i = 0; i < 37; i++) {
        let y = 57 - i * 4 + u * i * 3;
        line(
          [
            [-321, y],
            [-224, y + 4],
            [-79, y],
          ],
          i % 2 ? p.wood : p.sand,
          5,
        );
      }
      rect(-332, -121 + 113 * u, 272, 32, p.metal, 8);
      rect(-332, 64, 272, 32, p.metal, 8);
      icon(0, 168, 0, 291);
    },
  ],
  [
    "evaporateSalt",
    "salt legacy/effects/sun",
    "ruộng muối|salt pans?",
    "nắng|bay hơi|kết tinh|evaporation|crystals?",
    "Muối kết tinh trên ruộng",
    "Crystals in salt pans",
    ({ icon, p, rect, u, dot }) => {
      icon(1, -174, -88, 131);
      rect(-316, 44 + 91 * u, 339, 108 - 91 * u, p.shallows, 8);
      for (let i = 0; i < 18; i++)
        dot(-304 + ((i * 53) % 312), 141 - (i % 3) * 14, 1 + 10 * u, p.cloud);
      icon(0, 187, -8, 278);
    },
  ],
  [
    "brickMold",
    "clay brick",
    "đất sét|viên gạch|bricks?|clay",
    "khuôn|tạo hình|mold|shape|mould",
    "Tạo hình bằng khuôn",
    "Forming in a mould",
    ({ icon, p, rect, u }) => {
      icon(0, -193, 18, 256);
      rect(-318, -122 + 41 * u, 239, 34, p.wood, 7);
      rect(-315, 84, 233, 25, p.wood);
      icon(1, 167, 8, 327);
    },
  ],
  [
    "glassBatch",
    "bottle",
    "thủy tinh|glass bottle",
    "cát|hỗn hợp|nóng chảy|sand|mixture",
    "Cát trong phối liệu thủy tinh",
    "Sand in a glass batch",
    ({ p, icon, dot, rect, u }) => {
      for (let j = 0; j < 88; j++)
        dot(-293 + ((j * 13) % 161), 107 - (j % 9) * 7, 6, p.sand);
      rect(-81, 18, 155, 116, p.wood, 13);
      dot(-4, 19, 77, p.coral, 21);
      for (let j = 0; j < 28; j++)
        dot(
          -63 + ((j * 39) % 128),
          12 - 121 * ((u + j * 0.17) % 1),
          5,
          p.honey,
        );
      icon(0, 225, 2, 310);
    },
  ],
  [
    "latex",
    "rubber",
    "cao su|latex|rubber",
    "mủ|hứng|chảy|drips?|cup",
    "Hứng mủ cao su",
    "Collecting latex",
    ({ icon, p, rect, dot, time, path }) => {
      icon(0, -157, 1, 342);
      rect(99, -162, 123, 317, p.wood);
      path("M80 61H241Q223 155 165 143Q94 145 80 61Z", p.metal);
      dot(160, 63, 77, p.cloud, 14);
      dot(160, -100 + 158 * ((time * 0.66) % 1), 9, p.cloud, 14);
    },
  ],
  [
    "weave",
    "silk",
    "tơ tằm|sợi tơ|silk",
    "dệt|đan|vải|weave|cloth",
    "Sợi đan thành vải",
    "Weaving threads into cloth",
    ({ icon, p, line, u }) => {
      icon(0, -204, 6, 290);
      for (let i = 0; i < 11; i++)
        line(
          [
            [i * 23 + 29, -132],
            [i * 23 + 29, 132],
          ],
          p.honey,
          11,
        );
      for (let i = 0; i < 11; i++) {
        let y = 115 - i * 22;
        line(
          [
            [12, y],
            [278, y],
          ],
          p.wood,
          10,
          Math.min(1, Math.max(0, u * 13 - i)),
        );
        for (let j = i % 2; j < 11; j += 2)
          line(
            [
              [29 + j * 23, y - 7],
              [29 + j * 23, y + 7],
            ],
            p.honey,
            11,
          );
      }
    },
  ],
  [
    "pencilCore",
    "pencil wood",
    "bút chì|pencil",
    "lõi|ruột|gỗ|core|wood",
    "Lõi nằm giữa hai lớp gỗ",
    "Core between wooden halves",
    ({ p, rect, icon, u }) => {
      icon(0, 209, 0, 245);
      rect(-334, 9, 346, 48, p.sand, 9);
      rect(-348, -7, 368, 17, p.ink);
      rect(-334, -155 + 98 * u, 346, 48, p.honey, 9);
    },
  ],
  [
    "canePress",
    "cane",
    "mía|sugarcane",
    "ép|đường|press(?:ed)?|juice",
    "Ép lấy nước mía",
    "Pressing sugarcane",
    (q) => {
      const { icon, p, rect, dot, time } = q;
      icon(0, -211, 2, 304);
      rect(-43, -32, 207, 18, p.green);
      for (let i of [-1, 1]) rotate(q, 95, -23 + 64 * i, 54, time * -i);
      for (let j = 0; j < 9; j++)
        dot(
          193 + (j % 3) * 19,
          -3 + 116 * ((time + j * 0.27) % 1),
          6,
          p.honey,
          9,
        );
      rect(165, 112, 103, 48, p.sand, 9);
    },
  ],
  [
    "cocoaBar",
    "cocoa",
    "ca cao|sô-cô-la|chocolate|cocoa",
    "hạt|khuôn|thanh|beans?|bar",
    "Từ hạt đến thanh sô-cô-la",
    "From beans to a chocolate bar",
    ({ icon, p, rect, u, route }) => {
      icon(0, -225, 0, 259);
      route([-91, 0], [32, 0]);
      rect(84, -136, 214, 272, p.ink, 8);
      for (let i = 0; i < 12; i++)
        rect(
          91 + (i % 3) * 67,
          -127 + Math.floor(i / 3) * 66,
          62,
          58,
          p.wood,
          6 + 8 * u,
        );
    },
  ],
];
