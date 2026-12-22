export function readDictionary(raw) {
  const result = new Map();
  for (const [index, line] of raw.normalize().split(/\r?\n/u).entries()) {
    if (!line.trim()) continue;
    const [key, spoken, ...rest] = line.split("=").map((s) => s.trim());
    if (
      !key ||
      key.length > 60 ||
      rest.length ||
      !/^[\p{L}\p{M}\p{N} '\-]{1,100}$/u.test(spoken || "") ||
      ["__proto__", "constructor", "prototype"].includes(key)
    )
      throw Error(
        "Dòng " + (index + 1) + " cần một từ và cách đọc, ngăn bằng dấu =.",
      );
    if (result.has(key)) throw Error("Dòng " + (index + 1) + " bị trùng từ.");
    result.set(key, spoken);
  }
  if (result.size > 100) throw Error("Mỗi ngôn ngữ tối đa 100 cách đọc.");
  return result.size ? Object.fromEntries(result) : undefined;
}
export function mountLexicon(form, o, languageOf) {
  const panel = document.createElement("details");
  panel.id = "lexicon";
  panel.innerHTML =
    '<summary>Tùy chỉnh phát âm</summary><p>Mỗi dòng một cách đọc, phân biệt chữ hoa và chữ thường. Chỉ thay đổi tiếng đọc. Giữ nguyên lời gốc và phụ đề.</p><div class="two"><label>Tiếng Việt<textarea rows="3" style="min-height:90px;height:100px" id="pronounce-vi" placeholder="AI = ây ai" maxlength="16500"></textarea></label><label>Tiếng Anh<textarea style="min-height:90px;height:100px" rows="3" id="pronounce-en" placeholder="AI = A I" maxlength="16500"></textarea></label></div><small role="status"></small>';
  form.append(panel);
  const fields = [...panel.querySelectorAll("textarea")];
  const initial = { ...o.lexicons };
  if (o.pronunciation)
    initial[languageOf(o.script || "", o.language || "auto")] = o.pronunciation;
  const locales = ["vi", "en"];
  const read = (locale, strict = true) => {
    const field = fields[locales.indexOf(locale)];
    try {
      return readDictionary(field?.value || "");
    } catch (e) {
      if (strict) throw e;
    }
  };
  function update() {
    const problems = [];
    for (const [i, field] of fields.entries()) {
      try {
        read(locales[i]);
        field.setCustomValidity("");
      } catch (e) {
        field.setCustomValidity(e.message);
        problems.push(locales[i].toUpperCase() + " · " + e.message);
      }
    }
    panel.querySelector("small").textContent = problems.join(" ");
  }
  for (const [i, field] of fields.entries()) {
    field.value = Object.entries(initial[locales[i]] || {})
      .map(([k, v]) => k + " = " + v)
      .join("\n");
    field.addEventListener("invalid", () => {
      panel.open = true;
    });
  }
  update();
  panel.oninput = update;
  return {
    panel,
    fields,
    read,
    snapshot: () => ({ vi: read("vi", false), en: read("en", false) }),
  };
}
