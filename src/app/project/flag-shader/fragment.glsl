// For RawShaderMaterial we must declare precision and varyings/uniforms
precision mediump float;

uniform vec3 uColor;
varying vec2 vUv;

void main() {
  float light = 0.7 + 0.3 * vUv.x;
  gl_FragColor = vec4(uColor * light, 1.0);
}