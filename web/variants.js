// Optional English script and aspect variants for a single episode.
export function mountVariants({
  $,
  draftKey,
  api,
  options,
  esc,
  listen,
  seriesFrom,
  config,
  languageOf,
}) {
  const parent = $("#create"),
    details = document.createElement("details");
  details.id = "variants";
  details.innerHTML = `<summary>Xuất nhiều phiên bản</summary>
 <p>Giữ chung nhân vật và hành động. Đánh dấu các bản muốn xuất từ kịch bản tiếng Việt ở trên.</p>
 <div class="two">
 ${["vi-wide", "vi-tall", "en-wide", "en-tall"].map((key, i) => '<label><input type="checkbox" value="' + key + '" ' + (i === 0 ? "checked" : "") + "> " + (i < 2 ? "Tiếng Việt" : "Tiếng Anh") + (i % 2 ? " · 9:16" : " · 16:9") + "</label>").join("")}
 </div>
 <section id="peer" hidden>
 <div class="row between"><strong>Bản dịch tiếng Anh</strong>
 <label class="btn">Nhập bản Anh<input type="file" id="peer-file" hidden accept=".txt,.md,.docx"></label></div>
 <textarea class="wide" maxlength="30000" id="english" placeholder="Dán bản dịch có sẵn. Giữ các đoạn văn tương ứng."></textarea>
 <small>Để tự căn cảnh, thêm dấu | giữa các cảnh tiếng Anh. Dấu này không dùng làm lời đọc.</small>
 <div class="row"><label>Tốc độ · Bryce<input id="en-rate" type="number" min="100" max="240" value="152"></label>
 <button type="button" id="en-sample">Nghe giọng Anh</button></div>
 <p id="en-missing" class="warn" hidden>Chưa cài Bryce. Nếu đồng ý tải giọng, chạy npm.cmd run voices:install:en rồi tải lại.</p>
 </section>
 <div class="row"><button type="button" id="review-variants">Xem đối chiếu</button><button class="primary" type="button" id="create-variants">Tạo các phiên bản</button></div>
 <div id="mapping" aria-live="polite"></div>`;
  parent.append(details);
  const targets = () =>
    Array.from(details.querySelectorAll("input:checked")).map((x) => x.value);
  const ready = config.narrators?.find((n) => n.language === "en")?.installed;
  function refresh() {
    const en = targets().some((x) => x.startsWith("en"));
    $("#peer").hidden = !en;
    $("#en-missing").hidden = !!ready;
    $("#en-sample").disabled = !ready;
    $("#create-variants").disabled = !targets().length || (en && !ready);
    $("#mapping").replaceChildren();
  }
  function body() {
    const opts = options();
    parent.lexicon.read("vi");
    if (!opts.script.trim()) throw Error("Nhập kịch bản gốc tiếng Việt.");
    if (!targets().length) throw Error("Chọn ít nhất một phiên bản.");
    if ($("[name=mode]").value !== "local")
      throw Error("Chọn Local để xuất nhiều phiên bản.");
    const text = $("#english").value,
      alignment = Array.from(text.matchAll(/\|/gu), (m) => m.index + 1);
    return {
      options: { ...opts, language: languageOf(opts.script, opts.language) },
      seriesFrom,
      targets: targets(),
      translation: text.replaceAll("|", " "),
      alignment: alignment.length ? alignment : undefined,
      englishRate: +$("#en-rate").value,
      englishPronunciation: parent.lexicon.read("en"),
    };
  }
  details.addEventListener("input", refresh);
  $("#script").addEventListener("input", refresh);
  $("#peer-file").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const type = f.name.split(".").at(-1).toLowerCase();
    if (!["md", "txt", "docx"].includes(type))
      throw Error("Chọn tệp TXT, MD hoặc DOCX.");
    $("#english").value = (await api("import?type=" + type, f, true)).script;
    refresh();
  };
  $("#en-sample").onclick = (e) =>
    listen(e.currentTarget, {
      preset: "knowledge",
      voice: "en-piper-bryce",
      pronunciation: parent.lexicon.read("en"),
      rate: +$("#en-rate").value,
      volume: options().volume,
      tts: "piper",
      text: $("#english").value.replaceAll("|", " ").trim().slice(0, 150),
    });
  for (const action of ["preview", "create"]) {
    const btn = $(
      action === "preview" ? "#review-variants" : "#create-variants",
    );
    btn.onclick = async () => {
      try {
        btn.disabled = true;
        const data = await api("variants/" + action, body());
        if (action === "create") {
          localStorage.removeItem(draftKey);
          location.hash = "job/" + data.id;
          return;
        }
        $("#mapping").innerHTML =
          data.warnings
            .map((m) => '<p class="warn">' + esc(m) + "</p>")
            .join("") +
          data.shots
            .map(
              ({ vi, en, link }, i) =>
                "<article><small>Cảnh " +
                (i + 1) +
                (link
                  ? " · " +
                    (link.method === "manual"
                      ? "Tự chọn"
                      : "Độ tin cậy ước tính " +
                        Math.round(100 * link.confidence) +
                        "%")
                  : "") +
                "</small><p>" +
                esc(vi) +
                "</p>" +
                (en ? '<p lang="en">' + esc(en) + "</p>" : "") +
                "</article>",
            )
            .join("");
      } catch (e) {
        $("#mapping").textContent = e.message;
      } finally {
        btn.disabled = false;
      }
    };
  }
  refresh();
  const visible = () => {
    details.hidden =
      $("[name=preset]").value !== "knowledge" ||
      languageOf($("#script").value, $("[name=language]").value) !== "vi";
    $("#en-rate").disabled = details.hidden || $("#peer").hidden;
  };
  details.addEventListener("change", visible);
  $("#script").addEventListener("input", visible);
  for (const input of [$("[name=language]"), $("[name=preset]")])
    input.addEventListener("change", visible);
  visible();
}
export function variantLinks({ $, api, job, esc, name, base }) {
  const panel = document.createElement("section");
  panel.className = "panel";
  panel.id = "editions";
  $("#result").before(panel);
  async function update() {
    if (!panel.isConnected) return;
    const items = await api("variants/" + job.group);
    if (!panel.isConnected) return;
    panel.innerHTML =
      "<h2>Các phiên bản</h2>" +
      items
        .map(({ id, title, variant, status, rev, percent, master }) => {
          const label = esc(
            variant
              .toUpperCase()
              .replace("-WIDE", " · 16:9")
              .replace("-TALL", " · 9:16"),
          );
          const filename = "may-" + id.slice(0, 8) + "-" + variant + "-r" + rev;
          const links = rev
            ? ["mp4", "srt", "vtt"]
                .map(
                  (ext) =>
                    '<a download="' +
                    filename +
                    "." +
                    ext +
                    '" href="' +
                    base(id, rev) +
                    "film." +
                    ext +
                    '">' +
                    ext.toUpperCase() +
                    "</a>",
                )
                .join(" ")
            : "";
          return (
            '<div class="row"><a href="#job/' +
            id +
            '">' +
            label +
            "</a> <small>" +
            esc(name(status)) +
            (status === "running" ? " " + percent + "%" : "") +
            (master !== job.board.master?.id ? " · Đã đổi hình" : "") +
            "</small>" +
            links +
            "</div>"
          );
        })
        .join("");
    if (
      items.some((x) => ["running", "queued"].includes(x.status)) &&
      !["running", "queued"].includes(job.status)
    )
      setTimeout(update, 1600);
  }
  update();
}
