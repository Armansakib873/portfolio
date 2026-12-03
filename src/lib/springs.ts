/**
 * Critically damped spring, solved in closed form (frame-rate independent).
 * x'' = −ω²(x − target) − 2ω·x' reaches the target as fast as possible with no
 * overshoot. A max speed makes joints move like servos: steady, then settle.
 */
export interface Spring {
  x: number;
  v: number;
}

export function springStep(
  s: Spring,
  target: number,
  omega: number,
  dt: number,
  maxSpeed = Infinity,
): void {
  const d = s.x - target;
  const e = Math.exp(-omega * dt);
  // Exact solution of the critically damped ODE over dt.
  const c = s.v + omega * d;
  const nextD = (d + c * dt) * e;
  let v = (s.v - omega * c * dt) * e;
  let x = target + nextD;
  if (Math.abs(v) > maxSpeed) {
    v = Math.sign(v) * maxSpeed;
    // Speed-limited move toward where the spring wanted to go.
    const step = maxSpeed * dt;
    x = Math.abs(x - s.x) > step ? s.x + Math.sign(x - s.x) * step : x;
  }
  s.x = x;
  s.v = v;
}
