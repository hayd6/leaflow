import { flavors, media } from "./campaign.js";
import "./details.css";

// Values printed on each supplied concept label, per 250 ml.
const labels = [
  "Nước, sữa yến mạch (≥ 15%), matcha (1,5 g), đường, chất xơ hòa tan, hương tự nhiên.",
  "Nước, matcha (1,5 g), CO₂ thực phẩm, natri citrat, hương tự nhiên.",
  "Nước, nước ép yuzu (≥ 3%), matcha (1,5 g), vitamin C (45 mg), hương tự nhiên.",
];
const rows = [
  ["Năng lượng", "kcal", 85, 0, 15],
  ["Chất đạm", "g", 2, 0, 0.3],
  ["Chất béo", "g", 2.5, 0, 0],
  ["Carbohydrate", "g", 13, 0, 3.5],
  ["Đường", "g", 3, 0, 0],
  ["Chất xơ", "g", 2, null, null],
  ["Natri", "mg", null, 20, null],
  ["Vitamin C", "mg", null, null, 45],
  ["Caffeine", "mg", 45, 45, 45],
  ["L-Theanine", "mg", 25, 25, 25],
];
export function initDetails(track, reduced) {
  const box = document.createElement("dialog");
  box.id = "detail";
  box.setAttribute("aria-labelledby", "detail-title");
  box.innerHTML = `
 <div class="detail-layout">
 <div class="detail-art">
 <div class="detail-photo"></div>
 <img class="detail-fallback" alt="">
 <canvas aria-label="Mô hình lon 3D, kéo ngang để xoay" hidden></canvas>
 <button class="detail-turn" type="button">Xem mặt trước</button>
 </div>
 <div class="detail-copy">
 <button type="button" class="detail-close" aria-label="Đóng bảng thành phần" autofocus>×</button>
 <div class="detail-picker" aria-label="Chọn hương vị" role="group">${flavors.map((f) => '<button type="button">' + f.name + "</button>").join("")}</div>
 <h2 id="detail-title"></h2>
 <div class="detail-tabs" role="group" aria-label="Thông tin sản phẩm"><button>Thành phần</button><button>So sánh 3 vị</button></div>
 <div class="detail-data" aria-live="polite"></div>
 <a class="button dark" href="#voucher" id="detail-pick"></a>
 </div></div>`;
  document.body.append(box);
  const q = (s) => box.querySelector(s);
  const canvas = q("canvas"),
    art = q(".detail-art"),
    img = q("img"),
    turn = q(".detail-turn");
  const picks = [...box.querySelectorAll(".detail-picker button")];
  const tabs = [...box.querySelectorAll(".detail-tabs button")];
  const cards = [...document.querySelectorAll(".flavor-card")];
  let index = 0,
    compare = false,
    engine,
    loading = false,
    angle = 0,
    target = 0,
    frame,
    drag;
  const tau = Math.PI * 2;
  function render() {
    const back = Math.cos(angle) < 0;
    turn.textContent = back ? "Xem mặt trước" : "Xem mặt sau";
    if (!engine) {
      img.src = media(
        "products/" + flavors[index].id + (back ? "-back.webp" : "-front.webp"),
      );
      return;
    }
    engine.render(
      flavors.map((f, i) => ({
        x: 0.5,
        y: 0.45,
        h:
          i === index
            ? Math.min(0.72, (art.clientWidth / art.clientHeight) * 1.7)
            : 0,
        yaw: angle,
        pitch: 0.035,
        ground: 0.815,
      })),
    );
  }
  function rotate(to) {
    cancelAnimationFrame(frame);
    target = to;
    const from = angle,
      start = performance.now();
    function tick(now) {
      const t =
        reduced.matches || !engine ? 1 : Math.min(1, (now - start) / 760);
      angle = from + (to - from) * (0.5 - 0.5 * Math.cos(Math.PI * t));
      render();
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  function resize() {
    if (!box.open || !engine || !art.clientWidth) return;
    engine.resize(art.clientWidth, art.clientHeight);
    render();
  }
  new ResizeObserver(resize).observe(art);
  async function mount() {
    if (engine || loading) return;
    loading = true;
    try {
      const { createCans } = await import("./cans.js");
      engine = await createCans(canvas);
      canvas.hidden = false;
      img.hidden = true;
      if (box.open) {
        angle = 0;
        resize();
        rotate(Math.PI);
      }
    } catch {
      loading = false;
    }
  }
  turn.onclick = () => rotate((Math.round(target / Math.PI) + 1) * Math.PI);
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    cancelAnimationFrame(frame);
    drag = { x: e.clientX, angle };
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!drag || !e.isPrimary) return;
    target = angle =
      drag.angle +
      ((e.clientX - drag.x) * tau) / Math.min(310, canvas.clientWidth * 0.9);
    render();
  };
  canvas.onlostpointercapture = () => {
    drag = null;
    rotate(Math.round(angle / Math.PI) * Math.PI);
  };
  function paint() {
    const f = flavors[index];
    picks.forEach((b, i) =>
      b.setAttribute("aria-pressed", String(i === index)),
    );
    tabs.forEach((b, i) =>
      b.setAttribute("aria-pressed", String(i === Number(compare))),
    );
    box.style.setProperty("--tint", f.tint);
    q("#detail-title").textContent = "Matcha " + f.name;
    q("#detail-pick").textContent = "Chọn " + f.name + " · Giảm 5.000đ ↗";
    const columns = compare ? [0, 1, 2] : [index];
    const headings = columns
      .map(
        (i) =>
          '<th scope="col">' +
          (compare ? flavors[i].name : "Mỗi lon") +
          "</th>",
      )
      .join("");
    const body = rows
      .filter((r) => compare || r[2 + index] !== null)
      .map(
        ([name, unit, ...values]) =>
          `<tr><th scope="row">${name}</th>${columns.map((i) => `<td class="${i === index ? "selected" : ""}">${values[i] === null ? "—" : values[i].toLocaleString("vi-VN") + " " + unit}</td>`).join("")}</tr>`,
      )
      .join("");
    q(".detail-data").innerHTML =
      `${compare ? "" : "<p>" + labels[index] + "</p>"}<table><thead><tr><th scope="col">250 ml</th>${headings}</tr></thead><tbody>${body}</tbody></table><p class="detail-note">${compare ? "Dấu — nghĩa là nhãn chưa ghi chỉ số này. " : f.detail + ". "}Thông số dự kiến theo nhãn mẫu.</p>`;
  }
  function choose(i) {
    index = i;
    const f = flavors[i];
    q(".detail-photo").style.backgroundImage =
      'url("' + media("scenes/" + f.id + "-scene.webp") + '")';
    img.alt = "Bao bì Matcha " + f.name;
    paint();
    angle = engine ? 0 : Math.PI;
    render();
    rotate(Math.PI);
    track("card_flip_sku", { sku: f.id });
  }
  function open(i, comparison = false) {
    compare = comparison;
    box.showModal();
    box.scrollTop = 0;
    resize();
    choose(i);
    mount();
  }
  picks.forEach((b, i) => (b.onclick = () => choose(i)));
  tabs.forEach(
    (b, i) =>
      (b.onclick = () => {
        compare = !!i;
        paint();
      }),
  );
  q(".detail-close").onclick = () => box.close();
  box.onclick = (e) => {
    if (e.target === box) box.close();
  };
  box.onclose = () => {
    cancelAnimationFrame(frame);
    cards.forEach((card) => {
      card.classList.remove("flipped");
      card.querySelector(".flip").setAttribute("aria-pressed", "false");
    });
  };
  q("#detail-pick").onclick = () => {
    const select=document.getElementById("voucher-flavor");
    select.value = flavors[index].id;
    select.dispatchEvent(new Event("change"));
    box.close();
  };
  cards.forEach((card, i) => {
    card.style.setProperty(
      "--photo",
      'url("' + new URL(media("scenes/" + flavors[i].id + "-scene.webp"),document.baseURI).href + '")',
    );
    const btn = card.querySelector(".flip");
    btn.setAttribute("aria-haspopup", "dialog");
    btn.onclick = () => {
      card.classList.add("flipped");
      btn.setAttribute("aria-pressed", "true");
      open(i);
    };
  });
  document.getElementById("compare-all").onclick = () => open(0, true);
  return open;
}
