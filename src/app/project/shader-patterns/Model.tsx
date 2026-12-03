"use client";

import { patterns } from "./patterns";

export default function Model({ pattern }: { pattern: string }) {
  const { vertexShader, fragmentShader } = patterns[pattern] ?? Object.values(patterns)[0];

  return (
    <mesh>
      <planeGeometry args={[2, 2, 32, 32]} />
      {/* key remounts the material so the new shaders compile on pattern change */}
      <shaderMaterial key={pattern} vertexShader={vertexShader} fragmentShader={fragmentShader} />
    </mesh>
  );
}
