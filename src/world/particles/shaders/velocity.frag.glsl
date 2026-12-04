// Velocity pass. One texel = one particle.
// pos.w = per-particle random seed in [0,1]; tGroup.r = the particle's group.
#include chunks/noise.glsl;

#define MAX_GROUPS 4

uniform sampler2D tPos;
uniform sampler2D tVel;
uniform sampler2D tTargetA;   // where the morph starts (snapshot of positions)
uniform sampler2D tTargetB;   // the new shape
uniform sampler2D tGroup;

// Per-group state (see allocator.ts).
uniform float uMorph[MAX_GROUPS];
uniform float uAssemble[MAX_GROUPS];  // 0 = free cloud, 1 = locked to shape
uniform float uSpin[MAX_GROUPS];      // target rotation speed around the group's Y axis
uniform float uAngle[MAX_GROUPS];     // plus a static rotation (e.g. the Archive helix)
uniform vec2 uBoundsY[MAX_GROUPS];    // shape height range, for a bottom-up sweep
uniform vec3 uGroupCenter[MAX_GROUPS];
uniform float uBuild[MAX_GROUPS];     // build progress, 1 = no gating
uniform vec3 uEmitters[3];            // robotic arm tool tips
uniform vec3 uPull;                   // scroll pull (hero group only)

uniform float uStagger;
uniform float uSpring;        // spring stiffness k
uniform float uBaseDamping;
uniform float uNoise;
uniform float uTime;
uniform float uDt;
uniform vec3 uPointer;
uniform float uPointerRadius;
uniform float uPointerStrength;
uniform vec3 uShockOrigin;
uniform float uShockTime;     // seconds since the shock, < 0 = none
uniform float uShockStrength;
uniform float uShockSpeed;
uniform float uShockDecay;
uniform float uShockWidth;
uniform float uMaxSpeed;

varying vec2 vUv;

vec3 spinY(vec3 p, vec3 c, float a) {
  vec3 d = p - c;
  float s = sin(a), co = cos(a);
  return c + vec3(co * d.x + s * d.z, d.y, -s * d.x + co * d.z);
}

void main() {
  vec4 pos = texture2D(tPos, vUv);
  vec4 vel = texture2D(tVel, vUv);
  int g = int(texture2D(tGroup, vUv).r + 0.5);
  vec3 p = pos.xyz;
  float seed = pos.w;
  vec3 center = uGroupCenter[g];

  // Staggered morph: each particle starts at a different moment, ordered by a
  // mix of its random seed and its target height, so shapes resolve as a sweep.
  vec3 tb = texture2D(tTargetB, vUv).xyz;
  vec2 by = uBoundsY[g];
  float h = clamp((tb.y - by.x) / max(by.y - by.x, 1e-3), 0.0, 1.0);
  float order = mix(seed, h, 0.6);
  float m = clamp(uMorph[g] * (1.0 + uStagger) - order * uStagger, 0.0, 1.0);
  m = m * m * (3.0 - 2.0 * m);
  vec3 target = mix(texture2D(tTargetA, vUv).xyz, tb, m);
  target = spinY(target, center, uTime * uSpin[g] + uAngle[g]);

  // Scroll pull: the hero swarm leans toward the next station, unevenly
  // (by seed) so it stretches into a stream rather than sliding as a block.
  if (g == 1) target += uPull * (0.35 + seed);

  // Nano-build gate: the shape "prints" bottom to top. Particles well above
  // the build line wait in the reservoir (the cloud snapshot taken when the
  // build started); a thin band just above it gathers at the nearest arm tip;
  // once the line passes them they fly from the tip to their place.
  float built = uBuild[g];
  if (built < 0.999) {
    const float band = 0.06;
    if (h > built + band) {
      target = texture2D(tTargetA, vUv).xyz;
    } else if (h > built) {
      vec3 e = uEmitters[0];
      float dm = distance(tb, e);
      float d1 = distance(tb, uEmitters[1]);
      if (d1 < dm) { dm = d1; e = uEmitters[1]; }
      if (distance(tb, uEmitters[2]) < dm) e = uEmitters[2];
      target = e + (vec3(fract(seed * 13.17), fract(seed * 7.31), fract(seed * 3.77)) - 0.5) * 0.35;
    }
  }

  // Spring toward the target. Damping c = 2*sqrt(k) is critical damping:
  // the fastest settle without overshoot, so locked shapes don't wobble.
  float assemble = uAssemble[g];
  float k = uSpring * assemble;
  vec3 acc = (target - p) * k;
  float damping = max(uBaseDamping, 2.0 * sqrt(k));

  // Turbulence while unassembled.
  float free = 1.0 - assemble;
  if (free > 0.01) {
    acc += curlNoise(p * 0.12 + vec3(0.0, uTime * 0.08, 0.0)) * uNoise * free;
    acc += (center - p) * 0.08 * free; // keep the cloud loosely bounded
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
    float front = uShockTime * uShockSpeed;
    float band = exp(-pow((r - front) / uShockWidth, 2.0));
    acc += (s / max(r, 1e-3)) * band * exp(-uShockTime * uShockDecay) * uShockStrength;
  }

  vec3 v = vel.xyz + acc * uDt;
  v *= exp(-damping * uDt); // frame-rate independent damping
  float speed = length(v);
  if (speed > uMaxSpeed) v *= uMaxSpeed / speed;
  gl_FragColor = vec4(v, vel.w);
}
