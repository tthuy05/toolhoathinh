// Preview only the local plan. Rendering stays behind the normal create action.
export function mountStoryboard({
  $,
  api,
  options,
  seriesFrom,
  form,
  script,
  name,
}) {
  const dialog = document.createElement("dialog");
  dialog.id = "storyboard";
  dialog.setAttribute("aria-labelledby", "board-title");
  dialog.innerHTML = `
 <div class="board-tools">
  <div><h2 id="board-title">Xem phân cảnh</h2><small id="board-info">Local</small></div>
  <button id="board-close" type="button" aria-label="Đóng phân cảnh" autofocus>✕</button>
 </div>
 <div id="board-status" role="status"></div>
 <div id="board-body" hidden>
   <div class="board-screen">
    <div class="board-image"><img id="board-frame" alt=""></div>
    <div class="board-caption" aria-live="polite">
      <strong id="board-label"></strong><p id="board-line"></p>
      <p class="warn" id="board-warning" hidden></p>
    </div>
   </div>
   <div id="board-list" aria-label="Chọn cảnh"></div>
 </div>
 <div class="board-tools" id="board-actions" hidden>
   <div class="board-arrows">
    <button type="button" id="board-prev" aria-label="Cảnh trước">←</button>
    <select id="board-jump" aria-label="Chuyển đến cảnh"></select>
    <button type="button" id="board-next" aria-label="Cảnh sau">→</button>
   </div>
   <button type="button" id="board-edit">Sửa lời</button>
   <button type="button" id="board-make" class="primary">Tạo video</button>
 </div>
 <details id="board-notes" hidden><summary></summary><ul></ul></details>
 <small class="board-hint">Ảnh tĩnh dựng tại máy, chưa có âm thanh. Nhịp hình và phụ đề sẽ được căn lại theo giọng đọc.</small>`;
  form.closest(".grid").after(dialog);
  const el = (id) => dialog.querySelector("#board-" + id);
  let data, request, body, position, range;
  function clear() {
    request?.abort();
    request = null;
    data = body = null;
    el("list").replaceChildren();
    el("line").textContent = el("warning").textContent = "";
    el("notes").querySelector("ul").replaceChildren();
    el("frame").removeAttribute("src");
    el("notes").hidden = el("actions").hidden = el("body").hidden = true;
    el("info").textContent = "Local";
  }
  dialog.onclose = () => {
    if (!dialog.open) clear();
  };
  el("close").onclick = () => dialog.close();
  const stale = () => {
    if (dialog.open) dialog.close();
    clear();
  };
  const dismiss = () => {
    if (dialog.open) stale();
  };
  form.addEventListener("input", dismiss);
  $("#prefs").addEventListener("input", dismiss);
  function page() {
    el("info").textContent = [
      "Local",
      data.language === "vi" ? "Tiếng Việt" : "English",
      data.portrait ? "9:16" : "16:9",
      data.total + " cảnh",
    ].join(" · ");
    const list = el("list");
    list.replaceChildren();
    data.shots.forEach((shot, i) => {
      const index = data.start + i;
      const button = document.createElement("button");
      button.type = "button";
      const image = new Image();
      image.src = "data:image/jpeg;base64," + shot.image;
      image.alt = "";
      const caption = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent =
        "Cảnh " + (index + 1) + (shot.warning ? " · Cần xem" : "");
      const text = document.createElement("span");
      text.textContent = shot.text;
      caption.append(title, text);
      button.append(image, caption);
      button.onclick = () => show(index);
      list.append(button);
    });
    const jump = el("jump");
    jump.replaceChildren();
    for (let i = 0; i < data.total; i++)
      jump.add(new Option("Cảnh " + (i + 1), i));
    const notes = el("notes");
    notes.hidden = !data.warnings.length;
    notes.open = false;
    notes.querySelector("summary").textContent =
      data.warnings.length + " lưu ý về hình minh họa";
    const ul = notes.querySelector("ul");
    ul.replaceChildren();
    for (const text of data.warnings) {
      const item = document.createElement("li");
      item.textContent = text;
      ul.append(item);
    }
  }
  async function show(index) {
    if (request || !dialog.open || index < 0 || (data && index >= data.total))
      return;
    if (
      !data ||
      index < data.start ||
      index >= data.start + data.shots.length
    ) {
      const controller = (request = new AbortController());
      el("body").hidden = el("actions").hidden = el("notes").hidden = true;
      el("status").hidden = false;
      el("status").textContent = "Đang vẽ phân cảnh tại máy…";
      try {
        const result = await api(
          "storyboard",
          { ...body, index },
          false,
          controller.signal,
        );
        if (!dialog.open || request !== controller) return;
        data = result;
        page();
      } catch (e) {
        if (request === controller) el("status").textContent = e.message;
        return;
      } finally {
        if (request === controller) request = null;
      }
    }
    position = index;
    const offset = index - data.start,
      shot = data.shots[offset];
    el("status").hidden = true;
    el("body").hidden = el("actions").hidden = false;
    const list = el("list");
    for (const [i, btn] of [...list.children].entries())
      btn.setAttribute("aria-current", String(i === offset));
    const current = list.children[offset];
    el("frame").classList.toggle("tall", data.portrait);
    el("frame").src = current.querySelector("img").src;
    el("frame").alt = "Cảnh " + (index + 1);
    el("label").textContent =
      "Cảnh " +
      (index + 1) +
      " / " +
      data.total +
      (shot.goal && name(shot.goal) !== shot.goal
        ? " · " + name(shot.goal)
        : "");
    el("line").textContent = shot.text;
    el("warning").hidden = !shot.warning;
    el("warning").textContent = shot.warning || "";
    el("jump").value = String(index);
    el("prev").disabled = index === 0;
    el("next").disabled = index === data.total - 1;
    // Textarea normalizes CRLF. The server reports offsets into the original import.
    const source = body.options.script;
    const normalized = (n) => source.slice(0, n).replace(/\r\n?/g, "\n").length;
    range = [normalized(shot.sourceStart), normalized(shot.sourceEnd)];
    el("edit").hidden =
      shot.sourceStart < 0 ||
      range[1] <= range[0] ||
      source.slice(shot.sourceStart, shot.sourceEnd).replace(/\s+/gu, " ") !==
        shot.text.replace(/\s+/gu, " ");
    el("make").hidden =
      $("#make").disabled || $("[name=mode]").value !== "local";
    current.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  el("jump").onchange = (e) => show(+e.target.value);
  el("prev").onclick = () => show(position - 1);
  el("next").onclick = () => show(position + 1);
  dialog.onkeydown = (e) => {
    if (e.target.tagName === "SELECT" || e.altKey || e.ctrlKey || e.metaKey)
      return;
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      if (!el("actions").hidden)
        show(position + (e.key === "ArrowRight" ? 1 : -1));
    }
  };
  el("edit").onclick = () => {
    dialog.close();
    script.focus();
    script.setSelectionRange(...range);
    script.scrollIntoView({ block: "center" });
  };
  el("make").onclick = () => {
    dialog.close();
    if ($("[name=mode]").value === "local") $("#make").click();
  };
  $("#open-board").onclick = () => {
    if (!form.reportValidity()) return;
    clear();
    body = { options: options(), seriesFrom };
    dialog.showModal();
    window.addEventListener("hashchange", stale, { once: true });
    dialog.addEventListener(
      "close",
      () => window.removeEventListener("hashchange", stale),
      { once: true },
    );
    show(0);
  };
}
