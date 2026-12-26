import { createLeaves } from "./leaves.js";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { flavors, media } from "./campaign.js";
function lathe(profile) {
  return new THREE.LatheGeometry(
    profile.map(([radius, height]) => new THREE.Vector2(radius, height)),
    96,
  );
}

function makeCan(texture, metal, darkMetal) {
  const can = new THREE.Group();
  const body = new THREE.CylinderGeometry(0.68, 0.68, 2.976, 96, 1, true);
  body.rotateY(-Math.PI / 2);
  can.add(
    new THREE.Mesh(
      body,
      new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.72,
        metalness: 0.025,
      }),
    ),
  );

  const shoulder = new THREE.Mesh(
    lathe([
      [0.68, 1.486],
      [0.678, 1.51],
      [0.668, 1.53],
      [0.634, 1.575],
      [0.614, 1.61],
      [0.614, 1.65],
    ]),
    metal,
  );
  const foot = new THREE.Mesh(
    lathe([
      [0, -1.56],
      [0.49, -1.56],
      [0.56, -1.64],
      [0.602, -1.64],
      [0.615, -1.626],
      [0.615, -1.601],
      [0.65, -1.572],
      [0.676, -1.54],
      [0.68, -1.486],
    ]),
    metal,
  );
  can.add(shoulder, foot);
  const ringGeometry = new THREE.TorusGeometry(0.607, 0.028, 14, 96);
  const rim = new THREE.Mesh(ringGeometry, metal);
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = 1.654;
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.604, 0.604, 0.025, 96),
    metal,
  );
  lid.position.y = 1.629;
  const opening = new THREE.Mesh(new THREE.CircleGeometry(0.21, 40), darkMetal);
  opening.rotation.x = -Math.PI / 2;
  opening.position.set(0, 1.643, 0.25);
  opening.scale.set(1, 0.72, 1);
  const pullTab = new THREE.Mesh(
    new THREE.TorusGeometry(0.151, 0.032, 12, 40),
    metal,
  );
  pullTab.rotation.x = -Math.PI / 2;
  pullTab.scale.set(0.72, 1.4, 1);
  pullTab.position.set(0, 1.667, -0.08);
  const pin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 0.023, 24),
    metal,
  );
  pin.position.set(0, 1.67, 0.08);
  can.add(lid, rim, opening, pullTab, pin);
  return can;
}

function makeShadow() {
  const pixels = document.createElement("canvas");
  pixels.width = pixels.height = 128;
  const context = pixels.getContext("2d");
  const gradient = context.createRadialGradient(64, 64, 8, 64, 64, 64);
  gradient.addColorStop(0, "rgba(41,50,22,.60)");
  gradient.addColorStop(0.55, "rgba(41,50,22,.14)");
  gradient.addColorStop(1, "rgba(41,50,22,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(pixels);
}

export async function createCans(canvas, forFilm = false) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: forFilm,
  });
  renderer.setPixelRatio(forFilm ? 1 : Math.min(devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 150);
  camera.position.z = 50;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  scene.environmentIntensity = 0.4;
  room.dispose();
  pmrem.dispose();
  const sun = new THREE.DirectionalLight("#fff9ec", 1.06);
  sun.position.set(5, 5, 7);
  const bounce = new THREE.DirectionalLight("#f5ffec", 0.48);
  bounce.position.set(-5, 0, 6);
  scene.add(sun, bounce, new THREE.HemisphereLight("#fffefa", "#e4e2cc", 0.66));
  const metal = new THREE.MeshStandardMaterial({
    color: "#d9dad6",
    roughness: 0.3,
    metalness: 0.85,
    envMapIntensity: 1.28,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: "#41443c",
    roughness: 0.5,
    metalness: 0.6,
  });
  const loader = new THREE.TextureLoader();
  const shadowMap = makeShadow();
  const cans = await Promise.all(
    flavors.map(async ({ id }) => {
      const texture = await loader.loadAsync(
        media("products/" + id + "-wrap.webp"),
      );
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(
        renderer.capabilities.getMaxAnisotropy(),
        8,
      );
      const can = makeCan(texture, metal, darkMetal);
      can.rotation.order = "ZXY";
      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          map: shadowMap,
          transparent: true,
          depthWrite: false,
        }),
      );
      scene.add(can, shadow);
      return { can, shadow };
    }),
  );

  function resize(width, height) {
    const ratio = width / height;
    camera.left = -5 * ratio;
    camera.right = 5 * ratio;
    camera.top = 5;
    camera.bottom = -5;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  // Coordinates and height are fractions of the full plate, measured from its top left.
  let updateLeaves;
  function render(poses, motion) {
    if (motion) {
      updateLeaves ??= createLeaves(scene);
      updateLeaves(motion, camera.right / 5);
    }
    poses.forEach(
      (
        {
          x,
          y,
          h,
          yaw = 0,
          pitch = 0.07,
          roll = 0,
          z = 0,
          ground = y + h / 2,
          contact = 1,
        },
        i,
      ) => {
        const { can, shadow } = cans[i];
        shadow.visible = can.visible = h > 0.001;
        if (!can.visible) return;
        const worldHeight = h * 10;
        can.scale.setScalar(worldHeight / 3.32);
        can.position.set((x - 0.5) * camera.right * 2, (0.5 - y) * 10, z);
        can.rotation.set(pitch, yaw, roll);
        shadow.position.set(
          can.position.x - worldHeight * 0.043,
          (0.5 - ground) * 10,
          z - 1,
        );
        shadow.scale.set(0.72 * worldHeight, 0.111 * worldHeight, 1);
        shadow.material.opacity = contact;
      },
    );
    renderer.render(scene, camera);
  }
  return { render, resize };
}
