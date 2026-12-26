import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import jsQR from "jsqr";

const server = await preview({
  base: "/Leaf/",
  preview: { host: "127.0.0.1", port: 0, open: false },
});
const base = "http://127.0.0.1:" + server.httpServer.address().port + "/Leaf/";
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
  });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(12000);
  const issues = [];
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) issues.push(r.url());
  });
  await page.addInitScript(() => {
    window.measures = [];
    window.addEventListener("leaflow:measurement", (e) =>
      window.measures.push(e.detail),
    );
  });
  const events = () => page.evaluate(() => window.measures);
  const find = (selector) => page.locator(selector);
  const click = (selector) => find(selector).click();
  const choose = (selector, value) => find(selector).selectOption(value);
  await page.goto(base + "qr.html");
  await page.waitForURL(base);
  assert.equal(await find("#qr-tool").count(), 0);
  async function decode(selector) {
    const qr = await find(selector).evaluate((canvas) => {
      const c = document.createElement("canvas");
      c.width = c.height = 450;
      const ctx = c.getContext("2d");
      ctx.drawImage(canvas, 0, 0, 450, 450);
      return Array.from(ctx.getImageData(0, 0, 450, 450).data);
    });
    return jsQR(new Uint8ClampedArray(qr), 450, 450)?.data;
  }
  for (const [src, needle] of [
    ["cvs_poster", "CVS"],
    ["event_openday", "Open Day"],
  ]) {
    const route = base + "qr.html?go=" + src;
    await page.goto(route);
    await page.waitForURL(base + "?src=" + src);
    await find("#source").waitFor();
    assert.ok((await find("#source").innerText()).includes(needle));
    assert.deepEqual(await events(), []);
  }
  console.log("OK /Leaf/ + QR scans");
  await find("#can-canvas:not([hidden])").waitFor();
  await find("#flavor-buttons button").nth(1).click();
  await page.waitForSelector('[data-scene="1"]');
  await click("#turn");
  await find("#detail[open]").waitFor();
  await page.keyboard.press("Escape");
  await click("#privacy-open");
  await click("button[value=allow]");
  await page.waitForFunction(() => window.measures.length > 0);
  for (const id of ["oatmilk", "fizz", "yuzu"]) {
    const card = "[data-sku=" + id + "]";
    await click(card + " .flip");
    assert.equal(
      await find(card + " .flip").getAttribute("aria-pressed"),
      "true",
    );
    assert.ok(
      (await find("#detail-title").innerText()).toLowerCase().includes(id),
    );
    await click(".detail-tabs button:last-child");
    assert.equal(await find("#detail tbody tr").count(), 10);
    await click(".detail-close");
  }
  for (const [answers, sku] of [
    ["001", "oatmilk"],
    ["112", "fizz"],
    ["222", "yuzu"],
    ["012", "yuzu"],
  ]) {
    if (await find('[data-back="-1"]').count()) await click('[data-back="-1"]');
    for (const answer of answers) await click('[data-answer="' + answer + '"]');
    await find("#quiz-voucher").scrollIntoViewIfNeeded();
    await click("#quiz-voucher");
    assert.equal(await find("#voucher-flavor").inputValue(), sku);
  }
  console.log("OK Three.js + flip + 4 quiz cases");
  await choose("#age", "under16");
  assert.ok(await find("#voucher-fields").isHidden());
  assert.ok(await find("#age-note").isVisible());
  assert.ok(await find("#phone").isDisabled());
  await choose("#age", "16-17");
  assert.ok(await find("#reminder").isHidden());
  await click("#privacy-open");
  await click("button[value=allow]");
  await find("#phone").fill("0123456789");
  assert.equal(await find("#phone").evaluate((el) => el.validity.valid), false);
  async function issue(phone) {
    await find("#phone").fill(phone);
    await find("[name=terms]").check();
    await click("#voucher-form [type=submit]");
    await find("#save-qr").waitFor();
    const code = await find(".voucher-code").innerText();
    assert.match(code, /^LF5K-[A-Z2-9]{4}$/);
    const plus7 = await page.evaluate(() => {
      const d = new Date();
      d.setDate(d.getDate() + 7);
      return d.toLocaleDateString("vi-VN");
    });
    const result = await find("#voucher-result").innerText();
    assert.ok(result.includes(plus7) && result.includes("Không cộng dồn"));
    assert.ok(
      !(await page.evaluate(() => JSON.stringify(localStorage))).includes(
        phone,
      ),
    );
    return code;
  }
  await issue("0900000001");
  assert.equal((await events()).at(-1).no_retarget, true);
  await click("#voucher-dialog .close");
  await choose("#age", "18+");
  assert.ok(await find("#reminder").isVisible());
  await find("[name=reminder]").check();
  const first = await issue("0900000000");
  assert.equal(await decode("#voucher-qr"), first);
  assert.equal((await events()).at(-1).reminder_opt_in, true);
  await page.route("**/campaign-config.json", (r) =>
    r.fulfill({
      json: { voucherQrTemplate: "https://example.org/?voucher={code}" },
    }),
  );
  await page.reload();
  await choose("#age", "18+");
  await choose("#voucher-flavor", "fizz");
  assert.equal(await issue("0900000000"), first);
  assert.equal(
    await decode("#voucher-qr"),
    "https://example.org/?voucher=" + first,
  );
  await click("#voucher-dialog .close");
  console.log("OK age, validation, validity +7, repeat phone and custom QR");
  let clusters = 0;
  for (const city of ["0", "1"]) {
    await click('[data-city="' + city + '"]');
    const n = await find("#store-area option").count();
    for (let i = 0; i < n; i++) {
      await click('#area-map button[value="' + i + '"]');
      assert.equal(await find("#store-area").inputValue(), String(i));
      assert.match(
        await find("#store-results a").first().getAttribute("href"),
        /^https:\/\/www.google.com\/maps/,
      );
      clusters++;
    }
  }
  assert.equal(clusters, 5);
  for (const [key, magic] of [
    ["study", "89504e47"],
    ["interview", "25504446"],
  ]) {
    const download = page.waitForEvent("download");
    await click("[data-gift=" + key + "]");
    const file = await readFile(await (await download).path());
    assert.equal(file.subarray(0, 4).toString("hex"), magic);
  }
  console.log("OK 5 clusters + 2 downloads");
  for (const width of [375, 390, 430, 768, 1024, 1366]) {
    await page.setViewportSize({ width, height: 812 });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
  }
  const body = (await find("body").innerText()).toLowerCase();
  for (const phrase of [
    "ôn thi khuya",
    "thức trắng đêm",
    "chữa stress",
    "không gây mất ngủ",
  ])
    assert.ok(!body.includes(phrase));
  await click(".watch-link");
  await page.waitForFunction(
    () => document.getElementById("recap-video").currentTime > 0,
  );
  assert.equal(await find("video").evaluate((el) => el.duration), 15);
  await page.waitForFunction(
    () => window.measures.some((e) => e.name === "video_view_50"),
    null,
    { timeout: 22000 },
  );
  assert.equal(
    (await events()).filter((e) => e.name === "video_view_50").length,
    1,
  );
  await click(".film-skip");
  assert.ok(await find("video").evaluate((el) => el.paused));
  assert.deepEqual(issues, []);
  console.log("OK widths, copy, film and consented video_view_50, no errors");
} finally {
  await browser?.close();
  await server.close();
}
