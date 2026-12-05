// src/components/Hero/Avatar3D.jsx
import React, { Suspense, useEffect, useState, useRef } from "react";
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
const OscillatingControls = () => {
  const controlsRef = useRef(null);
  const baseSpeed = 1.2;

  useFrame(() => {
    if (controlsRef.current) {
      const angle = controlsRef.current.getAzimuthalAngle();
      const limit = Math.PI / 4; // 45 degrees in radians

      // Bounce left/right when hitting the limits
      if (angle >= limit) {
        controlsRef.current.autoRotateSpeed = -Math.abs(baseSpeed);
      } else if (angle <= -limit) {
        controlsRef.current.autoRotateSpeed = Math.abs(baseSpeed);
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableZoom={true}
      zoomSpeed={0.8}
      enablePan={false}
      autoRotate={true}
      autoRotateSpeed={baseSpeed}
      minPolarAngle={Math.PI / 3}
      maxPolarAngle={Math.PI / 1.8}
      minAzimuthAngle={-Math.PI / 4} // Prevents user dragging past -45deg
      maxAzimuthAngle={Math.PI / 4}  // Prevents user dragging past +45deg
      minDistance={3}
      maxDistance={7}
      enableDamping={true}
      dampingFactor={0.05}
    />
  );
};

// The actual 3D Model component
const Model = ({ isDark }) => {
  const { scene } = useGLTF("/avatar/output.glb");

  // Clone scene to avoid mutations
  const clonedScene = scene.clone();

  // Adjust material colors based on theme
  useEffect(() => {
    clonedScene.traverse((child) => {
      if (child.isMesh && child.material) {
        if (isDark) {
          // Optional: Adjust specific material properties for dark mode here
        }
      }
    });
  }, [isDark, clonedScene]);

  return (
    <primitive
      object={clonedScene}
      scale={1.8}
      position={[0, 0, 0]}
      rotation={[-0.05, 0, 0]}
    />
  );
};

// Main Avatar3D component
const Avatar3D = () => {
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
        camera={{ position: [0, 0, 5], fov: 45 }}
        className={styles.canvas}
        dpr={[1, 2]} // Responsive pixel ratio
      >
        {/* Lighting - Boosted intensities when in dark mode */}
        <ambientLight intensity={isDark ? 1.5 : 0.8} />
        <directionalLight 
          position={[10, 10, 5]} 
          intensity={isDark ? 2.5 : 1.2} 
        />
        <directionalLight
          position={[-5, 5, 5]}
          intensity={isDark ? 1.0 : 0.5}
          color="#9b59b6"
        />
        <pointLight 
          position={[0, 3, 2]} 
          intensity={isDark ? 1.5 : 0.8} 
        />

        {/* Environment lighting based on theme */}
        <Environment preset={isDark ? "night" : "city"} />

        <Suspense fallback={<LoaderFallback />}>
          <Model isDark={isDark} />

          {/* Dynamic contact shadow */}
          <ContactShadows
            position={[0, -2, 0]}
            opacity={isDark ? 0.8 : 0.6} // Make shadow slightly darker in dark mode
            scale={8}
            blur={2.5}
            far={4}
            resolution={256}
            color={isDark ? "#000000" : "#888888"}
          />
        </Suspense>

        {/* Oscillating Orbit Controls */}
        <OscillatingControls />
      </Canvas>
    </div>
  );
};

// Preload the correct optimized model
useGLTF.preload("/avatar/output.glb");

export default Avatar3D;