// src/components/TextAnimation/StrokeDrawType.jsx
import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import styles from "./TextAnimation.module.css";

const FS = 100; // SVG user units; viewBox scales cleanly to container
const DASH_MAX = 900;
const TIP = 7;
const DROPS = 3;
const SAMPLES = 9;

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cubicBezier(x1, y1, x2, y2) {
  const ax = 1 - 3 * x2 + 3 * x1;
  const bx = 3 * x2 - 6 * x1;
  const cx = 3 * x1;

  const ay = 1 - 3 * y2 + 3 * y1;
  const by = 3 * y2 - 6 * y1;
  const cy = 3 * y1;

  const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t) => ((ay * t + by) * t + cy) * t;
  const sampleDX = (t) => (3 * ax * t + 2 * bx) * t + cx;

  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const err = sampleX(t) - x;
      if (Math.abs(err) < 1e-5) break;
      const dx = sampleDX(t);
      if (Math.abs(dx) < 1e-6) break;
      t -= err / dx;
    }
    t = clamp01(t);
    return sampleY(t);
  };
}

const drawEase = cubicBezier(0.55, 0.06, 0.35, 1);
const fillEase = cubicBezier(0.3, 0, 0.2, 1);

function useReducedMotionPref() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return reduced;
}

function useVisibleLoop(rootRef, frame, { enabled }) {
  const frameRef = useRef(frame);
  frameRef.current = frame;

  const visibleRef = useRef(true);
  const rafRef = useRef(null);
  const lastRef = useRef(0);

  const stop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const tick = useCallback(
    (now) => {
      rafRef.current = null;
      if (!enabled || !visibleRef.current) return;
      const prev = lastRef.current || now;
      lastRef.current = now;
      const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000));
      const busy = frameRef.current(dt);
      if (busy) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        lastRef.current = 0;
      }
    },
    [enabled]
  );

  const wake = useCallback(() => {
    if (!enabled || !visibleRef.current || rafRef.current !== null) return;
    lastRef.current = 0;
    rafRef.current = requestAnimationFrame(tick);
  }, [enabled, tick]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || !enabled) {
      stop();
      return undefined;
    }

    if (typeof IntersectionObserver === "undefined") {
      visibleRef.current = true;
      wake();
      return stop;
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = entry.isIntersecting;
        if (entry.isIntersecting) {
          wake();
        } else {
          stop();
        }
      },
      { threshold: 0.01 }
    );
    io.observe(el);

    return () => {
      io.disconnect();
      stop();
    };
  }, [rootRef, enabled, wake, stop]);

  useEffect(() => {
    const onVis = () => {
      if (document.hidden) {
        stop();
      } else {
        wake();
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [wake, stop]);

  return { wake };
}

export function StrokeDrawType({
  text = "Md. Danish Raza",
  highlightText,
  strokeWidth = 1.6,
  color = "var(--main-color)",
  fillColor,
  highlightColor = "var(--highlight)",
  accentColor = "var(--highlight)",
  trigger = "mount",
  duration = 1.35,
  stagger = 0.085,
  delay = 0.12,
  hold = 1.6,
  drainOnHover = true,
  fontSize = 54,
  fontWeight = 700,
  fontFamily = "var(--main-font)",
  letterSpacing = 0.015,
  align = "center",
  inline = false,
  autoplay = true,
  freezeAt,
  seed,
  ariaLabel,
  className = "",
}) {
  const ink = color;
  const fill = fillColor ?? ink;
  const accent = accentColor;

  const reduced = useReducedMotionPref();
  const frozen = freezeAt !== undefined && !reduced;
  const animated = !reduced && !frozen;

  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const ids = {
    mask: `sdt-mask-${uid}`,
    goo: `sdt-goo-${uid}`,
    glow: `sdt-glow-${uid}`,
  };

  const rootRef = useRef(null);
  const measureRef = useRef(null);
  const strokeEls = useRef([]);
  const tipEls = useRef([]);
  const surfaceEls = useRef([]);
  const dropEls = useRef([]);
  const fillGroupRef = useRef(null);
  const [layout, setLayout] = useState(null);

  const sw = (strokeWidth * FS) / Math.max(fontSize, 24);

  const highlightRange = useMemo(() => {
    if (!highlightText) return null;
    const start = text.indexOf(highlightText);
    if (start === -1) return null;
    return [start, start + highlightText.length];
  }, [text, highlightText]);

  // Measure per-letter positions (kerning included) and bounding box
  useLayoutEffect(() => {
    const el = measureRef.current;
    if (!el) return undefined;
    let alive = true;

    const measure = () => {
      if (!alive) return;
      let box;
      try {
        box = el.getBBox();
      } catch {
        return;
      }
      if (!box.width) return;

      const letters = [];
      let idx = 0;
      for (const ch of Array.from(text)) {
        if (ch.trim()) {
          const start = el.getStartPositionOfChar(idx);
          const ext = el.getExtentOfChar(idx);
          const w = ext.width;
          const isHighlight =
            highlightRange !== null &&
            idx >= highlightRange[0] &&
            idx < highlightRange[1];

          letters.push({
            ch,
            x: start.x,
            left: ext.x,
            right: ext.x + w,
            dash: Math.min(DASH_MAX, 2.4 * w + FS * 1.05),
            isHighlight,
          });
        }
        idx += ch.length;
      }

      const pad = sw * 2 + FS * 0.05;
      setLayout({
        letters,
        vb: [
          box.x - pad,
          box.y - pad,
          box.width + pad * 2,
          box.height + pad * 2,
        ],
        top: box.y,
        bottom: box.y + box.height,
      });
    };

    measure();
    document.fonts?.ready.then(measure);

    return () => {
      alive = false;
    };
  }, [text, fontFamily, fontWeight, letterSpacing, sw, highlightRange]);

  const n = layout?.letters.length ?? 0;
  const drawEnd = duration;
  const fillStart = duration * 0.58;
  const fillDur = duration * 0.85;
  const total = delay + Math.max(0, n - 1) * stagger + fillStart + fillDur;
  const drainDur = duration * 0.9;
  const cycle =
    total + hold + Math.max(0, n - 1) * stagger * 0.5 + drainDur + duration * 0.7 + 0.7;

  const drops = useMemo(() => {
    if (!layout) return [];
    const rand = mulberry32(seed ?? hashString(text));
    const out = [];
    for (const l of layout.letters) {
      const w = l.right - l.left;
      for (let d = 0; d < DROPS; d++) {
        out.push({
          x:
            l.left +
            w * (0.2 + 0.6 * ((d + 0.5) / DROPS)) +
            (rand() - 0.5) * w * 0.15,
          r: FS * (0.035 + rand() * 0.035),
          k: 55 + rand() * 110,
          off: FS * (0.02 + rand() * 0.04),
        });
      }
    }
    return out;
  }, [layout, seed, text]);

  const sim = useRef({
    clock: 0,
    started: false,
    hoverOn: false,
    hoverLetter: 0,
    drain: new Float64Array(0),
    hoverAt: new Float64Array(0),
    surface: new Float64Array(0),
    prevSurface: new Float64Array(0),
    dropY: new Float64Array(0),
    dropV: new Float64Array(0),
    draw: new Float64Array(0),
    level: new Float64Array(0),
  });

  useEffect(() => {
    const s = sim.current;
    s.drain = new Float64Array(n).fill(trigger === "hover" ? 1 : 0);
    s.hoverAt = new Float64Array(n);
    s.surface = new Float64Array(n);
    s.prevSurface = new Float64Array(n);
    s.dropY = new Float64Array(n * DROPS).fill(1e4);
    s.dropV = new Float64Array(n * DROPS);
    s.draw = new Float64Array(n);
    s.level = new Float64Array(n);
  }, [n, trigger]);

  const paint = useCallback(
    (draw, level, t, dt, settleDrops) => {
      if (!layout) return;
      const { letters, top, bottom } = layout;
      const s = sim.current;
      const lo = top - FS * 0.12;
      const hi = bottom + FS * 0.16;
      let anyPartial = false;

      for (let i = 0; i < letters.length; i++) {
        const p = draw[i];
        const stroke = strokeEls.current[i];
        const tip = tipEls.current[i];

        if (stroke) {
          if (p >= 1) {
            stroke.style.strokeDasharray = "none";
            stroke.style.strokeDashoffset = "0";
          } else {
            const L = letters[i].dash;
            stroke.style.strokeDasharray = `${L} ${L}`;
            stroke.style.strokeDashoffset = (L * (1 - p)).toFixed(2);
          }
          stroke.style.opacity = p <= 0 ? "0" : "1";
        }

        if (tip) {
          const along = p * letters[i].dash;
          tip.style.strokeDasharray = `${TIP} ${DASH_MAX * 2}`;
          tip.style.strokeDashoffset = (-(along - TIP)).toFixed(2);
          const vis = p > 0 && p < 1 ? Math.min(1, p * 12, (1 - p) * 6) : 0;
          tip.style.opacity = vis.toFixed(3);
        }

        const lv = clamp01(level[i]);
        if (lv > 0 && lv < 1) anyPartial = true;
        const y = hi + (lo - hi) * lv;
        s.prevSurface[i] = s.surface[i] || y;
        s.surface[i] = y;
        const vel = dt > 0 ? (y - s.prevSurface[i]) / dt : 0;
        const amp =
          Math.min(FS * 0.035, Math.abs(vel) * 0.012) +
          (lv > 0 && lv < 1 ? FS * 0.008 : 0);

        const l = letters[i];
        const x0 = l.left - FS * 0.08;
        const x1 = l.right + FS * 0.08;
        let d = `M${x0.toFixed(1)} ${(hi + FS).toFixed(1)}`;
        for (let k = 0; k <= SAMPLES; k++) {
          const x = x0 + ((x1 - x0) * k) / SAMPLES;
          const wy =
            y +
            amp * Math.sin(x * 0.11 + t * 7 + i * 1.7) +
            amp * 0.5 * Math.sin(x * 0.27 - t * 4.3);
          d += `L${x.toFixed(1)} ${wy.toFixed(1)}`;
        }
        d += `L${x1.toFixed(1)} ${(hi + FS).toFixed(1)}Z`;
        surfaceEls.current[i]?.setAttribute("d", d);

        for (let k = 0; k < DROPS; k++) {
          const di = i * DROPS + k;
          const drop = drops[di];
          const el = dropEls.current[di];
          if (!drop || !el) continue;
          const target = y + drop.off + drop.r;
          if (settleDrops || dt <= 0 || s.dropY[di] > 9e3) {
            s.dropY[di] = target;
            s.dropV[di] = 0;
          } else {
            const steps = 3;
            const h = dt / steps;
            for (let q = 0; q < steps; q++) {
              const a = -drop.k * (s.dropY[di] - target) - 11 * s.dropV[di];
              s.dropV[di] += a * h;
              s.dropY[di] += s.dropV[di] * h;
            }
          }
          el.setAttribute("cy", (s.dropY[di] || target).toFixed(2));
        }
      }

      const g = fillGroupRef.current;
      if (g) {
        const allFull =
          !anyPartial &&
          Array.from({ length: letters.length }, (_, i) => level[i] >= 1).every(
            Boolean
          );
        const dropsSettled = s.dropV.every((v) => Math.abs(v) < 0.5);
        g.setAttribute(
          "mask",
          allFull && dropsSettled ? "none" : `url(#${ids.mask})`
        );
      }
    },
    [layout, drops, ids.mask]
  );

  const timeline = useCallback(
    (t, draw, level) => {
      for (let i = 0; i < n; i++) {
        const s0 = delay + i * stagger;
        draw[i] = drawEase(clamp01((t - s0) / drawEnd));
        level[i] = fillEase(clamp01((t - s0 - fillStart) / fillDur));
      }
    },
    [n, delay, stagger, drawEnd, fillStart, fillDur]
  );

  const frame = useCallback(
    (dt) => {
      const s = sim.current;
      if (!s.started || !layout) return false;
      s.clock += dt;
      const t = s.clock;
      if (s.draw.length !== n) {
        s.draw = new Float64Array(n);
        s.level = new Float64Array(n);
      }
      const { draw, level } = s;
      let busy = true;

      if (trigger === "loop") {
        const c = t % cycle;
        timeline(c, draw, level);
        const drainStart = total + hold;
        const undrawStart = drainStart + Math.max(0, n - 1) * stagger * 0.5 + drainDur;
        for (let i = 0; i < n; i++) {
          const dn = fillEase(
            clamp01((c - drainStart - i * stagger * 0.5) / drainDur)
          );
          level[i] *= 1 - dn;
          if (c >= undrawStart) {
            const u = drawEase(
              clamp01((c - undrawStart - i * stagger * 0.4) / (duration * 0.7))
            );
            draw[i] = 1 - u;
          }
        }
      } else {
        timeline(t, draw, level);
        const hoverMode = trigger === "hover";
        let moving = t < total + 0.1;
        for (let i = 0; i < n; i++) {
          const wantOn = s.hoverOn && t >= s.hoverAt[i];
          const target = hoverMode
            ? wantOn
              ? 0
              : 1
            : wantOn && drainOnHover
              ? 1
              : 0;
          const step =
            dt / (target > s.drain[i] ? duration * 0.85 : duration * 0.6);
          s.drain[i] =
            target > s.drain[i]
              ? Math.min(target, s.drain[i] + step)
              : Math.max(target, s.drain[i] - step);
          if (s.drain[i] !== target) moving = true;
          level[i] *= 1 - fillEase(s.drain[i]);
        }
        for (const v of s.dropV) if (Math.abs(v) > 0.5) moving = true;
        busy = moving || s.hoverOn;
      }

      paint(draw, level, t, dt, false);
      return busy;
    },
    [
      layout,
      trigger,
      cycle,
      timeline,
      total,
      hold,
      n,
      stagger,
      drainDur,
      duration,
      drainOnHover,
      paint,
    ]
  );

  const { wake } = useVisibleLoop(rootRef, frame, {
    enabled: animated && autoplay && !!layout,
  });

  useEffect(() => {
    if (!animated || !layout) return undefined;
    const s = sim.current;
    if (s.started) return undefined;
    if (trigger !== "in-view") {
      s.started = true;
      wake();
      return undefined;
    }

    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      s.started = true;
      wake();
      return undefined;
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          s.started = true;
          io.disconnect();
          wake();
        }
      },
      { threshold: 0.35 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [animated, layout, trigger, wake]);

  useLayoutEffect(() => {
    if (!layout) return;
    const draw = new Float64Array(n);
    const level = new Float64Array(n);
    if (reduced) {
      draw.fill(1);
      level.fill(1);
      paint(draw, level, 0, 0, true);
      return;
    }
    if (frozen) {
      timeline(clamp01(freezeAt ?? 0) * total, draw, level);
      paint(draw, level, 1.3, 0, true);
      return;
    }
    if (!sim.current.started) {
      paint(draw, level, 0, 0, true);
    }
  }, [layout, n, reduced, frozen, freezeAt, total, timeline, paint]);

  useEffect(() => {
    if (!animated || trigger === "loop" || !layout) return undefined;
    if (trigger !== "hover" && !drainOnHover) return undefined;

    const el = rootRef.current;
    if (!el) return undefined;
    const s = sim.current;

    const letterAt = (clientX) => {
      const svg = el.querySelector("svg");
      if (!svg) return 0;
      const r = svg.getBoundingClientRect();
      const ux =
        layout.vb[0] +
        ((clientX - r.left) / Math.max(1, r.width)) * layout.vb[2];
      let best = 0;
      let bestD = Infinity;
      layout.letters.forEach((l, i) => {
        const dd = Math.abs((l.left + l.right) / 2 - ux);
        if (dd < bestD) {
          bestD = dd;
          best = i;
        }
      });
      return best;
    };

    const onEnter = (e) => {
      s.hoverOn = true;
      s.hoverLetter = letterAt(e.clientX);
      for (let i = 0; i < n; i++) {
        s.hoverAt[i] = s.clock + Math.abs(i - s.hoverLetter) * 0.045;
      }
      wake();
    };

    const onLeave = () => {
      s.hoverOn = false;
      wake();
    };

    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [animated, trigger, drainOnHover, layout, n, wake]);

  const vb = layout?.vb;
  const textProps = {
    fontSize: FS,
    style: {
      fontFamily,
      fontWeight,
      letterSpacing: `${letterSpacing}em`,
      fontKerning: "normal",
    },
  };
  const maxWidth = vb ? (vb[2] * fontSize) / FS : undefined;

  const alignClass = styles[`align-${align}`] || styles["align-center"];
  const inlineClass = inline ? styles.inline : "";

  return (
    <div
      ref={rootRef}
      className={`${styles["stroke-draw-root"]} ${alignClass} ${inlineClass} ${className}`}
      role={ariaLabel ? "group" : undefined}
      aria-label={ariaLabel}
    >
      <span className={styles["sr-only"]}>{text}</span>
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox={vb ? vb.map((v) => v.toFixed(2)).join(" ") : "0 -100 900 130"}
        className={styles["stroke-draw-svg"]}
        style={{
          width: inline && maxWidth ? maxWidth : undefined,
          maxWidth: inline ? "100%" : maxWidth,
          aspectRatio: vb ? `${vb[2]} / ${vb[3]}` : undefined,
        }}
      >
        <text ref={measureRef} x={0} y={0} {...textProps} visibility="hidden">
          {text}
        </text>
        {layout && vb ? (
          <>
            <defs>
              <filter
                id={ids.goo}
                filterUnits="userSpaceOnUse"
                x={vb[0]}
                y={vb[1] - FS * 0.3}
                width={vb[2]}
                height={vb[3] + FS * 0.6}
                colorInterpolationFilters="sRGB"
              >
                <feGaussianBlur
                  in="SourceGraphic"
                  stdDeviation={FS * 0.032}
                  result="b"
                />
                <feColorMatrix
                  in="b"
                  type="matrix"
                  values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"
                  result="g"
                />
                <feGaussianBlur in="g" stdDeviation={FS * 0.008} />
              </filter>

              <mask
                id={ids.mask}
                maskUnits="userSpaceOnUse"
                x={vb[0]}
                y={vb[1] - FS * 0.3}
                width={vb[2]}
                height={vb[3] + FS * 0.6}
              >
                <g filter={`url(#${ids.goo})`} fill="#fff">
                  {layout.letters.map((_, i) => (
                    <path
                      key={i}
                      ref={(el) => {
                        surfaceEls.current[i] = el;
                      }}
                    />
                  ))}
                  {drops.map((d, i) => (
                    <circle
                      key={i}
                      ref={(el) => {
                        dropEls.current[i] = el;
                      }}
                      cx={d.x}
                      cy={layout.bottom + FS}
                      r={d.r}
                    />
                  ))}
                </g>
              </mask>

              <filter
                id={ids.glow}
                filterUnits="userSpaceOnUse"
                x={vb[0]}
                y={vb[1]}
                width={vb[2]}
                height={vb[3]}
                colorInterpolationFilters="sRGB"
              >
                <feGaussianBlur
                  in="SourceGraphic"
                  stdDeviation={FS * 0.03}
                  result="halo"
                />
                <feMerge>
                  <feMergeNode in="halo" />
                  <feMergeNode in="halo" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <g ref={fillGroupRef} mask={`url(#${ids.mask})`}>
              {layout.letters.map((l, i) => (
                <text
                  key={i}
                  x={l.x}
                  y={0}
                  fill={l.isHighlight ? highlightColor : fill}
                  {...textProps}
                >
                  {l.ch}
                </text>
              ))}
            </g>

            <g fill="none" strokeWidth={sw} strokeLinejoin="round" strokeLinecap="round">
              {layout.letters.map((l, i) => (
                <text
                  key={i}
                  ref={(el) => {
                    strokeEls.current[i] = el;
                  }}
                  x={l.x}
                  y={0}
                  stroke={l.isHighlight ? highlightColor : ink}
                  {...textProps}
                  style={{ ...textProps.style, opacity: 0 }}
                >
                  {l.ch}
                </text>
              ))}
            </g>

            <g
              fill="none"
              stroke={accent}
              strokeWidth={sw * 2.4}
              strokeLinecap="round"
              filter={animated || frozen ? `url(#${ids.glow})` : undefined}
            >
              {layout.letters.map((l, i) => (
                <text
                  key={i}
                  ref={(el) => {
                    tipEls.current[i] = el;
                  }}
                  x={l.x}
                  y={0}
                  {...textProps}
                  style={{ ...textProps.style, opacity: 0 }}
                >
                  {l.ch}
                </text>
              ))}
            </g>
          </>
        ) : null}
      </svg>
    </div>
  );
}

export default StrokeDrawType;
