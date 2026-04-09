"use client";

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { FlagProps } from "./FlagControls";
// import vertexShader from "./vertex.glsl";
// import fragmentShader from "./fragment.glsl";

const fragmentShader = `
// For RawShaderMaterial we must declare precision and varyings/uniforms
// precision mediump float;

// uniform vec3 uColor;
// varying vec2 vUv;

// void main() {
//   float light = 0.7 + 0.3 * vUv.x;
//   gl_FragColor = vec4(uColor * light, 1.0);
// }

uniform mat4 projectionMatrix;
uniform mat4 modelViewMatrix;

attribute vec3 position;

void main()
{
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const vertexShader = `
// For RawShaderMaterial we must declare attributes/uniforms/varyings
// attribute vec3 position;
// attribute vec2 uv;
// uniform mat4 modelViewMatrix;
// uniform mat4 projectionMatrix;

// uniform float uTime;
// uniform float uAmplitude;
// uniform float uFrequency;
// varying vec2 vUv;

// void main() {
  // vUv = uv;
  // vec3 pos = position;
  // // Wave stronger at the free (right) edge
  // pos.z += sin(pos.x * uFrequency + uTime) * uAmplitude * uv.x;
  // gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
// }

uniform mat4 projectionMatrix;
uniform mat4 viewMatrix;
uniform mat4 modelMatrix;

attribute vec3 position;

void main()
{
    vec4 modelPosition = modelMatrix * vec4(position, 1.0);
    vec4 viewPosition = viewMatrix * modelPosition;
    vec4 projectedPosition = projectionMatrix * viewPosition;
    
    gl_Position = projectedPosition;
}
`;

export default function Model({ flagProps }: { flagProps: FlagProps }) {
  // const materialRef = useRef<THREE.ShaderMaterial>(null);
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
        {/* <shaderMaterial
          ref={materialRef}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          uniforms={uniforms}
          side={THREE.DoubleSide}
        /> */}
        <rawShaderMaterial
          ref={materialRef}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          uniforms={uniforms}
          side={THREE.DoubleSide}
          wireframe
        />
      </mesh>

      <OrbitControls enableDamping dampingFactor={0.08} />
    </group>
  );
}
