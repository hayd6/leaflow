const clamp = (x) => Math.max(0, Math.min(1, x));
function ease(value) {
  const x = clamp(value);
  return x * x * (3 - 2 * x);
}
const mix = (a, b, t) => a + (b - a) * t;
const tau = Math.PI * 2;

// Reuse the studio camera and meshes. Only their screen-space coordinates change.
export function createFlight(canvas, stage, hero) {
  const images = [...document.querySelectorAll(".card-front img")];
  const grid = document.getElementById("flavor-cards");
  const cards = images.map((img) => img.closest(".flavor-card"));
  const anchor = canvas.nextSibling;
  let active = false;
  const panel = document.getElementById("quiz-panel");
  const voucher = document.getElementById("voucher");
  const dock = document.getElementById("voucher-can");
  const select = document.getElementById("voucher-flavor");
  let result,
    started = 0;
  function animating() {
    return !!result && active && performance.now() - started < 1150;
  }

  // Track the real layout so wrapping text, opening the terms and resizing
  // all move the landing point together with the voucher.
  function resultRoute(top, width, height) {
    const a = result.getBoundingClientRect();
    const b = dock.getBoundingClientRect();
    const startX = a.left + a.width / 2;
    const startY = a.top + a.height / 2 - top;
    const endX = b.left + b.width / 2;
    const endY = b.top + b.height / 2 - top;
    const narrow = width <= 760;
    const first = cards.findIndex(
      (card) => card.dataset.sku === panel.dataset.result,
    );
    const last = cards.findIndex((card) => card.dataset.sku === select.value);
    const entered = ease((performance.now() - started - 60) / 1040);
    const lift = Math.sin(entered * Math.PI);
    const offset = top + 26 - panel.getBoundingClientRect().top;
    const progress = ease(
      offset /
        Math.max(100, offset + voucher.getBoundingClientRect().top - top - 14),
    );
    const arc = Math.sin(progress * Math.PI);
    const travelX = mix(startX, endX, progress);
    const side = narrow ? width - 24 : endX + Math.min(78, width * 0.07);
    const x =
      mix(width * (0.25 + first * 0.25), travelX, entered) +
      lift * width * 0.09 +
      (side - travelX) * arc ** (narrow ? 0.65 : 1.3);
    const y =
      mix(-a.height * 0.52, mix(startY, endY, progress), entered) +
      lift * height * 0.09;
    const h =
      mix(a.height, b.height, progress) *
      (0.55 + 0.45 * entered) *
      (1 - arc * (narrow ? 0.49 : 0.18));
    const poses = cards.map(() => ({ h: 0 }));
    const sku = progress < 0.5 ? first : last;
    if (sku >= 0)
      poses[sku] = {
        x: x / width,
        y: y / height,
        h: h / height,
        z: 4,
        yaw: tau * (entered + progress),
        pitch: 0.07 + lift * 0.38 + arc * 0.15,
        roll:
          mix(0.12, -0.14, progress) +
          lift * 0.52 -
          arc * (narrow ? 0.17 : 0.38),
        ground: (y + h * 0.51) / height,
        contact: 0.65 * (1 - arc) * entered,
      };
    return poses;
  }

  function update(enabled, height) {
    const top = parseFloat(getComputedStyle(stage).top);
    const distance = top + height - hero.getBoundingClientRect().bottom;
    const current = panel.querySelector(".quiz-result img");
    if (current !== result) {
      result = current;
      started = performance.now();
    }
    const quiz = Boolean(
      enabled &&
      result &&
      !dock.hidden &&
      panel.getBoundingClientRect().top < top + height &&
      dock.getBoundingClientRect().bottom > top,
    );

    const flying =
      quiz ||
      (enabled && distance > 0 && grid.getBoundingClientRect().bottom > top);
    if (
      active !== flying ||
      quiz !== document.body.classList.contains("result-flight")
    ) {
      document.body.classList.toggle("result-flight", quiz);
      images.forEach((img) => (img.style.opacity = flying && !quiz ? "0" : ""));
    }
    if (active !== flying) {
      active = flying;
      if (active) {
        document.body.append(canvas);
        canvas.inert = true;
        canvas.classList.add("flying");
      } else {
        stage.insertBefore(canvas, anchor);
        canvas.inert = false;
        canvas.classList.remove("flying");
        canvas.style.removeProperty("top");
        canvas.style.removeProperty("height");
      }
    }
    if (!active) return null;
    canvas.style.top = top + "px";
    canvas.style.height = height + "px";
    const launch = ease(distance / (height * 0.48));
    return { launch, top, distance, quiz };
  }
  function route({ launch, top, distance, quiz }, width, height, origin) {
    if (quiz) return resultRoute(top, width, height);
    const small = width <= 760;
    const lane = Math.min(width * (small ? 0.18 : 0.16), small ? 76 : 245);
    const travel = distance / height;
    const swing = Math.sin(travel * 4);
    const x = width - lane * (small ? 0.42 + 0.02 * swing : 0.5 + 0.07 * swing);
    const y = height * (0.43 + 0.105 * Math.sin(travel * 3.6));
    const size = Math.min(height * 0.36, lane * (small ? 1.28 : 1.38));
    const targets = images.map((img) => img.getBoundingClientRect());
    // Normalize the spin against the first landing so tall sections don't add extra turns.
    const landing =
      distance + targets[0].top + targets[0].height / 2 - top - height * 0.6;
    const stacked = targets[2].top - targets[0].top > height * 0.45;
    const extraTurn = stacked
      ? tau * ease((distance - landing) / (targets[2].top - targets[0].top))
      : 0;
    const turn =
      extraTurn +
      mix(
        origin.yaw % tau,
        tau * 2.15,
        clamp(distance / Math.max(height, landing)),
      );
    return targets.map((rect, i) => {
      const lead = i === 2;
      const tx = rect.left + rect.width / 2;
      const ty = rect.top + rect.height / 2 - top;
      const progress = ease((height * 1.05 - ty) / (height * 0.45));
      const arc = Math.sin(Math.PI * progress);
      const emerge = lead ? 1 : ease(progress * 4);
      if (
        !emerge ||
        cards[i].classList.contains("flipped") ||
        ty < -rect.height
      )
        return { h: 0 };
      const px = mix(x, tx, progress);
      const py = Math.min(
        ty - arc * Math.min(42, height * 0.06),
        mix(y, ty, progress) + arc * height * (0.04 + 0.01 * i),
      );
      const yaw = mix(turn, tau * (stacked && i > 0 ? 4 : 3), progress);
      const tilt = 0.24 * Math.sin(travel * 5) + (1 - i) * arc * 0.38;
      const h = mix(size, rect.height, progress) + arc * size * 0.08;
      return {
        x: mix(origin.x, px / width, launch),
        y: mix(origin.y, py / height, launch),
        h: mix(origin.h, h / height, launch) * emerge,
        yaw,
        pitch:
          mix(origin.pitch, 0.19 * Math.cos(travel * 4), launch) *
            (1 - progress) +
          0.055 * progress,
        roll: mix(origin.roll, tilt, launch) * (1 - progress),
        z: lead ? 4 : 2 - i,
        ground: mix(
          origin.ground,
          (ty + rect.height * 0.51) / height,
          progress,
        ),
        contact: origin.contact * (1 - launch) + 0.45 * progress ** 5,
      };
    });
  }
  return { update, route, animating };
}
