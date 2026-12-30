import { addFile, manifest, exportManifest } from "./manifest.js";
const title = (r) => r.titleVi || r.titleEn || "Chưa đặt tên";
const available = (r) =>
  [r.vi.trim() ? "VI" : "", r.en.trim() ? "EN" : ""]
    .filter(Boolean)
    .join(" · ") || "Chờ nội dung";
const states = {
  waiting: "Chờ nội dung",
  invalid: "Cần sửa",
  ready: "Sẵn sàng",
  duplicate: "Đã có",
  missing: "Thiếu dự án",
};
async function monitor({ $, main, esc, api, name, notify, id }) {
  const url = "production/batches/" + id;
  main.innerHTML =
    '<section class="production"><div class="row between"><h1>Tiến độ lô</h1><a href="#production">Danh sách tập</a></div><section class="panel"><div id="totals"></div><div class="row"><button data-act="pause">Tạm dừng lô</button><button data-act="resume">Tiếp tục lô</button><button data-act="retry">Thử lại tập lỗi</button><button data-act="cancel">Hủy lô</button><a href="/api/' +
    url +
    '?download=1" download>Báo cáo JSON</a></div></section><div class="panel" id="items"></div></section>';
  let timer,
    n = 0;
  function tools(r) {
    if (!r.job || r.status === "missing") return "";
    const actions = {
      queued: ["first", "pause", "cancel"],
      running: ["pause", "cancel"],
      paused: ["resume", "cancel"],
      retrying: ["pause", "cancel"],
      error: ["retry"],
      cancelled: ["retry"],
    };
    const labels = {
      first: "Đưa lên đầu",
      pause: "Tạm dừng",
      cancel: "Hủy",
      resume: "Tiếp tục",
      retry: "Thử lại",
    };
    const buttons =
      r.duplicate === r.job
        ? ""
        : (actions[r.status] || [])
            .map(
              (a) =>
                '<button data-act="' +
                a +
                '" data-id="' +
                r.job +
                '">' +
                labels[a] +
                "</button>",
            )
            .join("");
    const file = esc(
      [r.series, r.id, r.variant, "r" + r.rev]
        .join("-")
        .replace(/[^\p{L}\p{N}_-]/gu, "_"),
    );
    return (
      '<a href="#job/' +
      r.job +
      '">Dự án</a>' +
      buttons +
      (r.output
        ? '<a download="' +
          file +
          '.mp4" href="' +
          r.output.movie +
          '">MP4</a><a download="' +
          file +
          '.srt" href="' +
          r.output.subtitles +
          '">SRT</a><a download href="' +
          r.output.report +
          '">QA</a>'
        : "")
    );
  }
  const here = () => location.hash === "#production/" + id;
  async function update() {
    if (!here()) return;
    clearTimeout(timer);
    const current = ++n,
      d = await api(url);
    if (current !== n || !here()) return;
    $("#totals").innerHTML =
      "<h2>" +
      d.done +
      " / " +
      d.total +
      " phiên bản đã xuất</h2><p>" +
      d.active +
      " đang xử lý hoặc xếp hàng · " +
      d.waiting +
      " chờ nội dung · " +
      d.errors +
      " lỗi · " +
      d.warnings +
      " lưu ý</p><p>" +
      d.seconds +
      " giây dựng · " +
      d.hits +
      " cảnh dùng lại · " +
      d.calls +
      " lượt API</p>";
    $("#items").innerHTML = d.items
      .map(
        (r) =>
          "<article><div><strong>" +
          esc(r.id + " · " + title(r)) +
          "</strong><small>" +
          esc(r.series + " · " + (r.variant || "")) +
          (r.duplicate === r.job && r.job ? " · Đã có" : "") +
          "</small></div><div><b>" +
          esc(states[r.status] || name(r.status)) +
          "</b>" +
          (r.position ? " · thứ " + r.position : "") +
          (r.warnings ? " · " + r.warnings + " lưu ý" : "") +
          (r.status === "running"
            ? '<progress max="100" value="' +
              r.percent +
              '"></progress><small>' +
              esc(r.stage) +
              " · " +
              (r.index || 0) +
              "/" +
              r.shots +
              (r.eta ? " · khoảng " + r.eta + " s nữa" : "") +
              "</small>"
            : "") +
          (r.error ? '<p class="warn">' + esc(r.error) + "</p>" : "") +
          '</div><div class="job-tools">' +
          tools(r) +
          "</div></article>",
      )
      .join("");
    if (d.active) timer = setTimeout(update, 1100);
  }
  $(".production").onclick = async (e) => {
    const b = e.target.closest("button[data-act]");
    if (!b) return;
    b.disabled = true;
    try {
      const result = await api(url, {
        action: b.dataset.act,
        id: b.dataset.id,
      });
      if (!result.changed.length) notify("Không có tập cần đổi trạng thái.");
      await update();
    } finally {
      b.disabled = false;
    }
  };
  await update();
}
export async function production(deps) {
  const { $, api, main, esc, languageOf, notify, id } = deps;
  if (id && /^[a-f0-9-]{36}$/.test(id)) return monitor(deps);
  const state = await api("production");
  if (location.hash !== "#production") return;
  let rows = state.rows,
    p = state.preset,
    current;
  const select = (key, text, options) =>
    "<label>" +
    text +
    '<select name="' +
    key +
    '">' +
    Object.entries(options)
      .map(([k, v]) => '<option value="' + k + '">' + v + "</option>")
      .join("") +
    "</select></label>";
  const numeric = (key, title, min, max) =>
    "<label>" +
    title +
    '<input name="' +
    key +
    '" type="number" min="' +
    min +
    '" max="' +
    max +
    '" required></label>';
  main.innerHTML =
    '<section class="production"><div class="row between"><h1>Tạo hàng loạt</h1><span class="tag">Local · 1 video mỗi lượt</span></div>' +
    '<section class="panel"><div class="row"><label class="btn">Nhập nhiều kịch bản<input hidden id="batch-files" type="file" multiple accept=".txt,.md,.docx"></label><label class="btn">Nhập danh sách<input hidden type="file" id="batch-list" accept=".csv,.json"></label><button id="add-row">Thêm tập</button><button id="download-list">Xuất danh sách</button></div><small>Ghép hai bản bằng tên 001.vi.txt và 001.en.txt. Nhập CSV hoặc JSON để mở danh sách khác. Tập chỉ có tiêu đề sẽ chờ nội dung.</small><p id="file-errors" hidden class="warn"></p></section>' +
    '<div class="grid"><section class="panel"><div class="row between"><b id="counts"></b><input id="find-topic" placeholder="Tìm mã, loạt, tên tập"></div><div id="episodes"></div><div id="edit-episode"></div></section>' +
    '<section class="panel"><h2>Thiết lập loạt phim</h2><label>Dùng lại cấu hình<select id="series-preset"><option value="">Bản hiện tại</option>' +
    state.profiles
      .map(
        (a, i) =>
          '<option value="' +
          i +
          '">' +
          esc(a.preset.name) +
          " · " +
          a.version.slice(0, 7) +
          "</option>",
      )
      .join("") +
    "</select></label>" +
    '<form id="series-options"><label>Tên cấu hình<input name="name" maxlength="100"></label><div class="two">' +
    '<label><input name="autoStory" type="checkbox"> Viết lời từ tiêu đề và tư liệu</label><label><input name="storyLocal" type="checkbox"> Tìm trong data/story-sources</label><label>Thời lượng kể (giây)<input name="storySeconds" type="number" min="90" max="300" value="96"></label><small>Khi bật, chọn một ngôn ngữ mỗi lô. Dùng ô kịch bản làm tư liệu hoặc để trống với chủ đề trong thư viện.</small>' +
    select("languages", "Ngôn ngữ", {
      auto: "Theo kịch bản",
      vi: "Tiếng Việt",
      en: "Tiếng Anh",
      both: "Việt và Anh",
    }) +
    select("aspects", "Tỷ lệ", {
      wide: "Ngang 16:9",
      tall: "Dọc 9:16",
      "wide,tall": "Cả hai",
    }) +
    select("height", "Độ phân giải", {
      540: "540p",
      720: "720p",
      1080: "1080p",
    }) +
    select("quality", "Chất lượng", {
      fast: "Nháp",
      standard: "Tiêu chuẩn",
      fine: "Cao",
    }) +
    '</div><details><summary>Giọng, phụ đề và âm thanh</summary><div class="two">' +
    numeric("rate", "Quang Huy", 100, 240) +
    numeric("englishRate", "Bryce", 100, 240) +
    numeric("volume", "Âm lượng", 20, 120) +
    select("pacing", "Nhịp", { normal: "Vừa", calm: "Chậm", brisk: "Nhanh" }) +
    '</div><label>Thời lượng mong muốn · ghi chú<input name="durationNote"></label><label><input name="subs" type="checkbox"> Phụ đề trên hình</label><label><input name="music" type="checkbox"> Nhạc nền</label><label><input name="sfx" type="checkbox"> Hiệu ứng</label></details></form>' +
    '<p><small>Giữ nhân vật theo mã loạt. Lưu thiết lập mới tạo phiên bản riêng. Các video đang dựng giữ nguyên cấu hình.</small></p><label><input type="checkbox" id="batch-paused"> Tạm dừng sau khi xếp hàng</label><label><input type="checkbox" id="batch-repeat"> Dựng thêm bản mới nếu trùng</label><br><div class="row"><button id="batch-save">Lưu danh sách</button><button id="batch-preview">Kiểm tra</button></div><button class="primary wide" id="batch-start">Tạo tất cả</button><div id="batch-report" aria-live="polite"></div></section></div>' +
    '<section class="panel"><h2>Lịch sử lô</h2><div class="row">' +
    state.batches
      .map(
        (x) =>
          '<a class="btn" href="#production/' +
          x.id +
          '">' +
          new Date(x.created).toLocaleString("vi-VN") +
          "</a>",
      )
      .join("") +
    "</div></section></section>";
  const form = $("#series-options");
  form.onsubmit = (e) => e.preventDefault();
  const apply = () => {
    for (const f of form.elements)
      if (f.name) {
        if (f.type === "checkbox") f.checked = p[f.name];
        else f.value = p[f.name] ?? (f.name === "storySeconds" ? 96 : "");
      }
  };
  apply();
  $("#series-preset").onchange = (e) => {
    p = structuredClone(
      e.target.value ? state.profiles[+e.target.value].preset : state.preset,
    );
    apply();
  };
  function payload() {
    const preset = { ...p };
    for (const f of form.elements)
      if (f.name)
        preset[f.name] =
          f.type === "checkbox"
            ? f.checked
            : f.name === "aspects"
              ? f.value.split(",")
              : [
                    "height",
                    "rate",
                    "englishRate",
                    "volume",
                    "storySeconds",
                  ].includes(f.name)
                ? +f.value
                : f.value;
    if (!preset.autoStory) {
      delete preset.autoStory;
      delete preset.storySeconds;
      delete preset.storyLocal;
    }
    return {
      rows,
      preset,
      paused: $("#batch-paused").checked,
      repeat: $("#batch-repeat").checked,
    };
  }
  function list() {
    const filter = $("#find-topic").value.trim().toLowerCase();
    $("#counts").textContent =
      rows.length +
      " tập · " +
      rows.filter((r) => r.vi.trim() || r.en.trim()).length +
      " có nội dung";
    $("#episodes").innerHTML =
      rows
        .map((r, i) =>
          [r.id, r.series, r.titleVi, r.titleEn]
            .join(" ")
            .toLowerCase()
            .includes(filter)
            ? '<button data-row="' +
              i +
              '" aria-pressed="' +
              (r === current) +
              '"><span>' +
              esc(r.id + " · " + title(r)) +
              "</span><small>" +
              esc(available(r)) +
              "</small></button>"
            : "",
        )
        .join("") || "<p>Chưa có tập phù hợp.</p>";
    $("#batch-report").replaceChildren();
  }
  function edit(r) {
    current = r;
    list();
    const box = $("#edit-episode");
    if (!r) {
      box.replaceChildren();
      return;
    }
    box.innerHTML =
      "<h3>Tập " +
      esc(r.id) +
      "</h3>" +
      [
        ["series", "Mã loạt"],
        ["titleVi", "Tiêu đề Việt"],
        ["titleEn", "Tiêu đề Anh"],
        ["notes", "Ghi chú"],
      ]
        .map(
          ([k, l]) =>
            "<label>" +
            l +
            '<input data-key="' +
            k +
            '" value="' +
            esc(r[k]) +
            '"></label>',
        )
        .join("") +
      ["vi", "en"]
        .map(
          (lang) =>
            "<label>Kịch bản " +
            lang.toUpperCase() +
            '<textarea class="wide" data-key="' +
            lang +
            '" maxlength="30000">' +
            esc(r[lang]) +
            "</textarea></label>",
        )
        .join("") +
      "<small>" +
      (r.targets?.length
        ? "Theo danh sách · " + esc(r.targets.join(", "))
        : "Theo thiết lập loạt phim") +
      "</small>";
    box.oninput = (e) => {
      r[e.target.dataset.key] = e.target.value;
      list();
    };
  }
  $("#find-topic").oninput = list;
  $("#episodes").onclick = (e) => {
    const el = e.target.closest("[data-row]");
    if (el) edit(rows[+el.dataset.row]);
  };
  $("#add-row").onclick = () => {
    if (rows.length >= 150) return notify("Danh sách đã có 150 tập.");
    let i = 1;
    while (rows.some((r) => +r.id === i)) i++;
    const r = {
      id: String(i).padStart(3, "0"),
      series: "01",
      vi: "",
      en: "",
      titleVi: "",
      titleEn: "",
      notes: "",
    };
    rows.push(r);
    $("#find-topic").value = "";
    edit(r);
    $("#edit-episode input").focus();
  };
  $("#download-list").onclick = () => {
    const a = document.createElement("a");
    a.download = "may-studio.json";
    a.href = URL.createObjectURL(
      new Blob([exportManifest(rows)], { type: "application/json" }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  };
  $("#batch-list").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 30000000) throw Error("Danh sách quá lớn.");
    const next = manifest(
      new TextDecoder("utf8", { fatal: true }).decode(await f.arrayBuffer()),
      f.name.split(".").at(-1).toLowerCase(),
    );
    if (
      rows.some((r) => r.vi || r.en) &&
      !confirm("Mở danh sách khác và thay nội dung chưa lưu trên màn hình?")
    )
      return;
    rows = next;
    edit(rows[0]);
  };
  $("#batch-files").onchange = async (e) => {
    const failures = [];
    const files = [...e.target.files];
    if (files.length > 300) throw Error("Chọn tối đa 300 tệp.");
    $("#batch-start").disabled = true;
    let first;
    try {
      for (const file of files) {
        try {
          const type = file.name.split(".").at(-1).toLowerCase();
          if (!["txt", "md", "docx"].includes(type) || file.size > 6000000)
            throw Error("Chỉ nhận TXT, MD hoặc DOCX tối đa 6 MB.");
          const { script } = await api("import?type=" + type, file, true);
          const r = addFile(
            rows,
            file.name,
            script,
            languageOf(script, "auto"),
          );
          first ??= r;
        } catch (e) {
          failures.push(file.name + " · " + e.message);
        }
      }
      edit(first || current);
      $("#file-errors").hidden = !failures.length;
      $("#file-errors").textContent = failures.join(" · ");
    } finally {
      e.target.value = "";
      $("#batch-start").disabled = false;
    }
  };
  for (const [btn, path] of [
    ["batch-preview", "preview"],
    ["batch-start", "create"],
    ["batch-save", "save"],
  ])
    $("#" + btn).onclick = async (e) => {
      if (!form.reportValidity()) return;
      if (!rows.length) throw Error("Thêm tập hoặc nhập kịch bản trước.");
      const button = e.currentTarget;
      button.disabled = true;
      try {
        const data = await api("production/" + path, payload());
        if (path === "save") {
          notify("Đã lưu cấu hình " + data.version);
          return;
        }
        if (path === "create") {
          location.hash = "production/" + data.batch.id;
          return;
        }
        $("#batch-report").innerHTML =
          "<h3>" +
          data.count +
          " phiên bản mới</h3>" +
          data.batch.episodes
            .flatMap((r) =>
              r.variants.map(
                (v) =>
                  "<p>" +
                  esc(
                    r.id +
                      " · " +
                      v.variant +
                      " · " +
                      (states[v.status] || "") +
                      " " +
                      (v.error || "") +
                      (v.warnings ? " · " + v.warnings + " lưu ý" : ""),
                  ) +
                  "</p>",
              ),
            )
            .join("");
      } finally {
        button.disabled = false;
      }
    };
  edit(rows[0]);
}
