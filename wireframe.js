/* ==========================================================================
   wireframe.js — the open-world recognition pipeline, as an exploded
   wireframe diagram.

   This is deliberately NOT ornamental background geometry. It draws the same
   structure as the inline SVG in index.html: a SAR chip enters three nested
   backbone stages, becomes an embedding, and is cut by a knownness boundary
   into predict / defer / reject. The SVG is the source of truth; this module
   is the animated presentation of it.

   Loaded only when: JS runs, a WebGL context exists, motion is allowed, and
   the figure is near the viewport. Any failure leaves the SVG in place.

   Contract with the page:
     - labels are never rendered here; they are DOM, positioned by CSS
     - only the object-side endpoint of each connector is written per frame
     - the loop is idle whenever the figure is off-screen or the tab is hidden
     - everything is disposable, and context loss is survivable
   ========================================================================== */

import * as THREE from "three";

const MAX_DPR = 1.75;

/* The diagram's own coordinate space, matching the SVG viewBox. */
const VIEW_W = 600;
const VIEW_H = 460;

export async function createWireframe({ canvas, links, token, onMotionChange }) {
  if (!canvas) return null;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "low-power"
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_DPR));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, VIEW_W / VIEW_H, 0.1, 100);
  camera.position.set(0.35, 1.35, 11.6);
  camera.lookAt(0, 0, 0);

  /* ── Materials. Three weights, distinguished by opacity rather than by
       linewidth, which browsers ignore above 1px. ── */
  const materials = {
    edge: new THREE.LineBasicMaterial({ transparent: true, opacity: 0.95 }),
    hair: new THREE.LineBasicMaterial({ transparent: true, opacity: 0.45 }),
    tau: new THREE.LineDashedMaterial({
      transparent: true, opacity: 0.8, dashSize: 0.12, gapSize: 0.1
    }),
    signal: new THREE.LineBasicMaterial({ transparent: true, opacity: 1 })
  };

  const pointMaterials = {
    node: new THREE.PointsMaterial({ size: 5, sizeAttenuation: false, transparent: true }),
    signal: new THREE.PointsMaterial({ size: 6, sizeAttenuation: false, transparent: true })
  };

  function applyTheme() {
    const edge = new THREE.Color(token("--line-bright") || "#4a4f55");
    const hair = new THREE.Color(token("--line-strong") || "#2b2f33");
    const muted = new THREE.Color(token("--muted") || "#a1a5aa");
    const signal = new THREE.Color(token("--signal") || "#e08c3e");

    materials.edge.color = edge;
    materials.hair.color = hair;
    materials.tau.color = muted;
    materials.signal.color = signal;
    pointMaterials.node.color = muted;
    pointMaterials.signal.color = signal;

    // Branch and flow materials are built after this first runs. `typeof` is
    // NOT a safe guard here: these are `const`, so touching them in the
    // temporal dead zone throws ReferenceError rather than reporting
    // "undefined" — and the loader's catch would swallow it, silently
    // dropping the whole scene back to the static SVG.
    if (!built) return;

    // The fan is the conclusion of the whole figure, so it sits a step
    // brighter than the structure that leads to it — --line-bright is a
    // shell colour and disappears at this scale.
    for (const b of branches) {
      const c = b.key === "reject" ? signal : muted;
      b.mat.color = c;
      b.terminal.material.color = c;
    }
    flowMat.color = new THREE.Color(token("--text") || "#f2f3f4");
  }

  let built = false;
  applyTheme();

  /* ── Geometry helpers ────────────────────────────────────────────────── */

  const disposables = [];

  function track(geometry) {
    disposables.push(geometry);
    return geometry;
  }

  /** Outlined edges of a solid, as line segments. */
  function edgesOf(geometry, material) {
    const edges = track(new THREE.EdgesGeometry(geometry));
    geometry.dispose();
    return new THREE.LineSegments(edges, material);
  }

  /** A flat square frame in the YZ-ish plane, used for backbone stages. */
  function framePlane(size, material) {
    const g = track(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, size, size),
      new THREE.Vector3(0, size, -size),
      new THREE.Vector3(0, -size, -size),
      new THREE.Vector3(0, -size, size),
      new THREE.Vector3(0, size, size)
    ]));
    return new THREE.Line(g, material);
  }

  function lineBetween(a, b, material) {
    const g = track(new THREE.BufferGeometry().setFromPoints([a, b]));
    return new THREE.Line(g, material);
  }

  const object = new THREE.Group();
  scene.add(object);

  /* ── 1. Input chip ──────────────────────────────────────────────────── */
  const chip = new THREE.Group();
  chip.position.x = -3.1;

  const chipOutline = framePlane(0.85, materials.edge);
  chip.add(chipOutline);

  // A sampled grid, so it reads as image data rather than an empty square.
  for (let i = 1; i < 4; i++) {
    const o = -0.85 + (i * 1.7) / 4;
    chip.add(lineBetween(
      new THREE.Vector3(0, o, -0.85), new THREE.Vector3(0, o, 0.85), materials.hair
    ));
    chip.add(lineBetween(
      new THREE.Vector3(0, -0.85, o), new THREE.Vector3(0, 0.85, o), materials.hair
    ));
  }
  object.add(chip);

  /* ── 2. Backbone stages ─────────────────────────────────────────────── */
  const backbone = new THREE.Group();
  const stageSpecs = [
    { x: -1.7, size: 0.72 },
    { x: -0.85, size: 0.56 },
    { x: 0.0, size: 0.42 }
  ];

  stageSpecs.forEach((spec) => {
    const box = track(new THREE.BoxGeometry(0.26, spec.size * 2, spec.size * 2));
    const mesh = edgesOf(box, materials.edge);
    mesh.position.x = spec.x;
    backbone.add(mesh);
  });

  // Flow lines: chip → stage 1 → stage 2 → stage 3 → embedding.
  const flowX = [-3.1, -1.7, -0.85, 0.0, 1.35];
  for (let i = 0; i < flowX.length - 1; i++) {
    backbone.add(lineBetween(
      new THREE.Vector3(flowX[i], 0, 0),
      new THREE.Vector3(flowX[i + 1], 0, 0),
      materials.hair
    ));
  }
  object.add(backbone);

  /* ── 3. Embedding ───────────────────────────────────────────────────── */
  const embedGeo = track(new THREE.IcosahedronGeometry(0.62, 1));
  const embedWire = track(new THREE.WireframeGeometry(embedGeo));
  const embed = new THREE.LineSegments(embedWire, materials.hair);
  embed.position.x = 1.35;
  object.add(embed);

  const embedShell = edgesOf(
    new THREE.IcosahedronGeometry(0.64, 0), materials.edge
  );
  embedShell.position.x = 1.35;
  object.add(embedShell);

  /* ── 4. Knownness boundary ──────────────────────────────────────────── */
  const tauGeo = track(new THREE.TorusGeometry(1.12, 0.004, 4, 96));
  const tauWire = track(new THREE.EdgesGeometry(tauGeo));
  const tau = new THREE.LineSegments(tauWire, materials.tau);
  tau.position.x = 1.35;
  tau.rotation.y = Math.PI / 2;
  tau.computeLineDistances();
  object.add(tau);

  /* ── 5. Decision fan ──────────────────────────────────────────────────
     The three outcomes are not interchangeable, so they are not drawn
     alike. Predict commits: a solid branch to a filled terminal. Defer
     hands over: a dashed branch to an open terminal. Reject refuses: the
     signal colour, the only place it appears in this figure.
     ── */
  const HUB = new THREE.Vector3(1.35, 0, 0);

  const decisions = [
    { key: "predict", dir: new THREE.Vector3(1, 0.78, 0.2), dashed: false, signal: false },
    { key: "defer",   dir: new THREE.Vector3(1, 0, -0.15),  dashed: true,  signal: false },
    { key: "reject",  dir: new THREE.Vector3(1, -0.78, 0.1), dashed: false, signal: true }
  ];

  const branches = decisions.map(({ key, dir, dashed, signal }) => {
    const unit = dir.clone().normalize();
    const from = HUB.clone().add(unit.clone().multiplyScalar(1.15));
    // Shorter than the branches want to be, so the right gutter stays free
    // for the labels that name them. An unlabelled fan is just three lines.
    const to = HUB.clone().add(unit.clone().multiplyScalar(2.05));

    let mat;
    if (signal) {
      mat = materials.signal.clone();
    } else if (dashed) {
      // Deferring is a weaker commitment than answering; the line says so.
      mat = new THREE.LineDashedMaterial({
        transparent: true, opacity: 0.7, dashSize: 0.14, gapSize: 0.1
      });
      mat.color = materials.edge.color;
    } else {
      mat = materials.edge.clone();
    }
    disposables.push(mat);

    const line = lineBetween(from, to, mat);
    if (dashed) line.computeLineDistances();
    object.add(line);

    // Terminal weight carries the same ranking as the line. A ring-versus-dot
    // distinction was tried and dropped: at the size this figure actually
    // renders, both are three pixels and read identically.
    const tMat = new THREE.PointsMaterial({
      size: signal ? 6.5 : (dashed ? 4 : 6),
      sizeAttenuation: false,
      transparent: true,
      opacity: dashed ? 0.75 : 1
    });
    disposables.push(tMat);
    const g = track(new THREE.BufferGeometry().setFromPoints([to]));
    const terminal = new THREE.Points(g, tMat);
    object.add(terminal);

    return { key, from, to, unit, line, terminal, mat };
  });

  const decisionEnds = branches.map((b) => b.to);

  /* ── 6. Flow ──────────────────────────────────────────────────────────
     A sample travelling the path, so the figure shows a mechanism rather
     than a still diagram: in through the stages, into the embedding, then
     out along exactly one branch. The chosen branch cycles, so all three
     outcomes are seen without implying any is the usual one.
     ── */
  const FLOW_STOPS = [
    new THREE.Vector3(-3.1, 0, 0),
    new THREE.Vector3(-1.7, 0, 0),
    new THREE.Vector3(-0.85, 0, 0),
    new THREE.Vector3(0, 0, 0),
    HUB.clone()
  ];

  const flowGeo = track(new THREE.BufferGeometry());
  flowGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(3), 3));
  const flowMat = new THREE.PointsMaterial({
    size: 5.5, sizeAttenuation: false, transparent: true, opacity: 0
  });
  disposables.push(flowMat);
  const flowDot = new THREE.Points(flowGeo, flowMat);
  object.add(flowDot);

  const flowPos = new THREE.Vector3();

  // Everything the theme needs to re-ink now exists.
  built = true;
  applyTheme();

  /* ── Connector anchors ──────────────────────────────────────────────────
     Each maps to one DOM label. These are LOCAL positions; they get the
     object's live rotation applied before projection. ── */
  const anchors = {
    in: new THREE.Vector3(-3.1, -0.85, 0.85),
    backbone: new THREE.Vector3(-1.7, -0.72, 0.72),
    embed: new THREE.Vector3(1.35, 0.64, 0.3),
    tau: new THREE.Vector3(1.35, -1.12, 0),
    out: decisionEnds[2].clone()
  };

  /* ── Connector rewriting ────────────────────────────────────────────────
     The label-side of every path is fixed; only the final point moves. The
     first two points are read once from the authored `d` so the static SVG
     and the animated version always start from the same place. ── */
  const connectors = [];
  if (links) {
    links.querySelectorAll("path[data-link]").forEach((path) => {
      const key = path.dataset.link;
      if (!anchors[key]) return;
      const label = document.querySelector(`.anno--${key}`);
      connectors.push({ path, key, label, start: null });
    });
  }

  /* The authored `d` on each connector is drawn for the static SVG's layout.
     Once the WebGL scene takes over, the object side moves every frame AND
     the labels sit at different CSS positions, so a connector that keeps its
     authored start wanders across its own text. Measure where each label
     actually is and start there.

     Measured on resize only: the offset of a label inside the stage does not
     change on scroll, and getBoundingClientRect() per label per frame would
     force synchronous layout on every tick. */
  function cacheAnchorStarts() {
    const stage = canvas.getBoundingClientRect();
    if (!stage.width || !stage.height) return;
    const sx = VIEW_W / stage.width;
    const sy = VIEW_H / stage.height;

    for (const c of connectors) {
      if (!c.label) { c.start = null; continue; }
      const r = c.label.getBoundingClientRect();
      if (!r.width) { c.start = null; continue; }
      // Leave from the middle of the label's own box, in viewBox units.
      c.start = {
        x: (r.left - stage.left + r.width / 2) * sx,
        y: (r.top - stage.top + r.height / 2) * sy
      };
    }
  }

  const projected = new THREE.Vector3();

  function updateConnectors() {
    for (const c of connectors) {
      projected.copy(anchors[c.key]).applyMatrix4(object.matrixWorld).project(camera);
      const x = (projected.x * 0.5 + 0.5) * VIEW_W;
      const y = (1 - (projected.y * 0.5 + 0.5)) * VIEW_H;

      if (!c.start) continue;

      // Stop short of both ends so the line touches neither the text nor the
      // node it points at.
      const dx = x - c.start.x;
      const dy = y - c.start.y;
      const len = Math.hypot(dx, dy) || 1;
      const pad = Math.min(34, len * 0.28);
      const ux = dx / len, uy = dy / len;
      const x0 = c.start.x + ux * pad;
      const y0 = c.start.y + uy * pad;
      const x1 = x - ux * 7;
      const y1 = y - uy * 7;

      c.path.setAttribute(
        "d", `M${x0.toFixed(1)} ${y0.toFixed(1)} L${x1.toFixed(1)} ${y1.toFixed(1)}`
      );
    }
  }

  /* ── Sizing ─────────────────────────────────────────────────────────── */
  function resize() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_DPR));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  /* ── Loop. Idle unless visible AND the tab is foregrounded. ─────────── */
  let raf = 0;
  let running = false;
  let onScreen = false;
  let lost = false;
  let elapsed = 0;
  let lastTime = 0;

  // Passive parallax, not a product viewer: one damped normalized target
  // split across the camera and the object in opposing, unequal amounts.
  const BASE_CAM = camera.position.clone();
  const pointerTarget = { x: 0, y: 0 };
  const smooth = { x: 0, y: 0 };
  const coarse = window.matchMedia("(hover: none)").matches;

  // Cached from ResizeObserver — reading the rect on every pointermove
  // forces synchronous layout and turns a light effect into frame spikes.
  let rect = { left: 0, top: 0, width: 1, height: 1 };
  function cacheRect() {
    const r = canvas.getBoundingClientRect();
    rect = { left: r.left, top: r.top, width: r.width || 1, height: r.height || 1 };
  }

  function onPointerMove(e) {
    if (e.pointerType === "touch") return;
    pointerTarget.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerTarget.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
  }

  function releasePointer() {
    pointerTarget.x = 0;
    pointerTarget.y = 0;
  }

  if (!coarse) {
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("blur", releasePointer);
    document.addEventListener("pointerleave", releasePointer);
  }

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);

    // Clamped so a backgrounded tab does not resume with a jump.
    const dt = lastTime ? Math.min((now - lastTime) / 1000, 1 / 30) : 0;
    lastTime = now;
    elapsed += dt;

    // Pointer parallax. Damped per elapsed time rather than per frame, so it
    // feels the same at 30, 60 and 120Hz.
    const alpha = 1 - Math.pow(1 - 0.055, dt * 60);
    smooth.x += (pointerTarget.x - smooth.x) * alpha;
    smooth.y += (pointerTarget.y - smooth.y) * alpha;

    // Calm and analytical: a slow turn plus a shallow drift. No bounce.
    // The pointer adds to that pose; it never replaces it, so the figure
    // still reads correctly for anyone who never moves a mouse.
    object.rotation.y = Math.sin(elapsed * 0.18) * 0.32 + 0.1 + smooth.x * 0.26;
    object.rotation.x = Math.sin(elapsed * 0.13) * 0.1 + smooth.y * 0.12;
    object.position.y = Math.sin(elapsed * 0.4) * 0.05;

    // Camera arcs the opposite way and carries only part of the travel, so
    // the scene pivots around the subject instead of sliding as one slab.
    // The look-at carries the pointer OFFSET, not the absolute position —
    // carrying the absolute y would aim the camera at its own height and
    // flatten the pipeline to an edge-on row.
    const offX = -smooth.x * 0.85;
    const offY = smooth.y * 0.5;
    camera.position.x = BASE_CAM.x + offX;
    camera.position.y = BASE_CAM.y + offY;
    camera.lookAt(offX * 0.42, offY * 0.42, 0);

    updateFlow();

    object.updateMatrixWorld();
    renderer.render(scene, camera);
    updateConnectors();
  }

  /* One sample walking the path: through the stages, into the embedding,
     then out along a single branch. Fades at both ends so it enters and
     leaves rather than popping. */
  function updateFlow() {
    const CYCLE = 5.2;
    const t = (elapsed % CYCLE) / CYCLE;
    const legs = FLOW_STOPS.length - 1;
    const INBOUND = 0.62;          // share of the cycle spent reaching the hub

    if (t < INBOUND) {
      const u = (t / INBOUND) * legs;
      const i = Math.min(legs - 1, Math.floor(u));
      flowPos.lerpVectors(FLOW_STOPS[i], FLOW_STOPS[i + 1], u - i);
    } else {
      // Which outcome this sample takes; cycles so none looks like the norm.
      const branch = branches[Math.floor(elapsed / CYCLE) % branches.length];
      const u = (t - INBOUND) / (1 - INBOUND);
      flowPos.lerpVectors(branch.from, branch.to, u);
    }

    const fade = Math.min(1, Math.min(t, 1 - t) * 12);
    flowMat.opacity = fade * 0.95;
    flowGeo.attributes.position.setXYZ(0, flowPos.x, flowPos.y, flowPos.z);
    flowGeo.attributes.position.needsUpdate = true;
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

  /* ── Teardown ───────────────────────────────────────────────────────── */
  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    stop();
    io?.disconnect();
    resizeObserver?.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    themeObserver?.disconnect();
    canvas.removeEventListener("webglcontextlost", onContextLost);
    canvas.removeEventListener("webglcontextrestored", onContextRestored);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("blur", releasePointer);
    document.removeEventListener("pointerleave", releasePointer);
    window.removeEventListener("scroll", cacheRect);

    disposables.forEach((g) => g.dispose());
    Object.values(materials).forEach((m) => m.dispose());
    Object.values(pointMaterials).forEach((m) => m.dispose());
    renderer.dispose();
  }

  /* ── Context loss: fall back to the SVG rather than showing a dead box ─ */
  function onContextLost(event) {
    event.preventDefault();
    lost = true;
    stop();
    document.documentElement.classList.remove("webgl");
  }

  function onContextRestored() {
    lost = false;
    document.documentElement.classList.add("webgl");
    resize();
    start();
  }

  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);

  function onVisibility() {
    document.hidden ? stop() : start();
  }
  document.addEventListener("visibilitychange", onVisibility);

  const io = "IntersectionObserver" in window
    ? new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          onScreen = entry.isIntersecting;
          onScreen ? start() : stop();
        });
      }, { rootMargin: "80px" })
    : null;

  if (io) io.observe(canvas);
  else { onScreen = true; }

  const resizeObserver = "ResizeObserver" in window
    ? new ResizeObserver(() => {
        resize();
        cacheRect();
        cacheAnchorStarts();
        renderer.render(scene, camera);
        updateConnectors();
      })
    : null;
  if (resizeObserver) resizeObserver.observe(canvas);
  else window.addEventListener("resize", () => { resize(); cacheRect(); });

  // The stage moves with the page, so the cached rect has to follow it.
  window.addEventListener("scroll", cacheRect, { passive: true });

  // Track theme swaps so the object re-inks with the rest of the page.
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
      document.documentElement.classList.remove("webgl");
    } else {
      document.documentElement.classList.add("webgl");
      start();
    }
  });

  // First paint before handing back, so the swap from SVG to canvas is clean.
  resize();
  cacheRect();
  cacheAnchorStarts();
  updateFlow();
  object.updateMatrixWorld();
  renderer.render(scene, camera);
  updateConnectors();
  start();

  return { dispose, resize };
}
