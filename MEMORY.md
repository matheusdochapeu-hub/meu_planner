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

## [2027-01-02 13:20] - Roda da Fortuna das Emoções na Aba Métricas (`planner-v24`)

### Alterações
- **Paleta psicológica completa (`js/storage.js`):** 5 famílias cromáticas (`Alegria e Energia #E6A82E`, `Calma e Equilíbrio #3D8B85`, `Tristeza e Desânimo #5B739E`, `Medo e Ansiedade #8B5F9E`, `Raiva e Frustração #C94A38`) e as **30 emoções** com HEX individuais (incluindo `Segura: #2F6F73` na família verde-água e bordas mais escuras nos tons claros como `Leve #C5E3D8` com borda `#3D8B85`).
- **Motor de métricas de humor (`computeMoodAnalytics` + correção em `computeMonthMetrics`):** corrigida a contagem sobre arrays de múltiplas emoções por dia (com mapeamento de IDs legados) e criada agregação mensal e anual com proporção ponderada por grupo por dia/mês (sem mistura RGB turva).
- **Roda da Fortuna SVG (`js/views-core.js`, `js/app.js`, `css/styles.css`):** gráfico radial interativo na aba **Métricas & Evolução** com anel interno dos 5 grupos, anel externo das 30 pétalas crescendo conforme frequência, moldura com pinos dourados, medalhão central, alternância **Mês / Ano 2027**, clique/teclado em qualquer fatia com inspetor lateral e salto direto para os dias marcados, legenda agrupada recolhível (`<details>`) e **Mapa cromático** ponderado por grupo. Adicionados também marcadores de cor sutis nas 5 colunas de humor do **Início**.
- **Service Worker & Testes:** `sw.js` e registro em `js/app.js` atualizados para `planner-v24`; `14/14` testes passando em `npm.cmd test` e layout validado em desktop e mobile `390px`.

## [2027-01-02 13:25] - Botões Rápidos do Dia Editáveis (`planner-v25`)

### Alterações
- **Categorias padrão (`js/storage.js`):** substituídos os antigos ícones de humor no **Planejamento Diário** por `dailyTrackers` + `dailyTrackerLogs` com as 5 categorias padrão (`🥤 Água`, `🥗 Alimentação`, `💊 Remédios`, `🏃🏻‍♀️ Exercício Físico`, `🔥 Sexo`), preservando emojis compostos (`maxLength: 16`), backup/restauração JSON e cálculo mensal/anual (`computeDailyTrackerMetrics`).
- **Botões só com emoji no Planejamento Diário e no Início (`js/views-month.js`, `js/views-core.js`, `css/styles.css`):** exibem apenas o emoji clicável (com `title`, `aria-label` e `aria-pressed`), sincronizados em tempo real entre as páginas.
- **Edição, adição e remoção (`index.html`, `js/app.js`):** adicionado `<dialog id="trackerEditorDialog">` acessível (acessível pelo botão `✏️ Editar botões` no Início, Planejamento Diário e Métricas) permitindo editar emoji/nome ao vivo, acrescentar novas categorias (com sugestões rápidas de emojis) e remover com toast **Desfazer** por 5 s.
- **Métricas & Evolução (`js/views-core.js`):** adicionada a seção **Check-ins Diários** com contagem mensal, percentual, barra de progresso, comparativo com o mês anterior e total anual de cada botão.
- **Capa dos meses (`js/views-month.js`, `css/styles.css`):** removidos o selo `JAN · 2027`, a frase `"CAPA DO MÊS"` e o botão `"Trocar capa do mês"` (mantido em Configurações); nome do mês (`<h1>`) acima do signo e capa preenchendo a altura toda da tela (`100vh` desktop / `100dvh` mobile).
- **Ordem padrão das abas (`js/storage.js`, `js/views-core.js`, `js/app.js`):** garantida a ordem canônica oficial (`Início → Metas 2027 → Plano de Ação → Calendário Anual → Planejamento Anual → Planejamento Mensal → Planejamento Semanal → Rastreador de Hábitos → Vision Board → Projetos → Leituras → Lista de Desejos → Métricas & Evolução → Configurações`) com migração automática (`menuOrderVersion: 2`) para perfis já salvos em `localStorage` onde abas novas haviam ficado após Configurações, inserção posicional para futuras abas e botão `↺ Restaurar ordem padrão` em Configurações.
- **Botões Rápidos do Dia — correções de UX (`planner-v26`):** `toggle-daily-tracker` passou a atualizar o DOM in-place (`persist(false)`) eliminando o piscar da tela inteira ao clicar nos emojis; grid fixo em **5 botões por linha** (`repeat(5, minmax(0, 1fr))`) no Planejamento Diário, Início e Métricas; modal `#trackerEditorDialog` corrigido com `✕` alinhado no topo direito, edição de emoji clicando nas sugestões para qualquer linha focada, barra interna de **Desfazer** (visível acima do backdrop do `<dialog>`), botão **↺ Restaurar padrões** e grade 6×2 de sugestões.
- **Service Worker & Testes:** atualizado para `planner-v26` com `15/15` testes passando via `npm.cmd test`.

