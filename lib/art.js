import { createCanvas } from "@napi-rs/canvas";
import { props } from "./plan.js";
const icons = Object.fromEntries(
  Object.values(props).map((p, i) => [
    p,
    Array.from("📕🍃🍎☕✏✉🌷📱📦🎁⚽⏰🍰👜🍾🚩🐟🍦💡🎩🔑☂💻🌐📰👓🍌🍊🥕📷🎸🥁")[
      i
    ],
  ]),
);
const { sin, cos, PI } = Math,
  clamp = (x) => Math.min(1, Math.max(0, x)),
  ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const ink = "#293348",
  cream = "#fff6db";
export function stage(w, h) {
  const canvas = createCanvas(w, h),
    c = canvas.getContext("2d"),
    vertical = h > w,
    W = vertical ? 540 : 960,
    H = vertical ? 960 : 540,
    Y = vertical ? 685 : 425,
    X = W / 2;
  c.scale(w / W, h / H);
  function rect(x, y, a, b, f, r = 0) {
    c.fillStyle = f;
    c.beginPath();
    c.roundRect(x, y, a, b, r);
    c.fill();
  }
  function oval(x, y, a, b, f, r = 0) {
    c.fillStyle = f;
    c.beginPath();
    c.ellipse(x, y, a, b, r, 0, PI * 2);
    c.fill();
  }
  function line(x, y, u, v, f, b = 3) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.strokeStyle = f;
    c.lineWidth = b;
    c.lineCap = "round";
    c.stroke();
  }
  function poly(f, ...p) {
    c.fillStyle = f;
    c.beginPath();
    for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.closePath();
    c.fill();
  }
  function label(s, x, y, size, f = cream, font = "Arial") {
    c.textAlign = "center";
    c.font = "bold " + size + 'px "' + font + '"';
    c.fillStyle = f;
    c.fillText(s, x, y);
  }
  function object(p, x, y, k = 1) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    if (p === "book") {
      rect(-17, -22, 34, 44, "#a23942", 4);
      rect(-16, 12, 32, 6, cream, 3);
      rect(-17, -24, 34, 38, "#e14d43", 4);
      rect(-13, -24, 3, 38, "#ff9775");
      label("★", 2, 2, 15, "#ffdf83");
    } else if (p === "leaf") {
      oval(0, -5, 14, 23, "#97d058", 0.75);
      line(-15, 14, 10, -15, "#397348");
    } else if (p) label(icons[p], 0, 15, 40, ink, "Segoe UI Emoji");
    c.restore();
  }
  function tree(x, y, k) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    oval(0, 0, 81, 10, "#30484126");
    line(0, -3, 0, -170, "#925634", 24);
    line(0, -60, 50, -131, "#925634", 12);
    line(0, -81, -38, -126, "#925634", 11);
    for (let [a, b, r] of [
      [-53, -158, 58],
      [48, -175, 72],
      [0, -224, 75],
    ]) {
      oval(a, b, r, r, "#38796a");
      oval(a, b - 14, r * 0.96, r * 0.8, "#60a760");
      oval(a - 12, b - 31, r * 0.68, r * 0.55, "#92c55e");
      for (let i = 0; i < 4; i++)
        oval(a + sin(i * 5) * 35, b - 15 + 19 * cos(i * 2), 9, 4, "#c5df77", i);
    }
    c.restore();
  }
  function house(x, y, k, urban) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    rect(-100, -128, 200, 128, "#f5cc8a");
    rect(-100, -126, 200, 20, "#d59563");
    poly("#b54f39", -123, -122, -80, -185, 80, -185, 123, -122);
    for (let i = -8; i <= 8; i++) line(i * 9, -182, i * 14, -124, "#d96847", 6);
    rect(-22, -86, 44, 86, "#715052", 4);
    for (let dir of [-1, 1]) {
      rect(dir * 62 - 20, -86, 40, 48, "#874f39", 3);
      rect(dir * 62 - 16, -82, 32, 39, "#87c7cc");
      line(dir * 62, -82, dir * 62, -43, cream);
    }
    if (urban) {
      rect(-105, -120, 210, 29, cream);
      for (let i = -5; i <= 5; i++)
        rect(i * 19 - 9, -120, 10, 34, "#eb694f", 3);
    }
    c.restore();
  }
  function background(s, t, style) {
    let { place: p, light } = s,
      indoor = ["room", "classroom", "office", "kitchen", "lesson"].includes(p),
      urban =
        ["street", "shop", "market"].includes(p) || style === "modern_life",
      sea = ["sea", "river"].includes(p);
    let grad = c.createLinearGradient(0, 0, 0, Y);
    grad.addColorStop(
      0,
      light === "night"
        ? "#283558"
        : light === "sunset"
          ? "#f68c78"
          : "#84ceea",
    );
    grad.addColorStop(1, light === "night" ? "#9289ac" : "#fff5cf");
    rect(-200, -200, W + 400, H + 400, grad);
    oval(W * 0.72, Y * 0.22, 49, 49, "#fff3aa");
    for (let i = 0; i < 6; i++) {
      let x = ((i * 230 + 18 * t) % 1350) - 100,
        y = Y * 0.16 + 52 * (i % 3);
      for (let j = -1; j <= 1; j++)
        oval(
          x + j * 34,
          y + Math.abs(j) * 10,
          36,
          24 - 8 * Math.abs(j),
          "#fffdf1",
        );
    }
    for (let i = -1; i < 7; i++) {
      let x = i * 235 + 15 * t;
      oval(
        x,
        Y - 72,
        210,
        (p === "mountain" ? 300 : 110) + 35 * cos(i),
        "#84bfa1",
      );
      oval(x + 68, Y - 51, 173, 90 + 27 * cos(i), "#589680");
      if (urban) {
        rect(x, Y - 275, 166, 220, "#799cae");
        for (let j = 0; j < 12; j++)
          rect(
            x + 15 + (j % 4) * 37,
            Y - 260 + Math.floor(j / 4) * 37,
            23,
            24,
            "#c8e7dc",
          );
      }
    }
    rect(
      -200,
      Y - 93,
      W + 400,
      400,
      sea ? "#57b9ca" : urban ? "#938e91" : "#a9cf64",
    );
    if (sea)
      for (let i = 0; i < 35; i++)
        line(
          (i * 91) % W,
          Y - 83 + (i % 7) * 10,
          ((i * 91) % W) + 35,
          Y - 83 + (i % 7) * 10,
          cream,
          2,
        );
    oval(
      X,
      Y + 85,
      W + 250,
      137,
      urban ? "#c7beb2" : p === "field" ? "#e5c15c" : "#f2d497",
    );
    if (p === "yard" || urban)
      house(W * 0.22, Y - 67, vertical ? 0.71 : 1.13, urban);
    if (!sea && !urban) {
      if (p !== "yard") tree(W * 0.05, Y - 58, 0.94);
      tree(W * 0.93, Y - 35, 1.35);
      if (p === "forest")
        for (let i = 1; i < 6; i++)
          tree((W * i) / 6, Y - 78, 0.8 + sin(i) * 0.3);
    }
    if (indoor) {
      rect(-100, -100, W + 200, Y + 50, "#f8dfb4");
      rect(-100, Y - 65, W + 200, 400, "#dda675");
      for (let i = 0; i < 10; i++)
        line(-80, Y - 53 + i * 33, W + 80, Y - 53 + i * 33, "#cc9061", 2);
      for (let x of [W * 0.09, W * 0.91]) {
        rect(x - 68, Y - 345, 136, 215, cream, 6);
        rect(x - 60, Y - 337, 120, 199, grad);
        line(x, Y - 337, x, Y - 138, cream, 6);
        line(x - 60, Y - 240, x + 60, Y - 240, cream, 6);
      }
      let by = vertical ? Y - 453 : Y - 370;
      rect(X - 190, by, 380, 207, "#aa6745", 9);
      rect(X - 180, by + 10, 360, 187, "#265858", 5);
      if (
        p === "lesson" &&
        !/giờ|ngày|ngủ|kế hoạch|thời gian|time|hours?|day/i.test(s.text)
      ) {
        const words = s.text.split(/\s+/);
        for (let i = 0; i < 3; i++) {
          const phrase = words.slice(i * 3, i * 3 + 3).join(" ");
          if (phrase && t >= i * 0.18) {
            oval(X - 139, by + 54 + i * 47, 6, 6, "#ffe098");
            label(phrase.slice(0, 20), X, by + 62 + i * 47, 22);
          }
        }
      } else if (p === "lesson") {
        let r = 45;
        oval(X, by + 75, r, r, cream);
        for (let i = 0; i < 12; i++)
          oval(
            X + 36 * sin((i * PI) / 6),
            by + 75 + 36 * cos((i * PI) / 6),
            2,
            2,
            ink,
          );
        line(X, by + 75, X, by + 50, ink);
        line(X, by + 75, X + 24 * sin(t * 4), by + 75 - 24 * cos(t * 4), ink);
        label(
          s.text.split(" ").slice(0, 5).join(" ").slice(0, 24),
          X,
          by + 152,
          23,
        );
      } else if (p === "classroom") {
        object("leaf", X, by + 84, 2 + ease(t) * 0.5);
        if (s.action === "point") {
          line(
            X - 55,
            by + 137,
            X - 55 + 110 * ease(t * 2),
            by + 137,
            "#fee77c",
            5,
          );
        }
      } else
        object(
          p === "kitchen" ? "cake" : p === "office" ? "laptop" : "clock",
          X,
          by + 79,
          2,
        );
    }
    if (light !== "day")
      rect(
        -100,
        -100,
        W + 200,
        H + 200,
        light === "night" ? "#25306570" : "#ff82352e",
      );
  }
  function puppet(a, x, dir, s, t, time, mouth, active, style, seated, held) {
    const act = active ? s.action : "listen",
      m = active ? s.mood : "neutral",
      old = a.role === "elder",
      girl = a.role === "woman",
      kid = a.role === "child",
      stick = style === "minimal_stickman",
      r = a.recipe;
    let skin = stick
        ? cream
        : ["#ffcf9f", "#f4b783", "#ffdbb4", "#ca865f"][r % 4],
      hair = old ? "#eee6d5" : ["#362737", "#55302b", "#262538"][r % 3],
      shirt = stick
        ? ink
        : ["#d8573b", "#1e887b", "#516db1", "#ec9d32", "#885999", "#b34265"][
            r % 6
          ];
    let k = kid ? 0.77 : old ? 0.95 : 1,
      walk = ["run", "walk"].includes(act),
      run = act === "run",
      distance = vertical ? 66 : run ? 250 : 180,
      steps = Math.max(2, Math.round(distance / (k * (run ? 62 : 38)))),
      travel = ease(t),
      phase = travel * steps * PI,
      stride = walk ? sin(phase) : 0,
      bob = walk ? -Math.abs(stride) * (run ? 13 : 6) : 2 * sin(time * 3 + r),
      bend = seated
        ? 1
        : act === "sit"
          ? ease(t * 2)
          : s.sitAfter && active
            ? ease((t - 0.38) * 2)
            : 0,
      reach = sin(PI * t),
      pick = ["pick_up", "put_down"].includes(act) ? reach : 0;
    if (walk) x -= dir * distance * (1 - travel);
    let jump = act === "jump" ? sin(t * PI) * 66 : 0;
    let world = c.getTransform().inverse();
    c.save();
    c.translate(x, Y);
    c.scale(dir * k, k);
    oval(0, 2, 65, 10, "#512e352e");
    if (bend) {
      rect(-46, -47, 74, 12, "#925134", 5);
      for (let i of [-36, 14]) rect(i, -40, 9, 43, "#794530", 3);
    }
    c.translate(0, -jump);
    let hip = -82 + bob + 34 * bend + pick * 23;
    for (let i of [-1, 1]) {
      // Anchor the planted foot in world space while the other foot swings.
      const step = Math.min(steps - 1, Math.floor(travel * steps));
      const swing = i === (step % 2 ? -1 : 1);
      const origin = Math.max(0, step - 1);
      const target = Math.min(steps, step + 1);
      const planted = swing
        ? origin + (target - origin) * ease(travel * steps - step)
        : step;
      let foot =
          i * (walk ? 9 : 17) +
          bend * 35 +
          (walk ? ((planted / steps - travel) * distance) / k : 0),
        fy = -7 - (walk && swing ? Math.abs(stride) * (run ? 35 : 19) : 0),
        knee = foot * 0.49 + 10 + bend * 26,
        ky = (fy + hip) / 2 - 19 * bend;
      line(i * 11, hip, knee, ky, ink, stick ? 6 : 21);
      line(knee, ky, foot, fy, ink, stick ? 6 : 17);
      line(foot - 4, fy, foot + 13, fy, "#432e36", 14);
      line(foot - 7, fy + 6, foot + 18, fy + 6, cream, 3);
    }
    c.translate(0, hip);
    c.rotate(
      pick * 0.7 +
        (run ? 0.15 : 0) +
        (act === "laugh" ? 0.06 * sin(time * 18) : 0.025 * sin(time * 2)),
    );
    if (stick) line(0, 0, 0, -76, ink, 7);
    else {
      rect(-34, -78, 68, 89, shirt, 20);
      rect(-30, -12, 60, 9, "#ffffff33", 4);
      poly(cream, -17, -74, 17, -74, 0, -57);
      for (let j = 0; j < 3; j++) oval(0, -48 + j * 13, 2.5, 2.5, cream);
    }
    let hand;
    for (let i of [-1, 1]) {
      let lead = i === 1,
        up =
          lead &&
          [
            "wave",
            "point",
            "gesture",
            "talk",
            "give",
            "think",
            "read",
            "drink",
            "eat",
            "write",
          ].includes(act);
      let hx = i * 42 + stride * 24,
        hy = -2;
      if (up) {
        hx = 60 + 13 * sin(time * 4);
        hy = -53 - 20 * sin(time * 5);
        if (act === "wave") {
          hx = 60 + 18 * sin(time * 10);
          hy = -114;
        }
        if (act === "point") {
          hx = 79;
          hy = -84 - reach * 30;
        }
        if (act === "read") {
          hx = 48;
          hy = -52 + 3 * sin(time * 4);
        }
        if (act === "write") {
          hx = 63 + 8 * sin(time * 11);
          hy = -34 + 5 * cos(time * 19);
        }
        if (act === "give") {
          hx = 54 + 46 * ease(t * 2);
          hy = -43;
        }
        if (["think", "drink", "eat"].includes(act)) {
          hx = 45 - 24 * reach;
          hy = -42 - 62 * reach;
        }
      }
      if (held && lead && (!up || act === "talk")) {
        hx = 61;
        hy = -31;
      }
      if (pick && lead) {
        hy = 20 * reach;
        hx = 53;
      }
      let ex = i * 45 + stride * 8,
        ey = hy < -55 ? -55 : -28;
      line(i * 23, -59, ex, ey, shirt, stick ? 6 : 19);
      line(ex, ey, hx, hy, stick ? ink : skin, stick ? 5 : 14);
      oval(hx, hy, 10, 11, skin);
      if (lead) hand = c.getTransform().transformPoint({ x: hx, y: hy });
    }
    c.translate(0, -111 + (act === "nod" ? 7 * sin(time * 8) : 0));
    c.rotate(
      act === "nod"
        ? 0.16 * sin(time * 8)
        : m === "sad"
          ? -0.13
          : act === "look"
            ? -0.15
            : 0,
    );
    if (act === "turn") {
      // Keep the skull volume visible as the gaze changes direction.
      c.translate(-12 * ease(t), 0);
      c.scale(t < 0.5 ? 1 : -1, 1);
    }
    if (girl && !stick) rect(-53, -49, 98, 111, hair, 38);
    oval(0, -5, 53, 55, stick ? ink : hair);
    oval(-47, 6, 11, 14, skin);
    oval(0, 0, 49, 49, skin);
    if (!stick) {
      oval(-10, -38, 44, 18, hair, -0.22);
      oval(-38, -20, 12, 25, hair, 0.23);
      if (girl || r % 2) oval(25, -37, 29, 14, hair, 0.5);
      if (old) oval(1, 30, 37, 25, hair);
    }
    let blink = (time + (r % 5)) % 3.1 < 0.13;
    for (let i of [-1, 1]) {
      let u = i * 18 + 6 + (act === "shake" ? sin(time * 10) * 8 : 0);
      oval(
        u,
        1,
        6,
        blink || act === "laugh" ? 1 : m === "surprise" ? 11 : 8,
        ink,
      );
      if (!blink && act !== "laugh") oval(u + 2, -2, 2, 2, "white");
      line(
        u - 7,
        -15 + (m === "angry" ? i * 4 : m === "sad" ? -i * 4 : 0),
        u + 6,
        -15,
        ink,
        3,
      );
      oval(u, 17, 9, 4, "#f5887770");
      if (act === "cry") oval(u, 12 + ((time * 22) % 21), 3, 6, "#6fc9ff");
      if (old) {
        c.strokeStyle = ink;
        c.lineWidth = 2;
        c.beginPath();
        c.arc(u, 1, 14, 0, PI * 2);
        c.stroke();
      }
    }
    if (mouth || m === "surprise" || act === "laugh") {
      oval(6, 26, 7 + mouth, 5 + mouth, "#562632");
      oval(6, 29 + mouth, 5, 2, "#ed8080");
    } else {
      c.beginPath();
      c.moveTo(-5, 24);
      c.quadraticCurveTo(
        6,
        m === "sad" || m === "worried" ? 12 : m === "smile" ? 43 : 30,
        17,
        24,
      );
      c.strokeStyle = ink;
      c.lineWidth = 3;
      c.stroke();
    }
    c.restore();
    let pos = world.transformPoint(hand);
    return [pos.x, pos.y];
  }
  return {
    canvas,
    object,
    draw(s, cast, t, time, mouth, caption, style, img) {
      c.save();
      let zoom =
        s.camera === "close"
          ? 1.19
          : s.camera === "push"
            ? 1 + 0.12 * ease(t)
            : 1;
      c.translate(X, Y);
      c.scale(zoom, zoom);
      c.translate(-X + (s.camera === "pan" ? 28 * (ease(t) - 0.5) : 0), -Y);
      background(s, t, style);
      if (img)
        c.drawImage(
          img,
          vertical ? X - 65 : X + 199,
          vertical ? Y - 575 : Y - 365,
          130,
          95,
        );
      const lesson = s.place === "lesson" && !vertical;
      let hands = cast.map((a, i) =>
        puppet(
          a,
          lesson
            ? X + (i ? 1 : -1) * 257
            : cast.length === 1
              ? X
              : X + (i ? 1 : -1) * (vertical ? 94 : 123),
          i ? -1 : 1,
          s,
          t,
          time,
          a.id === s.speaker ? mouth : 0,
          a.id === s.focus || s.both,
          style,
          s.seats?.includes(a.id),
          s.owner === a.id,
        ),
      );
      let at = (id) => hands[cast.findIndex((a) => a.id === id)] || hands[0];
      if (s.prop && (s.prop !== "leaf" || s.place !== "classroom")) {
        let [x, y] = at(s.owner || s.focus),
          [u, v] = at(cast.find((a) => a.id !== s.focus)?.id),
          f = 0;
        if (s.action === "give") f = ease((t - 0.32) * 3);
        if (["pick_up", "put_down"].includes(s.action)) {
          u = x;
          v = Y - 20;
          f = s.action === "put_down" ? ease(t * 2) : 1 - ease((t - 0.4) * 2);
        }
        object(s.prop, x + (u - x) * f, y + (v - y) * f - 8, 1.1);
      }
      c.restore();
      if (s.transition === "fade" && t < 0.14)
        rect(0, 0, W, H, "rgba(255,246,219," + 0.72 * (1 - t / 0.14) + ")");
      if (caption) {
        let lines = [""],
          size = vertical ? 23 : 22;
        c.font = "bold " + size + "px Arial";
        for (let word of caption.split(" ")) {
          let next = (lines.at(-1) + " " + word).trim();
          if (c.measureText(next).width > W * 0.86) lines.push(word);
          else lines[lines.length - 1] = next;
        }
        let width = Math.min(
          W * 0.95,
          Math.max(...lines.map((l) => c.measureText(l).width)) + 42,
        );
        rect(
          X - width / 2,
          H - 39 - lines.length * 30,
          width,
          lines.length * 30 + 18,
          "#152234e8",
          15,
        );
        lines.forEach((l, i) =>
          label(l, X, H - 10 - (lines.length - i) * 30, size, "white"),
        );
      }
    },
  };
}
