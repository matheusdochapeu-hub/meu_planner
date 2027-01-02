/* Calendário 2027 completo:
   - Meses, dias da semana (segunda a domingo, estilo planner), semanas do ano (1..52/53)
   - Feriados: Nacionais, São Paulo (Capital/SP), Ribeirão Preto e São Carlos
   - Fases da Lua 2027 (horário de Brasília - BRT)
   - Estações do Ano 2027 (Hemisfério Sul) */
(function (root) {
  'use strict';

  var YEAR = 2027;

  var MONTHS = [
    { index: 0, code: 'JAN', name: 'Janeiro', days: 31, color: '#6E142D', quote: 'Já sou tudo o que preciso ser — 2027 começa leve e intencional.' },
    { index: 1, code: 'FEV', name: 'Fevereiro', days: 28, color: '#8A1C3A', quote: 'Pequenos passos constantes valem mais do que pressa.' },
    { index: 2, code: 'MAR', name: 'Março', days: 31, color: '#A31F48', quote: 'Florescer exige raízes firmes e pausas de cuidado.' },
    { index: 3, code: 'ABR', name: 'Abril', days: 30, color: '#5A0E24', quote: 'O que você cultiva hoje colhe em paz amanhã.' },
    { index: 4, code: 'MAI', name: 'Maio', days: 31, color: '#B81D56', quote: 'Elegância na rotina é saber o que merece sua energia.' },
    { index: 5, code: 'JUN', name: 'Junho', days: 30, color: '#781531', quote: 'Acolha seu ritmo, celebre cada micro-vitória.' },
    { index: 6, code: 'JUL', name: 'Julho', days: 31, color: '#4E0C1E', quote: 'Metade do ano: ajuste as velas com carinho e clareza.' },
    { index: 7, code: 'AGO', name: 'Agosto', days: 31, color: '#9E1B44', quote: 'Disciplina gentil transforma sonhos em realidade.' },
    { index: 8, code: 'SET', name: 'Setembro', days: 30, color: '#C2185B', quote: 'Primavera chegou: tempo de renovar planos e florescer.' },
    { index: 9, code: 'OUT', name: 'Outubro', days: 31, color: '#70132C', quote: 'Confie nas sementes que você plantou até aqui.' },
    { index: 10, code: 'NOV', name: 'Novembro', days: 30, color: '#8E173B', quote: 'Consistência silenciosa constrói resultados lindos.' },
    { index: 11, code: 'DEZ', name: 'Dezembro', days: 31, color: '#5E1027', quote: 'Feche o ciclo com gratidão, orgulho e celebração.' }
  ];

  var WEEKDAYS_MON = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  var WEEKDAYS_FULL_MON = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

  // Feriados 2027 por categoria: Nacional, São Paulo Capital/Estado, Ribeirão Preto, São Carlos
  var HOLIDAYS_2027 = {
    '2027-01-01': [{ scope: 'nacional', name: 'Confraternização Universal', desc: 'Feriado Nacional — Ano Novo' }],
    '2027-01-20': [{ scope: 'ribeirao', name: 'São Sebastião', desc: 'Feriado Municipal em Ribeirão Preto (Padroeiro)' }],
    '2027-01-25': [{ scope: 'sp', name: 'Aniversário de São Paulo', desc: 'Feriado Municipal em São Paulo (Capital)' }],
    '2027-02-08': [{ scope: 'nacional', name: 'Carnaval (Segunda)', desc: 'Ponto Facultativo Nacional' }],
    '2027-02-09': [{ scope: 'nacional', name: 'Carnaval (Terça)', desc: 'Ponto Facultativo Nacional' }],
    '2027-02-10': [{ scope: 'nacional', name: 'Quarta-feira de Cinzas', desc: 'Ponto Facultativo até 14h' }],
    '2027-03-26': [{ scope: 'nacional', name: 'Paixão de Cristo', desc: 'Feriado Nacional — Sexta-feira Santa' }],
    '2027-03-28': [{ scope: 'nacional', name: 'Páscoa', desc: 'Data Comemorativa Nacional' }],
    '2027-04-21': [{ scope: 'nacional', name: 'Tiradentes', desc: 'Feriado Nacional' }],
    '2027-05-01': [{ scope: 'nacional', name: 'Dia do Trabalho', desc: 'Feriado Nacional' }],
    '2027-05-27': [{ scope: 'nacional', name: 'Corpus Christi', desc: 'Ponto Facultativo / Feriado Municipal em diversas cidades' }],
    '2027-06-19': [{ scope: 'ribeirao', name: 'Aniversário de Ribeirão Preto', desc: 'Feriado Municipal em Ribeirão Preto' }],
    '2027-07-09': [{ scope: 'sp', name: 'Revolução Constitucionalista', desc: 'Feriado Estadual de São Paulo (inclui Capital, Ribeirão Preto e São Carlos)' }],
    '2027-08-15': [{ scope: 'saocarlos', name: 'Nossa Sra. da Babilônia', desc: 'Feriado Municipal em São Carlos (Padroeira)' }],
    '2027-09-07': [{ scope: 'nacional', name: 'Independência do Brasil', desc: 'Feriado Nacional' }],
    '2027-10-12': [{ scope: 'nacional', name: 'Nossa Senhora Aparecida', desc: 'Feriado Nacional — Padroeira do Brasil' }],
    '2027-11-02': [{ scope: 'nacional', name: 'Finados', desc: 'Feriado Nacional' }],
    '2027-11-04': [{ scope: 'saocarlos', name: 'Aniversário de São Carlos', desc: 'Feriado Municipal em São Carlos' }],
    '2027-11-15': [{ scope: 'nacional', name: 'Proclamação da República', desc: 'Feriado Nacional' }],
    '2027-11-20': [{ scope: 'nacional', name: 'Dia da Consciência Negra', desc: 'Feriado Nacional (Lei 14.759/2023)' }],
    '2027-12-25': [{ scope: 'nacional', name: 'Natal', desc: 'Feriado Nacional' }]
  };

  // Fases da Lua em 2027 (horário de Brasília - UTC-3)
  var MOON_PHASES_2027 = {
    '2027-01-07': { phase: 'nova', icon: '🌑', label: 'Lua Nova (17:24)' },
    '2027-01-15': { phase: 'crescente', icon: '🌓', label: 'Lua Crescente (17:34)' },
    '2027-01-22': { phase: 'cheia', icon: '🌕', label: 'Lua Cheia (09:17)' },
    '2027-01-29': { phase: 'minguante', icon: '🌗', label: 'Lua Minguante (07:55)' },
    '2027-02-06': { phase: 'nova', icon: '🌑', label: 'Lua Nova (12:56)' },
    '2027-02-14': { phase: 'crescente', icon: '🌓', label: 'Lua Crescente (04:58)' },
    '2027-02-20': { phase: 'cheia', icon: '🌕', label: 'Lua Cheia (20:23)' },
    '2027-02-28': { phase: 'minguante', icon: '🌗', label: 'Lua Minguante (02:16)' },
    '2027-03-08': { phase: 'nova', icon: '🌑', label: 'Lua Nova (06:29)' },
    '2027-03-15': { phase: 'crescente', icon: '🌓', label: 'Lua Crescente (13:25)' },
    '2027-03-22': { phase: 'cheia', icon: '🌕', label: 'Lua Cheia (07:44)' },
    '2027-03-29': { phase: 'minguante', icon: '🌗', label: 'Lua Minguante (21:54)' },
    '2027-04-06': { phase: 'nova', icon: '🌑', label: 'Lua Nova (20:51)' },
    '2027-04-13': { phase: 'crescente', icon: '🌓', label: 'Lua Crescente (19:57)' },
    '2027-04-20': { phase: 'cheia', icon: '🌕', label: 'Lua Cheia (19:27)' },
    '2027-04-28': { phase: 'minguante', icon: '🌗', label: 'Lua Minguante (17:18)' },
    '2027-05-06': { phase: 'nova', icon: '🌑', label: 'Lua Nova (07:58)' },
    '2027-05-13': { phase: 'crescente', icon: '🌓', label: 'Lua Crescente (01:44)' },
    '2027-05-20': { phase: 'cheia', icon: '🌕', label: 'Lua Cheia (07:59)' },
    '2027-05-28': { phase: 'minguante', icon: '🌗', label: 'Lua Minguante (10:58)' },
    '2027-06-04': { phase: 'nova', icon: '🌑', label: 'Lua Nova (16:40)' },
    '2027-06-11': { phase: 'crescente', icon: '🌓', label: 'Lua Crescente (07:56)' },
    '2027-06-18': { phase: 'cheia', icon: '🌕', label: 'Lua Cheia (21:44)' },
    '2027-06-27': { phase: 'minguante', icon: '🌗', label: 'Lua Minguante (01:54)' },
    '2027-07-04': { phase: 'nova', icon: '🌑', label: 'Lua Nova (00:02)' },
    '2027-07-10': { phase: 'crescente', icon: '🌓', label: 'Lua Crescente (15:39)' },
    '2027-07-18': { phase: 'cheia', icon: '🌕', label: 'Lua Cheia (12:45)' },
    '2027-07-26': { phase: 'minguante', icon: '🌗', label: 'Lua Minguante (13:55)' },
    '2027-08-02': { phase: 'nova', icon: '🌑', label: 'Lua Nova (07:05)' },
    '2027-08-09': { phase: 'crescente', icon: '🌓', label: 'Lua Crescente (01:54)' },
    '2027-08-17': { phase: 'cheia', icon: '🌕', label: 'Lua Cheia (04:29)' },
    '2027-08-24': { phase: 'minguante', icon: '🌗', label: 'Lua Minguante (23:27)' },
    '2027-08-31': { phase: 'nova', icon: '🌑', label: 'Lua Nova (14:41)' },
    '2027-09-07': { phase: 'crescente', icon: '🌓', label: 'Lua Crescente (15:31)' },
    '2027-09-15': { phase: 'cheia', icon: '🌕', label: 'Lua Cheia (20:04)' },
    '2027-09-23': { phase: 'minguante', icon: '🌗', label: 'Lua Minguante (07:21)' },
    '2027-09-29': { phase: 'nova', icon: '🌑', label: 'Lua Nova (23:36)' },
    '2027-10-07': { phase: 'crescente', icon: '🌓', label: 'Lua Crescente (08:47)' },
    '2027-10-15': { phase: 'cheia', icon: '🌕', label: 'Lua Cheia (10:47)' },
    '2027-10-22': { phase: 'minguante', icon: '🌗', label: 'Lua Minguante (14:29)' },
    '2027-10-29': { phase: 'nova', icon: '🌑', label: 'Lua Nova (10:36)' },
    '2027-11-06': { phase: 'crescente', icon: '🌓', label: 'Lua Crescente (05:00)' },
    '2027-11-14': { phase: 'cheia', icon: '🌕', label: 'Lua Cheia (00:26)' },
    '2027-11-20': { phase: 'minguante', icon: '🌗', label: 'Lua Minguante (21:48)' },
    '2027-11-28': { phase: 'nova', icon: '🌑', label: 'Lua Nova (00:24)' },
    '2027-12-06': { phase: 'crescente', icon: '🌓', label: 'Lua Crescente (02:22)' },
    '2027-12-13': { phase: 'cheia', icon: '🌕', label: 'Lua Cheia (13:09)' },
    '2027-12-20': { phase: 'minguante', icon: '🌗', label: 'Lua Minguante (06:11)' },
    '2027-12-27': { phase: 'nova', icon: '🌑', label: 'Lua Nova (17:12)' }
  };

  var SEASONS_INFO = {
    verao: { key: 'verao', name: 'Verão', icon: '☀️', color: '#E8A838', desc: 'Verão no Hemisfério Sul (01/01 a 19/03 e a partir de 21/12/2027 às 23:42 BRT).' },
    outono: { key: 'outono', name: 'Outono', icon: '🍂', color: '#C45A28', desc: 'Outono no Hemisfério Sul (Equinócio em 20/03/2027 às 17:28 BRT até 20/06).' },
    inverno: { key: 'inverno', name: 'Inverno', icon: '❄️', color: '#5A7D9A', desc: 'Inverno no Hemisfério Sul (Solstício em 21/06/2027 às 11:10 BRT até 22/09).' },
    primavera: { key: 'primavera', name: 'Primavera', icon: '🌸', color: '#C2185B', desc: 'Primavera no Hemisfério Sul (Equinócio em 23/09/2027 às 03:01 BRT até 21/12).' }
  };

  var SEASON_STARTS = {
    '2027-03-20': { key: 'outono', title: 'Início do Outono (17:28 BRT)' },
    '2027-06-21': { key: 'inverno', title: 'Início do Inverno (11:10 BRT)' },
    '2027-09-23': { key: 'primavera', title: 'Início da Primavera (03:01 BRT)' },
    '2027-12-21': { key: 'verao', title: 'Início do Verão (23:42 BRT)' }
  };

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function toIso(year, monthIndex, day) {
    return year + '-' + pad2(monthIndex + 1) + '-' + pad2(day);
  }

  function parseIso(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!m) return null;
    return { year: Number(m[1]), monthIndex: Number(m[2]) - 1, day: Number(m[3]) };
  }

  function formatBr(iso) {
    var p = parseIso(iso);
    if (!p) return '';
    return pad2(p.day) + '/' + pad2(p.monthIndex + 1) + '/' + p.year;
  }

  function formatShortBr(iso) {
    var p = parseIso(iso);
    if (!p) return '';
    return pad2(p.day) + '/' + pad2(p.monthIndex + 1);
  }

  // Índice de dia da semana com Segunda=0 ... Domingo=6
  function getWeekdayMon(year, monthIndex, day) {
    var jsDay = new Date(Date.UTC(year, monthIndex, day)).getUTCDay();
    return (jsDay + 6) % 7;
  }

  function getSeasonForDate(iso) {
    if (iso < '2027-03-20') return SEASONS_INFO.verao;
    if (iso < '2027-06-21') return SEASONS_INFO.outono;
    if (iso < '2027-09-23') return SEASONS_INFO.inverno;
    if (iso < '2027-12-21') return SEASONS_INFO.primavera;
    return SEASONS_INFO.verao;
  }

  var MOON_PHASE_NAMES = {
    nova: { icon: '🌑', name: 'Lua Nova' },
    crescente: { icon: '🌓', name: 'Lua Crescente' },
    cheia: { icon: '🌕', name: 'Lua Cheia' },
    minguante: { icon: '🌗', name: 'Lua Minguante' }
  };

  var ZODIAC_MONTHS = [
    '♑ Capricórnio (até 19/01) · ♒ Aquário (a partir de 20/01)',
    '♒ Aquário (até 18/02) · ♓ Peixes (a partir de 19/02)',
    '♓ Peixes (até 20/03) · ♈ Áries (a partir de 21/03)',
    '♈ Áries (até 19/04) · ♉ Touro (a partir de 20/04)',
    '♉ Touro (até 20/05) · ♊ Gêmeos (a partir de 21/05)',
    '♊ Gêmeos (até 20/06) · ♋ Câncer (a partir de 21/06)',
    '♋ Câncer (até 22/07) · ♌ Leão (a partir de 23/07)',
    '♌ Leão (até 22/08) · ♍ Virgem (a partir de 23/08)',
    '♍ Virgem (até 22/09) · ♎ Libra (a partir de 23/09)',
    '♎ Libra (até 22/10) · ♏ Escorpião (a partir de 23/10)',
    '♏ Escorpião (até 21/11) · ♐ Sagitário (a partir de 22/11)',
    '♐ Sagitário (até 21/12) · ♑ Capricórnio (a partir de 22/12)'
  ];

  function getZodiacForDate(iso) {
    var p = parseIso(iso);
    if (!p) return { icon: '✨', name: '' };
    var mmdd = (p.monthIndex + 1) * 100 + p.day;
    if (mmdd <= 119 || mmdd >= 1222) return { icon: '♑', name: 'Capricórnio' };
    if (mmdd <= 218) return { icon: '♒', name: 'Aquário' };
    if (mmdd <= 320) return { icon: '♓', name: 'Peixes' };
    if (mmdd <= 419) return { icon: '♈', name: 'Áries' };
    if (mmdd <= 520) return { icon: '♉', name: 'Touro' };
    if (mmdd <= 620) return { icon: '♊', name: 'Gêmeos' };
    if (mmdd <= 722) return { icon: '♋', name: 'Câncer' };
    if (mmdd <= 822) return { icon: '♌', name: 'Leão' };
    if (mmdd <= 922) return { icon: '♍', name: 'Virgem' };
    if (mmdd <= 1022) return { icon: '♎', name: 'Libra' };
    if (mmdd <= 1121) return { icon: '♏', name: 'Escorpião' };
    return { icon: '♐', name: 'Sagitário' };
  }

  function getZodiacForMonth(monthIndex) {
    return ZODIAC_MONTHS[monthIndex] || '';
  }

  function getMoonCycleStatus(iso) {
    var timeline = [{ date: '2026-12-30', phase: 'minguante' }];
    Object.keys(MOON_PHASES_2027).sort().forEach(function (d) {
      timeline.push({ date: d, phase: MOON_PHASES_2027[d].phase });
    });
    timeline.push({ date: '2028-01-04', phase: 'crescente' });

    var cur = timeline[0];
    var nxt = timeline[1];
    for (var i = 0; i < timeline.length - 1; i++) {
      if (iso >= timeline[i].date && iso < timeline[i + 1].date) {
        cur = timeline[i];
        nxt = timeline[i + 1];
        break;
      }
    }
    var pCur = parseIso(iso);
    var pStart = parseIso(cur.date);
    var pNxt = parseIso(nxt.date);
    var daysUntil = 0;
    var dayOfPhase = 1;
    if (pCur && pNxt) {
      var utcCur = Date.UTC(pCur.year, pCur.monthIndex, pCur.day);
      var utcNxt = Date.UTC(pNxt.year, pNxt.monthIndex, pNxt.day);
      daysUntil = Math.max(0, Math.round((utcNxt - utcCur) / 86400000));
      if (pStart) {
        var utcStart = Date.UTC(pStart.year, pStart.monthIndex, pStart.day);
        dayOfPhase = Math.max(1, 1 + Math.round((utcCur - utcStart) / 86400000));
      }
    }
    var curInfo = MOON_PHASE_NAMES[cur.phase] || MOON_PHASE_NAMES.nova;
    var nxtInfo = MOON_PHASE_NAMES[nxt.phase] || MOON_PHASE_NAMES.crescente;
    return {
      currentIcon: curInfo.icon,
      currentName: curInfo.name,
      dayOfPhase: dayOfPhase,
      nextIcon: nxtInfo.icon,
      nextName: nxtInfo.name,
      nextDateBr: formatShortBr(nxt.date),
      daysUntilNext: daysUntil
    };
  }

  function getDayMeta(iso) {
    return {
      iso: iso,
      holidays: HOLIDAYS_2027[iso] || [],
      moon: MOON_PHASES_2027[iso] || null,
      season: getSeasonForDate(iso),
      seasonStart: SEASON_STARTS[iso] || null,
      zodiac: getZodiacForDate(iso)
    };
  }

  // Retorna todas as semanas de 2027 (Segunda a Domingo), numeradas de 1 a N
  function getYearWeeks2027() {
    var weeks = [];
    // 1º de janeiro de 2027 é sexta-feira; a semana 1 começa na segunda 28/12/2026 (como no planner Flor de Mim!)
    var cur = new Date(Date.UTC(2026, 11, 28));
    var end = new Date(Date.UTC(2028, 0, 2));
    var num = 1;
    while (cur <= end && num <= 53) {
      var days = [];
      for (var i = 0; i < 7; i++) {
        var d = new Date(cur.getTime() + i * 86400000);
        days.push({
          iso: toIso(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()),
          year: d.getUTCFullYear(),
          monthIndex: d.getUTCMonth(),
          day: d.getUTCDate(),
          weekdayMon: i
        });
      }
      var startIso = days[0].iso;
      var endIso = days[6].iso;
      // Só inclui semanas que tocam 2027
      if (days.some(function (x) { return x.year === YEAR; })) {
        weeks.push({
          weekNumber: num,
          id: 'w-' + num,
          startIso: startIso,
          endIso: endIso,
          label: 'Semana ' + num,
          rangeLabel: formatShortBr(startIso) + ' a ' + formatShortBr(endIso),
          days: days
        });
        num++;
      }
      cur = new Date(cur.getTime() + 7 * 86400000);
    }
    return weeks;
  }

  function getMonthWeeks(monthIndex) {
    var all = getYearWeeks2027();
    return all.filter(function (w) {
      return w.days.some(function (d) { return d.year === YEAR && d.monthIndex === monthIndex; });
    });
  }

  function getWeekForDate(iso) {
    var all = getYearWeeks2027();
    for (var i = 0; i < all.length; i++) {
      if (all[i].days.some(function (d) { return d.iso === iso; })) return all[i];
    }
    return all[0];
  }

  function getDefaultPlannerDate(nowDate) {
    var d = nowDate || new Date();
    var y = d.getFullYear();
    if (y === YEAR) return toIso(YEAR, d.getMonth(), d.getDate());
    if (y < YEAR) return '2027-01-01';
    return '2027-12-31';
  }

  var api = {
    YEAR: YEAR,
    MONTHS: MONTHS,
    WEEKDAYS_MON: WEEKDAYS_MON,
    WEEKDAYS_FULL_MON: WEEKDAYS_FULL_MON,
    HOLIDAYS_2027: HOLIDAYS_2027,
    MOON_PHASES_2027: MOON_PHASES_2027,
    SEASONS_INFO: SEASONS_INFO,
    SEASON_STARTS: SEASON_STARTS,
    pad2: pad2,
    toIso: toIso,
    parseIso: parseIso,
    formatBr: formatBr,
    formatShortBr: formatShortBr,
    getWeekdayMon: getWeekdayMon,
    getSeasonForDate: getSeasonForDate,
    getZodiacForDate: getZodiacForDate,
    getZodiacForMonth: getZodiacForMonth,
    getMoonCycleStatus: getMoonCycleStatus,
    getDayMeta: getDayMeta,
    getYearWeeks2027: getYearWeeks2027,
    getMonthWeeks: getMonthWeeks,
    getWeekForDate: getWeekForDate,
    getDefaultPlannerDate: getDefaultPlannerDate
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.PlannerCalendar2027 = api;
})(typeof window !== 'undefined' ? window : null);
