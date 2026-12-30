import { ease } from "./layout.js";
import { p, at, shape, oval, box } from "./style.js";
function continuesPulley(t) {
  // Only carry an implicit subject through an actual instruction about the rig.
  if (
    /xe đạp|ô tô|bánh xe nước|mất dây|dây điện|dây đàn|dây giày|\b(?:car|bike|bicycle|vehicle|waterwheel|ferris|steering|file|page|computer|truck)\b/u.test(
      t,
    )
  )
    return false;
  if (
    /dây|bánh xe|trục|kiện hàng|vật nặng|\b(?:rope|axle|wheel|load|crate)\b/u.test(
      t,
    )
  )
    return true;
  return /(?:^|\s)(?:(?:dừng|ngừng|đừng|không|chưa) kéo(?: nữa)?|kéo (?:xuống|tiếp)|giữ nguyên|(?:stop|stops|stopped|without) pulling|(?:not|never|don['’]t) pull|pull(?:s|ed|ing)? down(?: on the (?:right|left)(?: side)?)?|hold it still)[.!?,…\s]*$/u.test(
    t,
  );
}

function pulleyPhase(t) {
  if (
    /(?:dừng|ngừng|đừng|không|chưa) (?:được |còn |thể )?(?:kéo|quay|nâng|đi lên|hạ|chuyển động)|đứng yên|giữ nguyên|đổi hướng kéo/u.test(
      t,
    ) ||
    /\b(?:(?:stops?|stopped|without) (?:pulling|lifting|turning)|(?:never|not|don['’]t|doesn['’]t|isn['’]t|won['’]t) (?:pull|lift|rise|turn|move|lower|rotate|go up|rising|moving|rotating|turning|pulling|lifting|lowering)|(?:stays?|remains?|hold it) still|stationary|change(?:s|d)? the direction of (?:the )?pull)\b/u.test(
      t,
    )
  )
    return "hold";
  if (/hạ (?:vật|kiện)|\blower(?:s|ing|ed)? (?:the )?(?:load|crate)\b/u.test(t))
    return "lower";
  if (
    /kéo|đi lên|nâng|bánh xe quay|\b(?:pull(?:s|ing|ed)?|lift(?:s|ing|ed)?|rises?|rising)\b/u.test(
      t,
    )
  )
    return "lift";
  if (/trục|tâm bánh|\baxle\b/u.test(t)) return "pivot";
  return "rig";
}

export function nextDiagram(t, prior) {
  if (
    /nhật thực|solar eclipse/.test(t) &&
    !/không (?:có|phải)|no solar eclipse/.test(t)
  )
    return "solar";
  if (/ròng rọc|\bpulley\b/u.test(t)) {
    if (
      /không (?:có|dùng)|(?:without|no) (?:a |the )?(?:fixed )?pulley|ròng rọc động|movable pulley/u.test(
        t,
      )
    )
      return;
    return "pulley";
  }
  if (prior === "pulley" && continuesPulley(t)) return prior;
  if (
    prior === "solar" &&
    /mặt trời|mặt trăng|trái đất|vùng bóng|thiên thể|vùng tối|thẳng hàng|sunlight|moon|shadow/.test(
      t,
    ) &&
    !/nguyệt thực/.test(t)
  )
    return prior;
}
export function progression(shots) {
  for (let start = 0; start < shots.length;) {
    const kind = shots[start].lesson?.kind;
    if (!["pulley", "solar"].includes(kind)) {
      start++;
      continue;
    }
    let end = start + 1;
    while (shots[end]?.lesson?.kind === kind) end++;
    const rows = shots.slice(start, end);
    const flags = rows.map(({ text }) => {
      const t = text.toLowerCase();
      if (kind === "solar") {
        if (
          /miss(es)? (?:the )?earth|above or below|tilt of|short of a perfect alignment|lệch khỏi trái đất/.test(
            t,
          )
        )
          return "clear";
        if (
          /lệch khỏi|rời khỏi|đi qua khỏi|không còn.*hàng|moves? away/.test(t)
        )
          return "clear";
        if (
          /vào giữa|đi vào|che (?:khuất|một phần)|nằm giữa|đi qua giữa|thẳng hàng|passes between|blocks/.test(
            t,
          )
        )
          return "align";
        if (/vùng bóng|vùng tối|bóng.*trái đất|shadow/.test(t)) return "shadow";
        if (/tỉ lệ|tỷ lệ|scale/.test(t)) return "scale";
        return "light";
      }
      return pulleyPhase(t);
    });
    const startsHigh =
      kind === "solar"
        ? flags[0] === "shadow"
        : flags.find((action) => action === "lift" || action === "lower") ===
          "lower";
    let state = startsHigh ? 1 : 0;
    for (const [i, s] of rows.entries()) {
      const phase = flags[i],
        from = state;
      if (phase === "lift") {
        let remaining = 0;
        for (let j = i; j < flags.length && flags[j] !== "lower"; j++)
          if (flags[j] === "lift") remaining++;
        state += (1 - state) / remaining;
      } else if (phase === "lower") state = 0;
      else if (phase === "align" || phase === "shadow") state = 1;
      else if (phase === "clear") state = state === 1 ? 1 + 58 / 148 : state;
      const action =
        from === state && ["align", "lift", "lower", "clear"].includes(phase)
          ? "hold"
          : phase;
      s.lesson.motion = {
        action,
        from,
        to: state,
        instance: kind === "solar" ? "moon" : "mechanism",
        version: "links-1",
        ...(kind === "solar" ? { sequence: i } : {}),
      };
      s.lesson.version = 2;
    }
    start = end;
  }
}
export function mechanismPose(spec, t) {
  const motion = spec.motion || { action: "lift", from: 0, to: 1 };
  const progress =
    motion.from + (motion.to - motion.from) * ease((t - 0.08) / 0.78);
  const travel = progress * 39;
  return {
    progress,
    travel,
    wheel: travel / 35,
    loadY: 144 - travel,
    pullY: 97 + travel,
    offset: spec.kind === "solar" ? 148 * (progress - 1) : 0,
  };
}
export function posesFor(spec, g, t) {
  if (spec.kind !== "solar") return {};
  if (spec.inclination) {
    const { x, y } = g.nodes[0].local,
      r = g.nodes[1].local.x - x;
    const a = 2 * Math.PI * t,
      dx = r * Math.cos(a),
      dy = 0.36 * r * Math.sin(a);
    return {
      moon: {
        x: x + dx * Math.cos(0.32) + dy * Math.sin(0.32),
        y: y + dy * Math.cos(0.32) - dx * Math.sin(0.32),
      },
    };
  }
  const { offset } = mechanismPose(spec, t),
    moon = g.nodes[1].local;
  return { moon: g.v ? { x: moon.x + offset } : { y: moon.y + offset } };
}
export function light(c, g, spec, t) {
  const [sun, moon, earth] = g.nodes.map((n) => n.local);
  const vertical = g.v;
  const a = vertical ? moon.y - sun.y : moon.x - sun.x,
    b = vertical ? earth.y - sun.y : earth.x - sun.x;
  const shift = mechanismPose(spec, t).offset * (vertical ? -1 : 1);
  const target = (shift * b) / a;
  at(
    c,
    sun.x,
    sun.y,
    1,
    () => {
      shape(c, `M0 -112L${b} -71V71L0 112Z`, p.sun + "48", null);
      const u =
        spec.motion?.action === "light" && !spec.motion.sequence
          ? ease(t * 2.4)
          : 1;
      for (let j = -2; j <= 2; j++) {
        const y = j * 34;
        const stop = Math.abs(y - shift) < 45 ? a : b;
        box(c, 0, y, stop * u, 4, p.sun + "ca", 2);
      }
      shape(
        c,
        `M${a} ${shift - 39}L${b} ${target - 14}v28L${a} ${shift + 39}Z`,
        p.night + "da",
        null,
      );
      for (const j of [-1, 1])
        shape(
          c,
          `M${a} ${shift + j * 39}L${b} ${target + j * 14}`,
          null,
          p.abyss,
          2,
        );
    },
    vertical ? Math.PI / 2 : 0,
  );
  return target;
}
export function shadow(c, vertical, width, target, focus, t) {
  const r = width * 0.417;
  if (Math.abs(target) > r) return;
  const x = -Math.sqrt(Math.max(0, r * r - target * target)) * 0.89;
  c.save();
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.clip();
  at(
    c,
    0,
    0,
    1,
    () => {
      oval(c, x, target, 16, 16, p.night + "ee");
      if (focus)
        oval(
          c,
          x,
          target,
          23 + 8 * ease(t * 2),
          23 + 8 * ease(t * 2),
          null,
          p.sun,
          4,
        );
    },
    vertical ? Math.PI / 2 : 0,
  );
  c.restore();
}
export function motionEvent(s, frames) {
  const m = s.lesson?.motion;
  if (!m) return [];
  const changing = m.from !== m.to;
  const start = changing ? Math.floor(frames * 0.08) : 0;
  return [
    {
      version: m.version,
      instance: m.instance,
      action: m.action,
      sourceBeat:
        s.beats.find((b) => b.from <= start && b.end > start)?.id ||
        s.beats[0].id,
      start,
      end: changing ? Math.ceil(frames * 0.86) : frames,
      initialState: m.from,
      endState: m.to,
    },
  ];
}
