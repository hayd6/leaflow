import {
  BookOpen,
  GraduationCap,
  BriefcaseBusiness,
  Sunrise,
  Sunset,
  Sun,
  Wheat,
  Bubbles,
  Citrus,
  MapPin,
  Navigation,
} from "lucide";
import "./experience.css";
import { initDetails } from "./details.js";
import { initFilm } from "./film.js";
import "./fonts.js";
import {
  createIcons,
  ArrowDownRight,
  ArrowDown,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  RotateCcw,
  Rotate3d,
  TicketPercent,
} from "lucide";
import { initVoucher } from "./voucher.js";
import { initStory } from "./studio.js";
import "./style.css";
import { flavors, sources, media, loadConfig, publicUrl } from "./campaign.js";

const byId = (id) => document.getElementById(id);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const src = new URLSearchParams(location.search).get("src");
const knownSource = Object.hasOwn(sources, src) ? sources[src] : null;
const demoEvents = [];
const consentKey = "leaflow-demo-measurement";
let consent = false;
try {
  consent = localStorage.getItem(consentKey) === "allow";
} catch {}
let lastTime = 0,
  watched = 0,
  videoTracked = false;
function disableMeasurement() {
  consent = false;
  watched = 0;
  demoEvents.length = 0;
  try {
    localStorage.removeItem(consentKey);
  } catch {}
}

function track(name, detail = {}) {
  if (!consent || byId("age").value === "under16") return;
  const event = { name, ...detail, ...(knownSource && { src }) };
  demoEvents.push(event);
  window.dispatchEvent(
    new CustomEvent("leaflow:measurement", { detail: event }),
  );
}

if (knownSource) {
  byId("source").hidden = false;
  byId("source").textContent = `Bạn đang truy cập từ: ${knownSource}`;
  track("qr_scan_source");
}
const privacy = byId("privacy-dialog");
byId("privacy-open").onclick = () => {
  privacy.returnValue = "";
  const status = byId("measurement-status");
  status.textContent = consent
    ? "Đang bật · " + demoEvents.length + " sự kiện trên trang này."
    : "Đang tắt.";
  byId("event-log").textContent = demoEvents
    .map((event) =>
      [
        event.name,
        event.src,
        event.sku,
        event.age_group,
        event.no_retarget ? "no_retarget=true" : "",
        event.gift,
      ]
        .filter(Boolean)
        .join(" · "),
    )
    .join("\n");
  privacy.querySelector("[value=allow]").disabled =
    byId("age").value === "under16";
  privacy.showModal();
};
privacy.addEventListener("close", () => {
  if (!["allow", "deny"].includes(privacy.returnValue)) return;
  if (privacy.returnValue === "deny" || byId("age").value === "under16")
    return disableMeasurement();
  if (consent) return;
  consent = true;
  try {
    localStorage.setItem(consentKey, "allow");
  } catch {}
  if (knownSource) track("qr_scan_source");
});

createIcons({
  icons: {
    ArrowDownRight,
    ArrowDown,
    Play,
    Pause,
    Volume2,
    VolumeX,
    Maximize,
    Minimize,
    RotateCcw,
    Rotate3d,
    TicketPercent,
  },
});
const configuration = loadConfig();

byId("flavor-cards").innerHTML = flavors
  .map(
    (flavor, index) => `
  <article class="flavor-card" id="vi-${flavor.id}" data-sku="${flavor.id}" style="--card-tint:${flavor.tint}">
    <h3>Matcha ${flavor.name}</h3><small class='sku-role'>${index === 2 ? "Trong Discovery Box" : "Chủ lực"}</small>
    <div class="card-face">
      <div class="card-front"><span class="flavor-kcal">${flavor.kcal}</span><img src="${media("products/" + flavor.id + "-front.webp")}" width="286" height="700" alt="Mặt trước lon Matcha ${flavor.name}" loading="lazy"><p>${flavor.front}</p></div>
      <div class="card-back" aria-hidden="true" inert><img src="${media("products/" + flavor.id + "-back.webp")}" width="286" height="700" alt="Ảnh gốc mặt sau lon Matcha ${flavor.name}" loading="lazy"><div><strong>Thành phần dự kiến</strong><p>250 ml · 1,5 g Uji Matcha (Kyoto) · ${flavor.ingredients} · 45 mg caffeine · 25 mg L-theanine</p><p>${flavor.detail}</p><strong>${flavor.price}</strong></div></div>
    </div>
    <button class="flip" type="button" aria-pressed="false" aria-label="Lật xem thành phần Matcha ${flavor.name}"><span>${String(index + 1).padStart(2, "0")} / Lật xem thành phần</span><b aria-hidden="true">↻</b></button>
  </article>`,
  )
  .join("");
