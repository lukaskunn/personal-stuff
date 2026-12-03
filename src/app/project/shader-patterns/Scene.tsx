"use client";

import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import Model from "./Model";

export default function Scene({ pattern }: { pattern: string }) {
  return (
    <Canvas style={{ background: "#1a1a2e", zIndex: 1 }} camera={{ position: [0, 0, 3], fov: 50 }}>
      <Model pattern={pattern} />
      <OrbitControls enableDamping />
    </Canvas>
  );
}
