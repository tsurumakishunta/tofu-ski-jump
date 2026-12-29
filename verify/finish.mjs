import { launch, observe } from './launch.mjs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const b = await launch();
const errors = [];
try {
  for (const mob of [false, true]) {
    const page = await b.newPage({
      viewport: mob ? { width: 375, height: 812 } : { width: 1280, height: 720 },
    });
    observe(page, errors);
    await page.addInitScript(() => localStorage.setItem('kaku.1.ski', '731'));
    await page.goto(pathToFileURL(resolve('shots/test.html')).href + '#ski');
    await page.waitForFunction(() => window.driver != null);
    await page.evaluate(() => window.driver.pause());
    const step = async (time) => page.evaluate((t) => window.driver.step(t), time);
    const pic = async (n) =>
      page.screenshot({ path: 'shots/' + (mob ? 'm-' : '') + n + '.jpg', quality: 96 });
    const click = (s) => page.click('#' + s);
    await click('start');
    await step(11.9);
    await pic('miss');
    assert.equal(await page.innerText('#stat'), '0');
    await click('menu');
    assert.equal(await page.innerText('#best'), '731');
    assert.equal(await page.title(), '豆腐スキージャンプ');
    const widths = mob
      ? [
          [320, 568],
          [430, 932],
          [768, 1024],
        ]
      : [
          [1024, 768],
          [844, 390],
          [1200, 900],
          [1680, 768],
        ];
    for (const [width, height] of widths) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(140);
      await step(0.14);
      await pic('size' + width);
      const fits = await page.evaluate(() => {
        const bb = (s) => document.querySelector(s).getBoundingClientRect();
        return (
          bb('#home').top > bb('.record').bottom - 1 &&
          bb('#home').bottom <= innerHeight &&
          bb('#start').left >= 0 &&
          bb('#how').right <= innerWidth
        );
      });
      console.log(width, height, fits);
      assert.ok(fits);
    }
    await page.close();
  }
  assert.equal(errors.length, 0);
} finally {
  await b.close();
}
