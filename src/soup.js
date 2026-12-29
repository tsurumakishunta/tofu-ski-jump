import * as T from 'three';
import {
  V,
  mat,
  flat,
  mesh,
  ring,
  rod,
  group,
  texture,
  PI,
  TAU,
  rng,
  instances,
  glow,
  sin,
  cos,
  puff,
  Burst,
} from './common.js';
import { clamp, SOUP, GOAL, RADIUS as R } from './sim.js';
function brothTexture() {
  return texture(768, 768, (c, w, h) => {
    const rnd = rng(9982);
    c.fillStyle = '#b67229';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) {
      const x = rnd() * w,
        y = rnd() * w,
        r = rnd() ** 3 * 76 + 3;
      const grad = c.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, rnd() < 0.5 ? '#ffdfa440' : '#73260039');
      grad.addColorStop(1, '#ea930000');
      c.fillStyle = grad;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 47000; i++) {
      const x = rnd() * w,
        y = rnd() * w,
        r = rnd() * 0.95 + 0.17;
      c.fillStyle = rnd() < 0.19 ? '#5b391967' : '#ffe0ab80';
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
    }
    c.lineWidth = 1.2;
    for (let i = 0; i < 1050; i++) {
      const x = rnd() * w,
        y = rnd() * h,
        r = rnd() ** 3 * 4 + 0.32;
      c.strokeStyle = '#56260960';
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.stroke();
      c.strokeStyle = '#fff0b6b1';
      c.beginPath();
      c.arc(x + 0.2, y - 0.2, r, 4, 6);
      c.stroke();
    }
  });
}
export function makeSoup(scene) {
  const pot = group(scene, GOAL, SOUP, 0);
  const lacquer = mat(0x740e07, { roughness: 0.225, metalness: 0.28 });
  const black = mat(0x210f11, { roughness: 0.23, metalness: 0.15 });
  const gold = mat(0xffc666, { metalness: 0.66, roughness: 0.26 });
  const shell = (m, points) =>
    mesh(
      pot,
      new T.LatheGeometry(
        points.map(([x, y]) => new T.Vector2(x, y)),
        112,
      ),
      m,
    );
  shell(lacquer, [
    [0.01, -10.7],
    [4, -10.7],
    [6, -10.1],
    [8.2, -9.1],
    [10.2, -7.6],
    [11.6, -6],
    [12.9, -3.9],
    [13.7, -1.6],
    [14.25, 0.66],
    [14.2, 0.8],
    [13.97, 0.81],
    [13.84, 0.67],
    [13.7, -0.02],
    [12.7, -3],
    [0.01, -3],
  ]);
  ring(pot, black, R, 0.238, 0, 0.76, 0);
  ring(pot, gold, R + 0.18, 0.064, 0, 0.83, 0);
  ring(pot, gold, 13.98, 0.053, 0, -0.3, 0);
  ring(pot, gold, 13.89, 0.028, 0, -0.67, 0);
  rod(pot, black, 5.2, 5.6, 1.5, 0, -11.26, 0, 76);
  ring(pot, gold, 5.53, 0.091, 0, -11.89, 0);
  const gg = new T.RingGeometry(0.01, 13.88, 136, 90);
  gg.rotateX(-PI / 2);
  const surface = mesh(
    pot,
    gg,
    mat(0xeacdaa, { map: brothTexture(), roughness: 0.362, metalness: 0.063, side: T.DoubleSide }),
  );
  const p = gg.attributes.position;
  const onions = group(pot),
    rnd = rng(56561);
  const veg = [mat(0x67aa27), mat(0xa6cb48), mat(0x457d16), mat(0xd4e687)];
  const onionGeo = new T.TorusGeometry(0.61, 0.096, 7, 26);
  const greens = mat(0x1a3b18, { roughness: 0.21, side: T.DoubleSide });
  const kelp = new T.PlaneGeometry(1.68, 2.31, 12, 12);
  const k = kelp.attributes.position;
  for (let i = 0; i < k.count; i++)
    k.setZ(i, 0.13 * sin(5 * k.getX(i) - 4 * k.getY(i)) + 0.094 * sin(6 * k.getY(i)) + 0.035 * rnd());
  kelp.computeVertexNormals();
  for (let i = 0; i < 85; i++) {
    const a = rnd() * TAU,
      r = 2 + rnd() ** 0.72 * 11;
    const u = cos(a) * r,
      v = sin(a) * r;
    if (Math.abs(v) < 1.7) continue;
    const weed = i % 4 === 0;
    const o = mesh(onions, weed ? kelp : onionGeo, weed ? greens : veg[i % 3], u, 0.054, v);
    o.rotation.set(PI * 0.5 + (rnd() - 0.5) * 0.22, 0, a + 0.2 * rnd());
    o.scale.set(0.6 + rnd() * 0.58, 0.52 + rnd() * 0.5, 1);
    if (!weed && rnd() < 0.57) {
      const center = mesh(o, onionGeo, veg[3], 0.09, 0.038, 0.01);
      center.scale.set(0.74, 0.74, 0.96);
    }
  }
  const steam = Array.from({ length: 19 }, () => {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: puff(),
        depthWrite: false,
        color: 0xffeed9,
        transparent: true,
        opacity: 0.23,
      }),
    );
    pot.add(sprite);
    sprite.scale.set(3 + rnd() * 4, 7 + rnd() * 4, 1);
    sprite.userData = { x: rnd() * 22 - 11, z: rnd() * 16 - 11, offset: rnd() };
    return sprite;
  });
  const contact = mesh(
    pot,
    new T.PlaneGeometry(5.57, 4.1),
    flat(0x602805, { map: puff(), transparent: true, depthWrite: false }),
    0,
    0.121,
    0,
  );
  contact.rotation.x = -PI / 2;
  const splashMat = mat(0xd88c37, { side: T.DoubleSide, roughness: 0.19, transparent: true, opacity: 0.89 });
  const splash = mesh(pot, new T.CylinderGeometry(1.45, 1.25, 1, 96, 8, true), splashMat);
  const verts = splash.geometry.attributes.position;
  const drops = new Burst(pot, new T.IcosahedronGeometry(0.5, 1), splashMat, 220);
  const crumbs = new Burst(pot, new T.BoxGeometry(1, 1, 1), mat(0xfff5ce), 78);
  let offset = 0,
    impact = false;
  function hit(x, n, success) {
    offset = x - GOAL;
    impact = success;
    for (let i = 0; i < (success ? 212 : 12); i++) {
      const a = rnd() * TAU,
        r = rnd() * 7,
        size = 0.04 + rnd() ** 2 * 0.228;
      drops.add(
        V(offset + cos(a), 0.08, sin(a)),
        V(cos(a) * r, 2 + 10 * rnd(), sin(a) * r),
        V(size, size * 1.72, size),
        1.75,
        2.65,
        17,
      );
    }
    for (let i = 0; i < (8 - n) * 8; i++) {
      const a = rnd() * TAU;
      crumbs.add(
        V(offset + cos(a), 0.88, sin(a)),
        V(cos(a) * 5, 4 + rnd() * 6, sin(a) * 5),
        V(0.06 + rnd() * 0.33, 0.04 + rnd() * 0.19, 0.21),
        1.5,
        6,
        16,
      );
    }
  }
  function update(t, age, dt) {
    const s = age > 0 && impact ? age : 0;
    contact.visible = impact;
    contact.position.x = offset;
    contact.material.opacity = 0.79 * clamp(s * 4);
    splash.visible = s > 0 && s < 0.76;
    if (splash.visible) {
      splash.position.x = offset;
      const h = Math.max(0, Math.sin(Math.PI * (s / 0.76) ** 0.71));
      for (let i = 0; i < verts.count; i++) {
        const u = ((i % 97) / 96) * TAU,
          v = 1 - ((i / 97) | 0) / 8;
        const peak = 2.45 + 1.02 * cos(7 * u) + 0.58 * sin(15 * u) + 0.33 * cos(27 * u);
        const r = 1.32 + v * v * (0.61 + 0.13 * peak) + s * 2.87;
        verts.setXYZ(i, r * cos(u), -0.19 + v * peak * h, r * sin(u));
      }
      verts.needsUpdate = true;
      splash.geometry.computeVertexNormals();
    }
    const wave = (x, z) => {
      const d = Math.hypot(x - offset, z);
      return (
        0.045 * sin(x * 1.69 + t + sin(z * 2.6)) +
        0.039 * cos(z * 1.16 + t) +
        (!s ? 0 : 0.62 * sin(d * 3 - s * 15) * Math.exp(-Math.abs(d - 7 * s) * 0.9 - s * 0.87))
      );
    };
    for (let i = 0; i < p.count; i++) p.setY(i, wave(p.getX(i), p.getZ(i)));
    p.needsUpdate = true;
    gg.computeVertexNormals();
    onions.children.forEach((o) => (o.position.y = 0.048 + wave(o.position.x, o.position.z)));
    steam.forEach((o) => {
      const { x, z, offset } = o.userData,
        f = (t * 0.24 + offset) % 1;
      o.position.set(x + sin(5 * f + z), f * 7.3, z);
      o.material.opacity = 0.245 * sin(f * PI);
    });
    drops.update(dt);
    crumbs.update(dt);
  }
  return {
    pot,
    hit,
    update,
    reset() {
      splash.visible = false;
      drops.clear();
      crumbs.clear();
      impact = false;
    },
  };
}
