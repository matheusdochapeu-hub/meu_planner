'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const Sec = require('../js/security.js');
const Sto = require('../js/storage.js');

describe('Blindagem de Segurança (/blindar)', () => {
  it('index.html possui CSP estrita sem unsafe-inline em scripts, referrer e zero handlers inline', () => {
    const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
    assert.ok(html.includes('http-equiv="Content-Security-Policy"'));
    assert.ok(html.includes("script-src 'self'"));
    assert.ok(!html.includes("script-src 'self' 'unsafe-inline'"), 'não usar unsafe-inline em script-src');
    assert.ok(html.includes('name="referrer" content="strict-origin-when-cross-origin"'));
    assert.ok(html.includes('upgrade-insecure-requests;'));
    assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html), 'não deve haver <script> inline');
    assert.ok(!/\son[a-z]+\s*=/i.test(html), 'não deve haver atributos on*= inline');
  });

  it('views e app não usam handlers inline nem javascript: URLs', () => {
    const files = ['views-core.js', 'views-month.js', 'app.js'];
    files.forEach((f) => {
      const code = fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
      assert.ok(!/\sonclick\s*=/i.test(code), `${f} não deve gerar onclick inline`);
      assert.ok(!/javascript:/i.test(code), `${f} não deve conter javascript:`);
    });
  });

  it('escapeHtml neutraliza payloads XSS', () => {
    const dirty = '<img src=x onerror="alert(1)">\'&';
    const clean = Sec.escapeHtml(dirty);
    assert.ok(!clean.includes('<'));
    assert.ok(!clean.includes('>'));
    assert.ok(!clean.includes('"'));
    assert.ok(!clean.includes("'"));
  });

  it('validação de imagem por magic bytes aceita PNG/JPEG reais e rejeita SVG/HTML disfarçados', () => {
    const pngHeader = new Uint8Array([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 1]);
    const jpgHeader = new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0, 0, 16, 0x4A, 0x46, 0x49, 0x46, 0, 1]);
    const svgSpoof = new Uint8Array(Buffer.from('<svg onload="alert(1)"></svg>'));

    assert.equal(Sec.validateImageBytes(pngHeader, 'image/png'), 'image/png');
    assert.equal(Sec.validateImageBytes(jpgHeader, 'image/jpeg'), 'image/jpeg');
    assert.equal(Sec.validateImageBytes(svgSpoof, 'image/png'), null);

    const validPngUrl = 'data:image/png;base64,' + Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 1]).toString('base64');
    const svgDataUrl = 'data:image/svg+xml;base64,' + Buffer.from('<svg></svg>').toString('base64');
    const spoofDataUrl = 'data:image/png;base64,' + Buffer.from('<script>alert(1)</script>').toString('base64');

    assert.equal(Sec.isSafeImageDataUrl(validPngUrl), true);
    assert.equal(Sec.isSafeImageDataUrl(svgDataUrl), false);
    assert.equal(Sec.isSafeImageDataUrl(spoofDataUrl), false);
  });

  it('parseBackupJson remove prototype pollution e sanitiza campos inválidos', () => {
    const maliciousJson = JSON.stringify({
      app: 'meu_planner_scarlet_2027',
      data: {
        ownerName: 'Scarlet',
        coverImageDataUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
        moods: { '2027-01-01': 'radiante', 'invalid-date': 'radiante' },
        __proto__: { polluted: true }
      }
    });
    const parsed = Sto.parseBackupJson(maliciousJson);
    assert.equal(parsed.ownerName, 'Scarlet');
    assert.equal(parsed.coverImageDataUrl, '');
    assert.deepEqual(parsed.moods['2027-01-01'], ['radiante']);
    assert.equal(parsed.moods['invalid-date'], undefined);
    assert.equal(({}).polluted, undefined);
  });

  it('sw.js e _headers estão presentes e consistentes', () => {
    const sw = fs.readFileSync(path.join(__dirname, '../sw.js'), 'utf8');
    const headers = fs.readFileSync(path.join(__dirname, '../_headers'), 'utf8');
    assert.ok(sw.includes("CACHE_VERSION = 'planner-v48'"));
    assert.ok(headers.includes('X-Frame-Options: DENY'));
    assert.ok(headers.includes('X-Content-Type-Options: nosniff'));
  });
});
