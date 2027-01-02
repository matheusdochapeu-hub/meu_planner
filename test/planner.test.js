'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const Cal = require('../js/calendar2027.js');
const Sto = require('../js/storage.js');

describe('Calendário 2027, Feriados, Fases da Lua e Estações', () => {
  it('cobre todos os 12 meses de 2027 com quantidade correta de dias', () => {
    assert.equal(Cal.MONTHS.length, 12);
    const totalDays = Cal.MONTHS.reduce((acc, m) => acc + m.days, 0);
    assert.equal(totalDays, 365);
    assert.equal(Cal.MONTHS[1].days, 28); // 2027 não é bissexto
  });

  it('inclui feriados Nacionais, São Paulo Capital, Ribeirão Preto e São Carlos', () => {
    const scopes = new Set();
    Object.values(Cal.HOLIDAYS_2027).forEach((list) => {
      list.forEach((h) => scopes.add(h.scope));
    });
    assert.ok(scopes.has('nacional'));
    assert.ok(scopes.has('sp'));
    assert.ok(scopes.has('ribeirao'));
    assert.ok(scopes.has('saocarlos'));
    assert.equal(Cal.HOLIDAYS_2027['2027-01-20'][0].scope, 'ribeirao');
    assert.equal(Cal.HOLIDAYS_2027['2027-06-19'][0].scope, 'ribeirao');
    assert.equal(Cal.HOLIDAYS_2027['2027-01-25'][0].scope, 'sp');
    assert.equal(Cal.HOLIDAYS_2027['2027-07-09'][0].scope, 'sp');
    assert.equal(Cal.HOLIDAYS_2027['2027-08-15'][0].scope, 'saocarlos');
    assert.equal(Cal.HOLIDAYS_2027['2027-11-04'][0].scope, 'saocarlos');
  });

  it('marca estações do ano (Hemisfério Sul) e fases da lua em 2027', () => {
    assert.equal(Cal.getSeasonForDate('2027-02-01').key, 'verao');
    assert.equal(Cal.getSeasonForDate('2027-03-20').key, 'outono');
    assert.equal(Cal.getSeasonForDate('2027-06-21').key, 'inverno');
    assert.equal(Cal.getSeasonForDate('2027-09-23').key, 'primavera');
    assert.equal(Cal.getSeasonForDate('2027-12-22').key, 'verao');
    assert.ok(Object.keys(Cal.MOON_PHASES_2027).length >= 48);
    assert.equal(Cal.MOON_PHASES_2027['2027-01-22'].phase, 'cheia');
    const moonJan2 = Cal.getMoonCycleStatus('2027-01-02');
    assert.equal(moonJan2.currentName, 'Lua Minguante');
    assert.equal(moonJan2.dayOfPhase, 4);
    assert.equal(moonJan2.nextName, 'Lua Nova');
    assert.equal(moonJan2.daysUntilNext, 5);
    assert.equal(Cal.getZodiacForDate('2027-01-02').name, 'Capricórnio');
    assert.equal(Cal.getZodiacForDate('2027-01-20').name, 'Aquário');
    assert.ok(Cal.getZodiacForMonth(0).includes('Capricórnio'));
  });

  it('gera semanas numeradas do ano e semanas por mês', () => {
    const weeks = Cal.getYearWeeks2027();
    assert.ok(weeks.length >= 52);
    assert.equal(weeks[0].weekNumber, 1);
    assert.equal(weeks[0].startIso, '2026-12-28');
    const janWeeks = Cal.getMonthWeeks(0);
    assert.ok(janWeeks.length >= 4);
  });
});

