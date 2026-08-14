/* ==========================================================================
   Portfolio — script.js
   Terminal animation, particle network, count-up stats, modal, theme
   All motion respects prefers-reduced-motion and pauses when off-screen.
   ========================================================================== */

(() => {
  "use strict";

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
      tags: ["GAN", "Swin Transformer", "Registration", "Thermal-Optical", "IEEE SIU"],
      links: [
        { href: "https://ieeexplore.ieee.org/document/9864815",  text: "SIU 2022 paper" },
        { href: "https://ieeexplore.ieee.org/document/10224035", text: "SIU 2023 paper" }
      ]
    }
  };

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

    themeColorMeta?.setAttribute("content", theme === "light" ? "#f6f8fa" : "#0a0e13");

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
  // TERMINAL TYPING ANIMATION
  // Pausable (WCAG 2.2.2), skipped entirely under reduced motion, and idle
  // whenever the hero is scrolled out of view or the tab is hidden.
  // ═════════════════════════════════════════════════════════════════════════

  const terminalLines = [
    { type: "command", text: "python neuroatr/train.py --open-world" },
    { type: "output",  text: "Loading SwinV2-Base backbone..." },
    { type: "output",  text: "Dataset: MSTAR-7 (10-class, 3-unknown)" },
    { type: "output",  text: "Calibrating knownness scores..." },
    { type: "blank" },
    { type: "result",  text: "Epoch 42/50  loss: 0.0347" },
    { type: "metric",  text: "  F1 (known):       0.947" },
    { type: "metric",  text: "  AUROC (unknown):  0.983" },
    { type: "metric",  text: "  Rejection rate:   96.2%" },
    { type: "blank" },
    { type: "success", text: "✓ Checkpoint saved: best_model.pt" },
    { type: "command", text: "python evaluate.py --benchmark all" },
    { type: "output",  text: "Running 6 benchmark suites..." },
    { type: "metric",  text: "  MSTAR-7:          PASS" },
    { type: "metric",  text: "  SLICY:            PASS" },
    { type: "metric",  text: "  Clutter:          PASS" },
    { type: "metric",  text: "  T72 variants:     PASS" },
    { type: "metric",  text: "  EOC depression:   PASS" },
    { type: "metric",  text: "  FUSAR-Ship:       PASS" },
    { type: "success", text: "✓ All benchmarks passed" }
  ];

  const CLASS_BY_TYPE = {
    command: "cmd", output: "output", result: "output",
    metric: "metric", success: "success"
  };

  function buildTerminalLine(line) {
    const div = document.createElement("div");
    div.className = "terminal-line";

    if (line.type === "blank") {
      div.innerHTML = "&nbsp;";
      return div;
    }
    if (line.type === "command") {
      const prompt = document.createElement("span");
      prompt.className = "prompt";
      prompt.textContent = "$ ";
      const cmd = document.createElement("span");
      cmd.className = "cmd";
      cmd.textContent = line.text;
      div.append(prompt, cmd);
      return div;
    }

    const span = document.createElement("span");
    span.className = CLASS_BY_TYPE[line.type] || "output";
    span.textContent = line.text;
    div.append(span);
    return div;
  }

  function initTerminal() {
    const container = document.getElementById("terminal-body");
    const toggle = document.querySelector("[data-terminal-toggle]");
    if (!container) return;

    container.textContent = "";
    const lineEls = terminalLines.map((line) => {
      const el = buildTerminalLine(line);
      container.appendChild(el);
      return el;
    });

    const cursor = document.createElement("span");
    cursor.className = "terminal-cursor";
    container.appendChild(cursor);

    let index = 0;
    let timer = null;
    let userPaused = false;
    let inView = true;

    const showAll = () => lineEls.forEach((el) => el.classList.add("visible"));
    const stop = () => { clearTimeout(timer); timer = null; };

    // Static, fully-rendered log — the information, none of the motion.
    if (reduceMotion) {
      showAll();
      cursor.remove();
      toggle?.setAttribute("hidden", "");
      return;
    }

    function step() {
      if (index >= lineEls.length) {
        timer = setTimeout(() => {
          lineEls.forEach((el) => el.classList.remove("visible"));
          index = 0;
          timer = setTimeout(step, 600);
        }, 4000);
        return;
      }

      lineEls[index].classList.add("visible");
      const line = terminalLines[index];
      index++;

      let delay = 90;
      if (line.type === "command") delay = 180;
      else if (line.type === "blank") delay = 40;
      else if (line.type === "success") delay = 250;

      timer = setTimeout(step, delay);
    }

    function resume() {
      if (timer || userPaused || !inView || document.hidden) return;
      timer = setTimeout(step, 300);
    }

    toggle?.addEventListener("click", () => {
      userPaused = !userPaused;
      toggle.classList.toggle("is-paused", userPaused);
      toggle.setAttribute(
        "aria-label",
        userPaused ? "Play terminal animation" : "Pause terminal animation"
      );
      if (userPaused) stop();
      else resume();
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else resume();
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        ([entry]) => {
          inView = entry.isIntersecting;
          if (inView) resume();
          else stop();
        },
        { threshold: 0 }
      ).observe(container);
    }

    // If the user turns reduced motion on mid-session, settle immediately.
    onMotionChange((reduced) => {
      if (!reduced) return;
      stop();
      showAll();
      cursor.remove();
      toggle?.setAttribute("hidden", "");
    });

    timer = setTimeout(step, 800);
  }

  initTerminal();

  // ═════════════════════════════════════════════════════════════════════════
  // PARTICLE NETWORK
  // DPR-aware, density scaled to viewport, and fully stopped when hidden.
  // ═════════════════════════════════════════════════════════════════════════

  function initParticles() {
    const canvas = document.getElementById("particle-canvas");
    if (!canvas || reduceMotion) return null;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return null;

    const CONNECTION_DIST = 150;
    const MOUSE_DIST = 200;

    let particles = [];
    let mouse = { x: -1e4, y: -1e4 };
    let frame = null;
    let w = 0;
    let h = 0;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      // Draw in CSS pixels; the transform handles the device ratio.
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function seed() {
      // ~1 particle per 22k css-px² keeps the O(n²) link pass cheap on phones.
      const count = Math.round(Math.min(60, Math.max(18, (w * h) / 22000)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        r: Math.random() * 1.5 + 0.5
      }));
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);

      const isDark = document.documentElement.dataset.theme !== "light";
      const dotColor = isDark ? "0, 255, 136" : "0, 102, 68";
      const lineColor = isDark ? "0, 212, 255" : "0, 109, 153";

      // Squared-distance comparison avoids ~n²/2 sqrt calls per frame.
      const maxSq = CONNECTION_DIST * CONNECTION_DIST;
      ctx.lineWidth = 0.5;

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const distSq = dx * dx + dy * dy;
          if (distSq >= maxSq) continue;

          const alpha = (1 - Math.sqrt(distSq) / CONNECTION_DIST) * 0.25;
          ctx.beginPath();
          ctx.strokeStyle = `rgba(${lineColor}, ${alpha})`;
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
        }
      }

      ctx.fillStyle = `rgba(${dotColor}, 0.6)`;
      for (const p of particles) {
        const mdx = mouse.x - p.x;
        const mdy = mouse.y - p.y;
        const mDist = Math.hypot(mdx, mdy);
        if (mDist < MOUSE_DIST && mDist > 0) {
          const force = (1 - mDist / MOUSE_DIST) * 0.015;
          p.vx += mdx * force;
          p.vy += mdy * force;
        }

        p.vx *= 0.99;
        p.vy *= 0.99;
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0) p.x = w;
        else if (p.x > w) p.x = 0;
        if (p.y < 0) p.y = h;
        else if (p.y > h) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      frame = requestAnimationFrame(draw);
    }

    function start() {
      if (frame === null) frame = requestAnimationFrame(draw);
    }

    function stop() {
      if (frame !== null) {
        cancelAnimationFrame(frame);
        frame = null;
      }
    }

    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { resize(); seed(); }, 150);
    });

    // Pointer events only — no attraction on touch, where there is no cursor.
    if (window.matchMedia("(hover: hover)").matches) {
      document.addEventListener("pointermove", (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
      }, { passive: true });

      document.addEventListener("pointerleave", () => {
        mouse.x = -1e4;
        mouse.y = -1e4;
      });
    }

    // A background tab should cost zero frames.
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else start();
    });

    resize();
    seed();
    start();

    return { stop, canvas };
  }

  const particleSystem = initParticles();

  onMotionChange((reduced) => {
    if (reduced && particleSystem) {
      particleSystem.stop();
      particleSystem.canvas.remove();
    }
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

  function trapFocus(e) {
    if (e.key !== "Tab" || !modalOverlay || modalOverlay.hidden) return;

    const items = [...modalOverlay.querySelectorAll(FOCUSABLE)]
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
    if (e.key === "Escape") closeModal();
    else trapFocus(e);
  });

  // ═════════════════════════════════════════════════════════════════════════
  // SCROLL REVEAL + COUNT-UP TRIGGER
  // ═════════════════════════════════════════════════════════════════════════

  const revealElements = document.querySelectorAll(".reveal");
  const counted = new WeakSet();

  function runCounters(scope) {
    scope.querySelectorAll?.(".stat-number[data-count]").forEach((el) => {
      if (counted.has(el)) return;
      counted.add(el);
      animateCountUp(el);
    });
  }

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
          runCounters(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    revealElements.forEach((el) => revealObserver.observe(el));
  } else {
    revealElements.forEach((el) => {
      el.classList.add("visible");
      runCounters(el);
    });
  }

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