const openDetails = initDetails(track, reduced);
const questions = [
  [
    "Hiện tại bạn đang ở chặng nào?",
    "Ôn thi THPT",
    "Deadline hoặc thi đại học",
    "Chuẩn bị hồ sơ, phỏng vấn hoặc đi làm",
  ],
  [
    "Bạn muốn đổi nhịp vào lúc nào?",
    "Buổi sáng, cần một vị béo dịu",
    "Chiều–tối, muốn sảng khoái 0 đường",
    "Giữa giờ, muốn một vị thanh mát",
  ],
  [
    "Bạn ưu tiên khẩu vị nào?",
    "Béo dịu từ sữa yến mạch",
    "Có gas sủi nhẹ",
    "Cam quýt Yuzu tươi mát",
  ],
];
const quizPanel = byId("quiz-panel");
const choices = [];
const flavorSelect = byId("voucher-flavor");
flavorSelect.innerHTML =
  '<option value="">Chọn một vị</option>' +
  flavors
    .map(({ id, name }) => `<option value="${id}">Matcha ${name}</option>`)
    .join("");

const voucherCan = byId("voucher-can");
const voucherName = byId("voucher-name");
function syncVoucher() {
  const item = flavors.find((f) => f.id === flavorSelect.value);
  voucherCan.hidden = voucherName.hidden = !item;
  if (item) {
    voucherCan.src = media("products/" + item.id + "-front.webp");
    voucherName.textContent = "Matcha " + item.name;
  }
}
flavorSelect.addEventListener("change", syncVoucher);
function renderQuestion(focus = false) {
  const count = choices.length;
  quizPanel.dataset.step = count;
  const illustrations = [
    ["book-open", "graduation-cap", "briefcase-business"],
    ["sunrise", "sunset", "sun"],
    ["wheat", "bubbles", "citrus"],
  ];

  if (count === questions.length) {
    const votes = [0, 0, 0];
    choices.forEach((choice) => votes[choice]++);
    const index = votes[0] >= 2 ? 0 : votes[1] >= 2 ? 1 : 2;
    const result = flavors[index];
    quizPanel.style.setProperty(
      "--result-art",
      'url("' +
        new URL(media("scenes/" + result.id + "-scene.webp"), location.href)
          .href +
        '")',
    );
    quizPanel.style.setProperty("--result-tint", result.tint);
    const reason =
      votes[index] === 1
        ? "Ba câu trả lời của bạn chia đều cho ba vị. Thử Yuzu trước hoặc khám phá cả ba trong Discovery Box."
        : [
            "Bạn thích khởi đầu nhẹ nhàng. Vị yến mạch béo dịu hợp với khoảng nghỉ buổi sáng.",
            "Bạn nghiêng về vị sủi mát, không đường. Fizz có gas nhẹ cho giờ nghỉ giữa buổi.",
            "Bạn thích đổi vị. Hương cam quýt của Yuzu đem lại vị chua thanh giữa buổi.",
          ][index];
    quizPanel.innerHTML = `<div class="quiz-result"><div><p class="eyebrow">VỊ HỢP NHỊP CỦA BẠN</p><h3 tabindex="-1">Matcha ${result.name}</h3><p class="quiz-reason">${reason}</p><p>${result.kcal} · ${result.short}${index === 2 ? " · Discovery Box 79.000đ" : ""}</p><div class="actions"><a class="button dark" href="#voucher" id="quiz-voucher">Thử vị này · Giảm 5.000đ ↗</a><button class="link-button" type="button" id="test-details">Xem thành phần</button><button type="button" class="link-button" data-back="-1">Làm lại</button></div></div><img src="${media("products/" + result.id + "-front.webp")}" alt="Lon Matcha ${result.name}"></div>`;
    quizPanel.dataset.result = result.id;
    flavorSelect.value = result.id;
    syncVoucher();
    byId("test-details").onclick = (e) => {
      e.stopPropagation();
      openDetails(index);
    };
    byId("quiz-voucher").onclick = () => {
      flavorSelect.value = result.id;
      syncVoucher();
    };
    track("minitest_complete", { sku: result.id });
  } else {
    if (quizPanel.dataset.result) {
      if (flavorSelect.value === quizPanel.dataset.result)
        flavorSelect.value = "";
      delete quizPanel.dataset.result;
      syncVoucher();
    }
    const [question, ...answers] = questions[count];
    quizPanel.innerHTML = `<div class="quiz-progress" aria-label="Câu ${count + 1} trên 3">${[0, 1, 2].map((i) => `<span class="${i <= count ? "filled" : ""}"></span>`).join("")}</div>
      <p class="eyebrow">CÂU ${count + 1} / 3</p><h3 tabindex="-1">${question}</h3><div class="quiz-options">${answers.map((answer, i) => `<button type="button" data-answer="${i}"><i data-lucide="${illustrations[count][i]}"></i><b>${"ABC"[i]}</b>${answer}<span aria-hidden="true">↗</span></button>`).join("")}</div>
      ${count ? '<button type="button" class="link-button" data-back="1">← Câu trước</button>' : ""}`;
  }
  createIcons({
    root: quizPanel,
    icons: {
      BookOpen,
      GraduationCap,
      BriefcaseBusiness,
      Sunrise,
      Sunset,
      Sun,
      Wheat,
      Bubbles,
      Citrus,
    },
  });
  if (
    focus &&
    (count === questions.length || quizPanel.getBoundingClientRect().top < 50)
  )
    quizPanel.scrollIntoView({ block: "start" });
  if (focus) quizPanel.querySelector("h3").focus({ preventScroll: true });
}
quizPanel.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.answer !== undefined)
    choices.push(Number(button.dataset.answer));
  else if (button.dataset.back === "-1") choices.length = 0;
  else choices.pop();
  renderQuestion(true);
});
renderQuestion();
initStory(reduced, openDetails, watchFilm);

