import fs from 'node:fs';
import { build } from 'esbuild';
import subset from 'subset-font';
import sharp from 'sharp';
const read = (p) => fs.readFileSync(p, 'utf8');
const data = (type, b) => 'data:' + type + ';base64,' + b.toString('base64');
const source = fs
  .readdirSync('src')
  .map((f) => read('src/' + f))
  .join('');
const chars = [...new Set(source + '０１２３４５６７８９角？…0123456789')].join('');
async function font(n) {
  const b = fs.readFileSync(
    'node_modules/@fontsource/noto-sans-jp/files/noto-sans-jp-japanese-' + n + '-normal.woff2',
  );
  return data('font/woff2', await subset(b, chars, { targetFormat: 'woff2' }));
}
const alps = data('image/webp', await sharp('assets/alps.png').webp({ quality: 94 }).toBuffer());
const fonts = ['@fontsource/noto-sans-jp', '@fontsource/barlow-condensed'];
const css = read('src/style.css')
  .replace('__JP__', await font(900))
  .replace('__MEDIUM__', await font(600))
  .replace(
    '__RACE__',
    data(
      'font/woff2',
      fs.readFileSync(
        'node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-700-italic.woff2',
      ),
    ),
  );
const {
  outputFiles: [js],
} = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  loader: { '.mp3': 'base64' },
  write: false,
  target: 'es2020',
  format: 'iife',
  minify: true,
  legalComments: 'none',
  define: { TEST_DRIVER: process.argv.includes('--test') ? 'true' : 'false' },
});
const notices = ['three', ...fonts].map((n) => read('node_modules/' + n + '/LICENSE')).join('\n');
const html = read('src/game.html')
  .replace('__ALPS__', alps)
  .replace('__STYLE__', () => css)
  .replace('__BUNDLE__', () => js.text.replace(/<\/script/gi, '<\\/script'))
  .replace('</head>', () => '<!--\n' + notices.replaceAll('--', '—') + '-->\n</head>');
const test = process.argv.includes('--test');
const output = test ? 'shots/test.html' : 'docs/index.html';
fs.mkdirSync('docs', { recursive: true });
fs.mkdirSync('shots', { recursive: true });
fs.writeFileSync(output, html);
// Keep the existing local launch file in sync with GitHub Pages.
if (!test) fs.copyFileSync(output, 'index.html');
console.log(output, (Buffer.byteLength(html) / 1024 / 1024).toFixed(2) + ' MB');
