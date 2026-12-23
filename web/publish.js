export async function attachPublishing({
  id,
  rev,
  container,
  api,
  esc,
  notify,
}) {
  const path = "publishing/" + id + "/" + rev;
  const { packages, title } = await api(path);
  if (!container.isConnected) return;
  container.innerHTML =
    '<summary>Bộ đăng video</summary><p>Xuất bản sao riêng tại máy cho phiên bản đã chọn. Không tự đăng.</p><label>Tiêu đề<input maxlength="200" id="publication-title" class="wide"></label><button id="pack" class="primary">Tạo bộ đăng</button><div id="packets" aria-live="polite"></div>';
  const $ = (q) => container.querySelector(q);
  $("#publication-title").value = title;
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
      show(
        await api(path + "/create", {
          title: $("#publication-title").value.trim() || undefined,
        }),
      );
    } catch (e) {
      notify(e.message);
    } finally {
      create.disabled = false;
      create.textContent = "Tạo bộ đăng";
    }
  };
}
