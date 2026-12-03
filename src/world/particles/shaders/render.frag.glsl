uniform vec3 uColor;
uniform float uIntensity; // > 1 so HDR bloom picks particles up
varying float vEnergy;
varying float vAlpha;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r2 = dot(c, c);
  if (r2 > 0.25) discard;
  float soft = exp(-r2 * 14.0); // soft round sprite
  vec3 col = mix(uColor, vec3(1.0), vEnergy * 0.8);
  gl_FragColor = vec4(col * uIntensity * (1.0 + vEnergy), soft * vAlpha);
}
