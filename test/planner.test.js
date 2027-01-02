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
  it('inicia com pelo menos 12 espaços de metas e menu completo', () => {
    const state = Sto.createDefaultState();
    assert.equal(state.goals.length, 12);
    const ids = state.menuItems.map((m) => m.id);
    ['inicio', 'metas', 'plano', 'calendario', 'anual', 'semanal', 'habitos', 'visionboard', 'projetos', 'leituras', 'desejos', 'config'].forEach((reqId) => {
      assert.ok(ids.includes(reqId), `menu deve incluir ${reqId}`);
    });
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
    assert.ok(inicioHtml.includes('Olá, Scarlet.'));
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
    assert.ok(monthV.renderPlanejamentoMensalTab(state, ui).includes('Despejo de Janeiro'));
    // Semana 5 (25/01 a 31/01) ou Semana 13 (29/03 a 04/04) picada entre Março e Abril aparece completa nos dois meses
    const marWeeks = Cal.getMonthWeeks(2).map((w) => w.weekNumber);
    const abrWeeks = Cal.getMonthWeeks(3).map((w) => w.weekNumber);
    assert.ok(marWeeks.includes(14) && abrWeeks.includes(14), 'semana picada deve aparecer nos dois meses com mesma numeração');
    assert.ok(monthV.renderHabitosPage(state).includes('Beber 2L de água'));
    assert.ok(monthV.renderMonthBook(state, { ...ui, monthPage: 0 }).includes('CAPA DO MÊS'));
    assert.ok(monthV.renderMonthBook(state, { ...ui, monthPage: 1 }).includes('Dias de Descanso'));
    assert.ok(monthV.renderMonthBook(state, { ...ui, monthPage: 2 }).includes('Planejamento Semanal de Janeiro'));
    assert.ok(monthV.renderMonthBook(state, { ...ui, monthPage: 3 }).includes('Planejamento Diário'));
  });
});