initVoucher(configuration, track, disableMeasurement);

const locations = [
  {
    city: "TP. Hồ Chí Minh",
    count: 130,
    areas: [
      [
        "Thủ Đức · Làng ĐH / CNKT",
        "Circle K Võ Văn Ngân",
        "GS25 Khu B KTX ĐHQG",
        "FamilyMart Đặng Văn Bi",
      ],
      [
        "Quận 3 / Quận 10 · UEH / Bách Khoa",
        "Circle K Nguyễn Tri Phương",
        "GS25 Nguyễn Đình Chiểu",
      ],
      [
        "Bình Thạnh · HUTECH / FTU2",
        "Circle K Điện Biên Phủ",
        "GS25 Ung Văn Khiêm",
        "FamilyMart D2",
      ],
    ],
  },
  {
    city: "Hà Nội",
    count: 70,
    areas: [
      [
        "Hai Bà Trưng · NEU / BKHN",
        "Circle K Trần Đại Nghĩa",
        "Circle K Giải Phóng",
      ],
      ["Cầu Giấy · ĐHQGHN / AJC", "Circle K Xuân Thủy", "Circle K Chùa Láng"],
    ],
  },
];
const pinPositions = [
  [
    ["Thủ Đức", 78, 24],
    ["Q.3 / Q.10", 23, 71],
    ["Bình Thạnh", 49, 47],
  ],
  [
    ["Hai Bà Trưng", 70, 67],
    ["Cầu Giấy", 26, 30],
  ],
];
const areaMap = byId("area-map");
areaMap.onclick = (event) => {
  const pin = event.target.closest("button");
  if (!pin) return;
  byId("store-area").value = pin.value;
  renderStores();
};
let currentCity = 0;
byId("cities").innerHTML = locations
  .map(
    ({ city, count }, i) =>
      `<button type="button" data-city="${i}" aria-pressed="${i === 0}">${city} · ${count}</button>`,
  )
  .join("");
