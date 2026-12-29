/* Gera os ícones PWA do Planner da Scarlet 2027 (tema Bordô, Vinho e Magenta) em Node puro.
   Uso: node scripts/gerar-icones.js */
'use strict';
var zlib = require('zlib');
var fs = require('fs');
var path = require('path');

function crc32(buf) {
  var c, table = crc32._t;
  if (!table) {
    table = crc32._t = [];
    for (var n = 0; n < 256; n++) {
      c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      table[n] = c >>> 0;
    }
  }
  c = 0xFFFFFFFF;
  for (var i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function chunk(type, data) {
  var len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  var t = Buffer.from(type, 'ascii');
  var body = Buffer.concat([t, data]);
  var crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePNG(width, height, rgba) {
  var sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  var ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  var stride = width * 4;
  var raw = Buffer.alloc((stride + 1) * height);
  for (var y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }
  var idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function mix(a, b, t) { return a + (b - a) * t; }
function cov(d, aa) { return clamp(0.5 - d / aa, 0, 1); }

function roundRectDist(px, py, cx, cy, hw, hh, r) {
  var dx = Math.abs(px - cx) - (hw - r);
  var dy = Math.abs(py - cy) - (hh - r);
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
}

function buildIcon(size, maskable) {
  var rgba = Buffer.alloc(size * size * 4);
  var aa = Math.max(1.2, size / 180);
  var pad = maskable ? size * 0.12 : 0;
  var inner = size - pad * 2;
  var cx = size / 2;
  var cy = size / 2;

  for (var y = 0; y < size; y++) {
    for (var x = 0; x < size; x++) {
      var idx = (y * size + x) * 4;
      var t = clamp((x + y) / (size * 2), 0, 1);
      var r = mix(61, 194, t * 0.85);
      var g = mix(7, 24, t * 0.85);
      var b = mix(23, 91, t * 0.85);
      var alpha = 1;

      if (!maskable) {
        var bgD = roundRectDist(x, y, cx, cy, inner * 0.48, inner * 0.48, inner * 0.22);
        alpha = cov(bgD, aa);
      }

      // Caderno creme no centro
      var bookD = roundRectDist(x, y, cx - size * 0.02, cy, size * 0.22, size * 0.28, size * 0.045);
      var bookCov = cov(bookD, aa);
      if (bookCov > 0) {
        r = mix(r, 255, bookCov);
        g = mix(g, 246, bookCov);
        b = mix(b, 248, bookCov);
      }

      // Três abas magenta/vinho na borda direita do caderno
      for (var tab = 0; tab < 3; tab++) {
        var ty = cy - size * 0.13 + tab * size * 0.13;
        var tabD = roundRectDist(x, y, cx + size * 0.22, ty, size * 0.045, size * 0.045, size * 0.015);
        var tabCov = cov(tabD, aa);
        if (tabCov > 0) {
          var tr = tab === 1 ? 216 : (tab === 0 ? 126 : 90);
          var tg = tab === 1 ? 27 : 20;
          var tb = tab === 1 ? 96 : 49;
          r = mix(r, tr, tabCov);
          g = mix(g, tg, tabCov);
          b = mix(b, tb, tabCov);
        }
      }

      // Estrela/flor central no caderno
      var dx = x - (cx - size * 0.02);
      var dy = y - cy;
      var starDist = Math.abs(dx) * 0.55 + Math.abs(dy) * 0.55 - size * 0.065;
      var starCov = cov(starDist, aa);
      if (starCov > 0) {
        r = mix(r, 194, starCov);
        g = mix(g, 24, starCov);
        b = mix(b, 91, starCov);
      }

      rgba[idx] = Math.round(clamp(r, 0, 255));
      rgba[idx + 1] = Math.round(clamp(g, 0, 255));
      rgba[idx + 2] = Math.round(clamp(b, 0, 255));
      rgba[idx + 3] = Math.round(clamp(alpha * 255, 0, 255));
    }
  }
  return encodePNG(size, size, rgba);
}

var outDir = path.join(__dirname, '..', 'icons');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'icon-192.png'), buildIcon(192, false));
fs.writeFileSync(path.join(outDir, 'icon-512.png'), buildIcon(512, false));
fs.writeFileSync(path.join(outDir, 'icon-maskable-512.png'), buildIcon(512, true));
console.log('Ícones gerados em icons/');
