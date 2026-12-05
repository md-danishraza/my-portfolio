// src/components/Cursor/AnimatedCursor.jsx
import React, { useEffect, useRef } from "react";
import "./AnimatedCursor.css";

const TRAIL_LIFE_MS = 420;
const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], input, textarea, select, label, [data-cursor="pointer"]';

const readThemeColors = () => {
  const isDark = document.body.classList.contains("dark");
  const highlight = getComputedStyle(document.body)
    .getPropertyValue("--highlight")
    .trim();
  const mainColor = getComputedStyle(document.body)
    .getPropertyValue("--main-color")
    .trim();

  if (isDark) {
    return {
      isDark: true,
      ink: highlight || "#adff2f",
      tail: mainColor || "#f0f3bd",
      glow: "rgba(173, 255, 47, 0.75)",
    };
  }

  return {
    isDark: false,
    ink: highlight || "#ff006e",
    tail: mainColor || "#333333",
    glow: "rgba(255, 0, 110, 0.55)",
  };
};

const CustomCursor = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === "undefined") return undefined;

    const coarseMQ = window.matchMedia("(hover: none), (pointer: coarse)");
    const reducedMQ = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (coarseMQ.matches) {
      return undefined;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = null;
    let disposed = false;

    let theme = readThemeColors();
    let pointerVisible = false;
    let isInteractive = false;
    let isPressed = false;

    const pointer = { x: -100, y: -100 };
    const tip = { x: -100, y: -100 };
    const points = [];
    const ripples = [];

    document.documentElement.classList.add("drawing-cursor-active");

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };
    resize();

    const wake = () => {
      if (!disposed && rafId === null) {
        rafId = requestAnimationFrame(render);
      }
    };

    const syncTheme = () => {
      theme = readThemeColors();
      wake();
    };

    const themeObserver = new MutationObserver(syncTheme);
    themeObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const onPointerMove = (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;

      if (!pointerVisible) {
        tip.x = e.clientX;
        tip.y = e.clientY;
        pointerVisible = true;
      }

      const target = e.target;
      isInteractive = Boolean(
        target instanceof Element && target.closest(INTERACTIVE_SELECTOR)
      );

      const now = performance.now();
      const last = points[points.length - 1];
      if (!last || Math.hypot(e.clientX - last.x, e.clientY - last.y) >= 1.5) {
        points.push({ x: e.clientX, y: e.clientY, t: now });
      }

      wake();
    };

    const onPointerDown = (e) => {
      isPressed = true;
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        t: performance.now(),
      });
      wake();
    };

    const onPointerUp = () => {
      isPressed = false;
      wake();
    };

    const onPointerLeave = () => {
      pointerVisible = false;
      isInteractive = false;
      isPressed = false;
      wake();
    };

    const onMediaChange = () => {
      if (coarseMQ.matches) {
        document.documentElement.classList.remove("drawing-cursor-active");
      } else {
        document.documentElement.classList.add("drawing-cursor-active");
      }
      wake();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);
    window.addEventListener("resize", resize);
    coarseMQ.addEventListener("change", onMediaChange);
    reducedMQ.addEventListener("change", onMediaChange);

    function render(now) {
      rafId = null;
      if (disposed) return;

      if (coarseMQ.matches) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }

      const reduced = reducedMQ.matches;

      // Smoothly ease pen tip toward pointer
      tip.x += (pointer.x - tip.x) * (reduced ? 1 : 0.42);
      tip.y += (pointer.y - tip.y) * (reduced ? 1 : 0.42);

      // Prune expired points & ripples
      while (points.length > 0 && now - points[0].t > TRAIL_LIFE_MS) {
        points.shift();
      }
      while (ripples.length > 0 && now - ripples[0].t > 380) {
        ripples.shift();
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // 1. Draw smooth tapered ink line trail (unless reduced-motion is enabled)
      if (!reduced && points.length > 1) {
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        for (let i = 1; i < points.length; i++) {
          const p0 = points[i - 1];
          const p1 = points[i];

          const age = now - p1.t;
          const life = Math.max(0, 1 - age / TRAIL_LIFE_MS);
          const progress = i / (points.length - 1);
          const alpha = life * (0.2 + 0.8 * progress);

          const baseWidth = isInteractive ? 4.2 : 3.0;
          const strokeWidth = Math.max(0.4, baseWidth * life * progress);

          const startX = i === 1 ? p0.x : (points[i - 2].x + p0.x) * 0.5;
          const startY = i === 1 ? p0.y : (points[i - 2].y + p0.y) * 0.5;
          const endX = i === points.length - 1 ? p1.x : (p0.x + p1.x) * 0.5;
          const endY = i === points.length - 1 ? p1.y : (p0.y + p1.y) * 0.5;

          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.quadraticCurveTo(p0.x, p0.y, endX, endY);

          ctx.strokeStyle = theme.ink;
          ctx.globalAlpha = alpha;
          ctx.lineWidth = strokeWidth;
          ctx.shadowBlur = theme.isDark ? 10 : 6;
          ctx.shadowColor = theme.glow;
          ctx.stroke();
        }

        // Connect head segment directly to eased pen tip
        const head = points[points.length - 1];
        ctx.beginPath();
        ctx.moveTo(head.x, head.y);
        ctx.lineTo(tip.x, tip.y);
        ctx.strokeStyle = theme.ink;
        ctx.globalAlpha = 0.95;
        ctx.lineWidth = isInteractive ? 3.8 : 2.8;
        ctx.shadowBlur = theme.isDark ? 12 : 7;
        ctx.shadowColor = theme.glow;
        ctx.stroke();
      }

      // 2. Draw click ink ripples
      for (let i = 0; i < ripples.length; i++) {
        const rp = ripples[i];
        const k = Math.min(1, (now - rp.t) / 380);
        const radius = 5 + k * 22;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = theme.ink;
        ctx.globalAlpha = (1 - k) * 0.65;
        ctx.lineWidth = 1.6 * (1 - k) + 0.4;
        ctx.shadowBlur = theme.isDark ? 8 : 4;
        ctx.shadowColor = theme.glow;
        ctx.stroke();
      }

      // 3. Draw glowing pen-tip nib at current position
      if (pointerVisible) {
        const nibRadius = isPressed ? 2.6 : isInteractive ? 4.8 : 3.4;

        if (isInteractive) {
          ctx.beginPath();
          ctx.arc(tip.x, tip.y, 12, 0, Math.PI * 2);
          ctx.strokeStyle = theme.ink;
          ctx.globalAlpha = 0.45;
          ctx.lineWidth = 1.2;
          ctx.shadowBlur = 0;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(tip.x, tip.y, nibRadius, 0, Math.PI * 2);
        ctx.fillStyle = theme.ink;
        ctx.globalAlpha = 1;
        ctx.shadowBlur = theme.isDark ? 14 : 9;
        ctx.shadowColor = theme.glow;
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;

      const tipSettled =
        Math.hypot(pointer.x - tip.x, pointer.y - tip.y) < 0.25;
      if (points.length > 0 || ripples.length > 0 || !tipSettled) {
        rafId = requestAnimationFrame(render);
      }
    }

    return () => {
      disposed = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      themeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("mouseleave", onPointerLeave);
      window.removeEventListener("resize", resize);
      coarseMQ.removeEventListener("change", onMediaChange);
      reducedMQ.removeEventListener("change", onMediaChange);
      document.documentElement.classList.remove("drawing-cursor-active");
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="drawing-cursor-canvas"
      aria-hidden="true"
    />
  );
};

export default CustomCursor;
