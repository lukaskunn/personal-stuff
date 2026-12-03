"use client";

import { Canvas } from "@react-three/fiber";
import { Environment } from "@react-three/drei";
import Model from "./Model";

export type FlagProps = {
  waveSpeed: number;
  waveAmplitude: number;
  waveFrequency: number;
};

export default function Scene({ flagProps }: { flagProps: FlagProps }) {
// export default function Scene() {
  return (
    <Canvas style={{ background: "#1a1a2e", zIndex: 1 }} camera={{ position: [0, 0, 6], fov: 50 }}>
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 5, 5]} intensity={1.5} />
      <Environment preset="city" />
      {/* <Model /> */}
      <Model flagProps={flagProps} />
    </Canvas>
  );
}
