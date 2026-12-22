// Block on the ground plane in the native V2 canvas, before camera transforms.
export function compose(layout, cast, s) {
  const [w, h] = layout.canvas,
    vertical = w < h,
    n = cast.length;
  const hasCan =
      s.object === "props/watering_can" || s.prop === "props/watering_can",
    handoff = n === 2 && (s.pair || s.beats.some((b) => b.action === "give"));
  const scale = Math.min(
    vertical ? 2.42 : 2.18,
    (w * 0.9) / Math.max(n, 2) / 116,
  );
  const gap = handoff
    ? scale * 98
    : Math.min((w * 0.84) / Math.max(n, 1), scale * (n === 2 ? 164 : 141));
  const plane = Math.min(
    layout.anchors.actor_2.xy[1],
    h - layout.safe_area.caption_keepout_bottom - 40,
  );
  return cast.map((a, i) => {
    const dir = n === 1 ? (hasCan ? -1 : 1) : i < n / 2 ? 1 : -1;
    const x = s.leadMark
      ? w / 2 - 49 * scale
      : n === 1
        ? w *
          (hasCan
            ? vertical
              ? 0.55
              : 0.389
            : s.assets.includes("props/table")
              ? 0.55
              : 0.49)
        : w / 2 + (i - (n - 1) / 2) * gap;
    const limit = Math.min(
      n > 2 ? gap - scale * 88 : w,
      (dir > 0 ? x : w - x) - scale * 51,
    );
    const travel =
      a.id === s.focus &&
      s.beats.some((b) => ["walk", "run"].includes(b.action))
        ? Math.max(0, Math.min(limit, w * (s.action === "run" ? 0.3 : 0.17)))
        : 0;
    const doorway =
      a.id === s.focus &&
      s.action === "walk" &&
      /từ (?:cửa|trong nhà)/iu.test(s.text) &&
      layout.anchors.door_exit;
    if (doorway) {
      const [doorX, doorY] = doorway.xy;
      return {
        id: a.id,
        x,
        y: plane,
        scale,
        dir: x >= doorX ? 1 : -1,
        travel: Math.abs(x - doorX),
        doorY,
      };
    }
    const crossing =
      n === 1 &&
      s.action === "walk" &&
      (s.exit || /đi vào|bước vào/iu.test(s.text));
    if (crossing)
      return {
        id: a.id,
        x,
        y: plane,
        scale,
        dir,
        travel: (dir > 0 === !!s.exit ? w - x : x) + scale * 50,
        crossing: s.exit ? "exit" : "enter",
      };
    return { id: a.id, x, y: plane, scale, dir, travel };
  });
}
export function performanceAt(s, positions, i) {
  const beat = s.beats[i],
    before = s.beats.slice(0, i);
  const walked = before.some((b) => ["walk", "run"].includes(b.action));
  const marks = positions.map((p) =>
    p.id !== s.focus || walked || ["walk", "run"].includes(beat.action)
      ? p
      : { ...p, x: p.x - p.travel * p.dir },
  );
  const handed = before.some((b) => b.action === "give");
  const shot = {
    ...s,
    action: beat.action,
    focus: s.people.includes(beat.subject) ? beat.subject : s.focus,
    seats:
      i && s.states
        ? s.states[i - 1].actors
            .filter((a) => a.pose === "sit")
            .map((a) => a.instance_id)
        : s.seats,
    owner: handed ? s.receiver : s.owner,
    bookOpen:
      s.bookOpen && !s.beats.slice(i + 1).some((b) => b.action === "read"),
  };
  if (before.some((b) => b.action === "put_down")) shot.placed = true;
  return { shot, marks };
}
