# Memória do Projeto — Planner da Scarlet 2027 (`meu_planner`)

- **Repositório:** `https://github.com/matheusdochapeu-hub/meu_planner`
- **Pasta local:** `c:\Users\Matheus\Desktop\Matheus\7. IA\1. Ecossistema Financeiro e Casa\meu_planner`
- **Arquitetura:** PWA estático (HTML5 + CSS3 + JS modular sem dependências de runtime), com persistência em `localStorage`, compressão segura de imagens em canvas, backup/restauração JSON, Service Worker (`sw.js`) e suíte `node:test` (`test/planner.test.js` e `test/security.test.js`).
- **Paleta:** Bordô (`#5A0E24`), Vinho (`#7E1635`) e Magenta (`#C2185B`) sobre papel creme (`#FFFBF8`).
- **Blindagem (`/blindar`):** CSP estrita (`script-src 'self'`, sem `unsafe-inline` em scripts), zero handlers inline, `escapeHtml()` em toda renderização, validação de uploads por magic bytes, `stripProto_` em backups JSON e `_headers`.
- **UX & Mobile (`/visual` + `/testar` + `/instalar`):** menu lateral fixo/recolhível, livro central com lombada/páginas empilhadas, capa dedicada em cada mês, navegação lateral e barra de páginas no rodapé, mural Vision Board estilo recorte e cole, alvos de toque `>= 44x44px` no celular, contenção `minmax(0, 1fr)` com *Check rápido* diário acima das tabelas de 31 dias, modal de instalação PWA e Service Worker `network-first` (`planner-v12`).

## [2027-01-02 13:10] - Evolução da Capa, Clima/Lua/Signos, Planejamento Mensal (Despejo) e Planos UX 001–004

### Alterações
- **Menu lateral fixo no desktop (`38ed1cc` — `index.html`, `css/styles.css`, `js/app.js`):** removido o botão de recolher a barra lateral no computador (sempre visível); mantido o drawer recolhível no celular.
- **Capa principal, clima, lua e signos (`73097b2` → `37a92f2` — `index.html`, `_headers`, `css/styles.css`, `js/app.js`, `js/calendar2027.js`, `js/views-core.js`, `js/views-month.js`, `sw.js`):**
  - Removido `"Planner 2027"` do título da capa e removidos os stickers da capa.
  - Saudação corrigida para `"Olá, Scarlet."` seguida de `"Hoje é Sábado, dia 02 de janeiro de 2027."` (dinâmico por data).
  - Integrado clima ao vivo de **Ribeirão Preto - SP** via Open-Meteo (`temperatura`, `umidade`, `chance de chuva`) com `connect-src` liberado na CSP (`index.html` e `_headers`).
  - Adicionados na capa: fase atual da lua, **dia atual do ciclo lunar**, contagem de dias até a próxima fase, **estação do ano** e **signo regente** (signos também exibidos nos meses e dias).
- **Humor feminino e rearranjo de abas (`fd8579a`, `ec15ede`, `2b82873` — `js/views-core.js`, `js/app.js`, `js/storage.js`, `css/styles.css`):**
  - 5 colunas de checkboxes de humor no feminino (**Alegria e Energia**, **Calma e Equilíbrio**, **Tristeza e Desânimo**, **Medo e Ansiedade**, **Raiva e Frustração**) + campo de texto livre para descrever como se sente.
  - **Métricas & Evolução** movida para aba dedicada no menu lateral; a tela **Início** (página do dia) passou a manter apenas o **Controle de Hábitos do Dia**.
- **Navegação mensal e aba Planejamento Mensal com Despejo (`0469190`, `c44a2de` — `js/views-core.js`, `js/views-month.js`, `js/app.js`, `js/storage.js`, `css/styles.css`, `sw.js`):**
  - Removida a barra de acesso rápido de todos os meses no rodapé das páginas mensais (mantidas setas laterais e virar página).
  - Criada a aba **📆 Planejamento Mensal** (abre sempre no mês vigente com botões `JAN`–`DEZ`), bloco **Despejo** onde cada item vira pílula editável e arrastável (drag-and-drop no desktop + seletor de destino no mobile) e lista de **semanas completas do mês** com numeração da semana no ano (semanas picadas entre meses aparecem completas nos dois meses). Service Worker atualizado para `planner-v23`.
