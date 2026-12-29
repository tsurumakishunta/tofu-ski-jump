import * as T from 'three';
import { terrain } from './landscape.js';
import {
  V,
  mat,
  flat,
  mesh,
  box,
  rod,
  group,
  texture,
  stamp,
  panel,
  bars,
  rng,
  PI,
  TAU,
  instances,
  glow,
  sin,
  cos,
} from './common.js';
import { slope, START, SOUP, GOAL } from './sim.js';
export function skiHill(scene) {
  const snow = mat(0xe2eeff, { roughness: 0.85 }),
    steel = mat(0x40526b, { metalness: 0.67, roughness: 0.48 }),
    red = mat(0xd4150c);
  const beam = [],
    guard = [],
    blue = [],
    redLine = [];
  const ramp = group(scene);

  const stripes = [];
  for (let i = 0; i < 60; i++) {
    const x = -120 + i * 2;
    const curve = (x, y, z) => V(x, slope(x) + y, z);
    for (const side of [-1, 1]) {
      const z = side * 3.35;
      beam.push([curve(x, -0.68, z), curve(x + 2, -0.68, z), 0.34, 0.82]);
      guard.push([curve(x, 0.17, z), curve(x + 2, 0.17, z), 0.19, 0.42]);
      if (i % 3 === 0) {
        const h = curve(x, -0.965, z);
        const b = V(x, -57, z);
        beam.push(
          [b, h, 0.38],
          [h, curve(x + 6, -8, z), 0.2],
          [curve(x, -8, z), curve(x + 6, -0.965, z), 0.21],
        );
        beam.push([h, curve(x, -0.965, -z), 0.27]);
      }
      if (x < -6) {
        const p = curve(x, 1.09, z);
        beam.push([p, curve(x, 0.2, z), 0.072]);
        redLine.push([p, curve(x + 2, 1.09, z), 0.133]);
        guard.push([curve(x, 0.59, z), curve(x + 2, 0.59, z), 0.112, 0.413]);
      }
      blue.push([curve(x, 0.01, side * 0.67), curve(x + 2, 0.01, side * 0.67), 0.382, 0.018]);
      blue.push([curve(x, 0.01, side * 2.75), curve(x + 2, 0.01, side * 2.75), 0.083, 0.017]);
    }
    stripes.push([curve(x, -0.191, 0), curve(x + 2, -0.191, 0), 6.64, 0.38]);
    if (i % 3 === 0) redLine.push([curve(x, 0.027, -3.28), curve(x, 0.027, 3.28), 0.14, 0.012]);
  }
  bars(ramp, snow, stripes);
  bars(ramp, steel, beam);
  bars(ramp, red, redLine);
  bars(ramp, mat(0xb1cee4), blue);
  bars(ramp, mat(0xf3f5fc), guard);
  const accent = mat(0xff5128, { emissive: 0xfa3806, emissiveIntensity: 0.5 });
  const flagTex = texture(160, 576, (c, w, h) => {
    c.fillStyle = '#f12712';
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'white';
    c.translate(80, 290);
    c.rotate(-PI / 2);
    c.font = 'italic 700 81px Race';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('TOFU   ///   SKI JUMP', 0, 0, 500);
  });
  const flag = mat(0xffffff, { side: T.DoubleSide, map: flagTex });
  for (let i = 0; i < 8; i++) {
    const x = -5 - i * 14;
    for (const s of [-1]) {
      const pole = group(ramp, x, slope(x), s * 3.4);
      rod(pole, steel, 0.048, 0.066, 5.1, 0, 2.55, 0, 8);
      const f = panel(pole, flag, 1, 3.5, 0.52, 3.3, 0);
      f.rotation.y = -0.48;
      box(pole, accent, 0.15, 0.21, 0.15, 0, 5.18, 0);
    }
  }
  const floods = group(ramp);
  const banner = flat(0xffffff, { transparent: true, map: stamp('T O F U   / / /   S K I   J U M P') });
  for (let i = 0; i < 2; i++) {
    const x = -10 - 41 * i,
      y = slope(x);
    box(floods, steel, 2.6, 0.14, 2.2, x, y + 7, -10);
    const mode = V(x, y + 7, -10);
    bars(floods, steel, [[mode, V(x, -55, -10), 0.45]]);
    const board = box(floods, steel, 3.45, 2.15, 0.17, x, y + 8.3, -10);
    board.rotation.y = 1.05;
    for (let a = 0; a < 6; a++)
      for (let b = 0; b < 3; b++) {
        const d = (a - 2.5) * 0.56;
        const g = glow(
          floods,
          0xfff3c1,
          1.2,
          x + 0.49 * d + 0.12,
          y + 8.3 + (b - 1) * 0.61,
          -10 - 0.87 * d + 0.15,
        );
        g.material.opacity = 0.6;
        box(floods, flat(0xfff6df), 0.48, 0.39, 0.23, g.position.x, g.position.y, g.position.z).rotation.y =
          1.05;
      }
  }
  box(ramp, red, 0.25, 1.1, 6.77, 0, slope(0) - 0.56, 0);
  panel(ramp, banner, 5.17, 0.84, 0.133, slope(0) - 0.56, 0).rotation.y = PI / 2;
  const field = terrain(scene);
  return { ramp, floods, field };
}
