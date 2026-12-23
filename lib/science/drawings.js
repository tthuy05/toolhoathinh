import { p, oval, shape, at, box, clip } from "./style.js";
export const drawings = Object.create(null);
const { PI, sin, cos } = Math;
const tau = 2 * PI;
function add(domain, id, vi, en, family, draw, config = {}) {
  if (drawings[id]) throw Error("Trùng " + id);
  drawings[id] = {
    domain,
    vi,
    en,
    family,
    revision: "vector-1",
    draw,
    ...config,
  };
}
function eye(c, x, y, r = 5) {
  oval(c, x, y, r, r, p.ink);
  oval(c, x + 1, y - 1, r * 0.31, r * 0.31, p.cloud);
}
function stripe(c, d, col = p.ink, w = 3) {
  shape(c, d, null, col, w);
}
function body(c, x, y, w, h, col, angle = 0) {
  oval(c, x, y, w, h, col, p.ink, 2.7, angle);
}
function regular(c, x, y, r, n, col) {
  shape(
    c,
    Array.from(
      { length: n },
      (_, j) =>
        (j ? "L" : "M") +
        (x + r * cos((tau * j) / n)) +
        " " +
        (y + r * sin((tau * j) / n)),
    ).join("") + "Z",
    col,
  );
}
function spokes(c, x, y, r, a, n, col = p.wood, w = 5) {
  for (let i = 0; i < n; i++)
    at(c, x, y, 1, () => stripe(c, "M0 0V-" + r, col, w), a + (tau * i) / n);
}
function insect(id) {
  return (c, t) => {
    const spider = id === "spider",
      bee = id === "bee",
      fly = id === "fly",
      winged = !["spider", "ant", "termite"].includes(id);
    const base = {
      ant: p.tile,
      bee: p.honey,
      termite: p.sand,
      spider: p.wood,
      butterfly: p.purple,
      mosquito: p.gray,
      fly: p.pants,
      firefly: p.reed,
    }[id];
    const count = spider ? 4 : 3;
    for (let side of [-1, 1])
      for (let i = 0; i < count; i++) {
        const k = i - (count - 1) / 2,
          stride = sin(10 * t + i * PI) * side;
        const x = 104 + 10 * k;
        stripe(
          c,
          `M${x} 100 l${k * 15} ${side * (26 + 4 * stride)} l${k * 16 + 6 * stride} ${side * (15 - 6 * stride)}`,
          p.ink,
          3,
        );
      }
    if (id === "butterfly") {
      for (const side of [-1, 1])
        at(
          c,
          102,
          100,
          1,
          () => {
            c.scale(1, side * (0.86 + 0.14 * sin(8 * t)));
            body(c, -23, 34, 32, 30, p.honey);
            body(c, 16, 46, 34, 43, p.tile, 0.42);
            for (let i = 0; i < 4; i++)
              oval(c, 5 + i * 9, 70 - 4 * i, 4, 7, p.sun);
            body(c, -27, 39, 12, 14, p.blue);
          },
          0,
        );
    }
    if (!spider) body(c, 100, 100, 22, 17, base);
    body(c, 54, 100, 34, spider ? 30 : winged ? 17 : 22, base);
    if (bee || fly || id === "termite") {
      for (let x of [39, 55, 71])
        stripe(c, `M${x} 86q7 14 0 28`, bee ? p.ink : p.brown, bee ? 8 : 3);
    }
    if (id === "firefly")
      oval(c, 33, 100, 12 + sin(6 * t) * 3, 13, p.sun, p.ink);
    if (winged && id !== "butterfly")
      for (let side of [-1, 1]) {
        body(
          c,
          79,
          100 + side * 25,
          35,
          13,
          p.foam + "db",
          -side * (0.59 + sin(t * 10) * 0.26),
        );
      }
    const head = spider ? 111 : 135;
    body(c, head, 100, spider ? 29 : 22, 21, base);
    for (let side of [-1, 1]) {
      if (!spider)
        stripe(
          c,
          `M143 ${100 + side * 12}q8 ${side * 23} 30 ${side * 25}`,
          p.ink,
          2.4,
        );
      if (fly || bee)
        body(c, head + 6, 100 + side * 10, 8, 9, fly ? p.tile : p.cloud);
      eye(c, head + 9, 100 + side * 10, 4);
      if (spider) eye(c, head + 18, 100 + side * 4, 3);
    }
    if (id === "mosquito") stripe(c, "M156 100H191", p.ink, 3);
  };
}
for (const [id, vi, en] of [
  ["ant", "kiến", "ant|ants"],
  ["bee", "ong|ong mật", "bee|bees"],
  ["butterfly", "bướm", "butterfly"],
  ["termite", "mối", "termite"],
  ["spider", "nhện", "spider"],
  ["mosquito", "muỗi", "mosquito"],
  ["fly", "ruồi", "fly"],
  ["firefly", "đom đóm", "firefly"],
])
  add(2, id, vi, en, "arthropod", insect(id), {
    pivots: { thorax: [100, 100] },
    actions: ["stride"],
  });
