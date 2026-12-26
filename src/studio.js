import { createFlight } from "./flight.js";
import { initJourney } from "./journey.js";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { flavors, media } from "./campaign.js";

gsap.registerPlugin(ScrollTrigger);
const get = (id) => document.getElementById(id);
const clamp = (value) => Math.max(0, Math.min(1, value));
const smooth = (value) => value * value * (3 - 2 * value);
const mix = (a, b, t) => a + (b - a) * t;
const TAU = 2 * Math.PI;

export function initStory(reduced, openDetails, watchFilm) {
  const stage = get("studio");
  const hero = get("top");
  const canvas = get("can-canvas");
  const flight = createFlight(canvas, stage, hero);
  let flying = false;
  const plates = [...stage.querySelectorAll(".set-photo")];
  const intro = get("intro");
  const story = get("story-text");
  const hint = get("studio-hint");
  const next = get("next-scene");
  const mobile = matchMedia("(max-width:760px)");
  let width,
    height,
    engine,
    trigger,
    visible = true;
  let scene = 0,
    position = 0,
    target = 0,
    spin = 0,
    wantedSpin = 0,
    pitch = 0;
  let frame,
    drag,
    loaded = false,
    lastTick = 0;
  let arrival = reduced.matches ? 1 : 0;
  const opening = performance.now();
  let mx = 0,
    my = 0,
    mouseX = 0,
    mouseY = 0;
  stage.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || drag || reduced.matches) return;
    const rect = stage.getBoundingClientRect();
    mx = (e.clientX - rect.left) / width - 0.5;
    my = (e.clientY - rect.top) / height - 0.5;
    schedule();
  });
  stage.addEventListener("pointerleave", () => {
    mx = my = 0;
    schedule();
  });
  const wave = document.createElement("div");
  wave.className = "matcha-wave";
  stage.querySelector(".studio-art").append(wave);
  const line = document.createElement("div");
  line.className = "scene-line";
  stage.append(line);
  const interlude = document.createElement("div");
  interlude.className = "scene-caption";
  interlude.setAttribute("aria-hidden", "true");
  stage.append(interlude);

  const fallback = get("fallback-cans");
  fallback.innerHTML = flavors
    .map(
      ({ id }) =>
        `<img src="${media("products/" + id + "-front.webp")}" alt="">`,
    )
    .join("");
  const controls = ["Cả 3 vị", ...flavors.map((item) => item.name)].map(
    (name, index) => {
      const button = document.createElement("button");
      button.textContent = name;
      button.onclick = () => go(index);
      get("flavor-buttons").append(button);
      return button;
    },
  );

  function preload() {
    if (loaded) return;
    loaded = true;
    for (const plate of plates.slice(1)) {
      plate.style.backgroundImage =
        'url("' +
        media("scenes/" + plate.dataset.ingredient + "-scene.webp") +
        '")';
    }
  }
  function show(index) {
    const flavor = flavors[index - 1];
    intro.hidden = !!flavor;
    story.hidden = !flavor;
    stage.dataset.scene = index;
    if (flavor) {
      get("stage-number").textContent = "UJI MATCHA   /   0" + index;
      get("stage-label").textContent = "Matcha " + flavor.name;
      get("stage-counter").textContent =
        flavor.short +
        " · " +
        flavor.kcal +
        ".\n" +
        flavor.detail.replace("Low-GI", "Low‑GI") +
        ".";
      stage.style.setProperty("--flavor", flavor.tint);
    }
    controls.forEach((button, i) =>
      button.setAttribute("aria-pressed", String(i === index)),
    );
    next.querySelector("span").textContent =
      index === 3 ? "Xem phim 15 giây" : "Cuộn để khám phá";
    scene = index;
    wantedSpin = spin = pitch = 0;
    fallback.classList.remove("back");
    fallback.querySelectorAll("img").forEach((img, i) => {
      img.src = media("products/" + flavors[i].id + "-front.webp");
    });
  }

  function groupPose(i) {
    const ratio = width / height;
    const small = mobile.matches;
    const center = small ? 0.5 : 0.698;
    const ground = (small ? 0.759 : 0.713) + (i === 1 ? 0.014 : 0);
    const h =
      Math.min(small ? 0.342 : 0.54, (small ? 0.61 : 0.293) * ratio) *
      (i === 1 ? 1 : 0.94);
    const offset = (h / ratio) * 0.428;
    return {
      x: center + (i - 1) * offset,
      y: ground - h / 2,
      h,
      ground,
      z: i === 1 ? 2 : 0,
      roll: (1 - i) * 0.008,
      yaw: (i - 1) * 0.062,
    };
  }

  function pose(i, at) {
    const base = groupPose(i);
    // Land each can on the plinth in turn as the studio opens.
    const enter =
      (1 - smooth(clamp((arrival - Math.abs(i - 1) * 0.11) / 0.89))) *
      (1 - clamp(at));
    base.y -= enter * 0.085;
    base.yaw += enter * (i - 1.26) * 0.54;
    base.roll += enter * (1 - i) * 0.15;
    const small = mobile.matches;
    const phase = at - (i + 1);
    const amount = clamp(Math.abs(phase));
    const shift = smooth(clamp(at));
    const heightRatio = width / height;
    const full = Math.min(
      small ? 0.402 : 0.648,
      (small ? 0.78 : 0.4) * heightRatio,
    );
    const focus = 1 - smooth(clamp((amount - 0.19) / 0.74));
    const sweep = Math.sin(Math.PI * amount);
    const center = small ? 0.5 : 0.712;
    const selected = scene === 0 || i === scene - 1;
    // The first can lifts from the plinth. Later pairs pass at different depths.
    const launch = i === 0 && at < 1;
    const travel = launch
      ? 0
      : Math.sign(phase) * smooth(amount) * (small ? 0.49 : 0.31);
    const h = launch
      ? mix(base.h, full, shift) + sweep * 0.125
      : mix(base.h, full * focus, shift);
    const x =
      mix(
        base.x,
        center - travel + (at < 1 && i === 2 ? 0.18 * (1 - at) : 0),
        shift,
      ) +
      (launch ? 0.074 * sweep : 0) +
      (1 - arrival) * (i - 1) * 0.078;
    const y =
      mix(
        base.y,
        (small ? 0.572 : 0.477) - Math.sin(phase * Math.PI) * 0.167,
        shift,
      ) -
      0.095 * enter -
      (launch ? sweep * 0.095 : 0);
    return {
      x,
      y,
      h,
      z: mix(base.z, 4 * focus - 2 * phase, shift),
      ground: mix(base.ground, small ? 0.8 : 0.845, shift),
      yaw:
        mix(base.yaw, phase * TAU * 0.82, shift) +
        (selected ? spin : 0) +
        enter * (i - 1) * 1.55,
      pitch:
        0.06 +
        shift * 0.06 +
        (selected ? pitch : 0) +
        sweep * 0.29 +
        mouseY * 0.07,
      roll:
        mix(
          base.roll,
          (i === 1 ? 0.133 : -0.133) + Math.sin(phase * Math.PI) * 0.51,
          shift,
        ) +
        0.32 * enter * (1 - i) +
        mouseX * 0.035,
      contact: (1 - shift * 0.67) * (1 - enter) * (1 - sweep),
    };
  }
  function draw(time) {
    frame = 0;
    if (!visible && !flying) return;
    const dt = Math.min(0.17, (time - lastTick) / 1000);
    lastTick = time;
    const t = reduced.matches ? 1 : 1 - Math.exp(-dt * 11);
    arrival = reduced.matches ? 1 : clamp((time - opening) / 1100);
    mouseX = mix(mouseX, mx, t);
    mouseY = mix(mouseY, my, t);
    position = mix(position, target, t);
    spin = mix(spin, wantedSpin, drag ? 1 : t);
    if (Math.abs(target - position) < 0.0005) position = target;
    if (Math.abs(spin - wantedSpin) < 0.001) spin = wantedSpin;
    if (!drag) pitch = mix(pitch, 0, t);
    const index = Math.round(position);
    if (index !== scene) show(index);
    const change = Math.abs(position - index);
    const outgoing = scene ? story : intro;
    const phase = position - Math.floor(position);
    const surge = Math.sin(phase * Math.PI);
    const chapter = Math.min(2, Math.floor(position));
    if (interlude.dataset.chapter !== String(chapter)) {
      interlude.dataset.chapter = chapter;
      interlude.innerHTML =
        "<small>0" +
        (chapter + 1) +
        " / 03 &nbsp; · &nbsp; UJI MATCHA</small><strong>" +
        flavors[chapter].name +
        "</strong>";
    }
    interlude.style.opacity = smooth(clamp((surge - 0.875) * 8));
    interlude.style.transform =
      "translateY(-50%) translateX(" + (0.5 - phase) * 32 + "%)";
    const cx = mobile.matches ? "50%" : "71%",
      cy = mobile.matches ? "57%" : "47%";
    outgoing.style.opacity = smooth(clamp(1 - change * 2.92));
    outgoing.style.transform =
      "perspective(900px) translateY(" +
      (index - position) * 140 +
      "px) rotateX(" +
      (position - index) * 46 +
      "deg)";
    line.style.transform = "scaleX(" + position / 3 + ")";
    wave.style.opacity = surge ** 2;
    wave.style.background =
      "radial-gradient(circle at " +
      cx +
      " " +
      cy +
      ",transparent " +
      phase * 76 +
      "%,#faffd2a0 " +
      (phase * 76 + 1) +
      "%,#96b23d75 " +
      (phase * 76 + 4) +
      "%,transparent " +
      (phase * 76 + 12) +
      "%)";
    plates.forEach((plate, i) => {
      const delta = position - i;
      plate.style.opacity = delta >= -1 && delta < 1 ? 1 : 0;
      plate.style.clipPath =
        delta < 0
          ? "circle(" +
            Math.max(0, 1 + delta) * 115 +
            "% at " +
            cx +
            " " +
            cy +
            ")"
          : "none";
      plate.style.transform =
        "scale(" + (1 + 0.19 * Math.min(1, Math.abs(delta))) + ")";
    });
    const poses = flying
      ? flight.route(flying, width, height, pose(2, 3))
      : flavors.map((_, i) => pose(i, position));
    if (engine) {
      engine.render(poses, {
        departure: flying?.launch ?? 0,
        position,
        arrival,
        mouseX,
        mouseY,
        small: mobile.matches,
      });
      fallback.hidden = true;
    } else
      poses.forEach(({ x, y, h, roll }, i) => {
        const img = fallback.children[i];
        img.style.left = x * 100 + "%";
        img.style.top = y * 100 + "%";
        img.style.height = h * 100 + "%";
        img.style.transform = "translate(-50%,-50%) rotate(" + -roll + "rad)";
      });
    if (
      Math.abs(mx - mouseX) + Math.abs(my - mouseY) > 0.003 ||
      flight.animating() ||
      arrival < 1 ||
      position !== target ||
      spin !== wantedSpin ||
      (!drag && Math.abs(pitch) > 0.001)
    )
      schedule();
  }
  function schedule() {
    if (!frame && (visible || flying)) frame = requestAnimationFrame(draw);
  }
  function follow() {
    const wasFlying = flying;
    flying = flight.update(
      Boolean(engine && trigger && !reduced.matches),
      height,
    );
    if (wasFlying && !flying && visible) position = target;
    if (flying || wasFlying) schedule();
  }
  new MutationObserver(follow).observe(get("quiz-panel"), { childList: true });
  get("voucher-flavor").addEventListener("change", follow);
  get("quiz-panel").addEventListener("click", follow);
  new MutationObserver(follow).observe(get("flavor-cards"), {
    attributes: true,
    attributeFilter: ["class"],
    subtree: true,
  });
  window.addEventListener("scroll", follow, { passive: true });
  ScrollTrigger.addEventListener("refresh", follow);
  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    engine?.resize(width, height);
    follow();
    schedule();
  }
  function go(i) {
    preload();
    if (trigger) {
      const y = mix(trigger.start, trigger.end, i / 3);
      window.scrollTo({
        top: y,
        behavior: reduced.matches ? "instant" : "smooth",
      });
    } else {
      target = i;
      schedule();
    }
  }
  function bindScroll() {
    trigger?.kill();
    trigger = null;
    if (reduced.matches || hero.offsetHeight <= stage.offsetHeight + 3) return;
    trigger = ScrollTrigger.create({
      trigger: hero,
      start: () => "top " + getComputedStyle(stage).top,
      end: () => "+=" + (hero.offsetHeight - stage.offsetHeight),
      invalidateOnRefresh: true,
      snap: {
        snapTo: (value, storyTrigger) => {
          const step = value * 3;
          if (Math.abs(step - Math.round(step)) < 0.09) return value;
          return (
            (storyTrigger.direction > 0 ? Math.ceil(step) : Math.floor(step)) /
            3
          );
        },
        delay: 0.18,
        inertia: false,
        duration: { min: 0.5, max: 0.85 },
        ease: "power2.inOut",
      },
      onUpdate: (self) => {
        preload();
        const raw = self.progress * 3;
        const step = Math.floor(raw);
        target = step + smooth(clamp((raw - step - 0.11) / 0.78));
        schedule();
      },
    });
  }
  next.onclick = () =>
    scene === 3 ? watchFilm() : go(scene + 1);
  function flip() {
    if (engine) {
      wantedSpin = Math.round(wantedSpin / Math.PI) * Math.PI + Math.PI;
      schedule();
    } else if (scene) {
      const back = fallback.classList.toggle("back");
      fallback.children[scene - 1].src = media(
        "products/" +
          flavors[scene - 1].id +
          (back ? "-back.webp" : "-front.webp"),
      );
    }
  }
  hint.onclick = flip;
  get("turn").onclick = () => {
    if (scene) openDetails(scene - 1);
  };
  canvas.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { x: event.clientX, y: event.clientY, yaw: spin };
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add("grabbing");
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!drag || !event.isPrimary) return;
    wantedSpin =
      drag.yaw + ((event.clientX - drag.x) * TAU) / Math.min(width * 0.62, 420);
    pitch = Math.max(-0.6, Math.min(0.6, (event.clientY - drag.y) * 0.005));
    schedule();
  });
  canvas.addEventListener("lostpointercapture", () => {
    drag = null;
    canvas.classList.remove("grabbing");
    schedule();
  });
  canvas.addEventListener("keydown", (e) => {
    if (!["ArrowRight", "ArrowLeft", "Home"].includes(e.key)) return;
    e.preventDefault();
    wantedSpin =
      e.key === "Home"
        ? 0
        : wantedSpin + (e.key === "ArrowLeft" ? -0.31 : 0.31);
    schedule();
  });
  function fallbackMode() {
    engine = null;
    document.body.classList.remove("has-flight");
    canvas.hidden = hint.hidden = true;
    fallback.hidden = false;
    resize();
  }
  // Tie the text, the film and the hands-on blocks to the same scroll timeline.
  const motion = gsap.matchMedia();
  motion.add("(prefers-reduced-motion: no-preference)", () => {
    gsap.from("#intro > *", {
      y: 22,
      opacity: 0,
      stagger: 0.085,
      duration: 0.75,
      ease: "power3.out",
      clearProps: "transform,opacity",
    });
    gsap.fromTo(
      ".card-front img",
      { y: 24, rotation: -14 },
      {
        y: -10,
        rotation: 3,
        stagger: 0.12,
        ease: "none",
        scrollTrigger: {
          trigger: ".flavor-grid",
          start: "top bottom",
          end: "bottom top",
          scrub: 0.55,
        },
      },
    );
    return initJourney();
  });
  show(0);
  resize();
  bindScroll();
  reduced.addEventListener("change", () => {
    target = scene;
    bindScroll();
    follow();
    schedule();
  });
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(stage);
  canvas.addEventListener("webglcontextlost", fallbackMode);
  const start3D = () =>
    import("./cans.js")
      .then(async ({ createCans }) => {
        engine = await createCans(canvas);
        document.body.classList.add("has-flight");
        ScrollTrigger.refresh();
        canvas.hidden = hint.hidden = false;
        resize();
      })
      .catch(fallbackMode)
      .finally(() => {
        if ("requestIdleCallback" in window)
          requestIdleCallback(preload, { timeout: 1800 });
        else setTimeout(preload, 750);
      });
  if (document.readyState === "complete") start3D();
  else window.addEventListener("load", start3D, { once: true });
}
