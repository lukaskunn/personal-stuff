"use client";
import React from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { MOUSE, Vector3 } from "three";
import Model from "./Model";
import { type BasketballProps } from "./BasketballPageClient";

const CAM: [number, number, number] = [12.5, 11.75, -20];
const TARGET: [number, number, number] = [0, 3, 0];
// Lock the polar angle to the camera's starting one so only horizontal orbit is allowed.
const POLAR = Math.acos((CAM[1] - TARGET[1]) / Math.hypot(CAM[0] - TARGET[0], CAM[1] - TARGET[1], CAM[2] - TARGET[2]));

// Mouse wheel spins the camera around the target (horizontal only).
const WheelRotate = () => {
  const { gl, camera } = useThree();
  React.useEffect(() => {
    const el = gl.domElement;
    const target = new Vector3(...TARGET);
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camera.position.sub(target).applyAxisAngle(new Vector3(0, 1, 0), e.deltaY * 0.003).add(target);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [gl, camera]);
  return null;
};

const Scene = ({ gameProps, resetSignal }: { gameProps: BasketballProps; resetSignal: number }) => (
  <Canvas shadows camera={{ position: CAM, fov: 50 }} style={{ background: "#9fd8f5" }}>
    <hemisphereLight args={["#ffffff", "#7a9a5a", 1.2]} />
    <directionalLight
      position={[-5, 10, -5]}
      intensity={1.5}
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-camera-left={-10}
      shadow-camera-right={10}
      shadow-camera-top={10}
      shadow-camera-bottom={-10}
      shadow-camera-near={1}
      shadow-camera-far={40}
      shadow-bias={-0.0005}
      shadow-normalBias={0.02}
    />
    <Model gameProps={gameProps} resetSignal={resetSignal} />
    <WheelRotate />
    {/* Left/right buttons are reserved for the game; middle-drag also rotates. */}
    <OrbitControls
      target={TARGET}
      enablePan={false}
      enableZoom={false}
      minPolarAngle={POLAR}
      maxPolarAngle={POLAR}
      mouseButtons={{ MIDDLE: MOUSE.ROTATE }}
    />
  </Canvas>
);

export default Scene;
