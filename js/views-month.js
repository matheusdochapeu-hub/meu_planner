/* Renderizadores de Planejamento Semanal, Rastreador de Hábitos e Carrossel de Mês (Planner Book). */
(function (root) {
  'use strict';

  var Sec = root.PlannerSecurity;
  var Cal = root.PlannerCalendar2027;
  var Sto = root.PlannerStorage;
  var Core = root.PlannerViewsCore;

  function esc(v) { return Sec.escapeHtml(v); }

  function renderWeeklyHabitMatrix(state, week) {
    var habits = state.habits || [];
    if (!habits.length) {
      return '<p class="page-subtitle">Cadastre seus hábitos no Rastreador de Hábitos para marcá-los aqui.</p>';
    }
    var headCols = week.days.map(function (d) {
      return '<th>' + esc(Cal.WEEKDAYS_MON[d.weekdayMon]) + '<br><small>' + esc(Cal.formatShortBr(d.iso)) + '</small></th>';
    }).join('');
    var rows = habits.map(function (h) {
      var logs = (state.habitLogs && state.habitLogs[h.id]) || {};
      var cells = week.days.map(function (d) {
        var checked = Boolean(logs[d.iso]);
        return '<td><input class="task-checkbox" type="checkbox" ' + (checked ? 'checked' : '') +
          ' data-action="toggle-habit-log" data-habit="' + esc(h.id) + '" data-date="' + esc(d.iso) + '" aria-label="' + esc(h.name + ' em ' + d.iso) + '"></td>';
      }).join('');
      return '<tr><td>' + esc(h.name) + '</td>' + cells + '</tr>';
    }).join('');

    return (
      '<div class="tracker-scroll">' +
        '<table class="tracker-table">' +
          '<thead><tr><th>Hábito</th>' + headCols + '</tr></thead>' +
          '<tbody>' + rows + '</tbody>' +
        '</table>' +
      '</div>'
    );
  }

  function renderPlanejamentoSemanal(state, ui) {
    var weeks = Cal.getYearWeeks2027();
    var activeId = ui.activeWeekId || Cal.getWeekForDate(ui.selectedDate || Cal.getDefaultPlannerDate()).id;
    var weekIdx = weeks.findIndex(function (w) { return w.id === activeId; });
    if (weekIdx < 0) weekIdx = 0;
    var week = weeks[weekIdx];

    var options = weeks.map(function (w) {
      return '<option value="' + esc(w.id) + '" ' + (w.id === week.id ? 'selected' : '') + '>Semana ' + w.weekNumber + ' · ' + esc(w.rangeLabel) + '</option>';
    }).join('');

    var tasks = (state.weeklyTasks && state.weeklyTasks[week.id]) || [];
    var wNote = (state.weeklyNotes && state.weeklyNotes[week.id]) || '';

    var dayCards = week.days.map(function (d) {
      var list = (state.dailyTasks && state.dailyTasks[d.iso]) || [];
      return (
        '<div class="card" style="padding:12px;">' +
          '<div class="row-wrap" style="justify-content:space-between;margin-bottom:6px;">' +
            '<strong style="color:var(--bordo);">' + esc(Cal.WEEKDAYS_FULL_MON[d.weekdayMon]) + '</strong>' +
            '<span class="pill-tag">' + esc(Cal.formatShortBr(d.iso)) + '</span>' +
          '</div>' +
          '<div class="task-list">' + Core.renderTaskItems(list, 'daily', d.iso) + '</div>' +
          '<form class="add-row" data-action="add-task" data-scope="daily" data-key="' + esc(d.iso) + '">' +
            '<input class="input" name="text" type="text" placeholder="Tarefa do dia..." maxlength="300" required>' +
            '<button type="submit" class="btn btn-sm btn-primary">+</button>' +
          '</form>' +
        '</div>'
      );
    }).join('');

    return (
      '<div class="stack">' +
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">Planejamento Semanal</h1>' +
            '<p class="page-subtitle"><strong>Semana ' + week.weekNumber + ' de 2027</strong> · De ' + esc(Cal.formatBr(week.startIso)) + ' até ' + esc(Cal.formatBr(week.endIso)) + '</p>' +
          '</div>' +
          '<div class="row-wrap">' +
            '<button type="button" class="btn btn-sm" data-action="shift-week" data-delta="-1" ' + (weekIdx === 0 ? 'disabled' : '') + '>◀ Anterior</button>' +
            '<select class="select" style="width:auto;" data-action="pick-week" aria-label="Selecionar semana">' + options + '</select>' +
            '<button type="button" class="btn btn-sm" data-action="shift-week" data-delta="1" ' + (weekIdx === weeks.length - 1 ? 'disabled' : '') + '>Próxima ▶</button>' +
          '</div>' +
        '</div>' +

        '<div class="grid-2">' +
          '<section class="card">' +
            '<h3 style="margin-top:0;color:var(--bordo);">Tarefas da Semana ' + week.weekNumber + '</h3>' +
            '<div class="task-list">' + Core.renderTaskItems(tasks, 'weekly', week.id) + '</div>' +
            '<form class="add-row" data-action="add-task" data-scope="weekly" data-key="' + esc(week.id) + '">' +
              '<input class="input" name="text" type="text" placeholder="Nova tarefa semanal..." maxlength="300" required>' +
              '<button type="submit" class="btn btn-primary">+ Adicionar</button>' +
            '</form>' +
          '</section>' +
          '<section class="card">' +
            '<h3 style="margin-top:0;color:var(--bordo);">Notas & Foco da Semana</h3>' +
            '<textarea class="textarea" style="min-height:130px;" placeholder="O que é prioridade máxima nesta semana?" data-action="edit-weekly-note" data-week="' + esc(week.id) + '" maxlength="1500">' + esc(wNote) + '</textarea>' +
          '</section>' +
        '</div>' +

        '<section class="card">' +
          '<div class="row-wrap" style="justify-content:space-between;margin-bottom:10px;">' +
            '<h3 style="margin:0;color:var(--bordo);">Rastreador de Hábitos da Semana</h3>' +
            '<button type="button" class="btn btn-sm" data-action="go-tab" data-tab="habitos">Gerenciar hábitos</button>' +
          '</div>' +
          renderWeeklyHabitMatrix(state, week) +
        '</section>' +

        '<div class="grid-2">' + dayCards + '</div>' +
      '</div>'
    );
  }

  function renderHabitosPage(state) {
    var habitCards = (state.habits || []).map(function (h) {
      var logs = (state.habitLogs && state.habitLogs[h.id]) || {};
      var totalChecked = Object.keys(logs).filter(function (k) { return logs[k]; }).length;
      var hDays = Array.isArray(h.days) ? h.days : [];
      var allDays = hDays.length === 0;
      var dayPickers =
        '<button type="button" class="btn btn-sm ' + (allDays ? 'btn-primary' : '') + '" data-action="toggle-habit-day" data-id="' + esc(h.id) + '" data-day="all">Todos os dias</button>' +
        Cal.WEEKDAYS_MON.map(function (wLabel, wIdx) {
          var activeDay = !allDays && hDays.indexOf(wIdx) >= 0;
          return '<button type="button" class="btn btn-sm ' + (activeDay ? 'btn-primary' : '') + '" data-action="toggle-habit-day" data-id="' + esc(h.id) + '" data-day="' + wIdx + '" aria-pressed="' + (activeDay ? 'true' : 'false') + '">' + esc(wLabel) + '</button>';
        }).join('');

      return (
        '<article class="card">' +
          '<div class="row-wrap" style="justify-content:space-between;margin-bottom:8px;">' +
            '<input class="input" style="flex:1;font-weight:700;" type="text" value="' + esc(h.name) + '" data-action="edit-habit" data-id="' + esc(h.id) + '" data-field="name" maxlength="100">' +
            '<span class="pill-tag">' + totalChecked + ' dias em 2027</span>' +
            '<button type="button" class="btn btn-sm btn-danger" data-action="delete-habit" data-id="' + esc(h.id) + '">Excluir</button>' +
          '</div>' +
          '<div class="grid-4">' +
            '<div><label style="font-size:11px;font-weight:700;color:var(--vinho);">Meta · dias/sem</label><input class="input" type="number" min="1" max="7" value="' + Number(h.frequency || 7) + '" data-action="edit-habit" data-id="' + esc(h.id) + '" data-field="frequency"></div>' +
            '<div><label style="font-size:11px;font-weight:700;color:var(--vinho);">Gatilho</label><input class="input" type="text" value="' + esc(h.trigger || '') + '" placeholder="Quando fazer?" data-action="edit-habit" data-id="' + esc(h.id) + '" data-field="trigger" maxlength="120"></div>' +
            '<div><label style="font-size:11px;font-weight:700;color:var(--vinho);">Recompensa</label><input class="input" type="text" value="' + esc(h.reward || '') + '" placeholder="Como celebrar?" data-action="edit-habit" data-id="' + esc(h.id) + '" data-field="reward" maxlength="120"></div>' +
            '<div><label style="font-size:11px;font-weight:700;color:var(--vinho);">Mínimo possível</label><input class="input" type="text" value="' + esc(h.minViable || '') + '" placeholder="Em dias difíceis..." data-action="edit-habit" data-id="' + esc(h.id) + '" data-field="minViable" maxlength="120"></div>' +
          '</div>' +
          '<div class="habit-days-bar">' +
            '<span class="habit-days-label">Dias no planejamento diário:</span>' +
            '<div class="row-wrap">' + dayPickers + '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    var addDayChecks = Cal.WEEKDAYS_MON.map(function (wLabel, wIdx) {
      return (
        '<label class="quick-check-pill">' +
          '<input class="task-checkbox" type="checkbox" name="days" value="' + wIdx + '">' +
          '<span>' + esc(wLabel) + '</span>' +
        '</label>'
      );
    }).join('');

    var restCards = (state.restTypes || []).map(function (r) {
      return (
        '<div class="task-item">' +
          '<input class="task-text-input" type="text" value="' + esc(r.name) + '" data-action="edit-rest-type" data-id="' + esc(r.id) + '" maxlength="100">' +
          '<button type="button" class="btn btn-sm btn-danger" data-action="delete-rest-type" data-id="' + esc(r.id) + '">✕</button>' +
        '</div>'
      );
    }).join('');

    var habitsList = state.habits || [];
    var monthGrids = Cal.MONTHS.map(function (mo) {
      var moColor = Sto.getMonthColor(state, mo.index);
      var tableHtml = '';
      if (habitsList.length) {
        var headCols = habitsList.map(function (h) {
          return '<th class="hm-col-head" title="' + esc(h.name) + '"><span>' + esc(h.name) + '</span></th>';
        }).join('');
        var counts = habitsList.map(function () { return 0; });
        var bodyRows = '';
        for (var d = 1; d <= mo.days; d++) {
          var iso = Cal.toIso(2027, mo.index, d);
          var cells = habitsList.map(function (h, hIdx) {
            var logs = (state.habitLogs && state.habitLogs[h.id]) || {};
            var done = Boolean(logs[iso]);
            var active = Sto.isHabitActiveForDate(h, iso);
            if (done) counts[hIdx]++;
            return (
              '<td>' +
                '<span class="hm-cell' + (done ? ' is-done' : '') + (!active ? ' is-off' : '') + '"' +
                  (done ? ' style="background:' + esc(moColor) + ';border-color:' + esc(moColor) + ';"' : '') +
                  ' title="' + esc(h.name + ' · ' + Cal.formatShortBr(iso) + (done ? ' · feito' : (active ? ' · não feito' : ' · não programado'))) + '"></span>' +
              '</td>'
            );
          }).join('');
          bodyRows += '<tr><th class="hm-day-num" scope="row">' + d + '</th>' + cells + '</tr>';
        }
        var footCols = counts.map(function (cnt) {
          return '<td class="hm-foot-count">' + cnt + '</td>';
        }).join('');
        tableHtml = (
          '<div class="hm-table-wrap">' +
            '<table class="hm-table">' +
              '<thead><tr><th class="hm-day-head">Dia</th>' + headCols + '</tr></thead>' +
              '<tbody>' + bodyRows + '</tbody>' +
              '<tfoot><tr><th class="hm-day-head">✓</th>' + footCols + '</tr></tfoot>' +
            '</table>' +
          '</div>'
        );
      } else {
        tableHtml = '<p class="page-subtitle" style="margin:0;">Cadastre um hábito acima para acompanhar aqui.</p>';
      }
      return (
        '<article class="hm-month">' +
          '<div class="hm-month-head">' +
            '<strong style="color:' + esc(moColor) + ';">' + esc(mo.name) + '</strong>' +
            '<button type="button" class="btn btn-sm" data-action="open-month" data-month="' + mo.index + '">Abrir →</button>' +
          '</div>' +
          tableHtml +
        '</article>'
      );
    }).join('');

    return (
      '<div class="stack">' +
        '<div class="page-header">' +
          '<div><h1 class="page-title">Rastreador de Hábitos & Descansos</h1><p class="page-subtitle">Cadastre seus hábitos, direcione para dias específicos e acompanhe cada mês.</p></div>' +
        '</div>' +
        '<section class="card habit-intention-card">' +
          '<label class="habit-intention-q" for="habitsIntentionInput">O que quero construir de hábitos e cuidados em 2027?</label>' +
          '<textarea id="habitsIntentionInput" class="textarea" style="min-height:90px;" placeholder="Escreva livremente suas intenções de hábitos e autocuidado para o ano..." data-action="edit-habits-intention" maxlength="2000">' + esc(state.habitsIntention || '') + '</textarea>' +
        '</section>' +
        '<form class="card card-soft stack" style="gap:10px;" data-action="add-habit">' +
          '<div class="grid-4">' +
            '<input class="input" name="name" type="text" placeholder="Nome do hábito..." maxlength="100" required>' +
            '<input class="input" name="trigger" type="text" placeholder="Gatilho · ex.: Após o café" maxlength="120">' +
            '<input class="input" name="minViable" type="text" placeholder="Mínimo possível" maxlength="120">' +
            '<button type="submit" class="btn btn-primary">+ Cadastrar Hábito</button>' +
          '</div>' +
          '<div class="habit-days-bar">' +
            '<span class="habit-days-label">Dias específicos · deixe desmarcado para todos os dias:</span>' +
            '<div class="row-wrap">' + addDayChecks + '</div>' +
          '</div>' +
        '</form>' +
        habitCards +
        '<section class="card stack" style="gap:12px;">' +
          '<div>' +
            '<h2 class="section-title">Rastreamento Mensal dos Hábitos</h2>' +
            '<p class="page-subtitle">Quadrados preenchidos mostram os dias em que cada hábito foi cumprido.</p>' +
          '</div>' +
          '<div class="hm-months-grid">' + monthGrids + '</div>' +
        '</section>' +
        '<section class="card">' +
          '<h3 style="margin-top:0;color:var(--bordo);">Descanso e autocuidado</h3>' +
          '<div class="task-list">' + restCards + '</div>' +
          '<form class="add-row" data-action="add-rest-type">' +
            '<input class="input" name="name" type="text" placeholder="Novo tipo de descanso · ex.: Sem redes sociais" maxlength="100" required>' +
            '<button type="submit" class="btn btn-primary">+ Adicionar Descanso</button>' +
          '</form>' +
        '</section>' +
      '</div>'
    );
  }

  function buildDayChunks(monthInfo, perPage) {
    var chunks = [];
    var step = perPage === 2 ? 2 : 3;
    for (var d = 1; d <= monthInfo.days; d += step) {
      var list = [];
      for (var k = d; k < d + step && k <= monthInfo.days; k++) list.push(k);
      chunks.push(list);
    }
    return chunks;
  }

  function renderMonthCoverSlide(state, m) {
    var mc = (state.monthCovers && state.monthCovers[String(m.index)]) || {};
    var mColor = Sto.getMonthColor(state, m.index);
    var vars = Sto.getMonthPaletteVars(mColor);
    var coverImg = Sec.isSafeImageDataUrl(mc.imageDataUrl)
      ? '<img class="month-cover-img" src="' + esc(mc.imageDataUrl) + '" alt="Capa de ' + esc(m.name) + '">'
      : '';

    return (
      '<section class="month-cover-card month-cover-full" style="background:linear-gradient(145deg, ' + esc(vars.dark) + ' 0%, ' + esc(vars.base) + ' 52%, ' + esc(vars.bright) + ' 100%);">' +
        coverImg +
        '<div class="month-cover-inner month-cover-full-inner">' +
          '<div class="month-cover-center">' +
            '<h1>' + esc(m.name) + '</h1>' +
            '<small class="month-cover-kicker">' + esc(Cal.getZodiacForMonth(m.index)) + '</small>' +
            '<textarea class="month-cover-quote-input" rows="2" placeholder="Frase inspiradora do mês..." data-action="edit-month-cover" data-month="' + m.index + '" data-field="quote" maxlength="220">' + esc(mc.quote || m.quote) + '</textarea>' +
          '</div>' +
          '<div class="month-cover-bottom">' +
            '<div class="month-cover-focus-box">' +
              '<label>Foco & Intenções de ' + esc(m.name) + '</label>' +
              '<input class="input" type="text" value="' + esc(mc.focus || '') + '" placeholder="O que merece sua atenção principal neste mês?" data-action="edit-month-cover" data-month="' + m.index + '" data-field="focus" maxlength="300">' +
            '</div>' +
            '<button type="button" class="btn btn-primary" data-action="set-month-page" data-page="1">Virar para Planejamento Mensal ▶</button>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }

  function renderMonthOverviewSlide(state, ui, m) {
    return Core.renderMonthPlannerPanel(state, ui, m, { dayAction: 'jump-month-day', showOpenMonthBtn: false });
  }

  function renderMonthHabitsSlide(state, ui, m) {
    var selP = Cal.parseIso(ui.selectedDate);
    var focusDay = (selP && selP.year === 2027 && selP.monthIndex === m.index) ? selP.day : 1;
    var focusIso = Cal.toIso(2027, m.index, focusDay);
    var mr = (state.monthReflections && state.monthReflections[String(m.index)]) || {};

    var quickHabitPills = (state.habits || []).map(function (h) {
      var checked = Boolean(state.habitLogs && state.habitLogs[h.id] && state.habitLogs[h.id][focusIso]);
      return (
        '<label class="quick-check-pill ' + (checked ? 'checked' : '') + '">' +
          '<input class="task-checkbox" type="checkbox" ' + (checked ? 'checked' : '') +
            ' data-action="toggle-habit-log" data-habit="' + esc(h.id) + '" data-date="' + focusIso + '">' +
          '<span>' + esc(h.name) + '</span>' +
        '</label>'
      );
    }).join('');

    var dayColsHead = '';
    for (var dh = 1; dh <= m.days; dh++) {
      dayColsHead += '<th class="' + (dh === focusDay ? 'is-today-col' : '') + '">' + dh + '</th>';
    }

    var habitRows = (state.habits || []).map(function (h) {
      var logs = (state.habitLogs && state.habitLogs[h.id]) || {};
      var cells = '';
      for (var day = 1; day <= m.days; day++) {
        var diso = Cal.toIso(2027, m.index, day);
        cells += '<td class="' + (day === focusDay ? 'is-today-col' : '') + '"><input class="task-checkbox" type="checkbox" ' + (logs[diso] ? 'checked' : '') +
          ' data-action="toggle-habit-log" data-habit="' + esc(h.id) + '" data-date="' + diso + '" aria-label="' + esc(h.name + ' dia ' + day) + '"></td>';
      }
      return '<tr><td>' + esc(h.name) + '</td>' + cells + '</tr>';
    }).join('');

    return (
      '<div class="stack">' +
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">Hábitos do Mês · ' + esc(m.name) + '</h1>' +
            '<p class="page-subtitle">Acompanhe seus hábitos ao longo de ' + esc(m.name) + ' e use o espaço livre abaixo para preencher o que desejar.</p>' +
          '</div>' +
          '<button type="button" class="btn btn-sm" data-action="go-tab" data-tab="habitos">Gerenciar hábitos</button>' +
        '</div>' +

        '<section class="card">' +
          '<div class="row-wrap" style="justify-content:space-between;margin-bottom:8px;">' +
            '<h3 style="margin:0;color:var(--bordo);">Hábito · ' + m.days + ' dias</h3>' +
          '</div>' +
          '<div class="quick-day-strip"><strong>Check rápido · dia ' + Cal.pad2(focusDay) + '/' + Cal.pad2(m.index + 1) + ':</strong><div class="row-wrap">' + (quickHabitPills || '<span class="page-subtitle">Nenhum hábito cadastrado ainda</span>') + '</div></div>' +
          '<div class="tracker-scroll"><table class="tracker-table"><thead><tr><th>Hábito</th>' + dayColsHead + '</tr></thead><tbody>' + habitRows + '</tbody></table></div>' +
          '<form class="add-row" data-action="add-habit">' +
            '<input class="input" name="name" type="text" placeholder="Adicionar hábito..." maxlength="100" required>' +
            '<button type="submit" class="btn btn-sm btn-primary">+ Hábito</button>' +
          '</form>' +
        '</section>' +

        '<section class="card">' +
          '<label class="field-label" for="monthHabitsNote-' + m.index + '">Anotações de hábitos de ' + esc(m.name) + '</label>' +
          '<textarea id="monthHabitsNote-' + m.index + '" class="textarea" style="min-height:140px;margin-top:6px;" placeholder="Espaço livre para preencher metas de hábitos, ajustes ou observações deste mês..." data-action="edit-month-reflection" data-month="' + m.index + '" data-field="habitsNote" maxlength="1500">' + esc(mr.habitsNote || '') + '</textarea>' +
        '</section>' +
      '</div>'
    );
  }

  function renderMonthSummarySlide(state, m) {
    var mr = (state.monthReflections && state.monthReflections[String(m.index)]) || {};
    var metrics = Sto.computePeriodComparison(state, m.index);
    var cur = metrics.currentMonth;
    var prev = metrics.previousMonth;

    return (
      '<div class="stack">' +
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">Resumo & Métricas de ' + esc(m.name) + '</h1>' +
            '<p class="page-subtitle">Fechamento do mês, aprendizados e pequenas vitórias de ' + esc(m.name) + ' de 2027.</p>' +
          '</div>' +
          '<button type="button" class="btn btn-sm" data-action="go-tab" data-tab="metricas">Abrir Métricas & Evolução →</button>' +
        '</div>' +
        '<section class="card">' +
          '<div class="grid-3">' +
            '<div class="metric-tile"><small>Feitas vs. Pendentes</small><strong>' + cur.done + ' / ' + cur.totalTasks + '</strong><div class="metric-delta">' + cur.completionPct + '% concluídas' + (prev ? ' · ' + (metrics.deltaCompletionPct >= 0 ? '+' : '') + metrics.deltaCompletionPct + '% vs ' + esc(prev.monthName) : '') + '</div></div>' +
            '<div class="metric-tile"><small>Hábitos no Mês</small><strong>' + cur.habitPct + '%</strong><div class="metric-delta">' + cur.habitChecks + ' marcas feitas</div></div>' +
            '<div class="metric-tile"><small>Dias de Descanso</small><strong>' + cur.restDays + ' dias</strong><div class="metric-delta">Autocuidado registrado</div></div>' +
          '</div>' +
          '<div class="grid-2" style="margin-top:14px;">' +
            '<div><label style="font-size:12px;font-weight:700;color:var(--vinho);" for="mrLearned-' + m.index + '">Aprender pelo caminho</label><textarea id="mrLearned-' + m.index + '" class="textarea" style="min-height:140px;margin-top:4px;" placeholder="O que funcionou e ajustes para o próximo mês..." data-action="edit-month-reflection" data-month="' + m.index + '" data-field="learned" maxlength="1000">' + esc(mr.learned || '') + '</textarea></div>' +
            '<div><label style="font-size:12px;font-weight:700;color:var(--vinho);" for="mrHighlight-' + m.index + '">Como foi ' + esc(m.name) + '?</label><textarea id="mrHighlight-' + m.index + '" class="textarea" style="min-height:140px;margin-top:4px;" placeholder="Pequenas vitórias e momentos marcantes..." data-action="edit-month-reflection" data-month="' + m.index + '" data-field="highlight" maxlength="400">' + esc(mr.highlight || '') + '</textarea></div>' +
          '</div>' +
        '</section>' +
      '</div>'
    );
  }

  function renderMonthWeeksSlide(state, ui, m) {
    var weeks = Cal.getMonthWeeks(m.index);

    var weekBoxes = weeks.map(function (week) {
      var tasks = (state.weeklyTasks && state.weeklyTasks[week.id]) || [];

      var dayMoveOpts = week.days.map(function (d) {
        return '<option value="daily:' + esc(d.iso) + '">→ ' + esc(Cal.WEEKDAYS_FULL_MON[d.weekdayMon]) + ' · ' + esc(Cal.formatShortBr(d.iso)) + '</option>';
      }).join('');

      var weekChips = tasks.length
        ? tasks.map(function (t) {
            return (
              '<div class="dump-chip' + (t.done ? ' is-done' : '') + '" draggable="true" data-drag-scope="weekly" data-drag-key="' + esc(week.id) + '" data-drag-id="' + esc(t.id) + '">' +
                '<span class="dump-grip" aria-hidden="true" title="Arraste para um dia da semana">⠿</span>' +
                '<input class="task-checkbox" type="checkbox" ' + (t.done ? 'checked' : '') +
                  ' data-action="toggle-task" data-scope="weekly" data-key="' + esc(week.id) + '" data-id="' + esc(t.id) + '" aria-label="Marcar tarefa">' +
                '<input class="dump-chip-input" type="text" value="' + esc(t.text) + '" data-action="edit-task" data-scope="weekly" data-key="' + esc(week.id) + '" data-id="' + esc(t.id) + '" maxlength="300" aria-label="Editar tarefa da semana">' +
                '<select class="dump-move-select" data-action="move-dump-item" data-from-scope="weekly" data-from-key="' + esc(week.id) + '" data-id="' + esc(t.id) + '" aria-label="Enviar para dia da semana">' +
                  '<option value="">Mover...</option>' + dayMoveOpts +
                '</select>' +
                '<button type="button" class="dump-del-btn" data-action="delete-task" data-scope="weekly" data-key="' + esc(week.id) + '" data-id="' + esc(t.id) + '" aria-label="Excluir tarefa">✕</button>' +
              '</div>'
            );
          }).join('')
        : '<p class="page-subtitle" style="margin:0;">Nenhuma tarefa na semana ainda. Crie um botão acima ou envie pelo Despejo.</p>';

      var dayColumns = week.days.map(function (d) {
        var dayList = (state.dailyTasks && state.dailyTasks[d.iso]) || [];
        var dayItemsHtml = dayList.length
          ? dayList.map(function (dt) {
              return (
                '<div class="week-day-chip' + (dt.done ? ' is-done' : '') + '" draggable="true" data-drag-scope="daily" data-drag-key="' + esc(d.iso) + '" data-drag-id="' + esc(dt.id) + '">' +
                  '<span class="dump-grip" aria-hidden="true" title="Arraste para outro dia ou de volta para a semana">⠿</span>' +
                  '<input class="task-checkbox" type="checkbox" ' + (dt.done ? 'checked' : '') +
                    ' data-action="toggle-task" data-scope="daily" data-key="' + esc(d.iso) + '" data-id="' + esc(dt.id) + '" aria-label="Marcar tarefa">' +
                  '<input class="dump-chip-input" type="text" value="' + esc(dt.text) + '" data-action="edit-task" data-scope="daily" data-key="' + esc(d.iso) + '" data-id="' + esc(dt.id) + '" maxlength="300" aria-label="Editar tarefa do dia">' +
                  '<button type="button" class="dump-del-btn" data-action="delete-task" data-scope="daily" data-key="' + esc(d.iso) + '" data-id="' + esc(dt.id) + '" aria-label="Excluir tarefa">✕</button>' +
                '</div>'
              );
            }).join('')
          : '<p class="week-day-empty">Solte aqui</p>';

        return (
          '<div class="week-day-drop-box" data-drop-zone="daily" data-drop-key="' + esc(d.iso) + '">' +
            '<div class="week-day-drop-head">' +
              '<strong>' + esc(Cal.WEEKDAYS_MON[d.weekdayMon]) + '</strong>' +
              '<span>' + esc(Cal.formatShortBr(d.iso)) + '</span>' +
            '</div>' +
            '<div class="week-day-drop-list">' + dayItemsHtml + '</div>' +
            '<form class="add-row week-day-add-row" data-action="add-task" data-scope="daily" data-key="' + esc(d.iso) + '">' +
              '<input class="input" name="text" type="text" placeholder="+ Dia..." maxlength="300" required>' +
              '<button type="submit" class="btn btn-sm btn-primary">+</button>' +
            '</form>' +
          '</div>'
        );
      }).join('');

      return (
        '<article class="card stack week-board-card" style="gap:12px;">' +
          '<div class="row-wrap card-head-between">' +
            '<div>' +
              '<strong style="font-family:var(--font-serif);font-size:24px;color:var(--bordo);">Semana ' + week.weekNumber + '</strong>' +
              '<span class="page-subtitle"> · ' + esc(week.rangeLabel) + '</span>' +
            '</div>' +
            '<span class="pill-tag">' + tasks.length + (tasks.length === 1 ? ' botão na semana' : ' botões na semana') + '</span>' +
          '</div>' +

          '<div class="week-pool-zone" data-drop-zone="weekly" data-drop-key="' + esc(week.id) + '">' +
            '<form class="add-row" style="margin-top:0;margin-bottom:10px;" data-action="add-task" data-scope="weekly" data-key="' + esc(week.id) + '">' +
              '<input class="input" name="text" type="text" placeholder="Escreva uma tarefa da Semana ' + week.weekNumber + ' para distribuir nos dias..." maxlength="300" required>' +
              '<button type="submit" class="btn btn-sm btn-primary">+ Criar botão</button>' +
            '</form>' +
            '<div class="dump-tray">' + weekChips + '</div>' +
          '</div>' +

          '<div class="week-days-board">' + dayColumns + '</div>' +
        '</article>'
      );
    }).join('');

    return (
      '<div class="stack">' +
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">Planejamento Semanal de ' + esc(m.name) + '</h1>' +
            '<p class="page-subtitle">Crie botões em cada semana e arraste para os dias de Segunda a Domingo — sincronizado automaticamente com a aba Despejo.</p>' +
          '</div>' +
          '<button type="button" class="btn btn-sm" data-action="go-tab" data-tab="mensal">💭 Abrir Despejo</button>' +
        '</div>' +
        weekBoxes +
      '</div>'
    );
  }

  function renderMonthDailySlide(state, m, daysSlice) {
    var colsClass = daysSlice.length <= 2 ? 'grid-2' : 'grid-3';
    var cards = daysSlice.map(function (dayNum) {
      var iso = Cal.toIso(2027, m.index, dayNum);
      var wk = Cal.getWeekdayMon(2027, m.index, dayNum);
      var dm = Cal.getDayMeta(iso);
      var list = (state.dailyTasks && state.dailyTasks[iso]) || [];
      var dn = (state.dailyNotes && state.dailyNotes[iso]) || { goodThing: '', notes: '' };
      var trackerBtns = Core.renderDailyTrackerButtons(state, iso);

      var dayMoods = Sto.getMoodList(state, iso);
      var moodsHtml = dayMoods.length
        ? (
          '<div class="daily-mood-pills" aria-label="Sentimento do dia">' +
            dayMoods.map(function (label) {
              var info = Sto.MOOD_BY_LABEL && Sto.MOOD_BY_LABEL[label];
              var dotCol = info ? info.color : 'var(--magenta)';
              var borderCol = info ? info.borderColor : 'var(--bordo)';
              return (
                '<span class="daily-mood-pill">' +
                  '<span class="mood-dot" style="background:' + esc(dotCol) + ';border-color:' + esc(borderCol) + ';" aria-hidden="true"></span>' +
                  '<span>' + esc(label) + '</span>' +
                '</span>'
              );
            }).join('') +
          '</div>'
        )
        : '';

      var dayHabits = (state.habits || []).filter(function (h) {
        return Sto.isHabitActiveForDate(h, iso);
      });
      var dayHabitsHtml = dayHabits.length
        ? (
          '<div class="daily-habits-box">' +
            '<span class="daily-habits-title">Hábitos do dia</span>' +
            '<div class="row-wrap">' +
              dayHabits.map(function (h) {
                var checked = Boolean(state.habitLogs && state.habitLogs[h.id] && state.habitLogs[h.id][iso]);
                return (
                  '<label class="quick-check-pill ' + (checked ? 'checked' : '') + '">' +
                    '<input class="task-checkbox" type="checkbox" ' + (checked ? 'checked' : '') +
                      ' data-action="toggle-habit-log" data-habit="' + esc(h.id) + '" data-date="' + esc(iso) + '">' +
                    '<span>' + esc(h.name) + '</span>' +
                  '</label>'
                );
              }).join('') +
            '</div>' +
          '</div>'
        )
        : '';

      return (
        '<article class="card stack" style="gap:10px;">' +
          '<div class="row-wrap" style="justify-content:space-between;border-bottom:1px solid var(--line);padding-bottom:8px;">' +
            '<div>' +
              '<strong style="font-family:var(--font-serif);font-size:24px;color:var(--bordo);">' + esc(Cal.formatShortBr(iso)) + ' ' + esc(Cal.WEEKDAYS_FULL_MON[wk]) + '</strong>' +
              '<div class="page-subtitle">' + esc(dm.season.icon) + ' ' + esc(dm.season.name) + ' · ' + esc(dm.zodiac.icon) + ' ' + esc(dm.zodiac.name) +
                (dm.moon ? ' · ' + esc(dm.moon.icon) + ' ' + esc(dm.moon.label) : '') +
                (dm.holidays.length ? ' · 🎉 ' + dm.holidays.map(function (h) { return esc(h.name); }).join(', ') : '') +
              '</div>' +
            '</div>' +
          '</div>' +
          moodsHtml +
          '<div class="daily-tracker-row">' + trackerBtns + '</div>' +
          '<div class="task-list" style="margin-top:0;">' + Core.renderTaskItems(list, 'daily', iso) + '</div>' +
          '<form class="add-row" style="margin-top:0;" data-action="add-task" data-scope="daily" data-key="' + iso + '">' +
            '<input class="input" name="text" type="text" placeholder="Nova tarefa..." maxlength="300" required>' +
            '<button type="submit" class="btn btn-sm btn-primary">+</button>' +
          '</form>' +
          dayHabitsHtml +
          '<input class="input" type="text" value="' + esc(dn.goodThing || '') + '" placeholder="Coisa boa de hoje..." data-action="edit-daily-note" data-date="' + iso + '" data-field="goodThing" maxlength="500">' +
          '<textarea class="textarea" style="min-height:60px;" placeholder="Anotações do dia..." data-action="edit-daily-note" data-date="' + iso + '" data-field="notes" maxlength="1500">' + esc(dn.notes || '') + '</textarea>' +
        '</article>'
      );
    }).join('');

    return (
      '<div class="stack">' +
        '<div class="card card-soft">' +
          '<div class="row-wrap card-head-between">' +
            '<div>' +
              '<h2 style="margin:0;font-family:var(--font-serif);color:var(--bordo);">Planejamento Diário · ' + esc(m.name) + ' · Dias ' + daysSlice[0] + ' a ' + daysSlice[daysSlice.length - 1] + '</h2>' +
              '<p class="page-subtitle">Sincronizado automaticamente com a aba Início, Planejamento Semanal e Métricas.</p>' +
            '</div>' +
            '<button type="button" class="btn btn-sm" data-action="open-tracker-editor">✏️ Editar botões</button>' +
          '</div>' +
        '</div>' +
        '<div class="' + colsClass + '">' + cards + '</div>' +
      '</div>'
    );
  }

  function renderMonthBook(state, ui) {
    var mIdx = Math.max(0, Math.min(11, Number(ui.activeMonth) || 0));
    var m = Cal.MONTHS[mIdx];
    var chunks = buildDayChunks(m, state.daysPerPage);
    var totalPages = 5 + chunks.length;
    var pageIdx = Math.max(0, Math.min(totalPages - 1, Number(ui.monthPage) || 0));

    var slideHtml = '';
    if (pageIdx === 0) slideHtml = renderMonthCoverSlide(state, m);
    else if (pageIdx === 1) slideHtml = renderMonthOverviewSlide(state, ui, m);
    else if (pageIdx === 2) slideHtml = renderMonthHabitsSlide(state, ui, m);
    else if (pageIdx === 3) slideHtml = renderMonthWeeksSlide(state, ui, m);
    else if (pageIdx === totalPages - 1) slideHtml = renderMonthSummarySlide(state, m);
    else slideHtml = renderMonthDailySlide(state, m, chunks[pageIdx - 4]);

    var turnClass = ui.turnDir === 'prev' ? ' turn-prev' : '';

    return (
      '<div class="stack">' +
        '<div class="mobile-page-turn-bar">' +
          '<button type="button" class="btn btn-sm" data-action="turn-month-page" data-delta="-1" ' + (pageIdx === 0 ? 'disabled' : '') + '>◀ Anterior</button>' +
          '<span>' + esc(m.name) + ' · ' + (pageIdx + 1) + '/' + totalPages + '</span>' +
          '<button type="button" class="btn btn-sm" data-action="turn-month-page" data-delta="1" ' + (pageIdx === totalPages - 1 ? 'disabled' : '') + '>Próxima ▶</button>' +
        '</div>' +
        '<div class="carousel-book-wrap">' +
          '<button type="button" class="carousel-side-btn" data-action="turn-month-page" data-delta="-1" aria-label="Página anterior" title="Retroceder página" ' + (pageIdx === 0 ? 'disabled' : '') + '>‹</button>' +
          '<div class="carousel-stage" id="carouselStage">' +
            '<div class="carousel-slide' + turnClass + '">' + slideHtml + '</div>' +
          '</div>' +
          '<button type="button" class="carousel-side-btn" data-action="turn-month-page" data-delta="1" aria-label="Próxima página" title="Avançar página" ' + (pageIdx === totalPages - 1 ? 'disabled' : '') + '>›</button>' +
        '</div>' +
      '</div>'
    );
  }

  function renderPlanejamentoMensalTab(state, ui) {
    var defaultMonth = (Cal.parseIso(Cal.getDefaultPlannerDate()) || { monthIndex: 0 }).monthIndex;
    var rawM = ui && ui.mensalTabMonth;
    var mIdx = (rawM !== null && rawM !== undefined && rawM !== 'geral' && Number.isFinite(Number(rawM)))
      ? Math.max(0, Math.min(11, Number(rawM)))
      : defaultMonth;

    var m = Cal.MONTHS[mIdx];
    var inboxList = (state.brainDump && state.brainDump.geral) || [];
    var monthItems = (state.brainDump && state.brainDump[String(mIdx)]) || [];
    var weeks = Cal.getMonthWeeks(mIdx);

    var monthButtons = Cal.MONTHS.map(function (mo) {
      var cnt = (state.brainDump && state.brainDump[String(mo.index)] && state.brainDump[String(mo.index)].length) || 0;
      var activeCls = mo.index === mIdx ? ' btn-primary' : '';
      var moCol = Sto.getMonthColor(state, mo.index);
      var btnStyle = mo.index === mIdx
        ? ('background:' + esc(moCol) + ';border-color:' + esc(moCol) + ';color:#FFFFFF;')
        : ('border-left:4px solid ' + esc(moCol) + ';');
      return (
        '<button type="button" class="btn btn-sm dump-month-btn' + activeCls + '"' +
          ' style="' + btnStyle + '"' +
          ' data-action="pick-mensal-month" data-month="' + mo.index + '"' +
          ' data-drop-zone="dump" data-drop-key="' + mo.index + '"' +
          ' title="Abrir ou soltar itens em ' + esc(mo.name) + '">' +
          '<span>' + esc(mo.code) + '</span>' +
          (cnt > 0 ? '<span class="dump-badge">' + cnt + '</span>' : '') +
        '</button>'
      );
    }).join('');

    var inboxMonthOpts = Cal.MONTHS.map(function (mo) {
      return '<option value="dump:' + mo.index + '">→ ' + esc(mo.name) + '</option>';
    }).join('');
    var curMonthWeekOpts = weeks.map(function (w) {
      return '<option value="weekly:' + esc(w.id) + '">→ Sem. ' + w.weekNumber + ' · ' + esc(w.rangeLabel) + '</option>';
    }).join('');
    var inboxMoveOpts =
      '<optgroup label="Direcionar para um mês">' + inboxMonthOpts + '</optgroup>' +
      '<optgroup label="Direcionar para semana de ' + esc(m.name) + '">' + curMonthWeekOpts + '</optgroup>';

    var otherMonthOpts = '<option value="dump:geral">↩ Voltar para Despejo</option>' + Cal.MONTHS.filter(function (mo) {
      return mo.index !== mIdx;
    }).map(function (mo) {
      return '<option value="dump:' + mo.index + '">→ ' + esc(mo.name) + '</option>';
    }).join('');
    var monthItemMoveOpts =
      '<optgroup label="Colocar em uma semana de ' + esc(m.name) + '">' + curMonthWeekOpts + '</optgroup>' +
      '<optgroup label="Mover para outro destino">' + otherMonthOpts + '</optgroup>';

    var inboxChips = inboxList.length
      ? inboxList.map(function (item) {
          return (
            '<div class="dump-chip" draggable="true" data-drag-scope="dump" data-drag-key="geral" data-drag-id="' + esc(item.id) + '">' +
              '<span class="dump-grip" aria-hidden="true" title="Arraste para um mês ou semana">⠿</span>' +
              '<input class="dump-chip-input" type="text" value="' + esc(item.text) + '" data-action="edit-task" data-scope="dump" data-key="geral" data-id="' + esc(item.id) + '" maxlength="300" aria-label="Editar item do despejo">' +
              '<select class="dump-move-select" data-action="move-dump-item" data-from-key="geral" data-id="' + esc(item.id) + '" aria-label="Direcionar item">' +
                '<option value="">Mover...</option>' + inboxMoveOpts +
              '</select>' +
              '<button type="button" class="dump-del-btn" data-action="delete-task" data-scope="dump" data-key="geral" data-id="' + esc(item.id) + '" aria-label="Remover item">✕</button>' +
            '</div>'
          );
        }).join('')
      : '<p class="page-subtitle" style="margin:0;">Nada aguardando no Despejo. Escreva acima e arraste para um mês ou semana.</p>';

    var monthChips = monthItems.length
      ? monthItems.map(function (item) {
          return (
            '<div class="dump-chip' + (item.done ? ' is-done' : '') + '" draggable="true" data-drag-scope="dump" data-drag-key="' + mIdx + '" data-drag-id="' + esc(item.id) + '">' +
              '<span class="dump-grip" aria-hidden="true" title="Arraste para uma semana ou outro mês">⠿</span>' +
              '<input class="task-checkbox" type="checkbox" ' + (item.done ? 'checked' : '') +
                ' data-action="toggle-task" data-scope="dump" data-key="' + mIdx + '" data-id="' + esc(item.id) + '" aria-label="Marcar concluído">' +
              '<input class="dump-chip-input" type="text" value="' + esc(item.text) + '" data-action="edit-task" data-scope="dump" data-key="' + mIdx + '" data-id="' + esc(item.id) + '" maxlength="300" aria-label="Editar item de ' + esc(m.name) + '">' +
              '<select class="dump-move-select" data-action="move-dump-item" data-from-key="' + mIdx + '" data-id="' + esc(item.id) + '" aria-label="Mover item de ' + esc(m.name) + '">' +
                '<option value="">Mover...</option>' + monthItemMoveOpts +
              '</select>' +
              '<button type="button" class="dump-del-btn" data-action="delete-task" data-scope="dump" data-key="' + mIdx + '" data-id="' + esc(item.id) + '" aria-label="Remover item">✕</button>' +
            '</div>'
          );
        }).join('')
      : '<p class="page-subtitle" style="margin:0;">Nenhum item direcionado para ' + esc(m.name) + ' ainda. Arraste do Despejo acima para o botão ' + esc(m.code) + ' ou para esta área.</p>';

    var weekCards = weeks.map(function (w) {
      var tasks = (state.weeklyTasks && state.weeklyTasks[w.id]) || [];
      var tasksHtml = tasks.length
        ? tasks.map(function (t) {
            return (
              '<div class="task-item ' + (t.done ? 'done' : '') + '" draggable="true" data-drag-scope="weekly" data-drag-key="' + esc(w.id) + '" data-drag-id="' + esc(t.id) + '">' +
                '<span class="dump-grip" aria-hidden="true" title="Arraste para outra semana, para o mês ou de volta ao Despejo">⠿</span>' +
                '<input class="task-checkbox" type="checkbox" ' + (t.done ? 'checked' : '') +
                  ' data-action="toggle-task" data-scope="weekly" data-key="' + esc(w.id) + '" data-id="' + esc(t.id) + '" aria-label="Marcar tarefa">' +
                '<input class="task-text-input" type="text" value="' + esc(t.text) + '"' +
                  ' data-action="edit-task" data-scope="weekly" data-key="' + esc(w.id) + '" data-id="' + esc(t.id) + '" maxlength="300">' +
                '<button type="button" class="btn btn-sm btn-danger" data-action="delete-task" data-scope="weekly" data-key="' + esc(w.id) + '" data-id="' + esc(t.id) + '" aria-label="Excluir tarefa">✕</button>' +
              '</div>'
            );
          }).join('')
        : '<p class="page-subtitle">Arraste itens do Despejo ou de ' + esc(m.name) + ' para cá, ou adicione abaixo.</p>';

      return (
        '<article class="card week-drop-card" data-drop-zone="weekly" data-drop-key="' + esc(w.id) + '">' +
          '<div class="row-wrap" style="justify-content:space-between;margin-bottom:6px;">' +
            '<strong style="font-family:var(--font-serif);font-size:23px;color:var(--bordo);">Semana ' + w.weekNumber + '</strong>' +
            '<span class="pill-tag">' + esc(w.rangeLabel) + '</span>' +
          '</div>' +
          '<div class="task-list">' + tasksHtml + '</div>' +
          '<form class="add-row" data-action="add-task" data-scope="weekly" data-key="' + esc(w.id) + '">' +
            '<input class="input" name="text" type="text" placeholder="Tarefa da Semana ' + w.weekNumber + '..." maxlength="300" required>' +
            '<button type="submit" class="btn btn-sm btn-primary">+</button>' +
          '</form>' +
        '</article>'
      );
    }).join('');

    return (
      '<div class="stack">' +
        '<div class="page-header">' +
          '<div>' +
            '<h1 class="page-title">Despejo</h1>' +
            '<p class="page-subtitle">Escreva o que está pensando e direcione para o mês ou semana que desejar. O que não for direcionado fica aguardando aqui.</p>' +
          '</div>' +
        '</div>' +

        '<section class="card card-soft dump-zone" data-drop-zone="dump" data-drop-key="geral">' +
          '<div class="row-wrap" style="justify-content:space-between;margin-bottom:8px;">' +
            '<h2 style="margin:0;font-family:var(--font-serif);font-size:24px;color:var(--bordo);">💭 Despejo</h2>' +
            '<span class="page-subtitle">Arraste para um mês ou direto para uma semana</span>' +
          '</div>' +
          '<form class="add-row" style="margin-top:0;margin-bottom:12px;" data-action="add-task" data-scope="dump" data-key="geral">' +
            '<input class="input" name="text" type="text" placeholder="Ex.: fazer pão, marcar dentista, comprar presente..." maxlength="300" required>' +
            '<button type="submit" class="btn btn-primary">+ Criar botão</button>' +
          '</form>' +
          '<div class="dump-tray">' + inboxChips + '</div>' +
        '</section>' +

        '<div class="row-wrap dump-months-row" aria-label="Meses de 2027">' + monthButtons + '</div>' +

        '<section class="card dump-month-tray" data-drop-zone="dump" data-drop-key="' + mIdx + '">' +
          '<div class="row-wrap card-head-between" style="margin-bottom:8px;">' +
            '<div>' +
              '<strong class="dump-weeks-title">' + esc(m.name) + '</strong>' +
              '<span class="page-subtitle"> · ' + esc(Cal.getZodiacForMonth(mIdx)) + ' · Itens do mês · deixe aqui ou arraste para uma semana</span>' +
            '</div>' +
            '<span class="pill-tag">' + monthItems.length + (monthItems.length === 1 ? ' item' : ' itens') + '</span>' +
          '</div>' +
          '<div class="dump-tray">' + monthChips + '</div>' +
        '</section>' +

        '<div class="grid-2">' + weekCards + '</div>' +
      '</div>'
    );
  }

  root.PlannerViewsMonth = {
    buildDayChunks: buildDayChunks,
    renderPlanejamentoMensalTab: renderPlanejamentoMensalTab,
    renderPlanejamentoSemanal: renderPlanejamentoSemanal,
    renderHabitosPage: renderHabitosPage,
    renderMonthBook: renderMonthBook
  };
})(window);