add(2, "comb", "tổ ong|ô lục giác", "honeycomb", "colony", (c) => {
  for (let i = 0; i < 6; i++)
    regular(
      c,
      100 + 47 * cos((tau * i) / 6 + 0.524),
      100 + 47 * sin((tau * i) / 6 + 0.524),
      27,
      6,
      i % 2 ? p.honey : p.sun,
    );
  regular(c, 100, 100, 27, 6, p.sand);
});
add(2, "nest", "tổ kiến|tổ mối", "ant nest|termite mound", "section", (c) => {
  shape(c, "M12 65L75 37H119L188 65V173H12Z", p.soil);
  stripe(c, "M90 37V76L51 93L140 131L82 151 M90 76L151 83", p.sand, 14);
  for (let [x, y] of [
    [51, 93],
    [140, 131],
    [82, 151],
    [151, 83],
  ])
    oval(c, x, y, 23, 11, p.sand);
});
add(2, "web", "tơ nhện|mạng nhện", "web|spider silk", "structure", (c) => {
  spokes(c, 100, 100, 90, 0, 8, p.blue, 2);
  for (let r of [20, 39, 61, 80]) regular(c, 100, 100, r, 8, null);
});
add(
  1,
  "bird",
  "chim|chim di cư",
  "bird|migrating bird",
  "bird",
  (c, t) => {
    shape(c, "M65 105L15 85L31 120L17 139L69 129", p.blue);
    body(c, 99, 110, 56, 34, p.far, -0.25);
    body(c, 143, 83, 26, 25, p.blue);
    shape(c, "M166 79L191 87L165 92Z", p.honey);
    eye(c, 151, 76);
    at(
      c,
      116,
      102,
      1,
      () =>
        shape(
          c,
          "M0 0Q-20 -40 -78 -60Q-70 -36 -58 -34Q-66 -30 -45 -20Q-54 -14 -27 0Q-12 9 0 0",
          p.blue,
        ),
      sin(t * 6) * 0.84,
    );
  },
  { actions: ["flap"], pivots: { wing: [116, 102] } },
);
function reptile(c, t, { shed = 0 } = {}) {
  at(c, -shed * 53, shed * 14, 1, () =>
    shape(c, "M92 110Q74 165 33 162Q61 148 66 106", p.green),
  );
  body(c, 94, 103, 47, 21, p.lightgreen, -0.32);
  for (let i = 0; i < 4; i++) {
    const side = i % 2 ? 1 : -1,
      x = i < 2 ? 72 : 117,
      y = i < 2 ? 110 : 92;
    at(
      c,
      x,
      y,
      1,
      () => {
        stripe(c, "M0 0L-6 24L14 43", p.darkgreen, 10);
        for (let j = -2; j <= 2; j++) {
          stripe(c, `M14 43l${j * 6} 14`, p.darkgreen, 3);
          oval(c, 14 + j * 6, 57, 3, 4, p.lightgreen, p.darkgreen, 1);
        }
      },
      (side === 1 ? 0 : PI) + 0.3 * sin(t * 6 + i * 1.6),
    );
  }
  body(c, 145, 75, 35, 23, p.green, -0.31);
  for (const [x, y] of [
    [141, 61],
    [151, 86],
  ]) {
    body(c, x, y, 8, 8, p.sun);
    eye(c, x, y, 5);
  }
  for (let i = 0; i < 5; i++)
    oval(c, 70 + i * 10, 112 - i * 4, 3, 5, p.darkgreen);
}
add(1, "lizard", "thằn lằn", "lizard", "reptile", reptile, {
  actions: ["crawl"],
});
add(
  14,
  "gecko",
  "tắc kè",
  "gecko",
  "reptile",
  (c, t) => {
    reptile(c, t);
    for (let i = 0; i < 6; i++) oval(c, 73 + i * 9, 104 - i * 3, 3, 3, p.coral);
  },
  { actions: ["crawl"] },
);
add(3, "whale", "cá voi", "whale", "cetacean", (c, t) => {
  at(
    c,
    70,
    110,
    1,
    () =>
      shape(
        c,
        "M0 0 Q-20 -8 -15 -33 Q-29 -58 -54 -58Q-57 -36 -37 -23Q-64 -23 -61 -1Q-42 1 -32 -11Q-20 11 1 18",
        p.blue,
      ),
    0.19 * sin(4 * t),
  );
  shape(c, "M44 93Q71 106 92 84Q164 25 185 88C204 150 67 176 44 93", p.blue);
  shape(c, "M174 121Q138 136 106 127 Q134 153 174 121", p.foam);
  eye(c, 148, 95);
  body(c, 100, 132, 26, 9, p.cold, -0.53);
});
add(
  3,
  "octopus",
  "bạch tuộc",
  "octopus",
  "cephalopod",
  (c, t, { spots = 0 } = {}) => {
    for (let i = 0; i < 8; i++) {
      const dx = (i - 3.5) * 20;
      stripe(
        c,
        `M${100 + dx * 0.32} 106q0 ${45 + (i % 2) * 16} ${dx * 0.63} 49t${dx * 0.1} ${-17 + 13 * sin(i + t * 4)}`,
        p.purple,
        8,
      );
    }
    body(c, 100, 83, 51, 53, p.rose);
    if (spots)
      for (let i = 0; i < 18; i++) {
        const a = i * 2.4;
        oval(
          c,
          100 + Math.sqrt(i) * 10 * sin(a),
          74 + Math.sqrt(i) * 9 * cos(a),
          spots * 7,
          spots * 6,
          p.tile,
        );
      }
    for (let i of [80, 120]) {
      body(c, i, 92, 10, 12, p.cloud);
      eye(c, i + 2, 93, 6);
    }
  },
  { actions: ["curl"] },
);
add(
  3,
  "reef_fish",
  "cá biển",
  "saltwater fish|reef fish",
  "fish",
  (c, t, { electric = false } = {}) => {
    if (electric) {
      shape(
        c,
        "M169 85Q202 104 171 115Q112 134 13 103Q43 100 97 88Q152 73 169 85",
        p.reed,
      );
      eye(c, 164, 96, 4);
      stripe(c, "M42 109Q101 132 146 122", p.sand, 6);
      for (let j = 0; j < 8; j++) oval(c, 80 + 8 * j, 105, 3, 7, p.sun);
      return;
    }
    at(
      c,
      59,
      107,
      1,
      () => shape(c, "M0 0L-41 -39Q-54 1 -41 38Z", p.coral),
      sin(t * 7) * 0.2,
    );
    shape(c, "M74 70L98 33L146 81M95 132L123 168L144 134", p.honey);
    body(c, 110, 102, 68, 43, p.coral);
    for (let i of [77, 104, 135])
      stripe(c, `M${i} 70q-15 29 0 62`, p.cloud, 11);
    eye(c, 153, 95, 6);
  },
  { actions: ["swim"], pivots: { tail: [59, 107] } },
);
add(3, "weed", "rong", "seaweed", "plant", (c) => {
  for (let i = 0; i < 4; i++)
    at(
      c,
      90,
      180,
      0.85,
      () =>
        shape(
          c,
          "M0 0Q-35 -40 -12 -84T0 -175Q33 -136 19 -96T17 0Z",
          i % 2 ? p.green : p.reed,
        ),
      -0.44 + i * 0.29,
    );
});
for (const [id, vi, en] of [
  ["owl", "cú|chim cú", "owl"],
  ["penguin", "chim cánh cụt", "penguin"],
])
  add(14, id, vi, en, "bird", (c, t) => {
    const owl = id === "owl";
    for (let side of [-1, 1]) {
      body(c, 100 + side * 23, 168, 19, 7, p.honey);
      body(
        c,
        100 + side * 48,
        115,
        13,
        43,
        owl ? p.brown : p.night,
        -side * (0.2 + 0.15 * sin(t * 3)),
      );
    }
    body(c, 100, 99, 51, 70, owl ? p.brown : p.night);
    body(c, 100, 119, 40, 45, p.cloud);
    if (owl) shape(c, "M48 67L39 22L100 41L160 22L151 65", p.wood);
    for (let side of [-1, 1]) {
      const x = 100 + side * 21;
      body(c, x, 71, owl ? 24 : 17, owl ? 24 : 23, p.cloud);
      body(c, x, 71, owl ? 14 : 6, owl ? 14 : 6, p.sun);
      eye(c, x, 72, owl ? 9 : 5);
    }
    shape(c, "M89 85H111L100 98Z", p.honey);
  });
