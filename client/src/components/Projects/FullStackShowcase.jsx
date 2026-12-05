// src/components/Projects/FullStackShowcase.jsx
import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import * as THREE from "three";
import gsap from "gsap";
import styles from "./FullStackShowcase.module.css";
import { fullstackProjects } from "./data/fullstackProjects";

const AUTO_SLIDE_MS = 5000;
const PROGRESS_TICK_MS = 50;
const TRANSITION_DURATION_SEC = 2.2;
const TEXT_EXIT_MS = 350;

const SHADER_SETTINGS = {
  globalIntensity: 1.0,
  speedMultiplier: 1.0,
  distortionStrength: 1.0,
  glassRefractionStrength: 1.0,
  glassChromaticAberration: 1.0,
  glassBubbleClarity: 1.0,
  glassEdgeGlow: 1.0,
  glassLiquidFlow: 1.0,
};

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D uTexture1, uTexture2;
  uniform float uProgress;
  uniform vec2 uResolution, uTexture1Size, uTexture2Size;
  uniform float uGlobalIntensity, uSpeedMultiplier, uDistortionStrength;
  uniform float uGlassRefractionStrength, uGlassChromaticAberration, uGlassBubbleClarity, uGlassEdgeGlow, uGlassLiquidFlow;
  varying vec2 vUv;

  vec2 getCoverUV(vec2 uv, vec2 textureSize) {
    vec2 s = uResolution / textureSize;
    float scale = max(s.x, s.y);
    vec2 scaledSize = textureSize * scale;
    vec2 offset = (uResolution - scaledSize) * 0.5;
    return (uv * uResolution - offset) / scaledSize;
  }

  vec4 glassEffect(vec2 uv, float progress) {
    float time = progress * 5.0 * uSpeedMultiplier;
    vec2 uv1 = getCoverUV(uv, uTexture1Size);
    vec2 uv2 = getCoverUV(uv, uTexture2Size);
    float maxR = length(uResolution) * 0.85;
    float br = progress * maxR;
    vec2 p = uv * uResolution;
    vec2 c = uResolution * 0.5;
    float d = length(p - c);
    float nd = d / max(br, 0.001);
    float param = smoothstep(br + 3.0, br - 3.0, d);

    vec4 img;
    if (param > 0.0) {
      float ro = 0.08 * uGlassRefractionStrength * uDistortionStrength * uGlobalIntensity
        * pow(smoothstep(0.3 * uGlassBubbleClarity, 1.0, nd), 1.5);
      vec2 dir = (d > 0.0) ? (p - c) / d : vec2(0.0);
      vec2 distUV = uv2 - dir * ro;
      distUV += vec2(sin(time + nd * 10.0), cos(time * 0.8 + nd * 8.0))
        * 0.015 * uGlassLiquidFlow * uSpeedMultiplier * nd * param;
      float ca = 0.02 * uGlassChromaticAberration * uGlobalIntensity
        * pow(smoothstep(0.3, 1.0, nd), 1.2);

      img = vec4(
        texture2D(uTexture2, distUV + dir * ca * 1.2).r,
        texture2D(uTexture2, distUV + dir * ca * 0.2).g,
        texture2D(uTexture2, distUV - dir * ca * 0.8).b,
        1.0
      );

      if (uGlassEdgeGlow > 0.0) {
        float rim = smoothstep(0.95, 1.0, nd) * (1.0 - smoothstep(1.0, 1.01, nd));
        img.rgb += rim * 0.08 * uGlassEdgeGlow * uGlobalIntensity;
      }
    } else {
      img = texture2D(uTexture2, uv2);
    }

    vec4 oldImg = texture2D(uTexture1, uv1);
    if (progress > 0.95) {
      img = mix(img, texture2D(uTexture2, uv2), (progress - 0.95) / 0.05);
    }
    return mix(oldImg, img, param);
  }

  void main() {
    gl_FragColor = glassEffect(vUv, uProgress);
  }
