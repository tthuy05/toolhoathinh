const labels = {
  A: "A · Mở rộng",
  E: "E · Dẹt",
  I: "I · Kéo ngang",
  O: "O · Tròn",
  U: "U · Chúm môi",
  MBP: "M, B, P · Khép môi",
  FV: "F, V · Răng chạm môi",
  small: "Hé môi",
  "": "Nghỉ",
};

// The renderer favors brief closures. When a frame spans multiple
// phones, show the one matching the mouth actually selected for display.
export function detailsAt(shots, frame, fps) {
  const i = shots.findIndex(
    (s) => frame >= s.start && frame < s.start + s.frames,
  );
  if (i < 0) return null;
  const s = shots[i],
    f = frame - s.start,
    shape = s.visemes?.[f] || "";
  let best = 0,
    ipa = "";
  const step = s.phonemeRate / fps,
    start = f * step;
  for (const p of s.phonemes || []) {
    if (p.start >= start + step) break;
    if (!p.viseme || (shape && shape !== p.viseme)) continue;
    const overlap = Math.min(start + step, p.end) - Math.max(start, p.start);
    if (overlap > best) {
      best = overlap;
      ipa = p.ipa;
    }
  }
  const speaker = s.cast.find((a) => a.id === s.speaker);
  const hidden =
    s.speaker === s.focus &&
    (s.view === "back" ||
      (s.action === "turn" && s.view === "auto" && f / (s.frames - 1) >= 0.65));
  return {
    index: i + 1,
    voice: s.sound,
    ipa,
    actor: speaker?.name || "Lời kể",
    shape: !speaker
      ? "Không có vai nói"
      : hidden
        ? "Quay lưng"
        : labels[shape] || shape,
  };
}

export function attachInspector(container, video, info, base, name) {
  const panel = document.createElement("details");
  panel.className = "lipInspector";
  panel.innerHTML =
    '<summary>Kiểm tra khẩu hình</summary><div class="inspectorContent">Đang đọc mốc âm vị…</div>';
  container.appendChild(panel);
  const body = panel.lastElementChild;
  const fps = info.fps;
  let state = "idle",
    handle = 0,
    shots,
    last = -1;
  const frameAt = (t) =>
    Math.max(0, Math.min(info.frames - 1, Math.floor(t * fps + 0.00001)));
  function show(frame) {
    if (!panel.open || state !== "ready" || last === frame) return;
    const hit = detailsAt(shots, frame, fps);
    if (!hit) return;
    last = frame;
    const values = [
      "Cảnh " +
        hit.index +
        " · Khung " +
        (frame + 1) +
        " · " +
        (frame / fps).toFixed(3) +
        " s",
      hit.actor + " · " + (hit.voice === "vi" ? "eSpeak NG" : name(hit.voice)),
      hit.ipa || "—",
      hit.shape,
    ];
    body
      .querySelectorAll("output")
      .forEach((el, i) => (el.textContent = values[i]));
    body.querySelector("[data-step='-1']").disabled = frame === 0;
    body.querySelector("[data-step='1']").disabled = frame === info.frames - 1;
  }
  function update() {
    cancelAnimationFrame(handle);
    if (!panel.open || !panel.isConnected || state !== "ready") return;
    show(frameAt(video.currentTime));
    if (!video.paused && !video.ended) handle = requestAnimationFrame(update);
  }
  function seek(frame) {
    video.pause();
    // Seek to the middle of the frame, away from MP4 timebase rounding.
    video.currentTime =
      (Math.max(0, Math.min(info.frames - 1, frame)) + 0.5) / fps;
    update();
  }
  async function load() {
    state = "loading";
    const res = await fetch(base + "timeline.json");
    if (!res.ok) throw Error("Không tải được timeline.");
    shots = await res.json();
    if (!shots.some((s) => s.phonemes?.length)) {
      state = "legacy";
      body.textContent =
        "Bản dựng này chưa có mốc âm vị. Bật giọng đọc rồi lưu và dựng bản mới để kiểm tra.";
      return;
    }
    body.innerHTML =
      '<div class="row between"><output></output><div class="row"><button data-step="-1">‹ Khung trước</button><button data-step="1">Khung sau ›</button><button class="nextLine">Đến lời thoại</button></div></div>' +
      '<div class="lipValues"><div>Người nói<output></output></div><div>Âm vị<output></output></div><div>Khẩu hình<output></output></div></div>';
    const lines = shots
      .filter((s) => s.speaker && s.visemes?.some(Boolean))
      .map((s) => s.start + s.visemes.findIndex(Boolean));
    const next = body.querySelector(".nextLine");
    next.hidden = !lines.length;
    next.onclick = () => {
      const current = frameAt(video.currentTime);
      seek(lines.find((start) => start > current) ?? lines[0]);
    };
    for (const b of body.querySelectorAll("[data-step]"))
      b.onclick = () =>
        seek(frameAt(video.currentTime) + Number(b.dataset.step));
    for (const e of ["play", "pause", "seeking", "seeked", "loadedmetadata"])
      video.addEventListener(e, update);
    state = "ready";
  }
  panel.ontoggle = async () => {
    if (panel.open && state === "idle") {
      try {
        await load();
      } catch (err) {
        state = "idle";
        body.textContent = err.message;
      }
    }
    update();
  };
}
