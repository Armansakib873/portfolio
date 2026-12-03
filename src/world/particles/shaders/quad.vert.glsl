// Fullscreen pass: a 2x2 plane in clip space, uv covers the whole texture.
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
