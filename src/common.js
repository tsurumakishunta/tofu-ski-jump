import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp } from './sim.js';
export const { sin, cos, PI } = Math,
  TAU = PI * 2;
export const V = (...p) => new T.Vector3(...p);
export function rng(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
export function texture(w, h, draw, srgb = true) {
  const a = document.createElement('canvas');
  a.width = w;
  a.height = h;
  draw(a.getContext('2d'), w, h);
  const t = new T.CanvasTexture(a);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  return t;
}
export function stamp(str, color = '#fff', w = 512, h = 96, size = h * 0.85) {
  return texture(w, h, (c) => {
    c.fillStyle = color;
    c.font = 'italic 700 ' + size + 'px Race, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(str, w / 2, h * 0.5, w * 0.97);
  });
}
export const mat = (color, opt = {}) => new T.MeshStandardMaterial({ color, ...opt });
export const flat = (color, opt = {}) => new T.MeshBasicMaterial({ color, ...opt });
export function place(parent, o, x = 0, y = 0, z = 0) {
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}
export function group(parent, ...p) {
  return place(parent, new T.Group(), ...p);
}
export function mesh(parent, g, m, ...p) {
  return place(parent, new T.Mesh(g, m.isMaterial || Array.isArray(m) ? m : mat(m)), ...p);
}
const unit = new T.BoxGeometry(1, 1, 1);
export function box(parent, m, w, h, d, ...p) {
  const a = mesh(parent, unit, m, ...p);
  a.scale.set(w, h, d);
  return a;
}
export function round(parent, m, w, h, d, r, ...p) {
  return mesh(parent, new RoundedBoxGeometry(w, h, d, 3, r), m, ...p);
}
export function rod(parent, m, rt, rb, h, x, y, z, n = 24) {
  return mesh(parent, new T.CylinderGeometry(rt, rb, h, n), m, x, y, z);
}
export function ring(parent, m, r, t, ...p) {
  const o = mesh(parent, new T.TorusGeometry(r, t, 8, 80), m, ...p);
  o.rotation.x = PI / 2;
  return o;
}
export function panel(parent, m, w, h, ...p) {
  return mesh(parent, new T.PlaneGeometry(w, h), m, ...p);
}
export function instances(parent, geo, m, n, init) {
  const o = new T.InstancedMesh(geo, m, n);
  const tmp = new T.Object3D();
  for (let i = 0; i < n; i++) {
    tmp.position.set(0, 0, 0);
    tmp.rotation.set(0, 0, 0);
    tmp.scale.set(1, 1, 1);
    const color = init(tmp, i);
    tmp.updateMatrix();
    o.setMatrixAt(i, tmp.matrix);
    if (color !== undefined) o.setColorAt(i, new T.Color(color));
  }
  parent.add(o);
  return o;
}
export function bars(parent, m, records) {
  return instances(parent, unit, m, records.length, (o, i) => {
    const [a, b, d, r = d] = records[i];
    o.scale.set(d, r, a.distanceTo(b) + 0.025);
    o.position.lerpVectors(a, b, 0.5);
    o.lookAt(b);
  });
}
const haze = new Map();
export function puff(sharp = false) {
  if (!haze.has(sharp))
    haze.set(
      sharp,
      texture(96, 96, (c) => {
        const g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
        g.addColorStop(0, 'white');
        g.addColorStop(sharp ? 0.5 : 0.2, sharp ? '#ffffffcc' : '#ffffff77');
        g.addColorStop(1, '#ffffff00');
        c.fillStyle = g;
        c.fillRect(0, 0, 96, 96);
      }),
    );
  return haze.get(sharp);
}
export function glow(parent, color, s, x, y, z) {
  const o = place(
    parent,
    new T.Sprite(
      new T.SpriteMaterial({
        color,
        map: puff(),
        depthWrite: false,
        blending: T.AdditiveBlending,
        transparent: true,
      }),
    ),
    x,
    y,
    z,
  );
  o.scale.setScalar(s);
  return o;
}
export function cameraRig(camera, pos, look, fov = 42, x = 0.5, y = 0.5) {
  camera.position.copy(pos);
  camera.lookAt(look);
  camera.fov = fov;
  camera.setViewOffset(
    innerWidth,
    innerHeight,
    (0.5 - x) * innerWidth,
    (0.5 - y) * innerHeight,
    innerWidth,
    innerHeight,
  );
}
export function atmosphere(scene, image) {
  const src = new T.Texture(image);
  src.needsUpdate = true;
  src.colorSpace = T.SRGBColorSpace;
  src.mapping = T.EquirectangularReflectionMapping;
  scene.environment = src;
  scene.environmentIntensity = 0.55;
  scene.fog = new T.FogExp2(0xbbd3e6, 0.0055);
  scene.add(new T.HemisphereLight(0xfffaff, 0xb8c9e8, 1.42));
  place(scene, new T.DirectionalLight(0xffedd5, 2.04), 8, 10, -4);
  place(scene, new T.DirectionalLight(0xffe4cb, 0.58), -6, 3, 6);
}
// Ballistic fragments share one draw call per material.
export class Burst {
  constructor(parent, geo, m, count) {
    this.mesh = new T.InstancedMesh(geo, m, count);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    parent.add(this.mesh);
    this.items = [];
    this.max = count;
    this.tmp = new T.Object3D();
  }
  add(p, v, s, t, spin = 6, g = 10) {
    if (this.items.length === this.max) this.items.shift();
    this.items.push({ p, v, s, t, spin, g, f: Math.random() * 6, age: 0 });
  }
  update(dt) {
    const a = this.mesh,
      o = this.tmp;
    a.count = 0;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const d = this.items[i];
      d.age += dt;
      if (d.age >= d.t) {
        this.items.splice(i, 1);
        continue;
      }
      d.v.y -= d.g * dt;
      d.p.addScaledVector(d.v, dt);
      o.position.copy(d.p);
      const f = d.f + d.spin * d.age;
      o.rotation.set(f, 2 * f, 0.86 * f);
      o.scale.copy(d.s).multiplyScalar(clamp((d.t - d.age) * 5));
      o.updateMatrix();
      a.setMatrixAt(a.count++, o.matrix);
    }
    a.instanceMatrix.needsUpdate = true;
  }
  clear() {
    this.items.length = 0;
    this.mesh.count = 0;
  }
}
