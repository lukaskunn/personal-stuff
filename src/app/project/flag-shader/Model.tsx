"use client";

import { useRef } from "react";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";

const vertexShader = /* glsl */ `
  uniform mat4 projectionMatrix;
  uniform mat4 modelViewMatrix;

  attribute vec3 position;

  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position.x += 2.0;
    gl_Position.y += 0.5;
  }
`;

const fragmentShader = /* glsl */ `
  precision mediump float;

  void main() {
    gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0); // red
  }
`;

export default function Model() {
  const materialRef = useRef<THREE.RawShaderMaterial>(null);

  return (
    <group>
      <mesh>
        <planeGeometry args={[3, 3]} />
        <rawShaderMaterial
          ref={materialRef}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          side={THREE.DoubleSide}
        />
      </mesh>

      <OrbitControls enableDamping dampingFactor={0.08} />
    </group>
  );
}
