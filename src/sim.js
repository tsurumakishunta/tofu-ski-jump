export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export function ease(x) {
  x = clamp(x);
  return x * x * (3 - 2 * x);
}
export const mix = (a, b, f) => a + (b - a) * f;
export const START = -107,
  TOP = 4.55,
  JUMP = 4.23,
  SOUP = -43.5,
  GOAL = 99,
  RADIUS = 14;
export const slope = (x) => 0.006 * x * x + 0.18 * x + 2;
export const chute = (t) => START * (1 - 0.38 * (t / TOP) - 0.62 * (t / TOP) ** 2);
export function assess(q, x, a, w) {
  const off = Math.abs(x - GOAL),
    hit = q > 0 && off < RADIUS - 1.0;
  const strain = Math.abs(a) * 5.4 + Math.abs(w) * 1.45 + Math.max(0, off - 2) * 0.29 + (1 - q) * 1.4;
  const corners = hit ? clamp(8 - Math.floor(strain + 0.12), 0, 8) : 0;
  const grade = corners === 8 ? 'S' : corners >= 6 ? 'A' : corners >= 4 ? 'B' : corners ? 'C' : 'D';
  const label = !hit
    ? 'お椀のふちに激突'
    : corners === 8
      ? '完全無欠の絹ごし'
      : corners === 0
        ? 'くずし豆腐'
        : corners >= 6
          ? '見事な角残り'
          : 'まだまだ食べごろ';
  return {
    hit,
    x,
    off,
    angle: (a * 180) / Math.PI,
    corners,
    grade,
    label,
    score: corners * 100 + (hit ? Math.round(100 * clamp(1 - (off - 0.96) / (RADIUS - 0.96))) : 0),
  };
}
export class Jumper {
  constructor(wind = 1) {
    Object.assign(this, {
      wind,
      t: 0,
      air: 0,
      phase: 'slide',
      x: START,
      y: slope(START),
      angle: 0,
      av: 0,
      tap: null,
      quality: 0,
      vx: 0,
      vy: 0,
      land: null,
    });
  }
  kick() {
    if (this.phase !== 'slide' || this.tap !== null || this.t < 1.4) return;
    this.tap = this.t;
    this.quality = clamp(1 - Math.max(0, Math.abs(this.tap - JUMP) - 0.095) / 0.77);
  }
  step(dt, input) {
    if (this.phase === 'land') return;
    this.t += dt;
    if (this.phase === 'slide') {
      this.x = chute(Math.min(this.t, TOP));
      this.y = slope(this.x);
      this.vx = (-START / TOP) * (0.38 + (1.24 * this.t) / TOP);
      this.angle = Math.atan(0.012 * this.x + 0.18);
      if (this.t < TOP) return;
      this.phase = 'fly';
      this.vx = 22.02 + 2.78 * this.quality;
      this.vy = 7.29 + 0.91 * this.quality;
      this.av = this.wind * (0.53 + (1 - this.quality) * 0.44);
      return;
    }
    this.air += dt;
    const gust = this.wind * (0.394 + 0.788 * Math.sin(3.3 * this.air));
    this.av += dt * (gust + input * 3.95 - 2.52 * this.av);
    this.angle += this.av * dt;
    if (Math.abs(this.angle) > 1.34) {
      this.angle = Math.sign(this.angle) * 1.34;
      this.av *= 0.4;
    }
    const drag = 0.48 * this.angle ** 2;
    this.vx += dt * (0.7 * this.angle - drag);
    this.x += this.vx * dt;
    this.y += this.vy * dt - 4.905 * dt * dt;
    this.vy -= 9.81 * dt;
    if (this.y <= SOUP + 1.15) {
      this.phase = 'land';
      // At an undershoot the rim intercepts the athlete before the soup.
      this.land = assess(this.quality, this.x, this.angle, this.av);
      if (!this.land.hit) this.x = GOAL + Math.sign(this.x - GOAL) * (RADIUS + 0.22);
      this.y = SOUP + 1.15;
    }
  }
}
