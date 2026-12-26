import * as T from "three";

// A folded, tapered leaf surface. Each side has a different normal at the midrib.
function leafGeometry() {
  const vertices = [],
    uv = [],
    faces = [];
  for (let i = 0; i <= 36; i++) {
    const u = i / 36,
      w =
        Math.sin(Math.PI * u) ** 0.86 *
        (0.19 + 0.045 * u) *
        (1 + 0.022 * Math.cos(i * Math.PI));
    for (let j = -4; j <= 4; j++) {
      const v = j / 4;
      vertices.push(
        u - 0.5,
        w * v + 0.045 * Math.sin(Math.PI * u),
        w * (0.36 * Math.abs(v) - 0.19 * v * v + 0.45 * v * (u - 0.5)) -
          0.125 * Math.sin(Math.PI * u),
      );
      uv.push(u, (v + 1) / 2);
      const k = i * 9 + j + 4;
      if (i && j > -4) faces.push(k - 10, k - 1, k, k - 10, k, k - 9);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g;
}
function leafMap() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 460, 230);
  ["#234407", "#558416", "#adc736"].forEach((v, i) =>
    grad.addColorStop(i / 2, v),
  );
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 10000; i++) {
    ctx.fillStyle = i % 2 ? "#15360c13" : "#efff8c16";
    ctx.fillRect(Math.random() * 512, Math.random() * 256, 3, 1);
  }
  ctx.strokeStyle = "#d8e87888";
  for (let i = 0; i < 12; i++)
    for (const side of [-1, 1]) {
      const x = i * 43 + side * 5;
      ctx.beginPath();
      ctx.moveTo(x, 128);
      ctx.quadraticCurveTo(x + 54, 128 + side * 33, x + 83, 128 + side * 126);
      ctx.stroke();
    }
  ctx.fillStyle = "#d6e681b0";
  ctx.fillRect(0, 126, 512, 4);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
export function createLeaves(scene) {
  const geo = leafGeometry(),
    mat = new T.MeshStandardMaterial({
      map: leafMap(),
      side: T.DoubleSide,
      roughness: 0.56,
    });
  const leaves = Array.from({ length: 11 }, () => new T.Mesh(geo, mat));
  scene.add(...leaves);
  // Spiral of fine matcha particles. The depth buffer hides the far side behind the cans.
  const coords = [],
    colors = [];
  const tint = new T.Color();
  for (let i = 0; i < 2600; i++) {
    const u = i / 2600;
    const a = u * Math.PI * 3.8;
    const spread = 0.012 + 0.16 * Math.random() ** 4;
    const r = 1 + (Math.random() - 0.5) * spread * 2;
    coords.push(
      Math.cos(a) * r,
      (u - 0.5) * 2.45 + (Math.random() - 0.5) * spread * 2,
      Math.sin(a) * r,
    );
    tint.set(["#50711f", "#a7bd40", "#e0cf68", "#f9f4bd"][i % 4]);
    colors.push(tint.r, tint.g, tint.b);
  }
  const powder = new T.BufferGeometry();
  powder.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
  powder.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const swirl = new T.Points(
    powder,
    new T.PointsMaterial({
      vertexColors: true,
      size: 2,
      transparent: true,
      depthWrite: false,
      sizeAttenuation: false,
    }),
  );
  scene.add(swirl);
  return function update(
    { position, arrival, mouseX, mouseY, small, departure = 0 },
    aspect,
  ) {
    const radius = small ? 0.225 : 0.409;
    const burst = Math.sin(Math.PI * position) ** 2;
    const pulse = Math.max(burst, Math.sin(arrival * Math.PI));
    swirl.visible = pulse > 0.015 && departure < 1;
    swirl.material.opacity = pulse * 0.92 * (1 - departure);
    swirl.material.size = (small ? 1.25 : 1.85) * (0.65 + pulse * 0.65);
    const span = (small ? 1.72 : 3.05) * (0.7 + 0.36 * pulse);
    swirl.position.set(small ? 0 : 2.1 * aspect, small ? -0.78 : 0.3, 3);
    swirl.rotation.set(
      0.13,
      position * 4.8 + arrival * 3,
      -0.37 + 0.18 * Math.cos(position * Math.PI),
      "ZXY",
    );
    swirl.scale.set(span, span, span);
    leaves.forEach((leaf, i) => {
      const theta = i * 2.4 + position * 2.22 - (1 - arrival) * 1.45;
      const depth = Math.sin(theta),
        front = depth > 0.62 && pulse > 0.35;
      const spread =
        radius * (0.94 + 0.17 * Math.cos(i * 7) + 0.38 * (1 - arrival));
      const x =
        (small ? 0.5 : 0.71) * aspect +
        Math.cos(theta) * spread +
        mouseX * 0.041 * depth;
      const y =
        (small ? 0.578 : 0.46) +
        Math.sin(theta) * spread * 0.71 +
        Math.cos(theta) * 0.074 +
        mouseY * 0.034 * depth;
      const strength = i < 4 ? 1 : Math.max(burst, 1 - arrival);
      const size =
        (1 - departure) *
        (small ? 0.064 : 0.106) *
        strength *
        (0.83 + 0.34 * depth + 0.42 * burst);
      leaf.visible = size > 0.002;
      leaf.position.set(
        (x - aspect * 0.5) * 10,
        (0.5 - y) * 10,
        front ? 9 : -5,
      );
      leaf.scale.setScalar(size * 10);
      leaf.rotation.set(
        0.46 + Math.sin(theta * 2) * 0.71,
        Math.sin(i + position * 3.3) * 0.93,
        theta * 0.8 + i * 0.85 + burst * 0.76,
      );
    });
  };
}
