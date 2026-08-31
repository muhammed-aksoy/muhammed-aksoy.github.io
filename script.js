/* ==========================================================================
   Portfolio — script.js

   Art direction: technical wireframe diagnostic.

   Resilience contract, in priority order:
     1. The page is complete and readable with NO JavaScript at all.
     2. With JS but no CDN, everything still works — GSAP, Lenis and Three.js
        are dynamic imports behind try/catch. Losing them costs polish only.
     3. With reduced motion, final states render immediately. Nothing is
        merely shortened, and the WebGL canvas is replaced outright.

   Every animated surface pauses when off-screen and when the tab is hidden.
   ========================================================================== */

(() => {
  "use strict";

  const root = document.documentElement;

  // ═════════════════════════════════════════════════════════════════════════
  // MOTION PREFERENCE — single source of truth, kept live
  // ═════════════════════════════════════════════════════════════════════════

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduceMotion = motionQuery.matches;
  const motionListeners = new Set();

  motionQuery.addEventListener("change", (e) => {
    reduceMotion = e.matches;
    motionListeners.forEach((fn) => fn(reduceMotion));
  });

  const onMotionChange = (fn) => motionListeners.add(fn);

  // Shared helper: read a design token off the root element.
  function token(name) {
    return getComputedStyle(root).getPropertyValue(name).trim();
  }
  // ═════════════════════════════════════════════════════════════════════════
  // PROJECT DATA
  // ═════════════════════════════════════════════════════════════════════════

  const projectData = {
    neuroatr: {
      status: "Submitted research · 2026",
      title: "NeuroATR: Open-World SAR ATR",
      details: [
        { label: "THE PROBLEM", text: "Closed-set SAR ATR systems force-classify every input, including unknown targets they were never trained on. This makes them unusable in real-world scenarios where novel objects routinely appear." },
        { label: "MY ROLE", text: "Led the end-to-end research: SwinV2 backbone adaptation for SAR, calibrated knownness scoring, leakage-controlled checkpointing, evaluation protocol design, and manuscript preparation." },
        { label: "PROCESS", text: "Built a classifier-centered open-world framework with few-shot SAR adaptation, energy-based uncertainty scoring, and prototype-structured representations. Designed strict multi-seed evaluation with leakage control." },
        { label: "VERIFIED OUTCOME", text: "Achieved reliable unknown-target rejection across MSTAR-7, SLICY, clutter, T72 config-variant near-OOD, EOC depression-angle stress, and FUSAR-Ship external unknown transfer benchmarks." }
      ],
      tags: ["SAR ATR", "SwinV2", "Open-World", "Few-Shot", "Uncertainty", "MSTAR"],
      note: "Paper under review"
    },
    // Wording deliberately kept non-verbatim and figures withheld while this
    // manuscript is under review — see the note in the publications section.
    "sar-reliability": {
      status: "Under review · EAAI",
      title: "Open-World SAR Reliability Study",
      details: [
        { label: "THE PROBLEM", text: "Open-world recognition needs both an accurate classifier and a trustworthy signal for inputs outside its learned operating envelope. Ordinary confidence scores degrade sharply once a known target appears in an unseen configuration." },
        { label: "MY ROLE", text: "Designed the training objectives under study, trained SwinV2-Tiny variants across five random seeds, and built the matched evaluation pipeline used to compare detector readouts fairly." },
        { label: "PROCESS", text: "Paired energy-based regularization with structured representation constraints, then compared several post-hoc detector readouts under one matched protocol on held-out target variants and a controlled open-set suite." },
        { label: "VERIFIED OUTCOME", text: "The best configuration improved substantially over the vanilla baseline on both evaluation suites, and the study isolates cross-angle transfer as the key remaining limitation. Exact figures are withheld until review concludes — available on request." }
      ],
      tags: ["OOD Detection", "Calibration", "Open-Set", "SAR ATR", "SwinV2"],
      note: "Paper under review"
    },
    sage: {
      status: "Under double-blind review",
      title: "Explanation Reliability & Auditing Framework",
      details: [
        { label: "THE PROBLEM", text: "Post-hoc explanations can be unfaithful or misleading when presented without quality control, attribution auditing, or risk calibration under domain shift." },
        { label: "MY ROLE", text: "Designed explanation auditing protocols and intrinsic evidence pathways, establishing faithfulness, stability, and sanity benchmarks." },
        { label: "PROCESS", text: "Built calibrated explanation gating that routes explanations to trusted, review, or reject states under controlled risk thresholds." },
        { label: "VERIFIED OUTCOME", text: "Established task-aligned explanation reliability under domain shift, giving decision-makers calibrated confidence in both predictions and their supporting explanations." }
      ],
      tags: ["XAI", "Calibration", "Risk Control", "Attribution"],
      note: "Details withheld pending double-blind review"
    },
    channel: {
      status: "In preparation",
      title: "Neural Channel Estimation",
      details: [
        { label: "THE PROBLEM", text: "Fractional delay-Doppler channels in OTFS systems require accurate path parameter estimation, but conventional methods struggle with continuous unordered path atoms and finite transceiver effects." },
        { label: "MY ROLE", text: "Co-developed the neural-assisted parametric estimation framework, implementing deterministic multi-view pilot representations and the differentiable transceiver reconstruction layer." },
        { label: "PROCESS", text: "Combined deterministic DD/Zak, TF, DAFT, and delay-time pilot views with neural unordered path-set prediction, analytical least-squares gain solving, and transceiver-matched channel reconstruction." },
        { label: "VERIFIED OUTCOME", text: "Achieved improved BER and NMSE compared with conventional OTFS channel estimation methods across a range of fractional delay-Doppler channel scenarios." }
      ],
      tags: ["OTFS", "Signal Processing", "Channel Estimation", "Neural Networks"],
      note: "Manuscript in preparation"
    },
    openmanus: {
      status: "Open-source contributor",
      title: "OpenManus Agent Runtime",
      details: [
        { label: "THE PROBLEM", text: "Autonomous LLM agents need sandboxed execution environments, real-time tool observability, and reliable long-running task orchestration that existing frameworks lacked." },
        { label: "MY ROLE", text: "Major contributor with 120,000+ lines added across the full Python/FastAPI/PostgreSQL/React stack. Designed and implemented core infrastructure modules." },
        { label: "PROCESS", text: "Built sandboxed code execution, live tool observability via SSE, MCP server integration, long-running task orchestration with Celery/Redis, and operational dashboards." },
        { label: "VERIFIED OUTCOME", text: "Enabled reliable autonomous agent operation with real-time monitoring, safe execution isolation, and scalable task management in production-grade infrastructure." }
      ],
      tags: ["LLM", "FastAPI", "React", "PostgreSQL", "MCP", "Celery"],
      links: [{ href: "https://github.com/muhammed-aksoy", text: "View on GitHub" }]
    },
    astronomy: {
      status: "Research project",
      title: "Astronomical Transient Triage",
      details: [
        { label: "THE PROBLEM", text: "LSST-like astronomical surveys generate millions of transient alerts nightly. Rare events must be prioritized for follow-up while maintaining a controlled false-discovery rate." },
        { label: "MY ROLE", text: "Designed the risk-controlled triage pipeline, implemented conformal calibration, and conducted rigorous degradation stress tests across 1.5M+ survey objects." },
        { label: "PROCESS", text: "Processed 1.5M+ objects through a conformal calibration framework, establishing broker-style baselines with target error rate guarantees under distribution shift and data degradation." },
        { label: "VERIFIED OUTCOME", text: "Demonstrated reliable rare-transient detection with calibrated error guarantees that hold under systematic degradation stress tests — the same reliability question as SAR ATR, in a different domain." }
      ],
      tags: ["Conformal", "Astronomy", "Risk Control", "LSST", "Calibration"],
      note: "Project details on request"
    },
    registration: {
      status: "Published · IEEE SIU 2022 & 2023",
      title: "Cross-Spectral Image Registration",
      details: [
        { label: "THE PROBLEM", text: "Registering thermal infrared and visible-light images is challenging due to the large appearance gap between modalities, making conventional keypoint matching unreliable." },
        { label: "MY ROLE", text: "Led both registration approaches as first author: the cGAN-based image translation pipeline (SIU 2022) and the Swin Transformer Siamese encoder (SIU 2023). Built the evaluation benchmarks." },
        { label: "PROCESS", text: "Approach 1: pix2pix conditional GAN translation to close the appearance gap, then standard keypoint matching. Approach 2: SwinV2 Siamese encoder with cosine descriptor alignment for direct cross-modal correspondence." },
        { label: "VERIFIED OUTCOME", text: "The SwinV2 Siamese approach improved nn-mAP by 17.3%, matching score by 8.4%, and homography correctness by 24% on VEDAI. Both papers published at IEEE SIU with 14+ combined citations." }
      ],
      // Figures from the two published SIU papers. Only published work carries
      // figures here — figures identify a manuscript far more strongly than a
      // title, so anything still under review stays off the site.
      figures: [
        {
          src: "figures/reg-swinv2-matching-thumb.jpg",
          full: "figures/reg-swinv2-matching.jpg",
          w: 1169, h: 654,
          alt: "Four panels labelled a to d, each showing a thermal and an optical aerial photograph of the same farmland scene placed side by side, with detected keypoints marked as red circles and green lines joining the matches across the pair. Later panels show progressively more matches.",
          caption: "SIU 2023 — SwinV2 Siamese descriptor matching across thermal and optical pairs."
        },
        {
          src: "figures/reg-swinv2-pipeline-thumb.jpg",
          full: "figures/reg-swinv2-pipeline.jpg",
          w: 1772, h: 643,
          alt: "Architecture diagram. An IR image and an optical image, each 1 by 512 by 512, feed separate vision transformer networks. Each branch splits into a detector head producing a heatmap and a descriptor head. The two descriptor branches meet at a cosine similarity block, and detector loss, descriptor loss and similarity sum into a total loss.",
          caption: "SIU 2023 — Siamese detector/descriptor architecture with cosine-aligned descriptors."
        },
        {
          src: "figures/reg-keypoint-comparison-thumb.jpg",
          full: "figures/reg-keypoint-comparison.jpg",
          w: 1686, h: 639,
          alt: "Three labelled columns comparing MultiPoint, SURF and SIFT keypoint matching on thermal and optical image pairs of a wooded scene. Red circles mark keypoints and green lines join matches. MultiPoint produces visibly denser correct matches than SURF or SIFT.",
          caption: "SIU 2022 — keypoint matching after translation, against SURF and SIFT baselines."
        },
        {
          src: "figures/reg-pix2pix-pipeline-thumb.jpg",
          full: "figures/reg-pix2pix-pipeline.jpg",
          w: 1081, h: 586,
          alt: "U-Net style encoder-decoder diagram. An IR image enters on the left, passes down through convolution and max-pooling stages from I by 64 to I over 16 by 1024, then back up through up-convolution stages with skip connections, producing a generated optical image on the right.",
          caption: "SIU 2022 — pix2pix generator translating infrared into the optical domain."
        }
      ],
      tags: ["GAN", "Swin Transformer", "Registration", "Thermal-Optical", "IEEE SIU"],
      links: [
        { href: "https://ieeexplore.ieee.org/document/9864815",  text: "SIU 2022 paper" },
        { href: "https://ieeexplore.ieee.org/document/10224035", text: "SIU 2023 paper" }
      ]
    }
  };



  // ═════════════════════════════════════════════════════════════════════════
  // SAR SWEEP BACKGROUND
  // A stylised range-azimuth field: a beam sweeps in azimuth and point
  // scatterers flare as it crosses them, then decay. Decision chips show what
  // the classifier did with each illuminated cell — accepted, or rejected as
  // unknown. Grid and speckle are rendered once to an offscreen layer, so a
  // frame costs one blit plus N small arcs.
  //
  // Ported from the original green/cyan build and re-inked from the current
  // tokens, so it belongs to the monochrome system: returns are neutral, and
  // only a rejected chip spends the signal colour. To go back to the original
  // green field, change the `dot`/`grid` entries in palette() to literals.
  //
  // ALPHAS ARE A CONTRAST BUDGET. White ink carries ~1.4x the relative
  // luminance of the old green at the same alpha, so every value below is
  // scaled down from the original. The beam and speckle sit directly behind
  // body copy; raising them silently erodes AA. Measured after the change:
  // worst-case --muted over the lit field still clears 4.5:1.
  // ═════════════════════════════════════════════════════════════════════════

  function initRadarSweep() {
    const canvas = document.getElementById("radar-canvas");
    if (!canvas) return null;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return null;

    const SWEEP_SECONDS = 11;     // one full azimuth pass
    const FLARE_HALFLIFE = 0.45;  // seconds for a return to fade by half
    const PULSE_HALFLIFE = 0.9;   // seconds for a chip's re-illumination to settle
    const BEAM_ALPHA = 0.035;     // see contrast note above
    const BEAM_WIDTH = 0.16;      // trailing band, as a fraction of width
    const CELL = 104;             // decision-chip grid pitch, css px

    const CHIP_BASE = 0.09;
    const CHIP_PULSE = 0.14;

    const layer = document.createElement("canvas");
    const lctx = layer.getContext("2d");

    let w = 0, h = 0, dpr = 1;
    let scatterers = [];
    let chips = [];
    let beam = Math.random();
    let frame = null;
    let last = 0;

    // Read the live tokens so the field re-inks with the rest of the page.
    function rgbOf(name, fallback) {
      const v = token(name);
      const m = v.match(/^#?([0-9a-f]{6})$/i);
      if (!m) return fallback;
      const n = parseInt(m[1], 16);
      return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
    }

    const palette = () => ({
      dot: rgbOf("--muted", "161, 165, 170"),
      grid: rgbOf("--line-bright", "74, 79, 85"),
      warn: rgbOf("--signal", "224, 140, 62")
    });

    function buildStaticLayer() {
      if (!w || !h) return;
      layer.width = Math.round(w * dpr);
      layer.height = Math.round(h * dpr);
      lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lctx.clearRect(0, 0, w, h);

      const c = palette();

      // Range gates (horizontal) read stronger than azimuth ticks, which is
      // how a range-azimuth display actually looks. Thin lines cost very
      // little block-average luminance, so they can carry the motif.
      const gap = 84;
      lctx.lineWidth = 1;

      lctx.strokeStyle = `rgba(${c.grid}, 0.30)`;
      lctx.beginPath();
      for (let y = gap; y < h; y += gap) { lctx.moveTo(0, y + 0.5); lctx.lineTo(w, y + 0.5); }
      lctx.stroke();

      lctx.strokeStyle = `rgba(${c.grid}, 0.16)`;
      lctx.beginPath();
      for (let x = gap; x < w; x += gap) { lctx.moveTo(x + 0.5, 0); lctx.lineTo(x + 0.5, h); }
      lctx.stroke();

      // Speckle — the granular texture SAR is known for
      lctx.fillStyle = `rgba(${c.dot}, 0.10)`;
      const specks = Math.round((w * h) / 1100);
      for (let i = 0; i < specks; i++) {
        lctx.fillRect(Math.random() * w, Math.random() * h, 1, 1);
      }
    }

    function seed() {
      const count = Math.round(Math.min(90, Math.max(24, (w * h) / 20000)));
      scatterers = Array.from({ length: count }, () => ({
        x: Math.random(),
        y: Math.random(),
        r: Math.random() * 1.4 + 0.7,
        strong: Math.random() < 0.14,
        flare: Math.random() * 0.3
      }));

      // Decision chips: what the classifier did with each illuminated cell.
      // Seeded already-decided so the field reads correctly on first paint —
      // the sweep then re-pulses them rather than populating an empty screen.
      chips = [];
      for (let cy = 0; cy < h + CELL; cy += CELL) {
        for (let cx = 0; cx < w + CELL; cx += CELL) {
          const k = Math.random();
          const kind = k < 0.13 ? "accept" : k < 0.19 ? "reject" : null;
          if (!kind) continue;
          chips.push({
            x: (cx + CELL / 2) / w,
            px: cx + 20,
            py: cy + 20,
            size: CELL - 40,
            kind,
            pulse: Math.random() * 0.2
          });
        }
      }
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildStaticLayer();
    }

    function draw(now) {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
      last = now;

      const prev = beam;
      beam = (beam + dt / SWEEP_SECONDS) % 1;
      const wrapped = beam < prev;

      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(layer, 0, 0, w, h);

      const c = palette();
      const decay = Math.pow(0.5, dt / FLARE_HALFLIFE);
      const pulseDecay = Math.pow(0.5, dt / PULSE_HALFLIFE);

      const crossedBy = (x) => (wrapped ? (x > prev || x <= beam) : (x > prev && x <= beam));

      // Decision chips — accepted known class vs rejected unknown. Drawn
      // under the scatterers so returns stay the brightest thing on screen.
      ctx.lineWidth = 1;
      for (const chip of chips) {
        if (crossedBy(chip.x)) chip.pulse = 1;
        else chip.pulse *= pulseDecay;

        const reject = chip.kind === "reject";

        // The signal colour is darker than the neutral ink, so a reject chip
        // needs more alpha to read at the same weight. That keeps the two
        // states equally legible without spending more contrast budget.
        const a = (CHIP_BASE + chip.pulse * CHIP_PULSE) * (reject ? 1.4 : 1);
        const tone = reject ? c.warn : c.dot;

        if (reject) ctx.setLineDash([2, 3]);
        ctx.strokeStyle = `rgba(${tone}, ${a})`;
        ctx.strokeRect(chip.px + 0.5, chip.py + 0.5, chip.size, chip.size);
        if (reject) ctx.setLineDash([]);

        // Short tick above the box, like a class label on a detection
        ctx.fillStyle = `rgba(${tone}, ${a * 1.25})`;
        ctx.fillRect(chip.px, chip.py - 4, reject ? 7 : 11, 1.5);
      }

      for (const s of scatterers) {
        if (crossedBy(s.x)) s.flare = 1;
        else s.flare *= decay;

        // Peaks kept modest: a returning scatterer sits behind body text, and
        // a hot dot centre is what drags local contrast down.
        const alpha = (s.strong ? 0.18 : 0.10) + s.flare * (s.strong ? 0.30 : 0.21);
        const radius = s.r * (1 + s.flare * (s.strong ? 1.5 : 0.8));

        ctx.beginPath();
        ctx.fillStyle = `rgba(${c.dot}, ${alpha})`;
        ctx.arc(s.x * w, s.y * h, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Trailing band plus a brighter leading edge
      const x = beam * w;
      const bw = BEAM_WIDTH * w;
      const grad = ctx.createLinearGradient(x - bw, 0, x, 0);
      grad.addColorStop(0, `rgba(${c.dot}, 0)`);
      grad.addColorStop(1, `rgba(${c.dot}, ${BEAM_ALPHA})`);
      ctx.fillStyle = grad;
      ctx.fillRect(x - bw, 0, bw, h);

      ctx.fillStyle = `rgba(${c.dot}, ${BEAM_ALPHA * 1.6})`;
      ctx.fillRect(x, 0, 1, h);

      frame = requestAnimationFrame(draw);
    }

    function start() {
      if (reduceMotion) return;
      if (frame === null) { last = 0; frame = requestAnimationFrame(draw); }
    }

    function stop() {
      if (frame !== null) { cancelAnimationFrame(frame); frame = null; }
    }

    // Under reduced motion the field is drawn once and left still, rather
    // than removed — the texture is part of the page, the movement is not.
    function paintStatic() {
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(layer, 0, 0, w, h);
      const c = palette();
      for (const s of scatterers) {
        ctx.beginPath();
        ctx.fillStyle = `rgba(${c.dot}, ${s.strong ? 0.18 : 0.10})`;
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        resize();
        seed();
        if (reduceMotion) paintStatic();
      }, 150);
    });

    // A background tab should cost zero frames.
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else start();
    });

    resize();
    seed();
    if (reduceMotion) paintStatic();
    else start();

    onMotionChange((reduced) => {
      if (reduced) { stop(); paintStatic(); }
      else start();
    });

    return {
      redraw() {
        buildStaticLayer();
        if (reduceMotion) paintStatic();
      }
    };
  }

  const radarSweep = initRadarSweep();

  // ═════════════════════════════════════════════════════════════════════════
  // THEME TOGGLE
  // ═════════════════════════════════════════════════════════════════════════

  const themeToggle = document.querySelector("[data-theme-toggle]");
  const themeColorMeta = document.querySelector("[data-theme-color]");

  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("portfolio-theme", theme);
    } catch { /* private mode — the theme still applies for this session */ }

    themeColorMeta?.setAttribute("content", theme === "light" ? "#f4f1ea" : "#08090a");

    // The sweep field is inked from the tokens; rebake it on a theme flip.
    radarSweep?.redraw();

    if (themeToggle) {
      const isLight = theme === "light";
      themeToggle.setAttribute("aria-pressed", String(isLight));
      themeToggle.setAttribute(
        "aria-label",
        isLight ? "Switch to dark theme" : "Switch to light theme"
      );
    }
  }

  setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");

  themeToggle?.addEventListener("click", () => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  });

  // ═════════════════════════════════════════════════════════════════════════
  // COUNT-UP STATS
  // ═════════════════════════════════════════════════════════════════════════

  function animateCountUp(el) {
    const target = parseFloat(el.dataset.count);
    if (Number.isNaN(target)) return;

    const suffix = el.dataset.suffix || "";
    const isFloat = target % 1 !== 0;
    const finalText = (isFloat ? target.toFixed(1) : String(target)) + suffix;

    if (reduceMotion) {
      el.textContent = finalText;
      return;
    }

    const duration = 1600;
    const start = performance.now();

    function update(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = target * eased;

      el.textContent = (isFloat ? current.toFixed(1) : Math.round(current)) + suffix;

      if (progress < 1) requestAnimationFrame(update);
      else el.textContent = finalText;
    }

    requestAnimationFrame(update);
  }

  // ═════════════════════════════════════════════════════════════════════════
  // PROJECT MODAL — focus trap, focus restore, inert when closed
  // ═════════════════════════════════════════════════════════════════════════

  const modalOverlay = document.getElementById("project-modal");
  const modalTitle = document.getElementById("modal-title");
  const modalStatus = document.getElementById("modal-status");
  const modalDetails = document.getElementById("modal-details");
  const modalTags = document.getElementById("modal-tags");
  const modalLinks = document.getElementById("modal-links");
  const modalCloseBtn = document.getElementById("modal-close");
  const modalFigures = document.getElementById("modal-figures");

  const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
  let lastFocused = null;
  let closeTimer = null;

  function openModal(key) {
    const project = projectData[key];
    if (!project || !modalOverlay) return;

    // Cancel a pending close, or its timer would hide this modal mid-open.
    clearTimeout(closeTimer);
    lastFocused = document.activeElement;

    modalStatus.textContent = project.status;
    modalTitle.textContent = project.title;

    modalDetails.replaceChildren(
      ...project.details.map((d) => {
        const card = document.createElement("div");
        card.className = "modal-detail-card";

        const label = document.createElement("p");
        label.className = "modal-detail-label";
        label.textContent = d.label;

        const text = document.createElement("p");
        text.className = "modal-detail-text";
        text.textContent = d.text;

        card.append(label, text);
        return card;
      })
    );

    // Figures, when the project has any. Built on open rather than up front,
    // so the images are only fetched once someone actually looks at the card.
    if (modalFigures) {
      const figs = project.figures || [];
      modalFigures.hidden = !figs.length;
      modalFigures.replaceChildren(
        ...figs.map((f) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "modal-figure";
          btn.dataset.full = f.full;
          btn.dataset.caption = f.caption;

          const img = document.createElement("img");
          img.src = f.src;
          img.alt = f.alt;
          if (f.w) img.width = f.w;
          if (f.h) img.height = f.h;   // reserves space, so opening doesn't jump
          img.loading = "lazy";
          img.decoding = "async";

          const cap = document.createElement("span");
          cap.className = "modal-figure-caption";
          cap.textContent = f.caption;

          btn.append(img, cap);
          btn.addEventListener("click", () => openLightbox(btn));
          return btn;
        })
      );
    }

    modalTags.replaceChildren(
      ...project.tags.map((t) => {
        const span = document.createElement("span");
        span.textContent = t;
        return span;
      })
    );

    // Real destinations become links (a project can have several — the
    // registration work spans two published papers). Anything without a
    // destination renders as a plain note, so nothing advertises a click
    // that goes nowhere.
    const linkNodes = (project.links || []).map((l) => {
      const a = document.createElement("a");
      a.className = "modal-link";
      a.href = l.href;
      a.target = "_blank";
      a.rel = "noopener";
      a.append(l.text + " ");

      const arrow = document.createElement("span");
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "↗";
      a.append(arrow);
      return a;
    });

    if (project.note) {
      const note = document.createElement("span");
      note.className = "modal-note";
      note.textContent = project.note;
      linkNodes.push(note);
    }

    modalLinks.replaceChildren(...linkNodes);

    modalOverlay.hidden = false;
    document.body.classList.add("modal-open");
    // Force a reflow so the opacity transition runs from 0.
    void modalOverlay.offsetWidth;
    modalOverlay.classList.add("open");

    modalCloseBtn?.focus();
  }

  function closeModal() {
    if (!modalOverlay || modalOverlay.hidden) return;

    modalOverlay.classList.remove("open");
    document.body.classList.remove("modal-open");

    const finish = () => { modalOverlay.hidden = true; };
    if (reduceMotion) finish();
    else closeTimer = setTimeout(finish, 280);

    // Send focus back where it came from, not to the top of the document.
    if (lastFocused && document.contains(lastFocused)) lastFocused.focus();
    lastFocused = null;
  }

  // Shared by the project modal and the figure lightbox.
  function trapFocus(e, container) {
    if (e.key !== "Tab" || !container || container.hidden) return;

    const items = [...container.querySelectorAll(FOCUSABLE)]
      .filter((el) => !el.hidden && el.offsetParent !== null);
    if (!items.length) return;

    const first = items[0];
    const last = items[items.length - 1];

    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  document.querySelectorAll(".project-card").forEach((card) => {
    const key = card.dataset.project;
    if (!key) return;

    card.addEventListener("click", (e) => {
      // Don't hijack a real link, and don't fire when the user is
      // selecting text inside the card.
      if (e.target.closest("a")) return;
      if (window.getSelection()?.toString()) return;
      openModal(key);
    });
  });

  modalCloseBtn?.addEventListener("click", closeModal);

  modalOverlay?.addEventListener("click", (e) => {
    if (e.target === modalOverlay) closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (!modalOverlay || modalOverlay.hidden) return;
    if (lightboxOpen()) return;          // lightbox is on top; let it handle this
    if (e.key === "Escape") closeModal();
    else trapFocus(e, modalOverlay);
  });

  // ═════════════════════════════════════════════════════════════════════════
  // FIGURE LIGHTBOX
  // Only wires up if figures have actually been added — the Results section
  // ships hidden and empty, so an unpopulated site stays clean.
  // ═════════════════════════════════════════════════════════════════════════

  // Shared by the Results gallery and by figures inside a project modal.
  // Sits above the modal (z-index 210) so the two can be stacked.
  const lightbox = document.getElementById("figure-lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxCap = document.getElementById("lightbox-caption");
  const lightboxClose = document.getElementById("lightbox-close");
  let lightboxOpener = null;
  let lightboxTimer = null;

  const lightboxOpen = () => lightbox && !lightbox.hidden;

  function openLightbox(btn) {
    if (!lightbox) return;
    const source = btn.querySelector("img");
    lightboxOpener = btn;
    clearTimeout(lightboxTimer);

    lightboxImg.src = btn.dataset.full || source?.src || "";
    // The thumbnail's alt already describes the image; reuse it rather than
    // inventing a second, thinner description.
    lightboxImg.alt = source?.alt || "";
    lightboxCap.textContent = btn.dataset.caption || "";

    lightbox.hidden = false;
    document.body.classList.add("modal-open");
    void lightbox.offsetWidth;
    lightbox.classList.add("open");
    lightboxClose.focus();
  }

  function closeLightbox() {
    if (!lightboxOpen()) return;
    lightbox.classList.remove("open");

    // The project modal may still be open underneath, and it owns the scroll
    // lock in that case — only release it if nothing is left open.
    if (!modalOverlay || modalOverlay.hidden) {
      document.body.classList.remove("modal-open");
    }

    const finish = () => { lightbox.hidden = true; lightboxImg.src = ""; };
    if (reduceMotion) finish();
    else lightboxTimer = setTimeout(finish, 240);

    if (lightboxOpener && document.contains(lightboxOpener)) lightboxOpener.focus();
    lightboxOpener = null;
  }

  if (lightbox) {
    lightboxClose.addEventListener("click", closeLightbox);
    lightbox.addEventListener("click", (e) => { if (e.target === lightbox) closeLightbox(); });

    document.addEventListener("keydown", (e) => {
      if (!lightboxOpen()) return;
      if (e.key === "Escape") closeLightbox();
      else trapFocus(e, lightbox);
    });

    // Results gallery, if figures have been added to it
    const grid = document.querySelector("[data-figure-grid]");
    const galleryButtons = grid ? [...grid.querySelectorAll(".figure-btn")] : [];
    if (galleryButtons.length) {
      document.getElementById("results")?.removeAttribute("hidden");
      galleryButtons.forEach((btn) =>
        btn.addEventListener("click", () => openLightbox(btn))
      );
    }
  }

  // ═════════════════════════════════════════════════════════════════════════
  // DECISION SCHEMATIC — predict / defer / reject
  //
  // The two score distributions are SYNTHETIC and labelled as such in the
  // markup. They exist to show how one threshold trades coverage against
  // letting unknowns through; they are not anyone's measured results.
  // ═════════════════════════════════════════════════════════════════════════

  (function initDecideDiagram() {
    const canvas = document.querySelector("[data-decide-canvas]");
    const slider = document.getElementById("decide-threshold");
    if (!canvas || !slider) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const KNOWN = { mean: 0.72, sd: 0.115, prior: 0.7 };
    const UNKNOWN = { mean: 0.34, sd: 0.135, prior: 0.3 };
    const BAND = 0.07;               // half-width of the defer zone

    const out = {};
    document.querySelectorAll("[data-stat]").forEach((el) => { out[el.dataset.stat] = el; });

    const pdf = (x, d) =>
      Math.exp(-((x - d.mean) ** 2) / (2 * d.sd * d.sd)) / (d.sd * Math.sqrt(2 * Math.PI));

    // Abramowitz & Stegun 7.1.26 — plenty accurate for a diagram
    function erf(x) {
      const sign = Math.sign(x);
      x = Math.abs(x);
      const t = 1 / (1 + 0.3275911 * x);
      const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t
                    - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
      return sign * y;
    }
    const cdf = (x, d) => 0.5 * (1 + erf((x - d.mean) / (d.sd * Math.SQRT2)));

    let w = 0, h = 0;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function css(name) {
      return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    }

    function render() {
      const tau = Number(slider.value) / 100;
      const lo = tau - BAND;
      const hi = tau + BAND;

      // --- numbers ---
      const kRej = cdf(lo, KNOWN), kDef = cdf(hi, KNOWN) - cdf(lo, KNOWN);
      const uRej = cdf(lo, UNKNOWN), uDef = cdf(hi, UNKNOWN) - cdf(lo, UNKNOWN);
      const kPred = 1 - cdf(hi, KNOWN), uPred = 1 - cdf(hi, UNKNOWN);

      const predict = KNOWN.prior * kPred + UNKNOWN.prior * uPred;
      const defer = KNOWN.prior * kDef + UNKNOWN.prior * uDef;
      const reject = KNOWN.prior * kRej + UNKNOWN.prior * uRej;

      // Round two and derive the third, so the three always total 100 —
      // rounding each independently visibly lands on 99.
      const pPct = Math.round(predict * 100);
      const dPct = Math.round(defer * 100);
      const rPct = 100 - pPct - dPct;

      const pct = (v) => v + "%";
      out.predict.textContent = pct(pPct);
      out.defer.textContent = pct(dPct);
      out.reject.textContent = pct(rPct);
      out.leak.textContent = Math.round(uPred * 100) + "%";

      canvas.setAttribute(
        "aria-label",
        `Decision schematic. At this operating point the model answers ${pPct}% of inputs, ` +
        `defers ${dPct}% to a human, and rejects ${rPct}% as unknown. ` +
        `${Math.round(uPred * 100)}% of genuinely unknown inputs still receive a confident answer.`
      );

      // --- drawing ---
      if (!w || !h) return;
      const pad = { l: 8, r: 8, t: 14, b: 26 };
      const plotW = w - pad.l - pad.r;
      const plotH = h - pad.t - pad.b;
      const X = (v) => pad.l + v * plotW;
      const peak = Math.max(pdf(KNOWN.mean, KNOWN), pdf(UNKNOWN.mean, UNKNOWN));
      const Y = (d) => pad.t + plotH - (d / peak) * plotH;

      const known = css("--text"), unknown = css("--faint");
      const zoneAnswer = css("--line-bright"), zoneDefer = css("--line-strong");
      const zoneReject = css("--signal");
      const line = css("--line"), faint = css("--faint"), muted = css("--muted");

      ctx.clearRect(0, 0, w, h);

      // decision zones
      const zones = [[0, lo, zoneReject], [lo, hi, zoneDefer], [hi, 1, zoneAnswer]];
      for (const [a, b, colour] of zones) {
        ctx.fillStyle = colour;
        ctx.globalAlpha = 0.07;
        ctx.fillRect(X(Math.max(0, a)), pad.t, (Math.min(1, b) - Math.max(0, a)) * plotW, plotH);
        ctx.globalAlpha = 1;
      }

      // curves
      const curve = (d, colour) => {
        ctx.beginPath();
        for (let i = 0; i <= 240; i++) {
          const x = i / 240;
          const y = Y(pdf(x, d) * d.prior / Math.max(KNOWN.prior, UNKNOWN.prior));
          i ? ctx.lineTo(X(x), y) : ctx.moveTo(X(x), y);
        }
        ctx.lineTo(X(1), pad.t + plotH);
        ctx.lineTo(X(0), pad.t + plotH);
        ctx.closePath();
        ctx.fillStyle = colour;
        ctx.globalAlpha = 0.16;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = colour;
        ctx.lineWidth = 1.75;
        ctx.stroke();
      };
      curve(UNKNOWN, unknown);
      curve(KNOWN, known);

      // baseline + threshold markers
      ctx.strokeStyle = line;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.l, pad.t + plotH + 0.5);
      ctx.lineTo(pad.l + plotW, pad.t + plotH + 0.5);
      ctx.stroke();

      ctx.strokeStyle = css("--signal");
      ctx.setLineDash([3, 3]);
      for (const t of [lo, hi]) {
        if (t <= 0 || t >= 1) continue;
        ctx.beginPath();
        ctx.moveTo(X(t), pad.t);
        ctx.lineTo(X(t), pad.t + plotH);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // labels
      ctx.font = '600 10px "JetBrains Mono", Consolas, monospace';
      ctx.textBaseline = "top";
      const mid = (a, b) => X((Math.max(0, a) + Math.min(1, b)) / 2);
      const labels = [
        ["REJECT", mid(0, lo), muted],
        ["DEFER", mid(lo, hi), muted],
        ["ANSWER", mid(hi, 1), known]
      ];
      ctx.textAlign = "center";
      for (const [text, x, colour] of labels) {
        ctx.fillStyle = colour;
        ctx.fillText(text, x, pad.t + plotH + 8);
      }

      ctx.fillStyle = faint;
      ctx.textAlign = "left";
      ctx.fillText("unknown", X(0.02), pad.t);
      ctx.textAlign = "right";
      ctx.fillText("known", X(0.98), pad.t);
    }

    slider.addEventListener("input", render);

    let t;
    window.addEventListener("resize", () => {
      clearTimeout(t);
      t = setTimeout(() => { resize(); render(); }, 150);
    });

    // Fonts land after first paint and change text metrics; redraw once ready.
    document.fonts?.ready.then(() => { resize(); render(); });

    resize();
    render();
  })();

  // ═════════════════════════════════════════════════════════════════════════
  // SCROLL REVEAL + COUNT-UP TRIGGER
  //
  // Deliberately IntersectionObserver rather than ScrollTrigger. Reveals are
  // the difference between "content visible" and "content invisible", so they
  // must not depend on a CDN. GSAP layers the authored motion on top of this;
  // it never owns the baseline.
  // ═════════════════════════════════════════════════════════════════════════

  const revealElements = document.querySelectorAll(".reveal");
  const counted = new WeakSet();

  function runCounters(scope) {
    const run = (el) => {
      if (counted.has(el)) return;
      counted.add(el);
      animateCountUp(el);
    };
    if (scope.matches?.("[data-count]")) run(scope);
    scope.querySelectorAll?.("[data-count]").forEach(run);
  }

  // Printing mid-animation would commit a half-counted number to paper.
  // Snap every counter to its final value before the print snapshot.
  window.addEventListener("beforeprint", () => {
    document.querySelectorAll("[data-count]").forEach((el) => {
      const target = parseFloat(el.dataset.count);
      if (Number.isNaN(target)) return;
      const suffix = el.dataset.suffix || "";
      el.textContent = (target % 1 !== 0 ? target.toFixed(1) : String(target)) + suffix;
      counted.add(el);
    });
    document.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-visible"));
  });

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          runCounters(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
    );

    revealElements.forEach((el) => revealObserver.observe(el));
  } else {
    revealElements.forEach((el) => {
      el.classList.add("is-visible");
      runCounters(el);
    });
  }

  // ═════════════════════════════════════════════════════════════════════════
  // MASKED WORD REVEAL
  //
  // Splitting destroys the accessible name, so the original sentence is put
  // back on the element as aria-label and every word span is hidden from
  // assistive tech. Spaces are preserved as real text nodes. Elements holding
  // links or other meaningful inline markup are never split.
  // ═════════════════════════════════════════════════════════════════════════

  const splitTargets = [...document.querySelectorAll("[data-split]")];

  function splitWords(el) {
    if (el.dataset.splitReady === "true") return [];

    // Only split plain text. Anything with element children keeps its markup.
    if (el.children.length > 0) {
      el.dataset.splitReady = "true";
      el.classList.add("is-split");
      return [];
    }

    const text = el.textContent || "";
    const parts = text.split(/(\s+)/);
    const words = [];

    el.textContent = "";
    el.setAttribute("aria-label", text.trim());

    parts.forEach((part) => {
      if (!part.trim()) {
        el.appendChild(document.createTextNode(part));
        return;
      }
      const mask = document.createElement("span");
      mask.className = "word-mask";
      mask.setAttribute("aria-hidden", "true");

      const word = document.createElement("span");
      word.className = "word";
      word.textContent = part;

      mask.appendChild(word);
      el.appendChild(mask);
      words.push(word);
    });

    el.dataset.splitReady = "true";
    el.classList.add("is-split");
    return words;
  }

  // Insurance: if a tween is somehow never created after a split, the words
  // would sit at translateY(110%) forever. Snap any stragglers into place.
  function releaseStrandedWords() {
    document.querySelectorAll(".word").forEach((w) => {
      const t = getComputedStyle(w).transform;
      if (t && t !== "none" && !w.dataset.animated) w.style.transform = "none";
    });
  }

  // ═════════════════════════════════════════════════════════════════════════
  // TIMELINE PROGRESS RAIL
  //
  // Measured between the FIRST and LAST dot centre, not the section bounds —
  // otherwise the head and the active step disagree at both ends. Writes only
  // scaleY, so the fill stays on the compositor.
  // ═════════════════════════════════════════════════════════════════════════

  function initTimeline() {
    const wrap = document.querySelector("[data-timeline]");
    if (!wrap) return null;

    const fill = wrap.querySelector("[data-timeline-fill]");
    const rail = wrap.querySelector(".timeline-rail");
    const steps = [...wrap.querySelectorAll("[data-step]")];
    if (!fill || !rail || !steps.length) return null;

    let start = 0, end = 0, centres = [];

    function measure() {
      const wrapTop = wrap.getBoundingClientRect().top + window.scrollY;
      const dots = steps.map((s) => s.querySelector(".timeline-dot"));
      if (dots.some((d) => !d)) return false;

      centres = dots.map((d) => {
        const r = d.getBoundingClientRect();
        return r.top + window.scrollY + r.height / 2;
      });

      start = centres[0];
      end = centres[centres.length - 1];

      // Position the rail to run through the dot column.
      const firstDot = dots[0].getBoundingClientRect();
      const wrapRect = wrap.getBoundingClientRect();
      rail.style.setProperty("--rail-x", `${firstDot.left - wrapRect.left + firstDot.width / 2}px`);
      rail.style.top = `${start - wrapTop}px`;
      rail.style.bottom = "auto";
      rail.style.height = `${Math.max(0, end - start)}px`;
      return end > start;
    }

    function update() {
      if (end <= start) return;
      const anchor = window.scrollY + window.innerHeight * 0.55;
      const progress = Math.min(1, Math.max(0, (anchor - start) / (end - start)));
      fill.style.setProperty("--progress", String(progress));

      const head = start + progress * (end - start);
      steps.forEach((step, i) => {
        step.classList.toggle("is-reached", centres[i] <= head + 1);
      });
    }

    function refresh() {
      if (measure()) update();
    }

    if (reduceMotion) {
      // Completed state, no scrubbing.
      measure();
      fill.style.setProperty("--progress", "1");
      steps.forEach((s) => s.classList.add("is-reached"));
      return { refresh: measure };
    }

    let ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { update(); ticking = false; });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", refresh);
    document.fonts?.ready.then(refresh);

    refresh();
    return { refresh };
  }

  const timeline = initTimeline();

  // ═════════════════════════════════════════════════════════════════════════
  // ENHANCEMENT LAYER — GSAP + Lenis + Three.js
  //
  // All three are dynamic imports behind try/catch. If the CDN is blocked or
  // slow, every one of these silently degrades and the page is unaffected.
  // Exactly one smooth-scroll engine is ever installed.
  // ═════════════════════════════════════════════════════════════════════════

  async function initEnhancements() {
    if (reduceMotion) return;

    let gsap, ScrollTrigger;
    try {
      const [gsapMod, stMod] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger")
      ]);
      gsap = gsapMod.gsap || gsapMod.default;
      ScrollTrigger = stMod.default || stMod.ScrollTrigger;
      gsap.registerPlugin(ScrollTrigger);
      gsap.defaults({ ease: "power3.out", duration: 0.85 });
    } catch {
      // No GSAP: headings are already readable — they were never hidden.
      gsap = null;
    }

    // ── Smooth scroll. Lenis only, never alongside another engine. ──
    if (gsap) {
      try {
        const { default: Lenis } = await import("lenis");
        const lenis = new Lenis({
          lerp: 0.08,
          smoothWheel: true,
          wheelMultiplier: 0.9,
          anchors: true
        });
        lenis.on("scroll", ScrollTrigger.update);
        lenis.on("scroll", () => timeline?.refresh?.());
        gsap.ticker.add((time) => lenis.raf(time * 1000));
        gsap.ticker.lagSmoothing(0);
      } catch {
        /* native scrolling is a perfectly good fallback */
      }
    }

    // ── Masked word reveals on section headings ──
    if (gsap) {
      splitTargets.forEach((el) => {
        const words = splitWords(el);
        if (!words.length) return;
        words.forEach((w) => { w.dataset.animated = "true"; });
        gsap.fromTo(
          words,
          { yPercent: 110 },
          {
            yPercent: 0,
            duration: 0.85,
            ease: "power3.out",
            stagger: 0.035,
            scrollTrigger: { trigger: el, start: "top 82%", once: true }
          }
        );
      });

      // Layout settles after fonts land; re-measure everything once.
      document.fonts?.ready.then(() => {
        ScrollTrigger.refresh();
        timeline?.refresh?.();
      });
    }

    setTimeout(releaseStrandedWords, 2500);

    // ── WebGL figures, loaded last and only if they can be used ──
    initWireframe();
    initReconstruction();
  }

  // ═════════════════════════════════════════════════════════════════════════
  // WIREFRAME CENTREPIECE LOADER
  //
  // Three.js is ~160KB gzipped, so it is imported only after a WebGL context
  // is confirmed and only when the diagram is actually near the viewport.
  // The static SVG has already rendered by this point; the canvas replaces it
  // rather than the page waiting on it.
  // ═════════════════════════════════════════════════════════════════════════

  function hasWebGL() {
    try {
      const c = document.createElement("canvas");
      return !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      return false;
    }
  }

  function initWireframe() {
    const figure = document.querySelector("[data-diagram]");
    const canvas = document.querySelector("[data-diagram-canvas]");
    if (!figure || !canvas || reduceMotion || !hasWebGL()) return;

    let started = false;

    const load = async () => {
      if (started) return;
      started = true;
      try {
        const mod = await import("./wireframe.js");
        const scene = await mod.createWireframe({
          canvas,
          links: document.querySelector("[data-diagram-links]"),
          token,
          onMotionChange
        });
        if (scene) root.classList.add("webgl");
      } catch {
        /* static SVG remains visible; nothing to undo */
      }
    };

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          io.disconnect();
          load();
        });
      }, { rootMargin: "200px" });
      io.observe(figure);
    } else {
      load();
    }
  }

  // ═════════════════════════════════════════════════════════════════════════
  // RECONSTRUCTION FIGURE LOADER
  //
  // Same gating as the hero diagram, and it shares the `three` module the
  // hero already resolved through the import map — so this adds no download.
  // The static SVG has already rendered; the canvas replaces it or nothing
  // happens at all.
  // ═════════════════════════════════════════════════════════════════════════

  function initReconstruction() {
    const figure = document.querySelector("[data-recon]");
    const canvas = document.querySelector("[data-recon-canvas]");
    if (!figure || !canvas || reduceMotion || !hasWebGL()) return;

    let started = false;

    const load = async () => {
      if (started) return;
      started = true;
      try {
        const mod = await import("./reconstruction.js");
        const scene = await mod.createReconstruction({ canvas, token, onMotionChange });
        if (scene) figure.classList.add("is-live");
      } catch {
        /* static SVG remains visible; nothing to undo */
      }
    };

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          io.disconnect();
          load();
        });
      }, { rootMargin: "200px" });
      io.observe(figure);
    } else {
      load();
    }
  }

  initEnhancements();
  // ═════════════════════════════════════════════════════════════════════════
  // ACTIVE NAV HIGHLIGHT
  // IntersectionObserver instead of a scroll handler that read offsetTop on
  // every event — that was forcing a layout on each frame of every scroll.
  // ═════════════════════════════════════════════════════════════════════════

  const navLinks = [...document.querySelectorAll(".desktop-nav a")];
  const navTargets = navLinks
    .map((link) => {
      const id = link.getAttribute("href")?.slice(1);
      const section = id ? document.getElementById(id) : null;
      return section ? { link, section } : null;
    })
    .filter(Boolean);

  // Document order, not nav order — when two sections straddle the activation
  // band, the lower one on the page should win.
  navTargets.sort((a, b) =>
    a.section.compareDocumentPosition(b.section) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
  );

  if (navTargets.length && "IntersectionObserver" in window) {
    const visible = new Set();

    const setActive = () => {
      const current = [...navTargets].reverse().find(({ section }) => visible.has(section));
      navLinks.forEach((link) => link.classList.remove("active"));
      if (current) {
        current.link.classList.add("active");
        current.link.setAttribute("aria-current", "true");
        navLinks
          .filter((l) => l !== current.link)
          .forEach((l) => l.removeAttribute("aria-current"));
      } else {
        navLinks.forEach((l) => l.removeAttribute("aria-current"));
      }
    };

    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) visible.add(entry.target);
          else visible.delete(entry.target);
        });
        setActive();
      },
      // Activates whichever section crosses the middle band of the viewport.
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );

    navTargets.forEach(({ section }) => navObserver.observe(section));
  }

  // ═════════════════════════════════════════════════════════════════════════
  // COPY-TO-CLIPBOARD
  // ═════════════════════════════════════════════════════════════════════════

  document.querySelectorAll("[data-copy]").forEach((btn) => {
    const label = btn.querySelector(".copy-btn-label") || btn;
    const original = label.textContent;
    let resetTimer;

    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        label.textContent = "Copied";
        btn.classList.add("is-copied");
      } catch {
        // Clipboard blocked (insecure context or denied permission) — say so
        // rather than silently pretending it worked.
        label.textContent = "Press Ctrl+C";
        window.getSelection()?.selectAllChildren(
          btn.previousElementSibling || btn
        );
      }

      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        label.textContent = original;
        btn.classList.remove("is-copied");
      }, 2000);
    });
  });

  // ═════════════════════════════════════════════════════════════════════════
  // FOOTER YEAR
  // ═════════════════════════════════════════════════════════════════════════

  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
})();
