import * as T from 'three';

import {
  V,
  group,
  mesh,
  mat,
  flat,
  box,
  round,
  rod,
  sin,
  cos,
  texture,
  panel,
  stamp,
  rng,
  PI,
  TAU,
} from './common.js';
import { clamp } from './sim.js';
function beanCurd() {
  const rnd = rng(8481);
  const pores = [];
  for (let i = 0; i < 5100; i++) {
    const r = 0.26 + 2.2 * rnd() ** 5;
    pores.push([rnd() * 768, rnd() * 768, r, 0.55 + rnd() * 0.8, rnd()]);
  }
  function grain(height) {
    return texture(
      768,
      768,
      (c, w, h) => {
        const a = c.createImageData(w, h);
        for (let j = 0; j < w * h; j++) {
          const x = j % w,
            y = (j / w) | 0;
          const n = rnd() - 0.5,
            f = sin(x * 0.51) * cos(y * 0.43) + 0.6 * sin(x * 0.09 + cos(y * 0.02)) * sin(y * 0.13);
          const u = height ? 166 + n * 39 + f * 10 : 247 + n * 12 + f * 2;
          a.data.set([u, u - (height ? 0 : 6), u - (height ? 0 : 25), 255], j * 4);
        }
        c.putImageData(a, 0, 0);
        for (const [x, y, r, z, b] of pores) {
          c.fillStyle = height
            ? 'rgba(20,10,2,' + (0.28 + b * 0.62) + ')'
            : 'rgba(138,104,65,' + (0.084 + 0.42 * b) + ')';
          c.beginPath();
          c.ellipse(x, y, r * z, r, r, 0, TAU);
          c.fill();
          c.strokeStyle = height ? '#fff6' : '#fff9';
          c.lineWidth = r * 0.46;
          c.beginPath();
          c.arc(x, y, r, 0, 2.5);
          c.stroke();
        }
      },
      !height,
    );
  }
  const m = mat(0xfffdf8, {
    map: grain(false),
    bumpMap: grain(true),
    bumpScale: 0.032,
    roughness: 0.47,
    metalness: 0,
    envMapIntensity: 0.55,
  });
  // Warm wrap light on the silhouette mimics light passing through the wet edges.
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 float rim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
 outgoingLight+=vec3(.29,.215,.131)*rim;
 #include <opaque_fragment>`,
    );
  };
  return m;
}
function skis(parent) {
  const red = mat(0xe31f17, { roughness: 0.25, metalness: 0.26 });
  const ice = mat(0xe7eff6, { metalness: 0.62, roughness: 0.3 });
  const rubber = mat(0x141d2c, { metalness: 0.32, roughness: 0.31 });
  const logo = flat(0xffffff, { map: stamp('TOFU   ///'), transparent: true, depthWrite: false });
  const white = mat(0xefefec);
  const rails = [];
  for (const side of [-1, 1]) {
    const rail = group(parent, 0, 0, side * 0.655);
    rails.push(rail);
    const base = (m, y, h, w) => {
      const geo = new T.BoxGeometry(6.24, h, w, 58, 1, 8);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          z = p.getZ(i);
        const tip = clamp((x - 2.26) / 0.86),
          tail = clamp((-x - 2.7) / 0.42);
        p.setXYZ(
          i,
          x + 0.15,
          y + p.getY(i) + 0.53 * tip ** 2 + 0.085 * tail ** 2,
          z * (0.87 + 0.2 * (x / 3) ** 2 - 0.93 * tip ** 5),
        );
      }
      geo.computeVertexNormals();
      mesh(rail, geo, m);
    };
    base(rubber, -0.096, 0.05, 0.449);
    base(ice, -0.062, 0.021, 0.45);
    base(red, -0.01, 0.09, 0.45);
    base(white, 0.036, 0.005, 0.042);
    const bl = panel(rail, logo, 0.95, 0.165, 1.82, 0.043, 0);
    bl.rotation.x = -PI / 2;
    for (let i = 0; i < 3; i++) {
      const a = box(rail, white, 0.113, 0.009, 0.404, -2.34 + i * 0.212, 0.042, 0);
      a.rotation.y = 0.38;
    }
    box(rail, rubber, 2.17, 0.094, 0.428, 0, 0.089, 0);
    round(rail, ice, 2.05, 0.09, 0.42, 0.026, 0, 0.17, 0);
    for (const s of [-1, 1]) {
      round(rail, rubber, 0.45, 0.18, 0.5, 0.043, s * 1.01, 0.151, 0);
      box(rail, red, 0.28, 0.09, 0.52, s * 1.013, 0.17, 0);
      rod(rail, ice, 0.047, 0.047, 0.532, s * 1.01, 0.172, 0, 12).rotation.x = PI / 2;
    }
  }
  return rails;
}
// Evenly spaced vertices allow an actual sloping fracture to cross each face.
function block() {
  const geo = new T.BoxGeometry(2.33, 1.72, 2.02, 42, 34, 37);
  const p = geo.attributes.position;
  const rounded = V(),
    v = V(),
    half = V(1.09, 0.785, 0.935);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    rounded.copy(v).clamp(half.clone().negate(), half);
    v.sub(rounded).normalize().multiplyScalar(0.075).add(rounded);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return geo;
}
export function athlete(scene) {
  const root = group(scene),
    susp = group(root, 0, 0.222, 0);
  const tofu = mesh(susp, block(), beanCurd(), 0, 0.86, 0);
  const rails = skis(root);
  const plane = tofu.geometry.attributes.position,
    base = plane.array.slice(),
    src = base.slice();
  const water = mat(0xfefaf0, { roughness: 0.13, metalness: 0.15, transparent: true, opacity: 0.64 });
  const rnd = rng(211);
  const drops = group(tofu);
  for (let i = 0; i < 26; i++) {
    const top = i < 13;
    const o = mesh(
      drops,
      new T.SphereGeometry(0.014 + 0.021 * rnd(), 9, 6),
      water,
      2.1 * (rnd() - 0.5),
      top ? 0.859 : 1.4 * (rnd() - 0.5),
      top ? 1.69 * (rnd() - 0.5) : 1.01,
    );
    if (top) o.scale.y = 0.55;
  }
  function damage(n, dir = 1) {
    const order = [5, 7, 4, 3, 1, 6, 0, 2];
    for (let i = 0; i < src.length; i += 3) {
      const x = base[i],
        y = base[i + 1],
        z = base[i + 2];
      const bit = (x * dir > 0 ? 1 : 0) + (y < 0 ? 2 : 0) + (z > 0 ? 4 : 0);
      const crop =
        order.indexOf(bit) < 8 - n
          ? 0.58 +
            0.049 * sin(x * 18 + y * 17 + z * 5) +
            0.047 * sin(y * 27 + z * 23) -
            0.035 * cos(x * 31 - z * 11)
          : 0.018;
      const d = Math.max(0, crop - (1.165 - Math.abs(x) + 0.86 - Math.abs(y) + 1.01 - Math.abs(z))) / 3;
      src[i] = x - Math.sign(x) * d;
      src[i + 1] = y - Math.sign(y) * d;
      src[i + 2] = z - Math.sign(z) * d;
    }
    drops.visible = n === 8;
    plane.array.set(src);
    tofu.geometry.computeVertexNormals();
  }
  function jiggle(t, f, wobble) {
    const a = sin(t * 11.6) * f + wobble;
    for (let i = 0; i < src.length; i += 3) {
      const x = src[i],
        y = src[i + 1],
        z = src[i + 2];
      const h = y / 0.86,
        l = (h + 1) * 0.5;
      const b = sin(t * 16.9 + h) * f * 0.62;
      plane.array[i] = x * (1 + 0.055 * a * (1 - h * h) + b * 0.017) + l * (a * 0.091 + b * 0.04);
      plane.array[i + 1] = y + (x * 0.044 * a - a * 0.086 + b * 0.029) * l;
      plane.array[i + 2] = z * (1 + 0.028 * a * (1 - h * h)) + b * 0.048 * l;
    }
    plane.needsUpdate = true;
    drops.position.set(0.09 * a, -0.08 * a, 0);
  }
  return { root, tofu, rails, jiggle, damage, susp };
}
