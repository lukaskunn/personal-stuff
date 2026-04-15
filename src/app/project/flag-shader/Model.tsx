"use client";

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { FlagProps } from "./FlagControls";

const vertexShader = /* glsl */ `
  // For RawShaderMaterial we must declare attributes/uniforms/varyings
  attribute vec3 position;
  attribute vec2 uv;
  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;
  uniform float uTime;
  uniform float uAmplitude;
  uniform float uFrequency;
  uniform float uNoiseScale;
  uniform float uRandomness;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    // Horizontal wave (along x) — stronger at free (right) edge
    float ampX = uAmplitude;
    // Add a little randomness per-vertex using a cheap hash-based noise
    float rand = fract(sin(dot(position.xy ,vec2(12.9898,78.233))) * 43758.5453);
    float noise = mix(0.0, 1.0, rand);
    ampX *= 1.0 + (noise - 0.5) * uRandomness;
    pos.z += sin(pos.x * uFrequency + uTime) * ampX * uv.x;

    // Vertical wave (along y) to give fluttering height variation
    float ampY = uAmplitude * 0.6;
    ampY *= 1.0 + (noise - 0.5) * (uRandomness * 0.6);
    pos.z += sin(pos.y * (uFrequency * 0.7) + uTime * 1.2) * ampY * (0.5 + 0.5 * uv.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  // For RawShaderMaterial we must declare precision and varyings/uniforms
  precision mediump float;
  varying vec2 vUv;
  uniform vec3 uColor;

  void main() {
    float light = 0.7 + 0.3 * vUv.x;
    gl_FragColor = vec4(uColor * light, 1.0);
  }
`;

export default function Model({ flagProps }: { flagProps: FlagProps }) {
  // Use RawShaderMaterial to avoid automatic shader chunks injection
  // (we want full control over the GLSL here). Previously used
  // `THREE.ShaderMaterial`.
  const materialRef = useRef<THREE.RawShaderMaterial>(null);

  const uniforms = React.useMemo(() => ({
    uTime: { value: 0 },
    uAmplitude: { value: flagProps.waveAmplitude },
    uFrequency: { value: flagProps.waveFrequency },
    uColor: { value: new THREE.Color(flagProps.color) },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);

  useFrame(({ clock }) => {
    if (!materialRef.current) return;
    materialRef.current.uniforms.uTime.value = clock.getElapsedTime() * flagProps.waveSpeed;
    materialRef.current.uniforms.uAmplitude.value = flagProps.waveAmplitude;
    materialRef.current.uniforms.uFrequency.value = flagProps.waveFrequency;
    materialRef.current.uniforms.uColor.value.set(flagProps.color);
  });

  return (
    <group>
      {/* Pole */}
      <mesh position={[-2.05, 0, 0]}>
        {/* <cylinderGeometry args={[0.05, 0.05, 5, 16]} /> */}
        <meshStandardMaterial color="#888888" metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Flag cloth — high-segment plane for smooth deformation */}
      <mesh position={[0, 0.5, 0]}>
        <planeGeometry args={[4, 2.5, 64, 32]} />
        {/* Switched from <shaderMaterial> to <rawShaderMaterial> so the
            shaders are used without the automatic injection of common
            GLSL chunks; keeps full control over the shader code. */}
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