- **Execução sequencial dos Planos UX `001`–`004` (`9dfaa20`, `373646f`, `4c41276` — `index.html`, `css/styles.css`, `js/app.js`, `js/views-core.js`, `js/views-month.js`, sem alterar `sw.js`/`storage.js`/`security.js`/`calendar2027.js`/`manifest.json`/`_headers`):**
  - **001:** auditoria completa de UX registrada em `plans/001-auditoria-ux.md`.
  - **002 (`9dfaa20`):** ação dedicada `go-today` no botão **Hoje** do topo; Início reordenado (**Capa → Barra de data com aviso *Voltar para hoje* → Tarefas do Dia → Humor → Controle de Hábitos do Dia**); `aria-current="page"` na navegação e `aria-label` completo nas abas dos meses.
  - **003 (`373646f`):** toast com botão **Desfazer** (5 s) para exclusões rápidas (`delete-task`, `delete-reading`, `delete-wish`); `<dialog id="confirmDialog">` nativo acessível substituindo `window.confirm` nas exclusões destrutivas (`delete-goal`, `delete-habit`, `delete-rest-type`, `delete-vb`, `delete-project`, `delete-custom-menu`, `reset-all` com opção *Baixar backup agora*); estados vazios contextuais.
  - **004 (`4c41276`):** `#installModal` migrado para `<dialog>` nativo; `:focus-visible`, foco movido ao `#pageViewport` nas trocas de tela, associações `for`/`id` e `aria-label`, contraste reforçado (`--ink-soft: #633847`, `.cover-info-chip` fundo `0.44`), `@media (prefers-reduced-motion: reduce)`, alvos `>= 44×44px` e remoção de estilos inline em Métricas/Configurações.
- **Validação:** `13/13` testes passando via `npm.cmd test` (`node --test test/*.test.js`), publicado em `https://matheusdochapeu-hub.github.io/meu_planner/` (commit `4c41276`).

### Pendências
- Pasta local `plans/` (`001`–`004` + `README.md`) está não rastreada no Git propositalmente (manter local salvo pedido contrário).
- Quando houver nova publicação após `004`, avaliar bump de `CACHE_VERSION` em `sw.js` (atualmente `planner-v23`, intocado durante `002`–`004` por regra dos planos e fixado em `test/security.test.js`).
- Dados ficam apenas em `localStorage` do navegador/dispositivo (com backup/restauração JSON manual); ainda não há sincronização em nuvem (Google Sheets/Apps Script).
- Em Windows PowerShell 5.1, `npm test` é bloqueado por ExecutionPolicy em `npm.ps1` — usar sempre `npm.cmd test` ou `node --test test/*.test.js`.

### Regras para próximos chats
- **Identidade e português:** manter paleta **bordô / vinho / magenta**, saudação exata `"Olá, Scarlet."`, formato de data `"Hoje é <DiaSemana>, dia <DD> de <mês> de 2027."`, e emoções do humor sempre no **feminino**.
- **Layout fixo/mobile:** nunca recolocar botão de recolher sidebar no desktop (sempre fixa); no celular manter o drawer atual. Não reintroduzir stickers na capa nem barra de acesso rápido no rodapé dos meses.
- **Meses e Planejamento Mensal:** clicar num mês na lateral direita deve abrir sempre pela **1. Capa** primeiro; semanas divididas entre dois meses na aba **Planejamento Mensal** devem continuar aparecendo completas nos dois meses com numeração anual.
- **Segurança & UX:** manter `/blindar` (CSP estrita sem `unsafe-inline` em scripts, zero handlers inline, `escapeHtml()`, validação de imagens por magic bytes, `stripProto_`), `<dialog>` nativo sem `window.confirm`/`alert`, e `/ponytail` (mudanças mínimas e diretas).
