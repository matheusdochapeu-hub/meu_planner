/* Controlador principal do Planner da Scarlet 2027. */
(function () {
  'use strict';

  var Sec = window.PlannerSecurity;
  var Cal = window.PlannerCalendar2027;
  var Sto = window.PlannerStorage;
  var Core = window.PlannerViewsCore;
  var MonthV = window.PlannerViewsMonth;

  Sec.frameBust();

  var state = Sto.loadState();
  var ui = {
    mode: 'tab', // 'tab' | 'month'
    activeTab: 'inicio',
    activeMonth: 0,
    monthPage: 0,
    turnDir: 'next',
    selectedDate: Cal.getDefaultPlannerDate(),
    activeWeekId: Cal.getWeekForDate(Cal.getDefaultPlannerDate()).id,
    mensalTabMonth: (Cal.parseIso(Cal.getDefaultPlannerDate()) || { monthIndex: 0 }).monthIndex,
    geralWeeksMonth: (Cal.parseIso(Cal.getDefaultPlannerDate()) || { monthIndex: 0 }).monthIndex,
    holidayFilter: 'all',
    selectedVbId: '',
    moodWheelScope: 'month',
    wheelSelected: null,
    bookmarkJustTucked: false,
    weather: { temp: null, humidity: null, rainChance: null, fetchedAt: 0 }
  };

  var deferredInstallPrompt = null;
  var touchStartX = null;
  var vbDrag = null;
  var dragTaskData = null;

  function hideToast() {
    var el = document.getElementById('toast');
    if (!el) return;
    clearTimeout(showToast._t);
    showToast._onAction = null;
    el.classList.remove('show', 'has-action');
    el.textContent = '';
  }

  function showToast(msg, opts) {
    var el = document.getElementById('toast');
    if (!el) return;
    clearTimeout(showToast._t);
    showToast._onAction = null;
    el.textContent = '';
    el.classList.remove('has-action');

    var span = document.createElement('span');
    span.textContent = String(msg || '');
    el.appendChild(span);

    var duration = 2600;
    if (opts && opts.label && typeof opts.onAction === 'function') {
      duration = 5000;
      showToast._onAction = opts.onAction;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toast-action-btn';
      btn.textContent = String(opts.label);
      btn.addEventListener('click', function () {
        var fn = showToast._onAction;
        hideToast();
        if (typeof fn === 'function') fn();
      });
      el.appendChild(btn);
      el.classList.add('has-action');
    }

    el.classList.add('show');
    showToast._t = setTimeout(hideToast, duration);
  }

  var confirmDialogState = { onConfirm: null, onSecondary: null, previousFocus: null };

  function closeConfirmDialog() {
    var dlg = document.getElementById('confirmDialog');
    if (dlg && dlg.open) dlg.close();
    confirmDialogState.onConfirm = null;
    confirmDialogState.onSecondary = null;
    var prev = confirmDialogState.previousFocus;
    confirmDialogState.previousFocus = null;
    if (prev && typeof prev.focus === 'function' && document.contains(prev)) {
      prev.focus();
    }
  }

  function confirmDialog(opts) {
    var dlg = document.getElementById('confirmDialog');
    var titleEl = document.getElementById('confirmDialogTitle');
    var msgEl = document.getElementById('confirmDialogMsg');
    var cancelBtn = document.getElementById('confirmDialogCancelBtn');
    var confirmBtn = document.getElementById('confirmDialogConfirmBtn');
    var secBtn = document.getElementById('confirmDialogSecondaryBtn');
    if (!dlg || !titleEl || !msgEl || !cancelBtn || !confirmBtn || !secBtn) return;

    confirmDialogState.previousFocus = document.activeElement;
    confirmDialogState.onConfirm = opts && opts.onConfirm ? opts.onConfirm : null;
    confirmDialogState.onSecondary = opts && opts.onSecondary ? opts.onSecondary : null;

    titleEl.textContent = (opts && opts.title) || 'Confirmar ação';
    msgEl.textContent = (opts && opts.message) || '';
    cancelBtn.textContent = (opts && opts.cancelLabel) || 'Cancelar';
    confirmBtn.textContent = (opts && opts.confirmLabel) || 'Confirmar';

    if (opts && opts.secondaryLabel && typeof opts.onSecondary === 'function') {
      secBtn.textContent = opts.secondaryLabel;
      secBtn.hidden = false;
    } else {
      secBtn.hidden = true;
      secBtn.textContent = '';
    }

    if (typeof dlg.showModal === 'function') {
      if (!dlg.open) dlg.showModal();
    } else {
      dlg.setAttribute('open', '');
    }
    cancelBtn.focus();
  }

  function persist(rerender) {
    var res = Sto.saveState(state);
    if (!res.ok) showToast(res.error);
    if (rerender) render();
  }

  function getTaskArray(scope, key) {
    if (scope === 'daily') {
      if (!Sec.DATE_RE.test(key)) return null;
      if (!state.dailyTasks[key]) state.dailyTasks[key] = [];
      return state.dailyTasks[key];
    }
    if (scope === 'annual') {
      if (!state.annualTasks[key]) state.annualTasks[key] = [];
      return state.annualTasks[key];
    }
    if (scope === 'weekly') {
      if (!state.weeklyTasks[key]) state.weeklyTasks[key] = [];
      return state.weeklyTasks[key];
    }
    if (scope === 'dump') {
      if (!state.brainDump) state.brainDump = {};
      if (!state.brainDump[String(key)]) state.brainDump[String(key)] = [];
      return state.brainDump[String(key)];
    }
    if (scope === 'goal-step') {
      var g = state.goals.find(function (x) { return x.id === key; });
      return g ? g.steps : null;
    }
    if (scope === 'project-task') {
      var pr = state.projects.find(function (x) { return x.id === key; });
      return pr ? pr.tasks : null;
    }
    if (scope === 'custom') {
      if (!state.customPages[key]) state.customPages[key] = { notes: '', tasks: [] };
      return state.customPages[key].tasks;
    }
    return null;
  }

  function renderMenu() {
    var menuList = document.getElementById('menuList');
    if (!menuList) return;
    menuList.innerHTML = (state.menuItems || []).filter(function (m) { return m.visible !== false; }).map(function (item) {
      var isActive = ui.mode === 'tab' && ui.activeTab === item.id;
      return (
        '<button type="button" class="menu-btn ' + (isActive ? 'active' : '') + '"' +
          (isActive ? ' aria-current="page"' : '') +
          ' data-action="go-tab" data-tab="' + Sec.escapeHtml(item.id) + '" title="' + Sec.escapeHtml(item.label) + '">' +
          '<span class="menu-btn-icon" aria-hidden="true">' + Sec.escapeHtml(item.icon) + '</span>' +
          '<span>' + Sec.escapeHtml(item.label) + '</span>' +
        '</button>'
      );
    }).join('');
  }

  function renderMonthTabs() {
    var homeActive = ui.mode === 'tab' && ui.activeTab === 'inicio';
    var bmTarget = state.bookmark && state.bookmark.target;
    var bmMonthIdx = bmTarget && bmTarget.mode === 'month' ? Number(bmTarget.activeMonth) : -1;
    var homeBtn = '<button type="button" class="month-tab month-tab-home ' + (homeActive ? 'active' : '') + '"' +
      (homeActive ? ' aria-current="page"' : '') +
      ' data-action="go-tab" data-tab="inicio" aria-label="Início" title="Início">✦</button>';
    var monthsHtml = Cal.MONTHS.map(function (m) {
      var isActive = ui.mode === 'month' && ui.activeMonth === m.index;
      var hasBm = bmMonthIdx === m.index;
      var mCol = Sto.getMonthColor(state, m.index);
      return '<button type="button" class="month-tab ' + (isActive ? 'active' : '') + (hasBm ? ' has-bm-dot' : '') + '"' +
        (isActive ? ' aria-current="true"' : '') +
        ' style="background:' + Sec.escapeHtml(mCol) + ';" data-action="open-month" data-month="' + m.index + '" aria-label="' + Sec.escapeHtml(m.name) + '" title="' + Sec.escapeHtml(m.name) + '">' + m.code + '</button>';
    }).join('');

    var desktop = document.getElementById('monthTabs');
    var mobile = document.getElementById('mobileMonthsBar');
    if (desktop) desktop.innerHTML = Core.renderBookmarkSideTab(state, ui, false) + homeBtn + monthsHtml;
    if (mobile) mobile.innerHTML = Core.renderBookmarkSideTab(state, ui, true) + homeBtn + monthsHtml;
  }

  function renderViewport() {
    var vp = document.getElementById('pageViewport');
    if (!vp) return;
    if (ui.mode === 'month') {
      vp.innerHTML = MonthV.renderMonthBook(state, ui);
      return;
    }
    switch (ui.activeTab) {
      case 'inicio': vp.innerHTML = Core.renderInicio(state, ui); break;
      case 'metas': vp.innerHTML = Core.renderMetas(state); break;
      case 'plano': vp.innerHTML = Core.renderPlanoAcao(state); break;
      case 'calendario': vp.innerHTML = Core.renderCalendarioAnual(state, ui); break;
      case 'anual': vp.innerHTML = Core.renderPlanejamentoAnual(state, ui); break;
      case 'mensal': vp.innerHTML = MonthV.renderPlanejamentoMensalTab(state, ui); break;
      case 'habitos': vp.innerHTML = MonthV.renderHabitosPage(state); break;
      case 'visionboard': vp.innerHTML = Core.renderVisionBoard(state, ui); break;
      case 'projetos': vp.innerHTML = Core.renderProjetos(state); break;
      case 'leituras': vp.innerHTML = Core.renderLeituras(state); break;
      case 'desejos': vp.innerHTML = Core.renderDesejos(state); break;
      case 'metricas': vp.innerHTML = Core.renderMetricas(state, ui); break;
      case 'config': vp.innerHTML = Core.renderConfig(state); break;
      default:
        var customItem = (state.menuItems || []).find(function (x) { return x.id === ui.activeTab; });
        vp.innerHTML = customItem ? Core.renderCustomPage(state, customItem) : Core.renderInicio(state, ui);
    }
  }

  function focusViewport() {
    var vp = document.getElementById('pageViewport');
    if (vp && typeof vp.focus === 'function') {
      try { vp.focus({ preventScroll: true }); } catch (_) { vp.focus(); }
    }
  }

  function applyMonthThemeToDocument() {
    if (typeof document === 'undefined' || !document.documentElement) return;
    var rootEl = document.documentElement;
    var themeVars = ['--bordo', '--bordo-deep', '--vinho', '--vinho-soft', '--magenta', '--magenta-bright', '--magenta-soft', '--line', '--line-strong'];
    if (ui.mode === 'month') {
      var mCol = Sto.getMonthColor(state, ui.activeMonth);
      var pal = Sto.getMonthPaletteVars(mCol);
      rootEl.style.setProperty('--bordo', pal.base);
      rootEl.style.setProperty('--bordo-deep', pal.dark);
      rootEl.style.setProperty('--vinho', pal.base);
      rootEl.style.setProperty('--vinho-soft', pal.soft);
      rootEl.style.setProperty('--magenta', pal.bright);
      rootEl.style.setProperty('--magenta-bright', pal.bright);
      rootEl.style.setProperty('--magenta-soft', pal.softStrong);
      rootEl.style.setProperty('--line', pal.line);
      rootEl.style.setProperty('--line-strong', pal.lineStrong);
    } else {
      themeVars.forEach(function (v) { rootEl.style.removeProperty(v); });
    }
  }

  function render() {
    applyMonthThemeToDocument();
    renderMenu();
    renderMonthTabs();
    renderViewport();
  }

  function describeCurrentBookmarkTarget() {
    if (ui.mode === 'month') {
      var mIdx = Math.max(0, Math.min(11, Number(ui.activeMonth) || 0));
      var m = Cal.MONTHS[mIdx];
      var chunks = MonthV.buildDayChunks(m, state.daysPerPage);
      var total = 5 + chunks.length;
      var pIdx = Math.max(0, Math.min(total - 1, Number(ui.monthPage) || 0));
      var pageTitle = 'Capa';
      if (pIdx === 1) pageTitle = 'Calendário';
      else if (pIdx === 2) pageTitle = 'Hábitos do Mês';
      else if (pIdx === 3) {
        var bmWks = Cal.getMonthWeeks(mIdx);
        var bmSelWk = bmWks.find(function (w) { return w.id === ui.activeWeekId; }) || bmWks[0];
        pageTitle = bmSelWk ? ('Semana ' + bmSelWk.weekNumber) : 'Semanas';
      }
      else if (pIdx === total - 1) pageTitle = 'Resumo & Métricas';
      else if (pIdx >= 4) {
        var slice = chunks[pIdx - 4] || [1];
        pageTitle = slice.length > 1
          ? ('Dias ' + slice[0] + ' a ' + slice[slice.length - 1])
          : ('Dia ' + slice[0]);
      }
      return {
        mode: 'month',
        activeTab: 'inicio',
        activeMonth: mIdx,
        monthPage: pIdx,
        activeWeekId: ui.activeWeekId || '',
        mensalTabMonth: ui.mensalTabMonth || 0,
        selectedDate: ui.selectedDate || Cal.getDefaultPlannerDate(),
        label: m.name + ' · ' + pageTitle,
        sublabel: 'Página ' + (pIdx + 1) + ' de ' + total,
        placedAt: new Date().toISOString()
      };
    }

    var tabId = ui.activeTab || 'inicio';
    var menuObj = (state.menuItems || []).find(function (x) { return x.id === tabId; });
    var tabLabel = menuObj ? menuObj.label : tabId;
    var sub = 'Aba do planner';
    if (tabId === 'semanal') {
      var weeks = Cal.getYearWeeks2027();
      var wk = weeks.find(function (w) { return w.id === ui.activeWeekId; }) || weeks[0];
      if (wk) sub = 'Semana ' + wk.weekNumber + ' · ' + wk.rangeLabel;
    } else if (tabId === 'mensal') {
      if (ui.mensalTabMonth === 'geral') {
        sub = 'Despejo Geral';
      } else {
        var mm = Cal.MONTHS[Math.max(0, Math.min(11, Number(ui.mensalTabMonth) || 0))];
        if (mm) sub = mm.name + ' de 2027';
      }
    } else if (tabId === 'metricas') {
      var metM = Cal.MONTHS[Math.max(0, Math.min(11, Number(ui.metricsMonth != null ? ui.metricsMonth : 0)))];
      if (metM) sub = 'Mês: ' + metM.name;
    }
    return {
      mode: 'tab',
      activeTab: tabId,
      activeMonth: ui.activeMonth || 0,
      monthPage: ui.monthPage || 0,
      activeWeekId: ui.activeWeekId || '',
      mensalTabMonth: ui.mensalTabMonth || 0,
      selectedDate: ui.selectedDate || Cal.getDefaultPlannerDate(),
      label: tabLabel,
      sublabel: sub,
      placedAt: new Date().toISOString()
    };
  }

  function closeDrawer() {
    document.getElementById('sidebarMenu').classList.remove('open');
    document.getElementById('appBackdrop').classList.remove('open');
  }

  function readAndCompressImage(file, maxEdge, cb) {
    if (!file) return cb(new Error('Nenhum arquivo selecionado.'));
    if (file.size > Sec.MAX_IMAGE_BYTES) return cb(new Error('Imagem muito grande (máx. 4 MB).'));

    var reader = new FileReader();
    reader.onload = function () {
      var buf = new Uint8Array(reader.result);
      var mime = Sec.validateImageBytes(buf, file.type);
      if (!mime) return cb(new Error('Arquivo inválido. Use apenas PNG, JPEG, WebP ou GIF válidos.'));

      var blobUrl = URL.createObjectURL(new Blob([buf], { type: mime }));
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(blobUrl);
        var scale = Math.min(1, (maxEdge || 900) / Math.max(img.width, img.height));
        var w = Math.max(1, Math.round(img.width * scale));
        var h = Math.max(1, Math.round(img.height * scale));
        var canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        var out = canvas.toDataURL('image/jpeg', 0.82);
        if (!Sec.isSafeImageDataUrl(out)) return cb(new Error('Falha ao validar imagem processada.'));
        cb(null, out);
      };
      img.onerror = function () {
        URL.revokeObjectURL(blobUrl);
        cb(new Error('Não foi possível ler a imagem.'));
      };
      img.src = blobUrl;
    };
    reader.onerror = function () { cb(new Error('Erro ao ler arquivo.')); };
    reader.readAsArrayBuffer(file);
  }

  function exportBackup() {
    var payload = Sto.exportBackupPayload(state);
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    var stamp = new Date().toISOString().slice(0, 10);
    a.href = URL.createObjectURL(blob);
    a.download = 'planner-scarlet-2027-backup-' + stamp + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 500);
    showToast('Backup JSON baixado!');
  }

  // Event delegation para cliques
  document.addEventListener('click', function (ev) {
    var target = ev.target.closest('[data-action]');
    if (!target) return;
    var action = target.getAttribute('data-action');

    if (action === 'go-today') {
      ui.selectedDate = Cal.getDefaultPlannerDate();
      ui.mode = 'tab';
      ui.activeTab = 'inicio';
      closeDrawer();
      render();
      focusViewport();
      return;
    }

    if (action === 'go-tab') {
      ui.mode = 'tab';
      ui.activeTab = target.getAttribute('data-tab') || 'inicio';
      if (ui.activeTab === 'mensal') {
        ui.mensalTabMonth = (Cal.parseIso(Cal.getDefaultPlannerDate()) || { monthIndex: 0 }).monthIndex;
      }
      closeDrawer();
      render();
      focusViewport();
      return;
    }

    if (action === 'pick-mensal-month') {
      var rawM = target.getAttribute('data-month');
      ui.mensalTabMonth = rawM === 'geral' ? 'geral' : Math.max(0, Math.min(11, Number(rawM) || 0));
      render();
      focusViewport();
      return;
    }

    if (action === 'open-month') {
      ui.mode = 'month';
      ui.activeMonth = Number(target.getAttribute('data-month')) || 0;
      ui.monthPage = 0;
      ui.turnDir = 'next';
      var mWeeks = Cal.getMonthWeeks(ui.activeMonth);
      var todayWk = Cal.getWeekForDate(Cal.getDefaultPlannerDate()).id;
      var hasTodayWk = mWeeks.some(function (w) { return w.id === todayWk; });
      ui.activeWeekId = hasTodayWk ? todayWk : (mWeeks[0] ? mWeeks[0].id : ui.activeWeekId);
      closeDrawer();
      render();
      focusViewport();
      return;
    }

    if (action === 'set-month-page') {
      var nextP = Number(target.getAttribute('data-page')) || 0;
      ui.turnDir = nextP < ui.monthPage ? 'prev' : 'next';
      ui.monthPage = nextP;
      render();
      focusViewport();
      return;
    }

    if (action === 'turn-month-page') {
      var delta = Number(target.getAttribute('data-delta')) || 0;
      ui.turnDir = delta < 0 ? 'prev' : 'next';
      ui.monthPage = Math.max(0, ui.monthPage + delta);
      render();
      focusViewport();
      return;
    }

    if (action === 'set-days-per-page') {
      state.daysPerPage = Number(target.getAttribute('data-count')) === 2 ? 2 : 3;
      ui.monthPage = 0;
      persist(true);
      return;
    }

    if (action === 'jump-month-day') {
      var mIdx = Number(target.getAttribute('data-month')) || 0;
      var day = Number(target.getAttribute('data-day')) || 1;
      var step = state.daysPerPage === 2 ? 2 : 3;
      ui.selectedDate = Cal.toIso(2027, mIdx, day);
      ui.activeMonth = mIdx;
      ui.monthPage = 4 + Math.floor((day - 1) / step);
      ui.turnDir = 'next';
      render();
      return;
    }

    if (action === 'toggle-sticker') {
      var sid = target.getAttribute('data-id');
      var st = state.stickers.find(function (s) { return s.id === sid; });
      if (st) { st.active = !st.active; persist(true); }
      return;
    }

    if (action === 'pick-main-cover') {
      if (target === ev.target || !ev.target.closest('button, a, input, label, select, textarea')) {
        var coverIn = document.getElementById('mainCoverFileInput');
        if (coverIn) coverIn.click();
      }
      return;
    }

    if (action === 'clear-main-cover') {
      state.coverImageDataUrl = '';
      persist(true);
      return;
    }

    if (action === 'clear-month-cover') {
      var cm = target.getAttribute('data-month');
      if (state.monthCovers[cm]) state.monthCovers[cm].imageDataUrl = '';
      persist(true);
      return;
    }

    if (action === 'bookmark-tab-click') {
      var curBm = state.bookmark && state.bookmark.target;
      var onHome = ui.mode === 'tab' && ui.activeTab === 'inicio';
      if (onHome && curBm && !Core.isCurrentPageBookmarked(state, ui)) {
        // Da página inicial, clicar no marca-página leva direto para onde parou
        ui.mode = curBm.mode === 'month' ? 'month' : 'tab';
        if (ui.mode === 'month') {
          ui.activeMonth = Math.max(0, Math.min(11, Number(curBm.activeMonth) || 0));
          ui.monthPage = Math.max(0, Number(curBm.monthPage) || 0);
          if (curBm.activeWeekId) ui.activeWeekId = curBm.activeWeekId;
          ui.turnDir = 'next';
        } else if (curBm.activeTab === 'semanal') {
          var allW = Cal.getYearWeeks2027();
          var wFound = allW.find(function (w) { return w.id === curBm.activeWeekId; }) || allW[0];
          var wD = wFound ? (Cal.parseIso(wFound.endIso) || { monthIndex: 0 }) : { monthIndex: 0 };
          ui.mode = 'month';
          ui.activeMonth = Math.max(0, Math.min(11, wD.monthIndex));
          ui.monthPage = 3;
          if (wFound) ui.activeWeekId = wFound.id;
          ui.turnDir = 'next';
        } else {
          ui.activeTab = curBm.activeTab || 'inicio';
          if (curBm.activeWeekId) ui.activeWeekId = curBm.activeWeekId;
          if (curBm.activeTab === 'mensal') {
            ui.mensalTabMonth = curBm.mensalTabMonth === 'geral' ? 'geral' : Math.max(0, Math.min(11, Number(curBm.mensalTabMonth) || 0));
          }
          if (curBm.selectedDate && Sec.DATE_RE.test(curBm.selectedDate)) ui.selectedDate = curBm.selectedDate;
        }
        closeDrawer();
        render();
        focusViewport();
      } else {
        openBookmarkStyleDialog();
      }
      return;
    }

    if (action === 'place-bookmark') {
      if (!state.bookmark || typeof state.bookmark !== 'object') {
        state.bookmark = { style: 'corvo', target: null };
      }
      var nextTarget = describeCurrentBookmarkTarget();
      state.bookmark.target = nextTarget;
      ui.bookmarkJustTucked = true;
      persist(false);
      renderMonthTabs();
      ui.bookmarkJustTucked = false;
      renderBookmarkStyleDialog();
      closeBookmarkStyleDialog();
      showToast('Marca-página colocado em ' + nextTarget.label + '!');
      return;
    }

    if (action === 'jump-to-bookmark') {
      var bt = state.bookmark && state.bookmark.target;
      if (!bt) return;
      closeBookmarkStyleDialog();
      ui.mode = bt.mode === 'month' ? 'month' : 'tab';
      if (ui.mode === 'month') {
        ui.activeMonth = Math.max(0, Math.min(11, Number(bt.activeMonth) || 0));
        ui.monthPage = Math.max(0, Number(bt.monthPage) || 0);
        if (bt.activeWeekId) ui.activeWeekId = bt.activeWeekId;
        ui.turnDir = 'next';
      } else if (bt.activeTab === 'semanal') {
        var allWks = Cal.getYearWeeks2027();
        var wkObj = allWks.find(function (w) { return w.id === bt.activeWeekId; }) || allWks[0];
        var wkDate = wkObj ? (Cal.parseIso(wkObj.endIso) || { monthIndex: 0 }) : { monthIndex: 0 };
        ui.mode = 'month';
        ui.activeMonth = Math.max(0, Math.min(11, wkDate.monthIndex));
        ui.monthPage = 3;
        if (wkObj) ui.activeWeekId = wkObj.id;
        ui.turnDir = 'next';
      } else {
        ui.activeTab = bt.activeTab || 'inicio';
        if (bt.activeWeekId) ui.activeWeekId = bt.activeWeekId;
        if (bt.activeTab === 'mensal') {
          ui.mensalTabMonth = bt.mensalTabMonth === 'geral' ? 'geral' : Math.max(0, Math.min(11, Number(bt.mensalTabMonth) || 0));
        }
        if (bt.selectedDate && Sec.DATE_RE.test(bt.selectedDate)) ui.selectedDate = bt.selectedDate;
      }
      closeDrawer();
      render();
      focusViewport();
      return;
    }

    if (action === 'clear-bookmark') {
      var prevBmTarget = state.bookmark && state.bookmark.target ? Object.assign({}, state.bookmark.target) : null;
      if (state.bookmark) state.bookmark.target = null;
      persist(false);
      renderMonthTabs();
      renderBookmarkStyleDialog();
      closeBookmarkStyleDialog();
      if (prevBmTarget) {
        showToast('Marca-página removido.', {
          label: 'Desfazer',
          onAction: function () {
            if (!state.bookmark) state.bookmark = { style: 'corvo', target: null };
            state.bookmark.target = prevBmTarget;
            persist(false);
            renderMonthTabs();
          }
        });
      }
      return;
    }

    if (action === 'open-bookmark-styles') {
      openBookmarkStyleDialog();
      return;
    }

    if (action === 'pick-bookmark-style') {
      var nextStyle = target.getAttribute('data-style');
      var validStyle = (Sto.BOOKMARK_STYLES || []).some(function (s) { return s.id === nextStyle; });
      if (validStyle) {
        if (!state.bookmark || typeof state.bookmark !== 'object') {
          state.bookmark = { style: 'corvo', target: null };
        }
        state.bookmark.style = nextStyle;
        ui.bookmarkJustTucked = true;
        persist(false);
        renderMonthTabs();
        ui.bookmarkJustTucked = false;
        renderBookmarkStyleDialog();
      }
      return;
    }

    if (action === 'toggle-daily-tracker') {
      var dtId = target.getAttribute('data-tracker');
      var dtDate = target.getAttribute('data-date');
      if (Sec.isSafeId(dtId) && Sec.DATE_RE.test(dtDate)) {
        if (!state.dailyTrackerLogs) state.dailyTrackerLogs = {};
        if (!state.dailyTrackerLogs[dtId]) state.dailyTrackerLogs[dtId] = {};
        var isNowActive = !state.dailyTrackerLogs[dtId][dtDate];
        if (isNowActive) state.dailyTrackerLogs[dtId][dtDate] = true;
        else delete state.dailyTrackerLogs[dtId][dtDate];
        document.querySelectorAll('[data-action="toggle-daily-tracker"][data-tracker="' + dtId + '"][data-date="' + dtDate + '"]').forEach(function (btn) {
          btn.classList.toggle('active', isNowActive);
          btn.setAttribute('aria-pressed', isNowActive ? 'true' : 'false');
        });
        persist(false);
      }
      return;
    }

    if (action === 'open-tracker-editor') {
      openTrackerEditor();
      return;
    }

    if (action === 'pick-tracker-emoji') {
      var pickedEmoji = target.getAttribute('data-emoji') || '✨';
      var activeTarget = trackerEditorTargetId && trackerEditorTargetId !== 'new'
        ? document.querySelector('#trackerEditorBody [data-emoji-target="' + trackerEditorTargetId + '"]')
        : null;
      if (activeTarget) {
        activeTarget.value = pickedEmoji;
        var edObj = (state.dailyTrackers || []).find(function (t) { return t.id === trackerEditorTargetId; });
        if (edObj) {
          edObj.emoji = pickedEmoji;
          persist(false);
        }
        activeTarget.focus();
      } else {
        var emInput = document.getElementById('newTrackerEmojiInput');
        if (emInput) {
          emInput.value = pickedEmoji;
          var formEl = emInput.closest('form');
          var lblInput = formEl && formEl.elements && formEl.elements.label;
          if (lblInput && !lblInput.value) lblInput.focus();
        }
      }
      return;
    }

    if (action === 'delete-daily-tracker') {
      var delId = target.getAttribute('data-id');
      var trIdx = (state.dailyTrackers || []).findIndex(function (t) { return t.id === delId; });
      if (trIdx >= 0) {
        var removedTr = state.dailyTrackers.splice(trIdx, 1)[0];
        var removedLogs = state.dailyTrackerLogs && state.dailyTrackerLogs[delId]
          ? Object.assign({}, state.dailyTrackerLogs[delId])
          : null;
        if (state.dailyTrackerLogs) delete state.dailyTrackerLogs[delId];
        if (trackerEditorTargetId === delId) trackerEditorTargetId = 'new';
        trackerEditorUndo = { index: trIdx, tracker: removedTr, logs: removedLogs };
        persist(false);
        renderTrackerEditor();
      }
      return;
    }

    if (action === 'undo-delete-tracker') {
      if (trackerEditorUndo && trackerEditorUndo.tracker) {
        if (!state.dailyTrackers) state.dailyTrackers = [];
        var uIdx = Math.min(trackerEditorUndo.index, state.dailyTrackers.length);
        state.dailyTrackers.splice(uIdx, 0, trackerEditorUndo.tracker);
        if (trackerEditorUndo.logs) {
          if (!state.dailyTrackerLogs) state.dailyTrackerLogs = {};
          state.dailyTrackerLogs[trackerEditorUndo.tracker.id] = trackerEditorUndo.logs;
        }
        trackerEditorUndo = null;
        persist(false);
        renderTrackerEditor();
      }
      return;
    }

    if (action === 'restore-default-trackers') {
      if (!state.dailyTrackers) state.dailyTrackers = [];
      var existingIds = {};
      state.dailyTrackers.forEach(function (t) { existingIds[t.id] = true; });
      var added = 0;
      Sto.DEFAULT_DAILY_TRACKERS.forEach(function (def, idx) {
        if (!existingIds[def.id]) {
          state.dailyTrackers.splice(Math.min(idx, state.dailyTrackers.length), 0, Object.assign({}, def));
          added++;
        }
      });
      trackerEditorUndo = null;
      persist(false);
      renderTrackerEditor();
      if (!added) showToast('Todos os botões padrão já estão na lista.');
      return;
    }

    if (action === 'toggle-mood-btn') {
      var mDate = target.getAttribute('data-date');
      var mVal = target.getAttribute('data-mood');
      if (Sec.DATE_RE.test(mDate) && mVal) {
        var curList = Sto.getMoodList(state, mDate).slice();
        var pos = curList.indexOf(mVal);
        if (pos >= 0) curList.splice(pos, 1);
        else curList.push(mVal);
        state.moods[mDate] = curList;
        persist(true);
      }
      return;
    }

    if (action === 'shift-date') {
      var dDelta = Number(target.getAttribute('data-delta')) || 0;
      var parsed = Cal.parseIso(ui.selectedDate) || { year: 2027, monthIndex: 0, day: 1 };
      var dt = new Date(Date.UTC(parsed.year, parsed.monthIndex, parsed.day + dDelta));
      var iso = Cal.toIso(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate());
      if (iso >= '2027-01-01' && iso <= '2027-12-31') {
        ui.selectedDate = iso;
        render();
      }
      return;
    }

    if (action === 'delete-task') {
      var dScope = target.getAttribute('data-scope');
      var dKey = target.getAttribute('data-key');
      var arr = getTaskArray(dScope, dKey);
      var tid = target.getAttribute('data-id');
      if (arr) {
        var idx = arr.findIndex(function (x) { return x.id === tid; });
        if (idx >= 0) {
          var removedTask = arr.splice(idx, 1)[0];
          persist(true);
          showToast('Tarefa excluída.', {
            label: 'Desfazer',
            onAction: function () {
              var restoreArr = getTaskArray(dScope, dKey);
              if (restoreArr) {
                restoreArr.splice(Math.min(idx, restoreArr.length), 0, removedTask);
                persist(true);
              }
            }
          });
        }
      }
      return;
    }

    if (action === 'add-goal') {
      var n = state.goals.length + 1;
      state.goals.push({ id: Sec.makeSafeId('meta'), number: n, title: '', area: 'Pessoal', done: false, steps: [], celebration: '' });
      persist(true);
      return;
    }

    if (action === 'delete-goal') {
      if (state.goals.length <= 12) return showToast('Você precisa manter pelo menos 12 metas — esta não foi excluída.');
      var gid = target.getAttribute('data-id');
      var gObj = state.goals.find(function (g) { return g.id === gid; });
      if (!gObj) return;
      var gLabel = gObj.title && gObj.title.trim() ? '"' + gObj.title.trim() + '"' : ('Meta #' + gObj.number);
      confirmDialog({
        title: 'Excluir meta?',
        message: 'A meta ' + gLabel + ', todos os passos e a comemoração dela serão apagados.',
        confirmLabel: 'Excluir meta',
        onConfirm: function () {
          state.goals = state.goals.filter(function (g) { return g.id !== gid; });
          delete state.actionPlans[gid];
          persist(true);
          showToast('Meta excluída.');
        }
      });
      return;
    }

    if (action === 'set-holiday-filter') {
      ui.holidayFilter = target.getAttribute('data-filter') || 'all';
      render();
      return;
    }

    if (action === 'open-cal-events') {
      var rawCalM = target.getAttribute('data-month');
      var rawCalCat = target.getAttribute('data-category') || '';
      openCalendarEventsDialog({
        monthIndex: rawCalM !== null && rawCalM !== '' ? Math.max(0, Math.min(11, Number(rawCalM))) : null,
        categoryId: rawCalCat
      });
      return;
    }

    if (action === 'add-cal-event-to-month') {
      var toMIdx = Math.max(0, Math.min(11, Number(target.getAttribute('data-month')) || 0));
      var formEl = target.closest('form');
      var mCatId = formEl && formEl.elements && formEl.elements.categoryId ? formEl.elements.categoryId.value : 'cat_ferias';
      var mTitle = Sec.cleanText(formEl && formEl.elements && formEl.elements.title ? formEl.elements.title.value : '', 120);
      var mCat = Sto.getCalendarCategoryById(state, mCatId);
      var taskTxt = mCat.emoji + ' ' + (mTitle || mCat.label);
      var arrAnnual = getTaskArray('annual', String(toMIdx));
      if (arrAnnual) {
        arrAnnual.push({ id: Sec.makeSafeId('t'), text: taskTxt, done: false });
        persist(false);
        closeCalendarEventsDialog();
        showToast('Adicionado às tarefas de ' + Cal.MONTHS[toMIdx].name + '!');
      }
      return;
    }

    if (action === 'switch-cal-dialog-tab') {
      calDialogTab = target.getAttribute('data-tab') === 'categories' ? 'categories' : 'events';
      calDialogUndo = null;
      calEmojiTargetId = 'new';
      renderCalendarEventsDialog();
      return;
    }

    if (action === 'delete-cal-event') {
      var delEvId = target.getAttribute('data-id');
      var evIdx = (state.calendarEvents || []).findIndex(function (e) { return e.id === delEvId; });
      if (evIdx >= 0) {
        var removedEv = state.calendarEvents.splice(evIdx, 1)[0];
        calDialogUndo = { kind: 'event', index: evIdx, item: removedEv };
        persist(false);
        renderCalendarEventsDialog();
      }
      return;
    }

    if (action === 'undo-delete-cal-event') {
      if (calDialogUndo && calDialogUndo.kind === 'event' && calDialogUndo.item) {
        if (!state.calendarEvents) state.calendarEvents = [];
        state.calendarEvents.splice(Math.min(calDialogUndo.index, state.calendarEvents.length), 0, calDialogUndo.item);
        state.calendarEvents.sort(function (a, b) { return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0); });
        calDialogUndo = null;
        persist(false);
        renderCalendarEventsDialog();
      }
      return;
    }

    if (action === 'delete-cal-category') {
      var delCatId = target.getAttribute('data-id');
      var catIdx = (state.calendarCategories || []).findIndex(function (c) { return c.id === delCatId; });
      if (catIdx >= 0) {
        var removedCat = state.calendarCategories.splice(catIdx, 1)[0];
        if (calEmojiTargetId === delCatId) calEmojiTargetId = 'new';
        calDialogUndo = { kind: 'category', index: catIdx, item: removedCat };
        persist(false);
        renderCalendarEventsDialog();
      }
      return;
    }

    if (action === 'undo-delete-cal-category') {
      if (calDialogUndo && calDialogUndo.kind === 'category' && calDialogUndo.item) {
        if (!state.calendarCategories) state.calendarCategories = [];
        state.calendarCategories.splice(Math.min(calDialogUndo.index, state.calendarCategories.length), 0, calDialogUndo.item);
        calDialogUndo = null;
        persist(false);
        renderCalendarEventsDialog();
      }
      return;
    }

    if (action === 'add-bio-manual') {
      var bioDate = target.getAttribute('data-date');
      if (!Sec.DATE_RE.test(bioDate)) bioDate = ui.selectedDate || Cal.getDefaultPlannerDate();
      if (!state.bioimpedanceEntries) state.bioimpedanceEntries = [];
      state.bioimpedanceEntries.unshift({
        id: Sec.makeSafeId('bio'),
        date: bioDate,
        sourceName: 'Bioimpedância',
        sourceKind: 'manual',
        previewDataUrl: '',
        weightKg: '',
        bodyFatPct: '',
        muscleMassKg: '',
        visceralFat: '',
        notes: ''
      });
      persist(true);
      showToast('Espaço de bioimpedância adicionado!');
      return;
    }

    if (action === 'delete-bio-entry') {
      var bioId = target.getAttribute('data-id');
      var bioIdx = (state.bioimpedanceEntries || []).findIndex(function (b) { return b.id === bioId; });
      if (bioIdx >= 0) {
        var removedBio = state.bioimpedanceEntries.splice(bioIdx, 1)[0];
        persist(true);
        showToast('Registro de bioimpedância removido.', {
          label: 'Desfazer',
          onAction: function () {
            if (!state.bioimpedanceEntries) state.bioimpedanceEntries = [];
            state.bioimpedanceEntries.splice(Math.min(bioIdx, state.bioimpedanceEntries.length), 0, removedBio);
            persist(true);
          }
        });
      }
      return;
    }

    if (action === 'pick-cal-emoji') {
      var pickedCalEm = target.getAttribute('data-emoji') || '📌';
      var activeCalEl = calEmojiTargetId && calEmojiTargetId !== 'new'
        ? document.querySelector('#calendarEventsBody [data-cal-emoji-target="' + calEmojiTargetId + '"]')
        : null;
      if (activeCalEl) {
        activeCalEl.value = pickedCalEm;
        var edCat = (state.calendarCategories || []).find(function (c) { return c.id === calEmojiTargetId; });
        if (edCat) {
          edCat.emoji = pickedCalEm;
          persist(false);
        }
        activeCalEl.focus();
      } else {
        var newCalIn = document.getElementById('newCalCategoryEmojiInput');
        if (newCalIn) {
          newCalIn.value = pickedCalEm;
          var newCalForm = newCalIn.closest('form');
          var newCalLbl = newCalForm && newCalForm.elements && newCalForm.elements.label;
          if (newCalLbl && !newCalLbl.value) newCalLbl.focus();
        }
      }
      return;
    }

    if (action === 'restore-default-cal-categories') {
      if (!state.calendarCategories) state.calendarCategories = [];
      var seenC = {};
      state.calendarCategories.forEach(function (c) { seenC[c.id] = true; });
      var addedC = 0;
      Sto.DEFAULT_CALENDAR_CATEGORIES.forEach(function (def, idx) {
        if (!seenC[def.id]) {
          state.calendarCategories.splice(Math.min(idx, state.calendarCategories.length), 0, Object.assign({}, def));
          addedC++;
        }
      });
      calDialogUndo = null;
      persist(false);
      renderCalendarEventsDialog();
      if (!addedC) showToast('Todas as categorias padrão já estão na lista.');
      return;
    }

    if (action === 'pick-cal-day') {
      var pickedCalDay = target.getAttribute('data-date') || '2027-01-01';
      if (Sec.DATE_RE.test(pickedCalDay)) ui.selectedDate = pickedCalDay;
      ui.mode = 'tab';
      ui.activeTab = 'inicio';
      closeDrawer();
      render();
      focusViewport();
      return;
    }

    if (action === 'shift-week') {
      var weeks = Cal.getYearWeeks2027();
      var curIdx = weeks.findIndex(function (w) { return w.id === ui.activeWeekId; });
      var nxt = Math.max(0, Math.min(weeks.length - 1, curIdx + Number(target.getAttribute('data-delta'))));
      ui.activeWeekId = weeks[nxt].id;
      render();
      return;
    }

    if (action === 'shift-month-week') {
      var smIdx = Math.max(0, Math.min(11, Number(target.getAttribute('data-month')) || 0));
      var smWeeks = Cal.getMonthWeeks(smIdx);
      var smCur = smWeeks.findIndex(function (w) { return w.id === ui.activeWeekId; });
      if (smCur < 0) smCur = 0;
      var smNxt = Math.max(0, Math.min(smWeeks.length - 1, smCur + Number(target.getAttribute('data-delta'))));
      if (smWeeks[smNxt]) ui.activeWeekId = smWeeks[smNxt].id;
      render();
      return;
    }

    if (action === 'pick-month-week') {
      var pwId = target.getAttribute('data-week');
      if (Sec.isSafeId(pwId)) {
        ui.activeWeekId = pwId;
        render();
      }
      return;
    }

    if (action === 'toggle-habit-day') {
      var thId = target.getAttribute('data-id');
      var thDay = target.getAttribute('data-day');
      var thObj = (state.habits || []).find(function (h) { return h.id === thId; });
      if (thObj) {
        if (thDay === 'all') {
          thObj.days = [];
        } else {
          var dNum = Number(thDay);
          if (Number.isInteger(dNum) && dNum >= 0 && dNum <= 6) {
            if (!Array.isArray(thObj.days)) thObj.days = [];
            var dPos = thObj.days.indexOf(dNum);
            if (dPos >= 0) thObj.days.splice(dPos, 1);
            else thObj.days.push(dNum);
            thObj.days.sort(function (a, b) { return a - b; });
          }
        }
        persist(true);
      }
      return;
    }

    if (action === 'delete-habit') {
      var hid = target.getAttribute('data-id');
      var hObj = state.habits.find(function (h) { return h.id === hid; });
      if (!hObj) return;
      confirmDialog({
        title: 'Excluir hábito?',
        message: 'O hábito "' + hObj.name + '" e todas as marcações dele no rastreador mensal e semanal serão apagados.',
        confirmLabel: 'Excluir hábito',
        onConfirm: function () {
          state.habits = state.habits.filter(function (h) { return h.id !== hid; });
          delete state.habitLogs[hid];
          persist(true);
          showToast('Hábito excluído.');
        }
      });
      return;
    }

    if (action === 'delete-rest-type') {
      var rid = target.getAttribute('data-id');
      var rObj = state.restTypes.find(function (r) { return r.id === rid; });
      if (!rObj) return;
      confirmDialog({
        title: 'Excluir tipo de descanso?',
        message: 'O descanso "' + rObj.name + '" e todas as marcações dele na tabela mensal serão apagados.',
        confirmLabel: 'Excluir descanso',
        onConfirm: function () {
          state.restTypes = state.restTypes.filter(function (r) { return r.id !== rid; });
          delete state.restLogs[rid];
          persist(true);
          showToast('Tipo de descanso excluído.');
        }
      });
      return;
    }

    if (action === 'select-vb') {
      ui.selectedVbId = target.getAttribute('data-id') || '';
      render();
      return;
    }

    if (action === 'vb-layer') {
      var lId = target.getAttribute('data-id');
      var dir = target.getAttribute('data-dir');
      var vbItem = state.visionBoard.find(function (v) { return v.id === lId; });
      if (!vbItem) return;
      var zs = state.visionBoard.map(function (v) { return Number(v.z) || 1; });
      if (dir === 'front') {
        vbItem.z = Math.max.apply(null, zs.concat([1])) + 1;
      } else {
        var minZ = Math.min.apply(null, zs.concat([1]));
        if (minZ <= 1) {
          state.visionBoard.forEach(function (v) { v.z = (Number(v.z) || 1) + 1; });
          vbItem.z = 1;
        } else {
          vbItem.z = minZ - 1;
        }
      }
      ui.selectedVbId = lId;
      persist(true);
      return;
    }

    if (action === 'delete-vb') {
      var vbid = target.getAttribute('data-id');
      var vbObj = state.visionBoard.find(function (v) { return v.id === vbid; });
      if (!vbObj) return;
      var vbName = vbObj.title && vbObj.title.trim() ? '"' + vbObj.title.trim() + '"' : 'este recorte';
      confirmDialog({
        title: 'Excluir recorte?',
        message: 'O recorte ' + vbName + ' (e a imagem dele) será removido do seu Vision Board.',
        confirmLabel: 'Excluir recorte',
        onConfirm: function () {
          state.visionBoard = state.visionBoard.filter(function (v) { return v.id !== vbid; });
          if (ui.selectedVbId === vbid) ui.selectedVbId = (state.visionBoard[0] && state.visionBoard[0].id) || '';
          persist(true);
          showToast('Recorte excluído.');
        }
      });
      return;
    }

    if (action === 'delete-project') {
      var pid = target.getAttribute('data-id');
      var prObj = state.projects.find(function (p) { return p.id === pid; });
      if (!prObj) return;
      confirmDialog({
        title: 'Excluir projeto?',
        message: 'O projeto "' + (prObj.title || 'sem título') + '", suas notas e todas as atividades dele serão apagados.',
        confirmLabel: 'Excluir projeto',
        onConfirm: function () {
          state.projects = state.projects.filter(function (p) { return p.id !== pid; });
          persist(true);
          showToast('Projeto excluído.');
        }
      });
      return;
    }

    if (action === 'delete-reading') {
      var rdid = target.getAttribute('data-id');
      var rdIdx = state.readings.findIndex(function (r) { return r.id === rdid; });
      if (rdIdx >= 0) {
        var removedRd = state.readings.splice(rdIdx, 1)[0];
        persist(true);
        showToast('Leitura excluída.', {
          label: 'Desfazer',
          onAction: function () {
            state.readings.splice(Math.min(rdIdx, state.readings.length), 0, removedRd);
            persist(true);
          }
        });
      }
      return;
    }

    if (action === 'delete-wish') {
      var wid = target.getAttribute('data-id');
      var wIdx = state.wishlist.findIndex(function (w) { return w.id === wid; });
      if (wIdx >= 0) {
        var removedWish = state.wishlist.splice(wIdx, 1)[0];
        persist(true);
        showToast('Desejo excluído.', {
          label: 'Desfazer',
          onAction: function () {
            state.wishlist.splice(Math.min(wIdx, state.wishlist.length), 0, removedWish);
            persist(true);
          }
        });
      }
      return;
    }

    if (action === 'toggle-menu-visible') {
      var mid = target.getAttribute('data-id');
      var mi = state.menuItems.find(function (x) { return x.id === mid; });
      if (mi && !mi.locked) { mi.visible = !mi.visible; persist(true); }
      return;
    }

    if (action === 'move-menu') {
      var mvId = target.getAttribute('data-id');
      var dir = Number(target.getAttribute('data-dir'));
      var pos = state.menuItems.findIndex(function (x) { return x.id === mvId; });
      var to = pos + dir;
      if (pos >= 0 && to >= 0 && to < state.menuItems.length) {
        var tmp = state.menuItems[pos];
        state.menuItems[pos] = state.menuItems[to];
        state.menuItems[to] = tmp;
        state.menuCustomized = true;
        persist(true);
      }
      return;
    }

    if (action === 'set-month-color') {
      var cmIdx = Math.max(0, Math.min(11, Number(target.getAttribute('data-month')) || 0));
      var nextHex = String(target.getAttribute('data-color') || '').trim().toUpperCase();
      if (/^#[0-9A-Fa-f]{6}$/.test(nextHex)) {
        if (!state.monthColors || typeof state.monthColors !== 'object') state.monthColors = {};
        state.monthColors[String(cmIdx)] = nextHex;
        persist(false);
        renderMonthTabs();
        var rowEl = document.querySelector('[data-month-color-row="' + cmIdx + '"]');
        if (rowEl) {
          var badgeEl = rowEl.querySelector('.month-color-badge');
          var nameEl = rowEl.querySelector('.month-color-name');
          if (badgeEl) badgeEl.style.background = nextHex;
          if (nameEl) nameEl.style.color = nextHex;
          rowEl.querySelectorAll('.month-color-swatch').forEach(function (sw) {
            var match = String(sw.getAttribute('data-color') || '').toUpperCase() === nextHex;
            sw.classList.toggle('active', match);
            sw.setAttribute('aria-pressed', match ? 'true' : 'false');
          });
        }
      }
      return;
    }

    if (action === 'reset-month-colors') {
      state.monthColors = {};
      persist(true);
      showToast('Cores padrão dos meses restauradas!');
      return;
    }

    if (action === 'reset-menu-order') {
      var visById = {};
      var customs = [];
      (state.menuItems || []).forEach(function (item) {
        visById[item.id] = item.visible !== false;
        if (item.custom) customs.push(item);
      });
      var restoredMenu = Sto.DEFAULT_MENU_ITEMS.map(function (def) {
        return Object.assign({}, def, { visible: def.locked ? true : (visById[def.id] !== undefined ? visById[def.id] : true) });
      });
      var cfgIdx = restoredMenu.findIndex(function (x) { return x.id === 'config'; });
      if (customs.length) {
        restoredMenu.splice.apply(restoredMenu, [cfgIdx >= 0 ? cfgIdx : restoredMenu.length, 0].concat(customs));
      }
      state.menuItems = restoredMenu;
      state.menuOrderVersion = 2;
      state.menuCustomized = false;
      persist(true);
      showToast('Ordem padrão do menu restaurada!');
      return;
    }

    if (action === 'delete-custom-menu') {
      var cmId = target.getAttribute('data-id');
      var cmObj = state.menuItems.find(function (x) { return x.id === cmId && x.custom; });
      if (!cmObj) return;
      confirmDialog({
        title: 'Excluir aba personalizada?',
        message: 'A aba "' + cmObj.label + '", a página dela, todas as tarefas e anotações serão apagadas.',
        confirmLabel: 'Excluir aba',
        onConfirm: function () {
          state.menuItems = state.menuItems.filter(function (x) { return !(x.id === cmId && x.custom); });
          delete state.customPages[cmId];
          if (ui.activeTab === cmId) ui.activeTab = 'inicio';
          persist(true);
          showToast('Aba excluída.');
        }
      });
      return;
    }

    if (action === 'set-wheel-scope') {
      ui.moodWheelScope = target.getAttribute('data-scope') === 'year' ? 'year' : 'month';
      ui.wheelSelected = null;
      render();
      return;
    }

    if (action === 'select-wheel-item') {
      var wKind = target.getAttribute('data-kind');
      var wKey = target.getAttribute('data-key');
      if ((wKind === 'group' || wKind === 'emotion') && wKey) {
        if (ui.wheelSelected && ui.wheelSelected.kind === wKind && ui.wheelSelected.key === wKey) {
          ui.wheelSelected = null;
        } else {
          ui.wheelSelected = { kind: wKind, key: wKey };
        }
        render();
      }
      return;
    }

    if (action === 'clear-wheel-selection') {
      ui.wheelSelected = null;
      render();
      return;
    }

    if (action === 'jump-to-mood-date') {
      var jDate = target.getAttribute('data-date');
      if (Sec.DATE_RE.test(jDate)) {
        ui.selectedDate = jDate;
        ui.mode = 'tab';
        ui.activeTab = 'inicio';
        closeDrawer();
        render();
        focusViewport();
      }
      return;
    }

    if (action === 'export-backup') {
      exportBackup();
      return;
    }

    if (action === 'reset-all') {
      confirmDialog({
        title: 'Zerar Planner 2027?',
        message: 'Isto apaga metas, plano de ação, tarefas, hábitos, humores, vision board e capas deste aparelho. Não dá para desfazer. Exporte um backup antes se quiser guardar.',
        cancelLabel: 'Cancelar',
        secondaryLabel: 'Baixar backup agora',
        onSecondary: function () { exportBackup(); },
        confirmLabel: 'Zerar tudo',
        onConfirm: function () {
          state = Sto.createDefaultState();
          persist(true);
          showToast('Planner reiniciado.');
        }
      });
    }
  });

  // Event delegation para inputs/checkboxes/selects/files
  document.addEventListener('change', function (ev) {
    var target = ev.target.closest('[data-action]');
    if (!target) return;
    var action = target.getAttribute('data-action');

    if (action === 'pick-date') {
      if (Sec.DATE_RE.test(target.value)) {
        ui.selectedDate = target.value;
        render();
      }
      return;
    }

    if (action === 'pick-week') {
      ui.activeWeekId = target.value;
      render();
      return;
    }

    if (action === 'pick-metrics-month') {
      ui.metricsMonth = Number(target.value) || 0;
      ui.wheelSelected = null;
      render();
      return;
    }

    if (action === 'pick-geral-weeks-month') {
      ui.geralWeeksMonth = Math.max(0, Math.min(11, Number(target.value) || 0));
      render();
      return;
    }

    if (action === 'move-dump-item') {
      var fromScope = target.getAttribute('data-from-scope') || 'dump';
      var fromKey = target.getAttribute('data-from-key');
      var mItemId = target.getAttribute('data-id');
      var destSpec = String(target.value || '');
      var sepIdx = destSpec.indexOf(':');
      if (sepIdx <= 0) return;
      var dstScope = destSpec.slice(0, sepIdx);
      var dstKey = destSpec.slice(sepIdx + 1);
      if ((dstScope !== 'dump' && dstScope !== 'weekly' && dstScope !== 'daily') || !dstKey) return;
      var srcDumpArr = getTaskArray(fromScope, fromKey);
      var dstTargetArr = getTaskArray(dstScope, dstKey);
      if (srcDumpArr && dstTargetArr) {
        var fIdx = srcDumpArr.findIndex(function (x) { return x.id === mItemId; });
        if (fIdx >= 0) {
          var mvItem = srcDumpArr.splice(fIdx, 1)[0];
          dstTargetArr.push({
            id: Sec.makeSafeId('t'),
            text: mvItem.text,
            done: (dstScope === 'weekly' || dstScope === 'daily') ? Boolean(mvItem.done) : false
          });
          persist(true);
          var destLabel = dstScope === 'dump'
            ? (dstKey === 'geral' ? 'Despejo' : Cal.MONTHS[Number(dstKey)].name)
            : (dstScope === 'daily' ? Cal.formatShortBr(dstKey) : ('Semana ' + dstKey.replace(/^w-/, '')));
          showToast('Enviado para ' + destLabel + '!');
        }
      }
      return;
    }

    if (action === 'move-dump-to-week') {
      var fromM = target.getAttribute('data-month');
      var dId = target.getAttribute('data-id');
      var toWeek = target.value;
      if (!toWeek) return;
      var srcArr = getTaskArray('dump', fromM);
      var dstArr = getTaskArray('weekly', toWeek);
      if (srcArr && dstArr) {
        var idx = srcArr.findIndex(function (x) { return x.id === dId; });
        if (idx >= 0) {
          var moved = srcArr.splice(idx, 1)[0];
          dstArr.push({ id: Sec.makeSafeId('t'), text: moved.text, done: false });
          persist(true);
        }
      }
      return;
    }

    if (action === 'toggle-task') {
      var arr = getTaskArray(target.getAttribute('data-scope'), target.getAttribute('data-key'));
      var tid = target.getAttribute('data-id');
      var item = arr && arr.find(function (x) { return x.id === tid; });
      if (item) { item.done = Boolean(target.checked); persist(true); }
      return;
    }

    if (action === 'toggle-goal-done') {
      var gid = target.getAttribute('data-id');
      var g = state.goals.find(function (x) { return x.id === gid; });
      if (g) { g.done = Boolean(target.checked); persist(true); }
      return;
    }

    if (action === 'toggle-habit-log') {
      var hid = target.getAttribute('data-habit');
      var diso = target.getAttribute('data-date');
      if (!Sec.DATE_RE.test(diso) && !/^2026-12-(2[89]|3[01])$/.test(diso)) return;
      if (!state.habitLogs[hid]) state.habitLogs[hid] = {};
      if (target.checked) state.habitLogs[hid][diso] = true;
      else delete state.habitLogs[hid][diso];
      document.querySelectorAll('[data-action="toggle-habit-log"][data-habit="' + hid + '"][data-date="' + diso + '"]').forEach(function (el) {
        el.checked = target.checked;
        var pill = el.closest('.quick-check-pill');
        if (pill) pill.classList.toggle('checked', target.checked);
      });
      persist(false);
      return;
    }

    if (action === 'toggle-rest-log') {
      var rid = target.getAttribute('data-rest');
      var rdate = target.getAttribute('data-date');
      if (!Sec.DATE_RE.test(rdate)) return;
      if (!state.restLogs[rid]) state.restLogs[rid] = {};
      if (target.checked) state.restLogs[rid][rdate] = true;
      else delete state.restLogs[rid][rdate];
      document.querySelectorAll('[data-action="toggle-rest-log"][data-rest="' + rid + '"][data-date="' + rdate + '"]').forEach(function (el) {
        el.checked = target.checked;
        var pill = el.closest('.quick-check-pill');
        if (pill) pill.classList.toggle('checked', target.checked);
      });
      persist(false);
      return;
    }

    if (action === 'toggle-mood') {
      var tmDate = target.getAttribute('data-date');
      var tmVal = target.getAttribute('data-mood');
      if (!Sec.DATE_RE.test(tmDate) || !tmVal) return;
      var mList = Sto.getMoodList(state, tmDate).slice();
      var mPos = mList.indexOf(tmVal);
      if (target.checked && mPos < 0) mList.push(tmVal);
      else if (!target.checked && mPos >= 0) mList.splice(mPos, 1);
      state.moods[tmDate] = mList;
      persist(false);
      return;
    }

    if (action === 'toggle-wish') {
      var wid = target.getAttribute('data-id');
      var w = state.wishlist.find(function (x) { return x.id === wid; });
      if (w) { w.done = Boolean(target.checked); persist(true); }
      return;
    }

    if (action === 'edit-goal') {
      var eg = state.goals.find(function (x) { return x.id === target.getAttribute('data-id'); });
      var ef = target.getAttribute('data-field');
      if (eg && (ef === 'area' || ef === 'title' || ef === 'celebration')) {
        eg[ef] = Sec.cleanText(target.value, 400);
        persist(false);
      }
      return;
    }

    if (action === 'edit-project') {
      var pr = state.projects.find(function (x) { return x.id === target.getAttribute('data-id'); });
      var pf = target.getAttribute('data-field');
      if (pr && (pf === 'title' || pf === 'status' || pf === 'note')) {
        pr[pf] = Sec.cleanText(target.value, 800);
        persist(false);
      }
      return;
    }

    if (action === 'edit-cal-event') {
      var cevId = target.getAttribute('data-id');
      var cevField = target.getAttribute('data-field');
      var cevObj = (state.calendarEvents || []).find(function (e) { return e.id === cevId; });
      if (cevObj) {
        if (cevField === 'categoryId' && Sec.isSafeId(target.value)) {
          cevObj.categoryId = target.value;
          persist(false);
        } else if (cevField === 'date' && Sec.DATE_RE.test(target.value)) {
          cevObj.date = target.value;
          if (!cevObj.endDate || cevObj.endDate < cevObj.date) cevObj.endDate = cevObj.date;
          state.calendarEvents.sort(function (a, b) { return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0); });
          persist(false);
          renderCalendarEventsDialog();
        } else if (cevField === 'endDate') {
          cevObj.endDate = (Sec.DATE_RE.test(target.value) && target.value >= cevObj.date) ? target.value : cevObj.date;
          persist(false);
        }
      }
      return;
    }

    if (action === 'edit-reading') {
      var rd = state.readings.find(function (x) { return x.id === target.getAttribute('data-id'); });
      var rf = target.getAttribute('data-field');
      if (rd && (rf === 'title' || rf === 'author' || rf === 'status' || rf === 'note')) {
        rd[rf] = Sec.cleanText(target.value, 600);
        persist(false);
      }
      return;
    }

    if (action === 'edit-vb') {
      var vbSel = state.visionBoard.find(function (v) { return v.id === target.getAttribute('data-id'); });
      var vbf = target.getAttribute('data-field');
      if (vbSel && vbf === 'frame' && ['polaroid', 'recorte', 'fita', 'nota'].indexOf(target.value) >= 0) {
        vbSel.frame = target.value;
        persist(true);
      }
      return;
    }

    if (action === 'edit-vb-range') {
      persist(true);
      return;
    }

    if (action === 'replace-vb-image') {
      var rvb = state.visionBoard.find(function (v) { return v.id === target.getAttribute('data-id'); });
      var rfile = target.files && target.files[0];
      if (!rvb || !rfile) return;
      readAndCompressImage(rfile, 800, function (err, dataUrl) {
        if (err) return showToast(err.message);
        rvb.imageDataUrl = dataUrl;
        persist(true);
        showToast('Imagem do recorte atualizada!');
      });
      return;
    }

    if (action === 'upload-main-cover') {
      var f = target.files && target.files[0];
      readAndCompressImage(f, 1000, function (err, dataUrl) {
        if (err) return showToast(err.message);
        state.coverImageDataUrl = dataUrl;
        persist(true);
        showToast('Imagem da capa principal atualizada!');
      });
      return;
    }

    if (action === 'upload-month-cover') {
      var mIdx = target.getAttribute('data-month');
      var mf = target.files && target.files[0];
      readAndCompressImage(mf, 900, function (err, dataUrl) {
        if (err) return showToast(err.message);
        if (!state.monthCovers[mIdx]) state.monthCovers[mIdx] = { imageDataUrl: '', quote: '', focus: '' };
        state.monthCovers[mIdx].imageDataUrl = dataUrl;
        persist(true);
        showToast('Capa do mês atualizada!');
      });
      return;
    }

    if (action === 'upload-bio-pdf') {
      var pdfFile = target.files && target.files[0];
      if (!pdfFile) return;
      if (pdfFile.size > Sec.MAX_BACKUP_BYTES) return showToast('PDF muito grande (máx. 8 MB).');
      if (!state.bioimpedanceEntries) state.bioimpedanceEntries = [];
      state.bioimpedanceEntries.unshift({
        id: Sec.makeSafeId('bio'),
        date: ui.selectedDate || Cal.getDefaultPlannerDate(),
        sourceName: Sec.cleanText(pdfFile.name, 120) || 'bioimpedancia.pdf',
        sourceKind: 'pdf',
        previewDataUrl: '',
        weightKg: '',
        bodyFatPct: '',
        muscleMassKg: '',
        visceralFat: '',
        notes: ''
      });
      persist(true);
      showToast('PDF anexado! A leitura automática será calibrada com o exemplo.');
      return;
    }

    if (action === 'upload-bio-photo') {
      var bioImgFile = target.files && target.files[0];
      if (!bioImgFile) return;
      readAndCompressImage(bioImgFile, 900, function (err, dataUrl) {
        if (err) return showToast(err.message);
        if (!state.bioimpedanceEntries) state.bioimpedanceEntries = [];
        state.bioimpedanceEntries.unshift({
          id: Sec.makeSafeId('bio'),
          date: ui.selectedDate || Cal.getDefaultPlannerDate(),
          sourceName: Sec.cleanText(bioImgFile.name, 120) || 'bioimpedancia.jpg',
          sourceKind: 'image',
          previewDataUrl: dataUrl,
          weightKg: '',
          bodyFatPct: '',
          muscleMassKg: '',
          visceralFat: '',
          notes: ''
        });
        persist(true);
        showToast('Foto anexada! A análise automática será calibrada com o exemplo.');
      });
      return;
    }

    if (action === 'import-backup') {
      var bf = target.files && target.files[0];
      if (!bf) return;
      if (bf.size > Sec.MAX_BACKUP_BYTES) return showToast('Arquivo maior que 8 MB.');
      var r = new FileReader();
      r.onload = function () {
        try {
          state = Sto.parseBackupJson(String(r.result || ''));
          persist(true);
          showToast('Backup restaurado com sucesso!');
        } catch (err) {
          showToast(err.message || 'Backup inválido.');
        }
      };
      r.readAsText(bf, 'UTF-8');
    }
  });

  // Edição ao vivo em campos de texto sem perder foco
  document.addEventListener('input', function (ev) {
    var target = ev.target.closest('[data-action]');
    if (!target) return;
    var action = target.getAttribute('data-action');

    if (action === 'edit-task') {
      var arr = getTaskArray(target.getAttribute('data-scope'), target.getAttribute('data-key'));
      var item = arr && arr.find(function (x) { return x.id === target.getAttribute('data-id'); });
      if (item) { item.text = Sec.cleanText(target.value, 300); persist(false); }
      return;
    }

    if (action === 'edit-daily-note') {
      var d = target.getAttribute('data-date');
      var f = target.getAttribute('data-field');
      if (!Sec.DATE_RE.test(d)) return;
      if (!state.dailyNotes[d]) state.dailyNotes[d] = { goodThing: '', notes: '', moodNote: '' };
      if (f === 'goodThing' || f === 'notes' || f === 'moodNote') {
        state.dailyNotes[d][f] = Sec.cleanText(target.value, 1500);
        persist(false);
      }
      return;
    }

    if (action === 'edit-goal') {
      var g = state.goals.find(function (x) { return x.id === target.getAttribute('data-id'); });
      var gf = target.getAttribute('data-field');
      if (g && (gf === 'title' || gf === 'celebration')) {
        g[gf] = Sec.cleanText(target.value, 400);
        persist(false);
      }
      return;
    }

    if (action === 'edit-action-plan') {
      var gid = target.getAttribute('data-id');
      var af = target.getAttribute('data-field');
      if (!state.actionPlans[gid]) state.actionPlans[gid] = {};
      if (['deadline', 'whyItMatters', 'attentionPoints', 'strategiesResources', 'offPlan'].indexOf(af) >= 0) {
        state.actionPlans[gid][af] = Sec.cleanText(target.value, 1000);
        persist(false);
      }
      return;
    }

    if (action === 'edit-weekly-note') {
      var wk = target.getAttribute('data-week');
      if (Sec.isSafeId(wk)) { state.weeklyNotes[wk] = Sec.cleanText(target.value, 1500); persist(false); }
      return;
    }

    if (action === 'edit-habit') {
      var h = state.habits.find(function (x) { return x.id === target.getAttribute('data-id'); });
      var hf = target.getAttribute('data-field');
      if (h && ['name', 'frequency', 'trigger', 'reward', 'minViable'].indexOf(hf) >= 0) {
        h[hf] = hf === 'frequency' ? Math.max(1, Math.min(7, Number(target.value) || 7)) : Sec.cleanText(target.value, 120);
        persist(false);
      }
      return;
    }

    if (action === 'edit-rest-type') {
      var rt = state.restTypes.find(function (x) { return x.id === target.getAttribute('data-id'); });
      if (rt) { rt.name = Sec.cleanText(target.value, 100); persist(false); }
      return;
    }

    if (action === 'edit-month-cover') {
      var mcIdx = target.getAttribute('data-month');
      var mcf = target.getAttribute('data-field');
      if (!state.monthCovers[mcIdx]) state.monthCovers[mcIdx] = { imageDataUrl: '', quote: '', focus: '' };
      if (mcf === 'quote' || mcf === 'focus') {
        state.monthCovers[mcIdx][mcf] = Sec.cleanText(target.value, 300);
        persist(false);
      }
      return;
    }

    if (action === 'edit-month-reflection') {
      var mIdx = target.getAttribute('data-month');
      var rf = target.getAttribute('data-field');
      if (!state.monthReflections[mIdx]) state.monthReflections[mIdx] = {};
      if (rf === 'learned' || rf === 'highlight' || rf === 'habitsNote') {
        state.monthReflections[mIdx][rf] = Sec.cleanText(target.value, rf === 'habitsNote' ? 1500 : 1000);
        persist(false);
      }
      return;
    }

    if (action === 'edit-vb') {
      var vbEdit = state.visionBoard.find(function (v) { return v.id === target.getAttribute('data-id'); });
      var vef = target.getAttribute('data-field');
      if (vbEdit && (vef === 'title' || vef === 'note')) {
        vbEdit[vef] = Sec.cleanText(target.value, vef === 'title' ? 120 : 400);
        var cardNode = document.querySelector('.vb-cutout[data-vb-id="' + vbEdit.id + '"]');
        if (cardNode) {
          var cap = cardNode.querySelector('.vb-cutout-caption');
          if (cap) {
            cap.innerHTML = (vbEdit.title ? '<strong>' + Sec.escapeHtml(vbEdit.title) + '</strong>' : '') +
                            (vbEdit.note ? '<small>' + Sec.escapeHtml(vbEdit.note) + '</small>' : '');
          }
        }
        persist(false);
      }
      return;
    }

    if (action === 'edit-vb-range') {
      var vbR = state.visionBoard.find(function (v) { return v.id === target.getAttribute('data-id'); });
      var vrf = target.getAttribute('data-field');
      if (vbR && (vrf === 'w' || vrf === 'rot')) {
        vbR[vrf] = vrf === 'w'
          ? Math.max(120, Math.min(440, Number(target.value) || 210))
          : Math.max(-30, Math.min(30, Number(target.value) || 0));
        var node = document.querySelector('.vb-cutout[data-vb-id="' + vbR.id + '"]');
        if (node) {
          node.style.width = vbR.w + 'px';
          node.style.transform = 'rotate(' + vbR.rot + 'deg)';
        }
        persist(false);
      }
      return;
    }

    if (action === 'edit-project' || action === 'edit-reading' || action === 'edit-wish') {
      var col = action === 'edit-project' ? state.projects : (action === 'edit-reading' ? state.readings : state.wishlist);
      var obj = col.find(function (x) { return x.id === target.getAttribute('data-id'); });
      var fld = target.getAttribute('data-field');
      if (obj && fld && fld !== '__proto__' && fld !== 'constructor') {
        obj[fld] = Sec.cleanText(target.value, 800);
        persist(false);
      }
      return;
    }

    if (action === 'edit-custom-notes') {
      var cid = target.getAttribute('data-id');
      if (!state.customPages[cid]) state.customPages[cid] = { notes: '', tasks: [] };
      state.customPages[cid].notes = Sec.cleanText(target.value, 4000);
      persist(false);
      return;
    }

    if (action === 'edit-daily-tracker') {
      var etId = target.getAttribute('data-id');
      var etField = target.getAttribute('data-field');
      var etObj = (state.dailyTrackers || []).find(function (t) { return t.id === etId; });
      if (etObj && (etField === 'emoji' || etField === 'label')) {
        var cleaned = Sec.cleanText(target.value, etField === 'emoji' ? 16 : 60);
        if (cleaned) {
          etObj[etField] = cleaned;
          persist(false);
        }
      }
      return;
    }

    if (action === 'edit-cal-event') {
      var cevInId = target.getAttribute('data-id');
      var cevInField = target.getAttribute('data-field');
      var cevInObj = (state.calendarEvents || []).find(function (e) { return e.id === cevInId; });
      if (cevInObj && cevInField === 'title') {
        cevInObj.title = Sec.cleanText(target.value, 120);
        persist(false);
      }
      return;
    }

    if (action === 'edit-habits-intention') {
      state.habitsIntention = Sec.cleanText(target.value, 2000);
      persist(false);
      return;
    }

    if (action === 'edit-cal-category') {
      var ccId = target.getAttribute('data-id');
      var ccField = target.getAttribute('data-field');
      var ccObj = (state.calendarCategories || []).find(function (c) { return c.id === ccId; });
      if (ccObj && (ccField === 'emoji' || ccField === 'label')) {
        var ccVal = Sec.cleanText(target.value, ccField === 'emoji' ? 16 : 60);
        if (ccVal) {
          ccObj[ccField] = ccVal;
          persist(false);
        }
      }
      return;
    }

    if (action === 'edit-bio-entry') {
      var beId = target.getAttribute('data-id');
      var beField = target.getAttribute('data-field');
      var beObj = (state.bioimpedanceEntries || []).find(function (b) { return b.id === beId; });
      if (beObj && ['weightKg', 'bodyFatPct', 'muscleMassKg', 'visceralFat', 'notes'].indexOf(beField) >= 0) {
        beObj[beField] = Sec.cleanText(target.value, beField === 'notes' ? 400 : 20);
        persist(false);
      }
      return;
    }

    if (action === 'edit-profile') {
      var pf = target.getAttribute('data-field');
      if (pf === 'ownerName' || pf === 'coverTitle' || pf === 'coverSubtitle') {
        state[pf] = Sec.cleanText(target.value, 140);
        persist(false);
      }
    }
  });

  // Submissão de formulários
  document.addEventListener('submit', function (ev) {
    var form = ev.target.closest('[data-action]');
    if (!form) return;
    ev.preventDefault();
    var action = form.getAttribute('data-action');

    if (action === 'add-task') {
      var arr = getTaskArray(form.getAttribute('data-scope'), form.getAttribute('data-key'));
      var txt = Sec.cleanText(form.elements.text && form.elements.text.value, 300);
      if (arr && txt) {
        arr.push({ id: Sec.makeSafeId('t'), text: txt, done: false });
        persist(true);
      }
      return;
    }

    if (action === 'add-habit') {
      var hname = Sec.cleanText(form.elements.name && form.elements.name.value, 100);
      if (!hname) return;
      var checkedDays = [];
      form.querySelectorAll('input[name="days"]:checked').forEach(function (cb) {
        var n = Number(cb.value);
        if (Number.isInteger(n) && n >= 0 && n <= 6 && checkedDays.indexOf(n) < 0) checkedDays.push(n);
      });
      checkedDays.sort(function (a, b) { return a - b; });
      state.habits.push({
        id: Sec.makeSafeId('hab'),
        name: hname,
        frequency: checkedDays.length ? checkedDays.length : 7,
        trigger: Sec.cleanText(form.elements.trigger && form.elements.trigger.value, 120),
        reward: '',
        minViable: Sec.cleanText(form.elements.minViable && form.elements.minViable.value, 120),
        days: checkedDays
      });
      persist(true);
      return;
    }

    if (action === 'add-rest-type') {
      var rname = Sec.cleanText(form.elements.name && form.elements.name.value, 100);
      if (!rname) return;
      state.restTypes.push({ id: Sec.makeSafeId('rest'), name: rname });
      persist(true);
      return;
    }

    if (action === 'add-vb') {
      var vtitle = Sec.cleanText(form.elements.title && form.elements.title.value, 120);
      var vcat = Sec.cleanText(form.elements.category && form.elements.category.value, 40) || 'Sonhos';
      var vnote = Sec.cleanText(form.elements.note && form.elements.note.value, 400);
      var vframe = form.elements.frame && form.elements.frame.value;
      var vfiles = form.elements.image && form.elements.image.files ? Array.prototype.slice.call(form.elements.image.files) : [];
      if (!vtitle && !vnote && vfiles.length === 0) return showToast('Escolha uma imagem ou escreva um título/frase.');

      function pushVbItem(dataUrl, offset) {
        var idx = state.visionBoard.length;
        var maxZ = state.visionBoard.reduce(function (m, it) { return Math.max(m, Number(it.z) || 1); }, 0);
        var frame = ['polaroid', 'recorte', 'fita', 'nota'].indexOf(vframe) >= 0 ? vframe : (dataUrl ? 'polaroid' : 'nota');
        var isNarrow = typeof window !== 'undefined' && window.innerWidth < 640;
        var item = {
          id: Sec.makeSafeId('vb'),
          title: vtitle,
          category: vcat,
          note: vnote,
          imageDataUrl: dataUrl || '',
          x: isNarrow ? ((idx + offset) % 2) * 32 + 4 : ((idx + offset) % 4) * 21 + 4,
          y: (Math.floor((idx + offset) / (isNarrow ? 2 : 4)) % 3) * 26 + 5,
          w: isNarrow ? 155 : 210,
          rot: (idx % 2 === 0 ? -2 : 2),
          z: maxZ + 1,
          frame: frame
        };
        state.visionBoard.push(item);
        ui.selectedVbId = item.id;
      }

      if (vfiles.length > 0) {
        var pending = vfiles.slice(0, 10);
        var doneCount = 0;
        pending.forEach(function (file, i) {
          readAndCompressImage(file, 800, function (err, dataUrl) {
            if (err) showToast(err.message);
            else pushVbItem(dataUrl, i);
            doneCount++;
            if (doneCount === pending.length) persist(true);
          });
        });
      } else {
        pushVbItem('', 0);
        persist(true);
      }
      return;
    }

    if (action === 'add-project') {
      var pt = Sec.cleanText(form.elements.title && form.elements.title.value, 140);
      if (!pt) return;
      state.projects.push({ id: Sec.makeSafeId('proj'), title: pt, status: 'Planejando', note: '', tasks: [] });
      persist(true);
      return;
    }

    if (action === 'add-reading') {
      var rt = Sec.cleanText(form.elements.title && form.elements.title.value, 160);
      if (!rt) return;
      state.readings.push({
        id: Sec.makeSafeId('read'),
        title: rt,
        author: Sec.cleanText(form.elements.author && form.elements.author.value, 100),
        status: 'Quero ler',
        note: ''
      });
      persist(true);
      return;
    }

    if (action === 'add-wish') {
      var wt = Sec.cleanText(form.elements.title && form.elements.title.value, 160);
      if (!wt) return;
      state.wishlist.push({
        id: Sec.makeSafeId('wish'),
        title: wt,
        category: Sec.cleanText(form.elements.category && form.elements.category.value, 40) || 'Mimo',
        priority: 'Média',
        note: '',
        done: false
      });
      persist(true);
      return;
    }

    if (action === 'add-daily-tracker') {
      var newEmoji = Sec.cleanText(form.elements.emoji && form.elements.emoji.value, 16) || '✨';
      var newLabel = Sec.cleanText(form.elements.label && form.elements.label.value, 60);
      if (!newLabel) return;
      if (!state.dailyTrackers) state.dailyTrackers = [];
      if (state.dailyTrackers.length >= 30) return showToast('Limite de 30 botões atingido.');
      state.dailyTrackers.push({
        id: Sec.makeSafeId('dt'),
        emoji: newEmoji,
        label: newLabel
      });
      trackerEditorUndo = null;
      trackerEditorTargetId = 'new';
      persist(false);
      renderTrackerEditor();
      var newLblAfter = document.querySelector('#trackerEditorBody form [name="label"]');
      if (newLblAfter) newLblAfter.focus();
      return;
    }

    if (action === 'add-cal-event') {
      var evCat = form.elements.categoryId && form.elements.categoryId.value;
      var evDate = form.elements.date && form.elements.date.value;
      var evEnd = form.elements.endDate && form.elements.endDate.value;
      var evTitle = Sec.cleanText(form.elements.title && form.elements.title.value, 120);
      if (!Sec.DATE_RE.test(evDate)) return;
      if (!Sec.DATE_RE.test(evEnd) || evEnd < evDate) evEnd = evDate;
      if (!state.calendarEvents) state.calendarEvents = [];
      state.calendarEvents.push({
        id: Sec.makeSafeId('cev'),
        date: evDate,
        endDate: evEnd,
        categoryId: Sec.isSafeId(evCat) ? evCat : 'cat_ferias',
        title: evTitle
      });
      state.calendarEvents.sort(function (a, b) { return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0); });
      calDialogUndo = null;
      persist(false);
      renderCalendarEventsDialog();
      return;
    }

    if (action === 'add-cal-category') {
      var cEm = Sec.cleanText(form.elements.emoji && form.elements.emoji.value, 16) || '📌';
      var cLb = Sec.cleanText(form.elements.label && form.elements.label.value, 60);
      if (!cLb) return;
      if (!state.calendarCategories) state.calendarCategories = [];
      state.calendarCategories.push({
        id: Sec.makeSafeId('cat'),
        emoji: cEm,
        label: cLb
      });
      calDialogUndo = null;
      calEmojiTargetId = 'new';
      persist(false);
      renderCalendarEventsDialog();
      return;
    }

    if (action === 'add-custom-menu') {
      var label = Sec.cleanText(form.elements.label && form.elements.label.value, 40);
      var icon = Sec.cleanText(form.elements.icon && form.elements.icon.value, 8) || '🌷';
      if (!label) return;
      var cid = Sec.makeSafeId('tab');
      state.menuItems.splice(Math.max(1, state.menuItems.length - 1), 0, {
        id: cid, label: label, icon: icon, visible: true, locked: false, custom: true
      });
      state.customPages[cid] = { notes: '', tasks: [] };
      persist(true);
      showToast('Aba "' + label + '" adicionada ao menu!');
    }
  });

  // Arrastar e soltar botões do Despejo <-> Semanas (Planejamento Mensal)
  document.addEventListener('dragstart', function (ev) {
    var el = ev.target.closest('[data-drag-scope]');
    if (!el) return;
    dragTaskData = {
      scope: el.getAttribute('data-drag-scope'),
      key: el.getAttribute('data-drag-key'),
      id: el.getAttribute('data-drag-id')
    };
    if (ev.dataTransfer) {
      ev.dataTransfer.effectAllowed = 'move';
      ev.dataTransfer.setData('text/plain', dragTaskData.id || '');
    }
  });

  document.addEventListener('dragover', function (ev) {
    var zone = ev.target.closest('[data-drop-zone]');
    if (!zone || !dragTaskData) return;
    ev.preventDefault();
    zone.classList.add('drag-over');
  });

  document.addEventListener('dragleave', function (ev) {
    var zone = ev.target.closest('[data-drop-zone]');
    if (zone && !zone.contains(ev.relatedTarget)) zone.classList.remove('drag-over');
  });

  document.addEventListener('drop', function (ev) {
    var zone = ev.target.closest('[data-drop-zone]');
    if (!zone || !dragTaskData) return;
    ev.preventDefault();
    zone.classList.remove('drag-over');
    var dstScope = zone.getAttribute('data-drop-zone');
    var dstKey = zone.getAttribute('data-drop-key');
    if (dragTaskData.scope === dstScope && String(dragTaskData.key) === String(dstKey)) {
      dragTaskData = null;
      return;
    }
    var srcArr = getTaskArray(dragTaskData.scope, dragTaskData.key);
    var dstArr = getTaskArray(dstScope, dstKey);
    if (srcArr && dstArr) {
      var idx = srcArr.findIndex(function (x) { return x.id === dragTaskData.id; });
      if (idx >= 0) {
        var moved = srcArr.splice(idx, 1)[0];
        dstArr.push({ id: Sec.makeSafeId('t'), text: moved.text, done: (dstScope === 'weekly' || dstScope === 'daily') ? Boolean(moved.done) : false });
        persist(true);
        if (dstScope === 'dump') {
          var dName = dstKey === 'geral' ? 'Despejo' : Cal.MONTHS[Number(dstKey)].name;
          showToast('Enviado para ' + dName + '!');
        }
      }
    }
    dragTaskData = null;
  });

  document.addEventListener('dragend', function () {
    dragTaskData = null;
    document.querySelectorAll('.drag-over').forEach(function (el) { el.classList.remove('drag-over'); });
  });

  // Arrastar e soltar livremente recortes no Vision Board
  document.addEventListener('pointerdown', function (ev) {
    var cutout = ev.target.closest('.vb-cutout');
    var canvas = document.getElementById('vbCanvas');
    if (!cutout || !canvas) return;
    var vbId = cutout.getAttribute('data-vb-id');
    var item = state.visionBoard.find(function (v) { return v.id === vbId; });
    if (!item) return;
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    vbDrag = {
      id: vbId,
      node: cutout,
      rect: rect,
      startX: ev.clientX,
      startY: ev.clientY,
      origX: Number(item.x) || 0,
      origY: Number(item.y) || 0,
      moved: false
    };
    ui.selectedVbId = vbId;
  });

  document.addEventListener('pointermove', function (ev) {
    if (!vbDrag) return;
    var dx = ev.clientX - vbDrag.startX;
    var dy = ev.clientY - vbDrag.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) vbDrag.moved = true;
    if (!vbDrag.moved) return;
    var nx = Math.max(0, Math.min(88, vbDrag.origX + (dx / vbDrag.rect.width) * 100));
    var ny = Math.max(0, Math.min(86, vbDrag.origY + (dy / vbDrag.rect.height) * 100));
    vbDrag.node.style.left = nx.toFixed(2) + '%';
    vbDrag.node.style.top = ny.toFixed(2) + '%';
    var item = state.visionBoard.find(function (v) { return v.id === vbDrag.id; });
    if (item) { item.x = Number(nx.toFixed(2)); item.y = Number(ny.toFixed(2)); }
  });

  document.addEventListener('pointerup', function () {
    if (!vbDrag) return;
    var didMove = vbDrag.moved;
    vbDrag = null;
    if (didMove) persist(true);
  });

  // Swipe touch para efeito carrossel nos meses
  document.addEventListener('touchstart', function (ev) {
    if (ui.mode === 'month' && ev.touches.length === 1) touchStartX = ev.touches[0].clientX;
  }, { passive: true });

  document.addEventListener('touchend', function (ev) {
    if (ui.mode !== 'month' || touchStartX === null || ev.changedTouches.length !== 1) {
      touchStartX = null;
      return;
    }
    var dx = ev.changedTouches[0].clientX - touchStartX;
    touchStartX = null;
    if (Math.abs(dx) < 60) return;
    var m = Cal.MONTHS[ui.activeMonth];
    var total = 5 + MonthV.buildDayChunks(m, state.daysPerPage).length;
    if (dx < 0 && ui.monthPage < total - 1) {
      ui.turnDir = 'next';
      ui.monthPage++;
      render();
    } else if (dx > 0 && ui.monthPage > 0) {
      ui.turnDir = 'prev';
      ui.monthPage--;
      render();
    }
  }, { passive: true });

  // Drawer mobile e instalação PWA
  document.getElementById('mobileMenuBtn').addEventListener('click', function () {
    document.getElementById('sidebarMenu').classList.add('open');
    document.getElementById('appBackdrop').classList.add('open');
  });
  document.getElementById('closeMenuBtn').addEventListener('click', closeDrawer);
  document.getElementById('appBackdrop').addEventListener('click', closeDrawer);

  var installModalPrevFocus = null;

  function openInstallModal() {
    var modal = document.getElementById('installModal');
    var stepsEl = document.getElementById('installModalSteps');
    var okBtn = document.getElementById('okInstallModalBtn');
    if (!modal || !stepsEl) return;
    installModalPrevFocus = document.activeElement;
    var isIos = /iphone|ipad|ipod/i.test(navigator.userAgent || '');
    stepsEl.innerHTML = isIos
      ? '<li>Toque no ícone <strong>Compartilhar</strong> (quadrado com seta para cima) no Safari.</li>' +
        '<li>Role e toque em <strong>Adicionar à Tela de Início</strong>.</li>' +
        '<li>Toque em <strong>Adicionar</strong> para abrir como aplicativo.</li>'
      : '<li>Abra o menu do navegador (<strong>⋮</strong> ou ícone de instalar na barra de endereço).</li>' +
        '<li>Toque em <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.</li>';
    if (typeof modal.showModal === 'function') {
      if (!modal.open) modal.showModal();
    } else {
      modal.setAttribute('open', '');
    }
    if (okBtn) okBtn.focus();
  }

  function closeInstallModal() {
    var modal = document.getElementById('installModal');
    if (modal && modal.open) modal.close();
    var prev = installModalPrevFocus || document.getElementById('installAppSideBtn');
    installModalPrevFocus = null;
    if (prev && typeof prev.focus === 'function' && document.contains(prev)) {
      prev.focus();
    }
  }

  function triggerInstall() {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.finally(function () {
        deferredInstallPrompt = null;
        document.getElementById('installAppSideBtn').hidden = true;
      });
    } else {
      openInstallModal();
    }
  }

  var isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  if (!isStandalone) {
    document.getElementById('installAppSideBtn').hidden = false;
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredInstallPrompt = e;
    document.getElementById('installAppSideBtn').hidden = false;
  });

  window.addEventListener('appinstalled', function () {
    deferredInstallPrompt = null;
    document.getElementById('installAppSideBtn').hidden = true;
    closeInstallModal();
  });

  document.getElementById('installAppSideBtn').addEventListener('click', triggerInstall);
  document.getElementById('closeInstallModalBtn').addEventListener('click', closeInstallModal);
  document.getElementById('okInstallModalBtn').addEventListener('click', closeInstallModal);

  var installDlgEl = document.getElementById('installModal');
  if (installDlgEl) {
    installDlgEl.addEventListener('click', function (ev) {
      if (ev.target === installDlgEl) closeInstallModal();
    });
    installDlgEl.addEventListener('cancel', function (ev) {
      ev.preventDefault();
      closeInstallModal();
    });
  }

  var trackerEditorPrevFocus = null;
  var trackerEditorUndo = null;
  var trackerEditorTargetId = 'new';

  function renderTrackerEditor() {
    var body = document.getElementById('trackerEditorBody');
    if (body) body.innerHTML = Core.renderTrackerEditorBody(state, trackerEditorUndo);
  }

  function openTrackerEditor() {
    var dlg = document.getElementById('trackerEditorDialog');
    if (!dlg) return;
    trackerEditorPrevFocus = document.activeElement;
    trackerEditorUndo = null;
    trackerEditorTargetId = 'new';
    renderTrackerEditor();
    if (typeof dlg.showModal === 'function') {
      if (!dlg.open) dlg.showModal();
    } else {
      dlg.setAttribute('open', '');
    }
    var card = dlg.querySelector('.dialog-card');
    if (card) card.focus();
  }

  function closeTrackerEditor() {
    var dlg = document.getElementById('trackerEditorDialog');
    if (dlg && dlg.open) dlg.close();
    trackerEditorUndo = null;
    trackerEditorTargetId = 'new';
    // Normaliza eventuais campos vazios deixados durante digitação
    (state.dailyTrackers || []).forEach(function (t) {
      t.emoji = Sec.cleanText(t.emoji, 16) || '✨';
      t.label = Sec.cleanText(t.label, 60) || 'Categoria';
    });
    persist(false);
    renderViewport();
    var prev = trackerEditorPrevFocus;
    trackerEditorPrevFocus = null;
    if (prev && typeof prev.focus === 'function' && document.contains(prev)) {
      prev.focus();
    }
  }

  var trackerEditorDlgEl = document.getElementById('trackerEditorDialog');
  if (trackerEditorDlgEl) {
    document.getElementById('closeTrackerEditorBtn').addEventListener('click', closeTrackerEditor);
    document.getElementById('doneTrackerEditorBtn').addEventListener('click', closeTrackerEditor);
    trackerEditorDlgEl.addEventListener('focusin', function (ev) {
      var t = ev.target && ev.target.getAttribute ? ev.target.getAttribute('data-emoji-target') : null;
      if (t) {
        trackerEditorTargetId = t;
        trackerEditorDlgEl.querySelectorAll('.tracker-emoji-input.is-target').forEach(function (el) {
          el.classList.remove('is-target');
        });
        ev.target.classList.add('is-target');
      }
    });
    trackerEditorDlgEl.addEventListener('click', function (ev) {
      if (ev.target === trackerEditorDlgEl) closeTrackerEditor();
    });
    trackerEditorDlgEl.addEventListener('cancel', function (ev) {
      ev.preventDefault();
      closeTrackerEditor();
    });
  }

  var bookmarkStylePrevFocus = null;

  function renderBookmarkStyleDialog() {
    var body = document.getElementById('bookmarkStyleBody');
    if (body && Core.renderBookmarkStyleGallery) {
      body.innerHTML = Core.renderBookmarkStyleGallery(state, ui);
    }
  }

  function openBookmarkStyleDialog() {
    var dlg = document.getElementById('bookmarkStyleDialog');
    if (!dlg) return;
    bookmarkStylePrevFocus = document.activeElement;
    renderBookmarkStyleDialog();
    if (typeof dlg.showModal === 'function') {
      if (!dlg.open) dlg.showModal();
    } else {
      dlg.setAttribute('open', '');
    }
    var card = dlg.querySelector('.dialog-card');
    if (card) card.focus();
  }

  function closeBookmarkStyleDialog() {
    var dlg = document.getElementById('bookmarkStyleDialog');
    if (dlg && dlg.open) dlg.close();
    var prev = bookmarkStylePrevFocus;
    bookmarkStylePrevFocus = null;
    if (prev && typeof prev.focus === 'function' && document.contains(prev)) {
      prev.focus();
    }
  }

  var bookmarkStyleDlgEl = document.getElementById('bookmarkStyleDialog');
  if (bookmarkStyleDlgEl) {
    document.getElementById('closeBookmarkStyleBtn').addEventListener('click', closeBookmarkStyleDialog);
    document.getElementById('doneBookmarkStyleBtn').addEventListener('click', closeBookmarkStyleDialog);
    bookmarkStyleDlgEl.addEventListener('click', function (ev) {
      if (ev.target === bookmarkStyleDlgEl) closeBookmarkStyleDialog();
    });
    bookmarkStyleDlgEl.addEventListener('cancel', function (ev) {
      ev.preventDefault();
      closeBookmarkStyleDialog();
    });
  }

  var calEventsPrevFocus = null;
  var calDialogTab = 'events';
  var calDialogUndo = null;
  var calEmojiTargetId = 'new';
  var calDialogPreset = { monthIndex: null, categoryId: '' };

  function renderCalendarEventsDialog() {
    var body = document.getElementById('calendarEventsBody');
    if (body && Core.renderCalendarEventsDialogBody) {
      var presetM = calDialogPreset && calDialogPreset.monthIndex !== null && calDialogPreset.monthIndex !== undefined
        ? calDialogPreset.monthIndex
        : null;
      var defDate = presetM !== null
        ? Cal.toIso(2027, presetM, 1)
        : (ui.mode === 'month'
          ? Cal.toIso(2027, ui.activeMonth || 0, 1)
          : (ui.selectedDate || Cal.getDefaultPlannerDate()));
      body.innerHTML = Core.renderCalendarEventsDialogBody(state, {
        tab: calDialogTab,
        undo: calDialogUndo,
        defaultDate: defDate,
        defaultCategoryId: (calDialogPreset && calDialogPreset.categoryId) || '',
        monthIndex: presetM
      });
    }
  }

  function openCalendarEventsDialog(opts) {
    var dlg = document.getElementById('calendarEventsDialog');
    if (!dlg) return;
    calEventsPrevFocus = document.activeElement;
    calDialogTab = 'events';
    calDialogUndo = null;
    calEmojiTargetId = 'new';
    calDialogPreset = {
      monthIndex: opts && opts.monthIndex !== null && opts.monthIndex !== undefined ? opts.monthIndex : null,
      categoryId: (opts && opts.categoryId) || ''
    };
    renderCalendarEventsDialog();
    if (typeof dlg.showModal === 'function') {
      if (!dlg.open) dlg.showModal();
    } else {
      dlg.setAttribute('open', '');
    }
    var card = dlg.querySelector('.dialog-card');
    if (card) card.focus();
  }

  function closeCalendarEventsDialog() {
    var dlg = document.getElementById('calendarEventsDialog');
    if (dlg && dlg.open) dlg.close();
    calDialogUndo = null;
    calEmojiTargetId = 'new';
    (state.calendarCategories || []).forEach(function (c) {
      c.emoji = Sec.cleanText(c.emoji, 16) || '📌';
      c.label = Sec.cleanText(c.label, 60) || 'Categoria';
    });
    persist(false);
    renderViewport();
    var prev = calEventsPrevFocus;
    calEventsPrevFocus = null;
    if (prev && typeof prev.focus === 'function' && document.contains(prev)) {
      prev.focus();
    }
  }

  var calEventsDlgEl = document.getElementById('calendarEventsDialog');
  if (calEventsDlgEl) {
    document.getElementById('closeCalendarEventsBtn').addEventListener('click', closeCalendarEventsDialog);
    document.getElementById('doneCalendarEventsBtn').addEventListener('click', closeCalendarEventsDialog);
    calEventsDlgEl.addEventListener('focusin', function (ev) {
      var t = ev.target && ev.target.getAttribute ? ev.target.getAttribute('data-cal-emoji-target') : null;
      if (t) {
        calEmojiTargetId = t;
        calEventsDlgEl.querySelectorAll('.tracker-emoji-input.is-target').forEach(function (el) {
          el.classList.remove('is-target');
        });
        ev.target.classList.add('is-target');
      }
    });
    calEventsDlgEl.addEventListener('click', function (ev) {
      if (ev.target === calEventsDlgEl) closeCalendarEventsDialog();
    });
    calEventsDlgEl.addEventListener('cancel', function (ev) {
      ev.preventDefault();
      closeCalendarEventsDialog();
    });
  }

  var confirmDlgEl = document.getElementById('confirmDialog');
  if (confirmDlgEl) {
    document.getElementById('confirmDialogCancelBtn').addEventListener('click', closeConfirmDialog);
    document.getElementById('confirmDialogCloseBtn').addEventListener('click', closeConfirmDialog);
    document.getElementById('confirmDialogSecondaryBtn').addEventListener('click', function () {
      if (typeof confirmDialogState.onSecondary === 'function') confirmDialogState.onSecondary();
    });
    document.getElementById('confirmDialogConfirmBtn').addEventListener('click', function () {
      var fn = confirmDialogState.onConfirm;
      closeConfirmDialog();
      if (typeof fn === 'function') fn();
    });
    confirmDlgEl.addEventListener('click', function (ev) {
      if (ev.target === confirmDlgEl) closeConfirmDialog();
    });
    confirmDlgEl.addEventListener('cancel', function (ev) {
      ev.preventDefault();
      closeConfirmDialog();
    });
  }

  function fetchRibeiraoWeather() {
    if (typeof fetch !== 'function') return;
    if (Date.now() - (ui.weather.fetchedAt || 0) < 15 * 60 * 1000) return;
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=-21.1704&longitude=-47.8103&current=temperature_2m,relative_humidity_2m&daily=precipitation_probability_max&timezone=America%2FSao_Paulo&forecast_days=1';
    fetch(url).then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
      if (!data || !data.current) return;
      ui.weather = {
        temp: data.current.temperature_2m,
        humidity: data.current.relative_humidity_2m,
        rainChance: data.daily && data.daily.precipitation_probability_max ? data.daily.precipitation_probability_max[0] : null,
        fetchedAt: Date.now()
      };
      var el = document.getElementById('coverWeatherLine');
      if (el) {
        var t = ui.weather.temp != null ? Math.round(ui.weather.temp) + '°C' : '--°C';
        var h = ui.weather.humidity != null ? Math.round(ui.weather.humidity) + '%' : '--%';
        var c = ui.weather.rainChance != null ? Math.round(ui.weather.rainChance) + '%' : '--%';
        el.textContent = '🌤️ Faz ' + t + ' em Ribeirão Preto - SP · Umidade: ' + h + ' · Chuva hoje: ' + c;
      }
    }).catch(function () {});
  }

  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    var coverEdit = ev.target && ev.target.closest ? ev.target.closest('[data-action="pick-main-cover"]') : null;
    if (coverEdit && ev.target === coverEdit) {
      ev.preventDefault();
      var coverIn = document.getElementById('mainCoverFileInput');
      if (coverIn) coverIn.click();
      return;
    }
    var slice = ev.target && ev.target.closest ? ev.target.closest('[data-action="select-wheel-item"]') : null;
    if (!slice || slice.tagName === 'BUTTON') return;
    ev.preventDefault();
    var wKind = slice.getAttribute('data-kind');
    var wKey = slice.getAttribute('data-key');
    if ((wKind === 'group' || wKind === 'emotion') && wKey) {
      if (ui.wheelSelected && ui.wheelSelected.kind === wKind && ui.wheelSelected.key === wKey) {
        ui.wheelSelected = null;
      } else {
        ui.wheelSelected = { kind: wKind, key: wKey };
      }
      render();
    }
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js?v=planner-v51').catch(function () {});
  }

  render();
  fetchRibeiraoWeather();
})();
