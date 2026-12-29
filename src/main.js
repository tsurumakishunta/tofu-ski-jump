import * as T from 'three';
import { skiGame } from './ski.js';
import { makeFX } from './fx.js';

const $ = (s) => document.getElementById(s);
const body = document.body,
  dlg = $('dialog');
const fx = makeFX();
const help = [
  [
    '赤いゾーンで踏み切る',
    '自動で滑り出します。白い線が赤いゾーンに入ったら、タップかスペースキーでジャンプ。早すぎるとお椀まで届きません。',
  ],
  [
    '空中で水平を保つ',
    '画面の左半分を押すと板の先が下がり、右半分で上がります。← → キーにも対応。短く押して角度を 0° に近づけよう。',
  ],
  [
    '八つの角を残す',
    '味噌汁に水平に着水すると高得点。角一つにつき100点、中心に近いほど最大100点のボーナス。満点は900点です。',
  ],
];
const camera = new T.PerspectiveCamera(41, innerWidth / innerHeight, 0.035, 410);
let renderer,
  game,
  page = 'home',
  anim = 0,
  prev = 0,
  pressed = null,
  axis = 0,
  stepMode = false;
const keys = new Set();
const recordKey = 'tofu-ski-jump.best';
let bestScore = 0;
try {
  bestScore = Number(localStorage.getItem(recordKey) ?? localStorage.getItem('kaku.1.ski')) || 0;
} catch {}
const env = {
  camera,
  img: $('alps'),
  fx,
  setHUD(stage) {
    body.dataset.stage = stage;
    $('phase').textContent = {
      slide: '助走',
      fly: '姿勢制御',
      land: '判定',
    }[stage];
  },
  parallax(x, y) {
    $('alps').style.transform = 'translate3d(' + (0.5 - x) * 9 + '%, ' + (0.5 - y) * 13 + '%,0)';
  },
  finish(result) {
    clearInput();
    setPage('result');
    const { score, grade, headline, stat, unit, caption, detail } = result;
    Object.entries({
      headline,
      stat,
      unit,
      caption,
      detail,
      rankLabel: 'RANK  ' + grade,
      points: score.toLocaleString('ja-JP'),
    }).forEach(([id, text]) => ($(id).textContent = text));
    const record = score > bestScore;
    $('newBest').hidden = !record;
    if (record) {
      bestScore = score;
      try {
        localStorage.setItem(recordKey, String(score));
      } catch {}
    }
  },
};
function clearInput() {
  axis = 0;
  pressed = null;
  keys.clear();
  $('noseDown').classList.remove('pressed');
  $('noseUp').classList.remove('pressed');
}
function setPage(v) {
  page = v;
  body.dataset.page = v;
  document.activeElement?.blur();
}
function start() {
  closeDialog({ discardRun: true });
  clearInput();
  setPage('play');
  fx.unlock();
  game.start();
  prev = performance.now();
}
function menu() {
  closeDialog({ discardRun: true });
  clearInput();
  game.home();
  setPage('home');
  $('best').textContent = bestScore ? bestScore.toLocaleString('ja-JP') : '—';
}
function closeDialog({ discardRun = false } = {}) {
  if (!dlg.open) return;
  dlg.close();
  if (discardRun) fx.stop();
  fx.pause(false);
  prev = performance.now();
  document.activeElement?.blur();
}
function showDialog() {
  const isPlay = page === 'play';
  if (dlg.open || !game) return;
  clearInput();
  fx.pause(true);
  $('dialogKicker').textContent = isPlay ? 'PAUSE' : 'HOW TO PLAY';
  $('dialogTitle').textContent = isPlay ? '一時停止' : '遊び方';
  $('continue').textContent = isPlay ? 'つづける' : 'スタート';
  $('quit').hidden = $('restart').hidden = !isPlay;
  $('info').innerHTML = help
    .map(
      ([h, p], i) =>
        '<article><span>0' +
        (i + 1) +
        '</span><div><strong>' +
        h +
        '</strong><p>' +
        p +
        '</p></div></article>',
    )
    .join('');
  dlg.showModal();
}
function resize() {
  const w = innerWidth,
    h = innerHeight;
  renderer.setPixelRatio(Math.min(2, devicePixelRatio, Math.sqrt(2600000 / (w * h))));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
}
function update(dt) {
  if (!dlg.open) {
    anim += dt;
    const input =
      axis ||
      Number(keys.has('ArrowRight') || keys.has('KeyD')) - Number(keys.has('ArrowLeft') || keys.has('KeyA'));
    game.render(dt, anim, input);
  }
  renderer.render(game.scene, camera);
}
function tick(now) {
  const dt = Math.max(0, Math.min(0.059, (now - prev) / 1000));
  prev = now;
  if (!document.hidden && !stepMode) update(dt);
  requestAnimationFrame(tick);
}
function listen() {
  $('start').onclick = $('retry').onclick = $('restart').onclick = start;
  $('sound').onclick = () => {
    const muted = fx.toggle();
    $('sound')
      .querySelector('use')
      .setAttribute('href', muted ? '#soundOff' : '#soundOn');
    $('sound').setAttribute('aria-label', muted ? '音を出す' : '音を消す');
  };
  $('fullscreen').hidden = !document.fullscreenEnabled;
  $('fullscreen').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {}
  };
  document.onfullscreenchange = () => {
    $('fullscreen')
      .querySelector('use')
      .setAttribute('href', document.fullscreenElement ? '#shrink' : '#expand');
    $('fullscreen').setAttribute('aria-label', document.fullscreenElement ? '全画面を終了' : '全画面');
  };
  $('menu').onclick = $('quit').onclick = menu;
  $('pauseBtn').onclick = $('how').onclick = showDialog;
  $('continue').onclick = () => (page === 'home' ? start() : closeDialog());
  $('close').onclick = () => closeDialog();
  dlg.oncancel = (e) => {
    e.preventDefault();
    closeDialog();
  };
  document.addEventListener('pointerdown', (e) => {
    fx.unlock();
    if (dlg.open || page !== 'play' || pressed !== null || e.button !== 0) return;
    const btn = e.target.closest('button');
    if (btn && !['noseDown', 'noseUp'].includes(btn.id)) return;
    e.preventDefault();
    pressed = e.pointerId;
    if (e.target.setPointerCapture) e.target.setPointerCapture(e.pointerId);
    if (game.state.phase === 'fly') {
      axis = e.clientX > innerWidth / 2 ? 1 : -1;
      $(axis > 0 ? 'noseUp' : 'noseDown').classList.add('pressed');
    } else game.press();
  });
  document.addEventListener('pointerup', (e) => {
    if (e.pointerId !== pressed) return;
    clearInput();
  });
  document.addEventListener('pointercancel', clearInput);
  document.addEventListener('keydown', (e) => {
    const k = e.code;
    if (dlg.open) return;
    if (e.ctrlKey || e.metaKey || e.altKey || !game) return;
    if (k === 'KeyP' || k === 'Escape') {
      if (page === 'play') showDialog();
      else if (page === 'result') menu();
      return;
    }
    if (e.target.matches('button:focus-visible') && (k === 'Enter' || (k === 'Space' && page !== 'play')))
      return;
    if (!['KeyA', 'KeyD', 'KeyR', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter'].includes(k)) return;
    e.preventDefault();
    if (e.repeat) return;
    fx.unlock();
    keys.add(k);
    if (k === 'KeyR' && page !== 'home') return start();
    if (k === 'Space' || k === 'Enter') {
      if (page !== 'play') return start();
      game.press();
    }
  });
  document.addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('resize', resize);
  addEventListener('blur', () => {
    if (page === 'play' && !dlg.open) showDialog();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && page === 'play') showDialog();
  });
}
async function init() {
  await Promise.all([
    $('alps').decode(),
    fx.ready,
    document.fonts.load('italic 700 36px Race'),
    document.fonts.load('900 30px JP'),
    document.fonts.load('600 14px JP'),
  ]);
  renderer = new T.WebGLRenderer({
    canvas: $('world'),
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0, 0);
  resize();
  game = skiGame(env);
  menu();
  listen();
  update(0);
  $('loading').hidden = true;
  prev = performance.now();
  if (TEST_DRIVER) {
    window.driver = {
      get state() {
        return game.state;
      },
      step(t) {
        stepMode = true;
        while (t > 0) {
          const d = Math.min(t, 1 / 60);
          game.render(d, (anim += d), axis || Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft')));
          t -= d;
        }
        update(0);
      },
      resume() {
        stepMode = false;
      },
      pause() {
        stepMode = true;
      },
      get draw() {
        return renderer.info.render.calls;
      },
    };
  }
  requestAnimationFrame(tick);
}
init().catch((e) => {
  console.error(e);
  $('loadText').textContent = '3Dを開始できませんでした。WebGL 2 対応のブラウザで開いてください。';
});