## [2027-01-02 13:55] - Marca-Páginas Editorial Estilo DarkSide Books (`planner-v27`)

### Alterações
- **Estado & Persistência (`js/storage.js`):** adicionado `state.bookmark` (`{ style, target }`) com 5 estilos inspirados na estética gótica/editorial da **DarkSide Books** (`corvo` Corvo & Lua, `rosa` Rosa Sangue, `tarot` Arcano Lunar, `morte` Memento Mori, `adaga` Adaga Estelar), sanitização completa e inclusão automática no backup/restauração JSON.
- **Marca-página físico na página inicial e em todas as abas (`js/views-core.js`, `index.html`, `js/app.js`, `css/styles.css`):**
  - Em qualquer aba ou página de mês (Capa, Visão Mensal, Semanas, Diário, Planejamento Semanal/Mensal, Leituras, Metas etc.), barra superior permite **🔖 Colocar marca-página aqui**, trocar a arte ou remover (com **Desfazer**).
  - Na página **Início**, o marca-página aparece fisicamente pendurado saindo da borda superior do planner com fita/ilhós dourado, ponta bandeira (*swallowtail*), arte SVG em ouro velho/carmim e clique direto (**📖 Continuar daqui →**) para voltar exatamente à aba, mês, semana ou página diária onde o usuário parou.
  - Galeria `<dialog id="bookmarkStyleDialog">` exibindo os 5 modelos colecionáveis para troca instantânea sem piscar a página.
- **Service Worker & Testes:** atualizado para `planner-v27` com `16/16` testes passando via `npm.cmd test`.

## [2027-01-02 14:00] - Aba Despejo e Despejo Geral (`planner-v28`)

### Alterações
- **Renomeação oficial (`js/storage.js`, `js/views-month.js`):** a aba **Planejamento Mensal** (`id: 'mensal'`) foi renomeada para **💭 Despejo** no menu lateral (com migração automática de `localStorage` antigos) e no título da página (**Despejo · Geral** / **Despejo · <Mês>**).
- **Despejo Geral (`state.brainDump.geral`):** botão **💭 Despejo Geral** posicionado acima dos botões dos 12 meses (`JAN`–`DEZ`), com contadores por mês/geral. Qualquer item do **Despejo Geral** (ou de um mês) pode ser arrastado e solto diretamente nos botões `JAN`–`DEZ` (ou de volta para `Despejo Geral`), arrastado para as semanas abaixo (com seletor de mês no modo Geral), ou enviado pelo seletor `Mover...` para qualquer mês ou qualquer semana de 2027.
- **Service Worker & Testes:** atualizado para `planner-v28` com `17/17` testes passando via `npm.cmd test`.

## [2027-01-02 14:05] - Planejamento Semanal Completo Dentro dos Meses (`planner-v29`)