describe('Estado padrão, Metas 2027, Métricas e Carrossel do Mês', () => {
  it('inicia com pelo menos 12 espaços de metas e menu completo na ordem padrão oficial', () => {
    const state = Sto.createDefaultState();
    assert.equal(state.goals.length, 12);
    const expectedOrder = [
      'inicio', 'metas', 'plano', 'calendario', 'anual', 'mensal',
      'habitos', 'visionboard', 'projetos', 'leituras', 'desejos', 'metricas', 'config'
    ];
    assert.deepEqual(state.menuItems.map((m) => m.id), expectedOrder);

    // Migração automática de estados antigos onde mensal/metricas ficaram após config e semanal ainda existia
    const legacy = Sto.sanitizeState({
      menuItems: [
        { id: 'inicio', label: 'Início', icon: '✦', visible: true, locked: true, custom: false },
        { id: 'semanal', label: 'Planejamento Semanal', icon: '📋', visible: true, locked: false, custom: false },
        { id: 'config', label: 'Configurações', icon: '⚙️', visible: true, locked: true, custom: false },
        { id: 'tab_extra', label: 'Extra', icon: '🌷', visible: true, locked: false, custom: true },
        { id: 'metricas', label: 'Métricas & Evolução', icon: '📊', visible: true, locked: false, custom: false }
      ]
    });
    assert.deepEqual(
      legacy.menuItems.map((m) => m.id),
      [
        'inicio', 'metas', 'plano', 'calendario', 'anual', 'mensal',
        'habitos', 'visionboard', 'projetos', 'leituras', 'desejos', 'metricas', 'tab_extra', 'config'
      ]
    );
  });

  it('calcula métricas mensais, anuais e evolução comparada entre períodos', () => {
    const state = Sto.createDefaultState();
    state.dailyTasks['2027-01-05'] = [
      { id: 't1', text: 'Feita', done: true },
      { id: 't2', text: 'Pendente', done: false }
    ];
    state.dailyTasks['2027-02-05'] = [
      { id: 't3', text: 'Feita 1', done: true },
      { id: 't4', text: 'Feita 2', done: true }
    ];
    state.habitLogs.hab_agua = { '2027-02-05': true };
    state.restLogs.rest_livre = { '2027-02-07': true };

    const cmp = Sto.computePeriodComparison(state, 1); // Fevereiro vs Janeiro
    assert.equal(cmp.currentMonth.done, 2);
    assert.equal(cmp.currentMonth.completionPct, 100);
    assert.equal(cmp.previousMonth.completionPct, 50);
    assert.equal(cmp.deltaCompletionPct, 50);
    assert.equal(cmp.currentMonth.restDays, 1);
    assert.equal(cmp.year.done, 3);
    assert.equal(cmp.year.pending, 1);
  });

  it('divide os dias do mês em blocos de 2 ou 3 dias por página no carrossel e renderiza todas as telas sem erro', () => {
    const coreCode = fs.readFileSync(path.join(__dirname, '../js/views-core.js'), 'utf8');
    const monthCode = fs.readFileSync(path.join(__dirname, '../js/views-month.js'), 'utf8');
    const sb = {
      window: {
        PlannerSecurity: require('../js/security.js'),
        PlannerCalendar2027: Cal,
        PlannerStorage: Sto
      }
    };
    vm.createContext(sb);
    vm.runInContext(coreCode, sb);
    vm.runInContext(monthCode, sb);

    const chunks3 = sb.window.PlannerViewsMonth.buildDayChunks(Cal.MONTHS[0], 3);
    assert.equal(chunks3.length, 11); // 31 dias -> 10*3 + 1
    assert.deepEqual(Array.from(chunks3[0]), [1, 2, 3]);
    assert.deepEqual(Array.from(chunks3[10]), [31]);

    const chunks2 = sb.window.PlannerViewsMonth.buildDayChunks(Cal.MONTHS[1], 2);
    assert.equal(chunks2.length, 14); // 28 dias -> 14*2

    const state = Sto.createDefaultState();
    state.goals[0].title = 'Meta Teste Sincronizada';
    const ui = { selectedDate: '2027-01-15', activeWeekId: 'w-3', activeMonth: 0, monthPage: 0, holidayFilter: 'all' };

    const core = sb.window.PlannerViewsCore;
    const monthV = sb.window.PlannerViewsMonth;
    const inicioHtml = core.renderInicio(state, ui);
    assert.ok(inicioHtml.includes('Olá, Scarlet ✨'));
    assert.ok(inicioHtml.includes('Ribeirão Preto - SP'));
    assert.ok(inicioHtml.includes('Entusiasmada'));
    assert.ok(inicioHtml.includes('Exausta'));
    assert.ok(inicioHtml.indexOf('Tarefas do Dia') < inicioHtml.indexOf('Como está seu humor hoje?'), 'Tarefas do Dia deve vir antes do Humor no Início');
    const inicioToday = core.renderInicio(state, { ...ui, selectedDate: Cal.getDefaultPlannerDate() });
    assert.ok(!inicioToday.includes('Voltar para hoje'), 'aviso Voltar para hoje não deve aparecer quando data é hoje');
    const otherDate = Cal.getDefaultPlannerDate() === '2027-03-15' ? '2027-03-16' : '2027-03-15';
    const inicioOther = core.renderInicio(state, { ...ui, selectedDate: otherDate });
    assert.ok(inicioOther.includes('Voltar para hoje'), 'aviso Voltar para hoje deve aparecer quando data != hoje');
    assert.ok(core.renderMetas(state).includes('Meta Teste Sincronizada'));
    assert.ok(core.renderPlanoAcao(state).includes('Meta Teste Sincronizada'));
    assert.ok(core.renderCalendarioAnual(state, ui).includes('Ribeirão Preto'));
    assert.ok(core.renderPlanejamentoAnual(state).includes('Janeiro'));
    assert.ok(core.renderVisionBoard(state, ui).includes('Vision Board'));
    const sanitized = Sto.sanitizeState({
      visionBoard: [{ id: 'vb_1', title: 'Paris', x: 150, y: -10, w: 999, rot: 80, z: 5, frame: 'recorte' }]
    });
    assert.equal(sanitized.visionBoard[0].x, 88);
    assert.equal(sanitized.visionBoard[0].y, 0);
    assert.equal(sanitized.visionBoard[0].w, 440);
    assert.equal(sanitized.visionBoard[0].rot, 30);
    assert.equal(sanitized.visionBoard[0].z, 5);
    assert.equal(sanitized.visionBoard[0].frame, 'recorte');
    assert.ok(core.renderProjetos(state).includes('Projetos'));
    assert.ok(core.renderLeituras(state).includes('Leituras'));
    assert.ok(core.renderDesejos(state).includes('Lista de Desejos'));
    assert.ok(core.renderMetricas(state, ui).includes('Métricas & Evolução'));
    assert.ok(core.renderTaskItems([], 'daily', '2027-01-15').includes('Nenhuma tarefa para este dia'));
    assert.ok(core.renderTaskItems([], 'weekly', 'w-3').includes('Nenhuma tarefa nesta semana'));
    assert.ok(core.renderTaskItems([], 'annual', '0').includes('Nenhuma tarefa neste mês ainda'));
    assert.ok(core.renderTaskItems([], 'goal-step', 'meta_1').includes('Nenhum passo ainda'));
    assert.ok(core.renderTaskItems([], 'project-task', 'p1').includes('Nenhuma atividade neste projeto ainda'));
    assert.ok(core.renderTaskItems([], 'custom', 'tab_1').includes('Nenhuma tarefa nesta página ainda'));
    const appSrc = fs.readFileSync(path.join(__dirname, '../js/app.js'), 'utf8');
    assert.ok(!/window\.(confirm|alert|prompt)\s*\(/.test(appSrc), 'js/app.js não deve usar window.confirm/alert/prompt');
    assert.ok(!/(?<![.\w])(confirm|alert|prompt)\s*\(/.test(appSrc), 'js/app.js não deve usar diálogos nativos');
    const htmlSrc = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
    const cssSrc = fs.readFileSync(path.join(__dirname, '../css/styles.css'), 'utf8');
    assert.ok(htmlSrc.includes('<dialog class="app-dialog" id="confirmDialog"'));
    assert.ok(htmlSrc.includes('<dialog class="app-dialog" id="installModal"'));
    assert.ok(cssSrc.includes(':focus-visible'));
    assert.ok(cssSrc.includes('prefers-reduced-motion: reduce'));
    assert.ok(core.renderConfig(state).includes('for="cfgOwnerName"'));
    assert.ok(core.renderMetricas(state, ui).includes('aria-label="Mês das métricas"'));
    assert.ok(core.renderConfig(state).includes('Backup Completo'));
    assert.ok(monthV.renderPlanejamentoSemanal(state, ui).includes('Semana 3 de 2027'));
    assert.ok(monthV.renderPlanejamentoMensalTab(state, ui).includes('💭 Despejo'));
    // Semana 5 (25/01 a 31/01) ou Semana 13 (29/03 a 04/04) picada entre Março e Abril aparece completa nos dois meses
    const marWeeks = Cal.getMonthWeeks(2).map((w) => w.weekNumber);
    const abrWeeks = Cal.getMonthWeeks(3).map((w) => w.weekNumber);
    assert.ok(marWeeks.includes(14) && abrWeeks.includes(14), 'semana picada deve aparecer nos dois meses com mesma numeração');
    assert.ok(monthV.renderHabitosPage(state).includes('Beber 2L de água'));
    const monthCoverHtml = monthV.renderMonthBook(state, { ...ui, monthPage: 0 });
    assert.ok(!monthCoverHtml.includes('CAPA DO MÊS'));
    assert.ok(!monthCoverHtml.includes('JAN · 2027'));
    assert.ok(!monthCoverHtml.includes('Trocar capa do mês'));
    assert.ok(monthCoverHtml.indexOf('<h1>Janeiro</h1>') >= 0 && monthCoverHtml.indexOf('<h1>Janeiro</h1>') < monthCoverHtml.indexOf('Capricórnio'));
    const monthOverviewHtml = monthV.renderMonthBook(state, { ...ui, monthPage: 1 });
    assert.ok(monthOverviewHtml.includes('Tarefas de Janeiro'));
    assert.ok(!monthOverviewHtml.includes('Dias de Descanso'));
    assert.ok(!monthOverviewHtml.includes('Resumo & Métricas de Janeiro'), 'Resumo & Métricas deve sair da visão mensal');
    const monthHabitsHtml = monthV.renderMonthBook(state, { ...ui, monthPage: 2 });
    assert.ok(monthHabitsHtml.includes('Hábitos do Mês · Janeiro'));
    assert.ok(monthHabitsHtml.includes('<th>Hábito</th>'));
    assert.ok(monthHabitsHtml.includes('data-field="habitsNote"'));
    assert.ok(!monthHabitsHtml.includes('Dias de Descanso'));
    const monthWeeksHtml = monthV.renderMonthBook(state, { ...ui, monthPage: 3 });
    assert.ok(monthWeeksHtml.includes('Planejamento Semanal de Janeiro'));
    assert.ok(monthWeeksHtml.includes('Semana 1'));
    assert.ok(monthWeeksHtml.includes('Semana 3'));
    assert.ok(monthWeeksHtml.includes('data-drop-zone="weekly" data-drop-key="w-1"'));
    assert.ok(monthWeeksHtml.includes('data-drop-zone="daily" data-drop-key="2027-01-01"'));
    assert.ok(monthWeeksHtml.includes('data-action="add-task" data-scope="weekly" data-key="w-1"'));
    assert.ok(monthV.renderMonthBook(state, { ...ui, monthPage: 4 }).includes('Planejamento Diário'));
    const lastJanPageIdx = 4 + chunks3.length; // última página do mês (Resumo & Métricas)
    const monthSummaryHtml = monthV.renderMonthBook(state, { ...ui, monthPage: lastJanPageIdx });
    assert.ok(monthSummaryHtml.includes('Resumo & Métricas de Janeiro'));
    assert.ok(monthSummaryHtml.includes('Aprender pelo caminho'));
  });

  it('gera a Roda da Fortuna das Emoções com as 5 famílias, 30 cores exatas e agregação ponderada por grupo', () => {
    assert.equal(Sto.MOOD_CATEGORIES.length, 5);
    const expectedGroupColors = {
      alegria: '#E6A82E',
      calma: '#3D8B85',
      tristeza: '#5B739E',
      medo: '#8B5F9E',
      raiva: '#C94A38'
    };
    Sto.MOOD_CATEGORIES.forEach((cat) => {
      assert.equal(cat.color, expectedGroupColors[cat.id]);
      assert.equal(cat.emotions.length, 6);
    });
    assert.equal(Object.keys(Sto.MOOD_BY_LABEL).length, 30);
    assert.equal(Sto.MOOD_BY_LABEL.Entusiasmada.color, '#F2B705');
    assert.equal(Sto.MOOD_BY_LABEL.Segura.color, '#2F6F73');
    assert.equal(Sto.MOOD_BY_LABEL.Leve.color, '#C5E3D8');
    assert.equal(Sto.MOOD_BY_LABEL.Leve.borderColor, '#3D8B85');
    assert.equal(Sto.MOOD_BY_LABEL.Decepcionada.color, '#394B63');
    assert.equal(Sto.MOOD_BY_LABEL.Pressionada.color, '#4A2B5C');
    assert.equal(Sto.MOOD_BY_LABEL.Exausta.color, '#6E3B3B');

    const state = Sto.createDefaultState();
    state.moods['2027-01-02'] = ['Entusiasmada', 'Grata', 'Serena'];
    state.moods['2027-01-03'] = ['Preocupada', 'radiante']; // inclui legado radiante -> Entusiasmada
    state.moods['2027-02-10'] = ['Exausta'];

    const janMood = Sto.computeMoodAnalytics(state, 0);
    assert.equal(janMood.totalDays, 2);
    assert.equal(janMood.totalMarks, 5);
    assert.equal(janMood.dominantGroup.id, 'alegria');
    assert.equal(janMood.dominantGroup.count, 3);
    assert.equal(janMood.dominantGroup.pct, 60);
    assert.equal(janMood.byDate['2027-01-02'].groups.length, 2);
    assert.equal(janMood.byDate['2027-01-02'].dominantGroupId, 'alegria');

    const yearMood = Sto.computeMoodAnalytics(state, 'year');
    assert.equal(yearMood.totalDays, 3);
    assert.equal(yearMood.totalMarks, 6);

    const coreCode = fs.readFileSync(path.join(__dirname, '../js/views-core.js'), 'utf8');
    const sb = {
      window: {
        PlannerSecurity: require('../js/security.js'),
        PlannerCalendar2027: Cal,
        PlannerStorage: Sto
      }
    };
    vm.createContext(sb);
    vm.runInContext(coreCode, sb);
    const core = sb.window.PlannerViewsCore;

    const metricsHtml = core.renderMetricas(state, { selectedDate: '2027-01-02', metricsMonth: 0, moodWheelScope: 'month' });
    assert.ok(metricsHtml.includes('Roda da Fortuna das Emoções'));
    assert.ok(metricsHtml.includes('fortune-wheel-svg'));
    assert.ok(metricsHtml.includes('#E6A82E'));
    assert.ok(metricsHtml.includes('#3D8B85'));
    assert.ok(metricsHtml.includes('#5B739E'));
    assert.ok(metricsHtml.includes('#8B5F9E'));
    assert.ok(metricsHtml.includes('#C94A38'));
    assert.ok(metricsHtml.includes('#2F6F73'));
    assert.ok(metricsHtml.includes('Mapa cromático de Janeiro'));

    const selectedHtml = core.renderMetricas(state, {
      selectedDate: '2027-01-02',
      metricsMonth: 0,
      moodWheelScope: 'month',
      wheelSelected: { kind: 'emotion', key: 'Entusiasmada' }
    });
    assert.ok(selectedHtml.includes('Brilho máximo, impulso'));
    assert.ok(selectedHtml.includes('2 registros'));

    const yearHtml = core.renderMetricas(state, { selectedDate: '2027-01-02', metricsMonth: 0, moodWheelScope: 'year' });
    assert.ok(yearHtml.includes('Mapa cromático de 2027'));
  });

  it('suporta botões rápidos diários (Água, Alimentação, Remédios, Exercício Físico, Sexo) editáveis no Início, Planejamento Diário e Métricas', () => {
    const state = Sto.createDefaultState();
    assert.equal(state.dailyTrackers.length, 5);
    assert.deepEqual(
      state.dailyTrackers.map((t) => `${t.emoji} ${t.label}`),
      ['🥤 Água', '🥗 Alimentação', '💊 Remédios', '🏃🏻‍♀️ Exercício Físico', '🔥 Sexo']
    );

    // Customização: editar, acrescentar e sanitizar (preservando emoji composto 🏃🏻‍♀️)
    state.dailyTrackers.push({ id: 'dt_meditacao', emoji: '🧘‍♀️', label: 'Meditação' });
    state.dailyTrackerLogs.dt_agua = { '2027-01-01': true, '2027-01-02': true, '2027-02-01': true };
    state.dailyTrackerLogs.dt_exercicio = { '2027-01-02': true };
    state.dailyTrackerLogs.dt_meditacao = { '2027-01-02': true };

    const restored = Sto.parseBackupJson(JSON.stringify(Sto.exportBackupPayload(state)));
    assert.equal(restored.dailyTrackers.length, 6);
    assert.equal(restored.dailyTrackers[3].emoji, '🏃🏻‍♀️');
    assert.equal(restored.dailyTrackerLogs.dt_agua['2027-01-02'], true);

    const janM = Sto.computeDailyTrackerMetrics(restored, 0);
    assert.equal(janM.totalMonthMarks, 4);
    assert.equal(janM.totalYearMarks, 5);
    const aguaJan = janM.items.find((x) => x.id === 'dt_agua');
    assert.equal(aguaJan.monthCount, 2);
    assert.equal(aguaJan.yearCount, 3);

    const febM = Sto.computeDailyTrackerMetrics(restored, 1);
    const aguaFeb = febM.items.find((x) => x.id === 'dt_agua');
    assert.equal(aguaFeb.monthCount, 1);
    assert.equal(aguaFeb.deltaCount, -1);

    const coreCode = fs.readFileSync(path.join(__dirname, '../js/views-core.js'), 'utf8');
    const monthCode = fs.readFileSync(path.join(__dirname, '../js/views-month.js'), 'utf8');
    const sb = {
      window: {
        PlannerSecurity: require('../js/security.js'),
        PlannerCalendar2027: Cal,
        PlannerStorage: Sto
      }
    };
    vm.createContext(sb);
    vm.runInContext(coreCode, sb);
    vm.runInContext(monthCode, sb);

    const ui = { selectedDate: '2027-01-02', activeMonth: 0, monthPage: 4, metricsMonth: 0 };
    const inicioHtml = sb.window.PlannerViewsCore.renderInicio(restored, ui);
    const dailyHtml = sb.window.PlannerViewsMonth.renderMonthBook(restored, ui);
    const metricsHtml = sb.window.PlannerViewsCore.renderMetricas(restored, ui);
    const editorHtml = sb.window.PlannerViewsCore.renderTrackerEditorBody(restored);
    const htmlSrc = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');

    assert.ok(htmlSrc.includes('<dialog class="app-dialog" id="trackerEditorDialog"'));
    // Botões exibem apenas o emoji dentro do <button>, com title/aria-label da categoria
    assert.ok(inicioHtml.includes('data-action="toggle-daily-tracker" data-tracker="dt_agua" data-date="2027-01-02" title="Água" aria-label="Água em 02/01" aria-pressed="true">🥤</button>'));
    assert.ok(
      inicioHtml.indexOf('Como está seu humor hoje?') < inicioHtml.indexOf('Botões rápidos do dia') &&
      inicioHtml.indexOf('Botões rápidos do dia') < inicioHtml.indexOf('Controle de Hábitos do Dia'),
      'Botões rápidos do dia devem ficar logo acima do Controle de Hábitos no Início'
    );
    assert.ok(dailyHtml.includes('data-action="toggle-daily-tracker" data-tracker="dt_exercicio" data-date="2027-01-02" title="Exercício Físico" aria-label="Exercício Físico em 02/01" aria-pressed="true">🏃🏻‍♀️</button>'));
    assert.ok(dailyHtml.includes('data-action="toggle-daily-tracker" data-tracker="dt_sexo" data-date="2027-01-02" title="Sexo" aria-label="Sexo em 02/01" aria-pressed="false">🔥</button>'));
    assert.ok(metricsHtml.includes('Check-ins Diários · Janeiro'));
    assert.ok(metricsHtml.includes('Exercício Físico'));
    assert.ok(metricsHtml.includes('Meditação'));
    assert.ok(editorHtml.includes('data-action="add-daily-tracker"'));
    assert.ok(editorHtml.includes('data-action="delete-daily-tracker"'));
    assert.ok(htmlSrc.includes('data-action="restore-default-trackers"'));
    const undoHtml = sb.window.PlannerViewsCore.renderTrackerEditorBody(restored, { tracker: { id: 'dt_agua', label: 'Água' } });
    assert.ok(undoHtml.includes('data-action="undo-delete-tracker"'));
    const appSrc = fs.readFileSync(path.join(__dirname, '../js/app.js'), 'utf8');
    const toggleBlock = appSrc.slice(appSrc.indexOf("action === 'toggle-daily-tracker'"), appSrc.indexOf("action === 'open-tracker-editor'"));
    assert.ok(toggleBlock.includes('persist(false)') && !toggleBlock.includes('persist(true)'), 'toggle-daily-tracker não deve re-renderizar a tela inteira');

    // Migração automática para restaurar botão de Água caso tenha faltado em estados antigos (v1)
    const legacyNoWater = Sto.sanitizeState({
      dailyTrackers: [
        { id: 'dt_alimentacao', emoji: '🥗', label: 'Alimentação' },
        { id: 'dt_remedios', emoji: '💊', label: 'Remédios' }
      ]
    });
    assert.equal(legacyNoWater.dailyTrackers[0].id, 'dt_agua');
    assert.equal(legacyNoWater.dailyTrackers[0].emoji, '🥤');
    assert.equal(legacyNoWater.dailyTrackerVersion, 2);

    // Em estados já na versão 2, remoção explícita pelo usuário é respeitada
    const v2RemovedWater = Sto.sanitizeState({
      dailyTrackerVersion: 2,
      dailyTrackers: [
        { id: 'dt_alimentacao', emoji: '🥗', label: 'Alimentação' }
      ]
    });
    assert.equal(v2RemovedWater.dailyTrackers.length, 1);
    assert.equal(v2RemovedWater.dailyTrackers[0].id, 'dt_alimentacao');
  });

  it('cria e persiste o marca-páginas estilo DarkSide Books com 5 artes e navegação direta pela página inicial', () => {
    assert.equal(Sto.BOOKMARK_STYLES.length, 5);
    assert.deepEqual(
      Sto.BOOKMARK_STYLES.map((s) => s.id),
      ['corvo', 'rosa', 'tarot', 'morte', 'adaga']
    );

    const state = Sto.createDefaultState();
    state.bookmark = {
      style: 'morte',
      target: {
        mode: 'month',
        activeTab: 'inicio',
        activeMonth: 2,
        monthPage: 5,
        activeWeekId: 'w-10',
        mensalTabMonth: 2,
        selectedDate: '2027-03-08',
        label: 'Março · Diário (7 a 9)',
        sublabel: 'Página 6 de 14',
        placedAt: '2027-01-02T14:00:00.000Z'
      }
    };

    const restored = Sto.parseBackupJson(JSON.stringify(Sto.exportBackupPayload(state)));
    assert.equal(restored.bookmark.style, 'morte');
    assert.equal(restored.bookmark.target.mode, 'month');
    assert.equal(restored.bookmark.target.activeMonth, 2);
    assert.equal(restored.bookmark.target.monthPage, 5);
    assert.equal(restored.bookmark.target.label, 'Março · Dias 7 a 9');

    // Estilo inválido faz fallback seguro para 'corvo'
    const fallback = Sto.sanitizeState({ bookmark: { style: 'invalido', target: null } });
    assert.equal(fallback.bookmark.style, 'corvo');
    assert.equal(fallback.bookmark.target, null);

    const coreCode = fs.readFileSync(path.join(__dirname, '../js/views-core.js'), 'utf8');
    const sb = {
      window: {
        PlannerSecurity: require('../js/security.js'),
        PlannerCalendar2027: Cal,
        PlannerStorage: Sto
      }
    };
    vm.createContext(sb);
    vm.runInContext(coreCode, sb);
    const core = sb.window.PlannerViewsCore;

    const sideHomeHtml = core.renderBookmarkSideTab(restored, { mode: 'tab', activeTab: 'inicio' }, false);
    assert.ok(sideHomeHtml.includes('month-tab-bookmark'));
    assert.ok(sideHomeHtml.includes('data-action="bookmark-tab-click"'));
    assert.ok(sideHomeHtml.includes('icons/bm-morte.jpg'));
    assert.ok(!sideHomeHtml.includes('ds-bm-side-pill'), 'marca-página lateral deve ser minimalista sem selo de texto');
    assert.ok(sideHomeHtml.includes('Março · Dias 7 a 9'));
    Sto.BOOKMARK_STYLES.forEach((st) => {
      assert.ok(fs.existsSync(path.join(__dirname, '..', st.image)), `imagem ${st.image} deve existir`);
    });

    const sideMobHtml = core.renderBookmarkSideTab(restored, { mode: 'tab', activeTab: 'inicio' }, true);
    assert.ok(sideMobHtml.includes('month-tab-bookmark-mobile'));

    const galleryHereHtml = core.renderBookmarkStyleGallery(restored, { mode: 'month', activeMonth: 2, monthPage: 5 });
    assert.ok(galleryHereHtml.includes('MARCA-PÁGINA ESTÁ NESTA PÁGINA'));
    assert.ok(galleryHereHtml.includes('data-action="clear-bookmark"'));

    const galleryOtherHtml = core.renderBookmarkStyleGallery(restored, { mode: 'tab', activeTab: 'leituras' });
    assert.ok(galleryOtherHtml.includes('data-action="place-bookmark"'));
    assert.ok(galleryOtherHtml.includes('data-action="jump-to-bookmark"'));
    assert.ok(galleryOtherHtml.includes('Corvo &amp; Lua'));
    assert.ok(galleryOtherHtml.includes('Rosa Sangue'));
    assert.ok(galleryOtherHtml.includes('Arcano Lunar'));
    assert.ok(galleryOtherHtml.includes('Memento Mori'));
    assert.ok(galleryOtherHtml.includes('Adaga Estelar'));

    const htmlSrc = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
    assert.ok(!htmlSrc.includes('id="bookmarkMount"'), 'barra superior de marca-página deve ter sido removida');
    assert.ok(htmlSrc.includes('id="bookmarkStyleDialog"'));
  });

  it('renomeia Planejamento Mensal para Despejo e oferece Despejo Geral acima dos meses arrastável para qualquer mês ou semana', () => {
    const state = Sto.createDefaultState();
    const menuMensal = state.menuItems.find((m) => m.id === 'mensal');
    assert.equal(menuMensal.label, 'Despejo');

    // Migra nome antigo 'Planejamento Mensal' para 'Despejo' em backups/localStorage
    const migrated = Sto.sanitizeState({
      menuItems: [
        { id: 'inicio', label: 'Início', icon: '✦', visible: true, locked: true, custom: false },
        { id: 'mensal', label: 'Planejamento Mensal', icon: '📆', visible: true, locked: false, custom: false },
        { id: 'config', label: 'Configurações', icon: '⚙️', visible: true, locked: true, custom: false }
      ],
      brainDump: {
        geral: [{ id: 't_g1', text: 'Organizar armário', done: false }],
        '0': [{ id: 't_m1', text: 'Marcar dentista', done: false }]
      }
    });
    assert.equal(migrated.menuItems.find((m) => m.id === 'mensal').label, 'Despejo');
    assert.equal(migrated.brainDump.geral.length, 1);
    assert.equal(migrated.brainDump.geral[0].text, 'Organizar armário');

    const coreCode = fs.readFileSync(path.join(__dirname, '../js/views-core.js'), 'utf8');
    const monthCode = fs.readFileSync(path.join(__dirname, '../js/views-month.js'), 'utf8');
    const sb = {
      window: {
        PlannerSecurity: require('../js/security.js'),
        PlannerCalendar2027: Cal,
        PlannerStorage: Sto
      }
    };
    vm.createContext(sb);
    vm.runInContext(coreCode, sb);
    vm.runInContext(monthCode, sb);
    const monthV = sb.window.PlannerViewsMonth;

    const janHtml = monthV.renderPlanejamentoMensalTab(migrated, { mensalTabMonth: 0 });
    assert.ok(janHtml.includes('<h1 class="page-title">Despejo</h1>'));
    assert.ok(!janHtml.includes('Despejo Geral'), 'não deve haver botão ou título Despejo Geral separado');
    assert.ok(!janHtml.includes('Despejo de Janeiro'), 'não deve haver Despejo do mês separado');
    assert.ok(janHtml.indexOf('data-drop-key="geral"') < janHtml.indexOf('data-month="0"'), 'área fixa Despejo deve ficar acima dos botões dos meses');
    assert.ok(janHtml.includes('Organizar armário'), 'itens não direcionados permanecem visíveis na área fixa Despejo');
    assert.ok(janHtml.includes('Marcar dentista'), 'itens direcionados ao mês aparecem na área do mês');
    assert.ok(janHtml.includes('data-month="2" data-drop-zone="dump" data-drop-key="2"'));
    assert.ok(janHtml.includes('Direcionar para um mês'));
    assert.ok(janHtml.includes('Direcionar para semana de Janeiro'));
  });

  it('exibe estações apenas no 1º dia de cada estação sem barras e redireciona ao Início ao clicar no dia do Calendário Anual', () => {
    const state = Sto.createDefaultState();
    const coreCode = fs.readFileSync(path.join(__dirname, '../js/views-core.js'), 'utf8');
    const monthCode = fs.readFileSync(path.join(__dirname, '../js/views-month.js'), 'utf8');
    const appCode = fs.readFileSync(path.join(__dirname, '../js/app.js'), 'utf8');
    const sb = {
      window: {
        PlannerSecurity: require('../js/security.js'),
        PlannerCalendar2027: Cal,
        PlannerStorage: Sto
      }
    };
    vm.createContext(sb);
    vm.runInContext(coreCode, sb);
    vm.runInContext(monthCode, sb);

    const calHtml = sb.window.PlannerViewsCore.renderCalendarioAnual(state, { holidayFilter: 'all', selectedDate: '2027-01-01' });
    assert.ok(!calHtml.includes('season-bar'), 'não deve haver barras de estação abaixo das datas');
    assert.ok(!calHtml.includes('Dia selecionado:'), 'não deve exibir cartão intermediário de confirmação');
    assert.equal((calHtml.match(/class="cal-season-tag"/g) || []).length, 4, 'apenas os 4 primeiros dias de estação devem ser marcados');

    const monthCalHtml = sb.window.PlannerViewsMonth.renderMonthBook(state, { activeMonth: 2, monthPage: 1, selectedDate: '2027-03-20' });
    assert.ok(!monthCalHtml.includes('season-bar'), 'calendário mensal também não deve ter barras de estação');
    assert.equal((monthCalHtml.match(/class="cal-season-tag"/g) || []).length, 1, 'Março deve marcar apenas o início do Outono');

    const pickCalIdx = appCode.indexOf("if (action === 'pick-cal-day')");
    const pickCalBlock = appCode.slice(pickCalIdx, pickCalIdx + 360);
    assert.ok(pickCalBlock.includes("ui.mode = 'tab'"));
    assert.ok(pickCalBlock.includes("ui.activeTab = 'inicio'"));
  });

  it('exibe fases da lua na legenda mensal e suporta emojis/datas editáveis no calendário (férias, aniversário, reunião, feriado)', () => {
    const state = Sto.createDefaultState();
    assert.deepEqual(
      state.calendarCategories.map((c) => c.emoji),
      ['⛱️', '🎂', '🎯', '🎉']
    );
    assert.equal(state.calendarCategories[2].label, 'Reunião mensal de planejamento');

    state.calendarEvents.push(
      { id: 'cev_1', date: '2027-01-10', endDate: '2027-01-12', categoryId: 'cat_ferias', title: 'Férias na praia' },
      { id: 'cev_2', date: '2027-01-16', endDate: '2027-01-16', categoryId: 'cat_aniversario', title: 'Aniversário da Scarlet' },
      { id: 'cev_3', date: '2027-01-30', endDate: '2027-01-30', categoryId: 'cat_reuniao', title: '' }
    );

    const backup = Sto.exportBackupPayload(state);
    const restored = Sto.parseBackupJson(JSON.stringify(backup));
    assert.equal(restored.calendarEvents.length, 3);
    assert.equal(Sto.getCalendarEventsForDate(restored, '2027-01-11')[0].emoji, '⛱️');
    assert.equal(Sto.getCalendarEventsForDate(restored, '2027-01-16')[0].title, 'Aniversário da Scarlet');
    assert.equal(Sto.getCalendarEventsForDate(restored, '2027-01-30')[0].title, 'Reunião mensal de planejamento');

    const coreCode = fs.readFileSync(path.join(__dirname, '../js/views-core.js'), 'utf8');
    const monthCode = fs.readFileSync(path.join(__dirname, '../js/views-month.js'), 'utf8');
    const sb = {
      window: {
        PlannerSecurity: require('../js/security.js'),
        PlannerCalendar2027: Cal,
        PlannerStorage: Sto
      }
    };
    vm.createContext(sb);
    vm.runInContext(coreCode, sb);
    vm.runInContext(monthCode, sb);

    const core = sb.window.PlannerViewsCore;
    const calHtml = core.renderCalendarioAnual(restored, { holidayFilter: 'all', selectedDate: '2027-01-16' });
    assert.ok(calHtml.includes('data-action="open-cal-events"'));
    assert.ok(calHtml.includes('🌑 07/01 Nova · 🌓 15/01 Crescente · 🌕 22/01 Cheia · 🌗 29/01 Minguante'));
    assert.ok(calHtml.includes('⛱️ 10/01 a 12/01 Férias na praia'));
    assert.ok(calHtml.includes('🎂 16/01 Aniversário da Scarlet'));
    assert.ok(calHtml.includes('🎯 30/01 Reunião mensal de planejamento'));

    const inicioHtml = core.renderInicio(restored, { selectedDate: '2027-01-16' });
    assert.ok(inicioHtml.includes('🎂 Aniversário da Scarlet'));

    const dlgEventsHtml = core.renderCalendarEventsDialogBody(restored, { tab: 'events' });
    assert.ok(dlgEventsHtml.includes('data-action="add-cal-event"'));
    assert.ok(dlgEventsHtml.includes('data-action="delete-cal-event"'));

    const dlgCatsHtml = core.renderCalendarEventsDialogBody(restored, { tab: 'categories' });
    assert.ok(dlgCatsHtml.includes('data-action="add-cal-category"'));
    assert.ok(dlgCatsHtml.includes('data-action="delete-cal-category"'));
    assert.ok(dlgCatsHtml.includes('data-action="restore-default-cal-categories"'));

    const anualHtml = core.renderPlanejamentoAnual(restored, { selectedDate: '2027-01-16' });
    assert.ok(anualHtml.includes('class="cal-grid"'));
    assert.ok(anualHtml.includes('class="annual-tasks-box"'));
    assert.ok(anualHtml.indexOf('class="cal-grid"') < anualHtml.indexOf('class="annual-tasks-box"'), 'calendário mensal deve aparecer acima da caixa de tarefas do mês');
    assert.ok(anualHtml.includes('data-action="pick-cal-day" data-date="2027-01-16"'));
    assert.ok(anualHtml.includes('data-action="open-cal-events" data-month="0" data-category="cat_ferias"'));
    assert.ok(anualHtml.includes('data-action="open-cal-events" data-month="0" data-category="cat_aniversario"'));
    assert.ok(anualHtml.includes('data-action="open-cal-events" data-month="0" data-category="cat_reuniao"'));
    assert.ok(anualHtml.includes('data-action="open-cal-events" data-month="0" data-category="cat_feriado"'));
    assert.ok(anualHtml.includes('🎂 16/01 Aniversário da Scarlet'));

    const dlgFromMonthHtml = core.renderCalendarEventsDialogBody(restored, { tab: 'events', monthIndex: 2, defaultCategoryId: 'cat_aniversario', defaultDate: '2027-03-01' });
    assert.ok(dlgFromMonthHtml.includes('data-action="add-cal-event-to-month" data-month="2"'));
    assert.ok(dlgFromMonthHtml.includes('+ Só em Março'));

    // Área Emagrecimento no final de Métricas & Evolução (pronta para PDF/foto de bioimpedância)
    restored.bioimpedanceEntries.push({
      id: 'bio_1',
      date: '2027-01-02',
      sourceName: 'bio_jan.pdf',
      sourceKind: 'pdf',
      previewDataUrl: '',
      weightKg: '62,4',
      bodyFatPct: '24,5',
      muscleMassKg: '25,1',
      visceralFat: '5',
      notes: 'Avaliação inicial'
    });
    const backupWithBio = Sto.parseBackupJson(JSON.stringify(Sto.exportBackupPayload(restored)));
    assert.equal(backupWithBio.bioimpedanceEntries.length, 1);
    assert.equal(backupWithBio.bioimpedanceEntries[0].weightKg, '62,4');

    const metricsWithBioHtml = core.renderMetricas(backupWithBio, { metricsMonth: 0, selectedDate: '2027-01-02' });
    assert.ok(metricsWithBioHtml.includes('id="emagrecimentoSection"'));
    assert.ok(metricsWithBioHtml.indexOf('Evolução Mês a Mês') < metricsWithBioHtml.indexOf('id="emagrecimentoSection"'), 'Emagrecimento deve ficar no final de Métricas & Evolução');
    assert.ok(metricsWithBioHtml.includes('data-action="upload-bio-pdf"'));
    assert.ok(metricsWithBioHtml.includes('data-action="upload-bio-photo"'));
    assert.ok(metricsWithBioHtml.includes('62,4 kg'));

    const homeCleanHtml = core.renderInicio(backupWithBio, { selectedDate: '2027-01-02' });
    assert.ok(homeCleanHtml.includes('data-action="pick-main-cover"'));
    assert.ok(!homeCleanHtml.includes('Abrir Janeiro'), 'não deve exibir botão Abrir Janeiro na capa');
    assert.ok(!homeCleanHtml.includes('Capa principal</label>'), 'não deve exibir botão Capa principal separado');
  });

  it('oferece paleta fixa com >= 24 cores variadas por mês em Configurações e aplica no planner inteiro', () => {
    assert.ok(Sto.MONTH_COLOR_PALETTE.length >= 24, 'paleta deve ter pelo menos 24 cores');
    const uniqueHex = new Set(Sto.MONTH_COLOR_PALETTE.map((c) => c.hex.toUpperCase()));
    assert.equal(uniqueHex.size, Sto.MONTH_COLOR_PALETTE.length);

    const state = Sto.createDefaultState();
    state.monthColors['0'] = '#3D8B85';
    state.monthColors['6'] = '#2B5B9E';
    const restored = Sto.parseBackupJson(JSON.stringify(Sto.exportBackupPayload(state)));
    assert.equal(Sto.getMonthColor(restored, 0), '#3D8B85');
    assert.equal(Sto.getMonthColor(restored, 6), '#2B5B9E');

    const coreCode = fs.readFileSync(path.join(__dirname, '../js/views-core.js'), 'utf8');
    const monthCode = fs.readFileSync(path.join(__dirname, '../js/views-month.js'), 'utf8');
    const sb = {
      window: {
        PlannerSecurity: require('../js/security.js'),
        PlannerCalendar2027: Cal,
        PlannerStorage: Sto
      }
    };
    vm.createContext(sb);
    vm.runInContext(coreCode, sb);
    vm.runInContext(monthCode, sb);

    const cfgHtml = sb.window.PlannerViewsCore.renderConfig(restored);
    assert.ok(cfgHtml.includes('Cores dos Meses'));
    assert.ok(cfgHtml.includes('data-action="set-month-color" data-month="0" data-color="#3D8B85"'));
    assert.ok(cfgHtml.includes('data-action="reset-month-colors"'));

    const janCoverHtml = sb.window.PlannerViewsMonth.renderMonthBook(restored, { activeMonth: 0, monthPage: 0 });
    assert.ok(janCoverHtml.includes('#3D8B85'), 'capa do mês deve usar a cor escolhida');

    const calHtml = sb.window.PlannerViewsCore.renderCalendarioAnual(restored, { holidayFilter: 'all', selectedDate: '2027-01-02' });
    assert.ok(calHtml.includes('color:#3D8B85;'), 'Calendário Anual deve refletir a cor do mês');

    const metHtml = sb.window.PlannerViewsCore.renderMetricas(restored, { metricsMonth: 0, selectedDate: '2027-01-02' });
    assert.ok(metHtml.includes('background:#3D8B85;'), 'barras de Métricas devem refletir a cor do mês');

    // Réplica sincronizada dentro do mês (mesmas tarefas anuais, botões rápidos e calendário, sem tabelas de hábitos/descanso)
    restored.annualTasks['0'].push({ id: 't_sync1', text: 'Viagem sincronizada', done: false });
    const monthOverviewHtml = sb.window.PlannerViewsMonth.renderMonthBook(restored, { activeMonth: 0, monthPage: 1, selectedDate: '2027-01-02' });
    assert.ok(monthOverviewHtml.includes('class="annual-month-split"'));
    assert.ok(monthOverviewHtml.includes('Tarefas de Janeiro'));
    assert.ok(monthOverviewHtml.includes('Viagem sincronizada'));
    assert.ok(monthOverviewHtml.includes('data-action="open-cal-events" data-month="0" data-category="cat_ferias"'));
    assert.ok(!monthOverviewHtml.includes('Rastreador de Hábitos ·'), 'não deve exibir Rastreador de Hábitos na página do calendário do mês');
    assert.ok(!monthOverviewHtml.includes('Dias de Descanso ·'), 'não deve exibir Dias de Descanso na página do calendário do mês');
  });

  it('exibe 01/01 Sexta, sentimento do dia antes dos botões e hábitos direcionados depois das tarefas no Planejamento Diário', () => {
    const state = Sto.createDefaultState();
    state.moods['2027-01-01'] = ['Entusiasmada'];
    state.habits.push({
      id: 'hab_sexta',
      name: 'Treino de Sexta',
      frequency: 1,
      trigger: '',
      reward: '',
      minViable: '',
      days: [4] // Sexta-feira apenas
    });

    const restored = Sto.parseBackupJson(JSON.stringify(Sto.exportBackupPayload(state)));
    assert.deepEqual(Array.from(restored.habits.find((h) => h.id === 'hab_sexta').days), [4]);
    assert.equal(Sto.isHabitActiveForDate(restored.habits.find((h) => h.id === 'hab_sexta'), '2027-01-01'), true);
    assert.equal(Sto.isHabitActiveForDate(restored.habits.find((h) => h.id === 'hab_sexta'), '2027-01-02'), false);

    const coreCode = fs.readFileSync(path.join(__dirname, '../js/views-core.js'), 'utf8');
    const monthCode = fs.readFileSync(path.join(__dirname, '../js/views-month.js'), 'utf8');
    const sb = {
      window: {
        PlannerSecurity: require('../js/security.js'),
        PlannerCalendar2027: Cal,
        PlannerStorage: Sto
      }
    };
    vm.createContext(sb);
    vm.runInContext(coreCode, sb);
    vm.runInContext(monthCode, sb);

    const dailyHtml = sb.window.PlannerViewsMonth.renderMonthBook(restored, { activeMonth: 0, monthPage: 4, selectedDate: '2027-01-01' });
    assert.ok(dailyHtml.includes('01/01 Sexta'));
    assert.ok(dailyHtml.includes('02/01 Sábado'));
    const jan1Start = dailyHtml.indexOf('01/01 Sexta');
    const jan2Start = dailyHtml.indexOf('02/01 Sábado');
    const jan1Block = dailyHtml.slice(jan1Start, jan2Start);
    const jan2Block = dailyHtml.slice(jan2Start);

    assert.ok(jan1Block.includes('Entusiasmada'));
    assert.ok(jan1Block.indexOf('daily-mood-pills') < jan1Block.indexOf('daily-tracker-row'), 'sentimento deve aparecer antes dos botões rápidos');
    assert.ok(jan1Block.includes('Treino de Sexta'));
    assert.ok(jan1Block.indexOf('add-task') < jan1Block.indexOf('daily-habits-box'), 'hábitos devem aparecer depois das tarefas');

    assert.ok(!jan2Block.includes('daily-mood-pills'), 'dia sem humor marcado deve ficar em branco antes dos botões');
    assert.ok(!jan2Block.includes('Treino de Sexta'), 'hábito direcionado só para Sexta não deve aparecer no Sábado');

    // Rastreador de Hábitos: pergunta inicial, cadastro e grade mensal antes dos descansos
    restored.habitsIntention = 'Dormir melhor e me movimentar';
    restored.habitLogs.hab_sexta = { '2027-01-01': true };
    const habPage = sb.window.PlannerViewsMonth.renderHabitosPage(Sto.parseBackupJson(JSON.stringify(Sto.exportBackupPayload(restored))));
    const qIdx = habPage.indexOf('O que quero construir de hábitos e cuidados em 2027?');
    assert.ok(qIdx > 0);
    assert.ok(habPage.includes('Dormir melhor e me movimentar'));
    assert.ok(qIdx < habPage.indexOf('data-action="add-habit"'));
    assert.ok(habPage.indexOf('Rastreamento Mensal dos Hábitos') < habPage.indexOf('Descanso e autocuidado'));
    assert.equal((habPage.match(/class="hm-month"/g) || []).length, 12);
    assert.ok(habPage.includes('hm-cell is-done'));
    assert.ok(habPage.includes('<th class="hm-day-head">Dia</th>'));
    assert.ok(habPage.includes('<th class="hm-col-head"'));
    assert.ok(habPage.includes('<th class="hm-day-num" scope="row">1</th>'));
  });
});
