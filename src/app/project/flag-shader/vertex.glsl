// For RawShaderMaterial we must declare attributes/uniforms/varyings
attribute vec3 position;
attribute vec2 uv;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform float uTime;
uniform float uAmplitude;
uniform float uFrequency;
varying vec2 vUv;
varying vec3 vNormal;

void main() {
  vUv = uv;
  vec3 pos = position;

  // Falloff: 0 at the pole (uv.x = 0) -> 1 at the free edge (uv.x = 1).
  // Quadratic, so the motion fades out gradually towards the pole.
  float fall = uv.x * uv.x;

  // Horizontal wave (along x) + vertical flutter (along y), both scaled by the falloff
  float ampX = uAmplitude;
  float ampY = uAmplitude * 0.6;
  float fY = uFrequency * 0.7;
  float hY = 0.5 + 0.5 * uv.y;
  float phaseX = pos.x * uFrequency + uTime;
  float phaseY = pos.y * fY + uTime * 1.2;
  float sum = ampX * sin(phaseX) + ampY * hY * sin(phaseY);
  pos.z += sum * fall;

  // Analytic normal from the partial derivatives of the displacement
  // (0.25 = d(uv.x)/dx for the 4-wide plane, 0.2 = d(hY)/dy for the 2.5-tall plane)
  float dFall = 2.0 * uv.x * 0.25;
  float dzdx = dFall * sum + fall * ampX * uFrequency * cos(phaseX);
  float dzdy = fall * ampY * (fY * hY * cos(phaseY) + 0.2 * sin(phaseY));
  vNormal = normalize(vec3(-dzdx, -dzdy, 1.0));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