### Alterações
- **Menu lateral (`js/storage.js`, `js/app.js`):** removida a aba **Planejamento Semanal** (`semanal`) do menu esquerdo (incluindo migração automática para perfis antigos em `localStorage` e redirecionamento seguro caso algum marca-página antigo aponte para `semanal`).
- **Meses (`js/views-month.js`, `js/app.js`):** a página de semanas dentro de cada mês (`renderMonthWeeksSlide`) passou a exibir a estrutura completa de Planejamento Semanal — seletor `◀ Anterior` / `<select>` / `Próxima ▶` + pílulas das semanas do mês, **Tarefas da Semana N**, **Notas & Foco da Semana**, **Rastreador de Hábitos da Semana** e os **7 cards de Segunda a Domingo**.
- **Service Worker & Testes:** atualizado para `planner-v29` com `17/17` testes passando via `npm.cmd test`.

## [2027-01-02 14:10] - Resumo & Métricas como Última Página de Cada Mês (`planner-v30`)

### Alterações
- **Fechamento mensal dedicado (`js/views-month.js`, `js/app.js`):** removido o bloco **Resumo & Métricas de \<Mês\>** da Visão Mensal (página 2) e movido para uma página própria de fechamento como a **última página de cada mês** (`totalPages = 4 + chunks.length`), mantendo os 3 cartões de métricas, os campos *Aprender pelo caminho* e *Como foi \<Mês\>?*, botão direto para **Métricas & Evolução**, swipe e suporte no marca-páginas.
- **Service Worker & Testes:** atualizado para `planner-v30` com `17/17` testes passando via `npm.cmd test`.

## [2027-01-02 14:15] - Marca-Páginas nas Abas Direitas de Mês (`planner-v31`)

### Alterações
- **Posicionamento limpo (`index.html`, `js/views-core.js`, `js/app.js`, `css/styles.css`):** removida a faixa superior de marca-páginas e os botões externos `🎨 Arte` / `✕ Tirar` de todas as páginas; o marca-página DarkSide Books agora aparece diretamente junto com as **abas direitas dos meses** (`#monthTabs` no desktop e `#mobileMonthsBar` no celular), com ponto dourado no mês marcado.
- **Interação unificada no clique:** na página **Início**, clicar no marca-página leva direto para a página marcada; nas demais páginas (ou quando nenhum está colocado), clicar no marca-página abre o modal **Marca-Páginas DarkSide** com todas as ações (`Colocar nesta página`, `Ir para lá`, `Tirar marca-página` com Desfazer e os 5 modelos DarkSide).
- **Service Worker & Testes:** atualizado para `planner-v31` com `17/17` testes passando via `npm.cmd test`.

## [2027-01-02 14:25] - Artes Realistas DarkSide Books com Nano Banana & Visual Minimalista (`planner-v32`)

