import { voucherPayload, flavors, media } from "./campaign.js";

const get = (id) => document.getElementById(id);
const bucket = "leaflow-vouchers-v1";
const memory = new Map();
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function loadIssues() {
  try {
    const values = JSON.parse(localStorage.getItem(bucket) || "[]");
    for (const [key, voucher] of values) {
      if (
        /^LF5K-[A-Z2-9]{4}$/.test(voucher.code) &&
        Number.isFinite(voucher.expires)
      )
        memory.set(key, voucher);
    }
  } catch {
    /* Storage may be unavailable during private browsing. */
  }
}

async function keyForPhone(phone) {
  if (!crypto.subtle) return phone; // Insecure local preview: in-memory only.
  const input = new TextEncoder().encode("leaflow-demo-v1/" + phone);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", input));
  return Array.from(digest, (n) => n.toString(16).padStart(2, "0")).join("");
}

function issue(key, flavor) {
  loadIssues();
  const existing = memory.get(key);
  if (existing) return { voucher: existing, fresh: false };
  if (memory.size >= 2000) return {};
  const used = new Set([...memory.values()].map((item) => item.code));
  let code;
  do {
    code =
      "LF5K-" +
      Array.from(
        crypto.getRandomValues(new Uint8Array(4)),
        (n) => alphabet[n % alphabet.length],
      ).join("");
  } while (used.has(code));
  const expires = new Date();
  expires.setDate(expires.getDate() + 7);
  expires.setHours(23, 59, 59, 999);
  const voucher = { code, expires: expires.getTime(), flavor };
  memory.set(key, voucher);
  try {
    if (crypto.subtle)
      localStorage.setItem(bucket, JSON.stringify([...memory]));
  } catch {
    /* Keep the current session usable if storage is full. */
  }
  return { voucher, fresh: true };
}

export function initVoucher(configuration, track, disableMeasurement) {
  const form = get("voucher-form");
  const age = get("age");
  const fields = get("voucher-fields");
  const dialog = get("voucher-dialog");
  const result = get("voucher-result");
  const phone = get("phone");
  const submit = form.querySelector("[type=submit]");
  let countdown;

  function updateAgeGate() {
    const underage = age.value === "under16";
    fields.disabled = !age.value || underage;
    fields.hidden = underage;
    get("age-note").hidden = !underage;
    get("reminder").hidden = age.value !== "18+";
    if (age.value !== "18+") form.elements.reminder.checked = false;
    if (fields.disabled) {
      phone.value = "";
      form.elements.terms.checked = false;
    }
    if (underage) disableMeasurement();
  }
  age.onchange = updateAgeGate;
  updateAgeGate();

  dialog.addEventListener("close", () => clearInterval(countdown));
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (fields.disabled || submit.disabled || !form.reportValidity()) return;
    submit.disabled = true;
    try {
      const key = await keyForPhone(phone.value);
      if (fields.disabled || !form.reportValidity()) return;
      const { voucher, fresh } = issue(key, get("voucher-flavor").value);
      phone.value = "";
      if (!voucher) {
        result.textContent = "Đã hết 2.000 mã dùng thử trong bản demo này.";
        dialog.showModal();
        return;
      }
      if (fresh)
        track("voucher_issued", {
          sku: voucher.flavor,
          age_group: age.value,
          no_retarget: age.value !== "18+",
          reminder_opt_in:
            age.value === "18+" && form.elements.reminder.checked,
        });
      const expires = new Date(voucher.expires);
      const expired = Date.now() > expires;
      const item = flavors.find((f) => f.id === voucher.flavor) || flavors[0];
      dialog.style.setProperty("--ticket", item.tint);
      dialog.classList.toggle("issued", fresh);
      result.innerHTML = `<div class="ticket-banner"><img src="${media("products/" + item.id + "-front.webp")}" alt=""><p class="eyebrow">${fresh ? "MÃ MÔ PHỎNG" : "MÃ ĐÃ CẤP CHO SỐ NÀY"}</p>
        <h2>Giảm 5.000đ</h2><p>Matcha ${item.name} · 250 ml</p></div><div class="ticket-stub"><p><strong class="voucher-code">${voucher.code}</strong></p>
        <canvas id="voucher-qr" aria-label="QR của mã voucher mô phỏng"></canvas>
        <p>Hết hạn lúc 23:59 ngày ${expires.toLocaleDateString("vi-VN")}</p><p id="countdown"></p></div>
        <p>Dùng cho 01 lon lẻ. Không tự động gia hạn. Không cộng dồn với Student Combo, giảm 15% hoặc mua 2 tặng 1.</p>
        <div class="actions"><a class="button dark" id="save-qr" download="${voucher.code}.png" hidden>Tải QR</a>
        <button class="button outline" id="save-code">Sao chép mã</button><a href="#diem-ban" id="voucher-stores">Xem điểm bán ↗</a></div>`;
      const qr = get("voucher-qr");
      const tick = () => {
        const min = Math.ceil((voucher.expires - Date.now()) / 60000);
        get("countdown").textContent =
          min <= 0
            ? "Mã đã hết hạn"
            : `Còn ${Math.floor(min / 1440)} ngày ${Math.floor(min / 60) % 24} giờ ${min % 60} phút`;
        if (min <= 0) {
          qr.hidden = get("save-qr").hidden = get("save-code").hidden = true;
        }
      };
      tick();
      countdown = setInterval(tick, 10000);
      get("voucher-stores").onclick = () => dialog.close();
      get("save-code").onclick = async ({ currentTarget }) => {
        try {
          await navigator.clipboard.writeText(voucher.code);
          currentTarget.textContent = "Đã sao chép";
        } catch {
          currentTarget.textContent = "Chọn mã trên thẻ để sao chép";
        }
      };
      dialog.showModal();
      if (expired) return;
      try {
        const [{ default: QRCode }, config] = await Promise.all([
          import("qrcode"),
          configuration,
        ]);
        if (!dialog.open || !qr.isConnected) return;
        await QRCode.toCanvas(
          qr,
          voucherPayload(config.voucherQrTemplate, voucher.code),
          { width: 720, margin: 4 },
        );
        get("save-qr").href = qr.toDataURL();
        get("save-qr").hidden = false;
      } catch {
        qr.hidden = true;
        get("countdown").insertAdjacentHTML(
          "afterend",
          "<p>Không tải được QR. Bạn vẫn có thể sao chép mã ở trên.</p>",
        );
      }
    } finally {
      submit.disabled = false;
    }
  });
}
