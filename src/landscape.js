import * as T from 'three';
import { group, instances, mat, flat, mesh, rng, TAU, PI, sin, cos, puff, panel, ring } from './common.js';
import { ease, clamp, GOAL, SOUP } from './sim.js';
// The landing field rolls away below the bowl and dissolves into the mountain plate.
function relief(x, z) {
  const r = Math.hypot(x, z);
  const n =
    sin(x * 0.142) * cos(z * 0.094) + 0.4 * cos(0.38 * x + 0.091 * z) + 0.134 * sin(0.64 * z - 0.49 * x);
  return (
    (n * 2.75 + sin(0.12 * z + 0.053 * x) * 4.3) * ease((r - 15) / 45) - Math.max(0, r - 29) ** 1.48 * 0.055
  );
}
function fir() {
  const vertices = [],
    colors = [],
    rand = rng(394);
  function face(a, b, c, k) {
    vertices.push(...a, ...b, ...c);
    const rgb = new T.Color(k).multiplyScalar(0.7 + rand() * 0.39);
    for (let i = 0; i < 3; i++) colors.push(rgb.r, rgb.g, rgb.b);
  }
  for (let i = 0; i < 8; i++) {
    const y = 0.075 + i * 0.104,
      r = 0.21 * (1 - i / 10);
    const branch = Array.from({ length: 14 }, (_, j) => {
      const a = (j * TAU) / 14 + i * 0.3;
      const size = r * (0.7 + 0.4 * rand());
      return [size * cos(a), y + rand() * 0.062, size * sin(a)];
    });
    for (let j = 0; j < 14; j++) {
      const a = branch[j],
        b = branch[(j + 1) % 14],
        point = [0, Math.min(1, y + 0.37), 0];
      const tip = [(a[0] + b[0]) * 0.62, y - 0.047 * rand(), (a[2] + b[2]) * 0.62];
      face(point, a, tip, 0x143043);
      face(point, tip, b, 0x163443);
      if (rand() > 0.12) {
        const snow = (v) => [v[0] * 0.87, v[1] + 0.086, v[2] * 0.87];
        const top = [0, Math.min(1.07, y + 0.39), 0];
        face(top, snow(tip), snow(a), 0xaac3d9);
        face(top, snow(b), snow(tip), 0xe2ecfd);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}
export function terrain(scene) {
  const field = group(scene, GOAL, SOUP - 12, 0),
    rand = rng(165);
  const geo = new T.PlaneGeometry(292, 292, 144, 144);
  geo.rotateX(-PI / 2);
  const c = [],
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      r = Math.hypot(x, z);
    const h = relief(x, z);
    p.setY(i, h);
    const light = 0.59 + 0.092 * sin(0.053 * x + sin(z * 0.11)) + 0.06 * rand();
    const dim = 1 - 0.8 * (1 - ease((Math.hypot(x + 3, z - 2) - 2) / 15));
    c.push(light * 0.76 * dim, light * 0.94 * dim, 1.29 * light * dim, 1 - ease((r - 59) / 77));
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(c, 4));
  geo.computeVertexNormals();
  mesh(field, geo, mat(0xffffff, { vertexColors: true, transparent: true, depthWrite: false })).renderOrder =
    -6;
  const pad = panel(
    field,
    flat(0x1a2c47, { map: puff(), transparent: true, opacity: 0.78, depthWrite: false }),
    37,
    29,
    -3,
    0.052,
    2,
  );
  pad.rotation.x = -PI / 2;
  pad.renderOrder = -5;
  const trees = [];
  for (let i = 0; i < 594; i++) {
    const r = 26 + rand() * 51,
      a = rand() * TAU,
      x = cos(a) * r,
      z = sin(a) * r;
    const h = 2.1 + rand() ** 1.18 * 7.1;
    if ((cos(a) < -0.64 && Math.abs(sin(a)) < 0.2) || sin(0.23 * x) + cos(0.11 * z) < -0.89) continue;
    trees.push([x, relief(x, z), z, h]);
  }
  instances(
    field,
    fir(),
    flat(0xffffff, { side: T.DoubleSide, vertexColors: true }),
    trees.length,
    (o, i) => {
      const [x, y, z, h] = trees[i];
      o.position.set(x, y - 0.38, z);
      o.scale.setScalar(h);
      o.rotation.y = i;
    },
  );
  const shade = instances(
    field,
    new T.PlaneGeometry(1, 1),
    flat(0x204368, { map: puff(), transparent: true, opacity: 0.61, depthWrite: false }),
    trees.length,
    (o, i) => {
      const [x, y, z, h] = trees[i];
      o.position.set(x - 0.21 * h, y + 0.11, z);
      o.scale.set(1.37 * h, 0.67 * h, 1);
      o.rotation.x = -PI / 2;
    },
  );
  shade.renderOrder = -5;
  return field;
}