add(14, "turtle", "rùa", "turtle", "reptile", (c) => {
  for (let i of [55, 116]) body(c, i, 135, 15, 23, p.green, 0.33);
  body(c, 155, 106, 28, 21, p.green);
  eye(c, 165, 102);
  shape(c, "M14 124C22 21 142 20 150 124Q86 148 14 124", p.darkgreen);
  regular(c, 82, 91, 31, 6, p.grass);
  stripe(
    c,
    "M51 91L27 79M113 91L139 79M67 65L63 49M97 65L102 49M67 118L60 133M97 118L106 132",
  );
});
add(14, "bat", "dơi", "bat", "mammal", (c, t) => {
  for (let s of [-1, 1])
    at(
      c,
      100,
      103,
      1,
      () =>
        shape(
          c,
          "M6 -12L43 -52L90 -33Q66 -30 71 6Q45 -5 45 30Q33 19 12 39Z",
          p.pants,
        ),
      s * sin(t * 5) * 0.3,
      s,
    );
  body(c, 100, 104, 17, 37, p.brown);
  shape(c, "M83 81L84 51L100 62L116 51L117 81Z", p.wood);
  eye(c, 92, 74, 3);
  eye(c, 108, 74, 3);
});
for (const [id, vi, en, col] of [
  ["camel", "lạc đà", "camel", p.sand],
  ["bear", "gấu", "bear", p.wood],
  ["squirrel", "sóc", "squirrel", p.tile],
  ["porcupine", "nhím", "porcupine", p.brown],
])
  add(
    14,
    id,
    vi,
    en,
    "mammal",
    (c, t, opts = {}) => {
      const tall = id === "camel",
        small = id === "squirrel",
        spike = id === "porcupine",
        x = tall ? 158 : small ? 136 : 146,
        y = tall ? 45 : spike ? 108 : small ? 72 : opts.resting ? 116 : 88;
      if (small)
        shape(c, "M69 134C-20 93 15 2 69 28Q94 49 56 66Q48 95 88 98Z", p.tile);
      if (spike)
        for (let i = 0; i < 13; i++)
          at(
            c,
            80,
            101,
            1,
            () => shape(c, "M-13 -26L0 -81L9 -28", p.cream),
            -1.62 + i * 0.18,
          );
      if (opts.resting) {
        for (const x of [65, 125]) body(c, x, 136, 30, 9, p.brown);
      } else
        for (let i = 0; i < 4; i++)
          at(
            c,
            (i < 2 ? 52 : 106) + (i % 2) * 15,
            119,
            1,
            () => box(c, -8, 0, 17, tall ? 57 : 32, i % 2 ? col : p.brown, 7),
            0.25 * sin(t * 4 + i * PI),
          );
      body(
        c,
        85,
        106,
        small ? 46 : 56,
        id === "bear" ? 43 : 36,
        col,
        small ? -0.48 : 0,
      );
      if (small) oval(c, 101, 116, 27, 17, p.cream, null, 1, -0.68);
      if (spike) shape(c, "M141 95L179 120L145 112", p.brown);

      if (tall)
        shape(
          c,
          "M30 97Q56 25 91 83Q126 110 133 45L152 49Q149 117 122 125",
          col,
        );
      else if (!spike)
        for (let j of [x - 15, x + 12])
          body(c, j, y - 21, 10, small ? 16 : 10, col);
      body(c, x, y, tall ? 22 : 29, tall ? 15 : 25, col);
      body(c, x + 19, y + 9, spike ? 11 : 15, spike ? 6 : 10, p.cream);
      if (opts.resting) shape(c, "M149 110q4 6 10 0", null, p.ink, 3);
      else eye(c, x + 7, y - 6);
      eye(c, x + 30, y + 5, 4);
    },
    { actions: ["stride"] },
  );

