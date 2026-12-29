import binding from '../assets/foley/binding.mp3';
import glide from '../assets/foley/glide.mp3';
import wind from '../assets/foley/wind.mp3';
import tap from '../assets/foley/tap.mp3';
import push from '../assets/foley/push.mp3';
import lift from '../assets/foley/lift.mp3';
import splash from '../assets/foley/splash.mp3';
import rim from '../assets/foley/rim.mp3';

// Pre-decode the embedded samples without opening a playback device.
// Only a user gesture starts the live context, including on touch devices.
async function loadSamples() {
  const decoder = new OfflineAudioContext(2, 1, 48000);
  const clips = { binding, glide, wind, tap, push, lift, splash, rim };
  const samples = {};
  await Promise.all(
    Object.entries(clips).map(async ([key, data]) => {
      const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
      samples[key] = await decoder.decodeAudioData(bytes.buffer);
    }),
  );
  return samples;
}

export function makeFX() {
  let ctx, master, samples, skis, breeze, pauseTimer;
  let muted = false,
    paused = false;
  const voices = new Set();
  const ready = loadSamples()
    .then((bank) => {
      samples = bank;
    })
    .catch((err) => console.warn('効果音を読み込めませんでした', err));

  function unlock() {
    if (!samples || !window.AudioContext || paused) return;
    if (!ctx) {
      ctx = new AudioContext({ latencyHint: 'interactive' });
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 1;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {});
  }
  function updateLevel() {
    if (ctx) master.gain.setTargetAtTime(paused || muted ? 0 : 1, ctx.currentTime, 0.007);
  }
  function pause(value) {
    paused = value;
    clearTimeout(pauseTimer);
    if (!ctx) return;
    if (paused) {
      // Fade before suspending so a pause also freezes a partly played splash.
      pauseTimer = setTimeout(() => ctx.suspend().catch(() => {}), 60);
    } else unlock();
    updateLevel();
  }
  function toggle() {
    muted = !muted;
    if (!muted) unlock();
    updateLevel();
    if (!muted) play('tap', 0.42);
    return muted;
  }
  function play(name, level = 1, speed = 1, loopSeconds = 0) {
    if (!ctx || (!loopSeconds && muted)) return;
    const source = ctx.createBufferSource();
    source.buffer = samples[name];
    source.playbackRate.value = speed;
    if (loopSeconds) {
      // Both noise beds include 120 ms of overlapping audio at either end.
      source.loop = true;
      source.loopStart = 0.12;
      source.loopEnd = source.loopStart + loopSeconds;
    }
    const gain = ctx.createGain();
    gain.gain.value = level;
    source.connect(gain).connect(master);
    const voice = { source, level: gain.gain };
    voices.add(voice);
    source.onended = () => {
      voices.delete(voice);
      gain.disconnect();
      source.disconnect();
    };
    source.start(ctx.currentTime, source.loopStart);
    return voice;
  }
  function fadeOut(voice) {
    if (!voice || !voices.delete(voice)) return;
    const t = ctx.currentTime;
    if (paused) {
      // Drop the old run before resuming the master bus, without a burst of snow.
      voice.source.stop(t);
      return;
    }
    voice.level.setTargetAtTime(0, t, 0.014);
    voice.source.stop(t + 0.095);
  }
  function stop() {
    voices.forEach(fadeOut);
    skis = breeze = null;
  }
  function motion(onSnow, progress, tilt = 0) {
    if (!ctx) return;
    const now = ctx.currentTime;
    breeze ??= play('wind', 0, 0.8, 6.6);
    if (onSnow) {
      skis ??= play('glide', 0, 0.73, 5.8);
      skis.level.setTargetAtTime(0.23 + 0.38 * progress, now, 0.07);
      skis.source.playbackRate.setTargetAtTime(0.73 + 0.39 * progress, now, 0.1);
      breeze.level.setTargetAtTime(0.04 + 0.17 * progress ** 2, now, 0.11);
      breeze.source.playbackRate.setTargetAtTime(0.8 + 0.23 * progress, now, 0.13);
    } else {
      if (skis) {
        fadeOut(skis);
        skis = null;
      }
      // The camera pulls away at the apex and closes in on the descent.
      const distance = Math.sin(progress * Math.PI);
      const turbulence = Math.min(1, Math.abs(tilt));
      const level = 0.39 - 0.15 * distance + 0.06 * turbulence;
      breeze.level.setTargetAtTime(level * Math.min(1, (1 - progress) * 9), now, 0.085);
      breeze.source.playbackRate.setTargetAtTime(1.07 - 0.15 * distance + 0.06 * turbulence, now, 0.15);
    }
  }
  return { ready, unlock, play, motion, pause, toggle, stop };
}
