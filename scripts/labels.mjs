// Bake the cylindrical UV maps from the two supplied photographs per design.
// Each row is sampled at sin(theta). Only the hidden edges are interpolated.
import { execFileSync } from "node:child_process";
const w = 1536,
  top = 86,
  h = 788;
const photos = {
  oatmilk: [1672, 431, 791, 882, 1240],
  fizz: [1670, 421, 792, 874, 1247],
  yuzu: [1671, 421, 789, 876, 1247],
};
const ffmpeg = (args, input) =>
  execFileSync("ffmpeg", ["-v", "error", "-y", ...args], {
    input,
    maxBuffer: 32e6,
  });
for (const [name, [width, ...x]] of Object.entries(photos)) {
  const data = ffmpeg([
    "-i",
    "originals/Ảnh mockup/Matcha " + name + ".jpg",
    "-pix_fmt",
    "rgb24",
    "-f",
    "rawvideo",
    "-",
  ]);
  const result = Buffer.alloc(w * h * 3);
  for (let u = 0; u < w; u++) {
    const a = ((u + 0.5) / w) * 2 * Math.PI,
      side = a < Math.PI ? 0 : 1;
    const local = a - Math.PI * (side + 0.5),
      edge = Math.asin(0.936);
    const sample = (n, pos) =>
      x[n * 2] + (x[n * 2 + 1] - x[n * 2]) * (0.5 + pos * 0.49);
    let left = sample(side, Math.sin(local)),
      right = left,
      t = 0;
    if (Math.abs(local) > edge) {
      const k = local > 0 ? side : 1 - side;
      left = sample(k, Math.sin(edge));
      right = sample(1 - k, -Math.sin(edge));
      t = (Math.abs(local) - edge) / (Math.PI - 2 * edge);
      if (local < 0) t = 1 - t;
      t = t * t * (3 - 2 * t);
    }
    function value(p, offset) {
      const i = offset + Math.floor(p) * 3;

      const radius = Math.round(16 * Math.sin(Math.PI * t) ** 0.55);
      if (!radius)
        return data[i] + (data[i + 3] - data[i]) * (p - Math.floor(p));
      // Sample a small surrounding region in the unknown seam so that
      // tiny water droplets do not get stretched into horizontal stripes.
      let sum = 0,
        count = 0;
      for (let dy = -radius; dy <= radius; dy++) {
        const weight = radius + 1 - Math.abs(dy);
        const j = i + dy * width * 3;
        sum += (data[j] + data[j + 6] + data[j - 6]) * weight;
        count += 3 * weight;
      }
      return sum / count;
    }
    for (let y = 0; y < h; y++) {
      for (let c = 0; c < 3; c++) {
        const offset = (y + top) * width * 3 + c;
        result[(y * w + u) * 3 + c] = Math.round(
          (1 - t) * value(left, offset) + t * value(right, offset),
        );
      }
    }
  }
  ffmpeg(
    [
      "-f",
      "rawvideo",
      "-pix_fmt",
      "rgb24",
      "-s",
      w + "x" + h,
      "-i",
      "-",
      "-frames:v",
      "1",
      "-quality",
      "95",
      "public/media/products/" + name + "-wrap.webp",
    ],
    result,
  );
}