function sprig(c, x, y, a, k = 1, col = p.green) {
  at(
    c,
    x,
    y,
    k,
    () => {
      shape(c, "M0 0Q-20 -61 63 -61Q66 -6 0 0Z", col);
      stripe(c, "M0 0L50 -49", p.darkgreen);
    },
    a,
  );
}
add(4, "flower", "hoa|bông hoa", "flower", "plant", (c) => {
  stripe(c, "M93 180Q104 145 100 70", p.darkgreen, 7);
  sprig(c, 96, 155, 0.2, 0.79);
  sprig(c, 96, 154, -1.78, 0.9, p.lightgreen);
  for (let i = 0; i < 9; i++)
    at(c, 100, 74, 1, () => body(c, 0, -37, 18, 31, p.sun), (tau * i) / 9);
  body(c, 100, 74, 30, 30, p.brown);
  for (let i = 0; i < 11; i++)
    oval(
      c,
      100 + 17 * cos((tau * i) / 11),
      74 + 17 * sin((tau * i) / 11),
      3,
      3,
      p.sand,
    );
});
add(4, "seed", "hạt|hạt giống", "seed", "plant", (c, t) => {
  body(c, 95, 121, 61, 37, p.cream, -0.42);
  stripe(c, "M53 118Q85 158 128 104", p.brown);
  stripe(c, "M111 116Q136 112 145 153L156 169", p.wood, 5);
  sprig(c, 119, 104, -0.27, 0.94, p.lightgreen);
});
add(4, "branch", "cành|cành cây", "branch", "plant", (c) => {
  stripe(c, "M23 168Q104 116 153 61M89 112L64 62", p.wood, 11);
  for (let [x, y, a] of [
    [46, 149, -1],
    [63, 70, -1.5],
    [94, 111, 1.1],
    [138, 74, -0.32],
  ])
    sprig(c, x, y, a, 0.73);
});
add(4, "cactus", "xương rồng", "cactus", "plant", (c) => {
  shape(
    c,
    "M78 181V132Q14 132 19 74Q32 47 48 74Q43 97 78 97V39Q99 1 121 39V112Q155 116 151 82Q173 57 181 90Q182 148 121 150V181Z",
    p.green,
  );
  stripe(c, "M91 42V177M107 42V177", p.grass, 5);
  for (let i = 0; i < 12; i++) {
    const x = 86 + (i % 3) * 15,
      y = 55 + Math.floor(i / 3) * 30;
    stripe(c, `M${x} ${y}l-4 -6m4 6l5 -6`, p.cream, 2);
  }
});
add(
  4,
  "mimosa",
  "cây trinh nữ|cây xấu hổ",
  "sensitive plant|mimosa",
  "plant",
  (c, t) => {
    stripe(c, "M100 183V21", p.darkgreen, 5);
    for (let side of [-1, 1])
      for (let j = 0; j < 7; j++) {
        const k = 0.2 + 0.8 * (0.5 + 0.5 * cos(t * 2)),
          a = side * k * 1.05;
        at(
          c,
          100,
          156 - 14 * j,
          1,
          () => body(c, 0, -34, 8, 32, j % 2 ? p.green : p.lightgreen),
          a,
        );
      }
  },
  { actions: ["fold"], pivots: { stem: [100, 156] } },
);
add(
  4,
  "trap",
  "cây ăn côn trùng|cây bắt ruồi",
  "flytrap|venus flytrap",
  "plant",
  (c, t) => {
    stripe(c, "M78 184Q109 151 100 114", p.darkgreen, 10);
    for (let side of [-1, 1])
      at(
        c,
        100,
        115,
        1,
        () => {
          body(c, 0, -46, 22, 44, p.lightgreen);
          body(c, 8, -47, 12, 37, p.tile);
          for (let i = 0; i < 5; i++)
            stripe(c, `M16 ${-28 - i * 12}l19 -9`, p.darkgreen, 2);
        },
        side * (0.68 + 0.4 * cos(t * 3)),
        -side,
      );
  },
  { actions: ["close"], pivots: { jaw: [100, 115] } },
);
add(5, "stilt", "nhà sàn", "stilt house", "building", (c) => {
  for (let x of [39, 104, 155]) box(c, x, 99, 11, 77, p.wood);
  box(c, 32, 56, 136, 66, p.sand);
  shape(c, "M13 71L46 29H153L188 71Z", p.tile);
  box(c, 52, 79, 31, 43, p.wood);
  box(c, 118, 80, 29, 25, p.brown);
  stripe(
    c,
    "M52 121L24 182M76 121L48 182M36 158H60M43 144H67M49 131H73",
    p.wood,
    5,
  );
});
add(
  5,
  "terraces",
  "ruộng bậc thang",
  "terraces|terraced fields",
  "land",
  (c) => {
    for (let i = 0; i < 5; i++) {
      const x = 16 + i * 19,
        y = 142 - i * 28;
      box(c, x, y, 182 - x, 35, p.ground);
      oval(
        c,
        (x + 182) / 2,
        y,
        (182 - x) / 2,
        13,
        i % 2 ? p.green : p.lightgreen,
        p.darkgreen,
        2,
      );
    }
  },
);
add(5, "pond", "ao|ao làng", "pond", "land", (c) => {
  body(c, 100, 115, 90, 53, p.water);
  for (let i = 0; i < 4; i++)
    oval(c, 47 + 32 * i, 101 + 21 * sin(i * 4), 22, 9, p.green, p.darkgreen, 2);
  stripe(c, "M68 147H102M95 137H122", p.foam, 4);
});
for (const [id, vi, en] of [
  ["aquifer", "nước ngầm|mạch nước", "groundwater|aquifer"],
  ["cave", "hang động|hang", "cave"],
  ["fault", "đứt gãy|động đất", "fault|earthquake"],
  ["tunnel", "hầm|đường hầm", "tunnel"],
])
  add(6, id, vi, en, "section", (c, t) => {
    for (let i of [0, 1])
      at(
        c,
        16 + 85 * i,
        39 + (i && id === "fault" ? 16 + 8 * sin(t) : 0),
        1,
        () => {
          for (let [k, color] of [
            p.grass,
            p.ground,
            p.soil,
            id === "aquifer" ? p.water : p.wood,
            p.gray,
          ].entries())
            box(c, 0, k * k * 4 + k * 7, 85, 2 * k * 4 + 11, color);
        },
      );
    if (id === "fault") stripe(c, "M101 35V173");
    else if (id === "aquifer") {
      for (let i = 0; i < 17; i++)
        oval(c, 24 + i * 9, 108 + 7 * sin(i * 3.9), 4, 4, p.gray, p.wood, 1);
    } else
      shape(
        c,
        id === "cave"
          ? "M47 142Q22 78 74 78L87 119L101 69L121 84Q175 74 156 142Z"
          : "M22 94H181V121H22Z",
        p.pants,
      );
  });
