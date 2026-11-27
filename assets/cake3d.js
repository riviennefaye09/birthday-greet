import * as THREE from "./three.module.min.js";

const box = document.getElementById("cake-3d");
const canvas = document.getElementById("cake-canvas");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function boot() {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setClearAlpha(0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1.3, 0.1, 60);

  /* ── materials ─────────────────────────────────────────── */
  const cream = new THREE.MeshStandardMaterial({ color: 0xf7eeda, roughness: 0.62 });
  const frosting = new THREE.MeshStandardMaterial({ color: 0xf9edda, roughness: 0.45 });
  const sponge = new THREE.MeshStandardMaterial({ color: 0xe4cba2, roughness: 0.8 });
  const boardMat = new THREE.MeshStandardMaterial({ color: 0xe6d5b6, roughness: 0.85 });
  const wax = new THREE.MeshStandardMaterial({ color: 0xfff6e8, roughness: 0.42 });
  const wickMat = new THREE.MeshStandardMaterial({ color: 0x3b2a20, roughness: 0.9 });

  /* ── the cake ──────────────────────────────────────────── */
  const cake = new THREE.Group();
  scene.add(cake);

  const board = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.07, 0.06, 64), boardMat);
  board.position.y = 0.03;
  board.castShadow = true;
  board.receiveShadow = true;
  cake.add(board);

  [
    { r: 0.9, h: 0.5, y: 0.31 },
    { r: 0.6, h: 0.44, y: 0.78 },
  ].forEach(({ r, h, y }) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64), cream);
    mesh.position.y = y;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    cake.add(mesh);
  });

  // piped marshmallow borders: rings of soft beads around each rim
  const bead = new THREE.SphereGeometry(1, 16, 12);
  function pipedRing(radius, y, count, size) {
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2;
      const m = new THREE.Mesh(bead, frosting);
      m.position.set(Math.cos(a) * radius, y, Math.sin(a) * radius);
      m.scale.set(size, size * 0.88, size);
      m.rotation.y = -a;
      m.castShadow = true;
      m.receiveShadow = true;
      cake.add(m);
    }
  }
  pipedRing(0.912, 0.115, 46, 0.062);
  pipedRing(0.912, 0.5, 46, 0.058);
  pipedRing(0.612, 0.58, 34, 0.052);
  pipedRing(0.612, 0.98, 34, 0.056);

  // a thin sponge edge under each tier
  [
    { r: 0.902, y: 0.075 },
    { r: 0.602, y: 0.565 },
  ].forEach(({ r, y }) => {
    const line = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.03, 64), sponge);
    line.position.y = y;
    line.receiveShadow = true;
    cake.add(line);
  });

  // a swirl of frosting on the top face, around the candle
  const topSwirl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), frosting);
  topSwirl.position.set(0, 1.01, 0);
  topSwirl.scale.set(1.9, 0.32, 1.9);
  topSwirl.receiveShadow = true;
  cake.add(topSwirl);

  /* ── one candle, centred ───────────────────────────────── */
  const candleBase = 1.0;
  const candleH = 0.38;

  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, candleH, 24), wax);
  candle.position.set(0, candleBase + candleH / 2, 0);
  candle.castShadow = true;
  candle.receiveShadow = true;
  cake.add(candle);

  const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0055, 0.036, 8), wickMat);
  wick.position.set(0, candleBase + candleH + 0.014, 0);
  cake.add(wick);

  /* ── the flame ──────────────────────────────────────────
     a teardrop lathe, hot yellow at the wick fading to orange and out at the
     tip, with a blue base, a white-hot core and a faint warm halo behind it  */
  const FLAME_H = 0.26;
  const profile = [
    [0.0, 0.0],
    [0.024, 0.013],
    [0.045, 0.048],
    [0.054, 0.1],
    [0.05, 0.155],
    [0.036, 0.205],
    [0.018, 0.24],
    [0.0, FLAME_H],
  ].map(([x, y]) => new THREE.Vector2(x, y));

  const flameGeo = new THREE.LatheGeometry(profile, 30);
  {
    const pos = flameGeo.attributes.position;
    const colors = new Float32Array(pos.count * 4);
    const stops = [
      { t: 0.0, c: [1.0, 0.9, 0.6, 0.95] },
      { t: 0.2, c: [1.0, 0.82, 0.36, 0.95] },
      { t: 0.45, c: [1.0, 0.68, 0.15, 0.88] },
      { t: 0.72, c: [1.0, 0.52, 0.06, 0.55] },
      { t: 0.9, c: [0.98, 0.42, 0.05, 0.2] },
      { t: 1.0, c: [0.96, 0.38, 0.05, 0.0] },
    ];
    for (let i = 0; i < pos.count; i += 1) {
      const t = Math.min(1, Math.max(0, pos.getY(i) / FLAME_H));
      let a = stops[0];
      let b = stops[stops.length - 1];
      for (let s = 0; s < stops.length - 1; s += 1) {
        if (t >= stops[s].t && t <= stops[s + 1].t) {
          a = stops[s];
          b = stops[s + 1];
          break;
        }
      }
      const k = b.t === a.t ? 0 : (t - a.t) / (b.t - a.t);
      colors[i * 4] = a.c[0] + (b.c[0] - a.c[0]) * k;
      colors[i * 4 + 1] = a.c[1] + (b.c[1] - a.c[1]) * k;
      colors[i * 4 + 2] = a.c[2] + (b.c[2] - a.c[2]) * k;
      colors[i * 4 + 3] = a.c[3] + (b.c[3] - a.c[3]) * k;
    }
    flameGeo.setAttribute("color", new THREE.BufferAttribute(colors, 4));
  }

  const flame = new THREE.Group();
  flame.position.set(0, candleBase + candleH + 0.018, 0);
  cake.add(flame);

  const flameOuter = new THREE.Mesh(
    flameGeo,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
    })
  );
  flame.add(flameOuter);

  const flameCore = new THREE.Mesh(
    flameGeo.clone(),
    new THREE.MeshBasicMaterial({
      color: 0xfff3c4,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  flameCore.scale.set(0.42, 0.62, 0.42);
  flame.add(flameCore);

  const flameBlue = new THREE.Mesh(
    new THREE.SphereGeometry(0.016, 14, 10),
    new THREE.MeshBasicMaterial({
      color: 0x9ac6ff,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );
  flameBlue.scale.set(1, 1.6, 1);
  flameBlue.position.y = 0.014;
  flame.add(flameBlue);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: (() => {
        const c = document.createElement("canvas");
        c.width = c.height = 96;
        const g = c.getContext("2d");
        const grad = g.createRadialGradient(48, 48, 0, 48, 48, 48);
        grad.addColorStop(0, "rgba(255,236,190,0.9)");
        grad.addColorStop(0.35, "rgba(255,190,110,0.4)");
        grad.addColorStop(1, "rgba(255,150,60,0)");
        g.fillStyle = grad;
        g.fillRect(0, 0, 96, 96);
        return new THREE.CanvasTexture(c);
      })(),
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  halo.position.set(0, candleBase + candleH + 0.12, 0);
  halo.scale.set(0.3, 0.36, 1);
  cake.add(halo);

  const candleLight = new THREE.PointLight(0xffbe7a, 0.85, 2.4, 2);
  candleLight.position.set(0, candleBase + candleH + 0.12, 0.05);
  scene.add(candleLight);

  /* ── lights ────────────────────────────────────────────── */
  scene.add(new THREE.HemisphereLight(0xfff8ec, 0xc9a98a, 1.15));

  const key = new THREE.DirectionalLight(0xfff4e2, 2.0);
  key.position.set(1.7, 4.4, 1.9);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 4;
  key.shadow.bias = -0.0006;
  Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.5, far: 9 });
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xffe2bb, 0.75);
  rim.position.set(-2.4, 2.2, -2.0);
  scene.add(rim);

  /* ── soft shadow on the paper ──────────────────────────── */
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 7),
    new THREE.ShadowMaterial({ opacity: 0.13 })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0;
  shadowPlane.receiveShadow = true;
  scene.add(shadowPlane);

  /* ── framing ───────────────────────────────────────────────
     fixed camera, angled just enough to see the tiers' tops while the board
     and the flame tip both stay inside the canvas                        */
  camera.position.set(0, 2.0, 4.18);
  camera.lookAt(0, 0.76, 0);

  /* ── size ──────────────────────────────────────────────── */
  function resize() {
    const w = box.clientWidth || 1;
    const h = box.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(box);
  else window.addEventListener("resize", resize);

  /* ── loop ──────────────────────────────────────────────── */
  const sheet = box.closest(".sheet");
  const clock = new THREE.Clock();
  let spin = -0.35;

  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (document.hidden) return;
    if (sheet && !sheet.classList.contains("is-front")) return;

    const t = clock.elapsedTime;

    if (!reduceMotion) {
      spin += dt * 0.3;
      cake.rotation.y = spin;

      // the flame breathes, leans and flickers
      const lean = Math.sin(t * 2.9) * 0.05 + Math.sin(t * 7.7) * 0.02;
      const breathe = 1 + Math.sin(t * 6.1) * 0.05 + Math.sin(t * 15.3) * 0.03;
      flame.scale.set(1 - Math.sin(t * 8.9) * 0.03, breathe, 1 - Math.sin(t * 8.9) * 0.03);
      flame.rotation.z = lean;
      flame.rotation.x = Math.sin(t * 2.3 + 1.1) * 0.035;
      flameCore.material.opacity = 0.28 + Math.sin(t * 12.7) * 0.07;
      halo.material.opacity = 0.2 + Math.sin(t * 7.3) * 0.05;
      candleLight.intensity = 0.82 + Math.sin(t * 10.7) * 0.09 + Math.sin(t * 22.9) * 0.04;
    }

    renderer.render(scene, camera);
  }
  frame();
}

try {
  boot();
} catch (err) {
  box.classList.add("no-webgl");
  console.warn("Cake 3D unavailable, showing the still render instead.", err);
}
