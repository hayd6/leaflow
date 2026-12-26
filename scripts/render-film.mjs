import { chromium } from "playwright";
import fs from "node:fs";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
page
  .on("pageerror", (e) => console.log(e))
  .on("console", (m) => {
    if (["warning", "error"].includes(m.type()))
      console.log(m.text().slice(0, 300));
  });
const base = process.env.LEAF_URL || "http://127.0.0.1:5173/";

await page.goto(base + "scripts/film.html");
await page.waitForFunction(() => window.renderFrame !== undefined);
fs.mkdirSync(".cache/frames", { recursive: true });
for (let f = 0; f < 360; f++) {
  const data = await page.evaluate((i) => window.renderFrame(i), f);
  fs.writeFileSync(
    ".cache/frames/" + String(f).padStart(4, "0") + ".png",
    Buffer.from(data, "base64"),
  );
  if (f % 60 === 0) console.log(f);
}
await browser.close();

import { execFileSync } from "node:child_process";
const run = (args) =>
  execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { stdio: "inherit" });
const dir = "public/media/film/";
run([
  "-i",
  "originals/flow/matcha.mp4",
  "-i",
  "originals/flow/light.mp4",
  "-framerate",
  "24",
  "-i",
  ".cache/frames/%04d.png",
  "-filter_complex",
  "[0:v][1:v]xfade=transition=fade:duration=1:offset=7[bg];[bg][2:v]overlay=format=auto:shortest=1,format=yuv420p[v];[0:a]atrim=duration=8,asplit=2[a][b];[a][b]acrossfade=d=1:c1=qsin:c2=qsin[m];[1:a]volume=25dB,adelay=7000:all=1[leaves];[m][leaves]amix=inputs=2:normalize=0,afade=t=in:d=0.15,afade=t=out:st=13.6:d=1.4,alimiter=limit=0.89:level=false:latency=1[sound]",
  "-map",
  "[v]",
  "-map",
  "[sound]",
  "-c:a",
  "aac",
  "-b:a",
  "192k",
  "-t",
  "15",
  "-frames:v",
  "360",
  "-c:v",
  "libx264",
  "-preset",
  "fast",
  "-crf",
  "20",
  "-threads",
  "4",
  "-movflags",
  "+faststart",
  dir + "recap.mp4",
]);
run([
  "-ss",
  "13",
  "-i",
  dir + "recap.mp4",
  "-frames:v",
  "1",
  "-quality",
  "88",
  dir + "recap-poster.webp",
]);
run([
  "-i",
  dir + "recap.mp4",
  "-vf",
  "fps=1,scale=185:-2,tile=5x3",
  "-frames:v",
  "1",
  ".cache/recap.jpg",
]);