function renderStores() {
  for (const button of areaMap.querySelectorAll("button")) {
    button.setAttribute(
      "aria-pressed",
      String(button.value === byId("store-area").value),
    );
  }
  const selected = Number(byId("store-area").value);
  const [, x, y] = pinPositions[currentCity][selected];
  areaMap.style.setProperty("--px", x + "%");
  areaMap.style.setProperty("--py", y + "%");
  const [area, ...stores] =
    locations[currentCity].areas[Number(byId("store-area").value)];
  byId("store-results").innerHTML =
    `<p class="eyebrow">${stores.length} ĐIỂM BÁN</p><h3>${area}</h3><ul>${stores
      .map(
        (store) =>
          `<li><i data-lucide="map-pin"></i><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(store + ", " + locations[currentCity].city)}" target="_blank" rel="noopener noreferrer">${store} ↗</a><small>Sẵn hàng · Nhận mã 5k</small><a class="directions" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(store + ", " + locations[currentCity].city)}"><i data-lucide="navigation"></i>Chỉ đường</a></li>`,
      )
      .join("")}</ul>`;
  createIcons({ root: byId("store-results"), icons: { MapPin, Navigation } });
}
function renderAreas() {
  const pins = pinPositions[currentCity];
  const river = currentCity
    ? "M315 -20 Q200 65 280 126 T310 290"
    : "M150 -30 C110 120 270 2 250 86 S370 160 215 280";
  areaMap.innerHTML =
    `<svg aria-hidden="true" viewBox="0 0 400 250" preserveAspectRatio="none">
 <defs><pattern id="blocks" width="58" height="51" patternUnits="userSpaceOnUse" patternTransform="rotate(24)"><rect width="54" height="46" rx="5" fill="#e4e8d7"/><path d="M24 0V46M24 20H54" stroke="#faf8ef" stroke-width="3"/></pattern></defs>
 <rect width="400" height="250" fill="url(#blocks)"/>
 <path d="M-10 20L66 44L32 108L-10 78M330 163L400 148V251H359Z M150 34l46 15 -14 30 -48 -22Z" fill="#bbd69d"/>
 <path d="${river}" fill="none" stroke="#9ccaCA" stroke-width="24"/>
 <path d="M-20 210L152 123Q167 118 232 115L430 12M64 -30L175 110L345 270M-15 100L206 195L416 172" fill="none" stroke="#fff" stroke-width="10"/>
 <path d="M-20 210L152 123Q167 118 232 115L430 12" fill="none" stroke="#f0cd6b" stroke-width="5"/>
 </svg>` +
    pins
      .map(
        ([name, x, y], i) =>
          '<button type="button" value="' +
          i +
          '" style="left:' +
          x +
          "%;top:" +
          y +
          '%">' +
          name +
          "</button>",
      )
      .join("");

  byId("store-area").innerHTML = locations[currentCity].areas
    .map(([name], i) => `<option value="${i}">${name}</option>`)
    .join("");
  renderStores();
}
byId("store-area").onchange = renderStores;
byId("cities").onclick = (event) => {
  const button = event.target.closest("[data-city]");
  if (!button) return;
  currentCity = Number(button.dataset.city);
  byId("cities")
    .querySelectorAll("button")
    .forEach((item) =>
      item.setAttribute("aria-pressed", String(item === button)),
    );
  renderAreas();
};
renderAreas();

