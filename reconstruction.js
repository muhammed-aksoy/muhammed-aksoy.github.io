/* ==========================================================================
   reconstruction.js — photogrammetric reconstruction, as an animated figure.

   Shows the actual shape of the work rather than a generic 3D flourish:
   several camera stations observe one geo-referenced tile, rays converge on
   the scene, a sparse point cloud accumulates from those observations, and
   the structure's edges resolve once enough points exist. Then it resets.

   Reuses the `three` already fetched for the hero diagram — the import map
   resolves both to one module instance, so this costs no extra download.

   Same fallback contract as the hero: an inline SVG is the static truth, and
   this only ever runs as an enhancement. Under reduced motion, no WebGL
   context, or a failed import, the SVG simply stays.
   ========================================================================== */

import * as THREE from "three";

const MAX_DPR = 1.75;

export async function createReconstruction({ canvas, token, onMotionChange }) {
  if (!canvas) return null;

  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: true, alpha: true, powerPreference: "low-power"
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_DPR));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 520 / 380, 0.1, 100);

  const disposables = [];
  const keep = (g) => { disposables.push(g); return g; };

  const mats = {
    grid: new THREE.LineBasicMaterial({ transparent: true, opacity: 0.35 }),
    cam: new THREE.LineBasicMaterial({ transparent: true, opacity: 0.9 }),
    ray: new THREE.LineBasicMaterial({ transparent: true, opacity: 0.22 }),
    edge: new THREE.LineBasicMaterial({ transparent: true, opacity: 0 }),
    plan: new THREE.LineBasicMaterial({ transparent: true, opacity: 0 }),
    sat: new THREE.LineBasicMaterial({ transparent: true, opacity: 0.9 }),
    swath: new THREE.LineBasicMaterial({ transparent: true, opacity: 0 }),
    pts: new THREE.PointsMaterial({
      size: 2.6, sizeAttenuation: false, transparent: true, opacity: 0.95
    })
  };

  function applyTheme() {
    mats.grid.color = new THREE.Color(token("--line-strong") || "#2b2f33");
    mats.cam.color = new THREE.Color(token("--line-bright") || "#4a4f55");
    mats.ray.color = new THREE.Color(token("--line-bright") || "#4a4f55");
    mats.edge.color = new THREE.Color(token("--muted") || "#a1a5aa");
    mats.pts.color = new THREE.Color(token("--text") || "#f2f3f4");
    // The satellite and its swath are the one signal-coloured thing here:
    // they mark the pass that starts the whole reconstruction.
    mats.sat.color = new THREE.Color(token("--signal") || "#e08c3e");
    mats.swath.color = new THREE.Color(token("--signal") || "#e08c3e");
    mats.plan.color = new THREE.Color(token("--line-bright") || "#4a4f55");
  }
  applyTheme();

  const world = new THREE.Group();
  scene.add(world);

  /* ── Ground: the geo-referenced tile the scene is registered against ── */
  const GRID = 4, STEP = 0.8, HALF = (GRID * STEP) / 2;
  const gpts = [];
  for (let i = 0; i <= GRID; i++) {
    const o = -HALF + i * STEP;
    gpts.push(new THREE.Vector3(-HALF, 0, o), new THREE.Vector3(HALF, 0, o));
    gpts.push(new THREE.Vector3(o, 0, -HALF), new THREE.Vector3(o, 0, HALF));
  }
  world.add(new THREE.LineSegments(
    keep(new THREE.BufferGeometry().setFromPoints(gpts)), mats.grid
  ));

  /* ── Subject: a small site. `pos` is the footprint centre ON the ground;
       height is size[1], so a block always grows upward from its own
       footprint rather than from thin air. ── */
  const blocks = [
    { pos: [-0.55, -0.3], size: [1.25, 1.3, 1.15] },
    { pos: [0.8, 0.42], size: [1.0, 0.85, 1.0] },
    { pos: [0.1, -1.2], size: [0.7, 0.6, 0.8] }
  ];

  /* Footprints are surveyed before anything is modelled, so they are drawn
     first and stay: the buildings rise out of them. */
  const footprints = blocks.map(({ pos, size }) => {
    const hx = size[0] / 2, hz = size[2] / 2;
    const g = keep(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(pos[0] - hx, 0.004, pos[1] - hz),
      new THREE.Vector3(pos[0] + hx, 0.004, pos[1] - hz),
      new THREE.Vector3(pos[0] + hx, 0.004, pos[1] + hz),
      new THREE.Vector3(pos[0] - hx, 0.004, pos[1] + hz),
      new THREE.Vector3(pos[0] - hx, 0.004, pos[1] - hz)
    ]));
    const line = new THREE.Line(g, mats.plan);
    world.add(line);
    return line;
  });

  const shells = blocks.map(({ pos, size }) => {
    const box = new THREE.BoxGeometry(size[0], size[1], size[2]);
    const e = new THREE.LineSegments(keep(new THREE.EdgesGeometry(box)), mats.edge);
    box.dispose();
    e.position.set(pos[0], size[1] / 2, pos[1]);
    world.add(e);
    return { mesh: e, height: size[1], x: pos[0], z: pos[1] };
  });

  /* ── Point cloud sampled across the visible faces of that massing ── */
  const CLOUD = 900;
  const cloud = new Float32Array(CLOUD * 3);
  for (let i = 0; i < CLOUD; i++) {
    const b = blocks[i % blocks.length];
    const cx = b.pos[0], cz = b.pos[1];
    const sx = b.size[0], sy = b.size[1], sz = b.size[2];
    const cy = sy / 2;
    const u = Math.random() - 0.5, v = Math.random() - 0.5;

    // Pick a face, then jitter slightly off it — real clouds are noisy.
    const face = Math.floor(Math.random() * 5);
    let x = cx + u * sx, y = cy + v * sy, z = cz + (Math.random() - 0.5) * sz;
    if (face === 0) y = cy + sy / 2;
    else if (face === 1) x = cx - sx / 2;
    else if (face === 2) x = cx + sx / 2;
    else if (face === 3) z = cz + sz / 2;
    else z = cz - sz / 2;

    const n = 0.022;
    cloud[i * 3] = x + (Math.random() - 0.5) * n;
    cloud[i * 3 + 1] = y + (Math.random() - 0.5) * n;
    cloud[i * 3 + 2] = z + (Math.random() - 0.5) * n;
  }
  const cloudGeo = keep(new THREE.BufferGeometry());
  cloudGeo.setAttribute("position", new THREE.BufferAttribute(cloud, 3));
  cloudGeo.setDrawRange(0, 0);
  world.add(new THREE.Points(cloudGeo, mats.pts));

  /* ── Satellite ────────────────────────────────────────────────────────
     The other half of the capture: a nadir pass that covers the whole tile
     at once and lays down the footprints, before the ground stations add
     the facades the satellite cannot see. Drawn above and outside the
     station arc so the two sources read as different things.
     ── */
  const satellite = new THREE.Group();
  satellite.position.set(-1.2, 2.55, -1.55);
  world.add(satellite);

  // Body
  const satBody = new THREE.BoxGeometry(0.44, 0.3, 0.38);
  satellite.add(new THREE.LineSegments(keep(new THREE.EdgesGeometry(satBody)), mats.sat));
  satBody.dispose();

  // Solar wings, one either side
  [-1, 1].forEach((side) => {
    const panel = new THREE.PlaneGeometry(0.62, 0.26);
    const p = new THREE.LineSegments(keep(new THREE.EdgesGeometry(panel)), mats.sat);
    panel.dispose();
    p.position.x = side * 0.56;
    p.rotation.x = Math.PI / 2;
    satellite.add(p);
    // A couple of cell divisions so it reads as a panel, not a card.
    for (const t of [-0.16, 0, 0.16]) {
      satellite.add(new THREE.Line(
        keep(new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(side * 0.56 + t, 0, -0.13),
          new THREE.Vector3(side * 0.56 + t, 0, 0.13)
        ])), mats.sat
      ));
    }
  });

  // Nadir footprint: a wide frustum from the satellite down over the tile.
  const satSwath = [];
  [[-HALF, -HALF], [HALF, -HALF], [HALF, HALF], [-HALF, HALF]].forEach((c, k, arr) => {
    const corner = new THREE.Vector3(c[0], 0, c[1]);
    const from = satellite.position.clone();
    satSwath.push(from, corner.clone());
    const next = arr[(k + 1) % arr.length];
    satSwath.push(corner.clone(), new THREE.Vector3(next[0], 0, next[1]));
  });
  const satBeam = new THREE.LineSegments(
    keep(new THREE.BufferGeometry().setFromPoints(satSwath)), mats.swath
  );
  world.add(satBeam);

  /* ── Camera stations on an arc above the tile ── */
  const STATIONS = 5;
  const stations = [];
  const target = new THREE.Vector3(0, 0.55, 0);

  for (let i = 0; i < STATIONS; i++) {
    const a = (-0.58 + (i / (STATIONS - 1)) * 1.16) * Math.PI;
    const pos = new THREE.Vector3(
      Math.cos(a) * 2.45,
      1.72 + Math.sin(i * 1.7) * 0.14,
      Math.sin(a) * 2.45
    );

    // A frustum drawn as a small open pyramid pointing at the subject.
    const dir = target.clone().sub(pos).normalize();
    const right = new THREE.Vector3()
      .crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(right, dir).normalize();
    const c = pos.clone().add(dir.clone().multiplyScalar(0.42));
    const hw = 0.16, hh = 0.11;
    const corners = [
      c.clone().addScaledVector(right, hw).addScaledVector(up, hh),
      c.clone().addScaledVector(right, hw).addScaledVector(up, -hh),
      c.clone().addScaledVector(right, -hw).addScaledVector(up, -hh),
      c.clone().addScaledVector(right, -hw).addScaledVector(up, hh)
    ];
    const seg = [];
    for (let k = 0; k < 4; k++) {
      seg.push(pos.clone(), corners[k].clone());
      seg.push(corners[k].clone(), corners[(k + 1) % 4].clone());
    }

    const fMat = mats.cam.clone();
    fMat.opacity = 0.25;
    disposables.push(fMat);
    const frustum = new THREE.LineSegments(
      keep(new THREE.BufferGeometry().setFromPoints(seg)), fMat
    );
    world.add(frustum);

    // Rays from this station to a few points on the subject.
    const rayPts = [];
    for (let r = 0; r < 3; r++) {
      const idx = Math.floor(Math.random() * CLOUD) * 3;
      rayPts.push(
        pos.clone(),
        new THREE.Vector3(cloud[idx], cloud[idx + 1], cloud[idx + 2])
      );
    }
    const rMat = mats.ray.clone();
    rMat.opacity = 0;
    disposables.push(rMat);
    const rays = new THREE.LineSegments(
      keep(new THREE.BufferGeometry().setFromPoints(rayPts)), rMat
    );
    world.add(rays);

    stations.push({ frustum, rays });
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_DPR));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  /* ── capture → accumulate → resolve, then reset ── */
  const CYCLE = 12;      // seconds for a full pass
  const SAT_PASS = 1.9;  // satellite sweep + footprint survey
  const CAPTURE = 6.4;   // ground stations finish firing by here

  let raf = 0, running = false, onScreen = false, lost = false;

  // Opens part-way through the capture, never on an empty grid. The loop is
  // started by the IntersectionObserver, so elapsed=0 would mean every
  // visitor arrives at the one frame that shows nothing.
  const START_AT = 3.2;
  let elapsed = START_AT, lastTime = 0;

  // Every visible property is a pure function of `elapsed`, so the first
  // paint and every animated frame go through exactly the same code.
  function applyPhase() {
    // Orbit slowly, so the structure reads as volume rather than a sprite.
    const orbit = (elapsed / CYCLE) * Math.PI * 2 * 0.35 + 0.6;
    camera.position.set(Math.cos(orbit) * 6.2, 3.35, Math.sin(orbit) * 6.2);
    camera.lookAt(0, 0.5, 0);

    // 1. Satellite pass. The swath sweeps the tile first and the surveyed
    //    footprints appear under it — this is what the ground stations then
    //    have something to refine.
    const pass = Math.min(1, Math.max(0, elapsed / SAT_PASS));
    mats.swath.opacity = 0.5 * Math.sin(Math.PI * pass) + 0.06;
    mats.sat.opacity = 0.35 + 0.55 * Math.sin(Math.PI * Math.min(1, pass * 1.2));

    // Footprints land one after another as the swath crosses them.
    footprints.forEach((fp, i) => {
      const at = SAT_PASS * (0.25 + (i / footprints.length) * 0.6);
      fp.material = mats.plan;
      fp.visible = elapsed >= at;
    });
    mats.plan.opacity = 0.75 * Math.min(1, Math.max(0, (elapsed - SAT_PASS * 0.25) / 0.6));

    // 2. Ground stations fire in turn; rays flash, then fade.
    for (let i = 0; i < stations.length; i++) {
      const st = stations[i];
      const since = elapsed - SAT_PASS - (i / STATIONS) * (CAPTURE - SAT_PASS);
      const fired = since >= 0;
      const flash = fired ? Math.max(0, 1 - since / 1.1) : 0;
      st.rays.material.opacity = flash * 0.5;
      st.frustum.material.opacity =
        0.25 + (fired ? 0.55 * Math.max(0, 1 - since / 2.2) : 0);
    }

    // 3. Points accumulate across the station window.
    const fill = Math.min(1, Math.max(0, (elapsed - SAT_PASS) / (CAPTURE - SAT_PASS)));
    cloudGeo.setDrawRange(0, Math.floor(fill * CLOUD));

    // 4. Buildings extrude out of their own footprints. Each starts a beat
    //    after the last, so the site completes rather than snapping on.
    const solved = Math.min(1, Math.max(0, (elapsed - CAPTURE) / 2.4));
    mats.edge.opacity = solved > 0 ? 0.85 : 0;
    mats.pts.opacity = 0.95 - solved * 0.45;

    shells.forEach((s, i) => {
      const stagger = i * 0.16;
      const g = Math.min(1, Math.max(0, (solved - stagger) / (1 - stagger || 1)));
      // Eased so the rise settles instead of stopping dead.
      const e = g * g * (3 - 2 * g);
      s.mesh.visible = e > 0.001;
      s.mesh.scale.y = Math.max(0.001, e);
      s.mesh.position.y = (s.height / 2) * e;
    });
  }

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);

    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0;
    lastTime = now;

    // Hold briefly on the resolved structure before restarting the cycle.
    elapsed += dt;
    if (elapsed > CYCLE) elapsed = 0;

    applyPhase();
    renderer.render(scene, camera);
  }

  function start() {
    if (running || lost || !onScreen || document.hidden) return;
    running = true;
    lastTime = 0;
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  const figure = canvas.closest("[data-recon]");

  function onVisibility() { document.hidden ? stop() : start(); }
  document.addEventListener("visibilitychange", onVisibility);

  function onContextLost(e) {
    e.preventDefault();
    lost = true;
    stop();
    figure?.classList.remove("is-live");
  }
  function onContextRestored() {
    lost = false;
    figure?.classList.add("is-live");
    resize();
    start();
  }
  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);

  const io = "IntersectionObserver" in window
    ? new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          onScreen = en.isIntersecting;
          onScreen ? start() : stop();
        });
      }, { rootMargin: "80px" })
    : null;
  if (io) io.observe(canvas); else onScreen = true;

  const ro = "ResizeObserver" in window
    ? new ResizeObserver(() => { resize(); renderer.render(scene, camera); })
    : null;
  if (ro) ro.observe(canvas); else window.addEventListener("resize", resize);

  const themeObserver = new MutationObserver(() => {
    applyTheme();
    if (!running) renderer.render(scene, camera);
  });
  themeObserver.observe(document.documentElement, {
    attributes: true, attributeFilter: ["data-theme"]
  });

  onMotionChange?.((reduced) => {
    if (reduced) {
      stop();
      figure?.classList.remove("is-live");
    } else {
      figure?.classList.add("is-live");
      start();
    }
  });

  function dispose() {
    stop();
    io?.disconnect();
    ro?.disconnect();
    themeObserver.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    canvas.removeEventListener("webglcontextlost", onContextLost);
    canvas.removeEventListener("webglcontextrestored", onContextRestored);
    disposables.forEach((d) => d.dispose());
    Object.values(mats).forEach((m) => m.dispose());
    renderer.dispose();
  }

  resize();
  applyPhase();
  renderer.render(scene, camera);
  start();

  return { dispose, resize };
}
