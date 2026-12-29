// Record the in-engine images and sound effects using the same frame interval.
import { launch, observe } from './launch.mjs';
import { resolve } from 'node:path';
import { copyFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { prepareAudio, saveMix } from './offline-audio.mjs';
import { spawn, spawnSync } from 'node:child_process';
import ffmpeg from '@ffmpeg-installer/ffmpeg';
import { once } from 'node:events';
import assert from 'node:assert/strict';
const browser = await launch();
const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const session = await p.context().newCDPSession(p);
const errors = [];
observe(p, errors);
const rate = 30;
const clip = [39, 127, 234];
await prepareAudio(p, clip.reduce((a, b) => a + b, 0) / rate);
const proc = spawn(
  ffmpeg.path,
  [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-f',
    'image2pipe',
    '-vcodec',
    'mjpeg',
    '-r',
    String(rate),
    '-i',
    'pipe:0',
    '-an',
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '17',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    'shots/action.mp4',
  ],
  { windowsHide: true, stdio: ['pipe', 'ignore', 'inherit'] },
);
const done = once(proc, 'exit');
let frames = 0;
async function record(n) {
  for (let i = 0; i < n; i++) {
    await p.evaluate((dt) => {
      const { state } = window.driver;
      if (state?.phase === 'fly') {
        const error = state.angle + 0.36 * state.av;
        for (const code of ['ArrowLeft', 'ArrowRight']) {
          const pressed = code === 'ArrowLeft' ? error > 0.045 : error < -0.045;
          document.body.dispatchEvent(
            new KeyboardEvent(pressed ? 'keydown' : 'keyup', { code, bubbles: true }),
          );
        }
      }
      window.driver.step(dt);
      window.frameTime += dt;
    }, 1 / rate);
    const { data } = await session.send('Page.captureScreenshot', {
      format: 'jpeg',
      quality: 94,
      optimizeForSpeed: true,
    });
    if (!proc.stdin.write(Buffer.from(data, 'base64'))) await once(proc.stdin, 'drain');
    if (++frames % 150 === 0) console.log('rendered', frames / rate, 'seconds');
  }
}
async function click(id) {
  await p.evaluate((id) => document.getElementById(id).click(), id);
}
try {
  await p.goto(pathToFileURL(resolve('shots/test.html')).href);
  await p.waitForFunction(() => !!window.driver);
  await p.evaluate(() => window.driver.pause());
  await p.addStyleTag({ content: '*{transition:none!important}' });
  await record(clip[0]);
  await click('start');
  await record(clip[1]);
  await p.keyboard.press('Space');
  await record(clip[2]);
  assert.equal(await p.innerText('#stat'), '8');
  assert.equal(errors.length, 0);
  const rms = await saveMix(p, 'shots/preview.wav');
  assert.equal(rms(0, 1.25), 0);
  assert.ok(rms(1.31, 1.53) > 0.01 && rms(4.65, 5.2) > 0.02, 'start and slide');
  assert.ok(rms(5.92, 6.2) > 0.02 && rms(7.4, 8.4) > 0.01, 'jump and flight');
  assert.ok(rms(9.8, 10.6) > 0.03, 'landing');
  console.log(frames, 'frames');
} finally {
  proc.stdin.end();
  const [exit] = await done;
  await browser.close();
  assert.equal(exit, 0);
}
const mux = spawnSync(
  ffmpeg.path,
  [
    '-y',
    '-loglevel',
    'error',
    '-i',
    'shots/action.mp4',
    '-i',
    'shots/preview.wav',
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-movflags',
    '+faststart',
    'preview.mp4',
  ],
  { windowsHide: true, stdio: 'inherit' },
);
assert.equal(mux.status, 0);
copyFileSync('preview.mp4', 'docs/preview.mp4');
