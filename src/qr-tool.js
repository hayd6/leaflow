import "./fonts.js";
import "./style.css";
import {
  loadConfig,
  campaignDestination,
  publicUrl,
  sources,
  voucherPayload,
} from "./campaign.js";

const login = document.getElementById("qr-login");
const password = document.getElementById("qr-password");
const error = document.getElementById("qr-error");
const tool = document.getElementById("qr-tool");
const submit = login.querySelector("button");
function lock() {
  tool.hidden = true;
  login.hidden = false;
  login.reset();
  error.textContent = "";
  password.focus();
}
document.getElementById("qr-lock").onclick = lock;
window.addEventListener("pageshow", (event) => {
  if (event.persisted) lock();
});
login.onsubmit = async (event) => {
  event.preventDefault();
  if (submit.disabled) return;
  submit.disabled = true;
  error.textContent = "";
  try {
    const bytes = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      bytes.encode(password.value),
      "PBKDF2",
      false,
      ["deriveBits"],
    );
    password.value = "";
    const bits = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: bytes.encode("5f769972a5454a9c52dbd38238002b04"),
        iterations: 600000,
        hash: "SHA-256",
      },
      key,
      256,
    );
    const digest = Array.from(new Uint8Array(bits), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("");
    if (
      digest !==
      "60fd9b277f8b6c2d8b29915d5ac2dee5c3a78f194da2dba0c5f6652b09e550dc"
    ) {
      error.textContent = "Mật khẩu chưa đúng. Bạn thử lại nhé.";
      password.focus();
      return;
    }
    if (!tool.dataset.ready) {
      await prepareEditor();
      tool.dataset.ready = "true";
    }
    login.hidden = true;
    tool.hidden = false;
    window.scrollTo(0, 0);
  } catch {
    error.textContent =
      "Không mở được công cụ. Hãy kiểm tra kết nối và dùng HTTPS hoặc localhost.";
  } finally {
    submit.disabled = false;
  }
};
async function prepareEditor() {
  const config = await loadConfig("../");
  const QRCode = (await import("qrcode")).default;
  const get = (id) => document.getElementById(id);
  const select = get("source-select");
  const origin = get("origin");
  const target = get("destination");
  const common = get("common");
  common.value = config.siteUrl || "";
  const template = get("pattern");
  const links = { ...config.qrTargets };
  const site = new URL("../", location.href);
  origin.value = site.href;
  template.value = config.voucherQrTemplate || "{code}";
  for (const [id, name] of Object.entries(sources)) {
    select.add(new Option(`${name} (${id})`, id));
  }
  const options = { width: 900, margin: 4, color: { dark: "#173a21" } };
  const download = get("config-download");
  async function preview() {
    const base = publicUrl(origin.value);
    const source = select.value;
    const url = target.value.trim();
    const valid =
      base &&
      (!common.value.trim() || publicUrl(common.value)) &&
      (!url || publicUrl(url)) &&
      template.value.trim();
    get("qr-previews").hidden = !valid;
    download.disabled = !valid;
    const status = get("qr-status");
    if (!valid) {
      status.textContent = "Kiểm tra URL (http/https) và nội dung QR voucher.";
      return;
    }
    if (url) links[source] = url;
    else delete links[source];
    status.textContent = ["localhost", "127.0.0.1", "[::1]"].includes(
      base.hostname,
    )
      ? "Địa chỉ đang chạy trên máy. Nhập URL GitHub Pages trước khi in."
      : "";
    if (!base.pathname.endsWith("/")) base.pathname += "/";
    const route = new URL("qr.html", base);
    route.searchParams.set("go", source);
    const data = voucherPayload(template.value, "LF5K-AB23");
    try {
      await QRCode.toCanvas(get("campaign-code"), route.href, options);
      await QRCode.toCanvas(get("sample-code"), data, options);
    } catch {
      status.textContent = "Nội dung quá dài. Hãy rút gọn URL.";
      get("qr-previews").hidden = true;
      download.disabled = true;
      return;
    }
    get("qr-value").textContent = data;
    get("sample-download").href = get("sample-code").toDataURL();
    get("qr-route").textContent =
      `${route.href} → ${campaignDestination({ siteUrl: common.value.trim() || base.href, qrTargets: links }, source)}`;
    get("qr-download").href = get("campaign-code").toDataURL();
    get("qr-download").download = `leaflow-${source}.png`;
  }
  select.onchange = () => {
    target.value = links[select.value] || "";
    preview();
  };
  for (const field of [origin, common, target, template])
    field.oninput = preview;
  download.onclick = () => {
    const output = {
      ...config,
      siteUrl: common.value.trim(),
      qrTargets: links,
      voucherQrTemplate: template.value,
    };
    const anchor = document.createElement("a");
    anchor.href = URL.createObjectURL(
      new Blob([JSON.stringify(output, null, 2)], { type: "application/json" }),
    );
    anchor.download = "campaign-config.json";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
  };
  select.onchange();
}