add(6, "worm", "giun đất|giun", "earthworm", "animal", (c, t) => {
  for (let i = 0; i < 25; i++)
    body(c, 17 + i * 6.6, 108 + 30 * sin(i * 0.26 + t * 4), 10, 12, p.rose);
});
add(6, "rock", "đá|viên đá|sỏi", "stone|rock|pebble", "material", (c) => {
  shape(
    c,
    "M31 143Q10 100 47 83L81 51Q117 37 165 86L180 132Q132 172 31 143",
    p.gray,
  );
  shape(c, "M36 113L81 54L132 61L89 82Z", p.metal, null);
  stripe(c, "M105 139L146 117L142 95", p.wood);
});
add(6, "volcano", "núi lửa", "volcano", "land", (c) => {
  shape(c, "M9 172L76 57H118L189 172Z", p.wood);
  shape(c, "M58 90L74 56H116L157 128L111 85L91 130L82 83Z", p.coral);
  for (let i = 0; i < 6; i++)
    oval(c, 60 + i * 15, 27 + 10 * sin(i), 16, 14, p.gray);
});
add(6, "decay", "lá phân hủy|lá mục", "decomposing leaf", "plant", (c) => {
  sprig(c, 33, 152, 0, 1.85, p.brown);
  for (let i = 0; i < 7; i++)
    oval(
      c,
      64 + i * 13,
      94 + 26 * cos(i * 4),
      5 + (i % 3),
      8,
      p.soil,
      p.cream,
      2,
    );
});
add(6, "diamond", "kim cương", "diamond", "material", (c) => {
  shape(c, "M18 76L63 38H139L182 76L100 166Z", p.sky);
  stripe(c, "M18 76H182M100 166L65 76L99 39L132 76L100 166", p.blue);
});
add(7, "rainbow", "cầu vồng", "rainbow", "weather", (c) => {
  for (let [i, col] of [
    p.tile,
    p.honey,
    p.sun,
    p.green,
    p.water,
    p.blue,
    p.purple,
  ].entries())
    stripe(
      c,
      `M${16 + i * 8} 143a${84 - i * 8} ${84 - i * 8} 0 0 1 ${168 - i * 16} 0`,
      col,
      9,
    );
});
add(7, "snow", "tuyết|bông tuyết", "snow|snowflake", "weather", (c) => {
  spokes(c, 100, 100, 85, 0, 6, p.wind, 7);
  for (let i = 0; i < 6; i++)
    at(
      c,
      100,
      100,
      1,
      () => stripe(c, "M-20 -71L0 -46L20 -71", p.blue, 6),
      (i * PI) / 3,
    );
});
add(7, "lightning", "tia chớp|chớp|sét", "lightning", "weather", (c) =>
  shape(c, "M97 18H150L113 80H152L57 183L88 107H42Z", p.sun),
);
add(
  7,
  "cyclone",
  "lốc|lốc xoáy",
  "tornado",
  "weather",
  (c, t) => {
    for (let i = 0; i < 10; i++)
      body(
        c,
        100 + 12 * sin(i * 0.5 + t * 6),
        32 + i * 15,
        76 - 7 * i,
        13,
        p.metal,
        -0.12,
      );
  },
  { actions: ["swirl"] },
);
add(7, "dew", "sương|sương mai", "dew", "weather", (c) => {
  sprig(c, 30, 147, 0.13, 1.7);
  for (let j = 0; j < 3; j++)
    body(c, 65 + j * 34, 92 - j * 8, 7 + j * 2, 9 + j * 3, p.shallows);
});

function jar(c, liquid, top) {
  shape(c, "M42 38L53 160Q100 181 147 160L158 38Z", p.foam);
  shape(c, "M49 77L58 154Q100 174 142 154L151 77Z", liquid);
  if (top) shape(c, "M49 77L52 110Q100 118 148 110L151 77Z", top);
  body(c, 100, 38, 58, 13, p.foam);
  stripe(c, "M68 61L74 143", p.cloud, 5);
}
for (const [id, vi, en, col, top] of [
  ["liquid", "nước", "water", p.water],
  ["oil", "dầu|dầu ăn", "oil", p.water, p.sun],
  ["honey", "mật ong", "honey", p.honey],
])
  add(8, id, vi, en, "liquid", (c) => jar(c, col, top));
