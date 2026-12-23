export async function attachPublishing({
  id,
  rev,
  container,
  api,
  esc,
  notify,
}) {
  const path = "publishing/" + id + "/" + rev;
  const { packages, title, metadata } = await api(path);
  if (!container.isConnected) return;
  container.innerHTML =
    '<summary>Bộ đăng video</summary><p>Xuất bản sao riêng tại máy cho phiên bản đã chọn. Không tự đăng.</p><label>Tiêu đề<input maxlength="200" id="publication-title" class="wide"></label><label><input id="lettering" type="checkbox" checked> Hiện tiêu đề trên ảnh</label> <button id="choose-cover">Xem ảnh bìa</button><div id="covers"></div><button id="pack" class="primary">Tạo bộ đăng</button><div id="packets" aria-live="polite"></div>';
  const $ = (q) => container.querySelector(q);
  $("#publication-title").value = title;
  const form = document.createElement("div");
  form.innerHTML =
    '<button id="copy-title">Sao chép tiêu đề</button><h3>Nội dung đăng · ' +
    esc(metadata.locale.toUpperCase()) +
    '</h3><label>Mô tả<textarea class="wide" maxlength="2000" id="description"></textarea></label><div class="two"><label>Nguồn · mỗi dòng một URL công khai<textarea class="wide" id="sources" maxlength="3000"></textarea></label><label>Ghi công<textarea class="wide" id="credits" maxlength="1000"></textarea></label></div><small>Từ khóa · ' +
    esc(metadata.keywords.join(", ")) +
    '</small><p id="tags">' +
    esc(metadata.hashtags.join(" ")) +
    '</p><button id="copy-description">Sao chép nội dung</button><h3>Ảnh bìa</h3>';
  $("#publication-title").parentElement.after(form);
  $("#description").value = metadata.description;
  $("#sources").value = metadata.sources.join("\n");
  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      notify("Đã sao chép");
    } catch {
      notify("Trình duyệt đã chặn sao chép. Chọn nội dung rồi nhấn Ctrl+C.");
    }
  };
  $("#copy-title").onclick = () => copy($("#publication-title").value);
  $("#copy-description").onclick = () =>
    copy(
      [
        $("#description").value.trim(),
        $("#sources").value.trim(),
        $("#credits").value.trim(),
        $("#tags").textContent,
      ]
        .filter(Boolean)
        .join("\n\n"),
    );
  const fields = () => ({
    description: $("#description").value.trim() || undefined,
    credits: $("#credits").value.trim(),
    sources: $("#sources")
      .value.split("\n")
      .map((s) => s.trim())
      .filter(Boolean),
    title: $("#publication-title").value.trim() || undefined,
    lettering: $("#lettering").checked,
    selection: Number($("#covers input:checked")?.value || 0),
  });
  const pick = $("#choose-cover");
  $("#publication-title").oninput = $("#lettering").onchange = () =>
    $("#covers").replaceChildren();
  pick.onclick = async () => {
    const snapshot = fields();
    pick.disabled = true;
    try {
      const views = await api(path + "/covers", snapshot);
      if (
        snapshot.title !== fields().title ||
        snapshot.lettering !== fields().lettering
      )
        return;
      $("#covers").innerHTML = views
        .map(
          ({ image, shot }, i) =>
            '<label><img alt="Ảnh bìa từ cảnh ' +
            shot +
            '" src="' +
            image +
            '"><input type="radio" name="cover" value="' +
            i +
            '" ' +
            (i === snapshot.selection ? "checked" : "") +
            "> Cảnh " +
            shot +
            (i === 0 ? " · Gợi ý" : "") +
            "</label>",
        )
        .join("");
    } catch (e) {
      notify(e.message);
    } finally {
      pick.disabled = false;
    }
  };
  function show({ name, manifest: m }) {
    const box = document.createElement("article");
    box.innerHTML =
      "<h3>" +
      esc(m.title) +
      "</h3><small>" +
      esc(name) +
      '</small><div class="row"><button>Mở thư mục</button>' +
      ["project-manifest.json", ...Object.keys(m.files)]
        .map(
          (f) =>
            '<a download href="/api/' +
            path +
            "/files/" +
            encodeURIComponent(name) +
            "/" +
            encodeURIComponent(f) +
            '">' +
            esc(f) +
            "</a>",
        )
        .join("") +
      "</div>";
    box.querySelector("button").onclick = () =>
      api(path + "/open/" + encodeURIComponent(name), {});
    $("#packets").prepend(box);
  }
  packages.forEach(show);
  const create = $("#pack");
  create.onclick = async () => {
    create.disabled = true;
    create.textContent = "Đang kiểm tra và sao chép…";
    try {
      show(await api(path + "/create", fields()));
    } catch (e) {
      notify(e.message);
    } finally {
      create.disabled = false;
      create.textContent = "Tạo bộ đăng";
    }
  };
}
