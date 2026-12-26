import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./journey.css";

// Each crossing starts and ends in the page gutters, leaving the content clear.
const chapters = [
  [".recap", "#263f25"],
  [".low", "#1e3b20"],
  [".flavors", "#f7f4ec"],
  [".quiz", "#f7f4ec"],
  [".voucher", "#ead27d"],
  [".stores", "#f7f4ec"],
  [".community", "#dcebd4"],
  [".faq", "#f7f4ec"],
  ["footer", "#10391f"],
];
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;

function connect() {
  const nodes = chapters.map(([selector]) => document.querySelector(selector));
  const layer = document.createElement("canvas");
  layer.className = "journey";
  layer.ariaHidden = "true";
  document.body.append(layer);
  const ctx = layer.getContext("2d");
  let w, h, stops, frame, refreshFrame, edge, span, mobile;
  function measure() {
    w = document.documentElement.clientWidth;
    h = window.innerHeight;
    mobile = w <= 760;
    const scale = Math.min(1.75, window.devicePixelRatio);
    layer.width = Math.round(w * scale);
    layer.height = Math.round(h * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    edge = mobile ? 9 : Math.min(70, w * 0.024);
    span = mobile ? 29 : Math.min(47, w * 0.032);
    const previous = stops;
    stops = nodes.map(
      (node) => node.getBoundingClientRect().top + window.scrollY,
    );
    if (previous?.some((y, i) => Math.abs(stops[i] - y) > 1)) {
      cancelAnimationFrame(refreshFrame);
      refreshFrame = requestAnimationFrame(() => ScrollTrigger.refresh());
    }
    schedule();
  }
  function leaf(x, y, angle, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(size, size);
    const color = ctx.createLinearGradient(-1, -0.35, 0.8, 0.55);
    color.addColorStop(0, "#264d23");
    color.addColorStop(0.5, "#689835");
    color.addColorStop(1, "#c0cc52");
    ctx.fillStyle = color;
    ctx.shadowColor = "#1a3e2440";
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 3;
    ctx.beginPath();
    ctx.moveTo(-1, 0);
    ctx.bezierCurveTo(-0.6, -0.64, 0.2, -0.38, 1, -0.09);
    ctx.bezierCurveTo(0.54, 0.35, -0.35, 0.74, -1, 0);
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = "#e5efab";
    ctx.lineWidth = 0.045;
    ctx.beginPath();
    ctx.moveTo(-1.2, 0.06);
    ctx.quadraticCurveTo(-0.3, -0.13, 0.83, -0.06);
    ctx.stroke();
    ctx.restore();
  }
  function draw() {
    frame = 0;
    const scroll = window.scrollY;
    ctx.clearRect(0, 0, w, h);
    const focus = h * 0.54;
    const first = stops[0] - scroll;
    if (first > h + span) return;
    const remaining = Math.max(
      0,
      document.documentElement.scrollHeight - h - scroll,
    );
    const last = stops.at(-1) - scroll;
    const cursor =
      remaining < 220 ? mix(last + 165, focus, smooth(remaining / 220)) : focus;
    const reach = Math.min(145, h * 0.175);
    let marker;
    for (let i = 0; i < stops.length; i++) {
      const top = stops[i] - scroll;
      const next =
        (stops[i + 1] ?? document.documentElement.scrollHeight) - scroll;
      if (top > h + span || next < 0) continue;
      const reverse = i % 2 === 1;
      const start = reverse ? w - edge : edge;
      const end = w - start;
      const dark = i === 0 || i === 1 || i === 8;
      const line = dark ? "#eccb72" : "#709252";
      const a = top - (i === 0 ? 0 : span);
      const b = top + span;
      const t = clamp((cursor - top + reach) / (2 * reach));
      const u = smooth(t);
      // The leaf follows a sinuous line and the next section rises beneath it.
      const point = (v) => ({
        x: mix(start, end, v),
        y:
          mix(a, b, v) +
          Math.sin(v * Math.PI * 2) *
            span *
            (i === 0 ? 0.18 : 0.34 + 0.34 * Math.sin(u * Math.PI)),
      });
      if (top >= -span) {
        ctx.beginPath();
        ctx.moveTo(reverse ? w : 0, a);
        for (let j = 0; j <= 80; j++) {
          const p = point(j / 80);
          ctx.lineTo(p.x, p.y);
        }
        ctx.lineTo(reverse ? 0 : w, b);
        ctx.lineTo(reverse ? 0 : w, b + 1);
        ctx.lineTo(reverse ? w : 0, b + 1);
        ctx.closePath();
        ctx.fillStyle = chapters[i][1];
        ctx.fill();
        // Fill the space above the curve when the new background starts at the seam.
        if (i > 0) {
          ctx.beginPath();
          ctx.moveTo(reverse ? w : 0, a);
          for (let j = 0; j <= 80; j++) {
            const p = point(j / 80);
            ctx.lineTo(p.x, p.y);
          }
          ctx.lineTo(reverse ? 0 : w, b);
          ctx.lineTo(reverse ? 0 : w, a);
          ctx.closePath();
          ctx.fillStyle = chapters[i - 1][1];
          ctx.fill();
        }
        function trace(amount, opacity, offset) {
          ctx.beginPath();
          for (let j = 0; j <= 80; j++) {
            const v = (amount * j) / 80;
            const p = point(v);
            ctx.lineTo(p.x, p.y + Math.sin(v * Math.PI) * offset);
          }
          ctx.strokeStyle = line;
          ctx.globalAlpha = opacity;
          ctx.lineWidth = offset ? 1 : 1.6;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        trace(1, 0.32, 0);
        trace(1, 0.28, span * (0.56 + 0.26 * Math.sin(u * Math.PI)));
        trace(u, 0.94, 0);
        if (t > 0 && t < 1) {
          const p = point(u);
          marker = [
            p.x,
            p.y,
            Math.PI / 2 +
              (((reverse ? 1 : -1) * Math.PI) / 2) * Math.sin(t * Math.PI) +
              Math.sin(u * Math.PI * 2) * 0.38,
            (mobile ? 8 : 15) + (mobile ? 9 : 14) * Math.sin(t * Math.PI),
          ];
        }
      }
      const bottom = next - (i === stops.length - 1 ? 0 : span);
      ctx.beginPath();
      ctx.moveTo(end, b);
      ctx.lineTo(end, bottom);
      ctx.strokeStyle = line;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.22;
      ctx.stroke();
      ctx.globalAlpha = 1;
      const exit = i === stops.length - 1 ? bottom : next - reach;
      if (cursor >= top + reach && cursor <= exit) {
        const v = (cursor - top - reach) / Math.max(1, exit - top - reach);
        marker = [
          end,
          mix(b, bottom, v),
          Math.PI / 2 + 0.5 * Math.sin(v * 2 * Math.PI),
          mobile ? 8 : 15,
        ];
      }
    }
    if (marker) leaf(...marker);
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  const observer = new ResizeObserver(measure);
  nodes.forEach((n) => observer.observe(n));
  observer.observe(document.getElementById("top"));
  window.addEventListener("resize", measure);
  window.addEventListener("scroll", schedule, { passive: true });
  measure();
  return () => {
    observer.disconnect();
    cancelAnimationFrame(refreshFrame);
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", measure);
    window.removeEventListener("scroll", schedule);
    layer.remove();
  };
}

export function initJourney() {
  const cleanup = connect();
  const small = matchMedia("(max-width:760px)").matches;
  function enter(selector, from, finish = "top 67%") {
    gsap.utils.toArray(selector).forEach((element, i) => {
      const props = typeof from === "function" ? from(i) : from;
      gsap.from(element, {
        ...props,
        ease: "power2.out",
        scrollTrigger: {
          trigger: element,
          start: "clamp(top 99%)",
          end: "clamp(" + finish + ")",
          scrub: true,
          invalidateOnRefresh: true,
        },
      });
    });
  }
  enter(".recap-grid>div:first-child", {
    y: 48,
    scale: 0.93,
    transformOrigin: "left center",
  });
  enter(
    ".recap-grid .film",
    { rotation: small ? 3 : 9, scale: 0.78, y: 66 },
    "top 47%",
  );
  enter(".low-grid>div:first-child,.split-heading,.faq h2", {
    y: 35,
    clipPath: "inset(0% 0% 80% 0%)",
  });
  enter(".low-cards article", (i) => ({
    y: 40 + i * 14,
    rotationX: 24,
    transformPerspective: 850,
  }));
  enter(".flavor-card", (i) => ({
    rotation: (i - 1) * 6,
    y: small ? 45 : 65 + 28 * Math.abs(i - 1),
    scale: 0.91,
    transformOrigin: "50% 100%",
  }));
  enter(".quiz-panel", {
    y: 46,
    rotationX: -14,
    transformPerspective: 850,
    transformOrigin: "50% 0%",
  });
  enter(".voucher-copy", {
    scale: 0.87,
    y: 44,
    transformOrigin: "left center",
  });
  enter("#voucher-form", { rotation: small ? 2 : 5, y: 54, scale: 0.92 });
  enter(".locator", { y: 40, scale: 0.94 });
  enter(".offers article,.community-grid article", (i) => ({
    y: small ? 40 : 36 + i * 22,
    scale: 0.94,
  }));
  enter(".gifts a", (i) => ({ rotation: i ? 2 : -2, y: 30 }));
  enter(".faq details", (i) => ({ y: 18 + i * 4 }));
  enter(".footer-grid", { y: 12, opacity: 0.6 }, "top 85%");
  return cleanup;
}