add(8, "ice", "đá lạnh|nước đá|băng", "ice|ice cube", "phase", (c) => {
  shape(c, "M33 55L120 29L166 62L163 142L76 173L31 137Z", p.sky);
  shape(c, "M33 55L120 29L166 62L76 88Z", p.foam);
  stripe(c, "M76 88V173M107 134L132 95M117 150L139 116", p.cloud, 5);
});
add(8, "egg", "trứng|trứng gà", "egg", "food", (c) => {
  shape(
    c,
    "M44 123C44 39 103 -21 145 73Q189 166 104 177Q48 176 44 123",
    p.cloud,
  );
  body(c, 101, 120, 37, 39, p.sun);
});
add(8, "onion", "hành tây", "onion", "food", (c) => {
  for (let i of [0, 1, 2, 3])
    at(c, 100, 109, 1 - i * 0.21, () =>
      shape(
        c,
        "M0 -85C8 -47 76 -55 71 9C66 86 -66 86 -71 9Q-73 -37 -23 -53Z",
        i % 2 ? p.rose : p.cloud,
        p.purple,
      ),
    );
  stripe(c, "M91 169L83 182M100 171V188M109 169L116 182", p.brown);
});
add(8, "apple", "táo|quả táo", "apple", "food", (c) => {
  shape(
    c,
    "M99 60C14 14 12 144 63 170Q77 178 99 169C170 212 209 14 99 60Z",
    p.tile,
  );
  sprig(c, 101, 59, 0.21, 0.7);
  stripe(c, "M101 72L90 30", p.wood, 5);
});
add(8, "bread", "bánh mì", "bread", "food", (c) => {
  body(c, 100, 104, 86, 48, p.ground, -0.45);
  for (let i = 0; i < 3; i++)
    stripe(c, `M${51 + i * 31} ${94 - i * 15}q26 11 17 35`, p.cream, 10);
});
add(8, "corn", "ngô|bắp rang", "popcorn|corn", "food", (c) => {
  for (let [x, y] of [
    [66, 116],
    [119, 112],
    [140, 79],
    [100, 58],
    [56, 76],
    [93, 100],
  ])
    body(c, x, y, 34, 35, p.cloud);
  body(c, 103, 120, 18, 20, p.honey);
});
function palm(c, t, { wrinkle = false } = {}) {
  shape(
    c,
    "M61 184L58 148L20 103Q10 81 34 87L56 106V49Q64 27 75 46V90L79 27Q90 6 100 29V87L105 35Q114 19 124 36V98L133 60Q150 46 153 68L149 137L128 160V184Z",
    p.skin,
  );
  if (wrinkle)
    for (let x of [66, 90, 115, 142])
      for (let j = 0; j < 3; j++)
        stripe(
          c,
          `M${x - 6} ${(x === 66 ? 51 : x === 90 ? 33 : x === 115 ? 40 : 69) + j * 5}q3 -3 6 0t6 0`,
          p.wood,
          1.7,
        );
  stripe(c, "M54 107Q88 110 86 146M79 102L125 120", p.brown, 2);
}
add(9, "hand", "bàn tay|ngón tay", "hand|fingers", "body", palm);
add(9, "person", "người|cơ thể", "human|body", "body", (c) => {
  body(c, 100, 37, 23, 24, p.skin);
  shape(
    c,
    "M77 64Q60 64 54 82L37 118Q39 132 51 125L74 92L73 181H92L100 132L108 181H127L126 92L149 125Q161 131 163 118L146 82Q140 64 123 64Z",
    p.blue,
  );
});
add(9, "skin", "da|da người", "skin", "body", (c) => {
  box(c, 16, 80, 168, 87, p.skin);
  box(c, 16, 80, 168, 18, p.coral);
  for (let i = 0; i < 3; i++) {
    body(c, 57 + i * 43, 118, 9, 21, p.brown, 0.3);
    stripe(c, `M${55 + i * 43} 120l18 -81`, p.ink, 4);
  }
  stripe(c, "M34 151Q54 139 75 150T112 150T164 150", p.tile, 4);
});
add(9, "hair", "tóc|sợi tóc", "hair", "body", (c) => {
  for (let i = 0; i < 10; i++)
    stripe(c, `M${57 + 11 * i} 171q-47 -92 -8 -144`, i < 5 ? p.ink : p.gray, 6);
});
add(9, "eye", "mắt|đôi mắt", "eye", "body", (c) => {
  shape(c, "M12 100Q97 -5 188 100Q100 199 12 100Z", p.cloud);
  body(c, 100, 98, 47, 48, p.reed);
  eye(c, 99, 101, 27);
  oval(c, 114, 82, 10, 10, p.foam);
});
add(9, "nose", "mũi", "nose", "body", (c) => {
  shape(
    c,
    "M106 29L55 126Q48 151 97 151Q144 159 155 128Q160 105 122 117",
    p.skin,
  );
  oval(c, 106, 140, 17, 6, p.brown);
});
add(9, "fingerprint", "dấu vân tay|vân tay", "fingerprint", "body", (c) => {
  for (let i = 0; i < 8; i++)
    at(c, 100, 100, 1 - i * 0.11, () =>
      stripe(c, "M-50 56C-112 -115 93 -112 64 34Q61 49 65 65", p.blue, 4),
    );
});
add(
  10,
  "shirt",
  "quần áo|áo",
  "clothes|shirt|laundry",
  "fabric",
  (c, t) => {
    const x = 5 * sin(4 * t);
    shape(
      c,
      `M66 31Q100 55 134 31L185 63L158 100L139 86L${145 + x} 165Q${100 + x} 175 ${56 + x} 165L60 86L42 100L14 63Z`,
      p.coral,
    );
    stripe(c, "M65 32Q100 78 135 32", p.cream, 6);
  },
  { actions: ["sway"] },
);
add(10, "soap", "xà phòng", "soap", "material", (c) => {
  box(c, 32, 95, 136, 65, p.rose, 18);
  body(c, 100, 111, 50, 18, p.cloud);
  for (const [x, y, r] of [
    [128, 76, 19],
    [64, 51, 26],
    [104, 41, 10],
  ])
    body(c, x, y, r, r, p.shallows);
});
for (const [id, vi, en, col] of [
  ["mirror", "gương", "mirror", p.sky],
  ["metal", "kim loại|sắt", "metal|iron", p.metal],
  ["wood", "gỗ", "wood", p.ground],
  ["glass", "cửa kính|kính", "glass pane|window", p.foam],
])
  add(10, id, vi, en, "material", (c) => {
    shape(c, "M44 28H156L169 42V171H44Z", p.wood);
    shape(c, "M44 28H156V160H44Z", col);
    if (id === "mirror") {
      body(c, 100, 98, 44, 58, p.sky);
      stripe(c, "M76 99L109 65M84 114L125 74", p.cloud, 6);
    } else if (id === "glass") stripe(c, "M100 30V159 M45 91H154", p.brown, 6);
    else if (id === "metal") {
      for (let x of [54, 146])
        for (let y of [41, 148]) body(c, x, y, 5, 5, p.gray);
    } else if (id === "wood") {
      for (let x of [67, 95, 121])
        stripe(c, `M${x} 36q19 19 0 48t2 63`, p.wood, 3);
    } else stripe(c, "M69 96L110 52M79 112L133 59", p.cloud, 7);
  });
add(10, "shadow", "bóng|bóng râm", "shadow", "light", (c) => {
  oval(c, 120, 154, 70, 16, p.pants);
  box(c, 44, 44, 26, 117, p.wood);
  body(c, 57, 53, 40, 34, p.green);
});

