#!/usr/bin/env node
// Generates rose-colored PWA icons with a white heart shape.
// Uses only Node built-ins — no dependencies.
const { deflateSync } = require('node:zlib');
const { writeFileSync } = require('node:fs');
const { join } = require('node:path');

// CRC32 lookup table
const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const t = Buffer.from(type, 'latin1');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, crc]);
}

// Returns true if pixel (px, py) in an N×N grid falls inside the heart shape
function isInHeart(px, py, N) {
  // Map to [-1.4, 1.4] x [-1.4, 1.4], flip y so heart points upward
  const x = (px / N - 0.5) * 2.8;
  const y = -(py / N - 0.42) * 2.8;
  return Math.pow(x * x + y * y - 1, 3) - x * x * y * y * y < 0;
}

function makePng(N) {
  const R_bg = 244, G_bg = 63, B_bg = 94;   // rose-500 #f43f5e
  const R_fg = 255, G_fg = 255, B_fg = 255; // white heart

  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(N, 0);
  ihdr.writeUInt32BE(N, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB

  const stride = N * 3;
  const raw = Buffer.alloc(N * (stride + 1));

  // Scale heart to ~60% of icon area
  const heartN = N;
  const offset = Math.round(N * 0.20); // padding from edge

  for (let y = 0; y < N; y++) {
    raw[y * (stride + 1)] = 0; // filter: None
    for (let x = 0; x < N; x++) {
      const i = y * (stride + 1) + 1 + x * 3;
      const hx = x - offset;
      const hy = y - offset;
      const inner = N - offset * 2;
      const inHeart = hx >= 0 && hy >= 0 && hx < inner && hy < inner && isInHeart(hx, hy, inner);
      raw[i]     = inHeart ? R_fg : R_bg;
      raw[i + 1] = inHeart ? G_fg : G_bg;
      raw[i + 2] = inHeart ? B_fg : B_bg;
    }
  }

  const idat = deflateSync(raw);

  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

const publicDir = join(__dirname, '..', 'public');
writeFileSync(join(publicDir, 'icon-192.png'), makePng(192));
writeFileSync(join(publicDir, 'icon-512.png'), makePng(512));
writeFileSync(join(publicDir, 'apple-touch-icon.png'), makePng(180));
console.log('Generated public/icon-192.png, icon-512.png, apple-touch-icon.png');
