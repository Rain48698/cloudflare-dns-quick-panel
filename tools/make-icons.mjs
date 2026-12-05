// 生成扩展图标（橙色圆角底 + 白色云朵），无第三方依赖。
// 用法：node tools/make-icons.mjs
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'extension', 'icons');
mkdirSync(outDir, { recursive: true });

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([length, typeBuf, data, crc]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0; // filter: none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function insideRoundRect(x, y, x0, y0, x1, y1, r) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = Math.min(Math.max(x, x0 + r), x1 - r);
  const cy = Math.min(Math.max(y, y0 + r), y1 - r);
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}

const CLOUD_CIRCLES = [
  [0.36, 0.585, 0.185],
  [0.53, 0.455, 0.235],
  [0.705, 0.575, 0.17],
];

function insideCloud(x, y) {
  for (const [cx, cy, r] of CLOUD_CIRCLES) {
    if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) return true;
  }
  return insideRoundRect(x, y, 0.185, 0.575, 0.815, 0.75, 0.085);
}

const TOP = [249, 161, 56];
const BOTTOM = [228, 94, 6];
const WHITE = [255, 255, 255];

function renderIcon(size) {
  const samples = 4;
  const rgba = Buffer.alloc(size * size * 4);

  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let bgCover = 0;
      let cloudCover = 0;

      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const x = (px + (sx + 0.5) / samples) / size;
          const y = (py + (sy + 0.5) / samples) / size;
          if (insideRoundRect(x, y, 0, 0, 1, 1, 0.22)) bgCover += 1;
          if (insideCloud(x, y)) cloudCover += 1;
        }
      }

      const total = samples * samples;
      const bg = bgCover / total;
      const cloud = Math.min(cloudCover / total, bg);
      const t = (py + 0.5) / size;
      const bgRgb = TOP.map((channel, i) => Math.round(channel + (BOTTOM[i] - channel) * t));
      const mix = bgRgb.map((channel, i) => Math.round(channel * (1 - cloud) + WHITE[i] * cloud));
      const offset = (py * size + px) * 4;
      rgba[offset] = mix[0];
      rgba[offset + 1] = mix[1];
      rgba[offset + 2] = mix[2];
      rgba[offset + 3] = Math.round(bg * 255);
    }
  }

  return encodePng(size, size, rgba);
}

for (const size of [16, 32, 48, 128]) {
  const file = join(outDir, `icon${size}.png`);
  writeFileSync(file, renderIcon(size));
  console.log(`wrote ${file}`);
}

// Edge Partner Center 常用的 300×300 商店图标
const storeDir = join(root, 'store');
mkdirSync(storeDir, { recursive: true });
const storeIcon = join(storeDir, 'icon-300.png');
writeFileSync(storeIcon, renderIcon(300));
console.log(`wrote ${storeIcon}`);