`;

function animateSlideEntrance(idx, titleEl, descEl, metaEl) {
  if (!titleEl || !descEl) return;
  const children = Array.from(titleEl.children);

  gsap.killTweensOf(children);
  gsap.killTweensOf([descEl, metaEl]);
  gsap.set(children, { clearProps: "all", opacity: 0 });
  gsap.set(descEl, { y: 20, opacity: 0 });
  if (metaEl) gsap.set(metaEl, { y: 16, opacity: 0 });

  switch (idx % 6) {
    case 0: // Stagger Up
      gsap.set(children, { y: 22 });
      gsap.to(children, { y: 0, opacity: 1, duration: 0.8, stagger: 0.03, ease: "power3.out" });
      gsap.to(descEl, { y: 0, opacity: 1, duration: 0.8, delay: 0.2, ease: "power3.out" });
      break;
    case 1: // Stagger Down
      gsap.set(children, { y: -22 });
      gsap.to(children, { y: 0, opacity: 1, duration: 0.8, stagger: 0.03, ease: "back.out(1.7)" });
      gsap.to(descEl, { y: 0, opacity: 1, duration: 0.8, delay: 0.2, ease: "power3.out" });
      break;
    case 2: // Blur Reveal
      gsap.set(children, { filter: "blur(10px)", scale: 1.45, y: 0 });
      gsap.to(children, {
        filter: "blur(0px)",
        scale: 1,
        opacity: 1,
        duration: 0.95,
        stagger: { amount: 0.45, from: "random" },
        ease: "power2.out",
      });
      gsap.to(descEl, { y: 0, opacity: 1, duration: 0.9, delay: 0.25, ease: "power2.out" });
      break;
    case 3: // Scale In
      gsap.set(children, { scale: 0, y: 0 });
      gsap.to(children, { scale: 1, opacity: 1, duration: 0.6, stagger: 0.045, ease: "back.out(1.5)" });
      gsap.to(descEl, { y: 0, opacity: 1, duration: 0.8, delay: 0.2, ease: "power3.out" });
      break;
    case 4: // Rotate X (Flip)
      gsap.set(children, { rotationX: 90, y: 0, transformOrigin: "50% 50%" });
      gsap.to(children, { rotationX: 0, opacity: 1, duration: 0.8, stagger: 0.04, ease: "power2.out" });
      gsap.to(descEl, { y: 0, opacity: 1, duration: 0.8, delay: 0.2, ease: "power2.out" });
      break;
    case 5: // Side Reveal
    default:
      gsap.set(children, { x: 28, y: 0 });
      gsap.to(children, { x: 0, opacity: 1, duration: 0.8, stagger: 0.03, ease: "power3.out" });
      gsap.to(descEl, { y: 0, opacity: 1, duration: 0.8, delay: 0.2, ease: "power3.out" });
      break;
  }

  if (metaEl) {
    gsap.to(metaEl, { y: 0, opacity: 1, duration: 0.75, delay: 0.32, ease: "power3.out" });
  }
}

function FullStackShowcase() {
  const navigate = useNavigate();
  const [activeIndex, setActiveIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [webglReady, setWebglReady] = useState(false);
  const [zoomTarget, setZoomTarget] = useState(null);

  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const titleRef = useRef(null);
  const descRef = useRef(null);
  const metaRef = useRef(null);
  const zoomPortalRef = useRef(null);
  const zoomImageRef = useRef(null);
  const zoomScrimRef = useRef(null);

  const glRef = useRef({
    renderer: null,
    scene: null,
    camera: null,
    material: null,
    geometry: null,
    textures: [],
    texturesLoaded: false,
    rafId: null,
  });

  const activeIndexRef = useRef(0);
  const isTransitioningRef = useRef(false);
  const progressTimerRef = useRef(null);
  const startDelayRef = useRef(null);
  const textSwapTimerRef = useRef(null);
  const isMountedRef = useRef(true);

  const stopAutoSlide = useCallback(() => {
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
    if (startDelayRef.current) {
      clearTimeout(startDelayRef.current);
      startDelayRef.current = null;
    }
  }, []);

  const navigateToSlideRef = useRef(null);

  const startAutoSlide = useCallback(
    (delayMs = 0) => {
      stopAutoSlide();
      if (!isMountedRef.current || document.hidden) return;

      const begin = () => {
        if (!isMountedRef.current || document.hidden) return;
        let currentProgress = 0;
        setProgress(0);
        const step = (100 / AUTO_SLIDE_MS) * PROGRESS_TICK_MS;

        progressTimerRef.current = setInterval(() => {
          if (!isMountedRef.current || document.hidden) {
            stopAutoSlide();
            return;
          }
          currentProgress += step;
          if (currentProgress >= 100) {
            setProgress(100);
            stopAutoSlide();
            const nextIdx = (activeIndexRef.current + 1) % fullstackProjects.length;
            navigateToSlideRef.current?.(nextIdx);
          } else {
            setProgress(currentProgress);
          }
        }, PROGRESS_TICK_MS);
      };

      if (delayMs > 0) {
        startDelayRef.current = setTimeout(begin, delayMs);
      } else {
        begin();
      }
    },
    [stopAutoSlide]
  );

  const navigateToSlide = useCallback(
    (targetIndex) => {
      if (isTransitioningRef.current || targetIndex === activeIndexRef.current) return;

      stopAutoSlide();
      setProgress(0);
      isTransitioningRef.current = true;

      const prevIndex = activeIndexRef.current;
      activeIndexRef.current = targetIndex;

      // Animate current text out
      if (titleRef.current) {
        gsap.to(titleRef.current.children, {
          y: -18,
          opacity: 0,
          duration: 0.35,
          stagger: 0.015,
          ease: "power2.in",
        });
      }
      if (descRef.current) {
        gsap.to(descRef.current, { y: -10, opacity: 0, duration: 0.3, ease: "power2.in" });
      }
      if (metaRef.current) {
        gsap.to(metaRef.current, { y: -8, opacity: 0, duration: 0.28, ease: "power2.in" });
      }

      if (textSwapTimerRef.current) clearTimeout(textSwapTimerRef.current);
      textSwapTimerRef.current = setTimeout(() => {
        if (!isMountedRef.current) return;
        setActiveIndex(targetIndex);
      }, TEXT_EXIT_MS);

      const { material, textures, texturesLoaded } = glRef.current;
      const currentTex = textures[prevIndex];
      const targetTex = textures[targetIndex];

      if (texturesLoaded && material && currentTex && targetTex) {
        material.uniforms.uTexture1.value = currentTex;
        material.uniforms.uTexture2.value = targetTex;
        material.uniforms.uTexture1Size.value.copy(currentTex.userData.size);
        material.uniforms.uTexture2Size.value.copy(targetTex.userData.size);

        gsap.killTweensOf(material.uniforms.uProgress);
        gsap.fromTo(
          material.uniforms.uProgress,
          { value: 0 },
          {
            value: 1,
            duration: TRANSITION_DURATION_SEC,
            ease: "power2.inOut",
            onComplete: () => {
              if (!isMountedRef.current) return;
              material.uniforms.uProgress.value = 0;
              material.uniforms.uTexture1.value = targetTex;
              material.uniforms.uTexture1Size.value.copy(targetTex.userData.size);
              isTransitioningRef.current = false;
              startAutoSlide(150);
            },
          }
        );
      } else {
        setTimeout(() => {
          if (!isMountedRef.current) return;
          isTransitioningRef.current = false;
          startAutoSlide(150);
        }, TEXT_EXIT_MS + 300);
      }
    },
    [startAutoSlide, stopAutoSlide]
  );

  useEffect(() => {
    navigateToSlideRef.current = navigateToSlide;
  }, [navigateToSlide]);

  // Run GSAP entrance animation whenever activeIndex updates
  useEffect(() => {
    animateSlideEntrance(activeIndex, titleRef.current, descRef.current, metaRef.current);
  }, [activeIndex]);

  // Initialize WebGL renderer, shader, textures, resize observer, and lifecycle
  useEffect(() => {
    isMountedRef.current = true;
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const state = glRef.current;

    if (!container || !canvas) return undefined;

    let renderer;
    let resizeObserver;
    let disposed = false;

    const getSize = () => ({
      width: Math.max(container.clientWidth, 1),
      height: Math.max(container.clientHeight, 1),
    });

    try {
      const { width, height } = getSize();
      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        alpha: false,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);

      const material = new THREE.ShaderMaterial({
        uniforms: {
          uTexture1: { value: null },
          uTexture2: { value: null },
          uProgress: { value: 0 },
          uResolution: { value: new THREE.Vector2(width, height) },
          uTexture1Size: { value: new THREE.Vector2(1, 1) },
          uTexture2Size: { value: new THREE.Vector2(1, 1) },
          uGlobalIntensity: { value: SHADER_SETTINGS.globalIntensity },
          uSpeedMultiplier: { value: SHADER_SETTINGS.speedMultiplier },
          uDistortionStrength: { value: SHADER_SETTINGS.distortionStrength },
          uGlassRefractionStrength: { value: SHADER_SETTINGS.glassRefractionStrength },
          uGlassChromaticAberration: { value: SHADER_SETTINGS.glassChromaticAberration },
          uGlassBubbleClarity: { value: SHADER_SETTINGS.glassBubbleClarity },
          uGlassEdgeGlow: { value: SHADER_SETTINGS.glassEdgeGlow },
          uGlassLiquidFlow: { value: SHADER_SETTINGS.glassLiquidFlow },
        },
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
      });

      const geometry = new THREE.PlaneGeometry(2, 2);
      scene.add(new THREE.Mesh(geometry, material));

      state.renderer = renderer;
      state.scene = scene;
      state.camera = camera;
      state.material = material;
      state.geometry = geometry;
      state.textures = [];
      state.texturesLoaded = false;

      const loader = new THREE.TextureLoader();
      const loadTexture = (src) =>
        new Promise((resolve, reject) => {
          loader.load(
            src,
            (tex) => {
              tex.minFilter = THREE.LinearFilter;
              tex.magFilter = THREE.LinearFilter;
              tex.generateMipmaps = false;
              tex.userData = {
                size: new THREE.Vector2(
                  tex.image?.naturalWidth || tex.image?.width || 1920,
                  tex.image?.naturalHeight || tex.image?.height || 1080
                ),
              };
              resolve(tex);
            },
            undefined,
            reject
          );
        });

      Promise.all(
        fullstackProjects.map((project) =>
          loadTexture(project.image).catch(() => null)
        )
      ).then((loaded) => {
        if (disposed) {
          loaded.forEach((t) => t?.dispose());
          return;
        }
        state.textures = loaded;
        const firstValid = loaded.find(Boolean);
        if (loaded.every(Boolean) && loaded.length >= 2) {
          const initialIdx = activeIndexRef.current;
          const nextIdx = (initialIdx + 1) % loaded.length;
          material.uniforms.uTexture1.value = loaded[initialIdx];
          material.uniforms.uTexture2.value = loaded[nextIdx];
          material.uniforms.uTexture1Size.value.copy(loaded[initialIdx].userData.size);
          material.uniforms.uTexture2Size.value.copy(loaded[nextIdx].userData.size);
          state.texturesLoaded = true;
          setWebglReady(true);
        } else if (firstValid) {
          material.uniforms.uTexture1.value = firstValid;
          material.uniforms.uTexture2.value = firstValid;
          material.uniforms.uTexture1Size.value.copy(firstValid.userData.size);
          material.uniforms.uTexture2Size.value.copy(firstValid.userData.size);
        }
        startAutoSlide(500);
      });

      const handleResize = () => {
        if (disposed || !state.renderer || !state.material) return;
        const next = getSize();
        state.renderer.setSize(next.width, next.height, false);
        state.material.uniforms.uResolution.value.set(next.width, next.height);
      };

      if (typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(handleResize);
        resizeObserver.observe(container);
      }
      window.addEventListener("resize", handleResize);

      const renderLoop = () => {
        if (disposed) return;
        state.rafId = requestAnimationFrame(renderLoop);
        renderer.render(scene, camera);
      };
      renderLoop();

      const handleVisibility = () => {
        if (document.hidden) {
          stopAutoSlide();
        } else if (!isTransitioningRef.current) {
          startAutoSlide(200);
        }
      };
      document.addEventListener("visibilitychange", handleVisibility);

      return () => {
        disposed = true;
        isMountedRef.current = false;
        stopAutoSlide();
        if (textSwapTimerRef.current) clearTimeout(textSwapTimerRef.current);
        if (state.rafId) cancelAnimationFrame(state.rafId);
        resizeObserver?.disconnect();
        window.removeEventListener("resize", handleResize);
        document.removeEventListener("visibilitychange", handleVisibility);
        gsap.killTweensOf(material.uniforms.uProgress);
        state.textures.forEach((t) => t?.dispose());
        geometry.dispose();
        material.dispose();
        renderer.dispose();
      };
    } catch {
      // Fallback gracefully to <img> backdrop if WebGL context is unavailable
      startAutoSlide(500);
      return () => {
        disposed = true;
        isMountedRef.current = false;
        stopAutoSlide();
        if (textSwapTimerRef.current) clearTimeout(textSwapTimerRef.current);
      };
    }
  }, [startAutoSlide, stopAutoSlide]);

  const activeProject = fullstackProjects[activeIndex];
  const totalLabel = String(fullstackProjects.length).padStart(2, "0");

  const handleStep = (delta) => {
    const next =
      (activeIndexRef.current + delta + fullstackProjects.length) %
      fullstackProjects.length;
    navigateToSlide(next);
  };

  const handleKeyDown = (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      handleStep(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      handleStep(-1);
    }
  };

  const openProject = (project) => {
    if (zoomTarget) return;
    stopAutoSlide();
    isTransitioningRef.current = true;

    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) {
      navigate(`/projects/${project.slug}`, { state: { fromShowcase: true } });
      return;
    }

    setZoomTarget({
      project,
      rect: {
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      },
    });
  };

  // Zoom-in portal transition into ProjectDetail
  useEffect(() => {
    if (!zoomTarget || !zoomPortalRef.current) return undefined;

    const { project, rect } = zoomTarget;
    const tl = gsap.timeline({
      onComplete: () => {
        navigate(`/projects/${project.slug}`, { state: { fromShowcase: true } });
      },
    });

    tl.fromTo(
      zoomPortalRef.current,
      {
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      },
      {
        top: 0,
        left: 0,
        width: window.innerWidth,
        height: window.innerHeight,
        duration: 0.46,
        ease: "power3.inOut",
      },
      0
    );

    if (zoomImageRef.current) {
      tl.fromTo(
        zoomImageRef.current,
        { scale: 1 },
        { scale: 1.08, duration: 0.46, ease: "power3.inOut" },
        0
      );
    }

    if (zoomScrimRef.current) {
      tl.fromTo(
        zoomScrimRef.current,
        { opacity: 0.7 },
        { opacity: 1, duration: 0.36, ease: "power2.out" },
        0.08
      );
    }

    return () => {
      tl.kill();
    };
  }, [zoomTarget, navigate]);

  return (
    <section
      id="fullstackShowcase"
      ref={containerRef}
      className={`${styles.sliderWrapper} ${webglReady ? styles.loaded : ""}`}
      aria-label="Featured Full Stack Projects"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      {/* Fallback image layer while WebGL initializes or if WebGL is unavailable */}
      <img
        src={activeProject.image}
        alt={`${activeProject.title} preview`}
        className={`${styles.fallbackImage} ${webglReady ? styles.hidden : ""}`}
      />

      {/* WebGL Shader Canvas */}
      <canvas ref={canvasRef} className={styles.webglCanvas} aria-hidden="true" />

      {/* Subtle cinematic vignette for contrast */}
      <div className={styles.scrim} aria-hidden="true" />

      {/* Top Editorial Header */}
      <header className={styles.topBar}>
        <span className={styles.eyebrow}>FULL STACK WORK</span>
        {/* <span className={styles.roleMeta}>
          {activeProject.role} &middot; {activeProject.year}
        </span> */}
      </header>

      {/* Left / Right Slide Numbers + Prev/Next Controls */}
      <button
        type="button"
        className={`${styles.edgeCounter} ${styles.edgeLeft}`}
        onClick={() => handleStep(-1)}
        aria-label="Previous full stack project"
      >
        <span className={styles.edgeArrow} aria-hidden="true">&lsaquo;</span>
        <span>{activeProject.index}</span>
      </button>

      <button
        type="button"
        className={`${styles.edgeCounter} ${styles.edgeRight}`}
        onClick={() => handleStep(1)}
        aria-label="Next full stack project"
      >
        <span>{totalLabel}</span>
        <span className={styles.edgeArrow} aria-hidden="true">&rsaquo;</span>
      </button>

      {/* Centered Editorial Content */}
      <div className={styles.slideContent}>
        <span className={styles.projectSubtitle}>{activeProject.subtitle}</span>

        <h1 ref={titleRef} className={styles.slideTitle} aria-label={activeProject.title}>
          {activeProject.title.split("").map((char, idx) => (
            <span key={`${activeProject.slug}-${idx}`} className={styles.char}>
              {char === " " ? "\u00A0" : char}
            </span>
          ))}
        </h1>

        <p ref={descRef} className={styles.slideDescription}>
          {activeProject.tagline}
        </p>

        <div ref={metaRef} className={styles.metaBlock}>
          <ul className={styles.stackList} aria-label="Tech stack">
            {activeProject.stack.slice(0, 5).map((tech) => (
              <li key={tech}>{tech}</li>
            ))}
          </ul>

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.ctaButton}
              onClick={() => openProject(activeProject)}
            >
              <span>Explore Build</span>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M5 12h14M13 6l6 6-6 6"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            {activeProject.links?.live && (
              <a
                href={activeProject.links.live}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.codeLink}
              >
                <span>Live</span>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M7 17L17 7M9 7h8v8"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
            )}

            {activeProject.links?.code && (
              <a
                href={activeProject.links.code}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.codeLink}
              >
                Source
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Interactive Slide Navigation */}
      <nav className={styles.slidesNavigation} aria-label="Full stack project slides">
        {fullstackProjects.map((project, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={project.slug}
              type="button"
              className={`${styles.slideNavItem} ${isActive ? styles.active : ""}`}
              onClick={(e) => {
                e.stopPropagation();
                navigateToSlide(idx);
              }}
              aria-current={isActive ? "true" : undefined}
            >
              <span className={styles.slideProgressLine}>
                <span
                  className={styles.slideProgressFill}
                  style={{ width: isActive ? `${progress}%` : "0%" }}
                />
              </span>
              <span className={styles.slideNavLabel}>
                <span className={styles.slideNavIndex}>{project.index}</span>
                <span className={styles.slideNavTitle}>{project.title}</span>
              </span>
            </button>
          );
        })}
      </nav>

      {zoomTarget &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={zoomPortalRef}
            className={styles.zoomPortal}
            aria-hidden="true"
          >
            <img
              ref={zoomImageRef}
              src={zoomTarget.project.image}
              alt=""
              className={styles.zoomPortalImage}
            />
            <div ref={zoomScrimRef} className={styles.zoomPortalScrim} />
            <div className={styles.zoomPortalTitleWrap}>
              <span className={styles.projectSubtitle}>
                {zoomTarget.project.subtitle}
              </span>
              <h2 className={styles.zoomPortalTitle}>
                {zoomTarget.project.title}
              </h2>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}

export default FullStackShowcase;
