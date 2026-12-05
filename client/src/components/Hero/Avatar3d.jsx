// src/components/Hero/Avatar3d.jsx
import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  useGLTF,
  OrbitControls,
  ContactShadows,
  Environment,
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
const OscillatingControls = ({ enableZoom = true }) => {
  const controlsRef = useRef(null);
  const directionRef = useRef(1);
  const baseSpeed = 1.2;

  useFrame(() => {
    const controls = controlsRef.current;
    if (!controls) return;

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
      autoRotate={true}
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

  // Clone scene once per loaded GLTF to avoid mutations and re-render churn
  const clonedScene = useMemo(() => scene.clone(), [scene]);

  useEffect(() => {
    onReady?.();
  }, [onReady, clonedScene]);

  useEffect(() => {
    clonedScene.traverse((child) => {
      if (child.isMesh && child.material && isDark) {
        // Optional material adjustments for dark mode
      }
    });
  }, [isDark, clonedScene]);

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
  onCanvasReady,
  onModelReady,
  showShadows = true,
  enableZoom = true,
  cameraPosition = [0, 0, 5],
  cameraFov = 45,
  scale = DEFAULT_SCALE,
  modelScale,
  modelPosition = [0, .3, 0],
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
        camera={{ position: cameraPosition, fov: cameraFov }}
        className={styles.canvas}
        dpr={[1, 2]}
        gl={{
          preserveDrawingBuffer: true,
          alpha: true,
          antialias: true,
        }}
        onCreated={({ gl }) => {
          onCanvasReady?.(gl.domElement);
        }}
      >
        <ambientLight intensity={isDark ? 1.5 : 0.8} />
        <directionalLight position={[10, 10, 5]} intensity={isDark ? 2.5 : 1.2} />
        <directionalLight
          position={[-5, 5, 5]}
          intensity={isDark ? 1.0 : 0.5}
          color="#9b59b6"
        />
        <pointLight position={[0, 3, 2]} intensity={isDark ? 1.5 : 0.8} />

        <Environment preset={isDark ? "night" : "city"} />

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
              blur={2.5}
              far={4}
              resolution={256}
              color={isDark ? "#000000" : "#888888"}
            />
          )}
        </Suspense>

        <OscillatingControls enableZoom={enableZoom} />
      </Canvas>
    </div>
  );
};

// Preload the correct optimized model
useGLTF.preload("/avatar/output.glb");

export default Avatar3D;
