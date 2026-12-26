import "./film.css";

export function initFilm(video) {
  const film = video.closest(".film");
  const get = (id) => document.getElementById("film-" + id);
  const play = get("play"),
    sound = get("sound"),
    seek = get("seek"),
    expand = get("expand");
  let idle,
    inView = false,
    manualPause = false,
    autoMuted = false;
  const enableSound = document.createElement("button");
  enableSound.type = "button";
  enableSound.className = "film-enable-sound";
  enableSound.textContent = "Bật tiếng";
  film.append(enableSound);
  function reveal() {
    clearTimeout(idle);
    film.classList.remove("idle");
    if (!video.paused)
      idle = setTimeout(() => film.classList.add("idle"), 2100);
  }
  function sync() {
    film.dataset.playback = video.ended
      ? "ended"
      : video.paused
        ? "paused"
        : "playing";
    play.ariaLabel = video.ended
      ? "Phát lại"
      : video.paused
        ? "Phát phim"
        : "Tạm dừng";
    const quiet = video.muted || video.volume === 0;
    enableSound.hidden = !autoMuted || !quiet || video.paused;
    sound.ariaLabel = quiet ? "Bật tiếng" : "Tắt tiếng";
    sound.classList.toggle("alternate", quiet);
    const full = document.fullscreenElement === film;
    expand.ariaLabel = full ? "Thoát toàn màn hình" : "Toàn màn hình";
    expand.classList.toggle("alternate", full);
    reveal();
  }
  function progress() {
    const seconds = video.currentTime;
    seek.value = seconds;
    seek.style.setProperty(
      "--progress",
      (100 * seconds) / Number(seek.max) + "%",
    );
    get("time").textContent =
      "0:" + String(Math.floor(seconds)).padStart(2, "0");
    seek.setAttribute("aria-valuetext", Math.round(seconds) + " trên 15 giây");
  }
  async function start(automatic = false) {
    manualPause = false;
    if (!automatic && autoMuted) {
      autoMuted = false;
      video.muted = false;
    }
    get("message").textContent = "";
    try {
      if (video.ended || video.currentTime >= Number(seek.max))
        video.currentTime = 0;
      await video.play();
    } catch (e) {
      if (
        automatic &&
        e.name === "NotAllowedError" &&
        !video.muted &&
        inView &&
        !document.hidden &&
        !manualPause
      ) {
        autoMuted = true;
        video.muted = true;
        return start(true);
      }
      if (e.name !== "AbortError")
        get("message").textContent = "Chạm nút phát để thử lại";
    }
  }
  function stop() {
    manualPause = true;
    video.pause();
  }
  film.querySelector(".film-skip").onclick = stop;
  play.onclick = video.onclick = () =>
    video.paused || video.ended ? start() : stop();
  sound.onclick = enableSound.onclick = () => {
    autoMuted = false;
    if (video.volume === 0) {
      video.volume = 1;
      video.muted = false;
    } else video.muted = !video.muted;
    sync();
  };
  function resume() {
    if (inView && !document.hidden && !manualPause && video.paused) start(true);
  }
  // Separate enter/exit thresholds avoid flicker at the viewport edge.
  new IntersectionObserver(
    (entries) => {
      const entry = entries.at(-1);
      const ratio =
        entry.intersectionRect.height /
        Math.min(entry.boundingClientRect.height, window.innerHeight);
      if (ratio >= 0.5 && !inView) {
        inView = true;
        resume();
      } else if (ratio < 0.15 && inView) {
        inView = false;
        video.pause();
      }
    },
    { threshold: Array.from({ length: 41 }, (_, i) => i / 40) },
  ).observe(video);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) video.pause();
    else if (!video.ended) resume();
  });
  seek.oninput = () => {
    video.currentTime = Number(seek.value);
    progress();
    reveal();
  };
  expand.hidden = !document.fullscreenEnabled;
  expand.onclick = async () => {
    try {
      if (document.fullscreenElement === film) await document.exitFullscreen();
      else await film.requestFullscreen();
    } catch {
      expand.hidden = true;
    }
  };
  document.addEventListener("fullscreenchange", sync);
  for (const type of ["play", "pause", "ended", "volumechange", "seeked"])
    video.addEventListener(type, sync);
  for (const type of ["loadedmetadata", "timeupdate", "seeked"])
    video.addEventListener(type, progress);
  for (const type of ["pointermove", "pointerdown", "focusin", "keydown"])
    film.addEventListener(type, reveal);
  sync();
  progress();
  return start;
}
