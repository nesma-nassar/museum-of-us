/* The building on the cover.
   A small, hand-built Three.js scene: warm stone, a gold dome,
   columns, floating dust and a slow drift. Everything is procedural,
   so there are no models or textures to download.
   If WebGL or the CDN is unavailable, the caller shows an
   illustration instead. */

let THREE = null;

async function loadThree() {
  if (THREE) return THREE;
  const mod = await import("three");
  THREE = mod;
  return THREE;
}

function radialTexture(T, inner, outer) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new T.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export async function mountMuseum(container, options = {}) {
  const onEnter = options.onEnter || (() => {});
  let T;
  try {
    T = await loadThree();
  } catch (err) {
    return { ok: false, reason: "cdn" };
  }

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isSmall = window.matchMedia("(max-width: 720px)").matches;

  let renderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: !isSmall, alpha: true, powerPreference: "high-performance" });
  } catch (err) {
    return { ok: false, reason: "webgl" };
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmall ? 1.6 : 2));
  renderer.setSize(container.clientWidth, container.clientHeight, false);
  renderer.shadowMap.enabled = !isSmall;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.88;
  renderer.domElement.style.opacity = "0";
  renderer.domElement.style.transition = "opacity 1.4s ease";
  container.appendChild(renderer.domElement);

  const scene = new T.Scene();
  scene.fog = new T.Fog(0xf6efe2, 40, 86);

  const camera = new T.PerspectiveCamera(32, container.clientWidth / container.clientHeight, 0.1, 200);
  camera.position.set(0, 11.6, 44);
  camera.lookAt(0, 9.15, 0);

  /* ---------- lights ---------- */

  scene.add(new T.HemisphereLight(0xfff7e6, 0xb9a385, 0.62));

  const sun = new T.DirectionalLight(0xffedc9, 2.6);
  sun.position.set(16, 24, 14);
  sun.castShadow = !isSmall;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 70;
  sun.shadow.camera.left = -22;
  sun.shadow.camera.right = 22;
  sun.shadow.camera.top = 24;
  sun.shadow.camera.bottom = -6;
  sun.shadow.bias = -0.0006;
  sun.shadow.radius = 3;
  scene.add(sun);

  const fill = new T.DirectionalLight(0xd8e3f0, 0.42);
  fill.position.set(-16, 10, -10);
  scene.add(fill);

  const warmDoor = new T.PointLight(0xffc978, 9, 16, 2);
  warmDoor.position.set(0, 2.4, 6.4);
  scene.add(warmDoor);

  const warmWinL = new T.PointLight(0xffcf94, 3.4, 12, 2);
  warmWinL.position.set(-9.6, 3.4, 4.2);
  scene.add(warmWinL);
  const warmWinR = warmWinL.clone();
  warmWinR.position.set(9.6, 3.4, 4.2);
  scene.add(warmWinR);

  /* ---------- materials ---------- */

  const stone = new T.MeshStandardMaterial({ color: 0xece0c9, roughness: 0.9, metalness: 0.02 });
  const stoneShade = new T.MeshStandardMaterial({ color: 0xe1d1b5, roughness: 0.95, metalness: 0.02 });
  const stoneWarm = new T.MeshStandardMaterial({ color: 0xe8d7bb, roughness: 0.88, metalness: 0.03 });
  const gold = new T.MeshStandardMaterial({ color: 0xbf9748, roughness: 0.38, metalness: 0.72 });
  const dark = new T.MeshStandardMaterial({ color: 0x4a3a2c, roughness: 0.8, metalness: 0.05 });
  const glow = new T.MeshBasicMaterial({ color: 0xf6c489 });

  const museum = new T.Group();
  museum.scale.setScalar(0.78);
  scene.add(museum);

  const add = (geometry, material, x, y, z, parent = museum) => {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = !isSmall;
    mesh.receiveShadow = !isSmall;
    parent.add(mesh);
    return mesh;
  };

  /* ---------- ground ---------- */

  const ground = new T.Mesh(
    new T.CircleGeometry(46, 64),
    new T.MeshStandardMaterial({ color: 0xe4d6bd, roughness: 1, metalness: 0 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = !isSmall;
  scene.add(ground);

  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: radialTexture(T, "rgba(255,236,199,0.85)", "rgba(255,236,199,0)"),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity: 0.75
    })
  );
  halo.scale.set(34, 34, 1);
  halo.position.set(0, 5.5, -4);
  scene.add(halo);

  /* ---------- building ---------- */

  // main block + wings
  add(new T.BoxGeometry(15, 7.6, 11), stone, 0, 3.8, 0);
  add(new T.BoxGeometry(6.4, 5.6, 9), stoneShade, -10.4, 2.8, -0.4);
  add(new T.BoxGeometry(6.4, 5.6, 9), stoneShade, 10.4, 2.8, -0.4);

  // cornices
  add(new T.BoxGeometry(15.8, 0.42, 11.8), stoneWarm, 0, 7.72, 0);
  add(new T.BoxGeometry(6.9, 0.34, 9.6), stoneWarm, -10.4, 5.72, -0.4);
  add(new T.BoxGeometry(6.9, 0.34, 9.6), stoneWarm, 10.4, 5.72, -0.4);

  // gold trim line
  add(new T.BoxGeometry(15.9, 0.07, 11.9), gold, 0, 7.94, 0);

  // drum + dome
  add(new T.CylinderGeometry(2.75, 2.95, 2.0, 40), stoneWarm, 0, 8.6, -0.6);
  add(new T.CylinderGeometry(2.95, 2.95, 0.18, 40), gold, 0, 9.62, -0.6);
  const dome = add(new T.SphereGeometry(2.72, 44, 22, 0, Math.PI * 2, 0, Math.PI / 2), gold, 0, 9.68, -0.6);
  dome.castShadow = false;
  add(new T.CylinderGeometry(0.16, 0.16, 0.7, 12), gold, 0, 12.5, -0.6);
  add(new T.SphereGeometry(0.3, 16, 12), gold, 0, 12.95, -0.6);

  // recessed wall behind the columns, so the portico has depth
  add(new T.BoxGeometry(10.6, 5.9, 0.35), new T.MeshStandardMaterial({ color: 0xd3c0a2, roughness: 1 }), 0, 3.6, 4.78);

  // portico columns
  const columnGeo = new T.CylinderGeometry(0.29, 0.34, 6.2, 20);
  const baseGeo = new T.BoxGeometry(0.86, 0.26, 0.86);
  const capGeo = new T.BoxGeometry(0.92, 0.22, 0.92);
  for (let i = 0; i < 6; i++) {
    const x = -5 + i * 2;
    add(columnGeo, stone, x, 3.35, 5.55);
    add(baseGeo, stoneWarm, x, 0.3, 5.55);
    add(capGeo, stoneWarm, x, 6.4, 5.55);
  }

  // entablature + pediment
  add(new T.BoxGeometry(11.4, 1.05, 2.4), stoneWarm, 0, 7.0, 5.4);
  add(new T.BoxGeometry(11.6, 0.09, 2.5), gold, 0, 7.55, 5.4);

  const pedimentShape = new T.Shape();
  pedimentShape.moveTo(-5.85, 0);
  pedimentShape.lineTo(5.85, 0);
  pedimentShape.lineTo(0, 2.9);
  pedimentShape.lineTo(-5.85, 0);
  const pedimentGeo = new T.ExtrudeGeometry(pedimentShape, { depth: 2.4, bevelEnabled: false });
  const pediment = add(pedimentGeo, stoneWarm, 0, 7.6, 4.3);
  pediment.position.z = 4.3;

  // a small gold rosette in the pediment
  const rosette = add(new T.CircleGeometry(0.5, 24), gold, 0, 8.55, 6.72);
  rosette.castShadow = false;

  // door + glow behind it
  add(new T.BoxGeometry(3.1, 4.3, 0.3), dark, 0, 2.15, 5.42);
  const doorGlow = add(new T.PlaneGeometry(2.5, 3.6), glow, 0, 2.05, 5.28);
  doorGlow.castShadow = false;
  doorGlow.rotation.y = Math.PI;

  // steps
  for (let i = 0; i < 4; i++) {
    add(new T.BoxGeometry(13.5 + i * 1.6, 0.34, 1.1 + i * 0.5), stone, 0, 0.17 + i * 0.34, 7.1 + i * 0.45);
  }

  // windows on the wings, each set in a slightly darker recess
  const winGeo = new T.PlaneGeometry(1.0, 1.8);
  const frameGeo = new T.PlaneGeometry(1.24, 2.04);
  const recessMat = new T.MeshStandardMaterial({ color: 0xb9a684, roughness: 1 });
  const wingXs = [-12.2, -10.4, -8.6, 8.6, 10.4, 12.2];
  wingXs.forEach((x) => {
    const frame = add(frameGeo, recessMat, x, 3.5, 4.05);
    frame.castShadow = false;
    const win = add(winGeo, glow, x, 3.5, 4.07);
    win.castShadow = false;
  });

  // tall windows on the main block flanks
  const tallWin = new T.PlaneGeometry(1.1, 3.0);
  const tallFrame = new T.PlaneGeometry(1.34, 3.24);
  [-6.2, 6.2].forEach((x) => {
    const frame = add(tallFrame, recessMat, x, 4.4, 5.55);
    frame.castShadow = false;
    const win = add(tallWin, glow, x, 4.4, 5.57);
    win.castShadow = false;
  });

  // planters flanking the steps
  [-7.6, 7.6].forEach((x) => {
    add(new T.CylinderGeometry(0.66, 0.56, 0.62, 18), stoneWarm, x, 0.31, 7.6);
    const bush = add(new T.SphereGeometry(0.78, 18, 14), new T.MeshStandardMaterial({ color: 0xa2b79a, roughness: 1 }), x, 1.02, 7.6);
    bush.scale.y = 0.9;
  });

  /* ---------- dust ---------- */

  const dustCount = isSmall ? 130 : 320;
  const positions = new Float32Array(dustCount * 3);
  const speeds = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 46;
    positions[i * 3 + 1] = Math.random() * 18;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 34;
    speeds[i] = 0.1 + Math.random() * 0.28;
  }
  const dustGeo = new T.BufferGeometry();
  dustGeo.setAttribute("position", new T.BufferAttribute(positions, 3));
  const dustMat = new T.PointsMaterial({
    color: 0xd8b57c,
    size: 0.11,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
    blending: T.AdditiveBlending,
    sizeAttenuation: true
  });
  const dust = new T.Points(dustGeo, dustMat);
  scene.add(dust);

  /* ---------- interaction ---------- */

  const state = {
    baseY: 11.6,
    pointerX: 0,
    pointerY: 0,
    targetX: 0,
    targetY: 0,
    dragX: 0,
    dragging: false,
    lastX: 0,
    drift: 0,
    visible: true,
    running: true
  };

  const onPointerMove = (event) => {
    const rect = container.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    state.targetX = Math.max(-0.5, Math.min(0.5, nx));
    state.targetY = Math.max(-0.4, Math.min(0.4, ny));
    if (state.dragging) {
      state.dragX += (event.clientX - state.lastX) * 0.006;
      state.dragX = Math.max(-0.55, Math.min(0.55, state.dragX));
      state.lastX = event.clientX;
    }
  };
  const onPointerDown = (event) => {
    state.dragging = true;
    state.lastX = event.clientX;
    container.style.cursor = "grabbing";
  };
  const onPointerUp = () => {
    state.dragging = false;
    container.style.cursor = "";
  };
  const onPointerLeave = () => {
    state.dragging = false;
    state.targetX = 0;
    state.targetY = 0;
    container.style.cursor = "";
  };

  container.addEventListener("pointermove", onPointerMove);
  container.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointerup", onPointerUp);
  container.addEventListener("pointerleave", onPointerLeave);

  const raycaster = new T.Raycaster();
  const onClick = (event) => {
    const rect = container.getBoundingClientRect();
    const ndc = new T.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(museum.children, false);
    if (hits.length) onEnter();
  };
  container.addEventListener("click", onClick);

  const onVisibility = () => {
    state.visible = !document.hidden;
  };
  document.addEventListener("visibilitychange", onVisibility);

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        state.visible = entry.isIntersecting && !document.hidden;
      });
    },
    { threshold: 0.02 }
  );
  observer.observe(container);

  const BASE_Z = 44;
  const BASE_Y = 11.6;
  const resize = () => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.fov = w < 720 ? 40 : 32;
    // On a narrow phone screen the building has to move back to fit,
    // and the camera rises with it so the pitch stays the same.
    const fit = Math.min(1.18, Math.max(1, 0.62 / camera.aspect));
    const z = BASE_Z * fit;
    camera.position.z = z;
    camera.position.y = BASE_Y * (z / BASE_Z);
    state.baseY = camera.position.y;
    camera.updateProjectionMatrix();
    camera.lookAt(0, 9.15, 0);
    renderer.setSize(w, h, false);
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  resize();

  /* ---------- loop ---------- */

  const clock = new T.Clock();
  let frame = 0;

  const tick = () => {
    if (!state.running) return;
    frame = requestAnimationFrame(tick);
    const t = clock.getElapsedTime();

    if (state.visible) {
      const ease = 0.045;
      state.pointerX += (state.targetX - state.pointerX) * ease;
      state.pointerY += (state.targetY - state.pointerY) * ease;

      if (!prefersReduced) {
        state.drift = Math.sin(t * 0.11) * 0.09;
        museum.rotation.y = state.drift + state.pointerX * 0.22 + state.dragX;
        museum.position.y = Math.sin(t * 0.5) * 0.05;
        camera.position.y = (state.baseY || 11.6) + state.pointerY * 0.9 + Math.sin(t * 0.32) * 0.12;
        camera.position.x = state.pointerX * 1.5;
      } else {
        museum.rotation.y = state.dragX + state.pointerX * 0.18;
      }
      camera.lookAt(0, 9.15, 0);

      const pos = dustGeo.attributes.position;
      for (let i = 0; i < dustCount; i++) {
        let y = pos.array[i * 3 + 1] + speeds[i] * 0.012;
        if (y > 18) y = -0.5;
        pos.array[i * 3 + 1] = y;
        pos.array[i * 3] += Math.sin(t * 0.4 + i) * 0.0016;
      }
      pos.needsUpdate = true;

      warmDoor.intensity = 8.4 + Math.sin(t * 1.6) * 0.7;
      renderer.render(scene, camera);
    }
  };

  tick();
  requestAnimationFrame(() => {
    renderer.domElement.style.opacity = "1";
  });

  return {
    ok: true,
    dispose() {
      state.running = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointerup", onPointerUp);
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerdown", onPointerDown);
      container.removeEventListener("pointerleave", onPointerLeave);
      container.removeEventListener("click", onClick);
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (m.map) m.map.dispose();
            m.dispose();
          });
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    }
  };
}
