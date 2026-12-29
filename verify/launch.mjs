import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
export const entry = process.env.GAME_URL || pathToFileURL(resolve('docs/index.html')).href;
export async function launch() {
  const path = [
    process.env.CHROME,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].find((p) => p && existsSync(p));
  return chromium.launch({
    headless: true,
    executablePath: path,
    args: ['--enable-unsafe-swiftshader', '--no-first-run'],
  });
}
export function observe(page, errors = []) {
  page.on('pageerror', (err) => {
    console.log('error', err);
    errors.push(err);
  });
  page.on('console', (m) => {
    if (m.type() !== 'debug') console.log(m.type(), m.text().slice(0, 1400));
    if (m.type() === 'error') errors.push(m.text());
  });
}
