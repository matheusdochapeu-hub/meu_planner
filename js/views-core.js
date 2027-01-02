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

  function renderInicio(state, ui) {
    var dateIso = ui.selectedDate || Cal.getDefaultPlannerDate();
    var p = Cal.parseIso(dateIso) || { year: 2027, monthIndex: 0, day: 1 };
    var wkIdx = Cal.getWeekdayMon(p.year, p.monthIndex, p.day);
    var meta = Cal.getDayMeta(dateIso);
    var selectedMoods = Sto.getMoodList(state, dateIso);
    var dayTasks = (state.dailyTasks && state.dailyTasks[dateIso]) || [];
    var dayNote = (state.dailyNotes && state.dailyNotes[dateIso]) || { goodThing: '', notes: '', moodNote: '' };
    var moonCycle = Cal.getMoonCycleStatus(dateIso);
    var moonLineTxt = moonCycle.currentIcon + ' ' + moonCycle.currentName + ' (dia ' + moonCycle.dayOfPhase + ') · ' +
      (moonCycle.daysUntilNext === 0
        ? 'muda hoje!'
        : ('faltam ' + moonCycle.daysUntilNext + (moonCycle.daysUntilNext === 1 ? ' dia' : ' dias') + ' para ' + moonCycle.nextIcon + ' ' + moonCycle.nextName + ' (' + moonCycle.nextDateBr + ')'));

    var moodColumnsHtml = Sto.MOOD_CATEGORIES.map(function (cat) {
      var checks = cat.items.map(function (label) {
        var isChecked = selectedMoods.indexOf(label) >= 0;
        return (
          '<label class="mood-check-item">' +
            '<input class="task-checkbox" type="checkbox" ' + (isChecked ? 'checked' : '') +
              ' data-action="toggle-mood" data-date="' + esc(dateIso) + '" data-mood="' + esc(label) + '">' +
            '<span>' + esc(label) + '</span>' +
          '</label>'
        );
      }).join('');
      return '<div class="mood-col"><h3>' + esc(cat.title) + '</h3>' + checks + '</div>';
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

    var dayHabitsHtml = (state.habits || []).length
      ? (state.habits || []).map(function (h) {
          var checked = Boolean(state.habitLogs && state.habitLogs[h.id] && state.habitLogs[h.id][dateIso]);
          return (
            '<label class="quick-check-pill ' + (checked ? 'checked' : '') + '">' +
              '<input class="task-checkbox" type="checkbox" ' + (checked ? 'checked' : '') +
                ' data-action="toggle-habit-log" data-habit="' + esc(h.id) + '" data-date="' + esc(dateIso) + '">' +
              '<span>' + esc(h.name) + '</span>' +
            '</label>'
          );
        }).join('')
      : '<p class="page-subtitle">Nenhum hábito ainda. Use \'Gerenciar hábitos\' para criar os seus.</p>';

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
        '<section class="cover-hero">' +
          coverImg +
          '<div class="cover-hero-content">' +
            '<div class="cover-hero-top">' +
              '<h1 class="cover-hello">Olá, ' + esc(state.ownerName) + '.</h1>' +
              '<div class="cover-hero-badges">' + dayMetaBadges.join('') + '</div>' +
            '</div>' +
            '<p class="cover-date-line">Hoje é ' + esc(weekdayStr) + ', dia ' + Cal.pad2(p.day) + ' de ' + esc(monthStr) + ' de 2027.</p>' +
            '<div class="cover-info-pills">' +
              '<span class="cover-info-chip" id="coverWeatherLine">🌤️ Faz ' + esc(tempTxt) + ' em Ribeirão Preto - SP · Umidade: ' + esc(humTxt) + ' · Chuva hoje: ' + esc(rainTxt) + '</span>' +
              '<span class="cover-info-chip">' + esc(moonLineTxt) + '</span>' +
            '</div>' +
            '<div class="row-wrap cover-hero-actions">' +
              '<label class="btn btn-sm cover-upload-btn">🖼️ Capa principal<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden data-action="upload-main-cover"></label>' +
              (state.coverImageDataUrl ? '<button type="button" class="btn btn-sm" data-action="clear-main-cover">Remover imagem</button>' : '') +
              '<button type="button" class="btn btn-sm" data-action="open-month" data-month="' + p.monthIndex + '">Abrir ' + esc(Cal.MONTHS[p.monthIndex].name) + ' →</button>' +
            '</div>' +
          '</div>' +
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
            '<label class="field-label" for="dailyMoodNoteInput">Como você está se sentindo hoje? (escreva livremente)</label>' +
            '<textarea id="dailyMoodNoteInput" class="textarea" placeholder="Descreva seus sentimentos, pensamentos ou o porquê de estar se sentindo assim..." data-action="edit-daily-note" data-date="' + esc(dateIso) + '" data-field="moodNote" maxlength="1500">' + esc(dayNote.moodNote || '') + '</textarea>' +
          '</div>' +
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
      return (
        '<div class="metric-month-row">' +
          '<span class="metric-month-code">' + esc(Cal.MONTHS[m.monthIndex].code) + '</span>' +
          '<div class="progress-bar metric-month-bar"><span style="width:' + m.completionPct + '%"></span></div>' +
          '<span class="metric-month-val">' + m.done + '/' + m.totalTasks + ' (' + m.completionPct + '%)</span>' +
        '</div>'
      );
    }).join('');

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
        '<section class="card card-soft">' +
          '<strong style="font-size:13px;color:var(--bordo);display:block;margin-bottom:8px;">Evolução Mês a Mês (2027)</strong>' +
          '<div class="stack" style="gap:6px;">' + monthBars + '</div>' +
        '</section>' +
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
          '<label style="font-size:12px;font-weight:700;color:var(--vinho);">Passo a passo para alcançar (tópicos)</label>' +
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
      var titleDisplay = g.title && g.title.trim() ? g.title : '(Meta #' + (idx + 1) + ' ainda sem título em Metas 2027)';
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

  function renderCalendarioAnual(state, ui) {
    var filter = ui.holidayFilter || 'all';
    var sel = ui.selectedDate || '2027-01-01';
    var selMeta = Cal.getDayMeta(sel);
    var selTasks = (state.dailyTasks && state.dailyTasks[sel]) || [];

    var seasonBadges = Object.keys(Cal.SEASONS_INFO).map(function (k) {
      var s = Cal.SEASONS_INFO[k];
      return '<span class="cal-legend-item" title="' + esc(s.desc) + '"><span class="cal-dot" style="background:' + s.color + ';"></span>' + esc(s.icon) + ' ' + esc(s.name) + '</span>';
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
      for (var e = 0; e < firstWk; e++) cells.push('<div class="cal-day empty"></div>');
      for (var d = 1; d <= m.days; d++) {
        var iso = Cal.toIso(2027, m.index, d);
        var dm = Cal.getDayMeta(iso);
        var shownHolidays = dm.holidays.filter(function (h) { return filter === 'all' || h.scope === filter; });
        var holClass = shownHolidays.length ? (' holiday-' + shownHolidays[0].scope) : '';
        var icons = [];
        if (dm.moon) icons.push(dm.moon.icon);
        if (dm.seasonStart) icons.push(dm.season.icon);
        if (shownHolidays.length) icons.push('🎉');
        var tip = [Cal.formatBr(iso), dm.season.name];
        if (dm.moon) tip.push(dm.moon.label);
        shownHolidays.forEach(function (h) { tip.push(h.name + ' (' + h.desc + ')'); });

        cells.push(
          '<button type="button" class="cal-day' + holClass + (sel === iso ? ' selected' : '') + '" data-action="pick-cal-day" data-date="' + iso + '" title="' + esc(tip.join(' · ')) + '">' +
            '<div class="cal-day-top"><span>' + d + '</span><span class="cal-badges">' + icons.join('') + '</span></div>' +
            '<div class="season-bar" style="background:' + dm.season.color + ';"></div>' +
          '</button>'
        );
      }

      var monthHolidays = [];
      for (var hd = 1; hd <= m.days; hd++) {
        var hiso = Cal.toIso(2027, m.index, hd);
        var hlist = (Cal.HOLIDAYS_2027[hiso] || []).filter(function (h) { return filter === 'all' || h.scope === filter; });
        hlist.forEach(function (h) { monthHolidays.push(Cal.pad2(hd) + '/' + Cal.pad2(m.index + 1) + ' ' + h.name); });
      }

      return (
        '<article class="card" style="padding:12px;">' +
          '<div class="row-wrap" style="justify-content:space-between;margin-bottom:8px;">' +
            '<div>' +
              '<strong style="font-family:var(--font-serif);font-size:21px;color:' + m.color + ';">' + esc(m.name) + '</strong>' +
              '<div style="font-size:11px;color:var(--ink-soft);">' + esc(Cal.getZodiacForMonth(m.index)) + '</div>' +
            '</div>' +
            '<button type="button" class="btn btn-sm" data-action="open-month" data-month="' + m.index + '">Abrir mês →</button>' +
          '</div>' +
          '<div class="cal-grid">' +
            Cal.WEEKDAYS_MON.map(function (w) { return '<div class="cal-head">' + w + '</div>'; }).join('') +
            cells.join('') +
          '</div>' +
          (monthHolidays.length ? '<div style="margin-top:8px;font-size:11.5px;color:var(--ink-soft);">🎉 ' + esc(monthHolidays.join(' · ')) + '</div>' : '') +
        '</article>'
      );
    }).join('');

    return (
      '<div class="stack">' +
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">Calendário Anual 2027</h1>' +
            '<p class="page-subtitle">Feriados, Fases da Lua e Estações do Ano.</p>' +
          '</div>' +
          '<div class="row-wrap">' + filterOpts + '</div>' +
        '</div>' +

        '<section class="card" style="padding:12px 16px;">' +
          '<div class="row-wrap" style="justify-content:space-between;">' +
            '<div>' +
              '<strong>Dia selecionado: ' + esc(Cal.formatBr(sel)) + '</strong>' +
              '<div class="page-subtitle">' + esc(selMeta.season.icon) + ' ' + esc(selMeta.season.name) + ' · ' + esc(selMeta.zodiac.icon) + ' ' + esc(selMeta.zodiac.name) + ' (' + esc(selMeta.season.desc) + ')' +
                (selMeta.moon ? (' · ' + esc(selMeta.moon.icon) + ' ' + esc(selMeta.moon.label)) : '') +
                (selMeta.holidays.length ? (' · 🎉 ' + selMeta.holidays.map(function (h) { return esc(h.name + ' — ' + h.desc); }).join('; ')) : '') +
              '</div>' +
            '</div>' +
            '<button type="button" class="btn btn-sm btn-primary" data-action="go-tab" data-tab="inicio">Editar tarefas deste dia (' + selTasks.length + ')</button>' +
          '</div>' +
        '</section>' +

        '<div class="grid-2">' + monthsGrid + '</div>' +

        '<footer class="cal-legend-bar" aria-label="Legenda do calendário">' +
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

  function renderPlanejamentoAnual(state) {
    var cards = Cal.MONTHS.map(function (m) {
      var list = (state.annualTasks && state.annualTasks[String(m.index)]) || [];
      return (
        '<article class="card">' +
          '<div class="row-wrap" style="justify-content:space-between;">' +
            '<strong style="font-family:var(--font-serif);font-size:22px;color:' + m.color + ';">' + esc(m.name) + '</strong>' +
            '<button type="button" class="btn btn-sm" data-action="open-month" data-month="' + m.index + '">Abrir →</button>' +
          '</div>' +
          '<div class="task-list">' + renderTaskItems(list, 'annual', String(m.index)) + '</div>' +
          '<form class="add-row" data-action="add-task" data-scope="annual" data-key="' + m.index + '">' +
            '<input class="input" name="text" type="text" placeholder="Objetivo de ' + esc(m.name) + '..." maxlength="300" required>' +
            '<button type="submit" class="btn btn-sm btn-primary">+</button>' +
          '</form>' +
        '</article>'
      );
    }).join('');

    return (
      '<div class="stack">' +
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">Planejamento Anual 2027</h1>' +
            '<p class="page-subtitle">Visão dos 12 meses com caixas de seleção para marcos, viagens, projetos e compromissos.</p>' +
          '</div>' +
        '</div>' +
        '<div class="grid-3">' + cards + '</div>' +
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
        ['recorte', 'Recorte (só imagem)'],
        ['fita', 'Com fita washi'],
        ['nota', 'Post-it / Nota']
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
            '<label style="font-size:12px;font-weight:600;display:flex;align-items:center;gap:8px;">Tamanho (' + Number(selectedItem.w || 210) + 'px)<input style="flex:1;accent-color:var(--magenta);" type="range" min="120" max="420" value="' + Number(selectedItem.w || 210) + '" data-action="edit-vb-range" data-id="' + esc(selectedItem.id) + '" data-field="w"></label>' +
            '<label style="font-size:12px;font-weight:600;display:flex;align-items:center;gap:8px;">Inclinação (' + Number(selectedItem.rot || 0) + '°)<input style="flex:1;accent-color:var(--magenta);" type="range" min="-25" max="25" value="' + Number(selectedItem.rot || 0) + '" data-action="edit-vb-range" data-id="' + esc(selectedItem.id) + '" data-field="rot"></label>' +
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
            '<input class="input" name="title" type="text" placeholder="Título / Desejo (opcional se tiver imagem)..." maxlength="120">' +
            '<input class="input" name="category" type="text" placeholder="Categoria (Ex.: Viagens, Casa)" maxlength="40">' +
            '<input class="input" name="image" type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple>' +
          '</div>' +
          '<div class="add-row" style="margin-top:0;">' +
            '<input class="input" name="note" type="text" placeholder="Frase ou detalhe do sonho (opcional)..." maxlength="400">' +
            '<select class="select" name="frame" style="width:auto;">' +
              '<option value="polaroid">Polaroid</option>' +
              '<option value="recorte">Recorte (só foto)</option>' +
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
            '<input class="input" type="text" value="' + esc(r.author || '') + '" placeholder="Autor(a)" data-action="edit-reading" data-id="' + esc(r.id) + '" data-field="author" maxlength="100">' +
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
          '<input class="input" name="author" type="text" placeholder="Autor(a)..." maxlength="100">' +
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
          '<input class="input" name="category" type="text" placeholder="Categoria (Ex.: Beleza, Casa, Viagem)" maxlength="40">' +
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
          '<strong style="flex:1;">' + esc(item.label) + (item.custom ? ' <small style="color:var(--magenta);">(Personalizada)</small>' : '') + '</strong>' +
          '<button type="button" class="btn btn-sm" data-action="move-menu" data-id="' + esc(item.id) + '" data-dir="-1" ' + (idx === 0 ? 'disabled' : '') + '>↑</button>' +
          '<button type="button" class="btn btn-sm" data-action="move-menu" data-id="' + esc(item.id) + '" data-dir="1" ' + (idx === state.menuItems.length - 1 ? 'disabled' : '') + '>↓</button>' +
          (item.locked
            ? '<span class="pill-tag">Fixo</span>'
            : '<button type="button" class="btn btn-sm ' + (item.visible ? 'btn-primary' : '') + '" data-action="toggle-menu-visible" data-id="' + esc(item.id) + '">' + (item.visible ? 'Visível' : 'Oculta') + '</button>') +
          (item.custom ? '<button type="button" class="btn btn-sm btn-danger" data-action="delete-custom-menu" data-id="' + esc(item.id) + '">Remover</button>' : '') +
        '</div>'
      );
    }).join('');

    var monthCoverRows = Cal.MONTHS.map(function (m) {
      var mc = (state.monthCovers && state.monthCovers[String(m.index)]) || {};
      return (
        '<div class="task-item" style="justify-content:space-between;">' +
          '<span style="font-weight:700;color:' + m.color + ';">' + esc(m.name) + '</span>' +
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
          '<div><h1 class="page-title">Configurações & Backup</h1><p class="page-subtitle">Personalize o menu lateral, as capas dos meses e faça backup completo dos seus dados.</p></div>' +
        '</div>' +

        '<section class="card stack">' +
          '<h2 class="section-title">Personalizar Capa Principal</h2>' +
          '<div class="grid-3">' +
            '<div><label class="field-label" for="cfgOwnerName">Nome na saudação</label><input id="cfgOwnerName" class="input" type="text" value="' + esc(state.ownerName) + '" data-action="edit-profile" data-field="ownerName" maxlength="60"></div>' +
            '<div><label class="field-label" for="cfgCoverTitle">Título da capa</label><input id="cfgCoverTitle" class="input" type="text" value="' + esc(state.coverTitle) + '" data-action="edit-profile" data-field="coverTitle" maxlength="80"></div>' +
            '<div><label class="field-label" for="cfgCoverSubtitle">Frase / Subtítulo</label><input id="cfgCoverSubtitle" class="input" type="text" value="' + esc(state.coverSubtitle) + '" data-action="edit-profile" data-field="coverSubtitle" maxlength="140"></div>' +
          '</div>' +
        '</section>' +

        '<section class="card stack">' +
          '<h2 class="section-title">Abas do Menu Lateral</h2>' +
          '<p class="page-subtitle">Oculte, reordene ou crie novas abas personalizadas.</p>' +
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
          '<p class="page-subtitle">Exporte tudo (metas, plano de ação, tarefas, hábitos, descansos, humores, vision board e capas) em um arquivo JSON seguro.</p>' +
          '<div class="row-wrap">' +
            '<button type="button" class="btn btn-primary" data-action="export-backup">💾 Baixar Backup Completo (.json)</button>' +
            '<label class="btn">📥 Restaurar Backup (.json)<input type="file" accept="application/json,.json" hidden data-action="import-backup"></label>' +
            '<button type="button" class="btn btn-danger" data-action="reset-all">🗑️ Zerar Planner</button>' +
          '</div>' +
        '</section>' +
      '</div>'
    );
  }

  root.PlannerViewsCore = {
    renderTaskItems: renderTaskItems,
    renderInicio: renderInicio,
    renderMetas: renderMetas,
    renderPlanoAcao: renderPlanoAcao,
    renderCalendarioAnual: renderCalendarioAnual,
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
