import * as T from 'three';
import { Jumper, GOAL, TOP, JUMP, clamp, ease, mix, slope, SOUP } from './sim.js';
import {
  V,
  group,
  PI,
  TAU,
  atmosphere,
  cameraRig,
  flat,
  mesh,
  panel,
  puff,
  cos,
  sin,
  rng,
} from './common.js';
import { athlete } from './tofu.js';
import { skiHill } from './hill.js';
import { makeSoup } from './soup.js';
const $ = (s) => document.getElementById(s);
function flurry(scene) {
  const g = new T.BufferGeometry(),
    n = 1080,
    a = new Float32Array(n * 3);
  const rnd = rng(34);
  const seeds = Array.from({ length: n }, () => [rnd(), rnd(), rnd(), rnd()]);
  g.setAttribute('position', new T.BufferAttribute(a, 3));
  const m = new T.PointsMaterial({
    size: 0.067,
    map: puff(true),
    transparent: true,
    opacity: 0.91,
    color: 0xf7feff,
    depthWrite: false,
  });
  const flakes = new T.Points(g, m);
  flakes.frustumCulled = false;
  scene.add(flakes);
  return (t, p, spray, fade) => {
    flakes.position.copy(p);
    m.opacity = fade;
    for (let i = 0; i < n; i++) {
      const [u, v, w, r] = seeds[i],
        q = (u + t * (0.44 + v * 0.47)) % 1;
      if (i < 770 && spray) {
        a[i * 3] = -0.51 - q * 9;
        a[i * 3 + 1] = 0.02 + (v - 0.53) * (q * 2.6) - q * q * 2.23 + sin(q * 3.09) * r * 1.16;
        a[i * 3 + 2] = (w - 0.5) * (0.83 + q * 3.4) + (w > 0.5 ? 0.47 : -0.47);
      } else {
        a[i * 3] = ((((u - t * 0.074) % 1) + 1) % 1) * 28 - 14;
        a[i * 3 + 1] = ((((v - t * 0.046) % 1) + 1) % 1) * 15 - 7;
        a[i * 3 + 2] = w * 15 - 10;
      }
    }
    g.attributes.position.needsUpdate = true;
  };
}
export function skiGame({ camera, img, fx, finish, parallax, setHUD }) {
  const scene = new T.Scene();
  atmosphere(scene, img);
  const skier = athlete(scene),
    { ramp, floods, field } = skiHill(scene),
    soup = makeSoup(scene),
    snow = flurry(scene);
  const { root, rails } = skier;
  const shadow = panel(
    scene,
    flat(0x213350, { map: puff(), transparent: true, opacity: 0.72, depthWrite: false }),
    7,
    3.4,
  );
  shadow.rotation.x = -PI / 2;
  let run = null,
    age = 0,
    attempt = 0,
    done = false,
    wasReady = false,
    impact = 0;
  function reset() {
    fx.stop();
    done = false;
    age = impact = 0;
    wasReady = false;
    skier.damage(8);
    soup.reset();
    for (let i = 0; i < 2; i++) {
      const rail = rails[i];
      rail.visible = true;
      rail.rotation.set(0, 0, 0);
      rail.position.set(0, 0, (i ? 1 : -1) * 0.655);
    }
  }
  function home() {
    reset();
    run = null;
  }
  function start() {
    reset();
    run = new Jumper(attempt++ % 2 ? -1 : 1);
    setHUD('slide');
    $('jumpText').textContent = '赤いゾーンでタップして踏み切る';
    $('jumpPin').style.left = '0%';
    $('speedUnit').textContent = 'km/h';
    fx.play('binding', 0.89);
  }
  function press() {
    if (run?.phase === 'slide' && run.tap === null) {
      run.kick();
      if (run.tap !== null) {
        $('jumpText').textContent =
          run.quality > 0.82 ? 'ジャストジャンプ！' : run.quality > 0.5 ? '少し早い！' : '早すぎる！';
        fx.play('push', 0.84);
      }
    }
  }
  function land() {
    const l = run.land;
    impact = run.angle;
    fx.stop();
    fx.play(l.hit ? 'splash' : 'rim', 1, 0.96 + 0.01 * (8 - l.corners));
    setHUD('land');
    skier.damage(l.corners, run.angle > 0 ? -1 : 1);
    soup.hit(run.x, l.corners, l.hit);
    $('moment').textContent = l.hit ? '着水！' : 'お椀に激突！';
  }
  function render(dt, t, input) {
    const ar = innerWidth / innerHeight,
      phone = ar < 0.86,
      scale = Math.max(1, 1.38 / ar);

    soup.pot.visible = field.visible = floods.visible = !!run;
    ramp.position.set(run ? 0 : phone ? -3.25 : -2.3, run ? 0 : -0.26, 0);
    shadow.visible = !!run && run.phase === 'slide';
    if (!run) {
      root.position.set(2.45, 4.78 + 0.085 * sin(1.65 * t), 0);
      root.rotation.set(
        -0.09 + 0.034 * sin(t),
        -0.08 + 0.073 * sin(0.56 * t),
        0.31 + 0.037 * sin(t * 1.6),
        'YXZ',
      );
      skier.jiggle(t, 0.495, 0);
      const size = phone ? Math.max(1.43, 0.999 / ar) : Math.max(1, 1.91 / ar);
      const target = root.position.clone().add(V(0, 0.78, 0));
      cameraRig(
        camera,
        target
          .clone()
          .addScaledVector(V(4.48 + 0.36 * cos(t * 0.45), 4.19 + 0.32 * sin(t * 0.61), 8.58), size),
        target,
        34,
        phone ? 0.52 : 0.694,
        phone ? 0.325 : 0.481,
      );
      snow(t, root.position, true, 0.92);
      parallax(0.47 + 0.16 * sin(t * 0.14), 0.46);
      return;
    }
    const j = run;
    let remain = dt;
    const slow = j.phase === 'fly' && j.y < SOUP + 8;
    if (slow) remain *= 0.47;
    while (remain > 0 && !j.land) {
      const phase = j.phase,
        step = Math.min(remain, 1 / 120);
      j.step(step, input);
      if (phase !== j.phase) {
        if (j.phase === 'fly') {
          setHUD('fly');
          fx.play('lift', 0.74);
          $('speedUnit').textContent = 'm';
        } else land();
      }
      remain -= step;
    }
    const p = clamp(j.air / 4);
    root.position.set(j.x, j.y + 0.126, 0);
    root.rotation.set(0, 0, j.angle);
    if (j.phase === 'slide') {
      const u = j.t / TOP,
        bend = ease((u - 0.45) / 0.55);
      const lift = j.tap === null ? 0 : Math.sin(clamp((j.t - j.tap) / 0.49) * PI);
      skier.jiggle(t, 0.45 + u * 0.43, 1.86 * lift);
      shadow.position.set(j.x, j.y + 0.05, 0);
      shadow.rotation.y = -j.angle;
      const back = 4.7 + 4.85 * bend;
      const pos = V(
        -back,
        5.65 + Math.max(0, -0.012 * j.x - 0.15) * back,
        12.55 - 8.57 * bend,
      ).multiplyScalar(Math.min(scale, 1.5));
      const look = root.position.clone().add(V(1.2, 0.62, 0));
      cameraRig(camera, root.position.clone().add(pos), look, 42 + 6 * bend, 0.51, 0.48);
      $('speed').textContent = Math.round(j.vx * 3.6);
      $('jumpPin').style.left = clamp(((j.tap ?? j.t) - 2.55) / 2) * 100 + '%';
      if (j.t > JUMP - 0.25 && !wasReady && j.tap === null) {
        wasReady = true;
        fx.play('tap', 0.69);
        $('jumpText').textContent = 'いま、ジャンプ！';
      }
      $('marker').textContent = Math.max(0, -j.x).toFixed(0);
      fx.motion(true, u);
      parallax(0.67 - 0.16 * bend, 0.91 - 0.18 * bend);
      snow(t, root.position, true, 0.79);
    } else if (j.phase === 'fly') {
      const next = ease((p - 0.23) / 0.59),
        zoom = ease((p - 0.77) / 0.25);
      const rot = 0.68 + next * (phone ? 2.29 : 1.84) - zoom * (phone ? 0.29 : 0.43);
      const distance = 12.7 + sin(p * PI) * 12.1;
      const pos = V(cos(rot) * distance, 2.19 + next * 9.17 - zoom * 4.1, sin(rot) * distance).multiplyScalar(
        Math.min(1.44, scale),
      );
      const look = root.position.clone().add(V(0.42 + next * (1 - zoom) * 2, -next * 3 + zoom * 2.82, 0));
      cameraRig(
        camera,
        root.position.clone().add(pos),
        look,
        39 + 6 * next,
        0.5 - (phone ? 0.045 : 0.12) * next * (1 - zoom),
        0.485 - 0.14 * next + 0.113 * zoom,
      );
      skier.jiggle(t, 0.57, Math.exp(-j.air * 3) * sin(14 * j.air) * 1.8);
      for (let i = 0; i < 2; i++) {
        rails[i].rotation.y = (i ? -1 : 1) * (0.12 * ease(p * 7));
      }
      $('speed').textContent = Math.round(j.x);
      $('pitch').textContent = Math.abs((j.angle * 180) / PI).toFixed(0) + '°';
      $('tilt').style.transform = 'rotate(' + -j.angle + 'rad)';
      $('tilt').classList.toggle('level', Math.abs(j.angle) < 0.14);
      $('advice').textContent =
        Math.abs(j.angle) < 0.14 ? '水平をキープ' : j.angle > 0 ? '左で先端を下げる' : '右で先端を上げる';
      snow(t, root.position, j.air < 0.52, 0.82 * (1 - ease(j.air / 0.52)) + 0.26 * (1 - next));
      fx.motion(false, p, j.angle);
      parallax(0.26 + 0.65 * next, 0.34 + 0.65 * next);
    } else {
      const l = j.land,
        prev = age;
      age += dt * (age < 0.48 ? 0.48 : 1);
      const settle = ease(age / 0.85);
      const pose = impact * Math.exp(-4 * age) + 0.16 * sin(10 * age) * Math.exp(-1.6 * age);
      const y = l.hit
        ? 0.17 + 0.94 * Math.exp(-age * 4) * cos(11 * age) + 0.057 * sin(age * 3)
        : 1.79 + Math.abs(sin(age * 10)) * Math.exp(-3 * age);
      root.position.set(j.x, SOUP + y - 0.99, 0);
      root.rotation.set(0, settle * 0.42, pose);
      skier.jiggle(t, 0.27, Math.exp(-age * 4) * sin(age * 20) * 3);
      rails.forEach((r, i) => {
        r.visible = age < 0.95;
        r.position.set(age * 6, -age * 1.35 - 6 * age * age, (i ? -1 : 1) * (0.65 + age * 6));
        r.rotation.x = age * (i ? 1 : -1) * 3;
        r.rotation.z = -age * 1.9;
      });
      const zoom = ease((age - 0.32) / 1.31);
      const ang = mix(1.28, 0.68, zoom);
      const dist = mix(13, 6.8, zoom) * Math.min(scale, 1.5);
      const focus = V(j.x, SOUP + (l.hit ? 0.55 : 1.84), 0);
      const pos = V(dist * cos(ang), dist * (0.59 - 0.21 * zoom), dist * sin(ang));
      cameraRig(
        camera,
        focus.clone().add(pos),
        focus,
        40,
        0.5 + (phone ? 0 : 0.184) * zoom,
        0.48 - (phone ? 0.19 : 0) * zoom,
      );
      snow(t, root.position, false, 0);
      parallax(0.62, 0.78);
      if (age >= 1.72 && !done) {
        done = true;
        finish({
          score: l.score,
          grade: l.grade,
          headline: l.label,
          stat: l.corners,
          unit: ' / 8 角',
          caption: '残った角',
          detail: '飛距離 ' + l.x.toFixed(1) + ' m　｜　着水角 ' + Math.round(Math.abs(l.angle)) + '°',
        });
      }
      remain = age - prev;
    }
    if (j.phase !== 'slide') soup.update(t, age, j.land ? remain : dt);
  }
  return {
    scene,
    home,
    start,
    press,
    render,
    get state() {
      return run;
    },
  };
}
