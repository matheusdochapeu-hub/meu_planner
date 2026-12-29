# Memória do Projeto — Planner da Scarlet 2027 (`meu_planner`)

- **Repositório:** `https://github.com/matheusdochapeu-hub/meu_planner`
- **Pasta local:** `c:\Users\Matheus\Desktop\Matheus\7. IA\1. Ecossistema Financeiro e Casa\meu_planner`
- **Arquitetura:** PWA estático (HTML5 + CSS3 + JS modular sem dependências de runtime), com persistência em `localStorage`, compressão segura de imagens em canvas, backup/restauração JSON, Service Worker (`sw.js`) e suíte `node:test` (`test/planner.test.js` e `test/security.test.js`).
- **Paleta:** Bordô (`#5A0E24`), Vinho (`#7E1635`) e Magenta (`#C2185B`) sobre papel creme (`#FFFBF8`).
- **Blindagem (`/blindar`):** CSP estrita (`script-src 'self'`, sem `unsafe-inline` em scripts), zero handlers inline, `escapeHtml()` em toda renderização, validação de uploads por magic bytes, `stripProto_` em backups JSON e `_headers`.
