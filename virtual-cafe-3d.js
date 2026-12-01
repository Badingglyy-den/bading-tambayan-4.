/* Tambayan Virtual Café — real-time 3D scene.
   Three.js is loaded from jsDelivr; if WebGL/CDN is unavailable, the illustrated fallback remains visible. */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

(() => {
  const sceneHost = document.querySelector(".vc-world-scene");
  const canvasHost = document.querySelector(".vc-world-canvas");
  if (!sceneHost || !canvasHost) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
  } catch (error) {
    console.warn("3D café unavailable; keeping illustrated café:", error);
    return;
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#17172b");
  scene.fog = new THREE.Fog("#17172b", 20, 39);
  const camera = new THREE.PerspectiveCamera(47, 1, 0.1, 100);
  let orbit = 0.72, elevation = 0.76, distance = 25;
  const target = new THREE.Vector3(0, 1.15, 0);
  function placeCamera() {
    camera.position.set(Math.sin(orbit) * Math.cos(elevation) * distance, Math.sin(elevation) * distance + 1, Math.cos(orbit) * Math.cos(elevation) * distance);
    camera.lookAt(target);
  }
  placeCamera();

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = "vc-three-canvas";
  renderer.domElement.setAttribute("aria-label", "Interactive 3D view of Tambayan Café");
  canvasHost.appendChild(renderer.domElement);
  canvasHost.classList.add("vc-three-ready");
  // Touch-friendly camera controls: mobile users tap buttons instead of dragging.
  const cameraStyle = document.createElement("style");
  cameraStyle.textContent = ".vc-camera-pad{position:absolute;z-index:12;right:12px;bottom:12px;display:grid;grid-template-columns:repeat(3,46px);grid-template-rows:repeat(2,44px);gap:5px;padding:8px;border:1px solid rgba(255,232,207,.28);border-radius:16px;background:rgba(24,19,34,.82);backdrop-filter:blur(8px);box-shadow:0 5px 20px rgba(0,0,0,.3);touch-action:manipulation}.vc-camera-pad button{border:1px solid rgba(255,232,207,.3);border-radius:11px;background:rgba(255,255,255,.12);color:#fff1df;font:700 19px/1 system-ui;min-width:0;min-height:42px;cursor:pointer;touch-action:manipulation}.vc-camera-pad button:active{background:rgba(226,184,143,.38);transform:scale(.96)}.vc-camera-pad [data-cam=up]{grid-column:2;grid-row:1}.vc-camera-pad [data-cam=left]{grid-column:1;grid-row:2}.vc-camera-pad [data-cam=reset]{grid-column:2;grid-row:2;font-size:15px}.vc-camera-pad [data-cam=right]{grid-column:3;grid-row:2}.vc-camera-pad [data-cam=down]{grid-column:3;grid-row:1}.vc-camera-caption{position:absolute;right:0;bottom:calc(100% + 5px);white-space:nowrap;color:#fff1df;font:600 10px system-ui;opacity:.85;text-shadow:0 1px 5px #000}@media(max-width:560px){.vc-camera-pad{right:8px;bottom:8px;grid-template-columns:repeat(3,43px);grid-template-rows:repeat(2,42px);gap:4px;padding:7px}}";
  document.head.appendChild(cameraStyle);
  const cameraPad = document.createElement("div");
  cameraPad.className = "vc-camera-pad";
  cameraPad.setAttribute("role", "group");
  cameraPad.setAttribute("aria-label", "Camera controls");
  cameraPad.innerHTML = '<span class="vc-camera-caption">Adjust camera view</span><button type="button" data-cam="up" aria-label="Tilt camera up">↑</button><button type="button" data-cam="left" aria-label="Rotate camera left">←</button><button type="button" data-cam="reset" aria-label="Reset camera view">↺</button><button type="button" data-cam="right" aria-label="Rotate camera right">→</button><button type="button" data-cam="down" aria-label="Tilt camera down">↓</button>';
  sceneHost.appendChild(cameraPad);
  cameraPad.addEventListener("click", event => {
    const action = event.target.closest("button")?.dataset.cam;
    if (!action) return;
    if (action === "left") orbit -= 0.42;
    if (action === "right") orbit += 0.42;
    if (action === "up") elevation = Math.min(0.98, elevation + 0.10);
    if (action === "down") elevation = Math.max(0.30, elevation - 0.10);
    if (action === "reset") { orbit = 0.72; elevation = 0.76; distance = 25; }
    placeCamera();
  });

  const mat = (color, roughness = 0.82, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const wood = mat("#765044"), darkWood = mat("#392d3c"), floorMat = mat("#795d57"), cream = mat("#f0d4b2"), brass = mat("#c49a63", .34, .65);
  const wallMat = mat("#65495a"), plum = mat("#765a83"), glass = new THREE.MeshPhysicalMaterial({ color: "#8da9c8", roughness: .16, metalness: .12, transparent: true, opacity: .42 });
  const room = new THREE.Group(); scene.add(room);

  function box(parent, x, y, z, w, h, d, material, cast = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z); mesh.castShadow = cast; mesh.receiveShadow = true; parent.add(mesh); return mesh;
  }
  function cylinder(parent, x, y, z, rt, rb, h, material, radial = 16) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, radial), material);
    mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
  }
  function sphere(parent, x, y, z, sx, sy, sz, material) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), material);
    mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); mesh.castShadow = true; parent.add(mesh); return mesh;
  }
  function addPoint(x, y, z, color, intensity, range) {
    const light = new THREE.PointLight(color, intensity, range, 2);
    light.position.set(x, y, z); light.castShadow = false; scene.add(light);
    const bulb = sphere(room, x, y, z, .12, .12, .12, new THREE.MeshBasicMaterial({ color }));
    return light;
  }

  // Room shell and richly layered timber floor.
  box(room, 0, -.18, 0, 18, .35, 13, floorMat, false);
  for (let z = -5.8; z <= 5.8; z += 1.15) box(room, 0, .012, z, 17.9, .025, .025, mat("#a47b69"), false);
  box(room, 0, 3.1, -6.35, 18, 6.4, .35, wallMat, false);
  // Open-sided layout: retain the rear feature wall, but remove the tall side walls and solid ceiling that made the café feel boxed in.\n  // Slim timber posts and low planter ledges define the space without blocking the view.\n  for (const x of [-8.65, 8.65]) {\n    box(room, x, 2.35, -5.95, .22, 4.7, .22, wood);\n    box(room, x, .48, .25, .42, .92, 8.8, darkWood);\n  }\n  // Open pergola-style rafters give a sense of shelter while keeping the top visually open.\n  for (let z = -5.7; z <= 4.8; z += 2.6) box(room, 0, 5.9, z, 17.2, .16, .22, wood);\n  for (let x = -8; x <= 8; x += 4) box(room, x, 5.82, -6.08, .22, .3, .5, wood);\n  box(room, 0, .16, -6.08, 17.8, .28, .18, brass);

  // Large rainy city window wall, divided into individual panes.
  for (let x = 1.7; x <= 7.5; x += 1.45) {
    box(room, x, 3.25, -6.02, 1.34, 4.15, .08, glass, false);
    box(room, x - .72, 3.25, -5.94, .09, 4.45, .18, brass);
  }
  box(room, 4.65, 1.05, -5.91, 6.2, .16, wood);
  box(room, 4.65, 5.5, -5.91, 6.2, .16, wood);
  box(room, 4.65, 3.25, -5.88, .12, 4.3, brass);
  // Distant skyline silhouettes and warm window lights.
  for (let i = 0; i < 15; i++) {
    const x = 1.9 + (i % 8) * .77, h = 1.1 + ((i * 7) % 9) * .28;
    box(room, x, .9 + h / 2, -7.15, .58, h, .25, mat("#29334d"), false);
    for (let wy = 1.1; wy < h + .4; wy += .52) box(room, x - .12, wy, -6.98, .08, .12, .025, mat(i % 3 ? "#e5b982" : "#a8bdd6"), false);
  }
  sphere(room, 6.8, 4.8, -7, .62, .62, .12, mat("#f1d6a7"));

  // Main service counter and pastry display.
  box(room, -4.4, .72, -1.7, 5.1, 1.35, 1.35, wood);
  box(room, -4.4, 1.43, -1.7, 5.35, .18, 1.52, cream);
  box(room, -4.4, .76, -.99, 4.85, .045, .05, brass, false);
  box(room, -5.5, 1.95, -1.7, 1.8, .82, .72, glass, false);
  box(room, -5.5, 1.55, -1.7, 1.9, .12, .82, brass);
  for (let i = 0; i < 4; i++) sphere(room, -6.15 + i * .42, 1.72, -1.68, .18, .12, .18, mat(i % 2 ? "#d99d69" : "#e9c68e"));
  // Espresso machine, cups, grinder.
  box(room, -6.55, 1.86, -2.2, .72, .72, .58, mat("#b7a9a1", .3, .35));
  box(room, -6.55, 2.18, -1.89, .52, .12, .04, mat("#332c3a"));
  for (let i = 0; i < 3; i++) cylinder(room, -3.4 + i * .36, 1.63, -1.65, .13, .15, .2, cream);

  // Back bar shelving with books, jars and under-shelf light.
  box(room, -1.2, 2.75, -5.78, 4.6, 2.25, .38, darkWood);
  for (let y of [2.05, 2.9, 3.75]) box(room, -1.2, y, -5.48, 4.45, .09, .52, brass);
  const bookColors = ["#b77979", "#78988b", "#c8a66f", "#8c7bab", "#bd8c9f"];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 8; i++) {
    const b = box(room, -3.1 + i * .54, 2.28 + row * .85, -5.47, .25, .42 + (i % 3) * .08, .24, mat(bookColors[(i + row) % bookColors.length]));
    b.rotation.z = (i % 2 ? .08 : -.04);
  }
  box(room, -.8, 4.7, -5.4, 2.8, .12, .25, cream);

  // Communal table, chairs and small cups.
  box(room, -1.4, 1.28, 1.65, 4.2, .18, 1.45, wood);
  for (const x of [-2.8, 0]) for (const z of [1.2, 2.1]) box(room, x, .58, z, .14, 1.25, .14, darkWood);
  for (let x of [-2.2, -1.35, -.5]) cylinder(room, x, 1.43, 1.55, .12, .14, .16, cream);
  // Sofa lounge, cushions and coffee table.
  box(room, 5.3, .62, 2.1, 4.3, .62, 1.55, plum);
  box(room, 5.3, 1.05, 2.78, 4.3, 1.1, .38, mat("#63486f"));
  for (let x of [3.9, 5.3, 6.7]) box(room, x, 1.15, 2.1, 1.1, .55, .28, mat(x === 5.3 ? "#b88ba7" : "#9a7ca0"));
  box(room, 5.25, .55, 4.35, 2.8, .18, 1.35, wood);
  cylinder(room, 5.25, .28, 4.35, .28, .35, .52, darkWood);
  // Armchairs and round side tables.
  for (const x of [-6.2, 1.2]) {
    box(room, x, .55, 3.8, 1.35, .6, 1.25, mat("#98748b"));
    box(room, x, 1.05, 4.25, 1.35, 1.05, .24, plum);
    cylinder(room, x + .95, .48, 3.4, .46, .5, .12, wood);
  }

  // Plants: terracotta pots, trunks and stylized leaves.
  function plant(x, z, size = 1) {
    cylinder(room, x, .35 * size, z, .42 * size, .32 * size, .7 * size, mat("#b87570"));
    cylinder(room, x, .95 * size, z, .055 * size, .07 * size, .85 * size, mat("#668568"));
    for (let i = 0; i < 7; i++) {
      const leaf = sphere(room, x + Math.sin(i * 2.4) * .42 * size, 1.2 * size + (i % 3) * .25 * size, z + Math.cos(i * 2.4) * .32 * size, .18 * size, .48 * size, mat(i % 2 ? "#6e9b78" : "#8caf83"));
      leaf.rotation.z = Math.sin(i * 2.4) * .7;
    }
  }
  plant(-8, 4.8, 1.2); plant(8, -3.7, 1.1); plant(-7.2, -4.5, .8);

  // Reading nook and loft stairs.
  box(room, -7.25, 1.45, -3.1, 1.25, 2.7, .55, darkWood);
  for (let y = .65; y < 2.7; y += .62) box(room, -6.55, y, -2.78, .06, .06, .95, brass);
  for (let i = 0; i < 7; i++) {
    const step = box(room, 7.55 - i * .22, .22 + i * .27, -1.1 + i * .53, 1.55, .22, .72, wood);
    step.rotation.x = -.02;
  }
  box(room, 8.15, 1.65, .95, .16, 3.1, .16, brass);

  // Pendant lamps and warm pools of practical light.
  for (const x of [-5.3, -1.2, 4.3]) {
    cylinder(room, x, 5.1, -.7, .025, .025, 1.8, darkWood);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(.55, .48, 20, 1, true), mat("#d7a879", .45, .12));
    shade.position.set(x, 4.15, -.7); shade.castShadow = true; room.add(shade);
    sphere(room, x, 3.95, -.7, .14, .14, .14, new THREE.MeshBasicMaterial({ color: "#ffe0a8" }));
    const light = new THREE.PointLight("#ffc98b", 2.1, 8); light.position.set(x, 3.9, -.7); room.add(light);
  }

  // Lighting, including cool window bounce and warm fill.
  scene.add(new THREE.HemisphereLight("#d9ddff", "#49343e", 1.35));
  const key = new THREE.DirectionalLight("#ffe0bc", 3.1); key.position.set(-5, 11, 7); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -12; key.shadow.camera.right = 12; key.shadow.camera.top = 12; key.shadow.camera.bottom = -12; scene.add(key);
  const windowFill = new THREE.PointLight("#93b9ed", 1.5, 13); windowFill.position.set(5, 3.5, -4.8); scene.add(windowFill);

  // Procedural 3D visitors, with a nameplate and simple breathing/idle motion.
  const avatars = new Map();
  function makeAvatar(name, local, seated) {
    const root = new THREE.Group();
    const seed = Array.from(String(name)).reduce((a, c) => a + c.charCodeAt(0), 0);
    const skinTones = ["#f0c5a7", "#d8a17f", "#b97961", "#f2d3bc"];
    const hairTones = ["#34263b", "#5a3d36", "#282d3b", "#8b5c45"];
    const clothes = ["#9876b2", "#789d91", "#c28a8d", "#6f82aa", "#d3a36f"];
    const skin = mat(skinTones[seed % skinTones.length]), hair = mat(hairTones[(seed >> 2) % hairTones.length]), outfit = mat(clothes[(seed >> 3) % clothes.length]);
    const body = new THREE.Group(); root.add(body);
    sphere(body, 0, 1.58, 0, .38, .42, .32, skin);
    sphere(body, 0, 1.83, -.04, .4, .24, .35, hair);
    sphere(body, -.28, 1.58, .02, .12, .2, .2, hair); sphere(body, .28, 1.58, .02, .12, .2, .2, hair);
    box(body, 0, .98, 0, .68, .82, .4, outfit);
    const arms = [];
    for (const side of [-1, 1]) {
      const arm = cylinder(body, side * .43, 1.05, 0, .105, .13, .7, skin, 12);
      arm.rotation.z = side * -.18; arms.push(arm);
      cylinder(body, side * .17, .34, seated ? .28 : .02, .13, .15, seated ? .62 : .65, mat("#463b50"), 12);
    }
    const eyes = mat("#382d3c");
    sphere(body, -.13, 1.61, .292, .035, .045, .025, eyes); sphere(body, .13, 1.61, .292, .035, .045, .025, eyes);
    // Floating name plaque uses a canvas texture.
    const labelCanvas = document.createElement("canvas"); labelCanvas.width = 512; labelCanvas.height = 128;
    const ctx = labelCanvas.getContext("2d");
    ctx.fillStyle = "rgba(31,24,43,.78)"; ctx.beginPath(); ctx.roundRect(12, 18, 488, 94, 34); ctx.fill();
    ctx.strokeStyle = "rgba(240,211,181,.75)"; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = "#fff0df"; ctx.font = "bold 48px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(String(name || "Tambay").slice(0, 18), 256, 66);
    const texture = new THREE.CanvasTexture(labelCanvas); texture.colorSpace = THREE.SRGBColorSpace;
    const plaque = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
    plaque.scale.set(1.65, .42, 1); plaque.position.set(0, 2.45, 0); root.add(plaque);
    root.userData = { body, plaque, local, seated, arms, phase: Math.random() * 6 };
    return root;
  }
  function positionAvatar(root, x, y, seated) {
    const px = (Math.max(7, Math.min(93, Number(x) || 54)) - 50) / 100 * 15.2;
    const pz = (Math.max(56, Math.min(91, Number(y) || 82)) - 54) / 37 * 8.7 - 4.2;
    root.position.set(px, 0, pz);
    root.userData.seated = !!seated;
    root.userData.body.position.y = seated ? -.18 : 0;
    root.userData.body.rotation.x = seated ? -.08 : 0;
    root.userData.body.children.forEach((part, index) => {
      if (index === 7 || index === 8) part.rotation.x = seated ? -1.05 : 0;
    });
  }
  function updateLocal(e) {
    const d = e.detail || {};
    let avatar = avatars.get("local");
    if (!avatar) { avatar = makeAvatar("YOU", true, !!d.seated); avatars.set("local", avatar); scene.add(avatar); }
    positionAvatar(avatar, d.x, d.y, d.seated);
  }
  function updateRemote(e) {
    const visitors = e.detail || [];
    const seen = new Set();
    visitors.forEach(v => {
      const id = String(v.user_id || v.display_name || Math.random()); seen.add(id);
      let avatar = avatars.get(id);
      if (!avatar) { avatar = makeAvatar(v.display_name || "Tambay", false, v.action === "sit"); avatars.set(id, avatar); scene.add(avatar); }
      positionAvatar(avatar, v.x, v.y, v.action === "sit");
      avatar.userData.plaque.visible = true;
      avatar.userData.targetName = v.display_name || "Tambay";
    });
    for (const [id, avatar] of avatars) if (id !== "local" && !seen.has(id)) { scene.remove(avatar); avatars.delete(id); }
  }
  window.addEventListener("vc3d:local-player", updateLocal);
  window.addEventListener("vc3d:remote-players", updateRemote);
  updateLocal({ detail: { x: 54, y: 82, seated: false } });

  // Rain particles outside the windows, visible only when rainy mode is selected.
  const rainCount = 520, rainPositions = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) { rainPositions[i * 3] = 1.5 + Math.random() * 6.5; rainPositions[i * 3 + 1] = Math.random() * 5.2; rainPositions[i * 3 + 2] = -7.5 - Math.random() * 1.5; }
  const rainGeometry = new THREE.BufferGeometry(); rainGeometry.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));
  const rain = new THREE.Points(rainGeometry, new THREE.PointsMaterial({ color: "#c8def8", size: .035, transparent: true, opacity: .55 }));
  scene.add(rain); rain.visible = false;

  const resize = () => {
    const w = Math.max(1, sceneHost.clientWidth), h = Math.max(1, sceneHost.clientHeight);
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(sceneHost); resize();
  // Mouse users may still drag; touch users use the on-screen camera pad.
  if (window.matchMedia("(pointer:fine)").matches) {
    let down = null, dragging = false;
    renderer.domElement.addEventListener("pointerdown", e => { down = { x: e.clientX, y: e.clientY, orbit, elevation }; dragging = false; renderer.domElement.setPointerCapture(e.pointerId); });
    renderer.domElement.addEventListener("pointermove", e => {
      if (!down) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.abs(dx) + Math.abs(dy) > 5) dragging = true;
      if (dragging) { orbit = down.orbit - dx * .0035; elevation = Math.max(.30, Math.min(.98, down.elevation + dy * .0025)); placeCamera(); }
    });
    renderer.domElement.addEventListener("pointerup", e => { if (dragging) { e.stopPropagation(); e.preventDefault(); } down = null; });
    renderer.domElement.addEventListener("pointercancel", () => { down = null; });
    renderer.domElement.addEventListener("wheel", e => { distance = Math.max(15, Math.min(30, distance + e.deltaY * .012)); placeCamera(); e.preventDefault(); }, { passive: false });
  }
  const view = document.getElementById("virtualCafeView");
  const observer = new MutationObserver(() => {
    const night = view.classList.contains("vc-night"), wet = view.classList.contains("vc-rainy");
    scene.background.set(night ? "#101426" : "#27283e"); scene.fog.color.set(night ? "#101426" : "#27283e");
    key.intensity = night ? 1.35 : 3.1; windowFill.intensity = night ? 2.2 : 1.5; rain.visible = wet;
    rain.material.opacity = wet ? .72 : 0;
  });
  observer.observe(view, { attributes: true, attributeFilter: ["class"] });

  const controls = document.querySelector(".vc-view-controls");
  if (controls) controls.addEventListener("click", e => {
    const action = e.target.closest("[data-view-action]")?.dataset.viewAction;
    if (action === "in") distance = Math.max(15, distance - 1.4);
    if (action === "out") distance = Math.min(30, distance + 1.4);
    if (action === "reset") { distance = 25; orbit = .72; elevation = .76; }
    if (action) placeCamera();
  });

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    rain.rotation.z = Math.sin(t * .4) * .015;
    avatars.forEach ? null : null;
    for (const avatar of avatars.values()) {
      const data = avatar.userData;
      data.body.position.y += (data.seated ? -.18 : 0) * .03;
      data.body.position.y += Math.sin(t * 1.8 + data.phase) * .012;
      data.plaque.quaternion.copy(camera.quaternion);
    }
    renderer.render(scene, camera);
  }
  animate();
  window.addEventListener("pagehide", () => { observer.disconnect(); renderer.dispose(); }, { once: true });
})();
