// src/components/Hero/Avatar3d.jsx
import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  useGLTF,
  OrbitControls,
  ContactShadows,
  Html,
} from "@react-three/drei";
import styles from "./Avatar3d.module.css";

// Loading fallback component
const LoaderFallback = () => (
  <Html center>
    <div className={styles.loader}>
      <div className={styles.spinner}></div>
      <p>Loading 3D Avatar...</p>
    </div>
  </Html>
);

// Custom controls for 45-degree oscillation
const OscillatingControls = ({ enableZoom = true, active = true }) => {
  const controlsRef = useRef(null);
  const directionRef = useRef(1);
  const baseSpeed = 1.2;

  useFrame(() => {
    const controls = controlsRef.current;
    if (!controls || !active) return;

    const angle = controls.getAzimuthalAngle();
    // Stay strictly inside OrbitControls' ±45° clamp so atan2 rounding never traps it
    const limit = Math.PI / 4 - 0.015;

    if (angle >= limit) {
      directionRef.current = -1;
    } else if (angle <= -limit) {
      directionRef.current = 1;
    }

    controls.autoRotateSpeed = directionRef.current * baseSpeed;
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableZoom={enableZoom}
      zoomSpeed={0.8}
      enablePan={false}
      autoRotate={active}
      minPolarAngle={Math.PI / 3}
      maxPolarAngle={Math.PI / 1.8}
      minAzimuthAngle={-Math.PI / 4}
      maxAzimuthAngle={Math.PI / 4}
      minDistance={3}
      maxDistance={7}
      enableDamping={true}
      dampingFactor={0.05}
    />
  );
};

// Default scale for the 3D model (adjust here, e.g. 0.5, 0.8, 1.2)
const DEFAULT_SCALE = 1.5;

// The actual 3D Model component
const Model = ({ isDark, scale = DEFAULT_SCALE, position = [0, 0, 0], onReady }) => {
  const { scene } = useGLTF("/avatar/output.glb");
  const { invalidate } = useThree();

  // Clone scene once per loaded GLTF to avoid mutations and re-render churn
  const clonedScene = useMemo(() => scene.clone(), [scene]);

  useEffect(() => {
    onReady?.();
    invalidate();
  }, [onReady, clonedScene, invalidate]);

  useEffect(() => {
    invalidate();
  }, [isDark, invalidate]);

  return (
    <primitive
      object={clonedScene}
      scale={scale}
      position={position}
      rotation={[-0.05, 0, 0]}
    />
  );
};

// Main Avatar3D component
const Avatar3D = ({
  active = true,
  onCanvasReady,
  onModelReady,
  showShadows = true,
  enableZoom = true,
  cameraPosition = [0, 0, 5],
  cameraFov = 45,
  scale = DEFAULT_SCALE,
  modelScale,
  modelPosition = [0, 0.3, 0],
  showLoader = true,
}) => {
  const resolvedScale = modelScale ?? scale;
  const [isDark, setIsDark] = useState(false);

  // Listen for theme changes
  useEffect(() => {
    const checkTheme = () => {
      setIsDark(document.body.classList.contains("dark"));
    };

    const observer = new MutationObserver(checkTheme);
    observer.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    checkTheme();

    return () => observer.disconnect();
  }, []);

  return (
    <div className={styles["avatar-container"]}>
      <Canvas
        frameloop={active ? "always" : "demand"}
        camera={{ position: cameraPosition, fov: cameraFov }}
        className={styles.canvas}
        dpr={[1, 1.5]}
        gl={{
          preserveDrawingBuffer: true,
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        }}
        onCreated={({ gl }) => {
          onCanvasReady?.(gl.domElement);
        }}
      >
        {/* Lightweight studio 3-point lighting (replaces heavy HDR cubemap Environment) */}
        <ambientLight intensity={isDark ? 1.15 : 0.9} />
        <hemisphereLight
          skyColor={isDark ? "#b8c6ff" : "#ffffff"}
          groundColor={isDark ? "#1a1a2e" : "#dcdcc8"}
          intensity={isDark ? 0.9 : 0.75}
        />
        <directionalLight position={[6, 8, 6]} intensity={isDark ? 2.1 : 1.4} />
        <directionalLight
          position={[-5, 4, 4]}
          intensity={isDark ? 1.0 : 0.65}
          color="#9b59b6"
        />
        <pointLight position={[0, 3, 2]} intensity={isDark ? 1.1 : 0.7} />

        <Suspense fallback={showLoader ? <LoaderFallback /> : null}>
          <Model
            isDark={isDark}
            scale={resolvedScale}
            position={modelPosition}
            onReady={onModelReady}
          />

          {showShadows && (
            <ContactShadows
              position={[0, -2, 0]}
              opacity={isDark ? 0.8 : 0.6}
              scale={8}
              blur={2.2}
              far={4}
              frames={1}
              resolution={128}
              color={isDark ? "#000000" : "#888888"}
            />
          )}
        </Suspense>

        <OscillatingControls enableZoom={enableZoom} active={active} />
      </Canvas>
    </div>
  );
};

// Preload the correct optimized model
useGLTF.preload("/avatar/output.glb");

export default Avatar3D;
