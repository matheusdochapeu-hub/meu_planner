/* Motor de segurança do Planner 2027 (/blindar):
   - escapeHtml / safeIdRe / stripProto_
   - Validação de magic bytes em imagens enviadas (PNG/JPEG/WebP/GIF)
   - Validação e sanitização de backup JSON e URLs
   Funciona em browser (window.PlannerSecurity) e Node (module.exports). */
(function (root) {
  'use strict';

  var MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB antes de comprimir
  var MAX_BACKUP_BYTES = 8 * 1024 * 1024; // 8 MB JSON
  var MAX_TEXT_LEN = 2000;
  var SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;
  var DATE_RE = /^202[6-8]-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function cleanText(value, maxLen) {
    var limit = maxLen || MAX_TEXT_LEN;
    return String(value == null ? '' : value).trim().slice(0, limit);
  }

  function isSafeId(id) {
    return typeof id === 'string' && SAFE_ID_RE.test(id);
  }

  function makeSafeId(prefix) {
    var p = String(prefix || 'id').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12) || 'id';
    var rand = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
    return p + '_' + Date.now().toString(36) + '_' + rand;
  }

  function stripProto_(value, depth) {
    var d = depth || 0;
    if (d > 20 || value === null || typeof value !== 'object') return value;
    if (Array.isArray(value)) {
      return value.map(function (item) { return stripProto_(item, d + 1); });
    }
    var out = {};
    var keys = Object.keys(value);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      out[k] = stripProto_(value[k], d + 1);
    }
    return out;
  }

  function isSafeHttpUrl(url) {
    if (typeof url !== 'string' || !url.trim()) return false;
    try {
      var parsed = new URL(url.trim());
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch (_) {
      return false;
    }
  }

  function decodeBase64Prefix(b64, maxBytes) {
    var clean = String(b64 || '').replace(/\s+/g, '');
    var sliceLen = Math.ceil((maxBytes || 16) / 3) * 4;
    var chunk = clean.slice(0, sliceLen);
    var bin = typeof atob === 'function'
      ? atob(chunk)
      : Buffer.from(chunk, 'base64').toString('binary');
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function detectImageMagic(bytes) {
    if (!bytes || bytes.length < 12) return null;
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47 &&
        bytes[4] === 0x0D && bytes[5] === 0x0A && bytes[6] === 0x1A && bytes[7] === 0x0A) {
      return 'image/png';
    }
    // JPEG: FF D8 FF
    if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) {
      return 'image/jpeg';
    }
    // WebP: RIFF....WEBP
    if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
        bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) {
      return 'image/webp';
    }
    // GIF: GIF87a / GIF89a
    if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38 &&
        (bytes[4] === 0x37 || bytes[4] === 0x39) && bytes[5] === 0x61) {
      return 'image/gif';
    }
    return null;
  }

  function isSafeImageDataUrl(dataUrl) {
    if (typeof dataUrl !== 'string') return false;
    var match = /^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=\r\n]+)$/i.exec(dataUrl.trim());
    if (!match) return false;
    if (dataUrl.length > MAX_IMAGE_BYTES * 1.4) return false;
    try {
      var bytes = decodeBase64Prefix(match[2], 16);
      var detected = detectImageMagic(bytes);
      if (!detected) return false;
      var declared = match[1].toLowerCase() === 'jpg' ? 'image/jpeg' : ('image/' + match[1].toLowerCase());
      return detected === declared;
    } catch (_) {
      return false;
    }
  }

  function validateImageBytes(uint8, declaredType) {
    if (!uint8 || uint8.length === 0 || uint8.length > MAX_IMAGE_BYTES) return null;
    var detected = detectImageMagic(uint8);
    if (!detected) return null;
    if (declaredType) {
      var norm = String(declaredType).toLowerCase() === 'image/jpg' ? 'image/jpeg' : String(declaredType).toLowerCase();
      if (norm !== detected) return null;
    }
    return detected;
  }

  function sanitizeCsvCell(val) {
    var s = String(val == null ? '' : val);
    if (/^[\t\r\n ]*[=+\-@]/.test(s)) return "'" + s;
    return s;
  }

  function frameBust() {
    try {
      if (typeof window !== 'undefined' && window.top && window.self && window.top !== window.self) {
        try { window.top.location = window.self.location.href; }
        catch (_) {
          if (typeof document !== 'undefined' && document.documentElement) {
            document.documentElement.style.display = 'none';
          }
        }
      }
    } catch (_) {}
  }

  var api = {
    MAX_IMAGE_BYTES: MAX_IMAGE_BYTES,
    MAX_BACKUP_BYTES: MAX_BACKUP_BYTES,
    MAX_TEXT_LEN: MAX_TEXT_LEN,
    SAFE_ID_RE: SAFE_ID_RE,
    DATE_RE: DATE_RE,
    escapeHtml: escapeHtml,
    cleanText: cleanText,
    isSafeId: isSafeId,
    makeSafeId: makeSafeId,
    stripProto_: stripProto_,
    isSafeHttpUrl: isSafeHttpUrl,
    detectImageMagic: detectImageMagic,
    isSafeImageDataUrl: isSafeImageDataUrl,
    validateImageBytes: validateImageBytes,
    sanitizeCsvCell: sanitizeCsvCell,
    frameBust: frameBust
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.PlannerSecurity = api;
})(typeof window !== 'undefined' ? window : null);
