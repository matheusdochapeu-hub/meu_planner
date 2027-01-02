/* Renderizadores das páginas principais do menu esquerdo (exceto Mês/Semanal/Hábitos em views-month.js). */
(function (root) {
  'use strict';

  var Sec = root.PlannerSecurity;
  var Cal = root.PlannerCalendar2027;
  var Sto = root.PlannerStorage;

  function esc(v) { return Sec.escapeHtml(v); }

  var EMPTY_TASK_MESSAGES = {
    daily: 'Nenhuma tarefa para este dia. Escreva a primeira abaixo.',
    weekly: 'Nenhuma tarefa nesta semana.',
    annual: 'Nenhuma tarefa neste mês ainda.',
    'goal-step': 'Nenhum passo ainda. Quebre esta meta em passos pequenos e marcáveis.',
    'project-task': 'Nenhuma atividade neste projeto ainda.',
    custom: 'Nenhuma tarefa nesta página ainda.'
  };

  function renderTaskItems(tasks, scope, key, emptyMsg) {
    if (!tasks || tasks.length === 0) {
      var msg = emptyMsg || EMPTY_TASK_MESSAGES[scope] || 'Nenhum item por enquanto — adicione abaixo.';
      return '<p class="page-subtitle">' + esc(msg) + '</p>';
    }
    return tasks.map(function (t) {
      return (
        '<div class="task-item ' + (t.done ? 'done' : '') + '">' +
          '<input class="task-checkbox" type="checkbox" ' + (t.done ? 'checked' : '') +
            ' data-action="toggle-task" data-scope="' + esc(scope) + '" data-key="' + esc(key) + '" data-id="' + esc(t.id) + '" aria-label="Marcar tarefa">' +
          '<input class="task-text-input" type="text" value="' + esc(t.text) + '"' +
            ' data-action="edit-task" data-scope="' + esc(scope) + '" data-key="' + esc(key) + '" data-id="' + esc(t.id) + '" maxlength="300">' +
          '<button type="button" class="btn btn-sm btn-danger" data-action="delete-task" data-scope="' + esc(scope) + '" data-key="' + esc(key) + '" data-id="' + esc(t.id) + '" aria-label="Excluir tarefa">✕</button>' +
        '</div>'
      );
    }).join('');
  }

  function renderBookmarkArtSvg(styleId, variant) {
    var st = (Sto.BOOKMARK_STYLES || []).find(function (s) { return s.id === styleId; }) ||
      (Sto.BOOKMARK_STYLES && Sto.BOOKMARK_STYLES[0]) ||
      { id: 'corvo', name: 'Corvo & Lua', image: 'icons/bm-corvo.jpg' };
    var imgSrc = st.image || ('icons/bm-' + st.id + '.jpg');
    if (variant === 'gallery') {
      return (
        '<span class="ds-bm-gallery-card">' +
          '<img class="ds-bm-img" src="' + esc(imgSrc) + '" alt="" draggable="false">' +
        '</span>'
      );
    }
    return (
      '<span class="ds-bm-flag">' +
        '<span class="ds-bm-flag-inner">' +
          '<img class="ds-bm-img" src="' + esc(imgSrc) + '" alt="" draggable="false">' +
        '</span>' +
      '</span>'
    );
  }

  function isCurrentPageBookmarked(state, ui) {
    var t = state && state.bookmark && state.bookmark.target;
    if (!t || !ui) return false;
    if (t.mode !== ui.mode) return false;
    if (ui.mode === 'month') {
      return Number(t.activeMonth) === Number(ui.activeMonth) && Number(t.monthPage) === Number(ui.monthPage);
    }
    if (t.activeTab !== ui.activeTab) return false;
    if (ui.activeTab === 'semanal') return t.activeWeekId === ui.activeWeekId;
    if (ui.activeTab === 'mensal') return Number(t.mensalTabMonth) === Number(ui.mensalTabMonth);
    if (ui.activeTab === 'inicio') return t.selectedDate === ui.selectedDate;
    return true;
  }

  function renderBookmarkSideTab(state, ui, isMobile) {
    var bm = (state && state.bookmark) || { style: 'corvo', target: null };
    var styleId = bm.style || 'corvo';
    var styleInfo = (Sto.BOOKMARK_STYLES || []).find(function (s) { return s.id === styleId; }) || { id: 'corvo', name: 'Corvo & Lua' };
    var target = bm.target || null;
    var isHome = Boolean(ui && ui.mode === 'tab' && ui.activeTab === 'inicio');
    var isHere = isCurrentPageBookmarked(state, ui);
    var hasTarget = Boolean(target);
    var isTucking = Boolean(ui && ui.bookmarkJustTucked);
    var isReadyJump = Boolean(hasTarget && isHome && !isHere);

    var titleTxt = hasTarget
      ? (isHome && !isHere
        ? ('Marca-página: clique para ir direto para ' + target.label)
        : (isHere
          ? ('Marca-página nesta página · ' + styleInfo.name + ' · clique para editar ou tirar')
          : ('Marca-página em ' + target.label + ' · clique para mover, ir ou trocar arte')))
      : ('Marca-página · ' + styleInfo.name + ' · clique para marcar esta página ou trocar arte');

    if (isMobile) {
      return (
        '<button type="button" class="month-tab month-tab-bookmark-mobile' + (hasTarget ? ' has-bookmark' : '') + (isHere ? ' is-here' : '') + '"' +
          ' data-action="bookmark-tab-click" aria-label="' + esc(titleTxt) + '" title="' + esc(titleTxt) + '">' +
          '<span class="ds-bm-mob-icon" aria-hidden="true">' + renderBookmarkArtSvg(styleId, 'mob') + '</span>' +
          (hasTarget ? '<span class="ds-bm-dot" aria-hidden="true"></span>' : '') +
        '</button>'
      );
    }

    return (
      '<button type="button" class="month-tab-bookmark' +
        (hasTarget ? ' has-bookmark' : '') +
        (isHere ? ' is-here' : '') +
        (isTucking ? ' is-tucking' : '') +
        (isReadyJump ? ' is-ready-jump' : '') + '"' +
        ' data-action="bookmark-tab-click" aria-label="' + esc(titleTxt) + '" title="' + esc(titleTxt) + '">' +
        renderBookmarkArtSvg(styleId, 'side') +
      '</button>'
    );
  }

  function renderBookmarkStyleGallery(state, ui) {
    var bm = (state && state.bookmark) || { style: 'corvo', target: null };
    var currentStyle = bm.style || 'corvo';
    var target = bm.target || null;
    var isHere = isCurrentPageBookmarked(state, ui);
    var isHome = Boolean(ui && ui.mode === 'tab' && ui.activeTab === 'inicio');

    var statusHtml = '';
    if (target) {
      statusHtml = (
        '<div class="ds-dialog-status">' +
          '<div class="ds-dialog-status-info">' +
            '<span class="ds-bookmark-kicker">' + (isHere ? 'MARCA-PÁGINA ESTÁ NESTA PÁGINA' : 'MARCA-PÁGINA COLOCADO EM') + '</span>' +
            '<strong>' + esc(target.label) + '</strong>' +
            (target.sublabel ? '<small>' + esc(target.sublabel) + '</small>' : '') +
          '</div>' +
          '<div class="row-wrap">' +
            (!isHere ? '<button type="button" class="btn btn-sm btn-primary" data-action="jump-to-bookmark">📖 Ir para lá →</button>' : '') +
            (!isHere && !isHome ? '<button type="button" class="btn btn-sm" data-action="place-bookmark">🔖 Mover para esta página</button>' : '') +
            '<button type="button" class="btn btn-sm btn-danger" data-action="clear-bookmark">✕ Tirar marca-página</button>' +
          '</div>' +
        '</div>'
      );
    } else {
      statusHtml = (
        '<div class="ds-dialog-status">' +
          '<div class="ds-dialog-status-info">' +
            '<span class="ds-bookmark-kicker">NENHUM MARCA-PÁGINA COLOCADO</span>' +
            '<strong>' + (isHome ? 'Abra qualquer aba ou mês para marcar onde parou' : 'Marque esta página para voltar direto do Início') + '</strong>' +
          '</div>' +
          '<div class="row-wrap">' +
            (!isHome ? '<button type="button" class="btn btn-sm btn-primary" data-action="place-bookmark">🔖 Colocar nesta página</button>' : '') +
          '</div>' +
        '</div>'
      );
    }

    var cards = (Sto.BOOKMARK_STYLES || []).map(function (st) {
      var active = st.id === currentStyle;
      return (
        '<button type="button" class="ds-style-card' + (active ? ' active' : '') + '" data-action="pick-bookmark-style" data-style="' + esc(st.id) + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
          '<div class="ds-style-preview">' + renderBookmarkArtSvg(st.id, 'gallery') + '</div>' +
          '<strong>' + esc(st.name) + '</strong>' +
          '<small>' + esc(st.subtitle) + '</small>' +
        '</button>'
      );
    }).join('');
    return '<div class="stack" style="gap:12px;">' + statusHtml + '<div class="ds-style-grid">' + cards + '</div></div>';
  }

  function renderDailyTrackerButtons(state, dateIso) {
    var trackers = (state && state.dailyTrackers) || [];
    if (!trackers.length) {
      return '<button type="button" class="btn btn-sm daily-tracker-empty-btn" data-action="open-tracker-editor">+ Criar botão</button>';
    }
    var logs = (state && state.dailyTrackerLogs) || {};
    var shortBr = Cal.formatShortBr(dateIso);
    return trackers.map(function (tr) {
      var active = Boolean(logs[tr.id] && logs[tr.id][dateIso]);
      return (
        '<button type="button" class="btn btn-sm daily-tracker-btn' + (active ? ' active' : '') + '"' +
          ' data-action="toggle-daily-tracker" data-tracker="' + esc(tr.id) + '" data-date="' + esc(dateIso) + '"' +
          ' title="' + esc(tr.label) + '" aria-label="' + esc(tr.label + ' em ' + shortBr) + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
          esc(tr.emoji) +
        '</button>'
      );
    }).join('');
  }

  function renderTrackerEditorBody(state, undoState) {
    var trackers = (state && state.dailyTrackers) || [];
    var undoBanner = undoState && undoState.tracker
      ? (
        '<div class="tracker-undo-bar" role="status">' +
          '<span>Botão "' + esc(undoState.tracker.label) + '" removido.</span>' +
          '<button type="button" class="btn btn-sm btn-primary" data-action="undo-delete-tracker">Desfazer</button>' +
        '</div>'
      )
      : '';

    var rows = trackers.length
      ? trackers.map(function (tr) {
          return (
            '<div class="tracker-edit-row">' +
              '<input class="input tracker-emoji-input" type="text" value="' + esc(tr.emoji) + '"' +
                ' data-action="edit-daily-tracker" data-id="' + esc(tr.id) + '" data-field="emoji" data-emoji-target="' + esc(tr.id) + '" maxlength="16" aria-label="Emoji de ' + esc(tr.label) + '">' +
              '<input class="input tracker-label-input" type="text" value="' + esc(tr.label) + '" placeholder="Nome da categoria"' +
                ' data-action="edit-daily-tracker" data-id="' + esc(tr.id) + '" data-field="label" maxlength="60" aria-label="Nome da categoria">' +
              '<button type="button" class="btn btn-sm btn-danger tracker-del-btn" data-action="delete-daily-tracker" data-id="' + esc(tr.id) + '" aria-label="Remover ' + esc(tr.label) + '">✕</button>' +
            '</div>'
          );
        }).join('')
      : '<p class="page-subtitle">Nenhum botão cadastrado ainda. Adicione o primeiro abaixo ou clique em "Restaurar padrões".</p>';

    var quickEmojis = ['🥤', '🥗', '💊', '🏃🏻‍♀️', '🔥', '🧘‍♀️', '📚', '☕', '💧', '😴', '🧴', '🎵'];
    var emojiQuickBtns = quickEmojis.map(function (em) {
      return '<button type="button" class="btn btn-sm tracker-emoji-pick" data-action="pick-tracker-emoji" data-emoji="' + esc(em) + '" aria-label="Escolher emoji ' + esc(em) + '">' + esc(em) + '</button>';
    }).join('');

    return (
      '<div class="stack" style="gap:10px;">' +
        undoBanner +
        '<div class="tracker-edit-list">' + rows + '</div>' +
        '<form class="tracker-add-form" data-action="add-daily-tracker">' +
          '<div class="tracker-edit-row">' +
            '<input id="newTrackerEmojiInput" class="input tracker-emoji-input" name="emoji" type="text" value="✨" data-emoji-target="new" maxlength="16" aria-label="Emoji do novo botão" required>' +
            '<input class="input tracker-label-input" name="label" type="text" placeholder="Nova categoria · ex.: Meditação" maxlength="60" aria-label="Nome do novo botão" required>' +
            '<button type="submit" class="btn btn-sm btn-primary">+ Adicionar</button>' +
          '</div>' +
          '<div class="tracker-emoji-suggestions" aria-label="Sugestões de emoji">' + emojiQuickBtns + '</div>' +
        '</form>' +
      '</div>'
    );
  }

  function renderInicio(state, ui) {
    var dateIso = ui.selectedDate || Cal.getDefaultPlannerDate();
    var p = Cal.parseIso(dateIso) || { year: 2027, monthIndex: 0, day: 1 };
    var wkIdx = Cal.getWeekdayMon(p.year, p.monthIndex, p.day);
    var meta = Cal.getDayMeta(dateIso);
    var selectedMoods = Sto.getMoodList(state, dateIso);
    var dayTasks = (state.dailyTasks && state.dailyTasks[dateIso]) || [];
    var dayNote = (state.dailyNotes && state.dailyNotes[dateIso]) || { goodThing: '', notes: '', moodNote: '' };
    var moonCycle = Cal.getMoonCycleStatus(dateIso);
    var moonLineTxt = moonCycle.currentIcon + ' ' + moonCycle.currentName + ' · dia ' + moonCycle.dayOfPhase + ' · ' +
      (moonCycle.daysUntilNext === 0
        ? 'muda hoje!'
        : ('faltam ' + moonCycle.daysUntilNext + (moonCycle.daysUntilNext === 1 ? ' dia' : ' dias') + ' para ' + moonCycle.nextIcon + ' ' + moonCycle.nextName + ' em ' + moonCycle.nextDateBr));

    var moodColumnsHtml = Sto.MOOD_CATEGORIES.map(function (cat) {
      var checks = (cat.emotions || cat.items.map(function (l) { return { label: l, color: cat.color, borderColor: cat.borderColor }; })).map(function (em) {
        var label = em.label;
        var isChecked = selectedMoods.indexOf(label) >= 0;
        return (
          '<label class="mood-check-item">' +
            '<input class="task-checkbox" type="checkbox" ' + (isChecked ? 'checked' : '') +
              ' data-action="toggle-mood" data-date="' + esc(dateIso) + '" data-mood="' + esc(label) + '">' +
            '<span class="mood-dot" style="background:' + esc(em.color) + ';border-color:' + esc(em.borderColor) + ';" aria-hidden="true"></span>' +
            '<span>' + esc(label) + '</span>' +
          '</label>'
        );
      }).join('');
      return (
        '<div class="mood-col" style="border-top:3px solid ' + esc(cat.color) + ';">' +
          '<h3><span class="mood-dot mood-dot-group" style="background:' + esc(cat.color) + ';border-color:' + esc(cat.borderColor) + ';" aria-hidden="true"></span>' + esc(cat.title) + '</h3>' +
          checks +
        '</div>'
      );
    }).join('');

    var coverImg = Sec.isSafeImageDataUrl(state.coverImageDataUrl)
      ? '<img class="cover-hero-bg" src="' + esc(state.coverImageDataUrl) + '" alt="Capa do planner">'
      : '';

    var dayMetaBadges = [
      '<span class="cover-meta-pill">' + esc(meta.season.icon) + ' ' + esc(meta.season.name) + '</span>',
      '<span class="cover-meta-pill">' + esc(meta.zodiac.icon) + ' ' + esc(meta.zodiac.name) + '</span>'
    ];
    meta.holidays.forEach(function (h) {
      dayMetaBadges.push('<span class="cover-meta-pill">🎉 ' + esc(h.name) + '</span>');
    });
    Sto.getCalendarEventsForDate(state, dateIso).forEach(function (ev) {
      dayMetaBadges.push('<span class="cover-meta-pill">' + esc(ev.emoji) + ' ' + esc(ev.title) + '</span>');
    });

    var dayHabits = (state.habits || []).filter(function (h) {
      return Sto.isHabitActiveForDate(h, dateIso);
    });
    var dayHabitsHtml = dayHabits.length
      ? dayHabits.map(function (h) {
          var checked = Boolean(state.habitLogs && state.habitLogs[h.id] && state.habitLogs[h.id][dateIso]);
          return (
            '<label class="quick-check-pill ' + (checked ? 'checked' : '') + '">' +
              '<input class="task-checkbox" type="checkbox" ' + (checked ? 'checked' : '') +
                ' data-action="toggle-habit-log" data-habit="' + esc(h.id) + '" data-date="' + esc(dateIso) + '">' +
              '<span>' + esc(h.name) + '</span>' +
            '</label>'
          );
        }).join('')
      : '<p class="page-subtitle">Nenhum hábito programado para este dia.</p>';

    var weather = (ui && ui.weather) || {};
    var tempTxt = weather.temp != null ? (Math.round(weather.temp) + '°C') : '--°C';
    var humTxt = weather.humidity != null ? (Math.round(weather.humidity) + '%') : '--%';
    var rainTxt = weather.rainChance != null ? (Math.round(weather.rainChance) + '%') : '--%';
    var todayIso = Cal.getDefaultPlannerDate();
    var isToday = dateIso === todayIso;
    var weekdayStr = Cal.WEEKDAYS_FULL_MON[wkIdx];
    var weekdayLower = weekdayStr.toLowerCase();
    var monthStr = Cal.MONTHS[p.monthIndex].name.toLowerCase();

    var notTodayNotice = !isToday
      ? (
        '<div class="date-notice-row">' +
          '<span>Você está vendo <strong>' + esc(Cal.formatBr(dateIso)) + '</strong></span>' +
          '<button type="button" class="btn btn-sm btn-primary" data-action="go-today" aria-label="Voltar para hoje">Voltar para hoje</button>' +
        '</div>'
      )
      : '';

    return (
      '<div class="stack">' +
        '<section class="cover-hero cover-hero-editable" data-action="pick-main-cover" tabindex="0" role="button" title="Clique na capa para trocar a imagem" aria-label="Capa principal · clique para trocar a imagem">' +
          coverImg +
          '<input id="mainCoverFileInput" type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden data-action="upload-main-cover">' +
          '<div class="cover-hero-content">' +
            '<div class="cover-hero-top">' +
              '<h1 class="cover-hello">Olá, ' + esc(state.ownerName) + ' ✨</h1>' +
              '<div class="cover-hero-badges">' + dayMetaBadges.join('') + '</div>' +
            '</div>' +
            '<p class="cover-date-line">Hoje é ' + esc(weekdayStr) + ', dia ' + Cal.pad2(p.day) + ' de ' + esc(monthStr) + ' de 2027.</p>' +
            '<div class="cover-info-pills">' +
              '<span class="cover-info-line" id="coverWeatherLine">🌤️ Faz ' + esc(tempTxt) + ' em Ribeirão Preto - SP · Umidade: ' + esc(humTxt) + ' · Chuva hoje: ' + esc(rainTxt) + '</span>' +
              '<span class="cover-info-line">' + esc(moonLineTxt) + '</span>' +
            '</div>' +
          '</div>' +
          (state.coverImageDataUrl ? '<button type="button" class="cover-clear-btn" data-action="clear-main-cover" aria-label="Remover imagem da capa" title="Remover imagem da capa">✕ Remover foto</button>' : '') +
        '</section>' +

        '<section class="card card-soft date-bar-card" aria-label="Navegação por data">' +
          '<div class="date-bar-controls">' +
            '<button type="button" class="btn btn-sm" data-action="shift-date" data-delta="-1">◀ Ontem</button>' +
            '<input type="date" class="input date-bar-input" min="2027-01-01" max="2027-12-31" value="' + esc(dateIso) + '" data-action="pick-date" aria-label="Data selecionada">' +
            '<button type="button" class="btn btn-sm" data-action="shift-date" data-delta="1">Amanhã ▶</button>' +
          '</div>' +
          notTodayNotice +
        '</section>' +

        '<section class="card">' +
          '<div class="row-wrap card-head-between">' +
            '<div>' +
              '<h2 class="section-title">Tarefas do Dia</h2>' +
              '<p class="page-subtitle">' + esc(Cal.formatBr(dateIso)) + ' · ' + esc(weekdayLower) + '</p>' +
            '</div>' +
            '<span class="pill-tag">' + dayTasks.filter(function (t) { return t.done; }).length + '/' + dayTasks.length + ' concluídas</span>' +
          '</div>' +
          '<div class="task-list">' + renderTaskItems(dayTasks, 'daily', dateIso) + '</div>' +
          '<form class="add-row" data-action="add-task" data-scope="daily" data-key="' + esc(dateIso) + '">' +
            '<input class="input" name="text" type="text" placeholder="Nova tarefa para ' + esc(Cal.formatShortBr(dateIso)) + '..." maxlength="300" aria-label="Nova tarefa do dia" required>' +
            '<button type="submit" class="btn btn-primary">+ Adicionar</button>' +
          '</form>' +
          '<div class="field-block">' +
            '<label class="field-label" for="dailyGoodThingInput">Coisa boa de hoje / Nota do dia</label>' +
            '<input id="dailyGoodThingInput" class="input" type="text" value="' + esc(dayNote.goodThing) + '" placeholder="Uma pequena vitória ou momento gostoso de hoje..." data-action="edit-daily-note" data-date="' + esc(dateIso) + '" data-field="goodThing" maxlength="500">' +
          '</div>' +
        '</section>' +

        '<section class="card">' +
          '<div class="row-wrap card-head-between" style="margin-bottom:10px;">' +
            '<div>' +
              '<h2 class="section-title">Como está seu humor hoje?</h2>' +
              '<p class="page-subtitle">Marque uma ou mais emoções</p>' +
            '</div>' +
          '</div>' +
          '<div class="mood-columns">' + moodColumnsHtml + '</div>' +
          '<div class="field-block">' +
            '<label class="field-label" for="dailyMoodNoteInput">Como você está se sentindo hoje?</label>' +
            '<textarea id="dailyMoodNoteInput" class="textarea" placeholder="Escreva livremente sobre seus sentimentos e pensamentos..." data-action="edit-daily-note" data-date="' + esc(dateIso) + '" data-field="moodNote" maxlength="1500">' + esc(dayNote.moodNote || '') + '</textarea>' +
          '</div>' +
        '</section>' +

        '<section class="card daily-tracker-bar" aria-label="Botões rápidos do dia">' +
          '<div class="daily-tracker-row">' + renderDailyTrackerButtons(state, dateIso) + '</div>' +
          '<button type="button" class="btn btn-sm daily-tracker-edit-btn" data-action="open-tracker-editor" title="Editar, acrescentar ou remover botões" aria-label="Editar botões do dia">✏️</button>' +
        '</section>' +

        '<section class="card">' +
          '<div class="row-wrap card-head-between" style="margin-bottom:10px;">' +
            '<div>' +
              '<h2 class="section-title">Controle de Hábitos do Dia</h2>' +
              '<p class="page-subtitle">Dia ' + esc(Cal.formatBr(dateIso)) + ' · sincronizado com o rastreador mensal e semanal</p>' +
            '</div>' +
            '<button type="button" class="btn btn-sm" data-action="go-tab" data-tab="habitos">Gerenciar hábitos</button>' +
          '</div>' +
          '<div class="row-wrap">' + dayHabitsHtml + '</div>' +
        '</section>' +
      '</div>'
    );
  }

  function polarToCartesian(cx, cy, r, angleDeg) {
    var rad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad)
    };
  }

  function donutSlicePath(cx, cy, rInner, rOuter, startDeg, endDeg) {
    var p1 = polarToCartesian(cx, cy, rOuter, startDeg);
    var p2 = polarToCartesian(cx, cy, rOuter, endDeg);
    var p3 = polarToCartesian(cx, cy, rInner, endDeg);
    var p4 = polarToCartesian(cx, cy, rInner, startDeg);
    var largeArc = (endDeg - startDeg) > 180 ? 1 : 0;
    return (
      'M ' + p1.x.toFixed(2) + ' ' + p1.y.toFixed(2) +
      ' A ' + rOuter.toFixed(2) + ' ' + rOuter.toFixed(2) + ' 0 ' + largeArc + ' 1 ' + p2.x.toFixed(2) + ' ' + p2.y.toFixed(2) +
      ' L ' + p3.x.toFixed(2) + ' ' + p3.y.toFixed(2) +
      ' A ' + rInner.toFixed(2) + ' ' + rInner.toFixed(2) + ' 0 ' + largeArc + ' 0 ' + p4.x.toFixed(2) + ' ' + p4.y.toFixed(2) +
      ' Z'
    );
  }

  function getContrastTextColor(hex) {
    var clean = String(hex || '').replace('#', '');
    if (clean.length !== 6) return '#2E0D18';
    var r = parseInt(clean.slice(0, 2), 16) / 255;
    var g = parseInt(clean.slice(2, 4), 16) / 255;
    var b = parseInt(clean.slice(4, 6), 16) / 255;
    var lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return lum > 0.52 ? '#2E0D18' : '#FFFFFF';
  }

  function buildWeightedGroupBackground(groups) {
    if (!groups || !groups.length) return '';
    if (groups.length === 1) return groups[0].color;
    var stops = [];
    var acc = 0;
    for (var i = 0; i < groups.length; i++) {
      var start = acc;
      acc += (groups[i].share || 0) * 100;
      var end = i === groups.length - 1 ? 100 : acc;
      stops.push(groups[i].color + ' ' + start.toFixed(1) + '% ' + end.toFixed(1) + '%');
    }
    return 'linear-gradient(135deg, ' + stops.join(', ') + ')';
  }

  function renderMoodFortuneWheel(state, ui, mIdx) {
    var scope = (ui && ui.moodWheelScope === 'year') ? 'year' : 'month';
    var moodData = Sto.computeMoodAnalytics(state, scope === 'year' ? 'year' : mIdx);
    var selected = (ui && ui.wheelSelected) || null;
    var totalMarks = moodData.totalMarks;
    var maxEm = moodData.maxEmotionCount;
    var periodLabel = scope === 'year' ? 'Ano de 2027' : Cal.MONTHS[mIdx].name;

    var selectedGroup = null;
    var selectedEmotion = null;
    if (selected && selected.kind === 'group') {
      selectedGroup = moodData.groups.find(function (g) { return g.id === selected.key; }) || null;
    } else if (selected && selected.kind === 'emotion') {
      for (var gi = 0; gi < moodData.groups.length; gi++) {
        var found = moodData.groups[gi].emotions.find(function (e) { return e.label === selected.key; });
        if (found) {
          selectedGroup = moodData.groups[gi];
          selectedEmotion = found;
          break;
        }
      }
    }

    var cx = 230;
    var cy = 230;
    var rInner = 64;
    var rGroup = 104;
    var rBase = 108;
    var rEmpty = 152;
    var rZero = 123;
    var rActiveMin = 140;
    var rMax = 194;
    var rRim = 204;

    // Anéis guia e moldura da Roda da Fortuna
    var guidesSvg = [138, 166, 194].map(function (rg) {
      return '<circle cx="' + cx + '" cy="' + cy + '" r="' + rg + '" fill="none" stroke="#E8CED6" stroke-width="1" stroke-dasharray="3 4"></circle>';
    }).join('');

    var spokesSvg = '';
    var rimPinsSvg = '<circle cx="' + cx + '" cy="' + cy + '" r="' + rRim + '" fill="none" stroke="#C89B54" stroke-width="1.6" opacity="0.75"></circle>';
    for (var pin = 0; pin < 30; pin++) {
      var pinAngle = -90 + pin * 12;
      var isGroupBoundary = pin % 6 === 0;
      var pinPt = polarToCartesian(cx, cy, rRim, pinAngle);
      if (isGroupBoundary) {
        var spokeStart = polarToCartesian(cx, cy, rInner, pinAngle);
        var spokeEnd = polarToCartesian(cx, cy, rRim, pinAngle);
        spokesSvg += '<line x1="' + spokeStart.x.toFixed(1) + '" y1="' + spokeStart.y.toFixed(1) + '" x2="' + spokeEnd.x.toFixed(1) + '" y2="' + spokeEnd.y.toFixed(1) + '" stroke="#FFFBF8" stroke-width="2"></line>';
        rimPinsSvg += '<circle cx="' + pinPt.x.toFixed(1) + '" cy="' + pinPt.y.toFixed(1) + '" r="4.2" fill="#C89B54" stroke="#5A0E24" stroke-width="1.1"></circle>';
      } else {
        rimPinsSvg += '<circle cx="' + pinPt.x.toFixed(1) + '" cy="' + pinPt.y.toFixed(1) + '" r="2.2" fill="#D9B77A" stroke="#7E1635" stroke-width="0.6"></circle>';
      }
    }

    var groupSlicesSvg = '';
    var emotionPetalsSvg = '';

    moodData.groups.forEach(function (g, gIdx) {
      var gStart = -90 + gIdx * 72;
      var gEnd = gStart + 72;
      var gPad = 0.9;
      var isGrpSelected = Boolean(selectedGroup && !selectedEmotion && selectedGroup.id === g.id);
      var isGrpActive = totalMarks === 0 || g.count > 0 || isGrpSelected || (selectedGroup && selectedGroup.id === g.id);
      var gOpacity = isGrpActive ? 1 : 0.42;
      var gPath = donutSlicePath(cx, cy, rInner, rGroup, gStart + gPad, gEnd - gPad);
      var gMid = polarToCartesian(cx, cy, (rInner + rGroup) / 2, gStart + 36);
      var gAria = g.title + ': ' + g.count + (g.count === 1 ? ' marcação' : ' marcações') + ' (' + g.pct + '%)';

      groupSlicesSvg += (
        '<g class="wheel-slice' + (isGrpSelected ? ' is-selected' : '') + '" role="button" tabindex="0"' +
          ' data-action="select-wheel-item" data-kind="group" data-key="' + esc(g.id) + '" aria-label="' + esc(gAria) + '">' +
          '<path d="' + gPath + '" fill="' + esc(g.color) + '" fill-opacity="' + gOpacity + '"' +
            ' stroke="' + (isGrpSelected ? '#2E0D18' : esc(g.borderColor)) + '" stroke-width="' + (isGrpSelected ? '2.6' : '1.1') + '"></path>' +
          '<text x="' + gMid.x.toFixed(1) + '" y="' + (totalMarks > 0 ? (gMid.y - 3).toFixed(1) : (gMid.y + 4).toFixed(1)) + '" text-anchor="middle" fill="' + esc(g.textColor) + '" class="wheel-group-label">' + esc(g.shortTitle) + '</text>' +
          (totalMarks > 0
            ? '<text x="' + gMid.x.toFixed(1) + '" y="' + (gMid.y + 11).toFixed(1) + '" text-anchor="middle" fill="' + esc(g.textColor) + '" class="wheel-group-pct">' + g.pct + '%</text>'
            : '') +
          '<title>' + esc(gAria + ' · ' + g.role) + '</title>' +
        '</g>'
      );

      g.emotions.forEach(function (em, eIdx) {
        var eStart = gStart + eIdx * 12;
        var eEnd = eStart + 12;
        var ePad = 0.65;
        var isEmSelected = Boolean(selectedEmotion && selectedEmotion.label === em.label);
        var rOut;
        var eOpacity;
        var strokeW;

        if (totalMarks === 0) {
          rOut = rEmpty;
          eOpacity = isEmSelected ? 1 : 0.86;
          strokeW = isEmSelected ? 2.4 : 1;
        } else if (em.count > 0) {
          var ratio = maxEm > 0 ? (em.count / maxEm) : 0;
          rOut = rActiveMin + ratio * (rMax - rActiveMin);
          eOpacity = 1;
          strokeW = isEmSelected ? 2.5 : 1.25;
        } else {
          rOut = rZero;
          eOpacity = isEmSelected ? 0.9 : 0.28;
          strokeW = isEmSelected ? 2.2 : 0.8;
        }

        var ePath = donutSlicePath(cx, cy, rBase, rOut, eStart + ePad, eEnd - ePad);
        var eAria = em.label + ' (' + g.title + '): ' + em.count + (em.count === 1 ? ' vez' : ' vezes') + (totalMarks > 0 ? (' · ' + em.pct + '%') : '');
        var countTextSvg = '';
        if (em.count > 0 && rOut >= 136) {
          var numPt = polarToCartesian(cx, cy, rOut - 12, eStart + 6);
          countTextSvg = '<text x="' + numPt.x.toFixed(1) + '" y="' + (numPt.y + 3.5).toFixed(1) + '" text-anchor="middle" fill="' + getContrastTextColor(em.color) + '" class="wheel-petal-count">' + em.count + '</text>';
        }

        emotionPetalsSvg += (
          '<g class="wheel-slice wheel-petal' + (isEmSelected ? ' is-selected' : '') + '" role="button" tabindex="0"' +
            ' data-action="select-wheel-item" data-kind="emotion" data-key="' + esc(em.label) + '" aria-label="' + esc(eAria) + '">' +
            '<path d="' + ePath + '" fill="' + esc(em.color) + '" fill-opacity="' + eOpacity + '"' +
              ' stroke="' + (isEmSelected ? '#2E0D18' : esc(em.borderColor)) + '" stroke-width="' + strokeW + '"></path>' +
            countTextSvg +
            '<title>' + esc(eAria + ' — ' + em.desc) + '</title>' +
          '</g>'
        );
      });
    });

    // Medalhão central
    var hubRingColor = selectedEmotion
      ? selectedEmotion.color
      : (selectedGroup ? selectedGroup.color : (moodData.dominantGroup ? moodData.dominantGroup.color : '#C89B54'));
    var hubRingBorder = selectedEmotion
      ? selectedEmotion.borderColor
      : (selectedGroup ? selectedGroup.borderColor : (moodData.dominantGroup ? moodData.dominantGroup.borderColor : '#7E1635'));

    var hubTop = 'Roda 2027';
    var hubBig = '30';
    var hubSub = 'emoções';
    if (selectedEmotion) {
      hubTop = selectedEmotion.label;
      hubBig = totalMarks > 0 ? (selectedEmotion.pct + '%') : '0×';
      hubSub = selectedEmotion.count + (selectedEmotion.count === 1 ? ' dia' : ' dias');
    } else if (selectedGroup) {
      hubTop = selectedGroup.shortTitle;
      hubBig = totalMarks > 0 ? (selectedGroup.pct + '%') : '0%';
      hubSub = selectedGroup.count + (selectedGroup.count === 1 ? ' marca' : ' marcas');
    } else if (totalMarks > 0 && moodData.dominantGroup) {
      hubTop = moodData.dominantGroup.shortTitle;
      hubBig = moodData.dominantGroup.pct + '%';
      hubSub = moodData.totalDays + (moodData.totalDays === 1 ? ' dia' : ' dias');
    }

    var hubSvg = (
      '<g class="wheel-hub">' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="58" fill="#FFFBF8" stroke="' + esc(hubRingColor) + '" stroke-width="5"></circle>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="53" fill="none" stroke="' + esc(hubRingBorder) + '" stroke-width="1" stroke-dasharray="2 3" opacity="0.65"></circle>' +
        '<text x="' + cx + '" y="' + (cy - 16) + '" text-anchor="middle" class="wheel-hub-top">' + esc(hubTop) + '</text>' +
        '<text x="' + cx + '" y="' + (cy + 10) + '" text-anchor="middle" class="wheel-hub-big">' + esc(hubBig) + '</text>' +
        '<text x="' + cx + '" y="' + (cy + 28) + '" text-anchor="middle" class="wheel-hub-sub">' + esc(hubSub) + '</text>' +
      '</g>'
    );

    // Painel inspetor lateral (detalhe da seleção ou estado vazio/resumo)
    var inspectorHtml = '';
    if (selectedEmotion && selectedGroup) {
      var dateChips = selectedEmotion.dates.length
        ? selectedEmotion.dates.slice(-10).map(function (dIso) {
            return '<button type="button" class="btn btn-sm wheel-date-chip" data-action="jump-to-mood-date" data-date="' + esc(dIso) + '">' + esc(Cal.formatShortBr(dIso)) + '</button>';
          }).join('')
        : '<span class="page-subtitle">Ainda sem registros em ' + esc(periodLabel) + '.</span>';
      inspectorHtml = (
        '<div class="wheel-inspector">' +
          '<div class="row-wrap card-head-between">' +
            '<div class="row-wrap">' +
              '<span class="mood-dot mood-dot-lg" style="background:' + esc(selectedEmotion.color) + ';border-color:' + esc(selectedEmotion.borderColor) + ';"></span>' +
              '<div>' +
                '<strong class="wheel-inspector-title">' + esc(selectedEmotion.label) + '</strong>' +
                '<div class="page-subtitle">' + esc(selectedGroup.title) + ' · ' + esc(selectedEmotion.color) + '</div>' +
              '</div>' +
            '</div>' +
            '<button type="button" class="btn btn-sm" data-action="clear-wheel-selection">Visão geral</button>' +
          '</div>' +
          '<p class="wheel-inspector-desc">' + esc(selectedEmotion.desc) + ' — <strong>' + selectedEmotion.count + (selectedEmotion.count === 1 ? ' registro' : ' registros') + '</strong>' + (totalMarks > 0 ? (' · ' + selectedEmotion.pct + '% do período') : '') + '.</p>' +
          '<div class="wheel-date-chips">' + dateChips + '</div>' +
        '</div>'
      );
    } else if (selectedGroup) {
      var gEmChips = selectedGroup.emotions.map(function (em) {
        return (
          '<button type="button" class="wheel-em-pill" data-action="select-wheel-item" data-kind="emotion" data-key="' + esc(em.label) + '">' +
            '<span class="mood-dot" style="background:' + esc(em.color) + ';border-color:' + esc(em.borderColor) + ';"></span>' +
            '<span>' + esc(em.label) + '</span>' +
            '<strong>' + em.count + '</strong>' +
          '</button>'
        );
      }).join('');
      inspectorHtml = (
        '<div class="wheel-inspector">' +
          '<div class="row-wrap card-head-between">' +
            '<div class="row-wrap">' +
              '<span class="mood-dot mood-dot-lg" style="background:' + esc(selectedGroup.color) + ';border-color:' + esc(selectedGroup.borderColor) + ';"></span>' +
              '<div>' +
                '<strong class="wheel-inspector-title">' + esc(selectedGroup.title) + '</strong>' +
                '<div class="page-subtitle">' + esc(selectedGroup.role) + ' · ' + esc(selectedGroup.color) + '</div>' +
              '</div>' +
            '</div>' +
            '<button type="button" class="btn btn-sm" data-action="clear-wheel-selection">Visão geral</button>' +
          '</div>' +
          '<p class="wheel-inspector-desc">' + esc(selectedGroup.logic) + '. Total: <strong>' + selectedGroup.count + (selectedGroup.count === 1 ? ' marcação' : ' marcações') + '</strong> em ' + selectedGroup.daysCount + (selectedGroup.daysCount === 1 ? ' dia' : ' dias') + ' · ' + selectedGroup.pct + '%.</p>' +
          '<div class="wheel-em-grid">' + gEmChips + '</div>' +
        '</div>'
      );
    } else if (totalMarks === 0) {
      inspectorHtml = (
        '<div class="wheel-inspector wheel-inspector-empty">' +
          '<strong class="wheel-inspector-title">Nenhum humor marcado em ' + esc(periodLabel) + '</strong>' +
          '<p class="wheel-inspector-desc">A roda já exibe a paleta das 5 famílias e 30 emoções. Marque seus sentimentos no dia a dia para ver cada pétala crescer conforme a frequência.</p>' +
          '<div class="row-wrap">' +
            '<button type="button" class="btn btn-sm btn-primary" data-action="go-today">Ir para Início e marcar humor</button>' +
          '</div>' +
        '</div>'
      );
    } else {
      var dom = moodData.dominantGroup;
      inspectorHtml = (
        '<div class="wheel-inspector">' +
          '<div class="row-wrap">' +
            '<span class="mood-dot mood-dot-lg" style="background:' + esc(dom.color) + ';border-color:' + esc(dom.borderColor) + ';"></span>' +
            '<div>' +
              '<strong class="wheel-inspector-title">Predominante: ' + esc(dom.title) + ' · ' + dom.pct + '%</strong>' +
              '<div class="page-subtitle">' + moodData.totalDays + (moodData.totalDays === 1 ? ' dia registrado' : ' dias registrados') + ' · ' + totalMarks + (totalMarks === 1 ? ' emoção marcada' : ' emoções marcadas') + '</div>' +
            '</div>' +
          '</div>' +
          '<p class="wheel-inspector-desc">' + esc(dom.logic) + '. Clique em qualquer grupo ou pétala da roda para ver os detalhes e datas.</p>' +
        '</div>'
      );
    }

    // Legenda agrupada e recolhível (Regra 1 e 2)
    var legendGroupsHtml = moodData.groups.map(function (g) {
      var isOpen = Boolean(selectedGroup && selectedGroup.id === g.id);
      var emotionsRows = g.emotions.map(function (em) {
        var activeCls = selectedEmotion && selectedEmotion.label === em.label ? ' is-selected' : '';
        return (
          '<button type="button" class="wheel-legend-em' + activeCls + '" data-action="select-wheel-item" data-kind="emotion" data-key="' + esc(em.label) + '">' +
            '<span class="mood-dot" style="background:' + esc(em.color) + ';border-color:' + esc(em.borderColor) + ';" aria-hidden="true"></span>' +
            '<span class="wheel-legend-em-name">' + esc(em.label) + '</span>' +
            '<span class="wheel-legend-em-val">' + em.count + (totalMarks > 0 ? (' · ' + em.pct + '%') : '') + '</span>' +
          '</button>'
        );
      }).join('');

      return (
        '<details class="wheel-group-details"' + (isOpen ? ' open' : '') + '>' +
          '<summary class="wheel-group-summary">' +
            '<span class="mood-dot mood-dot-group" style="background:' + esc(g.color) + ';border-color:' + esc(g.borderColor) + ';" aria-hidden="true"></span>' +
            '<span class="wheel-group-summary-main">' +
              '<span class="wheel-group-summary-head">' +
                '<strong>' + esc(g.title) + '</strong>' +
                '<span class="wheel-group-summary-val">' + g.count + ' · ' + g.pct + '%</span>' +
              '</span>' +
              '<span class="wheel-group-bar" aria-hidden="true"><span style="width:' + g.pct + '%;background:' + esc(g.color) + ';"></span></span>' +
            '</span>' +
          '</summary>' +
          '<div class="wheel-legend-em-list">' + emotionsRows + '</div>' +
        '</details>'
      );
    }).join('');

    // Faixa cromática ponderada por grupo (Regra 3 — sem mistura marrom-lama)
    var chromaticStripHtml = '';
    if (scope === 'month') {
      var daysInMonth = Cal.MONTHS[mIdx].days;
      var dayCells = [];
      for (var day = 1; day <= daysInMonth; day++) {
        var dIso = Cal.toIso(2027, mIdx, day);
        var entry = moodData.byDate[dIso];
        if (entry && entry.groups.length) {
          var bg = buildWeightedGroupBackground(entry.groups);
          var txtColor = getContrastTextColor(entry.dominantColor);
          var tip = Cal.formatBr(dIso) + ': ' + entry.labels.join(', ');
          dayCells.push(
            '<button type="button" class="mood-strip-day has-mood" style="background:' + bg + ';color:' + txtColor + ';border-color:' + esc(entry.groups[0].borderColor) + ';"' +
              ' data-action="jump-to-mood-date" data-date="' + esc(dIso) + '" title="' + esc(tip) + '" aria-label="' + esc(tip) + '">' + day + '</button>'
          );
        } else {
          var emptyTip = Cal.formatBr(dIso) + ': sem humor registrado';
          dayCells.push(
            '<button type="button" class="mood-strip-day" data-action="jump-to-mood-date" data-date="' + esc(dIso) + '" title="' + esc(emptyTip) + '" aria-label="' + esc(emptyTip) + '">' + day + '</button>'
          );
        }
      }
      chromaticStripHtml = (
        '<div class="mood-strip-block">' +
          '<div class="row-wrap card-head-between">' +
            '<strong class="mood-strip-title">Mapa cromático de ' + esc(Cal.MONTHS[mIdx].name) + '</strong>' +
            '<span class="page-subtitle">Proporção por grupo · clique em um dia para abrir</span>' +
          '</div>' +
          '<div class="mood-strip-days">' + dayCells.join('') + '</div>' +
        '</div>'
      );
    } else {
      var monthCells = moodData.byMonth.map(function (mb) {
        var bg = mb.groups.length ? buildWeightedGroupBackground(mb.groups) : '';
        var tip = mb.name + ': ' + (mb.days ? (mb.days + ' dias · ' + mb.groups.map(function (g) { return g.shortTitle + ' ' + Math.round(g.share * 100) + '%'; }).join(', ')) : 'sem registros');
        return (
          '<div class="mood-strip-month" title="' + esc(tip) + '">' +
            '<span class="mood-strip-month-code">' + esc(mb.code) + '</span>' +
            '<div class="mood-strip-month-bar" style="' + (bg ? ('background:' + bg + ';') : '') + '"></div>' +
            '<span class="mood-strip-month-days">' + mb.days + 'd</span>' +
          '</div>'
        );
      }).join('');
      chromaticStripHtml = (
        '<div class="mood-strip-block">' +
          '<div class="row-wrap card-head-between">' +
            '<strong class="mood-strip-title">Mapa cromático de 2027</strong>' +
            '<span class="page-subtitle">Distribuição ponderada por grupo mês a mês</span>' +
          '</div>' +
          '<div class="mood-strip-months">' + monthCells + '</div>' +
        '</div>'
      );
    }

    return (
      '<section class="card fortune-wheel-card" aria-label="Roda da Fortuna das Emoções">' +
        '<div class="row-wrap card-head-between fortune-wheel-head">' +
          '<div>' +
            '<h2 class="section-title">Roda da Fortuna das Emoções</h2>' +
            '<p class="page-subtitle">5 famílias cromáticas no anel interno e 30 emoções no anel externo · ' + esc(periodLabel) + '</p>' +
          '</div>' +
          '<div class="row-wrap" role="group" aria-label="Período da Roda das Emoções">' +
            '<button type="button" class="btn btn-sm ' + (scope === 'month' ? 'btn-primary' : '') + '" data-action="set-wheel-scope" data-scope="month">' + esc(Cal.MONTHS[mIdx].name) + '</button>' +
            '<button type="button" class="btn btn-sm ' + (scope === 'year' ? 'btn-primary' : '') + '" data-action="set-wheel-scope" data-scope="year">Ano 2027</button>' +
          '</div>' +
        '</div>' +

        '<div class="fortune-wheel-layout">' +
          '<div class="fortune-wheel-stage">' +
            '<svg class="fortune-wheel-svg" viewBox="0 0 460 460" role="img" aria-label="Roda da Fortuna das Emoções de ' + esc(periodLabel) + '">' +
              guidesSvg +
              spokesSvg +
              emotionPetalsSvg +
              groupSlicesSvg +
              rimPinsSvg +
              hubSvg +
            '</svg>' +
          '</div>' +
          '<div class="fortune-wheel-side">' +
            inspectorHtml +
            '<div class="wheel-legend-groups">' + legendGroupsHtml + '</div>' +
          '</div>' +
        '</div>' +

        chromaticStripHtml +
      '</section>'
    );
  }

  function renderEmagrecimentoSection(state, ui) {
    var entries = (state && state.bioimpedanceEntries) || [];
    var latest = entries[0] || null;
    var defaultDate = (ui && ui.selectedDate && Sec.DATE_RE.test(ui.selectedDate))
      ? ui.selectedDate
      : Cal.getDefaultPlannerDate();

    var summaryHtml = latest
      ? (
        '<div class="grid-4 bio-summary-grid">' +
          '<div class="metric-tile"><small>Último peso</small><strong>' + esc(latest.weightKg ? (latest.weightKg + ' kg') : '--') + '</strong><div class="metric-delta">' + esc(Cal.formatBr(latest.date)) + '</div></div>' +
          '<div class="metric-tile"><small>Gordura corporal</small><strong>' + esc(latest.bodyFatPct ? (latest.bodyFatPct + '%') : '--') + '</strong><div class="metric-delta">Bioimpedância</div></div>' +
          '<div class="metric-tile"><small>Massa muscular</small><strong>' + esc(latest.muscleMassKg ? (latest.muscleMassKg + ' kg') : '--') + '</strong><div class="metric-delta">Músculo esquelético</div></div>' +
          '<div class="metric-tile"><small>Gordura visceral</small><strong>' + esc(latest.visceralFat || '--') + '</strong><div class="metric-delta">Nível</div></div>' +
        '</div>'
      )
      : '';

    var listHtml = entries.length
      ? entries.map(function (be) {
          var kindIcon = be.sourceKind === 'pdf' ? '📄' : (be.sourceKind === 'image' ? '📷' : '📝');
          var thumb = Sec.isSafeImageDataUrl(be.previewDataUrl)
            ? '<img class="bio-entry-thumb" src="' + esc(be.previewDataUrl) + '" alt="Foto da bioimpedância">'
            : '<div class="bio-entry-icon" aria-hidden="true">' + kindIcon + '</div>';
          return (
            '<article class="bio-entry-card">' +
              '<div class="bio-entry-head">' +
                thumb +
                '<div class="bio-entry-meta">' +
                  '<strong>' + esc(Cal.formatBr(be.date)) + (be.sourceName ? (' · ' + esc(be.sourceName)) : '') + '</strong>' +
                  '<small>' + (be.sourceKind === 'pdf' ? 'PDF anexado' : (be.sourceKind === 'image' ? 'Foto anexada' : 'Registro manual')) + '</small>' +
                '</div>' +
                '<button type="button" class="btn btn-sm btn-danger" data-action="delete-bio-entry" data-id="' + esc(be.id) + '" aria-label="Remover exame">✕</button>' +
              '</div>' +
              '<div class="grid-4 bio-fields-grid">' +
                '<label class="bio-field"><span>Peso · kg</span><input class="input" type="text" value="' + esc(be.weightKg) + '" placeholder="Ex.: 62,4" data-action="edit-bio-entry" data-id="' + esc(be.id) + '" data-field="weightKg" maxlength="20"></label>' +
                '<label class="bio-field"><span>Gordura · %</span><input class="input" type="text" value="' + esc(be.bodyFatPct) + '" placeholder="Ex.: 24,5" data-action="edit-bio-entry" data-id="' + esc(be.id) + '" data-field="bodyFatPct" maxlength="20"></label>' +
                '<label class="bio-field"><span>Massa muscular · kg</span><input class="input" type="text" value="' + esc(be.muscleMassKg) + '" placeholder="Ex.: 25,1" data-action="edit-bio-entry" data-id="' + esc(be.id) + '" data-field="muscleMassKg" maxlength="20"></label>' +
                '<label class="bio-field"><span>Gordura visceral</span><input class="input" type="text" value="' + esc(be.visceralFat) + '" placeholder="Ex.: 5" data-action="edit-bio-entry" data-id="' + esc(be.id) + '" data-field="visceralFat" maxlength="20"></label>' +
              '</div>' +
              '<input class="input" type="text" value="' + esc(be.notes) + '" placeholder="Observações do exame..." data-action="edit-bio-entry" data-id="' + esc(be.id) + '" data-field="notes" maxlength="400">' +
            '</article>'
          );
        }).join('')
      : (
        '<div class="bio-empty-box">' +
          '<strong>Espaço pronto para sua bioimpedância</strong>' +
          '<p class="page-subtitle">Suba o PDF ou tire uma foto do seu exame acima. A leitura automática dos dados será ajustada assim que você enviar o exemplo.</p>' +
        '</div>'
      );

    return (
      '<section class="card bio-section" id="emagrecimentoSection" aria-label="Emagrecimento">' +
        '<div class="row-wrap card-head-between">' +
          '<div>' +
            '<h2 class="section-title">Emagrecimento</h2>' +
            '<p class="page-subtitle">Suba o PDF ou tire uma foto da sua bioimpedância para analisar e acompanhar sua evolução.</p>' +
          '</div>' +
          '<div class="row-wrap">' +
            '<label class="btn btn-sm btn-primary">📄 Enviar PDF<input type="file" accept="application/pdf,.pdf" hidden data-action="upload-bio-pdf"></label>' +
            '<label class="btn btn-sm btn-primary">📷 Tirar foto<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" capture="environment" hidden data-action="upload-bio-photo"></label>' +
            '<button type="button" class="btn btn-sm" data-action="add-bio-manual" data-date="' + esc(defaultDate) + '">+ Registrar</button>' +
          '</div>' +
        '</div>' +
        summaryHtml +
        '<div class="stack" style="gap:10px;">' + listHtml + '</div>' +
      '</section>'
    );
  }

  function renderMetricas(state, ui) {
    var dateIso = (ui && ui.selectedDate) || Cal.getDefaultPlannerDate();
    var p = Cal.parseIso(dateIso) || { year: 2027, monthIndex: 0, day: 1 };
    var mIdx = ui && ui.metricsMonth != null ? Math.max(0, Math.min(11, Number(ui.metricsMonth))) : p.monthIndex;
    var metrics = Sto.computePeriodComparison(state, mIdx);
    var curM = metrics.currentMonth;
    var prevM = metrics.previousMonth;

    var deltaTaskTxt = prevM
      ? ((metrics.deltaCompletionPct >= 0 ? '+' : '') + metrics.deltaCompletionPct + '% vs ' + esc(prevM.monthName))
      : 'Primeiro mês do ano';
    var deltaHabitTxt = prevM
      ? ((metrics.deltaHabitPct >= 0 ? '+' : '') + metrics.deltaHabitPct + '% vs ' + esc(prevM.monthName))
      : 'Base inicial de 2027';

    var monthOpts = Cal.MONTHS.map(function (m) {
      return '<option value="' + m.index + '" ' + (m.index === mIdx ? 'selected' : '') + '>' + esc(m.name) + '</option>';
    }).join('');

    var monthBars = metrics.year.byMonth.map(function (m) {
      var barCol = Sto.getMonthColor(state, m.monthIndex);
      return (
        '<div class="metric-month-row">' +
          '<span class="metric-month-code" style="color:' + esc(barCol) + ';">' + esc(Cal.MONTHS[m.monthIndex].code) + '</span>' +
          '<div class="progress-bar metric-month-bar"><span style="width:' + m.completionPct + '%;background:' + esc(barCol) + ';"></span></div>' +
          '<span class="metric-month-val">' + m.done + '/' + m.totalTasks + ' · ' + m.completionPct + '%</span>' +
        '</div>'
      );
    }).join('');

    var trackerMetrics = Sto.computeDailyTrackerMetrics(state, mIdx);
    var trackerCardsHtml = trackerMetrics.items.length
      ? trackerMetrics.items.map(function (it) {
          var deltaTxt = it.prevMonthCount !== null
            ? ((it.deltaCount >= 0 ? '+' : '') + it.deltaCount + ' vs ' + esc(trackerMetrics.prevMonthName))
            : 'Início de 2027';
          var deltaCls = it.prevMonthCount !== null ? (it.deltaCount >= 0 ? 'up' : 'down') : '';
          return (
            '<div class="tracker-metric-card">' +
              '<div class="tracker-metric-head">' +
                '<span class="tracker-metric-emoji" aria-hidden="true">' + esc(it.emoji) + '</span>' +
                '<div class="tracker-metric-meta">' +
                  '<strong>' + esc(it.label) + '</strong>' +
                  '<small>' + it.monthCount + ' / ' + trackerMetrics.daysInMonth + ' dias · ' + it.monthPct + '%</small>' +
                '</div>' +
              '</div>' +
              '<div class="progress-bar"><span style="width:' + it.monthPct + '%"></span></div>' +
              '<div class="tracker-metric-foot">' +
                '<span class="metric-delta ' + deltaCls + '">' + deltaTxt + '</span>' +
                '<span class="tracker-metric-year">' + it.yearCount + ' no ano</span>' +
              '</div>' +
            '</div>'
          );
        }).join('')
      : '<p class="page-subtitle">Nenhum botão diário cadastrado. Clique em "Editar botões" para criar.</p>';

    return (
      '<div class="stack">' +
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">Métricas & Evolução</h1>' +
            '<p class="page-subtitle">O que foi feito, o que ficou pendente e a evolução comparada com os períodos anteriores.</p>' +
          '</div>' +
          '<select class="select" style="width:auto;" data-action="pick-metrics-month" aria-label="Mês das métricas">' + monthOpts + '</select>' +
        '</div>' +
        '<div class="grid-4">' +
          '<div class="metric-tile"><small>Tarefas em ' + esc(curM.monthName) + '</small><strong>' + curM.done + ' / ' + curM.totalTasks + '</strong><div class="metric-delta ' + (metrics.deltaCompletionPct >= 0 ? 'up' : 'down') + '">' + curM.completionPct + '% feitas · ' + deltaTaskTxt + '</div></div>' +
          '<div class="metric-tile"><small>Consistência de Hábitos</small><strong>' + curM.habitPct + '%</strong><div class="metric-delta ' + (metrics.deltaHabitPct >= 0 ? 'up' : 'down') + '">' + curM.habitChecks + ' marcas · ' + deltaHabitTxt + '</div></div>' +
          '<div class="metric-tile"><small>Descansos em ' + esc(curM.monthName) + '</small><strong>' + curM.restDays + ' dias</strong><div class="metric-delta up">Equilíbrio e pausa</div></div>' +
          '<div class="metric-tile"><small>Total Anual 2027</small><strong>' + metrics.year.done + ' feitas</strong><div class="metric-delta">' + metrics.year.pending + ' pendentes · ' + metrics.year.doneGoals + '/' + metrics.year.activeGoals + ' metas</div></div>' +
        '</div>' +
        '<section class="card" aria-label="Check-ins Diários">' +
          '<div class="row-wrap card-head-between" style="margin-bottom:12px;">' +
            '<div>' +
              '<h2 class="section-title">Check-ins Diários · ' + esc(curM.monthName) + '</h2>' +
              '<p class="page-subtitle">' + trackerMetrics.totalMonthMarks + (trackerMetrics.totalMonthMarks === 1 ? ' registro no mês' : ' registros no mês') + ' · ' + trackerMetrics.totalYearMarks + ' em 2027</p>' +
            '</div>' +
            '<button type="button" class="btn btn-sm" data-action="open-tracker-editor">✏️ Editar botões</button>' +
          '</div>' +
          '<div class="tracker-metrics-grid">' + trackerCardsHtml + '</div>' +
        '</section>' +
        renderMoodFortuneWheel(state, ui, mIdx) +
        '<section class="card card-soft">' +
          '<strong style="font-size:13px;color:var(--bordo);display:block;margin-bottom:8px;">Evolução Mês a Mês · 2027</strong>' +
          '<div class="stack" style="gap:6px;">' + monthBars + '</div>' +
        '</section>' +
        renderEmagrecimentoSection(state, ui) +
      '</div>'
    );
  }

  function renderMetas(state) {
    var areas = ['Pessoal', 'Profissional', 'Relacionamentos', 'Qualidade de Vida'];
    var cards = (state.goals || []).map(function (g, idx) {
      var stepsHtml = renderTaskItems(g.steps, 'goal-step', g.id);
      var opts = areas.map(function (a) {
        return '<option value="' + esc(a) + '" ' + (g.area === a ? 'selected' : '') + '>' + esc(a) + '</option>';
      }).join('');
      return (
        '<article class="card goal-card">' +
          '<div class="row-wrap" style="justify-content:space-between;margin-bottom:10px;">' +
            '<div class="row-wrap" style="flex:1;">' +
              '<span class="goal-num">' + (idx + 1) + '</span>' +
              '<input class="task-checkbox" type="checkbox" ' + (g.done ? 'checked' : '') + ' data-action="toggle-goal-done" data-id="' + esc(g.id) + '" title="Meta concluída">' +
              '<input class="input" style="flex:1;min-width:180px;font-weight:600;" type="text" value="' + esc(g.title) + '" placeholder="Escreva sua meta #' + (idx + 1) + '..." data-action="edit-goal" data-id="' + esc(g.id) + '" data-field="title" maxlength="200">' +
            '</div>' +
            '<div class="row-wrap">' +
              '<select class="select" style="width:auto;" data-action="edit-goal" data-id="' + esc(g.id) + '" data-field="area">' + opts + '</select>' +
              (state.goals.length > 12 ? '<button type="button" class="btn btn-sm btn-danger" data-action="delete-goal" data-id="' + esc(g.id) + '">Excluir</button>' : '') +
            '</div>' +
          '</div>' +
          '<label style="font-size:12px;font-weight:700;color:var(--vinho);">Passo a passo para alcançar</label>' +
          '<div class="task-list">' + stepsHtml + '</div>' +
          '<form class="add-row" data-action="add-task" data-scope="goal-step" data-key="' + esc(g.id) + '">' +
            '<input class="input" name="text" type="text" placeholder="Adicionar passo..." maxlength="300" required>' +
            '<button type="submit" class="btn btn-sm">+ Passo</button>' +
          '</form>' +
          '<div style="margin-top:12px;">' +
            '<label style="font-size:12px;font-weight:700;color:var(--magenta);">🎉 Como vou comemorar quando alcançar?</label>' +
            '<input class="input" style="margin-top:4px;" type="text" value="' + esc(g.celebration) + '" placeholder="Ex.: Jantar especial, viagem, um mimo..." data-action="edit-goal" data-id="' + esc(g.id) + '" data-field="celebration" maxlength="400">' +
          '</div>' +
        '</article>'
      );
    }).join('');

    return (
      '<div class="stack">' +
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">Metas 2027</h1>' +
            '<p class="page-subtitle">12+ espaços para suas prioridades, passo a passo em caixas de seleção e celebrações. Sincroniza automaticamente com o Plano de Ação.</p>' +
          '</div>' +
          '<button type="button" class="btn btn-primary" data-action="add-goal">+ Nova Meta</button>' +
        '</div>' +
        '<div class="stack">' + cards + '</div>' +
      '</div>'
    );
  }

  function renderPlanoAcao(state) {
    var cards = (state.goals || []).map(function (g, idx) {
      var ap = (state.actionPlans && state.actionPlans[g.id]) || {};
      var titleDisplay = g.title && g.title.trim() ? g.title : ('Meta #' + (idx + 1) + ' sem título');
      return (
        '<article class="card">' +
          '<div class="row-wrap" style="justify-content:space-between;">' +
            '<div class="row-wrap">' +
              '<span class="goal-num">' + (idx + 1) + '</span>' +
              '<div>' +
                '<strong style="font-size:16px;color:var(--bordo);">' + esc(titleDisplay) + '</strong>' +
                '<div class="page-subtitle">Área: ' + esc(g.area || 'Pessoal') + (g.done ? ' · ✅ Concluída' : '') + '</div>' +
              '</div>' +
            '</div>' +
            '<button type="button" class="btn btn-sm" data-action="go-tab" data-tab="metas">Editar em Metas</button>' +
          '</div>' +
          '<div class="action-boxes">' +
            '<div class="action-box"><label for="ap-dl-' + esc(g.id) + '">Prazo</label><input id="ap-dl-' + esc(g.id) + '" class="input" type="text" value="' + esc(ap.deadline || '') + '" placeholder="Ex.: Março/2027 ou 30/06/2027" data-action="edit-action-plan" data-id="' + esc(g.id) + '" data-field="deadline" maxlength="80"></div>' +
            '<div class="action-box"><label for="ap-why-' + esc(g.id) + '">Por que essa meta importa pra você?</label><textarea id="ap-why-' + esc(g.id) + '" class="textarea" placeholder="O propósito real por trás dessa meta..." data-action="edit-action-plan" data-id="' + esc(g.id) + '" data-field="whyItMatters" maxlength="1000">' + esc(ap.whyItMatters || '') + '</textarea></div>' +
            '<div class="action-box"><label for="ap-att-' + esc(g.id) + '">Pontos de atenção</label><textarea id="ap-att-' + esc(g.id) + '" class="textarea" placeholder="Obstáculos, armadilhas ou cuidados..." data-action="edit-action-plan" data-id="' + esc(g.id) + '" data-field="attentionPoints" maxlength="1000">' + esc(ap.attentionPoints || '') + '</textarea></div>' +
            '<div class="action-box"><label for="ap-str-' + esc(g.id) + '">Estratégias & recursos úteis</label><textarea id="ap-str-' + esc(g.id) + '" class="textarea" placeholder="Pessoas, ferramentas, cursos, rotinas..." data-action="edit-action-plan" data-id="' + esc(g.id) + '" data-field="strategiesResources" maxlength="1000">' + esc(ap.strategiesResources || '') + '</textarea></div>' +
            '<div class="action-box full"><label for="ap-off-' + esc(g.id) + '">O que fugiu do plano?</label><textarea id="ap-off-' + esc(g.id) + '" class="textarea" placeholder="Imprevistos e ajustes aprendidos no caminho..." data-action="edit-action-plan" data-id="' + esc(g.id) + '" data-field="offPlan" maxlength="1000">' + esc(ap.offPlan || '') + '</textarea></div>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    return (
      '<div class="stack">' +
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">Plano de Ação 2027</h1>' +
            '<p class="page-subtitle">Cada card puxa automaticamente o nome da sua meta cadastrada em Metas 2027.</p>' +
          '</div>' +
        '</div>' +
        cards +
      '</div>'
    );
  }

  var MOON_SHORT_NAMES = {
    nova: 'Nova',
    crescente: 'Crescente',
    cheia: 'Cheia',
    minguante: 'Minguante'
  };

  function renderCalendarEventsDialogBody(state, opts) {
    var tab = (opts && opts.tab === 'categories') ? 'categories' : 'events';
    var undo = (opts && opts.undo) || null;
    var cats = (state && state.calendarCategories) || [];
    var events = (state && state.calendarEvents) || [];

    var tabsHtml = (
      '<div class="row-wrap cal-dialog-tabs" role="tablist">' +
        '<button type="button" role="tab" aria-selected="' + (tab === 'events' ? 'true' : 'false') + '" class="btn btn-sm ' + (tab === 'events' ? 'btn-primary' : '') + '" data-action="switch-cal-dialog-tab" data-tab="events">📅 Datas lançadas · ' + events.length + '</button>' +
        '<button type="button" role="tab" aria-selected="' + (tab === 'categories' ? 'true' : 'false') + '" class="btn btn-sm ' + (tab === 'categories' ? 'btn-primary' : '') + '" data-action="switch-cal-dialog-tab" data-tab="categories">🎨 Emojis & categorias · ' + cats.length + '</button>' +
      '</div>'
    );

    if (tab === 'categories') {
      var catUndoBanner = undo && undo.kind === 'category' && undo.item
        ? (
          '<div class="tracker-undo-bar" role="status">' +
            '<span>Categoria "' + esc(undo.item.label) + '" removida.</span>' +
            '<button type="button" class="btn btn-sm btn-primary" data-action="undo-delete-cal-category">Desfazer</button>' +
          '</div>'
        )
        : '';

      var catRows = cats.length
        ? cats.map(function (c) {
            return (
              '<div class="tracker-edit-row">' +
                '<input class="input tracker-emoji-input" type="text" value="' + esc(c.emoji) + '"' +
                  ' data-action="edit-cal-category" data-id="' + esc(c.id) + '" data-field="emoji" data-cal-emoji-target="' + esc(c.id) + '" maxlength="16" aria-label="Emoji de ' + esc(c.label) + '">' +
                '<input class="input tracker-label-input" type="text" value="' + esc(c.label) + '" placeholder="Nome da categoria"' +
                  ' data-action="edit-cal-category" data-id="' + esc(c.id) + '" data-field="label" maxlength="60" aria-label="Nome da categoria">' +
                '<button type="button" class="btn btn-sm btn-danger tracker-del-btn" data-action="delete-cal-category" data-id="' + esc(c.id) + '" aria-label="Remover ' + esc(c.label) + '">✕</button>' +
              '</div>'
            );
          }).join('')
        : '<p class="page-subtitle">Nenhuma categoria cadastrada. Adicione abaixo ou restaure os padrões.</p>';

      var quickCalEmojis = ['⛱️', '🎂', '🎯', '🎉', '✈️', '🩺', '💍', '🎓', '💐', '🎶', '⭐', '📌'];
      var emojiPicks = quickCalEmojis.map(function (em) {
        return '<button type="button" class="btn btn-sm tracker-emoji-pick" data-action="pick-cal-emoji" data-emoji="' + esc(em) + '" aria-label="Escolher emoji ' + esc(em) + '">' + esc(em) + '</button>';
      }).join('');

      return (
        '<div class="stack" style="gap:10px;">' +
          tabsHtml +
          catUndoBanner +
          '<div class="tracker-edit-list">' + catRows + '</div>' +
          '<form class="tracker-add-form" data-action="add-cal-category">' +
            '<div class="tracker-edit-row">' +
              '<input id="newCalCategoryEmojiInput" class="input tracker-emoji-input" name="emoji" type="text" value="📌" data-cal-emoji-target="new" maxlength="16" aria-label="Emoji da nova categoria" required>' +
              '<input class="input tracker-label-input" name="label" type="text" placeholder="Nova categoria · ex.: Viagem" maxlength="60" aria-label="Nome da nova categoria" required>' +
              '<button type="submit" class="btn btn-sm btn-primary">+ Adicionar</button>' +
            '</div>' +
            '<div class="tracker-emoji-suggestions" aria-label="Sugestões de emoji">' + emojiPicks + '</div>' +
          '</form>' +
          '<div class="row-wrap" style="justify-content:flex-start;">' +
            '<button type="button" class="btn btn-sm" data-action="restore-default-cal-categories">↺ Restaurar padrões</button>' +
          '</div>' +
        '</div>'
      );
    }

    var evUndoBanner = undo && undo.kind === 'event' && undo.item
      ? (
        '<div class="tracker-undo-bar" role="status">' +
          '<span>Data removida do calendário.</span>' +
          '<button type="button" class="btn btn-sm btn-primary" data-action="undo-delete-cal-event">Desfazer</button>' +
        '</div>'
      )
      : '';

    var defaultCatId = (opts && opts.defaultCategoryId) || '';
    var catOpts = (cats.length ? cats : Sto.DEFAULT_CALENDAR_CATEGORIES).map(function (c) {
      return '<option value="' + esc(c.id) + '" ' + (c.id === defaultCatId ? 'selected' : '') + '>' + esc(c.emoji + ' ' + c.label) + '</option>';
    }).join('');

    var defaultDate = (opts && opts.defaultDate && Sec.DATE_RE.test(opts.defaultDate))
      ? opts.defaultDate
      : Cal.getDefaultPlannerDate();
    var targetMonthIdx = (opts && opts.monthIndex !== null && opts.monthIndex !== undefined && opts.monthIndex !== '')
      ? Math.max(0, Math.min(11, Number(opts.monthIndex)))
      : null;
    var targetMonthName = targetMonthIdx !== null ? Cal.MONTHS[targetMonthIdx].name : '';

    var evRows = events.length
      ? events.map(function (ev) {
          var rowCatOpts = (cats.length ? cats : Sto.DEFAULT_CALENDAR_CATEGORIES).map(function (c) {
            return '<option value="' + esc(c.id) + '" ' + (c.id === ev.categoryId ? 'selected' : '') + '>' + esc(c.emoji + ' ' + c.label) + '</option>';
          }).join('');
          var endVal = (ev.endDate && ev.endDate > ev.date) ? ev.endDate : '';
          return (
            '<div class="cal-event-row">' +
              '<div class="cal-event-row-top">' +
                '<select class="select cal-event-cat-sel" data-action="edit-cal-event" data-id="' + esc(ev.id) + '" data-field="categoryId" aria-label="Categoria">' + rowCatOpts + '</select>' +
                '<input class="input cal-event-title-in" type="text" value="' + esc(ev.title || '') + '" placeholder="Descrição opcional..." data-action="edit-cal-event" data-id="' + esc(ev.id) + '" data-field="title" maxlength="120" aria-label="Descrição do evento">' +
                '<button type="button" class="btn btn-sm btn-danger tracker-del-btn" data-action="delete-cal-event" data-id="' + esc(ev.id) + '" aria-label="Remover data">✕</button>' +
              '</div>' +
              '<div class="cal-event-row-dates">' +
                '<label class="cal-event-date-field"><span>Dia</span><input class="input" type="date" min="2027-01-01" max="2027-12-31" value="' + esc(ev.date) + '" data-action="edit-cal-event" data-id="' + esc(ev.id) + '" data-field="date"></label>' +
                '<label class="cal-event-date-field"><span>Até · opcional</span><input class="input" type="date" min="2027-01-01" max="2027-12-31" value="' + esc(endVal) + '" data-action="edit-cal-event" data-id="' + esc(ev.id) + '" data-field="endDate"></label>' +
              '</div>' +
            '</div>'
          );
        }).join('')
      : '<p class="page-subtitle">Nenhuma data lançada ainda. Use o formulário acima para marcar férias, aniversários, reuniões ou feriados no calendário.</p>';

    return (
      '<div class="stack" style="gap:10px;">' +
        tabsHtml +
        evUndoBanner +
        '<form class="cal-event-form" data-action="add-cal-event">' +
          '<div class="cal-event-form-grid">' +
            '<select class="select" name="categoryId" aria-label="Tipo de marcador">' + catOpts + '</select>' +
            '<input class="input" name="title" type="text" placeholder="Descrição opcional · ex.: Aniversário da Ana" maxlength="120" aria-label="Descrição">' +
          '</div>' +
          '<div class="cal-event-form-dates">' +
            '<label class="cal-event-date-field"><span>Data</span><input class="input" name="date" type="date" min="2027-01-01" max="2027-12-31" value="' + esc(defaultDate) + '" required></label>' +
            '<label class="cal-event-date-field"><span>Até · opcional</span><input class="input" name="endDate" type="date" min="2027-01-01" max="2027-12-31"></label>' +
            '<button type="submit" class="btn btn-primary">+ Lançar no dia</button>' +
            (targetMonthIdx !== null
              ? '<button type="button" class="btn" data-action="add-cal-event-to-month" data-month="' + targetMonthIdx + '">+ Só em ' + esc(targetMonthName) + '</button>'
              : '') +
          '</div>' +
        '</form>' +
        '<div class="tracker-edit-list">' + evRows + '</div>' +
      '</div>'
    );
  }

  function renderCalendarioAnual(state, ui) {
    var filter = ui.holidayFilter || 'all';
    var sel = ui.selectedDate || '2027-01-01';
    var calCats = (state && state.calendarCategories) || Sto.DEFAULT_CALENDAR_CATEGORIES;

    var seasonLegendOrder = ['outono', 'inverno', 'primavera', 'verao'];
    var seasonBadges = seasonLegendOrder.map(function (k) {
      var s = Cal.SEASONS_INFO[k];
      return '<span class="cal-legend-item" title="' + esc(s.desc) + '">' + esc(s.icon) + ' ' + esc(s.name) + ' · ' + esc(s.startDate || '') + '</span>';
    }).join('');

    var catLegendBadges = calCats.map(function (c) {
      return '<span class="cal-legend-item">' + esc(c.emoji) + ' ' + esc(c.label) + '</span>';
    }).join('');

    var filterOpts = [
      ['all', 'Todos'],
      ['nacional', 'Nacionais'],
      ['sp', 'São Paulo'],
      ['ribeirao', 'Ribeirão Preto'],
      ['saocarlos', 'São Carlos']
    ].map(function (pair) {
      return '<button type="button" class="btn btn-sm ' + (filter === pair[0] ? 'btn-primary' : '') + '" data-action="set-holiday-filter" data-filter="' + pair[0] + '">' + pair[1] + '</button>';
    }).join('');

    var monthsGrid = Cal.MONTHS.map(function (m) {
      var firstWk = Cal.getWeekdayMon(2027, m.index, 1);
      var cells = [];
      var monthSeasonNote = '';
      var monthMoons = [];
      for (var e = 0; e < firstWk; e++) cells.push('<div class="cal-day empty"></div>');
      for (var d = 1; d <= m.days; d++) {
        var iso = Cal.toIso(2027, m.index, d);
        var dm = Cal.getDayMeta(iso);
        var dayEvs = Sto.getCalendarEventsForDate(state, iso);
        var shownHolidays = dm.holidays.filter(function (h) { return filter === 'all' || h.scope === filter; });
        var holClass = shownHolidays.length ? (' holiday-' + shownHolidays[0].scope) : '';
        var seasonClass = dm.seasonStart ? ' season-start' : '';
        var evClass = dayEvs.length ? ' has-cal-event' : '';
        var icons = [];
        if (dm.moon) {
          icons.push(dm.moon.icon);
          monthMoons.push(dm.moon.icon + ' ' + Cal.pad2(d) + '/' + Cal.pad2(m.index + 1) + ' ' + (MOON_SHORT_NAMES[dm.moon.phase] || dm.moon.label));
        }
        if (dm.seasonStart) {
          icons.push(dm.season.icon);
          monthSeasonNote = dm.season.icon + ' ' + Cal.pad2(d) + '/' + Cal.pad2(m.index + 1) + ' ' + dm.seasonStart.title;
        }
        if (shownHolidays.length) icons.push('🎉');
        var seenEvEmoji = {};
        dayEvs.forEach(function (ev) {
          if (ev.emoji === '🎉' && shownHolidays.length) return;
          if (!seenEvEmoji[ev.emoji]) {
            seenEvEmoji[ev.emoji] = true;
            icons.push(ev.emoji);
          }
        });
        var tip = [Cal.formatBr(iso)];
        if (dm.seasonStart) tip.push(dm.seasonStart.title);
        if (dm.moon) tip.push(dm.moon.label);
        shownHolidays.forEach(function (h) { tip.push(h.name + ' · ' + h.desc); });
        dayEvs.forEach(function (ev) { tip.push(ev.emoji + ' ' + ev.title); });
        tip.push('Clique para abrir e editar o dia');

        cells.push(
          '<button type="button" class="cal-day' + holClass + seasonClass + evClass + (sel === iso ? ' selected' : '') + '" data-action="pick-cal-day" data-date="' + iso + '" title="' + esc(tip.join(' · ')) + '">' +
            '<div class="cal-day-top"><span>' + d + '</span><span class="cal-badges">' + icons.join('') + '</span></div>' +
            (dm.seasonStart ? '<span class="cal-season-tag" style="color:' + dm.season.color + ';">' + esc(dm.season.name) + '</span>' : '') +
          '</button>'
        );
      }

      var monthHolidays = [];
      for (var hd = 1; hd <= m.days; hd++) {
        var hiso = Cal.toIso(2027, m.index, hd);
        var hlist = (Cal.HOLIDAYS_2027[hiso] || []).filter(function (h) { return filter === 'all' || h.scope === filter; });
        hlist.forEach(function (h) { monthHolidays.push(Cal.pad2(hd) + '/' + Cal.pad2(m.index + 1) + ' ' + h.name); });
      }

      var monthUserEvents = Sto.getCalendarEventsForMonth(state, m.index).map(function (ev) {
        return ev.emoji + ' ' + ev.dateLabel + ' ' + ev.title;
      });

      var footLines = [];
      if (monthSeasonNote) footLines.push('<div class="cal-month-foot-line">' + esc(monthSeasonNote) + '</div>');
      if (monthMoons.length) footLines.push('<div class="cal-month-foot-line">' + esc(monthMoons.join(' · ')) + '</div>');
      if (monthHolidays.length) footLines.push('<div class="cal-month-foot-line">🎉 ' + esc(monthHolidays.join(' · ')) + '</div>');
      if (monthUserEvents.length) footLines.push('<div class="cal-month-foot-line cal-month-foot-events">' + esc(monthUserEvents.join(' · ')) + '</div>');

      return (
        '<article class="card" style="padding:12px;">' +
          '<div class="row-wrap" style="justify-content:space-between;margin-bottom:8px;">' +
            '<div>' +
              '<strong style="font-family:var(--font-serif);font-size:21px;color:' + esc(Sto.getMonthColor(state, m.index)) + ';">' + esc(m.name) + '</strong>' +
              '<div style="font-size:11px;color:var(--ink-soft);">' + esc(Cal.getZodiacForMonth(m.index)) + '</div>' +
            '</div>' +
            '<button type="button" class="btn btn-sm" data-action="open-month" data-month="' + m.index + '">Abrir mês →</button>' +
          '</div>' +
          '<div class="cal-grid">' +
            Cal.WEEKDAYS_MON.map(function (w) { return '<div class="cal-head">' + w + '</div>'; }).join('') +
            cells.join('') +
          '</div>' +
          (footLines.length ? '<div class="cal-month-foot-list">' + footLines.join('') + '</div>' : '') +
        '</article>'
      );
    }).join('');

    return (
      '<div class="stack">' +
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">Calendário Anual 2027</h1>' +
            '<p class="page-subtitle">Feriados, fases da lua, estações e suas datas marcadas. Clique em qualquer dia para abrir e editar.</p>' +
          '</div>' +
          '<div class="row-wrap">' +
            '<button type="button" class="btn btn-sm btn-primary" data-action="open-cal-events">✏️ Datas & emojis</button>' +
            filterOpts +
          '</div>' +
        '</div>' +

        '<div class="grid-2">' + monthsGrid + '</div>' +

        '<footer class="cal-legend-bar" aria-label="Legenda do calendário">' +
          (catLegendBadges ? '<span class="cal-legend-group">' + catLegendBadges + '</span><span class="cal-legend-sep">·</span>' : '') +
          '<span class="cal-legend-group">' + seasonBadges + '</span>' +
          '<span class="cal-legend-sep">·</span>' +
          '<span class="cal-legend-group">🌑 Nova · 🌓 Cresc. · 🌕 Cheia · 🌗 Ming.</span>' +
          '<span class="cal-legend-sep">·</span>' +
          '<span class="cal-legend-group">' +
            '<span class="cal-legend-item"><span class="cal-dot" style="background:#E58AAA;"></span>Nacional</span>' +
            '<span class="cal-legend-item"><span class="cal-dot" style="background:#C79AE0;"></span>São Paulo</span>' +
            '<span class="cal-legend-item"><span class="cal-dot" style="background:#E8B174;"></span>Ribeirão Preto</span>' +
            '<span class="cal-legend-item"><span class="cal-dot" style="background:#82C7A7;"></span>São Carlos</span>' +
          '</span>' +
        '</footer>' +
      '</div>'
    );
  }

  function renderMonthPlannerPanel(state, ui, m, opts) {
    var o = opts || {};
    var sel = (ui && ui.selectedDate) || Cal.getDefaultPlannerDate();
    var dayAction = o.dayAction === 'jump-month-day' ? 'jump-month-day' : 'pick-cal-day';
    var showOpenMonthBtn = o.showOpenMonthBtn !== false;
    var calCats = (state && state.calendarCategories && state.calendarCategories.length)
      ? state.calendarCategories
      : Sto.DEFAULT_CALENDAR_CATEGORIES;

    var list = (state.annualTasks && state.annualTasks[String(m.index)]) || [];
    var firstWk = Cal.getWeekdayMon(2027, m.index, 1);
    var cells = [];
    var monthSeasonNote = '';
    var monthMoons = [];
    var monthHolidays = [];
    for (var e = 0; e < firstWk; e++) cells.push('<div class="cal-day empty"></div>');
    for (var d = 1; d <= m.days; d++) {
      var iso = Cal.toIso(2027, m.index, d);
      var dm = Cal.getDayMeta(iso);
      var dayEvs = Sto.getCalendarEventsForDate(state, iso);
      var dayTasks = (state.dailyTasks && state.dailyTasks[iso]) || [];
      var holClass = dm.holidays.length ? (' holiday-' + dm.holidays[0].scope) : '';
      var seasonClass = dm.seasonStart ? ' season-start' : '';
      var evClass = dayEvs.length ? ' has-cal-event' : '';
      var icons = [];
      if (dm.moon) {
        icons.push(dm.moon.icon);
        monthMoons.push(dm.moon.icon + ' ' + Cal.pad2(d) + '/' + Cal.pad2(m.index + 1) + ' ' + (MOON_SHORT_NAMES[dm.moon.phase] || dm.moon.label));
      }
      if (dm.seasonStart) {
        icons.push(dm.season.icon);
        monthSeasonNote = dm.season.icon + ' ' + Cal.pad2(d) + '/' + Cal.pad2(m.index + 1) + ' ' + dm.seasonStart.title;
      }
      if (dm.holidays.length) {
        icons.push('🎉');
        dm.holidays.forEach(function (h) { monthHolidays.push(Cal.pad2(d) + '/' + Cal.pad2(m.index + 1) + ' ' + h.name); });
      }
      var seenEvEm = {};
      dayEvs.forEach(function (ev) {
        if (ev.emoji === '🎉' && dm.holidays.length) return;
        if (!seenEvEm[ev.emoji]) {
          seenEvEm[ev.emoji] = true;
          icons.push(ev.emoji);
        }
      });
      if (dayTasks.length) icons.push('•' + dayTasks.length);
      var tip = [Cal.formatBr(iso)];
      if (dm.seasonStart) tip.push(dm.seasonStart.title);
      if (dm.moon) tip.push(dm.moon.label);
      dm.holidays.forEach(function (h) { tip.push(h.name); });
      dayEvs.forEach(function (ev) { tip.push(ev.emoji + ' ' + ev.title); });
      tip.push(dayAction === 'jump-month-day' ? 'Clique para abrir este dia no diário' : 'Clique para ir direto para este dia');

      var dayAttrs = dayAction === 'jump-month-day'
        ? ('data-action="jump-month-day" data-month="' + m.index + '" data-day="' + d + '"')
        : ('data-action="pick-cal-day" data-date="' + iso + '"');

      cells.push(
        '<button type="button" class="cal-day' + holClass + seasonClass + evClass + (sel === iso ? ' selected' : '') + '" ' + dayAttrs + ' title="' + esc(tip.join(' · ')) + '">' +
          '<div class="cal-day-top"><span>' + d + '</span><span class="cal-badges">' + icons.join('') + '</span></div>' +
          (dm.seasonStart ? '<span class="cal-season-tag" style="color:' + dm.season.color + ';">' + esc(dm.season.name) + '</span>' : '') +
        '</button>'
      );
    }

    var monthUserEvents = Sto.getCalendarEventsForMonth(state, m.index).map(function (ev) {
      return ev.emoji + ' ' + ev.dateLabel + ' ' + ev.title;
    });
    var footLines = [];
    if (monthSeasonNote) footLines.push('<div class="cal-month-foot-line">' + esc(monthSeasonNote) + '</div>');
    if (monthMoons.length) footLines.push('<div class="cal-month-foot-line">' + esc(monthMoons.join(' · ')) + '</div>');
    if (monthHolidays.length) footLines.push('<div class="cal-month-foot-line">🎉 ' + esc(monthHolidays.join(' · ')) + '</div>');
    if (monthUserEvents.length) footLines.push('<div class="cal-month-foot-line cal-month-foot-events">' + esc(monthUserEvents.join(' · ')) + '</div>');

    var quickCatBtns = calCats.map(function (c) {
      return (
        '<button type="button" class="btn btn-sm annual-quick-cat-btn" data-action="open-cal-events" data-month="' + m.index + '" data-category="' + esc(c.id) + '" title="Adicionar ' + esc(c.label) + ' em ' + esc(m.name) + '">' +
          '<span aria-hidden="true">' + esc(c.emoji) + '</span> ' + esc(c.label) +
        '</button>'
      );
    }).join('');

    var headerBtn = showOpenMonthBtn
      ? '<button type="button" class="btn btn-sm" data-action="open-month" data-month="' + m.index + '">Abrir mês →</button>'
      : '<button type="button" class="btn btn-sm" data-action="open-cal-events" data-month="' + m.index + '">✏️ Datas & emojis</button>';

    return (
      '<article class="card annual-month-card">' +
        '<div class="row-wrap" style="justify-content:space-between;margin-bottom:8px;">' +
          '<div>' +
            '<strong style="font-family:var(--font-serif);font-size:22px;color:' + esc(Sto.getMonthColor(state, m.index)) + ';">' + esc(m.name) + '</strong>' +
            '<div style="font-size:11px;color:var(--ink-soft);">' + esc(Cal.getZodiacForMonth(m.index)) + '</div>' +
          '</div>' +
          headerBtn +
        '</div>' +
        '<div class="annual-month-split">' +
          '<div class="annual-month-cal-col">' +
            '<div class="cal-grid">' +
              Cal.WEEKDAYS_MON.map(function (w) { return '<div class="cal-head">' + w + '</div>'; }).join('') +
              cells.join('') +
            '</div>' +
            (footLines.length ? '<div class="cal-month-foot-list">' + footLines.join('') + '</div>' : '') +
          '</div>' +
          '<div class="annual-month-side-col">' +
            '<div class="annual-quick-cats" aria-label="Adicionar marcador em ' + esc(m.name) + '">' +
              quickCatBtns +
            '</div>' +
            '<div class="annual-tasks-box">' +
              '<div class="row-wrap card-head-between" style="margin-bottom:6px;">' +
                '<strong class="annual-tasks-title">Tarefas de ' + esc(m.name) + '</strong>' +
                '<span class="pill-tag">' + list.filter(function (t) { return t.done; }).length + '/' + list.length + '</span>' +
              '</div>' +
              '<div class="task-list">' + renderTaskItems(list, 'annual', String(m.index)) + '</div>' +
              '<form class="add-row" data-action="add-task" data-scope="annual" data-key="' + m.index + '">' +
                '<input class="input" name="text" type="text" placeholder="Objetivo ou tarefa de ' + esc(m.name) + '..." maxlength="300" required>' +
                '<button type="submit" class="btn btn-sm btn-primary">+</button>' +
              '</form>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  function renderPlanejamentoAnual(state, ui) {
    var cards = Cal.MONTHS.map(function (m) {
      return renderMonthPlannerPanel(state, ui, m, { dayAction: 'pick-cal-day', showOpenMonthBtn: true });
    }).join('');

    return (
      '<div class="stack">' +
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">Planejamento Anual 2027</h1>' +
            '<p class="page-subtitle">Calendário mensal, marcadores rápidos e tarefas de cada mês. Clique em qualquer dia para ir direto para ele.</p>' +
          '</div>' +
          '<button type="button" class="btn btn-sm btn-primary" data-action="open-cal-events">✏️ Datas & emojis</button>' +
        '</div>' +
        '<div class="stack annual-months-stack">' + cards + '</div>' +
      '</div>'
    );
  }

  function renderVisionBoard(state, ui) {
    var items = state.visionBoard || [];
    var selId = (ui && ui.selectedVbId) || (items[0] && items[0].id) || '';
    var selectedItem = items.find(function (x) { return x.id === selId; }) || null;

    var cutouts = items.map(function (v) {
      var hasImg = Sec.isSafeImageDataUrl(v.imageDataUrl);
      var img = hasImg ? '<img src="' + esc(v.imageDataUrl) + '" alt="' + esc(v.title || 'Recorte') + '" draggable="false">' : '';
      var frame = v.frame || (hasImg ? 'polaroid' : 'nota');
      var isSel = selectedItem && selectedItem.id === v.id;
      var style = 'left:' + Number(v.x || 0) + '%;top:' + Number(v.y || 0) + '%;width:' + Number(v.w || 210) + 'px;z-index:' + Number(v.z || 1) + ';transform:rotate(' + Number(v.rot || 0) + 'deg);';
      var captionHtml = (frame !== 'recorte' && (v.title || v.note || !hasImg))
        ? '<div class="vb-cutout-caption">' +
            (v.title ? '<strong>' + esc(v.title) + '</strong>' : '') +
            (v.note ? '<small>' + esc(v.note) + '</small>' : '') +
          '</div>'
        : '';

      return (
        '<article class="vb-cutout vb-frame-' + esc(frame) + (isSel ? ' selected' : '') + '" style="' + style + '" data-vb-id="' + esc(v.id) + '" data-action="select-vb" data-id="' + esc(v.id) + '">' +
          (frame === 'fita' ? '<span class="vb-washi" aria-hidden="true"></span>' : '') +
          img +
          captionHtml +
        '</article>'
      );
    }).join('');

    var inspectorHtml = '';
    if (selectedItem) {
      var frameOpts = [
        ['polaroid', 'Polaroid'],
        ['recorte', 'Recorte livre'],
        ['fita', 'Com fita washi'],
        ['nota', 'Post-it']
      ].map(function (p) {
        return '<option value="' + p[0] + '" ' + ((selectedItem.frame || 'polaroid') === p[0] ? 'selected' : '') + '>' + p[1] + '</option>';
      }).join('');

      inspectorHtml = (
        '<section class="card card-soft stack" style="gap:10px;">' +
          '<div class="row-wrap" style="justify-content:space-between;">' +
            '<strong style="color:var(--bordo);">✂️ Editar recorte selecionado</strong>' +
            '<div class="row-wrap">' +
              '<button type="button" class="btn btn-sm" data-action="vb-layer" data-id="' + esc(selectedItem.id) + '" data-dir="front">⬆️ Trazer p/ frente</button>' +
              '<button type="button" class="btn btn-sm" data-action="vb-layer" data-id="' + esc(selectedItem.id) + '" data-dir="back">⬇️ Enviar p/ trás</button>' +
              '<button type="button" class="btn btn-sm btn-danger" data-action="delete-vb" data-id="' + esc(selectedItem.id) + '">🗑️ Excluir</button>' +
            '</div>' +
          '</div>' +
          '<div class="grid-4">' +
            '<div><label class="field-label" for="vbEditTitle">Título</label><input id="vbEditTitle" class="input" type="text" value="' + esc(selectedItem.title || '') + '" placeholder="Opcional" data-action="edit-vb" data-id="' + esc(selectedItem.id) + '" data-field="title" maxlength="120"></div>' +
            '<div><label class="field-label" for="vbEditNote">Frase / Nota</label><input id="vbEditNote" class="input" type="text" value="' + esc(selectedItem.note || '') + '" placeholder="Opcional" data-action="edit-vb" data-id="' + esc(selectedItem.id) + '" data-field="note" maxlength="400"></div>' +
            '<div><label class="field-label" for="vbEditFrame">Estilo</label><select id="vbEditFrame" class="select" data-action="edit-vb" data-id="' + esc(selectedItem.id) + '" data-field="frame">' + frameOpts + '</select></div>' +
            '<div><span class="field-label">Trocar imagem</span><label class="btn btn-sm" style="display:block;text-align:center;">📷 Escolher<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden data-action="replace-vb-image" data-id="' + esc(selectedItem.id) + '"></label></div>' +
          '</div>' +
          '<div class="grid-2">' +
            '<label style="font-size:12px;font-weight:600;display:flex;align-items:center;gap:8px;">Tamanho · ' + Number(selectedItem.w || 210) + 'px<input style="flex:1;accent-color:var(--magenta);" type="range" min="120" max="420" value="' + Number(selectedItem.w || 210) + '" data-action="edit-vb-range" data-id="' + esc(selectedItem.id) + '" data-field="w"></label>' +
            '<label style="font-size:12px;font-weight:600;display:flex;align-items:center;gap:8px;">Inclinação · ' + Number(selectedItem.rot || 0) + '°<input style="flex:1;accent-color:var(--magenta);" type="range" min="-25" max="25" value="' + Number(selectedItem.rot || 0) + '" data-action="edit-vb-range" data-id="' + esc(selectedItem.id) + '" data-field="rot"></label>' +
          '</div>' +
        '</section>'
      );
    }

    return (
      '<div class="stack">' +
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">Vision Board 2027</h1>' +
            '<p class="page-subtitle">Recorte e cole: adicione imagens, arraste para qualquer lugar, redimensione, gire e sobreponha umas sobre as outras.</p>' +
          '</div>' +
        '</div>' +
        '<form class="card card-soft stack" data-action="add-vb">' +
          '<div class="grid-3">' +
            '<input class="input" name="title" type="text" placeholder="Título ou desejo..." maxlength="120">' +
            '<input class="input" name="category" type="text" placeholder="Categoria · ex.: Viagens, Casa" maxlength="40">' +
            '<input class="input" name="image" type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple>' +
          '</div>' +
          '<div class="add-row" style="margin-top:0;">' +
            '<input class="input" name="note" type="text" placeholder="Frase ou detalhe do sonho..." maxlength="400">' +
            '<select class="select" name="frame" style="width:auto;">' +
              '<option value="polaroid">Polaroid</option>' +
              '<option value="recorte">Recorte livre</option>' +
              '<option value="fita">Com fita washi</option>' +
              '<option value="nota">Post-it</option>' +
            '</select>' +
            '<button type="submit" class="btn btn-primary">+ Colar no Mural</button>' +
          '</div>' +
        '</form>' +
        inspectorHtml +
        '<div class="vb-canvas" id="vbCanvas">' +
          (cutouts || '<div class="vb-empty-hint">Seu mural de recorte e cole está vazio. Envie uma ou várias imagens acima e arraste como quiser!</div>') +
        '</div>' +
      '</div>'
    );
  }

  function renderProjetos(state) {
    var list = (state.projects || []).map(function (pr) {
      var statuses = ['Planejando', 'Em andamento', 'Pausado', 'Concluído'];
      var opts = statuses.map(function (s) {
        return '<option value="' + esc(s) + '" ' + (pr.status === s ? 'selected' : '') + '>' + esc(s) + '</option>';
      }).join('');
      return (
        '<article class="card">' +
          '<div class="row-wrap" style="justify-content:space-between;">' +
            '<input class="input" style="flex:1;min-width:180px;font-weight:700;" type="text" value="' + esc(pr.title) + '" data-action="edit-project" data-id="' + esc(pr.id) + '" data-field="title" maxlength="140">' +
            '<select class="select" style="width:auto;" data-action="edit-project" data-id="' + esc(pr.id) + '" data-field="status">' + opts + '</select>' +
            '<button type="button" class="btn btn-sm btn-danger" data-action="delete-project" data-id="' + esc(pr.id) + '">Excluir</button>' +
          '</div>' +
          '<textarea class="textarea" style="margin-top:8px;" placeholder="Notas do projeto..." data-action="edit-project" data-id="' + esc(pr.id) + '" data-field="note" maxlength="800">' + esc(pr.note || '') + '</textarea>' +
          '<div class="task-list">' + renderTaskItems(pr.tasks, 'project-task', pr.id) + '</div>' +
          '<form class="add-row" data-action="add-task" data-scope="project-task" data-key="' + esc(pr.id) + '">' +
            '<input class="input" name="text" type="text" placeholder="Nova etapa do projeto..." maxlength="300" required>' +
            '<button type="submit" class="btn btn-sm">+ Etapa</button>' +
          '</form>' +
        '</article>'
      );
    }).join('');

    return (
      '<div class="stack">' +
        '<div class="page-header">' +
          '<div><h1 class="page-title">Projetos</h1><p class="page-subtitle">Espaço aberto para cadastrar e acompanhar seus projetos pessoais e profissionais.</p></div>' +
        '</div>' +
        '<form class="card card-soft add-row" style="margin-top:0;" data-action="add-project">' +
          '<input class="input" name="title" type="text" placeholder="Nome do novo projeto..." maxlength="140" required>' +
          '<button type="submit" class="btn btn-primary">+ Novo Projeto</button>' +
        '</form>' +
        (list || '<div class="card"><p class="page-subtitle">Nenhum projeto ainda. Digite o nome do primeiro projeto acima e clique em "+ Novo Projeto".</p></div>') +
      '</div>'
    );
  }

  function renderLeituras(state) {
    var rows = (state.readings || []).map(function (r) {
      var statuses = ['Quero ler', 'Lendo', 'Lido'];
      var opts = statuses.map(function (s) {
        return '<option value="' + esc(s) + '" ' + (r.status === s ? 'selected' : '') + '>' + esc(s) + '</option>';
      }).join('');
      return (
        '<article class="card">' +
          '<div class="grid-3">' +
            '<input class="input" type="text" value="' + esc(r.title) + '" placeholder="Título do livro" data-action="edit-reading" data-id="' + esc(r.id) + '" data-field="title" maxlength="160">' +
            '<input class="input" type="text" value="' + esc(r.author || '') + '" placeholder="Autor" data-action="edit-reading" data-id="' + esc(r.id) + '" data-field="author" maxlength="100">' +
            '<div class="row-wrap"><select class="select" style="flex:1;" data-action="edit-reading" data-id="' + esc(r.id) + '" data-field="status">' + opts + '</select><button type="button" class="btn btn-sm btn-danger" data-action="delete-reading" data-id="' + esc(r.id) + '">✕</button></div>' +
          '</div>' +
          '<input class="input" style="margin-top:8px;" type="text" value="' + esc(r.note || '') + '" placeholder="Citações, impressões ou nota..." data-action="edit-reading" data-id="' + esc(r.id) + '" data-field="note" maxlength="600">' +
        '</article>'
      );
    }).join('');

    return (
      '<div class="stack">' +
        '<div class="page-header">' +
          '<div><h1 class="page-title">Leituras</h1><p class="page-subtitle">Cadastre livros desejados, leituras atuais e anotações.</p></div>' +
        '</div>' +
        '<form class="card card-soft grid-3" data-action="add-reading">' +
          '<input class="input" name="title" type="text" placeholder="Título do livro..." maxlength="160" required>' +
          '<input class="input" name="author" type="text" placeholder="Autor..." maxlength="100">' +
          '<button type="submit" class="btn btn-primary">+ Adicionar Livro</button>' +
        '</form>' +
        (rows || '<div class="card"><p class="page-subtitle">Nenhuma leitura cadastrada ainda. Escreva o título do livro acima para começar sua estante.</p></div>') +
      '</div>'
    );
  }

  function renderDesejos(state) {
    var rows = (state.wishlist || []).map(function (w) {
      return (
        '<article class="card">' +
          '<div class="row-wrap" style="justify-content:space-between;">' +
            '<div class="row-wrap" style="flex:1;">' +
              '<input class="task-checkbox" type="checkbox" ' + (w.done ? 'checked' : '') + ' data-action="toggle-wish" data-id="' + esc(w.id) + '">' +
              '<input class="input" style="flex:1;min-width:160px;" type="text" value="' + esc(w.title) + '" data-action="edit-wish" data-id="' + esc(w.id) + '" data-field="title" maxlength="160">' +
              '<input class="input" style="width:130px;" type="text" value="' + esc(w.category || '') + '" placeholder="Categoria" data-action="edit-wish" data-id="' + esc(w.id) + '" data-field="category" maxlength="40">' +
            '</div>' +
            '<button type="button" class="btn btn-sm btn-danger" data-action="delete-wish" data-id="' + esc(w.id) + '">✕</button>' +
          '</div>' +
          '<input class="input" style="margin-top:8px;" type="text" value="' + esc(w.note || '') + '" placeholder="Observações, loja ou motivo..." data-action="edit-wish" data-id="' + esc(w.id) + '" data-field="note" maxlength="400">' +
        '</article>'
      );
    }).join('');

    return (
      '<div class="stack">' +
        '<div class="page-header">' +
          '<div><h1 class="page-title">Lista de Desejos</h1><p class="page-subtitle">Espaço aberto para guardar mimos, presentes e desejos sem pressa.</p></div>' +
        '</div>' +
        '<form class="card card-soft grid-3" data-action="add-wish">' +
          '<input class="input" name="title" type="text" placeholder="O que você deseja..." maxlength="160" required>' +
          '<input class="input" name="category" type="text" placeholder="Categoria · ex.: Beleza, Casa, Viagem" maxlength="40">' +
          '<button type="submit" class="btn btn-primary">+ Adicionar Desejo</button>' +
        '</form>' +
        (rows || '<div class="card"><p class="page-subtitle">Nenhum desejo cadastrado ainda. Anote seu primeiro mimo ou desejo no campo acima.</p></div>') +
      '</div>'
    );
  }

  function renderCustomPage(state, tabItem) {
    var page = (state.customPages && state.customPages[tabItem.id]) || { notes: '', tasks: [] };
    return (
      '<div class="stack">' +
        '<div class="page-header">' +
          '<div><h1 class="page-title">' + esc(tabItem.icon) + ' ' + esc(tabItem.label) + '</h1><p class="page-subtitle">Aba personalizada do seu menu.</p></div>' +
        '</div>' +
        '<section class="card">' +
          '<h3 style="margin-top:0;color:var(--bordo);">Checklist</h3>' +
          '<div class="task-list">' + renderTaskItems(page.tasks, 'custom', tabItem.id) + '</div>' +
          '<form class="add-row" data-action="add-task" data-scope="custom" data-key="' + esc(tabItem.id) + '">' +
            '<input class="input" name="text" type="text" placeholder="Novo item..." maxlength="300" required>' +
            '<button type="submit" class="btn btn-primary">+ Adicionar</button>' +
          '</form>' +
        '</section>' +
        '<section class="card">' +
          '<h3 style="margin-top:0;color:var(--bordo);">Anotações Livres</h3>' +
          '<textarea class="textarea" style="min-height:160px;" placeholder="Escreva aqui..." data-action="edit-custom-notes" data-id="' + esc(tabItem.id) + '" maxlength="4000">' + esc(page.notes || '') + '</textarea>' +
        '</section>' +
      '</div>'
    );
  }

  function renderConfig(state) {
    var menuRows = (state.menuItems || []).map(function (item, idx) {
      return (
        '<div class="task-item">' +
          '<span style="width:26px;text-align:center;">' + esc(item.icon) + '</span>' +
          '<strong style="flex:1;">' + esc(item.label) + (item.custom ? ' <small style="color:var(--magenta);">· Personalizada</small>' : '') + '</strong>' +
          '<button type="button" class="btn btn-sm" data-action="move-menu" data-id="' + esc(item.id) + '" data-dir="-1" ' + (idx === 0 ? 'disabled' : '') + '>↑</button>' +
          '<button type="button" class="btn btn-sm" data-action="move-menu" data-id="' + esc(item.id) + '" data-dir="1" ' + (idx === state.menuItems.length - 1 ? 'disabled' : '') + '>↓</button>' +
          (item.locked
            ? '<span class="pill-tag">Fixo</span>'
            : '<button type="button" class="btn btn-sm ' + (item.visible ? 'btn-primary' : '') + '" data-action="toggle-menu-visible" data-id="' + esc(item.id) + '">' + (item.visible ? 'Visível' : 'Oculta') + '</button>') +
          (item.custom ? '<button type="button" class="btn btn-sm btn-danger" data-action="delete-custom-menu" data-id="' + esc(item.id) + '">Remover</button>' : '') +
        '</div>'
      );
    }).join('');

    var monthColorRows = Cal.MONTHS.map(function (m) {
      var curColor = Sto.getMonthColor(state, m.index);
      var swatches = (Sto.MONTH_COLOR_PALETTE || []).map(function (p) {
        var isSel = p.hex.toUpperCase() === curColor.toUpperCase();
        return (
          '<button type="button" class="month-color-swatch' + (isSel ? ' active' : '') + '"' +
            ' data-action="set-month-color" data-month="' + m.index + '" data-color="' + esc(p.hex) + '"' +
            ' style="background:' + esc(p.hex) + ';" title="' + esc(p.name) + '" aria-label="' + esc(m.name + ': ' + p.name) + '" aria-pressed="' + (isSel ? 'true' : 'false') + '"></button>'
        );
      }).join('');
      return (
        '<div class="month-color-row" data-month-color-row="' + m.index + '">' +
          '<div class="month-color-head">' +
            '<span class="month-color-badge" style="background:' + esc(curColor) + ';">' + esc(m.code) + '</span>' +
            '<strong class="month-color-name" style="color:' + esc(curColor) + ';">' + esc(m.name) + '</strong>' +
          '</div>' +
          '<div class="month-color-swatches" role="group" aria-label="Cores para ' + esc(m.name) + '">' + swatches + '</div>' +
        '</div>'
      );
    }).join('');

    var monthCoverRows = Cal.MONTHS.map(function (m) {
      var mc = (state.monthCovers && state.monthCovers[String(m.index)]) || {};
      return (
        '<div class="task-item" style="justify-content:space-between;">' +
          '<span style="font-weight:700;color:' + esc(Sto.getMonthColor(state, m.index)) + ';">' + esc(m.name) + '</span>' +
          '<div class="row-wrap">' +
            (mc.imageDataUrl ? '<span class="pill-tag">Com imagem</span>' : '<span class="page-subtitle">Capa padrão</span>') +
            '<label class="btn btn-sm">📷 Escolher imagem<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden data-action="upload-month-cover" data-month="' + m.index + '"></label>' +
            (mc.imageDataUrl ? '<button type="button" class="btn btn-sm btn-danger" data-action="clear-month-cover" data-month="' + m.index + '">Remover</button>' : '') +
          '</div>' +
        '</div>'
      );
    }).join('');

    return (
      '<div class="stack">' +
        '<div class="page-header">' +
          '<div><h1 class="page-title">Configurações & Backup</h1><p class="page-subtitle">Personalize o menu lateral, as cores e capas dos meses e faça backup completo dos seus dados.</p></div>' +
        '</div>' +

        '<section class="card stack" aria-label="Cores dos Meses">' +
          '<div class="row-wrap card-head-between">' +
            '<div>' +
              '<h2 class="section-title">Cores dos Meses</h2>' +
              '<p class="page-subtitle">Escolha entre 24 cores para cada mês — a cor selecionada personaliza abas, capa e todo o visual do mês no planner.</p>' +
            '</div>' +
            '<button type="button" class="btn btn-sm" data-action="reset-month-colors">↺ Restaurar cores padrão</button>' +
          '</div>' +
          '<div class="month-colors-grid">' + monthColorRows + '</div>' +
        '</section>' +

        '<section class="card stack">' +
          '<h2 class="section-title">Personalizar Capa Principal</h2>' +
          '<div class="grid-3">' +
            '<div><label class="field-label" for="cfgOwnerName">Nome na saudação</label><input id="cfgOwnerName" class="input" type="text" value="' + esc(state.ownerName) + '" data-action="edit-profile" data-field="ownerName" maxlength="60"></div>' +
            '<div><label class="field-label" for="cfgCoverTitle">Título da capa</label><input id="cfgCoverTitle" class="input" type="text" value="' + esc(state.coverTitle) + '" data-action="edit-profile" data-field="coverTitle" maxlength="80"></div>' +
            '<div><label class="field-label" for="cfgCoverSubtitle">Frase / Subtítulo</label><input id="cfgCoverSubtitle" class="input" type="text" value="' + esc(state.coverSubtitle) + '" data-action="edit-profile" data-field="coverSubtitle" maxlength="140"></div>' +
          '</div>' +
        '</section>' +

        '<section class="card stack">' +
          '<div class="row-wrap card-head-between">' +
            '<div>' +
              '<h2 class="section-title">Abas do Menu Lateral</h2>' +
              '<p class="page-subtitle">Oculte, reordene ou crie novas abas personalizadas.</p>' +
            '</div>' +
            '<button type="button" class="btn btn-sm" data-action="reset-menu-order">↺ Restaurar ordem padrão</button>' +
          '</div>' +
          '<div class="task-list">' + menuRows + '</div>' +
          '<form class="add-row" data-action="add-custom-menu">' +
            '<input class="input" name="icon" type="text" value="🌷" style="width:68px;text-align:center;" maxlength="8" aria-label="Ícone da nova aba">' +
            '<input class="input" name="label" type="text" placeholder="Nome da nova aba do menu..." maxlength="40" aria-label="Nome da nova aba" required>' +
            '<button type="submit" class="btn btn-primary">+ Adicionar Aba</button>' +
          '</form>' +
        '</section>' +

        '<section class="card stack">' +
          '<h2 class="section-title">Imagens das Capas dos Meses</h2>' +
          '<div class="grid-2">' + monthCoverRows + '</div>' +
        '</section>' +

        '<section class="card stack">' +
          '<h2 class="section-title">Backup Completo & Restauração</h2>' +
          '<p class="page-subtitle">Exporte todos os seus dados do planner em um arquivo JSON seguro.</p>' +
          '<div class="row-wrap">' +
            '<button type="button" class="btn btn-primary" data-action="export-backup">💾 Baixar Backup Completo</button>' +
            '<label class="btn">📥 Restaurar Backup<input type="file" accept="application/json,.json" hidden data-action="import-backup"></label>' +
            '<button type="button" class="btn btn-danger" data-action="reset-all">🗑️ Zerar Planner</button>' +
          '</div>' +
        '</section>' +
      '</div>'
    );
  }

  root.PlannerViewsCore = {
    renderTaskItems: renderTaskItems,
    renderBookmarkArtSvg: renderBookmarkArtSvg,
    renderBookmarkSideTab: renderBookmarkSideTab,
    renderBookmarkStyleGallery: renderBookmarkStyleGallery,
    isCurrentPageBookmarked: isCurrentPageBookmarked,
    renderDailyTrackerButtons: renderDailyTrackerButtons,
    renderTrackerEditorBody: renderTrackerEditorBody,
    renderCalendarEventsDialogBody: renderCalendarEventsDialogBody,
    renderInicio: renderInicio,
    renderMetas: renderMetas,
    renderPlanoAcao: renderPlanoAcao,
    renderCalendarioAnual: renderCalendarioAnual,
    renderMonthPlannerPanel: renderMonthPlannerPanel,
    renderPlanejamentoAnual: renderPlanejamentoAnual,
    renderVisionBoard: renderVisionBoard,
    renderProjetos: renderProjetos,
    renderLeituras: renderLeituras,
    renderDesejos: renderDesejos,
    renderMetricas: renderMetricas,
    renderCustomPage: renderCustomPage,
    renderConfig: renderConfig
  };
})(window);
