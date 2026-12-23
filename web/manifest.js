// Browser and CLI tests use the same reader. File references are never opened.
function rowsFromCSV(text) {
  const rows = [];
  let row = [],
    field = "",
    quoted = false;
  const sep = text.split(/\r?\n/, 1)[0].includes(";") ? ";" : ",";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (quoted) quoted = false;
      else if (!field) quoted = true;
      else throw Error("Dấu nháy CSV không hợp lệ.");
    } else if (!quoted && (c === sep || c === "\n" || c === "\r")) {
      row.push(field);
      field = "";
      if (c !== sep) {
        if (c === "\r" && text[i + 1] === "\n") i++;
        if (row.some((s) => s.trim())) rows.push(row);
        row = [];
      }
    } else field += c;
  }
  if (quoted) throw Error("Chưa đóng dấu nháy CSV.");
  if (field || row.length) rows.push([...row, field]);
  const keys = rows.shift()?.map((x) => x.trim().toLowerCase());
  if (!keys || new Set(keys).size !== keys.length)
    throw Error("Kiểm tra tiêu đề các cột.");
  return rows.map((r) => {
    if (r.length !== keys.length) throw Error("Dòng CSV thiếu hoặc thừa cột.");
    return Object.fromEntries(keys.map((k, i) => [k, r[i]]));
  });
}
const topicId = (value) =>
  String(value ?? "")
    .trim()
    .padStart(3, "0");
export function manifest(raw, type) {
  const text = raw.replace(/^\uFEFF/, "");
  const rows = type === "csv" ? rowsFromCSV(text) : JSON.parse(text);
  if (!Array.isArray(rows) || !rows.length || rows.length > 150)
    throw Error("Chọn bảng từ 1 đến 150 dòng.");
  const used = new Set();
  return rows.map((r, i) => {
    if (!r || typeof r !== "object") throw Error("Dòng không hợp lệ.");
    const id = topicId(r.topic_id ?? r.id ?? r.stt ?? i + 1);
    if (used.has(id) || !/^[a-zA-Z0-9_-]{1,60}$/.test(id))
      throw Error("Mã tập trùng hoặc không hợp lệ.");
    used.add(id);
    const series = String(r.series_id ?? r.series ?? "01")
      .trim()
      .padStart(2, "0");
    const titleVi = r.title_vi ?? r["tiêu đề tiếng việt"] ?? r.vi ?? "";
    const titleEn = r.title_en ?? r["tiêu đề tiếng anh"] ?? r.en ?? "";
    if (
      [titleVi, titleEn, r.script_vi, r.script_en, r.notes, r.quality].some(
        (x) => x != null && typeof x !== "string",
      ) ||
      (r.targets != null &&
        typeof r.targets !== "string" &&
        !Array.isArray(r.targets))
    )
      throw Error("Sai định dạng dòng " + (i + 1));
    if (!titleVi && !titleEn && !r.script_vi && !r.script_en)
      throw Error("Thiếu tiêu đề hoặc nội dung tại dòng " + (i + 1));
    const targets =
      typeof r.targets === "string"
        ? r.targets
            .split("|")
            .map((x) => x.trim())
            .filter(Boolean)
        : r.targets;
    if (
      targets?.some(
        (v) => !["vi-wide", "vi-tall", "en-wide", "en-tall"].includes(v),
      )
    )
      throw Error("Phiên bản không hợp lệ tại dòng " + (i + 1));
    return {
      id,
      series,
      titleVi,
      titleEn,
      vi: r.script_vi || "",
      en: r.script_en || "",
      notes: r.notes || "",
      targets: targets?.length ? targets : undefined,
      quality: r.quality || undefined,
    };
  });
}
export function addFile(rows, fileName, text, locale) {
  const title = fileName.replace(/\.(md|txt|docx)$/i, "");
  const match = title.match(/^(.*?)[._-](vi|en)$/i);
  const key = match?.[1] || title,
    lang = match?.[2].toLowerCase() || locale;
  const numeric = key.match(/^(\d{1,3})(?:\D|$)/)?.[1];
  const id = numeric
    ? topicId(numeric)
    : key
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .replace(/[đĐ]/g, "d")
        .replace(/[^a-z0-9_-]+/gi, "-")
        .slice(0, 60)
        .toLowerCase();
  if (!id || !["vi", "en"].includes(lang))
    throw Error("Dùng tên ví dụ 001.vi.txt hoặc 001.en.txt.");
  let row = rows.find((x) => x.id === id);
  if (!row) {
    if (rows.length >= 150) throw Error("Mỗi danh sách tối đa 150 tập.");
    row = {
      id,
      series: numeric
        ? String(Math.ceil(+numeric / 10)).padStart(2, "0")
        : "01",
      titleVi: "",
      titleEn: "",
      vi: "",
      en: "",
      notes: "",
    };
    rows.push(row);
  }
  if (row[lang] && row[lang] !== text)
    throw Error(
      "Trùng nội dung " + id + " · " + lang + ". Sửa trực tiếp để thay bản cũ.",
    );
  const name = lang === "vi" ? "titleVi" : "titleEn";
  if (!row[name]) row[name] = key;
  row[lang] = text;
  return row;
}
export function exportManifest(rows) {
  return JSON.stringify(
    rows.map((r) => ({
      topic_id: r.id,
      series_id: r.series,
      title_vi: r.titleVi,
      title_en: r.titleEn,
      script_vi: r.vi,
      script_en: r.en,
      notes: r.notes,
      targets: r.targets,
      quality: r.quality,
    })),
    null,
    2,
  );
}
