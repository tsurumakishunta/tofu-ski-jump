// Run the game's own mix against the video frame clock in an isolated test browser.
import { spawnSync } from 'node:child_process';
import ffmpeg from '@ffmpeg-installer/ffmpeg';
import assert from 'node:assert/strict';

export async function prepareAudio(page, seconds) {
  await page.addInitScript((duration) => {
    window.frameTime = 0;
    window.AudioContext = class extends OfflineAudioContext {
      constructor() {
        super(2, Math.round(duration * 48000), 48000);
        window.audioMix = this;
      }
      get currentTime() {
        return window.frameTime;
      }
      async resume() {}
    };
  }, seconds);
}
export async function saveMix(page, file) {
  const { encoded, peak } = await page.evaluate(async () => {
    const mix = await window.audioMix.startRendering();
    const pcm = new Int16Array(mix.length * 2);
    let peak = 0;
    for (let ch = 0; ch < 2; ch++) {
      const data = mix.getChannelData(ch);
      for (let i = 0; i < data.length; i++) {
        peak = Math.max(peak, Math.abs(data[i]));
        pcm[i * 2 + ch] = Math.round(data[i] * 32767);
      }
    }
    const bytes = new Uint8Array(pcm.buffer);
    let str = '';
    for (let i = 0; i < bytes.length; i += 16384) str += String.fromCharCode(...bytes.subarray(i, i + 16384));
    return { encoded: btoa(str), peak };
  });
  assert.ok(peak > 0.12 && peak < 1, 'missing or clipped mix, peak ' + peak);
  const pcm = Buffer.from(encoded, 'base64');
  const result = spawnSync(
    ffmpeg.path,
    ['-loglevel', 'error', '-y', '-f', 's16le', '-ar', '48000', '-ac', '2', '-i', 'pipe:0', file],
    { windowsHide: true, input: pcm },
  );
  assert.equal(result.status, 0);
  console.log('Audio peak', (20 * Math.log10(peak)).toFixed(1), 'dBFS');
  return function rms(from, to) {
    let sum = 0,
      count = 0;
    for (let k = Math.round(from * 48000) * 4; k < Math.min(pcm.length, Math.round(to * 48000) * 4); k += 2) {
      sum += (pcm.readInt16LE(k) / 32768) ** 2;
      count++;
    }
    return Math.sqrt(sum / count);
  };
}
