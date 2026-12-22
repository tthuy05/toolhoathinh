import { randomUUID } from "node:crypto";
import { z } from "zod";
import { allowed, estimate } from "./provider.js";
import { hash, plan, settings } from "./plan.js";
const local = z.strictObject({
  mode: z.literal("ollama"),
  model: z.string().regex(/^[a-zA-Z0-9_.:-]{1,90}$/),
});
function scope({ options, seriesFrom, payment }) {
  return hash([options, seriesFrom, { ...payment, allow: false }]);
}
export function cloudGuard(permissions, envKey) {
  let secret = envKey?.trim() || "",
    enabled = false;
  const quotes = new Map();
  function revoke(id) {
    permissions.get(id)?.controller.abort();
    permissions.delete(id);
  }
  function off() {
    enabled = false;
    quotes.clear();
    for (const [id, p] of permissions)
      if (p.payment.mode !== "ollama") revoke(id);
  }
  function validate(p) {
    if (!enabled || !allowed(p, secret))
      throw Error(
        "Cần bật API, kiểm tra khóa, model, giá, ngày giá và các giới hạn.",
      );
  }
  return {
    key: () => secret,
    off,
    revoke,
    change(body) {
      const { key } = z
        .strictObject({
          key: z
            .string()
            .regex(/^[a-zA-Z0-9_.-]{16,512}$/)
            .nullable(),
        })
        .parse(body);
      off();
      secret = key || "";
      return { key: !!secret };
    },
    enable() {
      if (!secret) throw Error("Chưa có khóa trên máy chủ.");
      enabled = true;
      return { enabled };
    },
    quote(data) {
      const p = { ...data.payment, allow: true };
      validate(p);
      const board = plan(
        settings.parse({
          ...(!data.options?.style && { preset: "knowledge" }),
          ...data.options,
        }),
      );
      const cost = estimate(board, p);
      const id = randomUUID();
      if (quotes.size >= 32) quotes.delete(quotes.keys().next().value);
      quotes.set(id, { key: scope(data), until: Date.now() + 10 * 60 * 1000 });
      return { id, ...cost };
    },
    authorize(id, data) {
      const { payment, quote } = data;
      if (payment.mode === "ollama") local.parse(payment);
      else {
        validate(payment);
        const saved = quotes.get(quote);
        quotes.delete(quote);
        if (
          !saved ||
          saved.until < Date.now() ||
          saved.key !== scope(data) ||
          data.edits ||
          data.roster ||
          data.recipes ||
          data.order
        )
          throw Error("Cần tính lại dự trù cho đúng kịch bản và cấu hình.");
      }
      permissions.set(id, { payment, controller: new AbortController() });
    },
  };
}
