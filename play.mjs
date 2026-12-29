// Serve only the bundled game to browsers on this machine. No directory listing.
import { createServer } from 'node:http';
import { readFile, access } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';

const host = '127.0.0.1';
const port = 41735;
const address = 'http://' + host + ':' + port + '/';
const file = fileURLToPath(new URL('docs/index.html', import.meta.url));
const marker = 'kaku-games-1';

async function serve() {
  await access(file);
  const server = createServer(async (req, res) => {
    if (req.headers.host !== host + ':' + port ||
        !['GET', 'HEAD'].includes(req.method) ||
        !['/', '/index.html'].includes(req.url.split('?')[0])) {
      res.writeHead(404).end();
      return;
    }
    try {
      const data = await readFile(file);
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Length': data.length,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'X-Kaku-Game': marker
      });
      res.end(req.method === 'HEAD' ? undefined : data);
      idle.refresh();
    } catch {
      res.writeHead(503).end('Cannot read index.html');
    }
  });
  const idle = setTimeout(() => server.close(), 8 * 60 * 60 * 1000);
  idle.unref();
  server.on('error', (err) => {
    if (err.code !== 'EADDRINUSE') throw err;
    process.exitCode = 1;
  });
  server.listen(port, host, () => console.log(address));
}

async function running() {
  try {
    const response = await fetch(address, { method: 'HEAD', signal: AbortSignal.timeout(600), redirect: 'error' });
    return response.ok && response.headers.get('x-kaku-game') === marker;
  } catch {
    return false;
  }
}

function launch(binary, args) {
  const child = spawn(binary, args, { detached: true, windowsHide: binary === process.execPath, stdio: 'ignore' });
  child.unref();
}

async function open() {
  if (!await running()) {
    launch(process.execPath, [fileURLToPath(import.meta.url), '--serve']);
    for (let i = 0; i < 24 && !await running(); i++) await wait(100);
  }
  // The file is also playable directly if the port is occupied.
  const target = await running() ? address : file;
  const roots = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean);
  for (const relative of ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe']) {
    for (const root of roots) {
      const browser = join(root, relative);
      try { await access(browser); } catch { continue; }
      launch(browser, ['--new-tab', target]);
      return;
    }
  }
  if (target === address) launch('explorer.exe', [address]);
  else throw new Error('Open docs/index.html in a browser.');
}

if (process.argv.includes('--open')) await open();
else await serve();
