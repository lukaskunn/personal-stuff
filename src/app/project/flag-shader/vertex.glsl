// For RawShaderMaterial we must declare attributes/uniforms/varyings
attribute vec3 position;
attribute vec2 uv;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;

uniform float uTime;
uniform float uAmplitude;
uniform float uFrequency;
varying vec2 vUv;

void main() {
  vUv = uv;
  vec3 pos = position;
  // Wave stronger at the free (right) edge
  pos.z += sin(pos.x * uFrequency + uTime) * uAmplitude * uv.x;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}