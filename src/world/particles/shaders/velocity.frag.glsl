// Velocity pass. One texel = one particle.
// pos.w = per-particle random seed in [0,1].
#include chunks/noise.glsl;

uniform sampler2D tPos;
uniform sampler2D tVel;
uniform sampler2D tTargetA;   // where the morph starts (snapshot of positions)
uniform sampler2D tTargetB;   // the new shape
uniform float uMorph;         // 0 -> 1 over the morph
uniform float uStagger;       // how spread out in time particles start morphing
uniform vec2 uBoundsY;        // min/max height of shape B, for a bottom-up sweep
uniform float uAssemble;      // 0 = free cloud, 1 = locked to shape
uniform float uSpring;        // spring stiffness k
uniform float uBaseDamping;
uniform float uNoise;
uniform float uTime;
uniform float uDt;
uniform vec3 uCenter;
uniform vec3 uPointer;
uniform float uPointerRadius;
uniform float uPointerStrength;
uniform vec3 uShockOrigin;
uniform float uShockTime;     // seconds since the shock, < 0 = none
uniform float uShockStrength;
uniform float uMaxSpeed;

varying vec2 vUv;

void main() {
  vec4 pos = texture2D(tPos, vUv);
  vec4 vel = texture2D(tVel, vUv);
  vec3 p = pos.xyz;
  float seed = pos.w;

  // Staggered morph: each particle starts at a different moment, ordered by a
  // mix of its random seed and its target height, so shapes resolve as a sweep.
  vec3 tb = texture2D(tTargetB, vUv).xyz;
  float h = clamp((tb.y - uBoundsY.x) / max(uBoundsY.y - uBoundsY.x, 1e-3), 0.0, 1.0);
  float order = mix(seed, h, 0.6);
  float m = clamp(uMorph * (1.0 + uStagger) - order * uStagger, 0.0, 1.0);
  m = m * m * (3.0 - 2.0 * m);
  vec3 target = mix(texture2D(tTargetA, vUv).xyz, tb, m);

  // Spring toward the target. Damping c = 2*sqrt(k) is critical damping:
  // the fastest settle without overshoot, so locked shapes don't wobble.
  float k = uSpring * uAssemble;
  vec3 acc = (target - p) * k;
  float damping = max(uBaseDamping, 2.0 * sqrt(k));

  // Turbulence while unassembled; skipped entirely once locked (uniform branch).
  float free = 1.0 - uAssemble;
  if (free > 0.01) {
    acc += curlNoise(p * 0.12 + vec3(0.0, uTime * 0.08, 0.0)) * uNoise * free;
    acc += (uCenter - p) * 0.08 * free; // keep the cloud loosely bounded
  }
  // Tiny idle shimmer so locked shapes still feel alive.
  acc += sin(uTime * 2.3 + seed * 40.0 + vec3(0.0, 2.1, 4.2)) * 0.25;

  // Cursor force field: smooth falloff repulsion.
  vec3 d = p - uPointer;
  float dist = length(d);
  float f = 1.0 - smoothstep(0.0, uPointerRadius, dist);
  acc += (d / max(dist, 1e-3)) * f * f * uPointerStrength;

  // Shockwave: a thin expanding Gaussian ring that pushes outward and fades.
  if (uShockTime >= 0.0) {
    vec3 s = p - uShockOrigin;
    float r = length(s);
    float front = uShockTime * 14.0;
    float band = exp(-pow((r - front) / 0.9, 2.0));
    acc += (s / max(r, 1e-3)) * band * exp(-uShockTime * 2.5) * uShockStrength;
  }

  vec3 v = vel.xyz + acc * uDt;
  v *= exp(-damping * uDt); // frame-rate independent damping
  float speed = length(v);
  if (speed > uMaxSpeed) v *= uMaxSpeed / speed;
  gl_FragColor = vec4(v, vel.w);
}
