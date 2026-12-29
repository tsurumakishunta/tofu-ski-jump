import { launch, observe } from './launch.mjs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const b = await launch(),
  mob = process.argv.includes('--mobile'),
  show = process.argv.includes('--titles');
try {
  const page = await b.newPage({
    viewport: mob ? { width: 390, height: 844 } : { width: 1366, height: 768 },
    hasTouch: mob,
  });
  observe(page);
  page.setDefaultTimeout(12000);
  await page.goto(pathToFileURL(resolve('shots/test.html')).href);
  await page.waitForFunction(() => window.driver != null);
  await page.evaluate(() => window.driver.pause());
  const step = async (time) => page.evaluate((t) => window.driver.step(t), time);
  const pic = async (label, time = 0) => {
    await step(time);
    console.log(
      label,
      await page.evaluate(() => {
        let s = window.driver.state;
        return [window.driver.draw, s?.phase, s?.t, s?.x, s?.land?.corners];
      }),
    );
    await page.screenshot({ path: 'shots/' + (mob ? 'm-' : '') + label + '.jpg', quality: 94 });
  };
  const click = (s) => page.click('#' + s);
  await pic('home', 0.7);
  if (show) {
    await click('how');
    await pic('help');
  } else {
    await click('start');
    await pic('slope', 0.2);
    await pic('speed', 2.2);
    await pic('kick', 1.81);
    await page.keyboard.press('Space');
    await pic('jump', 0.61);
    await pic('air', 1.37);
    await pic('approach', 1.31);
    await pic('soup', 0.88);
    await pic('splash', 0.42);
    await pic('end', 2.6);
  }
} finally {
  await b.close();
}
