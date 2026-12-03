// Position pass: integrate velocity (semi-implicit Euler). Keeps the seed in w.
uniform sampler2D tPos;
uniform sampler2D tVel;
uniform float uDt;
varying vec2 vUv;
void main() {
  vec4 pos = texture2D(tPos, vUv);
  vec3 vel = texture2D(tVel, vUv).xyz;
  gl_FragColor = vec4(pos.xyz + vel * uDt, pos.w);
}