export function pulley(c, t, { progress = (1 - cos(t * 2)) * 0.5 } = {}) {
  const distance = progress * 39;
  box(c, 39, 9, 122, 12, p.wood);
  stripe(c, "M100 16V63", p.ink, 8);
  body(c, 100, 61, 35, 35, p.metal);
  spokes(c, 100, 61, 32, distance / 35, 6, p.blue, 6);
  body(c, 100, 61, 9, 9, p.honey);
  stripe(
    c,
    `M63 ${146 - distance}V61a37 37 0 0 1 74 0V${97 + distance}`,
    p.wood,
    5,
  );
  box(c, 38, 144 - distance, 50, 41, p.ground);
  stripe(c, `M38 ${144 - distance}h50v41H38Zl50 41m-50 0l50 -41`);
  body(c, 137, 97 + distance, 6, 6, p.brown);
}
add(11, "pulley", "ròng rọc", "pulley", "machine", pulley, {
  revision: "vector-2",
  actions: ["lift"],
  pivots: { wheel: [100, 61], load: [63, 144] },
});
for (let [id, vi, en] of [
  ["windmill", "cối xay gió", "windmill"],
  ["waterwheel", "bánh xe nước|guồng nước", "water wheel|waterwheel"],
])
  add(
    11,
    id,
    vi,
    en,
    "machine",
    (c, t) => {
      const wind = id === "windmill";
      if (wind) shape(c, "M66 183L78 64L100 38L122 64L134 183Z", p.cream);
      else {
        body(c, 100, 100, 65, 65, p.ground);
        body(c, 100, 100, 54, 54, p.haze);
      }
      const y = wind ? 84 : 100,
        n = wind ? 4 : 10;
      spokes(c, 100, y, 73, t, n);
      for (let i = 0; i < n; i++)
        at(
          c,
          100,
          y,
          1,
          () =>
            shape(
              c,
              wind ? "M2 -23H19L32 -72H2Z" : "M-12 -66H12V-85H-12Z",
              wind ? p.tile : p.wood,
            ),
          t + (tau * i) / n,
        );
      body(c, 100, y, 11, 11, p.honey);
    },
    {
      actions: ["rotate"],
      pivots: { wheel: [100, id === "windmill" ? 84 : 100] },
    },
  );
add(11, "bridge", "cầu treo", "suspension bridge", "machine", (c) => {
  for (let x of [47, 153]) box(c, x - 6, 32, 12, 135, p.blue);
  stripe(c, "M10 135L47 33Q100 167 153 33L190 135", p.ink, 5);
  for (let x = 59; x < 150; x += 13) {
    let f = (x - 47) / 106;
    stripe(c, `M${x} ${33 + 268 * f * (1 - f)}V135`, p.wood, 2);
  }
  box(c, 10, 134, 180, 10, p.wood);
});
add(11, "rails", "đường ray|đường sắt", "railway|tracks", "machine", (c) => {
  for (let i = 0; i < 7; i++) box(c, 27, 30 + i * 21, 146, 13, p.wood);
  for (let x of [59, 131]) box(c, x, 17, 10, 161, p.gray);
});
add(11, "plane", "máy bay", "airplane|plane", "machine", (c) => {
  shape(c, "M16 62L41 99L171 83Q205 99 165 114L22 117Z", p.cloud);
  shape(c, "M76 103L42 159H73L128 102 M76 91L58 49H81L124 88", p.blue);
  for (let i = 0; i < 5; i++) box(c, 114 + 10 * i, 93, 7, 8, p.blue, 2);
});
add(11, "ship", "tàu thép|tàu thủy", "ship|steel ship", "machine", (c) => {
  box(c, 60, 55, 75, 57, p.cloud);
  for (let x of [70, 90, 110]) box(c, x, 65, 12, 13, p.wind);
  shape(c, "M14 101H178L145 153H44Z", p.blue);
  stripe(c, "M10 138q18 -14 36 0t36 0t36 0t36 0t36 0", p.shallows, 8);
});
for (let [id, vi, en] of [
  ["fridge", "tủ lạnh", "refrigerator|fridge"],
  ["elevator", "thang máy", "elevator|lift"],
])
  add(11, id, vi, en, "machine", (c) => {
    shape(c, "M41 19H158V181H41Z", p.metal);
    if (id === "fridge") stripe(c, "M41 82H158M57 46V70M57 94V121", p.blue, 6);
    else {
      stripe(c, "M55 178V51H144V178M100 51V178");
      shape(c, "M86 40L99 26L112 40Z", p.ink);
    }
  });
add(12, "paper", "giấy|tờ giấy", "paper", "product", (c) => {
  shape(c, "M40 21H129L166 58V178H40Z", p.cloud);
  shape(c, "M129 21V58H166Z", p.sand);
  for (let y = 75; y <= 150; y += 17) stripe(c, `M60 ${y}H147`, p.gray);
});
add(12, "salt", "muối|ruộng muối", "salt|salt pans", "product", (c) => {
  box(c, 16, 98, 168, 68, p.water);
  for (let i = 0; i < 3; i++)
    at(c, 56 + i * 47, 146 - (i % 2) * 29, 1, () =>
      shape(c, "M-40 0L0 -60L40 0Z", p.cloud),
    );
});
for (const [id, vi, en, col] of [
  ["clay", "đất sét", "clay", p.brown],
  ["brick", "gạch", "brick", p.tile],
])
  add(12, id, vi, en, "product", (c) => {
    shape(c, "M20 84L134 49L181 70V117L60 150L20 128Z", col);
    stripe(c, "M20 84L60 104L181 70M60 104V150");
    if (id === "brick")
      for (let x of [31, 45]) oval(c, x, 110 + (x - 31) * 0.45, 5, 8, p.ink);
  });
