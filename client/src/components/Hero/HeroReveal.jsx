// src/components/Hero/HeroReveal.jsx
import React, { useCallback, useEffect, useRef, useState } from "react";
import { FaCube, FaUserCircle } from "react-icons/fa";
import Avatar3D from "./Avatar3d";
import styles from "./Hero.module.css";

const FRONT_SRC = "/profile-without-bg.webp";
const STAMP_LIFE_MS = 1100;
const AUTO_WANDER_IDLE_MS = 2500;

function HeroReveal() {
  const stageRef = useRef(null);
  const figureRef = useRef(null);
  const frontImgRef = useRef(null);
  const canvasRef = useRef(null);

  const webglCanvasRef = useRef(null);
  const modelReadyRef = useRef(false);

  const [frontReady, setFrontReady] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [viewMode, setViewMode] = useState("reveal"); // "reveal" | "3d"
  const [inView, setInView] = useState(true);
  const [isScratching, setIsScratching] = useState(false);
  const [docHidden, setDocHidden] = useState(
    () => typeof document !== "undefined" && document.hidden
  );

  const viewModeRef = useRef("reveal");
  const inViewRef = useRef(true);
  const wakeRef = useRef(null);

  const [isCoarse, setIsCoarse] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(hover: none), (pointer: coarse)").matches
      : false
  );

  useEffect(() => {
    viewModeRef.current = viewMode;
    if (viewMode === "reveal") {
      wakeRef.current?.();
    }
  }, [viewMode]);

  useEffect(() => {
    const onVisibility = () => setDocHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // Track whether Hero stage is visible in viewport to pause GPU/canvas off-screen
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;

    const io = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.isIntersecting;
        inViewRef.current = visible;
        setInView(visible);
        if (visible) {
          wakeRef.current?.();
        }
      },
      { threshold: 0.01, rootMargin: "120px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const handleCanvasReady = useCallback((domElement) => {
    webglCanvasRef.current = domElement;
  }, []);

  const handleModelReady = useCallback(() => {
    modelReadyRef.current = true;
    setModelReady(true);
    wakeRef.current?.();
  }, []);

  // Live coarse/touch pointer detection
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const mq = window.matchMedia("(hover: none), (pointer: coarse)");
    const sync = () => setIsCoarse(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Event-driven scratch-to-reveal brush engine (sleeps at 0fps when idle or off-screen)
  useEffect(() => {
    const stage = stageRef.current;
    const figure = figureRef.current;
    const front = frontImgRef.current;
    const canvas = canvasRef.current;
    if (!stage || !figure || !front || !canvas) return undefined;

    const ctx = canvas.getContext("2d");
    const mask = document.createElement("canvas");
    const mctx = mask.getContext("2d");
    const buf = document.createElement("canvas");
    const bctx = buf.getContext("2d");
    const frontCache = document.createElement("canvas");
    const fctx = frontCache.getContext("2d");

    if (!ctx || !mctx || !bctx || !fctx) return undefined;

    let W = 0;
    let H = 0;
    let dpr = 1;
    let isFrontLoaded = false;
    let frontCacheDirty = true;
    let rafId = null;
    let wanderTimer = null;
    let disposed = false;
    let scratchingState = false;

    const stamps = [];
    let lastPoint = null;
    let lastMove = performance.now();
    let autoT = 0;
    let lastAutoPoint = null;

    const touchMQ = window.matchMedia("(hover: none), (pointer: coarse)");

    let cachedHighlight =
      getComputedStyle(document.body).getPropertyValue("--highlight").trim() ||
      "#ff006e";
    const themeObserver = new MutationObserver(() => {
      cachedHighlight =
        getComputedStyle(document.body).getPropertyValue("--highlight").trim() ||
        "#ff006e";
    });
    themeObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const syncScratchingState = (next) => {
      if (scratchingState !== next) {
        scratchingState = next;
        setIsScratching(next);
      }
    };

    const drawCover = (targetCtx, img, cw, ch) => {
      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;
      if (!iw || !ih) return;

      const scale = Math.max(cw / iw, ch / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (cw - dw) * 0.5;
      const dy = ch - dh;
      targetCtx.drawImage(img, dx, dy, dw, dh);
    };

    const rebuildFrontCache = () => {
      if (!isFrontLoaded || frontCache.width === 0 || frontCache.height === 0) return;
      fctx.setTransform(1, 0, 0, 1, 0, 0);
      fctx.clearRect(0, 0, frontCache.width, frontCache.height);
      drawCover(fctx, front, frontCache.width, frontCache.height);
      frontCacheDirty = false;
    };

    const wake = () => {
      if (disposed || rafId !== null) return;
      if (!inViewRef.current || document.hidden) return;
      rafId = requestAnimationFrame(render);
    };
    wakeRef.current = wake;

    const scheduleIdleAutoWander = () => {
      if (wanderTimer) clearTimeout(wanderTimer);
      if (!touchMQ.matches) return;
      wanderTimer = setTimeout(() => {
        if (!disposed && inViewRef.current && viewModeRef.current === "reveal") {
          wake();
        }
      }, AUTO_WANDER_IDLE_MS + 50);
    };

    const resize = () => {
      const rect = figure.getBoundingClientRect();
      // Cap 2D canvas DPR at 1.5 for crisp edges without 2x fill-rate overhead
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = Math.max(rect.width, 1);
      H = Math.max(rect.height, 1);
      const pw = Math.round(W * dpr);
      const ph = Math.round(H * dpr);
      canvas.width = mask.width = buf.width = frontCache.width = pw;
      canvas.height = mask.height = buf.height = frontCache.height = ph;
      frontCacheDirty = true;
      rebuildFrontCache();
      wake();
    };

    const markFrontLoaded = () => {
      isFrontLoaded = true;
      frontCacheDirty = true;
      setFrontReady(true);
      rebuildFrontCache();
      wake();
    };

    if (front.complete && front.naturalWidth > 0) {
      markFrontLoaded();
    } else {
      front.addEventListener("load", markFrontLoaded, { once: true });
    }

    const addStamp = (x, y, now) => {
      const base = Math.max(W, 260) * (touchMQ.matches ? 0.16 : 0.13);
      const lobeCount = 3 + Math.floor(Math.random() * 3);
      const lobes = [];
      for (let i = 0; i < lobeCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * base * 0.45;
        lobes.push({
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist,
          r: base * (0.45 + Math.random() * 0.55),
        });
      }
      stamps.push({ x, y, t: now, lobes });
    };

    const pointerTo = (clientX, clientY, now) => {
      const rect = figure.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;

      if (x < -40 || y < -40 || x > rect.width + 40 || y > rect.height + 40) {
        lastPoint = null;
        return;
      }

      if (lastPoint) {
        const dx = x - lastPoint.x;
        const dy = y - lastPoint.y;
        const dist = Math.hypot(dx, dy);
        const step = Math.max(W, 260) * 0.04;
        const steps = Math.min(Math.floor(dist / step), 40);
        for (let i = 1; i <= steps; i++) {
          const t = i / (steps + 1);
          addStamp(lastPoint.x + dx * t, lastPoint.y + dy * t, now);
        }
      }

      addStamp(x, y, now);
      lastPoint = { x, y };
      lastMove = now;
      wake();
      scheduleIdleAutoWander();
    };

    const onPointerMove = (e) => {
      if (viewModeRef.current === "3d") return;
      pointerTo(e.clientX, e.clientY, performance.now());
    };

    const onPointerDown = (e) => {
      if (viewModeRef.current === "3d") return;
      pointerTo(e.clientX, e.clientY, performance.now());
    };

    const onPointerLeave = () => {
      lastPoint = null;
    };

    stage.addEventListener("pointermove", onPointerMove, { passive: true });
    stage.addEventListener("pointerdown", onPointerDown, { passive: true });
    stage.addEventListener("pointerleave", onPointerLeave);

    let resizeObserver;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(figure);
    }
    window.addEventListener("resize", resize);
    resize();
    scheduleIdleAutoWander();

    function render(now) {
      rafId = null;
      if (disposed || !inViewRef.current || document.hidden) return;

      // Auto-wander only on coarse/touch screens after idle delay
      const shouldAutoWander =
        viewModeRef.current === "reveal" &&
        touchMQ.matches &&
        now - lastMove > AUTO_WANDER_IDLE_MS &&
        W > 0 &&
        H > 0;

      if (shouldAutoWander) {
        autoT += 0.016;
        const ax = W * (0.5 + Math.sin(autoT * 1.3) * 0.28);
        const ay = H * (0.36 + Math.sin(autoT * 0.9 + 1) * 0.22);
        if (
          !lastAutoPoint ||
          Math.hypot(ax - lastAutoPoint.x, ay - lastAutoPoint.y) > W * 0.02
        ) {
          addStamp(ax, ay, now);
          lastAutoPoint = { x: ax, y: ay };
        }
      }

      // Prune expired stamps
      while (stamps.length > 0 && now - stamps[0].t >= STAMP_LIFE_MS) {
        stamps.shift();
      }

      const hasActiveStamps = stamps.length > 0 && viewModeRef.current === "reveal";
      syncScratchingState(hasActiveStamps);

      if (frontCacheDirty) {
        rebuildFrontCache();
      }

      // Paint cached front portrait (1:1 blit, no resampling)
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (isFrontLoaded && frontCache.width > 0) {
        ctx.drawImage(frontCache, 0, 0);
      }

      // Only paint mask & composite live 3D avatar when active stamps exist
      if (hasActiveStamps) {
        mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        mctx.clearRect(0, 0, W, H);
        mctx.fillStyle = "#000000";

        for (let i = 0; i < stamps.length; i++) {
          const s = stamps[i];
          const age = now - s.t;
          const k = Math.max(0, 1 - age / STAMP_LIFE_MS);
          const scale = k < 0.75 ? k / 0.75 : 1;
          const rScale = Math.pow(scale, 0.8);

          for (let j = 0; j < s.lobes.length; j++) {
            const lobe = s.lobes[j];
            mctx.beginPath();
            mctx.arc(
              s.x + lobe.dx * scale,
              s.y + lobe.dy * scale,
              Math.max(0.5, lobe.r * rScale),
              0,
              Math.PI * 2
            );
            mctx.fill();
          }
        }

        ctx.globalCompositeOperation = "destination-out";
        ctx.drawImage(mask, 0, 0);
        ctx.globalCompositeOperation = "source-over";

        const webglCanvas = webglCanvasRef.current;
        bctx.setTransform(1, 0, 0, 1, 0, 0);
        bctx.globalCompositeOperation = "source-over";
        bctx.clearRect(0, 0, buf.width, buf.height);
        bctx.drawImage(mask, 0, 0);
        bctx.globalCompositeOperation = "source-in";

        if (
          modelReadyRef.current &&
          webglCanvas &&
          webglCanvas.width > 0 &&
          webglCanvas.height > 0
        ) {
          bctx.drawImage(webglCanvas, 0, 0, buf.width, buf.height);
        } else {
          bctx.fillStyle = cachedHighlight;
          bctx.globalAlpha = 0.25;
          bctx.fillRect(0, 0, buf.width, buf.height);
          bctx.globalAlpha = 1;
        }

        ctx.drawImage(buf, 0, 0);
      }

      // Stop animation loop completely when resting without active stamps
      if (hasActiveStamps || shouldAutoWander) {
        rafId = requestAnimationFrame(render);
      }
    }

    wake();

    return () => {
      disposed = true;
      wakeRef.current = null;
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (wanderTimer) clearTimeout(wanderTimer);
      themeObserver.disconnect();
      front.removeEventListener("load", markFrontLoaded);
      stage.removeEventListener("pointermove", onPointerMove);
      stage.removeEventListener("pointerdown", onPointerDown);
      stage.removeEventListener("pointerleave", onPointerLeave);
      resizeObserver?.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, []);

  const is3DOnly = viewMode === "3d";
  const avatarActive = inView && !docHidden && (is3DOnly || isScratching);

  return (
    <div
      ref={stageRef}
      className={`${styles["reveal-stage"]} ${is3DOnly ? styles["mode-3d"] : ""}`}
    >
      {/* Minimal Mode Toggle */}
      <div
        className={styles["minimal-toggle"]}
        onPointerDown={(e) => e.stopPropagation()}
        onPointerMove={(e) => e.stopPropagation()}
        role="group"
        aria-label="Portrait view mode"
      >
        <button
          type="button"
          className={`${styles["minimal-toggle-btn"]} ${
            !is3DOnly ? styles.active : ""
          }`}
          onClick={() => setViewMode("reveal")}
          aria-pressed={!is3DOnly}
        >
          <FaUserCircle aria-hidden="true" />
          <span>Reveal</span>
        </button>
        <button
          type="button"
          className={`${styles["minimal-toggle-btn"]} ${
            is3DOnly ? styles.active : ""
          }`}
          onClick={() => setViewMode("3d")}
          aria-pressed={is3DOnly}
        >
          <FaCube aria-hidden="true" />
          <span>3D</span>
        </button>
      </div>

      {/* Soft ambient halo */}
      <div className={styles["image-backdrop"]} aria-hidden="true" />

      {/* Cutout figure + live 3D avatar + compositing canvas */}
      <div ref={figureRef} className={styles["figure-stage"]}>
        <div
          className={`${styles["avatar-layer"]} ${
            is3DOnly ? styles["avatar-visible"] : ""
          }`}
          aria-hidden={!is3DOnly}
        >
          <Avatar3D
            active={avatarActive}
            onCanvasReady={handleCanvasReady}
            onModelReady={handleModelReady}
            showShadows={is3DOnly}
            enableZoom={is3DOnly}
            showLoader={is3DOnly}
          />
        </div>

        <img
          ref={frontImgRef}
          src={FRONT_SRC}
          alt="Md. Danish Raza"
          className={styles["front-preload"]}
          fetchpriority="high"
          loading="eager"
        />

        <canvas
          ref={canvasRef}
          className={`${styles["reveal-canvas"]} ${frontReady ? styles.ready : ""} ${
            is3DOnly ? styles["canvas-hidden"] : ""
          }`}
          aria-label="Hover or drag over portrait to reveal 3D avatar"
        />
      </div>

      {/* Minimal theme-matched interaction hint */}
      <div className={styles["reveal-hint"]}>
        <span className={styles["hint-dot"]} aria-hidden="true" />
        <span>
          {is3DOnly
            ? "Drag to orbit · Scroll to zoom"
            : isCoarse
            ? "Drag to reveal 3D"
            : modelReady
            ? "Hover"
            : "Hover portrait · 3D syncing"}
        </span>
      </div>
    </div>
  );
}

export default HeroReveal;