const offers = [
  [
    "single",
    "Lon lẻ dùng thử",
    "29.000đ",
    "Còn 24.000đ với mã tại CVS tham gia.",
  ],
  ["student", "Student Combo", "55.000đ", "Oatmilk + Fizz · Tiết kiệm 3.000đ."],
  [
    "discovery",
    "Discovery Box",
    "79.000đ",
    "Ba vị · Tiết kiệm 8.000đ · Mega Live tuần 6.",
  ],
];
configuration.then(({ shopLinks = {} }) => {
  byId("offers").innerHTML = offers
    .map(
      ([id, name, price, description]) => `
    <article><img src="${media("shop/" + id + ".webp")}" alt="Mockup ${name}" loading="lazy" width="720" height="540"><div><h3>${name}</h3><strong>${price}</strong><p>${description}</p>
    ${publicUrl(shopLinks[id]) ? '<a class="shop-link" target="_blank" rel="noopener">Mở gian hàng ↗</a>' : "<small>TikTok Shop / Shopee Mall dự kiến</small>"}</div></article>`,
    )
    .join("");
  byId("offers")
    .querySelectorAll("article")
    .forEach((article, i) => {
      const link = article.querySelector("a");
      if (link) link.href = publicUrl(shopLinks[offers[i][0]]);
    });
});

document
  .querySelectorAll("[data-gift]")
  .forEach((link) =>
    link.addEventListener("click", () =>
      track("download_gift", { gift: link.dataset.gift }),
    ),
  );
const video = byId("recap-video");
const playFilm = initFilm(video);
const prepareRecap = new IntersectionObserver(
  ([entry]) => {
    if (!entry.isIntersecting) return;
    video.poster = video.dataset.poster;
    byId("recap").style.setProperty(
      "--lineup",
      'url("' + new URL(media("scenes/lineup.webp"), location.href).href + '")',
    );
    prepareRecap.disconnect();
  },
  { rootMargin: "480px" },
);
prepareRecap.observe(byId("recap"));
document.querySelector(".watch-link").addEventListener("click", (event) => {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  watchFilm();
});
function watchFilm() {
  scrollToSection(video, "#recap", {
    center: true,
    onArrival: () => playFilm(true),
  });
}
video.addEventListener("seeking", () => {
  lastTime = video.currentTime;
});

let anchorScroll;
document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (
    !link ||
    link.classList.contains("skip") ||
    reduced.matches ||
    event.defaultPrevented ||
    event.button !== 0 ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.altKey
  ) return;

  const hash = link.hash;
  const target = byId(hash.slice(1));
  if (!target) return;

  event.preventDefault();
  scrollToSection(target, hash);
});

function scrollToSection(target, hash, { center = false, onArrival } = {}) {
  anchorScroll?.abort();
  const controller = new AbortController();
  anchorScroll = controller;
  const stop = () => controller.abort();
  for (const type of ["wheel", "touchstart", "keydown", "popstate"]) {
    window.addEventListener(type, stop, { passive: true, signal: controller.signal });
  }

  const start = window.scrollY;
  const inset =
    parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  const bottomBar = document.querySelector(".bottom-bar");
  function destination() {
    const rect = target.getBoundingClientRect();
    const offset = center
      ? Math.max(0, (window.innerHeight - inset - bottomBar.offsetHeight - rect.height) / 2)
      : 0;
    return Math.max(0, Math.min(
      document.documentElement.scrollHeight - window.innerHeight,
      window.scrollY + rect.top - inset - margin - offset,
    ));
  }
  const end = destination();
  const began = performance.now();
  function scrollFrame(now) {
    if (controller.signal.aborted) return;
    const t = reduced.matches ? 1 : Math.min(1, (now - began) / 620);
    const landing = center ? destination() : end;
    window.scrollTo({ top: start + (landing - start) * t * t * (3 - 2 * t), behavior: "instant" });
    if (t < 1) {
      requestAnimationFrame(scrollFrame);
      return;
    }
    if (location.hash !== hash) history.pushState(null, "", hash);
    if (!target.hasAttribute("tabindex")) {
      target.tabIndex = -1;
      target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
    }
    target.focus({ preventScroll: true });
    controller.abort();
    onArrival?.();
  }
  requestAnimationFrame(scrollFrame);
}

video.addEventListener("timeupdate", () => {
  const delta = video.currentTime - lastTime;
  lastTime = video.currentTime;
  if (!video.seeking && delta > 0 && delta < 1 && consent && !document.hidden)
    watched += delta;
  if (watched > 7.5 && !videoTracked) {
    videoTracked = true;
    track("video_view_50");
  }
});