add(12, "bottle", "thủy tinh|chai", "glass|bottle", "product", (c) => {
  shape(c, "M81 23H118V65Q142 83 142 111V173H58V111Q58 83 81 65Z", p.shallows);
  stripe(c, "M78 104V154", p.foam, 6);
});
add(12, "rubber", "cao su|mủ cao su", "rubber|latex", "product", (c) => {
  box(c, 54, 14, 88, 172, p.brown);
  stripe(c, "M62 51L124 82L98 105V120", p.cream, 6);
  shape(c, "M54 121H146Q134 194 66 150Z", p.pants);
  body(c, 100, 122, 46, 9, p.cloud);
});
add(12, "silk", "tơ tằm|tơ|vải", "silk|fabric", "product", (c) => {
  body(c, 75, 94, 46, 65, p.sun, 0.45);
  for (let i = 0; i < 8; i++)
    stripe(c, `M49 ${50 + i * 12}Q102 85 111 ${110 - i * 6}`, p.cream, 3);
  stripe(c, "M67 149Q116 186 148 127T176 106", p.wood);
});
add(12, "pencil", "bút chì", "pencil", "product", (c) => {
  shape(c, "M24 176L38 137L146 23L175 51L64 164Z", p.sun);
  shape(c, "M24 176L38 137L64 164Z", p.cream);
  shape(c, "M24 176L30 158L41 171Z", p.ink);
  stripe(c, "M51 146L154 41", p.honey, 6);
});
add(12, "cane", "mía|cây mía", "sugar cane|sugarcane", "plant", (c) => {
  for (let i of [-1, 0, 1])
    at(
      c,
      100,
      179,
      1,
      () => {
        for (let j = 0; j < 5; j++)
          box(c, -11, -27 * (j + 1), 22, 26, i ? p.darkgreen : p.green, 5);
        sprig(c, 0, -126, -0.12, 0.57);
      },
      i * 0.38,
    );
});
add(12, "cocoa", "ca cao|hạt ca cao", "cacao|cocoa", "plant", (c) => {
  body(c, 87, 96, 49, 77, p.honey, 0.62);
  for (let i = 0; i < 4; i++)
    stripe(c, `M116 34Q${24 + i * 41} ${51 + i * 23} 48 150`, p.brown);
  for (let j = 0; j < 3; j++)
    body(c, 103 + j * 23, 155 - j * 9, 14, 23, p.wood, 0.58);
});
add(12, "grain", "hạt lúa|thóc", "paddy grain|husk", "product", (c) => {
  shape(c, "M22 156Q47 46 178 37Q120 157 22 156Z", p.honey);
  stripe(c, "M34 145L163 48", p.sand, 5);
});
add(12, "rice", "gạo|hạt gạo|cơm", "rice|rice grains", "product", (c) => {
  for (let i = 0; i < 5; i++)
    body(
      c,
      40 + 30 * i,
      95 + 30 * cos(i * 4),
      14,
      38,
      p.cloud,
      0.24 + i * 0.14,
    );
});
add(
  13,
  "earth",
  "trái đất|địa cầu",
  "earth|planet earth",
  "planet",
  (c, t) => {
    body(c, 100, 100, 84, 84, p.blue);
    c.save();
    c.beginPath();
    c.arc(100, 100, 82, 0, tau);
    c.clip();
    for (let i = -1; i < 2; i++)
      at(c, ((t * 18) % 188) + 188 * i, 0, 1, () => {
        shape(
          c,
          "M17 36L49 53L37 78L64 99L37 172L25 109L3 89Z M80 58L119 23L169 60L154 85L134 92L128 144L107 152L83 106L102 78Z",
          p.grass,
          p.darkgreen,
        );
      });
    c.restore();
  },
  { actions: ["rotate"], pivots: { axis: [100, 100] }, masks: ["disc"] },
);
add(13, "moon", "mặt trăng|trăng", "moon", "planet", (c) => {
  body(c, 100, 100, 78, 78, p.cloud);
  for (const [x, y, r] of [
    [74, 71, 18],
    [139, 98, 12],
    [90, 127, 15],
    [123, 46, 5],
    [67, 105, 5],
  ])
    oval(c, x, y, r, r, p.metal);
});
add(13, "star", "sao|ngôi sao", "star", "space", (c) =>
  shape(c, "M100 9L119 78L177 106L118 119L100 188L78 119L14 106L78 78Z", p.sun),
);
add(13, "astronaut", "phi hành gia", "astronaut", "space", (c) => {
  for (let i of [-1, 1]) {
    body(c, 100 + 46 * i, 106, 14, 37, p.cloud, i * 0.6);
    body(c, 100 + 16 * i, 149, 14, 35, p.cloud, -i * 0.21);
  }
  body(c, 100, 110, 36, 41, p.cloud);
  body(c, 100, 60, 43, 40, p.cloud);
  body(c, 100, 61, 34, 25, p.night);
  oval(c, 114, 51, 11, 4, p.sky, null, 1, 0.51);
  box(c, 82, 106, 36, 19, p.blue);
  oval(c, 90, 115, 5, 5, p.coral);
});
add(
  13,
  "orbit",
  "quỹ đạo",
  "orbit",
  "space",
  (c, t) => {
    oval(c, 100, 100, 84, 55, null, p.blue, 3);
    body(c, 100, 100, 32, 32, p.sun);
    body(c, 100 + 84 * cos(t), 100 + 55 * sin(t), 12, 12, p.wind);
  },
  { actions: ["orbit"], pivots: { origin: [100, 100] } },
);
add(
  15,
  "forest",
  "rừng|khu rừng",
  "forest",
  "land",
  (c, t, { absent = false } = {}) => {
    oval(c, 100, 154, 89, 22, p.grass);
    for (const [x, y] of [
      [46, 142],
      [104, 123],
      [148, 149],
      [80, 157],
    ]) {
      box(c, x - 6, absent ? y - 12 : y - 75, 12, absent ? 12 : 75, p.wood);
      if (!absent) {
        body(c, x, y - 72, 34, 37, p.green);
        oval(c, x - 9, y - 87, 20, 15, p.lightgreen);
      } else body(c, x, y - 12, 7, 3, p.sand);
    }
  },
);
