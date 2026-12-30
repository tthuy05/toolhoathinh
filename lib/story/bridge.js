import { localSource } from "./sources.js";
import { z } from "zod";
import { composeStory, input } from "./engine.js";
import { spokenNumbers } from "./timing.js";
import { count } from "./evidence.js";
import { evidence } from "../knowledge/evidence.js";
export const storyRequest = input.extend({
  recent: z
    .array(
      z.object({
        form: z.string().max(30),
        style: z.string().max(30),
        hook: z.string().max(200),
        question: z.string().max(200).optional(),
        ending: z.string().max(200).optional(),
        comparisons: z.array(z.string().max(400)).max(30).optional(),
        transitions: z.array(z.string().max(50)).max(30),
      }),
    )
    .max(8)
    .optional(),
});
export function prepare(o, ctx) {
  const error = (message) =>
    ctx.addIssue({
      code: "custom",
      message,
      path: [o.story ? "story" : "script"],
    });
  if (!o.story) {
    if (!o.script.trim()) error("Thiếu lời dẫn.");
    return;
  }
  if (o.preset !== "knowledge" || o.visualSource || o.alignment)
    return error("Chỉ dùng bộ kể chuyện với phim kiến thức độc lập.");
  o.story = localSource(o.story);
  const result = composeStory(o.story, o.story.recent);
  if (!result.ready) return error(result.messages.join(" "));
  if (o.script.trim() && o.script !== result.script)
    return error(
      "Lời dẫn đã thay đổi. Tạo lại hoặc chuyển sang biên tập thủ công.",
    );
  o.script = result.script;
  o.language = result.analysis.language;
}
export function annotate(board, o) {
  const story = composeStory(o.story, o.story.recent);
  if (!story.ready || story.script !== o.script)
    throw Error("Kịch bản chưa qua biên tập.");
  const { lines, ...summary } = story;
  board.story = summary;
  for (const [i, s] of board.shots.entries()) {
    const row = o.script.slice(0, s.sourceStart).split("\n").length - 1;
    const l = lines[row],
      next = lines[row + 1];
    const slow = l.role === "reveal" || count(s.text) > 20 || /\d/.test(s.text);
    const factor =
      (slow
        ? 0.94
        : l.role === "ending"
          ? 0.96
          : l.role === "hook"
            ? 1.02
            : l.role === "step"
              ? 1.03
              : 1) * (story.analysis.audience === "kids" ? 0.97 : 1);
    if (l.opens || next?.role === "reveal") s.extra += 0.18;
    else if (l.role === "reveal" || l.role === "ending") s.extra += 0.12;
    // Vietnamese digits expand at synthesis. Keep the original normalized
    // reading here for preflight comparison and per-project overrides.
    if (o.language === "en") s.spoken = spokenNumbers(s.spoken, o.language);
    s.story = {
      ...l,
      text: s.text,
      action: s.lesson?.action || s.goal || s.action,
      motion: s.beats.map((b) => b.intent || b.action),
      objects: s.assets,
      actors: s.people,
      prop: s.prop,
      view: s.camera,
      highlight: l.focus,
      transition: s.transition,
      next: next?.link,
      pace: factor,
      rate: Math.round(o.rate * factor),
      question:
        l.opens || l.answers
          ? lines.find((x) => x.opens === (l.opens || l.answers))?.text
          : undefined,
    };
  }
  const mapping = evidence(board, o);
  const invalid = mapping.issues.filter((x) =>
    ["conflict", "unresolved"].includes(x.status),
  );
  if (invalid.length)
    throw Error(
      "Hình chưa khớp lời ở cảnh " +
        invalid.map((x) => x.shot).join(", ") +
        ". Cần bổ sung minh họa.",
    );
  board.story.mapping = mapping.summary;
}
