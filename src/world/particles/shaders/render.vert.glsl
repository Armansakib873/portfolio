// Render pass: each vertex looks up its particle in the simulation textures.
attribute vec2 ref;
uniform sampler2D tPos;
uniform sampler2D tVel;
uniform float uSize;           // world-space particle diameter
uniform float uViewportHeight; // in device pixels
uniform float uFocus;          // focus distance for fake depth of field
uniform float uDof;
uniform vec3 uPointer;
uniform float uPointerRadius;
varying float vEnergy;
varying float vAlpha;

void main() {
  vec4 pos = texture2D(tPos, ref);
  vec3 vel = texture2D(tVel, ref).xyz;
  vec4 mv = modelViewMatrix * vec4(pos.xyz, 1.0);
  gl_Position = projectionMatrix * mv;
  float depth = max(-mv.z, 0.1);

  // Fake depth of field: out-of-focus particles grow and fade (constant energy).
  float coc = abs(depth - uFocus) * uDof;
  float px = uSize * projectionMatrix[1][1] * uViewportHeight * 0.5 / depth;
  // Cap the bokeh so dust right in front of the camera can't fill the screen.
  gl_PointSize = clamp(px * (1.0 + coc), 1.0, 28.0);
  vAlpha = 1.0 / ((1.0 + coc) * (1.0 + coc));

  float nearPointer = 1.0 - smoothstep(0.0, uPointerRadius * 1.6, distance(pos.xyz, uPointer));
  vEnergy = clamp(length(vel) * 0.06 + nearPointer * 0.7, 0.0, 1.0);
}
