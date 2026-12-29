import { mountStory } from "./story.js";
import { mountStoryboard } from "./storyboard.js";
import { attachPublishing } from "./publish.js";
import { production } from "./production.js";
import { mountLexicon } from "./lexicon.js";
import { mountVariants, variantLinks } from "./variants.js";
import { attachInspector } from "./lips.js";
const $ = (q) => document.querySelector(q),
  all = (q) => [...document.querySelectorAll(q)],
  main = $("main");
const esc = (x) =>
  String(x ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
let timer,
  alertTimer,
  config,
  enabled = false,
  duplicate;
function notify(m) {
  $("aside").textContent = m;
  $("aside").hidden = false;
  clearTimeout(alertTimer);
  alertTimer = setTimeout(() => ($("aside").hidden = true), 6200);
}
window.onunhandledrejection = (e) => notify(e.reason.message);
async function api(path, data, raw = false, signal) {
  let r = await fetch(
    "/api/" + path,
    data === undefined
      ? { headers: sessionHeaders() }
      : {
          method: "POST",
          signal,
          headers: {
            ...sessionHeaders(),
            "X-Studio": "1",
            "Content-Type": raw
              ? "application/octet-stream"
              : "application/json",
          },
          body: raw ? data : JSON.stringify(data),
        },
  );
  if (!r.ok)
    throw Error((await r.json()).error || "Không thể thực hiện thao tác.");
  return r.json();
}
function sessionHeaders() {
  return config?.instance ? { "X-Studio-Session": config.instance } : {};
}
config = await api("config");
const storageKey = (name) =>
  config.workspace ? "may." + config.workspace + "." + name : name;
const draftKey = storageKey("draft"),
  defaultsKey = storageKey("knowledgeDefaults");
const { sourceLanguage, languageOf } = config.sourceVersion
  ? await import("/source/language.js")
  : { languageOf: (_, lang) => lang, sourceLanguage: () => ({}) };
const { narration, voiceSource } = config.sourceVersion
  ? await import("/source/speech.js")
  : {};
const C = config.catalog,
  labels = {
    knowledge: "Video kiến thức · một giọng nam",
    actor_action: "Diễn xuất",
    mechanism: "Cơ chế",
    forces: "Lực tác dụng",
    light_path: "Đường truyền ánh sáng",
    detail_zoom: "Cận chi tiết",
    flow_diagram: "Hướng chuyển động",
    object_focus: "Vật thể",
    compare_two_conditions: "So sánh",
    step_by_step: "Từng bước",
    cross_section_reveal: "Mặt cắt",
    environment_wide: "Toàn cảnh",
    summary_icons: "Tổng kết",
    cause_effect_visual: "Nguyên nhân và kết quả",
    stand: "Đứng",
    water: "Tưới",
    lean: "Cúi",
    work: "Làm việc",
    dialogue: "Nâng cao · hội thoại",
    normal: "Vừa",
    calm: "Chậm",
    brisk: "Nhanh",
    ...config.vietLabels,
    ...config.voiceLabels,
    piper: "Piper · tự chia giọng theo vai",
    espeak: "eSpeak NG · giọng cơ bản",
    "vi-VN-x-south": "eSpeak · miền Nam",
    "vi-VN-x-central": "eSpeak · miền Trung",
    viet_v2: "Làng quê Việt · V2",
    view: "Góc nhân vật",
    diagramMode: "Sơ đồ",
    front: "Chính diện",
    right: "Sang phải",
    left: "Sang trái",
    back: "Quay lưng",
    on: "Hiện",
    off: "Ẩn",
    new: "Tạo video",
    place: "Bối cảnh",
    action: "Hành động",
    mood: "Biểu cảm",
    camera: "Máy quay",
    prop: "Đạo cụ",
    light: "Ánh sáng",
    voice: "Giọng đọc",
    transition: "Chuyển cảnh",
    queued: "Chờ dựng",
    paused: "Tạm dừng",
    pausing: "Đang tạm dừng",
    cancelling: "Đang hủy",
    interrupted: "Đang khôi phục",
    retrying: "Chờ dựng lại",
    running: "Đang dựng",
    done: "Đã xong",
    error: "Lỗi",
    cancelled: "Đã hủy",
    auto: "Tự động",
    vi: "Tiếng Việt",
    en: "English",
    vietnamese_story: "Truyện Việt",
    modern_life: "Đời sống",
    educational: "Kiến thức",
    minimal_stickman: "Người que",
    fast: "Nháp · nhanh",
    standard: "Tiêu chuẩn",
    fine: "Chất lượng cao",
    woman: "Nữ",
    adult: "Nam",
    elder: "Cao tuổi",
    child: "Trẻ em",
    yard: "Sân nhà",
    garden: "Vườn",
    park: "Công viên",
    classroom: "Lớp học",
    lesson: "Bài giảng",
    walk: "Đi bộ",
    run: "Chạy",
    talk: "Nói",
    wave: "Vẫy tay",
    local: "Local · Quy tắc",
    ollama: "Ollama trên máy",
    hybrid: "Hybrid",
    openai: "AI · OpenAI",
  };
const name = (x) => labels[x] || x || "Không",
  select = (k, opts, value, title = name(k)) =>
    "<label>" +
    title +
    '<select name="' +
    k +
    '">' +
    opts
      .map(
        (x) =>
          '<option value="' +
          esc(x) +
          '" ' +
          (String(x) === String(value) ? "selected" : "") +
          ">" +
          esc(name(x)) +
          "</option>",
      )
      .join("") +
    "</select></label>";
const input = (k, v, title, type = "text", attrs = "") =>
  "<label>" +
  title +
  '<input name="' +
  k +
  '" type="' +
  type +
  '" value="' +
  esc(v) +
  '" ' +
  attrs +
  "></label>";
const check = (k, title, on = false) =>
  '<label><input type="checkbox" name="' +
  k +
  '" ' +
  (on ? "checked" : "") +
  "> " +
  title +
  "</label>";
const button = (id, title, cls = "") =>
  '<button type="button" id="' +
  id +
  '" class="' +
  cls +
  '">' +
  title +
  "</button>";
const on = (id, cb) => {
  if ($("#" + id)) $("#" + id).onclick = cb;
};
const link = (path, label, cls = "") =>
  '<a class="btn ' + cls + '" href="' + path + '">' + label + "</a>";
const base = (id, r) => "/file/" + id + "/" + r + "/";
const val = (k) => $('[name="' + k + '"]').value;
function enginePicker(value) {
  return (
    select(
      "tts",
      config.piper || value === "piper" ? ["piper", "espeak"] : ["espeak"],
      value,
      "Bộ đọc tiếng Việt",
    ) +
    (config.piper
      ? ""
      : "<small>Cài 5 giọng Việt bằng <code>npm.cmd run voices:install</code> rồi tải lại trang.</small>")
  );
}
let preview;
async function listen(btn, options) {
  const title = btn.textContent;
  btn.disabled = true;
  btn.textContent = "Đang tạo giọng…";
  try {
    const r = await fetch("/api/voice", {
      method: "POST",
      headers: {
        ...sessionHeaders(),
        "X-Studio": "1",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(options),
    });
    if (!r.ok)
      throw Error((await r.json()).error || "Không đọc được giọng này.");
    if (preview) {
      preview.pause();
      URL.revokeObjectURL(preview.src);
    }
    const url = URL.createObjectURL(await r.blob());
    preview = new Audio(url);
    preview.onended = () => URL.revokeObjectURL(url);
    await preview.play();
  } finally {
    btn.disabled = false;
    btn.textContent = title;
  }
}
function options() {
  let o = Object.fromEntries(new FormData($("#create")));
  for (let k of ["portrait", "voice", "music", "sfx", "subs"])
    o[k] = $('[name="' + k + '"]').checked;
  for (let k of ["height", "fps", "rate", "seed", "volume", "safeBottom"])
    o[k] = +o[k];
  const raw = $("#create").originalScript;
  if (raw && raw.replace(/\r\n?/g, "\n") === o.script) o.script = raw;
  if (!o.image) delete o.image;
  if (o.preset === "knowledge") o.story = $("#create").storyOptions?.();
  if (o.preset === "knowledge" && $("#create").lexicon)
    o.pronunciation = $("#create").lexicon.read(
      languageOf(o.script, o.language),
      false,
    );
  return o;
}
async function send(data, btn) {
  btn.disabled = true;
  try {
    let j = await api("jobs", data);
    localStorage.removeItem(draftKey);
    location.hash = "job/" + j.id;
  } finally {
    btn.disabled = false;
  }
}
function create() {
  let o = duplicate || JSON.parse(localStorage[draftKey] || "{}");
  if (!o.preset)
    o = {
      ...JSON.parse(localStorage[defaultsKey] || "{}"),
      ...o,
      preset: duplicate ? "dialogue" : "knowledge",
    };
  const seriesFrom = duplicate?.seriesFrom;
  duplicate = null;
  main.innerHTML =
    '<div class="create-bar"><h1>Tạo video mới</h1><div>' +
    button("open-board", "Xem phân cảnh") +
    button("make", "Tạo video", "primary") +
    "</div></div>" +
    (seriesFrom
      ? "<p>Loạt phim giữ ngoại hình nhân vật cùng tên và giọng đọc của dự án gốc.</p>"
      : "") +
    '<div class="grid"><form id="create" class="panel">' +
    input(
      "title",
      o.title,
      "Tên dự án",
      "text",
      'maxlength="100" placeholder="Dùng câu đầu tiên của kịch bản"',
    ) +
    '<br><div class="row between"><strong>Kịch bản</strong><label class="btn">↑ Nhập tệp<input hidden id="file" type="file" accept=".md,.txt,.docx,.json"></label></div><div class="row">' +
    select(
      "sample",
      [
        "Chọn kịch bản mẫu",
        "Một ngày 24 giờ",
        "Alex ở công viên",
        "Lớp học",
        "Ông và An",
        "Một ngày ở làng · V2",
        "Trao sách · V3",
        "Từ vườn đến ao · V3",
        "Hướng chuyển động · V3",
        "Đường đi của kiến",
        "Cầu vồng",
        "Ròng rọc",
        "Nhật thực",
      ],
      "",
      "",
    ) +
    '<small>TXT · MD · DOCX · JSON</small></div><textarea required class="wide" id="script" name="script" maxlength="30000" placeholder="Nhập lời kể và lời thoại. Ví dụ&#10;An bước ra sân.&#10;An: Chào ông ạ!">' +
    esc(o.script) +
    '</textarea><div class="row between"><small id="count"></small><small>Tự lưu trên trình duyệt</small></div></form><section class="panel" id="prefs"><h2>Thiết lập video</h2>' +
    select("preset", ["knowledge", "dialogue"], o.preset, "Chế độ") +
    '<div id="narration"><div class="voice-note"><strong>Quang Huy</strong> · Nam miền Bắc <span class="tag">Piper offline</span><br><small>Đọc nguyên văn, kể cả lời thoại. Nhân vật không nhép theo lời kể.</small></div><div id="voice-primary" class="two"></div><div class="row" id="preview-controls"></div></div><div id="styles"><h2>Phong cách</h2><div class="two">' +
    ["viet_v2", ...C.style.filter((x) => x !== "viet_v2")]
      .map(
        (x, i) =>
          '<label class="tile"><input type="radio" name="style" value="' +
          x +
          '" ' +
          ((o.style || "viet_v2") === x ? "checked" : "") +
          '><img src="/thumb?style=' +
          x +
          "&recipe=" +
          (i || 1) +
          '">' +
          name(x) +
          "</label>",
      )
      .join("") +
    '</div></div><div class="two">' +
    select(
      "height",
      [1080, 720, 540],
      o.height || (o.preset === "knowledge" ? 720 : 1080),
      "Độ phân giải (p)",
    ) +
    select("fps", [24, 30], o.fps, "Khung hình / giây") +
    select("language", ["auto", "vi", "en"], o.language, "Ngôn ngữ") +
    select(
      "quality",
      ["fast", "standard", "fine"],
      o.quality || "standard",
      "Chế độ dựng",
    ) +
    '</div><div class="row">' +
    check("portrait", "Dọc 9:16", o.portrait) +
    check("voice", "Giọng đọc", o.voice !== false) +
    check("subs", "Phụ đề", o.subs !== false) +
    check("music", "Nhạc", o.music) +
    check("sfx", "Hiệu ứng", o.sfx !== false) +
    "</div>" +
    enginePicker(o.tts || (config.piper ? "piper" : "espeak")) +
    '<details id="advanced"><summary>Giọng kể và hình ảnh</summary><div class="two">' +
    select("narrator", C.voice, o.narrator, "Giọng kể") +
    input(
      "volume",
      o.volume || 100,
      "Âm lượng (%)",
      "number",
      'min="20" max="120"',
    ) +
    select(
      "pacing",
      ["calm", "normal", "brisk"],
      o.pacing || "normal",
      "Nhịp hình",
    ) +
    input(
      "rate",
      o.rate ||
        (o.preset === "knowledge" ? (o.language === "en" ? 152 : 129) : 155),
      "Tốc độ đọc",
      "number",
      'min="100" max="240"',
    ) +
    input(
      "safeBottom",
      o.safeBottom || 0,
      "Lề dưới bổ sung cho sơ đồ (%)",
      "number",
      'min="0" max="12"',
    ) +
    input(
      "seed",
      o.seed || 0,
      "Mã tạo nhân vật",
      "number",
      'min="0" max="9999"',
    ) +
    select("image", ["", ...config.images], o.image, "Ảnh minh họa") +
    "</div>" +
    button("test", "Nghe thử") +
    button("saveVoice", "Lưu mặc định") +
    '</details><div id="provider">' +
    select(
      "mode",
      ["local", "ollama", ...(enabled ? ["hybrid", "openai"] : [])],
      "local",
      "Phân cảnh",
    ) +
    '<div id="cost"></div><small><a href="#settings">Quyền API và chẩn đoán →</a></small></div></section></div>';
  let form = $("#create"),
    prefs = $("#prefs");
  for (let e of prefs.querySelectorAll("input,select"))
    if (!e.closest("#provider")) e.setAttribute("form", "create");
  form.originalScript = o.script;
  const script = $("#script");
  if (o.script) script.value = o.script;
  mountStory(form, script, o, api);
  const source = document.createElement("details");
  source.id = "source-preview";
  source.innerHTML =
    '<summary>Đối chiếu lời đọc</summary><small>Vị trí ký tự tính từ 0 trong văn bản gốc. Máy giữ câu mở đầu và câu hỏi. Dòng tiêu đề Markdown và khối mã có dấu phân cách sẽ không được đọc.</small><div id="source-lines"></div>';
  form.append(source);
  form.lexicon = mountLexicon(form, o, languageOf);
  function showSource() {
    if (!source.open || source.hidden) return;
    const data = options();
    try {
      const parts = narration(
        data.script,
        languageOf(data.script, data.language),
        data.pronunciation,
      );
      const skipped = voiceSource(data.script).notes;
      $("#source-lines").innerHTML =
        (skipped.length
          ? '<p class="warn">Không đọc ' +
            skipped.length +
            " dòng chỉ dẫn</p>" +
            skipped
              .map(
                (n) =>
                  "<small>" +
                  n.sourceStart +
                  "–" +
                  n.sourceEnd +
                  " · " +
                  esc(n.text) +
                  "</small><br>",
              )
              .join("")
          : "") +
          parts
            .map(
              (s, i) =>
                "<article><small>Đoạn " +
                (i + 1) +
                " · " +
                s.sourceStart +
                "–" +
                s.sourceEnd +
                "</small><p>" +
                esc(s.text) +
                "</p><strong>" +
                esc(s.spoken) +
                "</strong></article>",
            )
            .join("") || "<p>Nhập lời thuyết minh để xem trước.</p>";
    } catch (e) {
      $("#source-lines").textContent = e.message;
    }
  }
  source.ontoggle = showSource;
  function draft() {
    let o = options();
    delete o.sample;
    localStorage[draftKey] = JSON.stringify({
      ...o,
      lexicons: form.lexicon.snapshot(),
    });
    $("#count").textContent =
      (o.script.trim().match(/\S+/gu) || []).length +
      " từ · " +
      o.script.length +
      " / 30.000 ký tự";
    showSource();
  }
  const field = (k) => $("[name=" + k + "]").closest("label");
  const more = document.createElement("div");
  more.className = "two";
  $("#advanced").append(more);
  const engine = $("#provider");
  const currentVoice = () =>
    config.narrators?.find(
      (n) => n.language === languageOf(script.value, val("language")),
    );
  const languageField = field("language"),
    languageHome = languageField.parentElement;
  const language = $("[name=language]");
  const legacy = !config.knowledgeVersion && config.examples.length < 8;
  let lastLocale = languageOf(script.value, val("language"));
  function refreshVoice() {
    const k = val("preset") === "knowledge",
      n = currentVoice();
    const ready = n?.installed ?? config.piper;
    if (
      k &&
      n &&
      lastLocale !== n.language &&
      !seriesFrom &&
      val("language") === "auto"
    ) {
      const field = $("[name=rate]");
      if (
        +field.value ===
        config.narrators.find((x) => x.language === lastLocale)?.preset.rate
      )
        field.value = n.preset.rate;
    }
    lastLocale = n?.language;
    const info = sourceLanguage(script.value);
    source.hidden = !k || !narration;
    form.lexicon.panel.hidden = source.hidden;
    for (const el of form.lexicon.fields) el.disabled = source.hidden;
    if (k && n) {
      $("#narration .voice-note").innerHTML =
        "<strong>" +
        esc(n.name) +
        "</strong> · " +
        (n.language === "en" ? "Nam · Anh Mỹ" : "Nam miền Bắc · Tiếng Việt") +
        ' <span class="tag">Piper offline</span><br><small>Dùng kịch bản đúng ngôn ngữ đã chọn. Nhân vật không nhép theo lời kể.</small>' +
        (info.mixed
          ? '<p class="warn">Có cả tiếng Việt và tiếng Anh. Một giọng sẽ đọc toàn bộ lời kể.</p>'
          : "") +
        (!ready
          ? '<p class="warn">Chưa cài giọng. Để đồng ý tải mô hình, chạy <code>npm.cmd run voices:install' +
            (n.language === "en" ? ":en" : "") +
            "</code> rồi tải lại trang.</p>"
          : "");
    }
    $("#test").disabled = k && !ready;
    $("#make").disabled = k && (!ready || legacy);
  }
  language.onchange = () => {
    if (val("preset") === "knowledge" && !seriesFrom)
      $("[name=rate]").value = currentVoice()?.preset.rate || 129;
    refreshVoice();
    draft();
  };
  const advancedFields = $("#advanced .two"),
    format = field("height").parentElement,
    checks = field("voice").parentElement;
  function toggle() {
    const k = val("preset") === "knowledge";
    $("#story-tool").hidden = !k;
    $("#styles").hidden = k;
    $("#narration").hidden = !k;
    $("#advanced").open = false;
    $("#advanced summary").textContent = k
      ? "Nâng cao · hình ảnh, âm thanh và phân cảnh"
      : "Giọng kể và hình ảnh";
    $("#script").placeholder = k
      ? "Nhập lời thuyết minh hoặc chọn kịch bản mẫu.\nVí dụ, khi trời mưa, giọt nước rơi xuống và đọng trên lá."
      : "Nhập lời kể và lời thoại.\nAn bước ra sân.\nAn: Chào ông ạ!";
    for (const key of ["rate", "volume"])
      (k ? $("#voice-primary") : advancedFields).append(field(key));
    for (const key of ["fps", "quality"])
      (k ? more : format).append(field(key));
    for (const key of ["music", "sfx"]) (k ? more : checks).append(field(key));
    (k ? $("#preview-controls") : $("#advanced")).append(
      $("#test"),
      $("#saveVoice"),
    );
    if (k) $("#advanced").append(engine);
    else $("#advanced").after(engine);
    if (seriesFrom && o.preset === "knowledge") {
      for (const key of ["volume", "rate"])
        $("[name=" + key + "]").readOnly = k;
    }
    (k ? $("#voice-primary") : languageHome).prepend(languageField);
    language.querySelector('[value="auto"]').hidden =
      k && !config.sourceVersion;
    if (k && !config.sourceVersion && val("language") === "auto")
      language.value = "vi";
    for (const field of ["tts", "voice", "narrator", "image"])
      $("[name=" + field + "]").closest("label").hidden = k;
    for (const field of ["volume", "pacing"])
      $("[name=" + field + "]").closest("label").hidden = !k;
    $("#saveVoice").hidden = !k;
    refreshVoice();
    if (legacy && k) {
      $("#narration .voice-note").textContent =
        "Máy chủ này đang chạy bản cũ. Hãy mở máy chủ V3 để dựng video kiến thức.";
    }

    draft();
  }
  $("[name=preset]").onchange = toggle;
  toggle();
  mountStoryboard({ $, api, options, seriesFrom, form, script, name });
  mountVariants({
    draftKey,
    $,
    api,
    options,
    esc,
    listen,
    seriesFrom,
    config,
    languageOf,
  });
  script.addEventListener("input", () => {
    refreshVoice();
  });
  on("saveVoice", () => {
    const {
      rate,
      language,
      volume,
      pacing,
      height,
      fps,
      portrait,
      seed,
      safeBottom,
      subs,
      music,
      sfx,
      quality,
    } = options();
    localStorage[defaultsKey] = JSON.stringify({
      rate,
      language,
      volume,
      pacing,
      height,
      fps,
      portrait,
      seed,
      safeBottom,
      subs,
      music,
      sfx,
      quality,
      lexicons: form.lexicon.snapshot(),
    });
    notify("Đã lưu thiết lập video kiến thức");
  });
  form.oninput = prefs.oninput = draft;
  form.onsubmit = (e) => e.preventDefault();
  draft();
  $("[name=sample]").onchange = (e) => {
    let n = e.target.selectedIndex;
    if (n) {
      if (!config.examples[n - 1])
        return notify(
          "Máy chủ chưa có mẫu này. Chạy lại start.bat sau khi cập nhật.",
        );
      form.originalScript = undefined;
      $("#script").value = config.examples[n - 1];
      script.dispatchEvent(new Event("input", { bubbles: true }));
      $("[name=preset]").value = n <= 5 ? "dialogue" : "knowledge";
      toggle();
      if (n === 5) $("[name=style][value=viet_v2]").checked = true;
      draft();
    }
  };
  $("#file").onchange = async (e) => {
    let f = e.target.files[0];
    if (!f) return;
    if (f.size > 6000000) throw Error("Tệp vượt quá 6 MB.");
    let type = f.name.split(".").pop().toLowerCase();
    if (type === "json") {
      let data = JSON.parse(await f.text());
      if (!data.options?.script) throw Error("Thiếu kịch bản.");
      if (
        data.board?.shots &&
        confirm("Khôi phục phân cảnh và dựng lại tại máy?")
      ) {
        let fields = [
          "action",
          "camera",
          "mood",
          "place",
          "voice",
          "prop",
          "transition",
          "light",
          "extra",
        ];
        let order = data.board.shots.map((s, i) => s.sourceIndex ?? i);
        if (data.options.style === "viet_v2")
          fields.push("view", "diagramMode");
        let edits = data.board.shots.map((s) =>
          Object.fromEntries(fields.map((k) => [k, s[k]])),
        );
        let sorted = [];
        order.forEach((k, i) => {
          if (Number.isInteger(k) && k >= 0 && k < 400) sorted[k] = edits[i];
        });
        await send(
          {
            options: data.options,
            order,
            edits: sorted,
            recipes: data.board.actors,
            roster: data.board.revision
              ? [...data.board.actors, ...(data.board.absent || [])]
              : undefined,
          },
          $("#make"),
        );
        return;
      }
      duplicate = data.options;
      create();
      return;
    }
    form.originalScript = (await api("import?type=" + type, f, true)).script;
    script.value = form.originalScript;
    script.dispatchEvent(new Event("input", { bubbles: true }));
    $("[name=title]").value = f.name.replace(/\.[^.]+$/, "");
    draft();
  };
  on("test", async (event) => {
    const k = val("preset") === "knowledge",
      v = k ? currentVoice()?.voice || "vi-piper-2" : val("narrator"),
      text = (
        k && narration
          ? narration(script.value, currentVoice()?.language)[0]?.text || ""
          : script.value.trim().split(/\n/)[0]
      ).slice(0, 150);
    const en =
      val("language") === "en" ||
      (val("language") === "auto" &&
        text &&
        !/[À-ỹ]/u.test(text.replace(/[^\p{L}]/gu, "")));
    await listen(event.currentTarget, {
      voice: v === "auto" ? (en ? "en-us" : "vi") : v,
      pronunciation: k
        ? form.lexicon.read(currentVoice()?.language)
        : undefined,
      tts: k ? "piper" : val("tts"),
      preset: val("preset"),
      volume: +val("volume"),
      rate: +val("rate"),
      text,
    });
  });

  let quote = null;
  const modeField = $("[name=mode]");
  function resetConsent() {
    quote = null;
    const box = $("[name=allow]");
    if (box) {
      box.checked = false;
      box.disabled = true;
      $("#estimate").textContent = "";
    }
  }
  for (const e of [form, prefs])
    e.addEventListener("input", (event) => {
      if (event.target.name !== "allow") resetConsent();
    });
  language.addEventListener("change", () => {
    modeField.value = "local";
    modeField.onchange();
  });
  function payload() {
    const mode = modeField.value,
      payment = { mode };
    if (mode !== "local") payment.model = val("model");
    if (["hybrid", "openai"].includes(mode)) {
      for (const k of [
        "input",
        "output",
        "inputTokens",
        "budget",
        "max",
        "tokens",
      ])
        payment[k] = +val(k);
      Object.assign(payment, {
        enabled,
        date: val("date"),
        strict: $("[name=strict]").checked,
        allow: $("[name=allow]").checked,
      });
    }
    return { options: options(), seriesFrom, payment };
  }
  modeField.onchange = () => {
    quote = null;
    let mode = modeField.value;
    localStorage[storageKey("plannerMode")] = mode;
    $("#cost").innerHTML =
      mode === "local"
        ? ""
        : input("model", "", "Model") +
          (mode === "ollama"
            ? "<small>127.0.0.1 · cổng 11434</small>"
            : '<p class="warn">' +
              (mode === "hybrid"
                ? "Chỉ gửi các câu khó cần phân tích tới OpenAI."
                : "Gửi lần lượt từng câu tới OpenAI. Video kiến thức gửi kèm câu liền trước và sau.") +
              ' Chi phí tính theo giá bạn nhập, có thể khác hóa đơn.</p><div class="two">' +
              [
                ["input", "", "USD / 1M đầu vào"],
                ["output", "", "USD / 1M đầu ra"],
                ["budget", 0, "Ngân sách USD"],
                ["max", 0, "Số lượt tối đa"],
                ["inputTokens", 8192, "Token vào tối đa / lượt"],
                ["tokens", 512, "Token ra tối đa / lượt"],
              ]
                .map(([k, v, l]) =>
                  input(k, v, l, "number", 'min="0" step="any"'),
                )
                .join("") +
              input("date", "", "Ngày giá", "date") +
              "</div>" +
              check("strict", "Dừng nếu API lỗi hoặc vượt giới hạn") +
              button("quote", "Tính dự trù tại máy") +
              '<p id="estimate" role="status"></p>' +
              check("allow", "Cho phép trả phí riêng lần dựng này"));
    resetConsent();
    on("quote", async () => {
      resetConsent();
      const data = payload();
      const r = await api("provider/estimate", data);
      if (JSON.stringify(data) !== JSON.stringify(payload())) return;
      quote = r.id;
      $("#estimate").textContent =
        r.count +
        " câu cần phân tích · dự trù " +
        r.estimate.toFixed(6) +
        " USD trước khi áp giới hạn · tối đa " +
        data.payment.max +
        " lượt trong ngân sách " +
        data.payment.budget +
        " USD." +
        (r.peak > data.payment.inputTokens
          ? " Có câu vượt giới hạn đầu vào."
          : "");
      $("[name=allow]").disabled = false;
    });
  };
  on("make", async (e) => {
    if (!form.reportValidity()) return;
    const data = payload();
    if (["hybrid", "openai"].includes(data.payment.mode)) {
      if (!quote || !data.payment.allow)
        throw Error("Hãy xem dự trù và cấp quyền cho lần dựng này.");
      data.quote = quote;
      resetConsent();
    }
    await send(data, e.target);
  });
}
async function projects() {
  let list = await api("jobs");
  main.innerHTML =
    '<div class="row between"><h1>Dự án</h1>' +
    link("#production", "Tạo hàng loạt") +
    link("#new", "＋ Tạo video mới", "primary") +
    '</div><div class="row"><input id="search" placeholder="Tìm dự án">' +
    select(
      "status",
      [
        "Tất cả",
        "queued",
        "running",
        "paused",
        "retrying",
        "interrupted",
        "pausing",
        "cancelling",
        "done",
        "cancelled",
        "error",
      ],
      "",
      "",
    ) +
    '</div><div class="cards"></div>';
  function filter() {
    $(".cards").innerHTML =
      list
        .filter(
          (x) =>
            x.title.toLowerCase().includes($("#search").value.toLowerCase()) &&
            (val("status") === "Tất cả" || val("status") === x.status),
        )
        .map(
          (j) =>
            '<a href="#job/' +
            j.id +
            '" class="panel">' +
            (j.last ? '<img src="' + base(j.id, j.last.rev) + '0.jpg">' : "") +
            esc(j.title) +
            "<br><small>" +
            name(j.status) +
            " · " +
            new Date(j.date).toLocaleDateString("vi") +
            (j.last ? " · " + j.last.duration.toFixed(1) + " s" : "") +
            "</small></a>",
        )
        .join("") || "<p>Chưa có dự án phù hợp.</p>";
  }
  $("#search").oninput = $("[name=status]").onchange = filter;
  filter();
}
async function view(id) {
  let path = "jobs/" + id,
    j = await api(path);
  if (location.hash !== "#job/" + id) return;
  let busy = [
      "running",
      "queued",
      "pausing",
      "cancelling",
      "retrying",
      "interrupted",
    ].includes(j.status),
    p = j.progress,
    h = j.history[0],
    url = h ? base(id, h.rev) : "",
    b = j.board;
  let cost = j.usage.reduce((a, x) => a + x.cost, 0);
  main.innerHTML =
    '<div class="row between"><h1>' +
    esc(j.o.title) +
    "</h1>" +
    link("#new", "＋ Video khác") +
    '</div><div class="panel"><div class="row"><strong>' +
    name(j.status) +
    '</strong><span class="tag">Skia · CPU</span><span class="tag">' +
    (j.o.voice
      ? j.o.tts === "piper" && b.lang === "vi"
        ? "Cấu hình · Piper"
        : "Giọng cục bộ"
      : "Tắt giọng") +
    "</span>" +
    button("folder", "Mở thư mục") +
    "</div>" +
    (busy
      ? '<progress max="100" value="' +
        p.percent +
        '"></progress><div class="row between">' +
        esc(p.stage) +
        " " +
        (p.index || 0) +
        " / " +
        b.shots.length +
        " · " +
        p.percent +
        "% " +
        (p.percent && p.elapsed
          ? " · còn khoảng " +
            Math.round((p.elapsed * (100 - p.percent)) / p.percent) +
            " s"
          : "") +
        (["pausing", "cancelling"].includes(j.status)
          ? ""
          : button("pause", "Tạm dừng") + button("cancel", "Hủy")) +
        "</div>"
      : j.status === "paused"
        ? button("resume", "Tiếp tục") + button("cancel", "Hủy")
        : '<div class="row">' +
          button("retry", "Dựng lại") +
          button("revise", "Sửa kịch bản") +
          button("copy", "Nhân bản") +
          button("rename", "Đổi tên") +
          button(
            "clean",
            "Bộ nhớ đệm · " +
              (j.cacheBytes / 1e6).toFixed(1) +
              " MB" +
              (j.cachePinned ? " · đã ghim" : ""),
          ) +
          button("delete", "Xóa dự án", "danger") +
          "</div>") +
    (j.error ? '<p class="warn">' + esc(j.error) + "</p>" : "") +
    (b.warning.length
      ? "<details open><summary>Lưu ý</summary>" +
        esc(b.warning.join(" ")) +
        "</details>"
      : "") +
    (j.usage.length
      ? "<details><summary>API · " +
        j.usage.filter((x) => !x.cache && !x.blocked).length +
        " lượt · ước tính " +
        cost.toFixed(6) +
        " USD · còn " +
        Math.max(0, (j.budget || 0) - cost).toFixed(6) +
        " USD</summary><p>" +
        j.usage.filter((x) => x.cache).length +
        " từ bộ nhớ đệm · " +
        j.usage.reduce((n, x) => n + (x.fallback || 0), 0) +
        " câu dùng quy tắc · token vào / ra đã báo " +
        j.usage.reduce((n, x) => n + (x.input || 0), 0) +
        " / " +
        j.usage.reduce((n, x) => n + (x.output || 0), 0) +
        (j.usage.some((x) => x.pending)
          ? " · còn lượt chưa biết chi phí"
          : "") +
        "</p><pre>" +
        esc(JSON.stringify(j.usage, null, 2)) +
        "</pre></details>"
      : "") +
    '</div><div id="result"></div><div id="board"></div>';
  if (j.group) variantLinks({ $, api, job: j, esc, name, base });
  function result(r) {
    let u = base(id, r.rev);
    $("#result").innerHTML =
      '<div class="panel"><div class="row between"><strong>' +
      r.width +
      " × " +
      r.height +
      " · " +
      r.fps +
      " fps · " +
      r.duration.toFixed(2) +
      " s · AAC · " +
      (r.bytes / 1e6).toFixed(1) +
      " MB</strong><small>Dựng " +
      r.seconds.toFixed(1) +
      " s · dùng lại " +
      r.hits +
      ' cảnh</small></div><video controls preload="metadata" poster="' +
      u +
      '0.jpg" src="' +
      u +
      'film.mp4"></video><div class="row">' +
      [
        ["film.mp4", "Lưu MP4"],
        ["film.srt", "Phụ đề SRT"],
        ...(r.qa?.vtt ? [["film.vtt", "WebVTT"]] : []),
        ["storyboard.json", "Phân cảnh JSON"],
        ["timeline.json", "Timeline"],
        ...(r.qa
          ? [
              ["quality.json", "Báo cáo QA"],
              ["frames.jpg", "Ảnh các cảnh"],
            ]
          : []),
      ]
        .map(
          ([f, l]) =>
            '<a class="btn" download="may-' +
            id.slice(0, 8) +
            "-" +
            (r.qa?.locale || b.lang) +
            "-" +
            (r.width > r.height ? "wide" : "tall") +
            "-r" +
            r.rev +
            "-" +
            f +
            '" href="' +
            u +
            f +
            '">' +
            l +
            "</a>",
        )
        .join("") +
      select(
        "revision",
        j.history.map((x) => x.rev),
        r.rev,
        "Bản dựng",
      ) +
      "</div></div>";
    if (r.qa) {
      const q = r.qa;
      $("#result .panel").insertAdjacentHTML(
        "beforeend",
        '<details id="quality"><summary>Kiểm tra chất lượng · ' +
          q.coverage +
          "% lời gốc · " +
          q.shots +
          " cảnh · " +
          q.beats +
          " nhịp · " +
          q.warnings.length +
          " lưu ý</summary><p>" +
          esc(
            config.narrators?.find((n) => n.voice === q.voice)?.name ||
              "Quang Huy",
          ) +
          " · " +
          esc(q.voice) +
          " · H.264/AAC · Đã giải mã kiểm tra</p><p>Thiếu đoạn " +
          q.missing.length +
          " · Chưa có hình " +
          q.unresolved.length +
          " · Đã sửa " +
          q.fixes.length +
          " · Dùng lại " +
          q.hits +
          " cảnh</p>" +
          (q.visual
            ? "<p>Đối chiếu tự động theo độ dài lời · " +
              q.visual.visualCoverage +
              "% có hình và chủ thể khớp quy tắc · " +
              q.visual.mappedBeats +
              "/" +
              q.visual.beats +
              " nhịp. Cần xem lại " +
              (q.shots - q.visual.mapped) +
              " cảnh.</p><p>" +
              q.audioLevels.lufs +
              " LUFS · " +
              q.audioLevels.truePeakDb +
              " dBTP · lệch tiếng và hình " +
              q.avDeltaMs +
              ' ms</p><a href="' +
              u +
              'evidence.json" download>Đối chiếu từng cảnh</a> ' +
              q.motionSheets
                .map(
                  (path, i) =>
                    '<a target="_blank" href="' +
                    u +
                    esc(path) +
                    '">Khung hình ' +
                    (10 * i + 1) +
                    "–" +
                    Math.min(10 * i + 10, q.shots) +
                    "</a>",
                )
                .join(" · ")
            : "") +
          q.warnings.map((x) => '<p class="warn">' + esc(x) + "</p>").join("") +
          q.fixes
            .map((x) => "<p>Cảnh " + x.shot + " · " + esc(x.issue) + "</p>")
            .join("") +
          '<a href="' +
          u +
          'frames.jpg" target="_blank"><img style="width:100%" loading="lazy" src="' +
          u +
          'frames.jpg"></a></details>',
      );
    }
    if (r.qa?.masterId) {
      const container = document.createElement("details");
      container.className = "panel publication";
      $("#result").append(container);
      attachPublishing({ id, rev: r.rev, container, api, esc, notify }).catch(
        (e) => notify(e.message),
      );
    }
    if (b.revision && !b.preset)
      attachInspector($("#result .panel"), $("#result video"), r, u, name);
    $("[name=revision]").onchange = () =>
      result(j.history.find((x) => x.rev === +val("revision")));
  }
  if (h && !busy) result(h);
  async function action(a, data = {}) {
    await api(path + "/" + a, data);
    if (a === "delete") location.hash = "projects";
    else view(id);
  }
  for (let a of ["folder", "pause", "resume", "cancel", "retry", "delete"])
    on(a, () => {
      if (
        a !== "delete" ||
        confirm(
          "Xóa dự án và tất cả bản xuất trong thư mục dự án này? Thao tác không thể hoàn tác.",
        )
      )
        return a === "folder" ? api(path + "/folder", {}) : action(a);
    });
  on("clean", () => {
    const panel = document.createElement("section");
    panel.className = "panel";
    panel.innerHTML =
      "<h2>Bộ nhớ đệm của dự án</h2><p>Chỉ dọn tệp dựng có thể tạo lại. Video đã xuất, dự án, giọng và lịch sử API được giữ nguyên.</p>" +
      button("pin-cache", j.cachePinned ? "Bỏ ghim" : "Ghim bộ nhớ đệm") +
      (j.cachePinned
        ? "<p>Đã ghim toàn bộ tệp dựng của dự án này.</p>"
        : '<div class="row"><label>Số ngày chưa dùng tối thiểu<input id="cache-days" type="number" min="0" max="3650" value="7"></label><label>Giữ khoảng bao nhiêu MB<input id="cache-mb" type="number" min="0" max="99999" value="0"></label></div><label><input type="checkbox" id="cache-keep" checked> Bảo vệ bộ nhớ đệm của lần dựng gần nhất</label><p>' +
          button("plan-cache", "Xem trước") +
          '</p><div id="cache-result" aria-live="polite"></div>');
    $("#result").replaceChildren(panel);
    on("pin-cache", () => action("cache-pin", { pin: !j.cachePinned }));
    panel.oninput = () => $("#cache-result").replaceChildren();
    on("plan-cache", async () => {
      const opts = {
        days: $("#cache-days").valueAsNumber,
        mb: $("#cache-mb").valueAsNumber,
        keep: $("#cache-keep").checked,
      };
      const { count, bytes, token } = await api(path + "/cache-plan", opts);
      const label =
        "Dọn " + count + " tệp · " + (bytes / 1e6).toFixed(2) + " MB";
      $("#cache-result").innerHTML = count
        ? button("confirm-cache", label, "danger")
        : "Không có tệp phù hợp.";
      on("confirm-cache", () => {
        if (confirm(label + "?")) return action("clean", { ...opts, token });
      });
    });
  });
  on("rename", () => {
    let title = prompt("Tên dự án", j.o.title);
    if (title) return action("rename", { title });
  });
  on("revise", () => {
    let panel = document.createElement("div");
    panel.className = "panel";
    panel.innerHTML =
      '<h2>Sửa kịch bản</h2><p>Phân cảnh sẽ được lập lại bằng quy tắc. Các bản xuất trước vẫn được giữ.</p><textarea class="wide" maxlength="30000"></textarea>' +
      button("saveScript", "Tạo bản dựng mới", "primary");
    panel.querySelector("textarea").value = j.o.script;
    $("#result").replaceChildren(panel);
    on("saveScript", () =>
      action("edit", {
        options: { ...j.o, story: undefined, script: panel.querySelector("textarea").value },
      }),
    );
  });
  on("copy", () => {
    duplicate = { ...j.o, seriesFrom: b.revision ? j.id : undefined };
    location.hash = "new";
  });
  if (j.status === "paused") return;
  if (busy) {
    if (p.fpsMeasured)
      $("#result").innerHTML =
        "<p>" +
        p.fpsMeasured +
        " khung hình/s · dùng lại " +
        p.hits +
        " cảnh</p>";
    if (p.index > 1)
      $("#result").innerHTML +=
        '<img style="max-width:520px" src="/preview/' +
        id +
        "/" +
        (p.index - 2) +
        '">';
    timer = setTimeout(() => view(id), 700);
    return;
  }
  let fields = [
    "place",
    "action",
    "camera",
    "prop",
    "mood",
    "light",
    "voice",
    "transition",
  ];
  if (b.revision) fields.push("view", "diagramMode");
  if (b.preset) fields = ["camera", "mood", "light", "transition", "view"];
  $("#board").innerHTML =
    "<h2>Phân cảnh · " +
    b.shots.length +
    "</h2>" +
    enginePicker(j.o.tts || "espeak") +
    "<details><summary>Nhân vật</summary>" +
    b.actors
      .map((a) =>
        b.revision
          ? '<div class="row actor" data-id="' +
            esc(a.character_id) +
            '"><img style="width:110px" src="/viet/' +
            config.vietIds.indexOf(a.character_id) +
            '/0"><strong>' +
            esc(a.name) +
            "</strong><small>" +
            esc(name(a.character_id)) +
            " · Đã khóa</small>" +
            select("voice_id", C.voice.slice(1), a.voice_id, "Giọng cố định") +
            '<button class="hear" type="button">Nghe thử</button>' +
            "</div>"
          : '<div class="row actor"><img style="width:122px" src="/thumb?role=' +
            a.role +
            "&recipe=" +
            a.recipe +
            '"><strong>' +
            esc(a.name) +
            "</strong>" +
            select(
              "role",
              ["woman", "adult", "child", "elder"],
              a.role,
              "Dáng",
            ) +
            input("recipe", a.recipe, "Mã ngoại hình", "number") +
            "</div>",
      )
      .join("") +
    '</details><section id="shots">' +
    b.shots
      .map(
        (s, i) =>
          '<div class="panel shot" data-i="' +
          i +
          '"><div>' +
          (h && h.rev === j.rev
            ? '<img loading="lazy" src="' +
              url +
              i +
              '.jpg">' +
              (b.preset
                ? '<button type="button" class="refresh-shot" data-index="' +
                  i +
                  '">Dựng lại cảnh này</button>'
                : "")
            : "") +
          '<br><div class="row"><button class="up">↑</button><button class="down">↓</button><small>Cảnh ' +
          (i + 1) +
          "</small></div></div><div><strong>" +
          esc(b.actors.find((x) => x.id === s.speaker)?.name || "Lời kể") +
          "</strong><p>" +
          esc(s.text) +
          (s.beats
            ? "</p><small>" +
              esc(
                "Nguồn " +
                  s.sourceStart +
                  "–" +
                  s.sourceEnd +
                  " · " +
                  name(s.goal) +
                  " · " +
                  s.beats.map((x) => name(x.action)).join(" → "),
              ) +
              "<br>" +
              esc([s.place, ...s.assets].join(" · ")) +
              "</small>" +
              (s.warning ? '<p class="warn">' + esc(s.warning) + "</p>" : "") +
              "<p>"
            : "") +
          '</p><div class="fields">' +
          fields
            .map((k) =>
              select(
                k,
                (b.revision && config.vietCatalog[k]) ||
                  C[k] || ["cut", "fade"],
                s[k],
              ),
            )
            .join("") +
          input("extra", s.extra, "Thêm giây", "number", 'min="0" max="5"') +
          "</div></div></div>",
      )
      .join("") +
    "</section>" +
    button("edit", "Lưu và dựng bản mới", "primary");
  all(".refresh-shot").forEach(
    (btn) =>
      (btn.onclick = async () => {
        btn.disabled = true;
        try {
          await action("refresh", { index: Number(btn.dataset.index) });
        } finally {
          btn.disabled = false;
        }
      }),
  );
  if (b.revision)
    all(".actor").forEach((el, i) => {
      const a = b.actors[i],
        btn = el.querySelector(".hear");
      btn.onclick = () =>
        listen(btn, {
          voice: el.querySelector("select").value,
          tts: val("tts"),
          character: a.character_id,
          pitch: a.voice_pitch,
          rate: j.o.rate,
          text: b.shots.find((s) => s.speaker === a.id)?.text,
        });
    });
  if (!b.revision)
    all(".actor").forEach(
      (el) =>
        (el.oninput = () => {
          el.querySelector("img").src =
            "/thumb?role=" +
            el.querySelector("select").value +
            "&recipe=" +
            Number(el.querySelector("input").value);
        }),
    );
  if (b.preset) {
    for (const e of all('#board [name="tts"],#board [name="voice_id"]'))
      e.closest("label").hidden = true;
    for (const e of all("#board .hear,.shot .up,.shot .down")) e.hidden = true;
  }
  all(".shot").forEach((el) => {
    el.querySelector(".up").onclick = () =>
      el.previousElementSibling?.before(el);
    el.querySelector(".down").onclick = () => el.nextElementSibling?.after(el);
  });
  on("edit", async (e) => {
    let edits = [],
      order = [];
    for (let el of all(".shot")) {
      let i = +el.dataset.i;
      order.push(i);
      edits[i] = Object.fromEntries(
        [...el.querySelectorAll("select,input")].map((x) => [
          x.name,
          x.name === "extra" ? +x.value : x.value,
        ]),
      );
    }
    let recipes = all(".actor").map((el) =>
      b.revision
        ? {
            character_id: el.dataset.id,
            voice_id: el.querySelector("select").value,
          }
        : {
            role: el.querySelector("select").value,
            recipe: +el.querySelector("input").value,
          },
    );
    e.target.disabled = true;
    try {
      await action("edit", { edits, order, recipes, tts: val("tts") });
    } finally {
      e.target.disabled = false;
    }
  });
}
async function settings() {
  main.innerHTML =
    '<h1>Cài đặt</h1><div class="grid"><section class="panel"><h2>Phân cảnh</h2><p>Local chạy ngoại tuyến. Ollama chỉ kết nối máy này.</p>' +
    check("enabled", "Cho phép OpenAI API", enabled) +
    '<p class="warn">Tắt để chặn lượt gọi mới. Lượt đã gửi vẫn có thể tính phí. Mỗi lần tạo video cần cấp quyền riêng. Khóa OPENAI_API_KEY trên máy chủ ' +
    (config.key ? "đã có · ••••••••" : "chưa có.") +
    "</p>" +
    '<label>Khóa phiên · chỉ giữ trong RAM của máy chủ<input id="session-key" type="password" autocomplete="new-password" maxlength="512"></label>' +
    button("replace-key", "Đặt hoặc đổi khóa phiên") +
    button("forget-key", "Xóa khóa phiên") +
    "<small>Thay đổi khóa sẽ tắt quyền API. Nếu có biến môi trường, khóa gốc sẽ được nạp lại khi khởi động máy chủ.</small><p>Lựa chọn lần trước · " +
    esc(name(localStorage[storageKey("plannerMode")] || "local")) +
    "</p>" +
    button("stop", "Chặn mọi lượt API mới") +
    '</section><section class="panel"><h2>Chẩn đoán</h2><pre id="doctor"></pre></section></div>';
  async function toggle(v) {
    enabled = false;
    $("[name=enabled]").checked = false;
    await api(v ? "provider/on" : "off", {});
    enabled = v;
    $("[name=enabled]").checked = v;
    $("#mode").textContent = v ? "● API khả dụng" : "● Local";
  }
  async function changeKey(remove) {
    const field = $("#session-key");
    const key = remove ? null : field.value;
    field.value = "";
    const r = await api("provider/key", { key });
    enabled = false;
    config.key = r.key;
    $("#mode").textContent = "● Local";
    await settings();
  }
  $("[name=enabled]").onchange = (e) => toggle(e.target.checked);
  on("replace-key", () => changeKey(false));
  on("forget-key", () => changeKey(true));
  on("stop", () => toggle(false));
  const diagnostic = await api("doctor");
  const panel = $("#doctor");
  if (!panel) return;
  panel.textContent = JSON.stringify(diagnostic, null, 2);
  const guide = document.createElement("section");
  guide.className = "panel";
  guide.innerHTML =
    "<h2>Mây Studio · " +
    esc(config.version) +
    "</h2><p>" +
    esc(location.origin) +
    " · " +
    esc(diagnostic.freeGB) +
    " GB trống · " +
    esc(diagnostic.encoder?.name || "Kiểm tra FFmpeg") +
    "</p><p>" +
    esc(diagnostic.encoder?.reason || diagnostic.errors.join(" · ")) +
    "</p><p>Quang Huy · " +
    (diagnostic.voicesInstalled.vi
      ? "Đã cài"
      : "Chưa cài · npm.cmd run voices:install") +
    "<br>Bryce · " +
    (diagnostic.voicesInstalled.en
      ? "Đã cài"
      : "Chưa cài · npm.cmd run voices:install:en") +
    "</p><details><summary>Hướng dẫn nhanh</summary><p>Vào Tạo video, nhập TXT hoặc chọn mẫu Ròng rọc. Kiểm tra ngôn ngữ, khung hình và bấm Tạo video. Chọn Local để dùng giọng đã cài mà không gửi lời kể ra ngoài.</p><p>Trong Hàng loạt, chọn nhiều tệp cùng lúc. Khi mở lại bằng start.bat, các bản đang làm sẽ tiếp tục sau khi kiểm tra. Vào Dự án để thử lại, mở thư mục kết quả hoặc xem trước khi dọn bộ nhớ đệm.</p></details>";
  if (config.instance) {
    guide.innerHTML +=
      '<div class="row"><small>Kho ' +
      esc(config.workspace.slice(0, 8)) +
      " · Đóng tab vẫn tiếp tục dựng.</small>" +
      button("close-studio", "Đóng Mây Studio") +
      (localStorage.draft || localStorage.knowledgeDefaults
        ? button("restore-legacy", "Nhập bản nháp và thiết lập 8.0")
        : "") +
      '</div><p id="close-status" role="status" hidden></p>';
  }
  panel.closest(".grid").before(guide);
  on("restore-legacy", () => {
    if (
      !confirm(
        "Chép bản nháp và thiết lập 8.0 trên trình duyệt này vào kho hiện tại? Các mục cùng tên sẽ bị thay thế.",
      )
    )
      return;
    for (const key of ["draft", "knowledgeDefaults"])
      if (localStorage[key]) localStorage[storageKey(key)] = localStorage[key];
    location.hash = "new";
  });
  on("close-studio", async (e) => {
    if (
      !confirm(
        "Đóng máy chủ Mây Studio cho tất cả các tab? Các dự án đã lưu được giữ lại.",
      )
    )
      return;
    const btn = e.currentTarget,
      status = $("#close-status");
    btn.disabled = true;
    try {
      await api("studio/shutdown", {});
      clearTimeout(timer);
      window.onhashchange = null;
      preview?.pause();
      $("header").hidden = true;
      $("aside").hidden = true;
      main.innerHTML =
        '<section class="panel" role="status"><h1>Đã đóng Mây Studio</h1><p>Bạn có thể đóng tab này. Chạy lại start.bat để mở kho dự án.</p></section>';
    } catch (err) {
      status.hidden = false;
      status.textContent = err.message;
      btn.disabled = false;
    }
  });
}
async function library() {
  const { items } = await api("library");
  if (location.hash !== "#assets") return;
  const groups = [...new Set(items.map((x) => x.group))];
  main.innerHTML =
    '<div class="row between"><h1>Thư viện · Việt 2D và hình kiến thức</h1>' +
    button("original", "Thư viện cũ và ảnh nhập") +
    '</div><div class="row">' +
    select("kind", groups, groups[0], "") +
    '<input id="search" placeholder="Tên hoặc từ khóa"><small id="summary"></small></div><div class="cards viet"></div>';
  on("original", originalLibrary);
  const fold = (s) =>
    s.normalize("NFD").toLowerCase().replace(/\p{M}/gu, "").replace(/đ/g, "d");
  function show() {
    const group = val("kind"),
      query = fold($("#search").value.trim());
    const subset = items.filter(
      (x) =>
        x.group === group &&
        fold([x.id, x.label, x.detail, x.aliases].join(" ")).includes(query),
    );
    $("#summary").textContent = subset.length + " mục";
    $(".cards").innerHTML = subset
      .map((x) => {
        const views =
          x.group === "Bối cảnh"
            ? ["16:9", "9:16"]
            : ["Trước", "Nghiêng", "Sau"];
        return (
          '<div class="panel"><img loading="lazy" alt="' +
          esc(x.label) +
          '" src="/viet/' +
          items.indexOf(x) +
          '/0"><strong>' +
          esc(x.label) +
          "</strong><br><small>" +
          esc(x.id) +
          "<br>" +
          esc(x.detail) +
          "</small>" +
          (x.files.length > 1
            ? '<div class="row">' +
              x.files
                .map(
                  (f, i) =>
                    '<button data-view="' + i + '">' + views[i] + "</button>",
                )
                .join("") +
              "</div>"
            : "") +
          "</div>"
        );
      })
      .join("");
    all("[data-view]").forEach(
      (el) =>
        (el.onclick = () => {
          const image = el.closest(".panel").querySelector("img");
          image.src = image.src.slice(0, -1) + el.dataset.view;
        }),
    );
  }
  $("#search").oninput = $("[name=kind]").onchange = show;
  show();
}
function originalLibrary() {
  main.innerHTML =
    '<div class="row between"><h1>Thư viện cũ</h1>' +
    button("viet", "Việt 2D V2") +
    '</div><div class="row">' +
    select(
      "kind",
      ["Nhân vật", "Bối cảnh", "Đạo cụ", "Hành động", "Âm thanh", "Ảnh nhập"],
      "",
      "",
    ) +
    '<input id="search" placeholder="Tìm theo tên"><label class="btn">Nhập PNG / ZIP<input hidden type="file" id="pack" accept=".png,.zip"></label></div><p class="muted">Rig và âm thanh nguyên bản · Biểu tượng hệ thống Segoe UI Emoji · Ảnh nhập là lớp tĩnh</p><div class="cards"></div>';
  on("viet", library);
  function update() {
    clearInterval(timer);
    let k = $("[name=kind]").selectedIndex,
      arr = [
        Array.from(
          { length: 16 },
          (_, i) => ["adult", "child", "woman", "elder"][i % 4] + " " + (i + 1),
        ),
        C.place,
        C.prop.slice(1),
        C.action,
        config.effects,
        config.images,
      ][k];
    $(".cards").innerHTML = arr
      .filter((x) =>
        name(x).toLowerCase().includes($("#search").value.toLowerCase()),
      )
      .map(
        (x) =>
          '<div class="panel">' +
          (k === 4
            ? '<button data-sound="' + x + '">▶</button> '
            : k === 5
              ? '<img src="/image/' + x + '">'
              : '<img loading="lazy" data-x="' +
                x +
                '" src="/thumb?' +
                (k === 0
                  ? "role=" + x.split(" ")[0] + "&recipe=" + x.split(" ")[1]
                  : ["", "place", "prop", "action"][k] +
                    "=" +
                    encodeURIComponent(x)) +
                '">') +
          esc(name(x)) +
          (k === 3 ? ' <button data-act="' + x + '">▶</button>' : "") +
          "</div>",
      )
      .join("");
    all("[data-sound]").forEach(
      (el) =>
        (el.onclick = () =>
          new Audio("/api/effect/" + el.dataset.sound).play()),
    );
    all("[data-act]").forEach(
      (el) =>
        (el.onclick = () => {
          clearInterval(timer);
          let n = 0;
          timer = setInterval(() => {
            el.parentElement.querySelector("img").src =
              "/thumb?action=" + el.dataset.act + "&frame=" + n++;
            if (n === 24) clearInterval(timer);
          }, 95);
        }),
    );
  }
  $("#search").oninput = $("[name=kind]").onchange = update;
  update();
  $("#pack").onchange = async (e) => {
    let f = e.target.files[0];
    if (!f) return;
    await api("import?type=" + f.name.split(".").pop().toLowerCase(), f, true);
    config = await api("config");
    $("[name=kind]").selectedIndex = 5;
    update();
  };
}
function route() {
  clearTimeout(timer);
  let [page, id] = location.hash.slice(1).split("/");
  page = page || "new";
  all("nav a").forEach((a) =>
    a.classList.toggle("active", a.hash === "#" + page),
  );
  scrollTo(0, 0);
  if (page === "job" && /^[a-f0-9-]{36}$/.test(id)) return view(id);
  if (page === "production")
    return production({ $, api, esc, name, main, notify, languageOf, id });
  if (page === "assets") return library();
  if (page === "projects") return projects();
  if (page === "settings") return settings();
  create();
}
window.onhashchange = route;
route();
