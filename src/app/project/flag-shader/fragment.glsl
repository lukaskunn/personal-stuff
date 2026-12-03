// For RawShaderMaterial we must declare precision and varyings/uniforms
precision mediump float;
varying vec2 vUv;
varying vec3 vNormal;

void main() {
  // French flag: three vertical bands (blue | white | red)
  vec3 blue = vec3(0.0, 0.333, 0.643);
  vec3 white = vec3(1.0);
  vec3 red = vec3(0.937, 0.255, 0.208);
  vec3 color = mix(blue, white, step(1.0 / 3.0, vUv.x));
  color = mix(color, red, step(2.0 / 3.0, vUv.x));

  // Shading: flip the normal on the back face, then simple diffuse light
  vec3 n = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
  float diffuse = max(dot(n, normalize(vec3(0.5, 0.6, 1.0))), 0.0);
  gl_FragColor = vec4(color * (0.35 + 0.65 * diffuse), 1.0);
}
