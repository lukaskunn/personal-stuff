"use client";

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { FlagProps } from "./FlagControls";
import vertexShader from "./vertex.glsl";
import fragmentShader from "./fragment.glsl";

export default function Model({ flagProps }: { flagProps: FlagProps }) {
  // Use RawShaderMaterial to avoid automatic shader chunks injection
  // (we want full control over the GLSL here). Previously used
  // `THREE.ShaderMaterial`.
  const materialRef = useRef<THREE.RawShaderMaterial>(null);

  const uniforms = React.useMemo(() => ({
    uTime: { value: 0 },
    uAmplitude: { value: flagProps.waveAmplitude },
    uFrequency: { value: flagProps.waveFrequency },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);

  useFrame(({ clock }) => {
    if (!materialRef.current) return;
    materialRef.current.uniforms.uTime.value = clock.getElapsedTime() * flagProps.waveSpeed;
    materialRef.current.uniforms.uAmplitude.value = flagProps.waveAmplitude;
    materialRef.current.uniforms.uFrequency.value = flagProps.waveFrequency;
  });

  return (
    <group>
      <mesh position={[-2.05, 0.5, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 3.5, 16]} />
        <meshStandardMaterial color="#888888" metalness={0.8} roughness={0.2} />
      </mesh>

      <mesh position={[0, 0.5, 0]}>
        <planeGeometry args={[4, 2.5, 64, 32]} />
        <rawShaderMaterial
          ref={materialRef}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          uniforms={uniforms}
          side={THREE.DoubleSide}
        />
      </mesh>

      <OrbitControls enableDamping dampingFactor={0.08} />
    </group>
  );
}
