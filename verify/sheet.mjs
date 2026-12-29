import sharp from 'sharp';
const names = process.argv.slice(2);
const imgs = await Promise.all(
  names.map(async (n, i) => ({
    input: await sharp('shots/' + n + '.jpg')
      .resize(622, 350)
      .toBuffer(),
    left: (i % 2) * 622,
    top: Math.floor(i / 2) * 350,
  })),
);
await sharp({
  create: { width: 1244, height: Math.ceil(names.length / 2) * 350, channels: 3, background: '#223355' },
})
  .composite(imgs)
  .jpeg({ quality: 92 })
  .toFile('shots/inspect.jpg');
