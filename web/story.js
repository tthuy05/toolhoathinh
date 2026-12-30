const names = {
  auto: "Tự chọn",
  discovery: "Khám phá",
  timeline: "Theo diễn biến",
  practical: "Ứng dụng",
  contrast: "Đối chiếu",
  journey: "Hành trình",
  human: "Theo nhân vật",
};
export function mountStory(form, script, initial, api) {
  const tool = document.createElement("details");
  tool.id = "story-tool";
  tool.innerHTML = `<summary>Viết lời dẫn từ chủ đề</summary>
 <p>Chọn chủ đề có sẵn hoặc nhập chủ đề mới kèm tư liệu. Máy chỉ đọc nội dung trên máy này.</p>
 <label>Chủ đề hoặc câu hỏi<input id="story-topic" list="story-library" maxlength="200" placeholder="Vì sao cầu vồng có nhiều màu?"></label>
 <datalist id="story-library"></datalist>
 <label>Chọn từ thư viện<select id="story-choice"><option value="">Chủ đề riêng</option></select></label>
 <label>Tư liệu để biên tập<textarea id="story-notes" rows="5" maxlength="30000" placeholder="Mỗi dòng một ý có căn cứ. Để trống khi dùng thư viện."></textarea></label>
 <label><input type="checkbox" id="story-local"> Tìm trong thư mục data/story-sources trên máy, tối đa 100 tệp TXT</label>
 <label>Nguồn đối chiếu<input id="story-source" maxlength="300" placeholder="Tên sách hoặc địa chỉ tài liệu"></label>
 <div class="two"><label>Thời lượng (giây)<input type="number" min="90" max="300" id="story-seconds" value="96"></label>
 <label>Người xem<select id="story-audience"><option value="auto">Tự chọn</option><option value="family">Gia đình</option><option value="kids">Trẻ em</option><option value="adult">Người lớn</option></select></label>
 <label>Cách kể<select id="story-style"></select></label>
 <label>Mục tiêu<input id="story-goal" maxlength="200"></label></div>
 <div class="row"><button type="button" id="story-generate" class="primary">Tạo lời dẫn</button>
 <button type="button" id="story-undo" hidden>Khôi phục lời trước</button></div>
 <p role="status" id="story-score"></p><details id="story-info" hidden><summary>Xem đánh giá và nguồn</summary><div></div></details>`;
  script.before(tool);
  const get = (id) => tool.querySelector("#story-" + id);
  for (const [k, label] of Object.entries(names))
    get("style").add(new Option(label, k));
  const language = document.querySelector("[name=language]");
  let current = initial.story
      ? { request: initial.story, script: script.value }
      : null,
    undo;
  form.storyOptions = () =>
    current &&
    script.value === current.script &&
    ["auto", current.request.language].includes(language.value)
      ? current.request
      : undefined;
  if (current) {
    get("local").checked = !!initial.story.local;
    for (const k of [
      "topic",
      "notes",
      "source",
      "seconds",
      "audience",
      "style",
      "goal",
    ])
      if (initial.story[k] != null) get(k).value = initial.story[k];
    get("score").textContent =
      "Đã nạp bản kể. Khi sửa trực tiếp lời dẫn, máy sẽ chuyển sang kịch bản thủ công.";
  }
  const list = async () => {
    try {
      const library = await api("story/library");
      for (const c of library) {
        get("choice").add(
          new Option(c.language.toUpperCase() + " · " + c.topic, c.topic),
        );
        get("library").append(new Option(c.topic, c.topic));
      }
      get("choice").onchange = () => {
        const c = library.find((x) => x.topic === get("choice").value);
        if (c) {
          get("topic").value = c.topic;
          language.value = c.language;
          language.dispatchEvent(new Event("change", { bubbles: true }));
        }
      };
    } catch (e) {
      get("score").textContent = e.message;
    }
  };
  tool.addEventListener(
    "toggle",
    () => {
      if (tool.open) list();
    },
    { once: true },
  );
  function notify() {
    script.dispatchEvent(new Event("input", { bubbles: true }));
    language.dispatchEvent(new Event("change", { bubbles: true }));
  }
  get("undo").onclick = () => {
    if (!undo) return;
    current = undo.current;
    script.value = undo.script;
    form.originalScript = undo.raw;
    document.querySelector("[name=title]").value = undo.title;
    language.value = undo.language;
    get("undo").hidden = true;
    get("score").textContent = "Đã khôi phục.";
    get("info").hidden = true;
    notify();
  };
  script.addEventListener("input", () => {
    if (current && script.value !== current.script) {
      current = null;
      get("score").textContent =
        "Bạn đang sửa lời dẫn thủ công. Điểm và nhịp đọc tự động không còn áp dụng.";
      get("info").hidden = true;
    }
  });
  get("generate").onclick = async () => {
    const button = get("generate"),
      score = get("score"),
      title = document.querySelector("[name=title]");
    const request = Object.fromEntries(
      ["topic", "notes", "source", "audience", "style", "goal"].map((k) => [
        k,
        get(k).value.trim(),
      ]),
    );
    request.local = get("local").checked;
    request.seconds = Number(get("seconds").value);
    request.language = language.value;
    if (
      request.topic.length < 2 ||
      request.seconds < 90 ||
      request.seconds > 300 ||
      !Number.isInteger(request.seconds)
    ) {
      score.textContent = "Nhập chủ đề và chọn từ 90 đến 300 giây.";
      return;
    }
    button.disabled = true;
    score.textContent = "Đang kiểm tra tư liệu…";
    const original = script.value;
    try {
      const s = await api("story", request);
      get("info").hidden = false;
      const body = get("info").querySelector("div");
      body.replaceChildren();
      for (const item of [
        s.analysis.central,
        s.analysis.goal,
        s.analysis.curated
          ? "Tư liệu thư viện"
          : "Tư liệu tự cung cấp, cần kiểm chứng độc lập",
        ...s.sources,
        ...s.messages,
        ...Object.entries(s.score.parts).map(
          ([k, v], i) =>
            [
              "Mở đầu",
              "Tò mò",
              "Lời kể",
              "Liên kết",
              "Dễ hiểu",
              "Căn cứ",
              "Hình ảnh",
              "Nhịp độ",
              "Kết",
            ][i] +
            " · " +
            v,
        ),
      ]) {
        const p = document.createElement("p");
        p.textContent = item;
        body.append(p);
      }
      if (!s.ready) {
        score.textContent = s.messages.join(" ");
        return;
      }
      if (original !== script.value) {
        score.textContent =
          "Lời dẫn đã thay đổi. Hãy tạo lại để giữ bản vừa sửa.";
        return;
      }
      undo = {
        current,
        script: script.value,
        title: title.value,
        raw: form.originalScript,
        language: language.value,
      };
      get("undo").hidden = false;
      language.value = s.analysis.language;
      request.language = s.analysis.language;
      current = { request, script: s.script };
      script.value = s.script;
      form.originalScript = undefined;
      if (!title.value.trim()) title.value = request.topic.slice(0, 80);
      score.textContent =
        names[s.analysis.style] +
        " · " +
        s.score.total +
        "/100 · khoảng " +
        s.score.seconds +
        " giây. Điểm tự động chỉ để tham khảo.";
      notify();
    } catch (e) {
      score.textContent = e.message;
    } finally {
      button.disabled = false;
    }
  };
}
