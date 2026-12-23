// Evidence about the plan, not a factual accuracy score.
import { arrange } from "../science/lessons.js";
import { poseAt } from "../science/chapters.js";
const aliases = {
  fish: ["animals/fish_carp", "animals/fish_silver"],
  person: ["character/farmer"],
  water: ["liquid"],
  roots: ["effects/root_system"],
  wind: ["legacy/effects/wind"],
};
const score = (n, d) => (d ? Math.round((n * 1000) / d) / 10 : 0);
function visual(s, o) {
  let graph = s.graph;
  if (!graph && s.lesson) {
    const g = arrange(s.lesson, ...(o.portrait ? [900, 1600] : [1600, 900]));
    for (const t of [0, 0.25, 0.5, 0.75, 1])
      graph = g.snapshot(t, poseAt(s.lesson, g, t));
  }
  const ids = new Set([
    ...s.assets,
    ...(graph?.nodes || []).map((n) => n.asset),
  ]);
  if (s.exhibit) ids.add(s.exhibit.id);
  if (s.target === "pond") {
    ids.add("pond");
    ids.add("water");
    if (s.pond.duck) ids.add("animals/duck");
    if (["gland", "oil"].includes(s.pondCue)) ids.add("oil");
    if (s.pond.fish) ids.add("fish");
    if (s.stone || s.waterAction === "sink") ids.add("rock");
  }
  for (const [key, alternatives] of Object.entries(aliases))
    if (alternatives.some((k) => ids.has(k))) ids.add(key);
  return { ids, graph };
}
// Components painted inside a single graph node have no standalone asset instance.
function components(s) {
  const { kind, action } = s.lesson || {};
  switch (kind) {
    case "study":
      return s.lesson.components;
    case "growth":
      return [
        "roots",
        "leaf",
        "props/soil_layer",
        s.lesson.growth ? "seed" : "legacy/plants/fruit_tree",
        ...(["shoot", "unfold"].includes(action) ? ["plant"] : []),
        ...(action === "vapor" || s.lesson.transpiration
          ? ["effects/steam"]
          : []),
      ];
    case "forest":
      return [
        "props/soil_layer",
        ...(["bare", "erosion"].includes(action)
          ? []
          : ["legacy/plants/fruit_tree"]),
        ...(["canopy", "erosion", "roots", "compare"].includes(action)
          ? ["effects/rain"]
          : []),
      ];
    case "paddy":
      return ["props/soil_layer", "field"];
    case "aquifer":
      return [
        "props/soil_layer",
        "rock",
        "aquifer",
        ...(["rain", "infiltrate", "recharge"].includes(action)
          ? ["effects/rain"]
          : []),
      ];
    case "milling":
      return [
        "seed",
        "grain",
        ...(action === "ear" ? ["plants/rice_clump"] : []),
        ...(s.lesson.to >= 1 ? ["rice"] : []),
      ];
    case "rainbow":
      return action === "arc" && !s.lesson.drops ? [] : ["drop"];
    case "oil":
      return [
        ...(action === "droplets" ? [] : ["bottle"]),
        ...(s.lesson.from || s.lesson.to ? ["drop"] : []),
        "water",
      ];
    case "pulley":
      return ["wheel"];
    case "solar":
      return s.lesson.motion?.from === 1 || s.lesson.motion?.to === 1
        ? ["shadow"]
        : [];
    case "laundry":
      return ["shirt", "wind", "fabric"];
    case "fingers":
      return ["hand", "skin"];
    case "gills":
      return ["fish", "gills"];
    case "colony":
      return action === "macro"
        ? ["ant"]
        : [
            "ant",
            "rock",
            ...(s.lesson.treeBase ? ["legacy/plants/fruit_tree"] : []),
          ];
    default:
      return [];
  }
}
function evaluate(s, m, o, i, decoded) {
  const { ids, graph } = visual(s, o);
  const parts = components(s);
  const present = m.entities.filter((e) => !e.absent && e.role !== "reference");
  const matched = present
    .filter((e) => ids.has(e.id) || parts.includes(e.id))
    .map((e) => e.id);
  const missing = present
    .filter(
      (e) =>
        !ids.has(e.id) &&
        !parts.includes(e.id) &&
        ["actor", "object"].includes(e.role),
    )
    .map((e) => e.id);
  const wrong = m.entities
    .filter((e) => e.absent && ids.has(e.id))
    .map((e) => e.id);
  const weak = s.confidence < 0.6;
  const reasons = [];
  if (s.target === "excerpt") reasons.push("Chưa có hình phù hợp");
  if (wrong.length) reasons.push("Có thể hiện vật bị phủ định");
  if (missing.length) reasons.push("Chưa đối chiếu đủ chủ thể");
  if (weak) reasons.push("Độ tin cậy thấp");
  if (s.exhibit) reasons.push("Minh họa vật thể, chưa xác minh hành động");
  if (s.warning) reasons.push(s.warning);
  const kind = s.lesson?.kind,
    action =
      s.lesson?.action || s.lesson?.motion?.action || s.waterAction || s.action;
  const events = s.events || [];
  if (decoded?.suspect)
    reasons.push("Chưa thấy thay đổi rõ trong vùng chuyển động");
  if (m.scope === "limited" && kind !== "focus" && s.pondCue !== "species")
    reasons.push("Kiểm tra phạm vi phủ định");
  if (
    m.verbs.some((v) => v.negated && action === v.action) &&
    action !== "float"
  )
    reasons.push("Kiểm tra hành động bị phủ định");
  const structured = !!(
    kind ||
    s.waterAction ||
    s.people.length ||
    [
      "leaf",
      "pond",
      "bed",
      "wheel",
      "door",
      "soil",
      "comparison",
      "page",
    ].includes(s.target)
  );
  if (!structured && !s.exhibit && s.target !== "excerpt")
    reasons.push("Chỉ xác nhận bối cảnh");
  if (
    m.intents.includes("hypothetical") &&
    !s.lesson?.hypothesis &&
    kind !== "forest" &&
    action !== "assume"
  )
    reasons.push("Cần kiểm tra nhãn giả định");
  const status =
    s.target === "excerpt"
      ? "unresolved"
      : wrong.length
        ? "conflict"
        : reasons.length
          ? "review"
          : "mapped";
  return {
    shot: i + 1,
    source: s.text,
    range: [s.sourceStart, s.sourceEnd],
    reference: m.reference,
    entities: m.entities,
    intents: m.intents,
    verbs: m.verbs,
    scope: m.scope,
    matched,
    missing,
    wrong,
    kind: kind || s.target,
    assets: [...ids],
    components: parts,
    cue: s.pondCue,
    instances: [
      ...s.people,
      ...(graph?.nodes || []).map((n) => n.id),
      ...(s.ducks || []).map((d) => d.instance_id),
    ],
    labels: graph?.labels.map((l) => l.rows.join(" ")),
    subject: s.beats[0].subject,
    action,
    camera: s.camera,
    events,
    confidence: s.confidence,
    weak,
    status,
    reasons,
    guide: s.guide,
    decoded,
    beats: s.beats.map((b) => ({
      id: b.id,
      range: [b.sourceStart, b.sourceEnd],
      intent: b.intent,
      action: b.action,
      subject: b.subject,
      frames: b.from == null ? undefined : [b.from, b.end],
    })),
  };
}
export function evidence(board, o, rows = board.shots, decoded = []) {
  const shots = rows.map((s, i) =>
    evaluate(s, board.concepts[i], o, i, decoded[i]),
  );
  const totals = { mapped: 0, review: 0, conflict: 0, unresolved: 0 };
  const list = [],
    lowConfidence = [];
  let units = 0,
    mapped = 0,
    beats = 0,
    mappedBeats = 0;
  for (const s of shots) {
    totals[s.status]++;
    if (s.weak) lowConfidence.push(s.shot);
    const len = s.range[1] - s.range[0];
    units += len;
    beats += s.beats.length;
    if (s.status === "mapped") {
      mapped += len;
      mappedBeats += s.beats.length;
    } else
      list.push({
        id: "visual-" + s.shot,
        shot: s.shot,
        severity: s.status === "review" ? "review" : "warning",
        status: s.status,
        reasons: s.reasons,
      });
  }
  const summary = {
    ...totals,
    lowConfidence,
    units,
    mappedUnits: mapped,
    visualCoverage: score(mapped, units),
    mappedBeats,
    beats,
    beatCoverage: score(mappedBeats, beats),
  };
  return { version: 1, summary, issues: list, shots };
}
