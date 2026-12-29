import { launch, observe } from './launch.mjs';
import { prepareAudio, saveMix } from './offline-audio.mjs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const browser = await launch();
try {
  const p = await browser.newPage({ viewport: { width: 640, height: 360 } });
  const errors = [];
  observe(p, errors);
  await prepareAudio(p, 13);
  await p.goto(pathToFileURL(resolve('shots/test.html')).href);
  await p.waitForFunction(() => !!window.driver);
  const hit = await p.evaluate(() => {
    const click = (id) => document.getElementById(id).click();
    window.driver.pause();
    const advance = (ticks) => {
      for (let i = 0; i < ticks; i++) {
        window.driver.step(1 / 30);
        window.frameTime += 1 / 30;
      }
    };
    click('start');
    advance(15);
    click('sound');
    advance(15);
    click('sound');
    advance(15);
    click('pauseBtn');
    window.frameTime += 0.5;
    click('quit');
    window.frameTime += 0.3;
    click('start');
    advance(250);
    for (let i = 0; i < 20 && !window.driver.state.land; i++) advance(1);
    const t = window.frameTime;
    advance(50);
    return { t, hit: window.driver.state.land.hit };
  });
  assert.equal(hit.hit, false);
  const rms = await saveMix(p, 'shots/rim.wav');
  assert.ok(rms(0, 0.3) > 0.01, 'start sample');
  assert.equal(rms(0.64, 0.99), 0, 'muted run');
  assert.ok(rms(1.17, 1.43) > 0.01, 'resumed run');
  assert.equal(rms(1.64, 1.98), 0, 'pause');
  assert.equal(rms(1.98, 2.29), 0, 'no stale slide audio on quit');
  assert.ok(rms(2.35, 2.7) > 0.01, 'restarted');
  assert.ok(rms(hit.t - 0.1, hit.t + 0.19) > 0.02, 'bowl strike');
  assert.equal(rms(hit.t + 1.48, 12.98), 0, 'wind and impact end');
  assert.equal(errors.length, 0);
  console.log('PASS mute, pause, quit, restart, rim impact, quiet tail');
} finally {
  await browser.close();
}
