import { launch, entry, observe } from './launch.mjs';
import assert from 'node:assert/strict';
const mobile = process.argv.includes('--mobile');
const browser = await launch();
const viewport = mobile ? { width: 390, height: 844 } : { width: 1366, height: 768 };
const p = await browser.newPage({ viewport, hasTouch: mobile });
const c = mobile ? await p.context().newCDPSession(p) : null;
const external = [],
  errors = [];
p.on('request', (r) => {
  if (r.url().startsWith('http') && r.url() !== entry.split('#')[0]) external.push(r.url());
});
observe(p, errors);
const shot = (name) =>
  p.screenshot({ path: 'shots/' + (mobile ? 'phone-' : 'desktop-') + name + '.jpg', quality: 94 });
const click = (id) => (mobile ? p.tap('#' + id) : p.click('#' + id));
const touch = (type, x = 115, y = 308) =>
  c.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1, radiusX: 2, radiusY: 2 }],
  });
const down = async (key = 'Space', x = 30) =>
  mobile ? touch('touchStart', x, Math.round(viewport.height * 0.52)) : p.keyboard.down(key);
const up = async (key = 'Space') => (mobile ? touch('touchEnd') : p.keyboard.up(key));
try {
  await p.goto(entry);
  await p.waitForSelector('#loading', { state: 'hidden' });
  await p.waitForTimeout(440);
  assert.equal(await p.title(), '豆腐スキージャンプ');
  assert.equal(await p.locator('nav').count(), 0);
  assert.equal(await p.innerText('#start'), 'スタート');
  await shot('menu');
  await click('sound');
  assert.equal(await p.getAttribute('#sound', 'aria-label'), '音を出す');
  await click('sound');
  await click('how');
  await shot('guide');
  await click('continue');
  await p.waitForSelector('body[data-stage="slide"]');
  await click('pauseBtn');
  const speed = await p.innerText('#speed');
  await p.waitForTimeout(220);
  assert.equal(await p.innerText('#speed'), speed);
  await click('continue');
  await p.evaluate(() => {
    window.framesObserved = [];
    requestAnimationFrame(function track(t) {
      window.framesObserved.push(t);
      if (document.body.dataset.page === 'play') requestAnimationFrame(track);
    });
  });
  await p.waitForFunction(() => parseFloat(document.querySelector('#jumpPin').style.left) > 81);
  await down();
  await up();
  await p.waitForSelector('body[data-stage="fly"]');
  // A series of short taps nudges the skis towards the horizontal.
  for (let i = 0; i < 38; i++) {
    const [phase, angle] = await p.evaluate(() => [
      document.body.dataset.stage,
      -parseFloat(document.querySelector('#tilt').style.transform.slice(7)),
    ]);
    if (phase !== 'fly') break;
    if (Math.abs(angle) > 0.072) {
      const key = angle > 0 ? 'ArrowLeft' : 'ArrowRight';
      await down(key, angle > 0 ? 52 : viewport.width - 52);
      await p.waitForTimeout(76);
      await up(key);
    }
    await p.waitForTimeout(98);
  }
  await p.waitForSelector('body[data-page=result]');
  await p.waitForTimeout(350);
  await shot('tofu');
  const report = await p.evaluate(() => {
    const a = window.framesObserved;
    return [
      document.querySelector('#stat').innerText,
      document.querySelector('#points').innerText,
      Math.round(((a.length - 1) * 1000) / (a.at(-1) - a[0])),
    ];
  });
  console.log('corners, points, frames per second', report);
  assert.ok(Number(report[0]) >= 5);
  await click('retry');
  await p.waitForSelector('#jump');
  await click('pauseBtn');
  await click('quit');
  assert.ok(Number(await p.innerText('#best')) >= 500);
  await p.reload();
  await p.waitForSelector('#loading', { state: 'hidden' });
  assert.equal(await p.innerText('#best'), report[1]);
  assert.deepEqual(external, []);
  assert.equal(errors.length, 0);
  console.log('PASS', mobile ? 'touch' : 'desktop');
} finally {
  await browser.close();
}
