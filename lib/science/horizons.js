const { sin, cos, PI } = Math;
function stars({ dot, p, time }) {
  for (let i = 1; i < 44; i++)
    dot(
      -365 + ((i * 177) % 730),
      -173 + ((i * i * 57) % 350),
      1.9 + 0.65 * sin(i + time),
      p.cloud,
    );
}
function shade(x, y, r, ctx, angle = 0) {
  ctx.draw(
    x,
    y,
    r / 100,
    () => ctx.path("M0 -100 A100 100 0 0 1 0 100Z", ctx.p.night + "BC", null),
    angle,
  );
}
function snow({ dot, p, time }) {
  for (let i = 1; i <= 42; i++)
    dot(
      -360 + ((i * 129) % 720) + 10 * sin(time + i),
      -180 + 330 * ((i * 0.71 + time * 0.24) % 1),
      2 + (i % 4),
      p.cloud,
    );
}
const assume = "hypothesis";
export const horizons = [
  [
    "dayNight",
    "earth legacy/effects/sun",
    "trái đất|địa cầu|earth",
    "ban ngày|ban đêm|ngày và đêm|day and night|daylight|nighttime",
    "Ngày và đêm · Minh họa",
    "Day and night · Model",
    (ctx) => {
      const { icon, line, p, route } = ctx;
      stars(ctx);
      icon(1, -260, 0, 153);
      for (const y of [-66, 0, 66]) route([-180, y], [-54, y]);
      icon(0, 116, 0, 361);
      shade(116, 0, 151, ctx);
      line(
        [
          [116, -175],
          [116, 175],
        ],
        p.cloud + "88",
        2,
      );
    },
    "night",
  ],
  [
    "seasons",
    "earth legacy/effects/sun",
    "trái đất|earth",
    "trục nghiêng|nghiêng.*trục|mùa|tilted axis|seasons",
    "Trục nghiêng · Không theo tỉ lệ",
    "Tilted axis · Not to scale",
    (ctx) => {
      const { icon, line, dot, p, u } = ctx;
      stars(ctx);
      dot(0, 0, 281, null, 116, p.far);
      icon(1, 0, 0, 103);
      const a = PI * (1 + u),
        x = 281 * cos(a),
        y = 116 * sin(a);
      icon(0, x, y, 132, 0.4);
      shade(x, y, 55, ctx, Math.atan2(y, x));
      line(
        [
          [x - 27, y + 64],
          [x + 27, y - 64],
        ],
        p.cloud,
        4,
      );
    },
    "night",
  ],
  [
    "moonPhase",
    "moon",
    "mặt trăng|trăng|moon",
    "pha|phần sáng|khuyết|lưỡi liềm|phases?|crescent|lit portion",
    "Phần sáng nhìn thấy",
    "Visible sunlit portion",
    (ctx) => {
      const { icon, p, c, u } = ctx;
      stars(ctx);
      icon(0, 0, 0, 365);
      c.beginPath();
      c.arc(0, 0, 142, PI / 2, PI * 1.5);
      const k = cos(0.34 + u * 2.7);
      c.ellipse(
        0,
        0,
        Math.max(0.001, Math.abs(k) * 142),
        142,
        0,
        -PI / 2,
        k >= 0 ? PI / 2 : -1.5 * PI,
        k < 0,
      );
      c.closePath();
      c.fillStyle = p.night + "EE";
      c.fill();
    },
    "night",
  ],
  [
    "blueSky",
    "legacy/effects/sun",
    "bầu trời|khí quyển|sky|atmosphere",
    "tán xạ|ánh sáng xanh(?! lục| lá)|scatters?|blue light",
    "Tán xạ ánh sáng xanh",
    "Scattered blue light",
    ({ icon, p, dot, line, u, time, bed }) => {
      bed(p.meadow, 132);
      icon(0, -286, -104, 128);
      for (let i = 0; i < 3; i++) {
        const y = -111 + 56 * i,
          x = -80 + i * 83;
        line(
          [
            [-221, y - 20],
            [x, y],
            [316, y + 27],
          ],
          p.honey,
          5,
        );
        dot(x, y, 9, p.foam, 9, p.deep);
        for (let j = 0; j < 6; j++) {
          const a = (j * PI) / 3 + 0.43;
          const d = 44 + u * 54;
          line(
            [
              [x, y],
              [x + d * cos(a), y + d * sin(a)],
            ],
            p.blue,
            4,
          );
          dot(
            x + d * cos(a) * ((time + i) % 1),
            y + d * sin(a) * ((time + i) % 1),
            6,
            p.deep,
          );
        }
      }
    },
    "land",
  ],
  [
    "sunset",
    "legacy/effects/sun",
    "hoàng hôn|mặt trời|sunset|sun",
    "đỏ|chân trời|chạng vạng|red|horizon",
    "Hoàng hôn",
    "Sunset",
    ({ c, p, rect, dot, path, u }) => {
      const sky = c.createLinearGradient(0, -180, 0, 110);
      sky.addColorStop(0, p.night);
      sky.addColorStop(0.66, p.coral);
      sky.addColorStop(1, p.honey);
      rect(-380, -180, 760, 350, sky, 26);
      const y = -65 + 155 * u;
      dot(46, y, 108, p.sun + "46");
      dot(46, y, 82, p.coral, 82, p.rose);
      path(
        "M-380 54Q-208 2 -66 96Q69 120 225 58Q315 30 380 55V169H-380Z",
        p.abyss,
        null,
      );
      rect(-380, 122, 760, 54, p.deep, 6);
      for (let i = 0; i < 7; i++)
        rect(
          -15 + 16 * sin(i + u * 7),
          123 + i * 7,
          133 - i * 10,
          4,
          p.sand,
          2,
        );
    },
  ],
  [
    "lunarEclipse",
    "earth moon legacy/effects/sun",
    "nguyệt thực|bóng trái đất|lunar eclipse|earth.s shadow",
    "mặt trăng|trăng|moon",
    "Nguyệt thực · Không theo tỉ lệ",
    "Lunar eclipse · Not to scale",
    (ctx) => {
      stars(ctx);
      const { u, p, icon, path } = ctx;
      icon(2, -274, 0, 183);
      path("M-273 -80L345 -52V52L-273 80Z", p.honey + "40", p.honey, 2);
      const y = -126 + 126 * u;
      icon(1, 237, y, 112);
      path("M-30 -68L347 -52V52L-30 68Z", p.night + "D9", null);
      icon(0, -30, 0, 165);
      shade(-30, 0, 69, ctx);
    },
    "night",
  ],
  [
    "tide",
    "earth moon",
    "thủy triều|thuỷ triều|tides?|tidal",
    "nước|trái đất|mặt trăng|water|earth|moon",
    "Thủy triều · Mô hình đơn giản",
    "Tides · Simplified model",
    (ctx) => {
      const { icon, draw, dot, u, p } = ctx;
      stars(ctx);
      draw(
        -69,
        0,
        1,
        () => {
          dot(0, 0, 163, p.shallows, 111, p.foam);
          icon(1, 340, 0, 112);
        },
        0.36 - u * 0.72,
      );
      icon(0, -69, 0, 237);
    },
    "night",
  ],
  [
    "freefall",
    "astronaut earth",
    "phi hành gia|astronauts?",
    "lơ lửng|trôi|rơi tự do|quỹ đạo|float(?:s|ing)?|free fall|orbit",
    "Lơ lửng trên quỹ đạo",
    "Floating in orbit",
    (ctx) => {
      const { p, rect, dot, icon, u } = ctx;
      stars(ctx);
      rect(-361, -168, 722, 336, p.metal, 45);
      rect(-345, -152, 690, 304, p.abyss, 33);
      dot(188, -22, 116, p.night, 116, p.haze);
      icon(1, 183, -23, 188);
      icon(0, -187 + 162 * u, -39 + 68 * u, 238, 0.62 * u - 0.25);
      rect(-242 + 170 * u, -83 + 67 * u, 25, 24, p.honey, 5);
    },
    "night",
  ],
  [
    "flock",
    "bird",
    "chim|birds?|flock|geese",
    "chữ v|hình v|v formation|v shape|v-shaped",
    "Đàn chim bay hình chữ V",
    "V formation",
    ({ icon, cloud, u, b }) => {
      cloud(221 - 120 * u, -85, 90);
      cloud(-180 - 67 * u, 114, 56);
      for (let i = -3; i <= 3; i++)
        icon(0, 74 + 210 * u - 110 * Math.abs(i), i * 48 + b * 8, 96, 0.05 * b);
    },
    "land",
  ],
  [
    "den",
    "bear",
    "gấu|bears?",
    "ngủ đông|nghỉ đông|trú đông|hibernat(?:e|es|ing|ion)|winter rest",
    "Gấu nghỉ đông",
    "Winter rest",
    (ctx) => {
      const { p, bed, path, icon, dot, line, b } = ctx;
      snow(ctx);
      bed(p.cloud, 102);
      path("M-282 114Q-243 -147 -60 -150Q204 -180 287 114Z", p.brown);
      path("M-217 114Q-169 -100 15 -78Q170 -72 219 114Z", p.night);
      dot(0, 100, 191, p.sand, 23);
      icon(0, -15, 36 - b * 2, 307 + b * 6, 0, 1, { resting: true }, 0);
    },
    "land",
  ],
  [
    "desert",
    "camel",
    "lạc đà|camels?",
    "bướu|sa mạc|cát|humps?|desert|sand",
    "Lạc đà trên cát",
    "Camel on sand",
    ({ p, icon, path, bed, u, dot }) => {
      dot(237, -99, 62, p.sun);
      path("M-380 70Q-263 -39 -79 39T380 19V150H-380Z", p.honey, null);
      bed(p.sand, 100);
      icon(0, -213 + 396 * u, -13, 311);
    },
    "land",
  ],
  [
    "huddle",
    "penguin",
    "cánh cụt|penguins?",
    "sát|tụm|co cụm|xích lại|huddle(?:s|d|ing)?|together",
    "Chim cánh cụt tụm lại",
    "Penguins huddle",
    (ctx) => {
      const { icon, p, bed, u } = ctx;
      snow(ctx);
      bed(p.cloud, 69);
      for (let i = -1; i <= 1; i++)
        icon(0, i * (247 - 122 * u), -28, 263, -i * u * 0.1);
      for (let i of [-1, 1])
        icon(0, i * (157 - 89 * u), 46, 250, -i * u * 0.06);
    },
    "land",
  ],
  [
    "owlWing",
    "owl",
    "cú|cú mèo|owls?",
    "bay|cánh|lông|fl(?:y|ies|ying)|wings?|feathers?",
    "Cánh cú khi bay",
    "Owl wings in flight",
    (ctx) => {
      stars(ctx);
      const { c, p, draw, path, icon, u, b, line } = ctx;
      draw(-105 + 207 * u, -17 + 17 * b, 1, () => {
        for (const side of [-1, 1])
          draw(
            side * 50,
            0,
            1,
            () => {
              c.scale(1, side);
              path("M0 0Q88 -59 197 -19Q153 39 77 42L0 35Z", p.wood);
              for (let i = 1; i < 9; i++)
                line(
                  [
                    [i * 19, 5],
                    [15 + i * 19, 29 - i],
                  ],
                  p.sand,
                  3,
                );
            },
            side === 1 ? 0.24 * b : PI - 0.24 * b,
          );
        icon(0, 0, 0, 223);
      });
    },
    "night",
  ],
  [
    "stash",
    "squirrel seed",
    "sóc|squirrel[s]?",
    "giấu|cất|hạt|tích trữ|stor(?:e|es|ing)|nuts?|seeds?",
    "Sóc cất hạt",
    "Storing seeds",
    ({ p, bed, dot, icon, u }) => {
      bed(p.meadow, 66);
      dot(132, 92, 83, p.wood, 31);
      const x = -197 + 213 * Math.min(1, u * 1.51);
      icon(0, x, 7, 275, 0, 1, {}, Math.min(0.66, u) * 4);
      icon(1, x + 101, -6 + 104 * Math.max(0, (u - 0.66) / 0.34), 60);
    },
    "land",
  ],
  [
    "lifespan",
    "turtle",
    "rùa|turtles?|tortoises?",
    "tuổi|lâu năm|nhiều năm|lớn dần|long life|years|grows?",
    "Rùa qua thời gian",
    "A turtle over time",
    ({ icon, p, bed, u, dot }) => {
      bed(p.meadow, 92);
      const k = 126 + 196 * u;
      icon(0, -214 + 424 * u, 92 - 0.28 * k, k);
      dot(-234 + 490 * u, -74 - 76 * sin(PI * u), 34, p.sun);
    },
    "land",
  ],
  [
    "quills",
    "porcupine",
    "nhím|porcupines?",
    "gai|dựng|quills?|spines?",
    "Gai trên lưng nhím",
    "Porcupine quills",
    ({ icon, dot, p, bed, u, line, draw, path }) => {
      bed(p.meadow, 91);
      icon(0, -178, 7, 363, 0, 1, {}, 0);
      line(
        [
          [-235, -63],
          [68, -41],
        ],
        p.ink,
        3,
      );
      dot(174, 0, 137, p.haze, 137, p.ink);
      for (let i = -2; i <= 2; i++)
        draw(
          161 + i * 23,
          77,
          1,
          () => path("M-9 0L0 -165L9 0Z", p.sand),
          i * 0.15 + 0.41 * (1 - u),
        );
      dot(170, 84, 78, p.brown, 18);
    },
    "land",
  ],
  [
    "batEcho",
    "bat",
    "dơi|bats?",
    "âm|tiếng vọng|phản hồi|sound|echo(?:es|location)?",
    "Âm phát ra và dội lại",
    "Sound and echo",
    (ctx) => {
      const { p, icon, rect, path, draw, time } = ctx;
      stars(ctx);
      icon(0, -241, 0, 257);
      rect(266, -173, 68, 342, p.wood, 18);
      for (let i = 0; i < 3; i++) {
        const a = (time * 0.62 + i * 0.047) % 1;
        draw(
          -129 + 390 * (1 - Math.abs(1 - 2 * a)),
          0,
          1,
          () =>
            path("M-12 -65Q13 0 -12 65", null, a < 0.5 ? p.sun : p.shallows, 6),
          a < 0.5 ? 0 : PI,
        );
      }
    },
    "night",
  ],
  [
    "noBees",
    "flower",
    "ong|bees?",
    "biến mất|vắng ong|không (?:còn |có )?ong|no bees|without bees|disappear(?:ed)?",
    "Giả định · Vắng ong",
    "What if · No bees",
    ({ icon, bed, p, time, cloud }) => {
      cloud(233 - time * 27, -104, 98);
      bed(p.meadow, 84);
      for (let i = -2; i <= 2; i++)
        icon(0, i * 143, 7, 207, 0.12 * sin(time * 3 + i));
    },
    assume,
  ],
  [
    "stopSpin",
    "earth",
    "trái đất|earth",
    "ngừng quay|dừng quay|stop(?:s|ped)? (?:spinning|rotating)",
    "Giả định · Ngừng quay",
    "What if · Rotation stops",
    (ctx) => {
      const { icon, u, rect, p } = ctx;
      icon(
        0,
        -49,
        0,
        397,
        0,
        1,
        {},
        5 * (1 - Math.pow(1 - Math.min(1, u / 0.72), 2)),
      );
      if (u > 0.68)
        for (let i = 0; i < 2; i++) rect(192 + i * 36, -43, 21, 86, p.abyss, 3);
    },
    assume,
  ],
  [
    "emptySea",
    "weed",
    "đại dương|biển|ocean|sea",
    "không (?:có |còn )?cá|vắng cá|no fish|without fish|lost its fish",
    "Giả định · Biển vắng cá",
    "What if · No fish",
    ({ rect, p, bed, icon, time, dot }) => {
      rect(-380, -179, 760, 348, p.deep, 27);
      bed(p.sand, 119);
      for (let i = 0; i < 6; i++)
        icon(0, -311 + i * 123, 47, 174, 0.1 * sin(time + i));
      for (let i = 0; i < 16; i++)
        dot(
          -315 + ((i * 97) % 637),
          104 - 260 * ((time * 0.21 + i * 0.077) % 1),
          3 + (i % 6),
          null,
          6,
          p.haze,
        );
    },
    assume,
  ],
  [
    "leafLitter",
    "leaf",
    "vi sinh vật|microbes?|decomposers?",
    "không (?:có |còn )?vi sinh vật|biến mất|no (?:microbes|decomposers)|without decomposers|disappeared",
    "Giả định · Lá tích lại",
    "What if · Leaf litter",
    ({ p, icon, bed, u }) => {
      bed(p.wood, 101);
      for (let i = 0; i < 19; i++) {
        const a = Math.max(0, 1 - u * 2 + i * 0.049);
        if (a < 1.13)
          icon(
            0,
            -299 + ((i * 187) % 576) + 32 * sin(a * 6),
            103 - i * 4 - 228 * a,
            109,
            i * 1.5 + a * 5,
          );
      }
    },
    assume,
  ],
  [
    "drift",
    "rock",
    "trọng lực|gravity",
    "không (?:có |còn )?trọng lực|biến mất|no gravity|without gravity|disappeared",
    "Giả định · Không trọng lực",
    "What if · No gravity",
    ({ icon, u, p, line }) => {
      line(
        [
          [-310, 0],
          [300, 0],
        ],
        p.abyss,
        2,
      );
      for (let i = 0; i <= 10; i++)
        line(
          [
            [-310 + i * 61, -10],
            [-310 + i * 61, 10],
          ],
          p.abyss,
          4,
        );
      icon(0, -289 + 578 * u, 0, 185);
    },
    assume,
  ],
  [
    "iceMelt",
    "ice",
    "băng|ice",
    "tan chảy|tan hết|melt(?:ed|s)?",
    "Giả định · Băng tan",
    "What if · Melting ice",
    ({ icon, p, dot, path, u }) => {
      path("M-370 67L-270 35L-20 58L45 91H370V161H-370Z", p.metal);
      dot(-37, 71, 61 + 212 * u, p.shallows, 12 + 30 * u, p.deep);
      const d = 239 * (1 - 0.98 * u);
      icon(0, -65, 64 - 0.33 * d, d);
    },
    assume,
  ],
  [
    "sled",
    "wood rock",
    "bánh xe|wheels?",
    "không (?:có |còn )?bánh xe|chưa.*bánh xe|no wheels?|without wheels?|never invented",
    "Giả định · Kéo trên ván",
    "What if · A sled",
    ({ icon, p, bed, u, line, path, draw }) => {
      bed(p.sand, 80);
      draw(-233 + 388 * u, 0, 1, () => {
        path("M-116 44H105L134 23L148 43L114 80H-116Z", p.wood);
        icon(1, 0, -17, 190);
        line(
          [
            [123, 46],
            [221, -28],
          ],
          p.brown,
          7,
        );
      });
    },
    assume,
  ],
  [
    "darkEarth",
    "earth",
    "mặt trời|sun",
    "biến mất|không còn mặt trời|disappeared|without the sun",
    "Giả định · Thiếu ánh sáng",
    "What if · Darkness",
    (ctx) => {
      const { rect, p, icon, dot, u } = ctx;
      rect(-380, -180, 760, 360, p.night, 22);
      stars(ctx);
      icon(0, 0, 0, 381);
      dot(0, 0, 161, p.night + Math.round(75 + 155 * u).toString(16));
    },
    assume,
  ],
];