### Alterações
- **5 artes colecionáveis geradas com Nano Banana (`icons/bm-corvo.jpg`, `bm-rosa.jpg`, `bm-tarot.jpg`, `bm-morte.jpg`, `bm-adaga.jpg`):** otimizadas para `270×480` (30–49 KB cada) em estética editorial sombria inspirada na **DarkSide Books** (papel preto/bordô texturizado, hot-stamping ouro velho, gravura vitoriana, zero texto/marca d'água).
- **Visual minimalista na aba lateral direita (`js/views-core.js`, `css/styles.css`):** formato de **bandeirinha/seta horizontal (*page-flag*)** saindo da borda direita das páginas junto às abas `JAN`–`DEZ`, com linha sutil de dobra translúcida e ponta em seta preenchida pela arte DarkSide escolhida (e galeria vertical completa no modal ao clicar).
- **Despejo unificado (`planner-v35`, `js/views-month.js`, `js/app.js`, `css/styles.css`):** removida a divisão entre *Despejo Geral* e *Despejo do Mês*; a aba **💭 Despejo** agora possui uma única **área fixa `💭 Despejo`** sempre visível acima dos botões `JAN`–`DEZ` (onde itens não direcionados ficam aguardando), botões `JAN`–`DEZ` que recebem itens arrastados, área **`<Mês> · Itens do mês`** para itens direcionados ao mês (com checkbox opcional, podendo ficar ali ou ser arrastados para uma semana) e as **semanas do mês** abaixo.
- **Limpeza de UX e remoção de parênteses (`planner-v36`, `index.html`, `js/views-core.js`, `js/views-month.js`, `js/calendar2027.js`, `js/storage.js`, `js/app.js`, `css/styles.css`):** removidos textos e explicações entre parênteses em toda a interface (marca-páginas `Julho · Dias 10 a 12` com migração automática de labels salvos, signos, fases da lua, métricas, despejo, semanas, hábitos, metas, vision board, leituras, desejos e configurações) e refinado o foco inicial dos modais (`dialog-card tabindex="-1"` sem anel de foco no `✕` ao abrir). `17/17` testes passando, SW `planner-v36`.
- **Apresentação física e animações realistas do Marca-Páginas (`planner-v37`, `js/views-core.js`, `js/app.js`, `css/styles.css`, `sw.js`):** removido definitivamente o contorno retangular branco de foco (`:focus-visible` com `drop-shadow` seguindo a silhueta), camada ajustada (`z-index: 1` atrás das folhas empilhadas de `.planner-book` `z-index: 2`), arte DarkSide orientada horizontalmente como um marca-página real enfiado entre as páginas (exibindo apenas a ponta da ilustração em repouso e deslizando suavemente para fora no hover com leve inclinação, sombra realista e brilho dourado *hot-stamping* revelando o restante da arte), além das animações de encaixe (`dsBookmarkTuckIn`) ao colocar/trocar arte e convite discreto (`dsBookmarkPeek`) no Início. `17/17` testes passando, SW `planner-v37`.
- **Calendário Anual e Mensal sem barras de estação e clique direto para editar dia (`planner-v38`, `js/views-core.js`, `js/views-month.js`, `js/calendar2027.js`, `js/app.js`, `css/styles.css`, `sw.js`):** removidas todas as barras `.season-bar` abaixo das datas, mantendo indicação apenas no 1º dia de cada estação (`20/03` Outono, `21/06` Inverno, `23/09` Primavera, `21/12` Verão) com rótulo `.cal-season-tag` e nota no rodapé do mês; clicar em qualquer dia no **Calendário Anual** agora redireciona diretamente para **Início** naquele dia (sem card intermediário de confirmação). `18/18` testes passando, SW `planner-v38`.
- **Legenda de fases da lua e datas/emojis editáveis no Calendário (`planner-v39`, `index.html`, `js/storage.js`, `js/views-core.js`, `js/views-month.js`, `js/app.js`, `css/styles.css`, `sw.js`):** mantidos os emojis das fases da lua nos dias e incluídas as datas de todas as fases na legenda de cada mês (`🌑 07/01 Nova · 🌓 15/01 Crescente · ...`), igual aos feriados; adicionadas categorias padrão editáveis (`⛱️ Férias`, `🎂 Aniversário`, `🎯 Reunião mensal de planejamento`, `🎉 Feriado`) e lançamentos de datas únicas ou períodos (`calendarCategories` e `calendarEvents`, com backup/restauração JSON) via modal acessível `<dialog id="calendarEventsDialog">` (botão `✏️ Datas & emojis` no Calendário Anual e no Calendário de cada mês, permitindo adicionar, alterar, remover com **Desfazer** e restaurar padrões), exibidos nos dias do Calendário Anual, no Calendário do Mês, na legenda mensal e nos selos da capa do **Início**. `19/19` testes passando, SW `planner-v39`.
- **Planejamento Anual com calendário mensal, botões rápidos e tarefas (`planner-v40`, `js/views-core.js`, `js/app.js`, `css/styles.css`, `sw.js`):** cada mês em **Planejamento Anual 2027** passou a exibir o **calendário mensal completo** acima (com clique direto para ir ao dia no **Início**, fases da lua, 1º dia de estação, feriados e datas lançadas), seguido pelos botões rápidos (`⛱️ Férias`, `🎂 Aniversário`, `🎯 Reunião mensal de planejamento`, `🎉 Feriado` + personalizados) que abrem o modal pré-preenchido para lançar em um dia/período ou direto nas tarefas do mês (`+ Só em <Mês>`), e abaixo a caixa **Tarefas de \<Mês\>**. `19/19` testes passando, SW `planner-v40`.
- **Restauração padrão do botão `🥤 Água` (`planner-v41`, `js/storage.js`, `sw.js`):** adicionada migração `dailyTrackerVersion: 2` em `sanitizeState` para recolocar automaticamente `{ id: 'dt_agua', emoji: '🥤', label: 'Água' }` na primeira posição em perfis salvos antigos (v1) onde ele tenha faltado, respeitando remoções explícitas futuras em v2. `19/19` testes passando, SW `planner-v41`.
- **Área Emagrecimento em Métricas & Evolução (`planner-v42`, `js/storage.js`, `js/views-core.js`, `js/app.js`, `css/styles.css`, `sw.js`):** adicionada no final da aba **Métricas & Evolução** a seção aberta **Emagrecimento** (`#emagrecimentoSection`, `bioimpedanceEntries` com persistência e backup JSON), com botões para enviar PDF (`upload-bio-pdf`), tirar foto/enviar imagem (`upload-bio-photo` com validação por magic bytes) ou registrar manualmente (`add-bio-manual`), além de resumo e campos editáveis (peso, gordura %, massa muscular, gordura visceral e observações) prontos para receber a leitura automática assim que o exemplo de bioimpedância for enviado. `19/19` testes passando, SW `planner-v42`.
- **Limpeza e UX da Capa Principal (`planner-v43`, `js/views-core.js`, `js/app.js`, `css/styles.css`, `sw.js`):** removidos os botões `Abrir <Mês> →` e `🖼️ Capa principal` da capa do **Início**; a capa inteira passou a ser clicável (`pick-main-cover` + suporte a teclado) para trocar a foto de fundo (mantendo botão discreto `✕ Remover foto` apenas quando houver imagem); temperatura e fase da lua foram empilhadas uma sobre a outra em duas linhas limpas separadas por divisor sutil, removendo as caixas escuras pesadas anteriores. `19/19` testes passando, SW `planner-v43`.

### Pendências
- Pasta local `plans/` (`001`–`004` + `README.md`) está não rastreada no Git propositalmente (manter local salvo pedido contrário).
- Quando houver nova publicação após `004`, avaliar bump de `CACHE_VERSION` em `sw.js` (atualmente `planner-v23`, intocado durante `002`–`004` por regra dos planos e fixado em `test/security.test.js`).
- Dados ficam apenas em `localStorage` do navegador/dispositivo (com backup/restauração JSON manual); ainda não há sincronização em nuvem (Google Sheets/Apps Script).
- Em Windows PowerShell 5.1, `npm test` é bloqueado por ExecutionPolicy em `npm.ps1` — usar sempre `npm.cmd test` ou `node --test test/*.test.js`.

### Regras para próximos chats
- **Identidade e português:** manter paleta **bordô / vinho / magenta**, saudação exata `"Olá, Scarlet ✨"`, formato de data `"Hoje é <DiaSemana>, dia <DD> de <mês> de 2027."`, e emoções do humor sempre no **feminino**.
- **Layout fixo/mobile:** nunca recolocar botão de recolher sidebar no desktop (sempre fixa); no celular manter o drawer atual. Não reintroduzir stickers na capa nem barra de acesso rápido no rodapé dos meses.
- **Meses e Planejamento Mensal:** clicar num mês na lateral direita deve abrir sempre pela **1. Capa** primeiro; semanas divididas entre dois meses na aba **Planejamento Mensal** devem continuar aparecendo completas nos dois meses com numeração anual.
- **Segurança & UX:** manter `/blindar` (CSP estrita sem `unsafe-inline` em scripts, zero handlers inline, `escapeHtml()`, validação de imagens por magic bytes, `stripProto_`), `<dialog>` nativo sem `window.confirm`/`alert`, e `/ponytail` (mudanças mínimas e diretas).
