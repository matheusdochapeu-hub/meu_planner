/* Persistência, esquema padrão, métricas de evolução e backup JSON validado.
   Funciona em browser (window.PlannerStorage) e Node (module.exports). */
(function (root) {
  'use strict';

  var Sec = typeof module !== 'undefined' && module.exports
    ? require('./security.js')
    : root.PlannerSecurity;
  var Cal = typeof module !== 'undefined' && module.exports
    ? require('./calendar2027.js')
    : root.PlannerCalendar2027;

  var STORAGE_KEY = 'scarlet_planner_2027_v1';
  var SCHEMA_VERSION = 1;

  var MOOD_CATEGORIES = [
    {
      title: 'Alegria e Energia',
      items: ['Entusiasmada', 'Grata', 'Orgulhosa', 'Inspirada', 'Confiante', 'Empolgada']
    },
    {
      title: 'Calma e Equilíbrio',
      items: ['Serena', 'Aliviada', 'Satisfeita', 'Segura', 'Acolhida', 'Leve']
    },
    {
      title: 'Tristeza e Desânimo',
      items: ['Melancólica', 'Solitária', 'Decepcionada', 'Nostálgica', 'Apática', 'Vulnerável']
    },
    {
      title: 'Medo e Ansiedade',
      items: ['Apreensiva', 'Insegura', 'Sobrecarregada', 'Preocupada', 'Confusa', 'Pressionada']
    },
    {
      title: 'Raiva e Frustração',
      items: ['Impaciente', 'Indignada', 'Incomodada', 'Magoada', 'Estressada', 'Exausta']
    }
  ];

  var MOOD_OPTIONS = [
    { id: 'radiante', emoji: '✨', label: 'Entusiasmada' },
    { id: 'bem', emoji: '🌸', label: 'Grata' },
    { id: 'tranquila', emoji: '🍵', label: 'Serena' },
    { id: 'foco', emoji: '🔥', label: 'Confiante' },
    { id: 'cansada', emoji: '🌙', label: 'Exausta' },
    { id: 'ansiosa', emoji: '🫧', label: 'Apreensiva' }
  ];

  function getValidMoodSet() {
    var set = {};
    MOOD_CATEGORIES.forEach(function (cat) {
      cat.items.forEach(function (item) { set[item] = true; });
    });
    MOOD_OPTIONS.forEach(function (m) { set[m.id] = true; });
    return set;
  }

  function getMoodList(state, dateIso) {
    var raw = state && state.moods && state.moods[dateIso];
    if (Array.isArray(raw)) return raw;
    if (typeof raw === 'string' && raw) return [raw];
    return [];
  }

  var DEFAULT_MENU_ITEMS = [
    { id: 'inicio', label: 'Início', icon: '✦', visible: true, locked: true, custom: false },
    { id: 'metas', label: 'Metas 2027', icon: '🎯', visible: true, locked: false, custom: false },
    { id: 'plano', label: 'Plano de Ação', icon: '🧭', visible: true, locked: false, custom: false },
    { id: 'calendario', label: 'Calendário Anual', icon: '🗓️', visible: true, locked: false, custom: false },
    { id: 'anual', label: 'Planejamento Anual', icon: '🌿', visible: true, locked: false, custom: false },
    { id: 'mensal', label: 'Planejamento Mensal', icon: '📆', visible: true, locked: false, custom: false },
    { id: 'semanal', label: 'Planejamento Semanal', icon: '📋', visible: true, locked: false, custom: false },
    { id: 'habitos', label: 'Rastreador de Hábitos', icon: '✨', visible: true, locked: false, custom: false },
    { id: 'visionboard', label: 'Vision Board', icon: '🖼️', visible: true, locked: false, custom: false },
    { id: 'projetos', label: 'Projetos', icon: '💼', visible: true, locked: false, custom: false },
    { id: 'leituras', label: 'Leituras', icon: '📚', visible: true, locked: false, custom: false },
    { id: 'desejos', label: 'Lista de Desejos', icon: '🎀', visible: true, locked: false, custom: false },
    { id: 'metricas', label: 'Métricas & Evolução', icon: '📊', visible: true, locked: false, custom: false },
    { id: 'config', label: 'Configurações', icon: '⚙️', visible: true, locked: true, custom: false }
  ];

  var DEFAULT_STICKERS = [
    { id: 'stk_flor', emoji: '🌺', label: 'Flor Bordô', active: true, x: 8, y: 12 },
    { id: 'stk_estrela', emoji: '✨', label: 'Brilho 2027', active: true, x: 84, y: 14 },
    { id: 'stk_cafe', emoji: '☕', label: 'Pausa Café', active: true, x: 12, y: 74 },
    { id: 'stk_coracao', emoji: '🍷', label: 'Vida Gostosa', active: true, x: 82, y: 76 },
    { id: 'stk_lua', emoji: '🌙', label: 'Ciclos da Lua', active: false, x: 48, y: 10 },
    { id: 'stk_livro', emoji: '📖', label: 'Leituras', active: false, x: 24, y: 20 },
    { id: 'stk_laco', emoji: '🎀', label: 'Carinho', active: false, x: 74, y: 28 },
    { id: 'stk_borboleta', emoji: '🦋', label: 'Leveza', active: false, x: 64, y: 78 }
  ];

  function createDefaultGoals() {
    var list = [];
    for (var i = 1; i <= 12; i++) {
      list.push({
        id: 'meta_' + i,
        number: i,
        title: '',
        area: 'Pessoal',
        done: false,
        steps: [],
        celebration: ''
      });
    }
    return list;
  }

  function createDefaultState() {
    var monthCovers = {};
    var monthReflections = {};
    var annualTasks = {};
    for (var m = 0; m < 12; m++) {
      monthCovers[String(m)] = {
        imageDataUrl: '',
        quote: Cal.MONTHS[m].quote,
        focus: ''
      };
      monthReflections[String(m)] = {
        learned: '',
        highlight: '',
        favoriteFood: '',
        favoriteSong: ''
      };
      annualTasks[String(m)] = [];
    }

    return {
      schemaVersion: SCHEMA_VERSION,
      ownerName: 'Scarlet',
      coverTitle: '',
      coverSubtitle: 'Criando uma vida gostosa pra mim',
      coverImageDataUrl: '',
      daysPerPage: 3,
      stickers: DEFAULT_STICKERS.map(function (s) { return Object.assign({}, s); }),
      menuItems: DEFAULT_MENU_ITEMS.map(function (m) { return Object.assign({}, m); }),
      customPages: {},
      moods: {},
      dailyTasks: {},
      dailyNotes: {},
      goals: createDefaultGoals(),
      actionPlans: {},
      annualTasks: annualTasks,
      brainDump: {},
      weeklyTasks: {},
      weeklyNotes: {},
      habits: [
        { id: 'hab_agua', name: 'Beber 2L de água', frequency: 7, trigger: 'Ao acordar', reward: 'Mais disposição', minViable: '1 copo logo cedo' },
        { id: 'hab_movimento', name: 'Movimentar o corpo', frequency: 4, trigger: 'Fim da tarde', reward: 'Banho relaxante', minViable: '15 min de alongamento' },
        { id: 'hab_leitura', name: 'Ler 15 min', frequency: 5, trigger: 'Antes de dormir', reward: 'Chá tranquilo', minViable: '2 páginas' }
      ],
      habitLogs: {},
      restTypes: [
        { id: 'rest_livre', name: 'Dia livre / Folga' },
        { id: 'rest_offline', name: 'Descanso offline (sem telas)' },
        { id: 'rest_autocuidado', name: 'Autocuidado / Lazer' }
      ],
      restLogs: {},
      monthCovers: monthCovers,
      monthReflections: monthReflections,
      visionBoard: [],
      projects: [],
      readings: [],
      wishlist: []
    };
  }

  function sanitizeTaskList(arr) {
    if (!Array.isArray(arr)) return [];
    var out = [];
    for (var i = 0; i < Math.min(arr.length, 200); i++) {
      var item = arr[i];
      if (!item || typeof item !== 'object') continue;
      out.push({
        id: Sec.isSafeId(item.id) ? item.id : Sec.makeSafeId('t'),
        text: Sec.cleanText(item.text, 300),
        done: Boolean(item.done)
      });
    }
    return out;
  }

  function sanitizeState(raw) {
    var base = createDefaultState();
    if (!raw || typeof raw !== 'object') return base;
    var clean = Sec.stripProto_(raw);

    base.ownerName = Sec.cleanText(clean.ownerName, 60) || 'Scarlet';
    var rawTitle = Sec.cleanText(clean.coverTitle, 80);
    base.coverTitle = rawTitle === 'Planner 2027' ? '' : rawTitle;
    base.coverSubtitle = Sec.cleanText(clean.coverSubtitle, 140) || 'Criando uma vida gostosa pra mim';
    base.coverImageDataUrl = Sec.isSafeImageDataUrl(clean.coverImageDataUrl) ? clean.coverImageDataUrl : '';
    base.daysPerPage = clean.daysPerPage === 2 ? 2 : 3;

    if (Array.isArray(clean.stickers)) {
      base.stickers = clean.stickers.slice(0, 30).map(function (s) {
        return {
          id: Sec.isSafeId(s && s.id) ? s.id : Sec.makeSafeId('stk'),
          emoji: Sec.cleanText(s && s.emoji, 8) || '✨',
          label: Sec.cleanText(s && s.label, 40) || 'Adesivo',
          active: Boolean(s && s.active),
          x: Math.max(4, Math.min(90, Number(s && s.x) || 15)),
          y: Math.max(6, Math.min(88, Number(s && s.y) || 20))
        };
      });
    }

    if (Array.isArray(clean.menuItems) && clean.menuItems.length > 0) {
      var seenIds = {};
      var builtInMap = {};
      DEFAULT_MENU_ITEMS.forEach(function (d) { builtInMap[d.id] = d; });
      var merged = [];
      clean.menuItems.slice(0, 40).forEach(function (item) {
        if (!item || !Sec.isSafeId(item.id) || seenIds[item.id]) return;
        seenIds[item.id] = true;
        var def = builtInMap[item.id];
        merged.push({
          id: item.id,
          label: Sec.cleanText(item.label, 40) || (def ? def.label : 'Nova Aba'),
          icon: Sec.cleanText(item.icon, 8) || (def ? def.icon : '📌'),
          visible: def && def.locked ? true : item.visible !== false,
          locked: Boolean(def && def.locked),
          custom: def ? false : true
        });
      });
      DEFAULT_MENU_ITEMS.forEach(function (def) {
        if (!seenIds[def.id]) merged.push(Object.assign({}, def));
      });
      base.menuItems = merged;
    }

    if (clean.customPages && typeof clean.customPages === 'object') {
      Object.keys(clean.customPages).slice(0, 30).forEach(function (pid) {
        if (!Sec.isSafeId(pid)) return;
        var p = clean.customPages[pid] || {};
        base.customPages[pid] = {
          notes: Sec.cleanText(p.notes, 4000),
          tasks: sanitizeTaskList(p.tasks)
        };
      });
    }

    if (clean.moods && typeof clean.moods === 'object') {
      var validMoods = getValidMoodSet();
      Object.keys(clean.moods).forEach(function (dateIso) {
        if (!Sec.DATE_RE.test(dateIso)) return;
        var val = clean.moods[dateIso];
        if (Array.isArray(val)) {
          var filtered = val.filter(function (x) { return typeof x === 'string' && validMoods[x]; }).slice(0, 36);
          if (filtered.length) base.moods[dateIso] = filtered;
        } else if (typeof val === 'string' && validMoods[val]) {
          base.moods[dateIso] = [val];
        }
      });
    }

    if (clean.dailyTasks && typeof clean.dailyTasks === 'object') {
      Object.keys(clean.dailyTasks).forEach(function (dateIso) {
        if (Sec.DATE_RE.test(dateIso)) {
          base.dailyTasks[dateIso] = sanitizeTaskList(clean.dailyTasks[dateIso]);
        }
      });
    }

    if (clean.dailyNotes && typeof clean.dailyNotes === 'object') {
      Object.keys(clean.dailyNotes).forEach(function (dateIso) {
        if (!Sec.DATE_RE.test(dateIso)) return;
        var dn = clean.dailyNotes[dateIso] || {};
        base.dailyNotes[dateIso] = {
          goodThing: Sec.cleanText(dn.goodThing, 500),
          notes: Sec.cleanText(dn.notes, 1500),
          moodNote: Sec.cleanText(dn.moodNote, 1500)
        };
      });
    }

    if (Array.isArray(clean.goals) && clean.goals.length > 0) {
      base.goals = clean.goals.slice(0, 50).map(function (g, idx) {
        return {
          id: Sec.isSafeId(g && g.id) ? g.id : ('meta_' + (idx + 1)),
          number: idx + 1,
          title: Sec.cleanText(g && g.title, 200),
          area: Sec.cleanText(g && g.area, 40) || 'Pessoal',
          done: Boolean(g && g.done),
          steps: sanitizeTaskList(g && g.steps),
          celebration: Sec.cleanText(g && g.celebration, 400)
        };
      });
      while (base.goals.length < 12) {
        var n = base.goals.length + 1;
        base.goals.push({ id: 'meta_' + n, number: n, title: '', area: 'Pessoal', done: false, steps: [], celebration: '' });
      }
    }

    if (clean.actionPlans && typeof clean.actionPlans === 'object') {
      Object.keys(clean.actionPlans).slice(0, 60).forEach(function (gid) {
        if (!Sec.isSafeId(gid)) return;
        var ap = clean.actionPlans[gid] || {};
        base.actionPlans[gid] = {
          deadline: Sec.cleanText(ap.deadline, 80),
          whyItMatters: Sec.cleanText(ap.whyItMatters, 1000),
          attentionPoints: Sec.cleanText(ap.attentionPoints, 1000),
          strategiesResources: Sec.cleanText(ap.strategiesResources, 1000),
          offPlan: Sec.cleanText(ap.offPlan, 1000)
        };
      });
    }

    if (clean.annualTasks && typeof clean.annualTasks === 'object') {
      for (var m = 0; m < 12; m++) {
        var mk = String(m);
        if (Array.isArray(clean.annualTasks[mk])) {
          base.annualTasks[mk] = sanitizeTaskList(clean.annualTasks[mk]);
        }
      }
    }

    if (clean.brainDump && typeof clean.brainDump === 'object') {
      for (var bm = 0; bm < 12; bm++) {
        var bmk = String(bm);
        if (Array.isArray(clean.brainDump[bmk])) {
          base.brainDump[bmk] = sanitizeTaskList(clean.brainDump[bmk]);
        }
      }
    }

    if (clean.weeklyTasks && typeof clean.weeklyTasks === 'object') {
      Object.keys(clean.weeklyTasks).slice(0, 60).forEach(function (wk) {
        if (Sec.isSafeId(wk)) base.weeklyTasks[wk] = sanitizeTaskList(clean.weeklyTasks[wk]);
      });
    }

    if (clean.weeklyNotes && typeof clean.weeklyNotes === 'object') {
      Object.keys(clean.weeklyNotes).slice(0, 60).forEach(function (wk) {
        if (Sec.isSafeId(wk)) base.weeklyNotes[wk] = Sec.cleanText(clean.weeklyNotes[wk], 1500);
      });
    }

    if (Array.isArray(clean.habits)) {
      base.habits = clean.habits.slice(0, 40).map(function (h) {
        return {
          id: Sec.isSafeId(h && h.id) ? h.id : Sec.makeSafeId('hab'),
          name: Sec.cleanText(h && h.name, 100) || 'Hábito',
          frequency: Math.max(1, Math.min(7, Number(h && h.frequency) || 7)),
          trigger: Sec.cleanText(h && h.trigger, 120),
          reward: Sec.cleanText(h && h.reward, 120),
          minViable: Sec.cleanText(h && h.minViable, 120)
        };
      });
    }

    if (clean.habitLogs && typeof clean.habitLogs === 'object') {
      Object.keys(clean.habitLogs).slice(0, 50).forEach(function (hid) {
        if (!Sec.isSafeId(hid) || typeof clean.habitLogs[hid] !== 'object') return;
        var map = {};
        Object.keys(clean.habitLogs[hid]).forEach(function (d) {
          if (Sec.DATE_RE.test(d) && clean.habitLogs[hid][d]) map[d] = true;
        });
        base.habitLogs[hid] = map;
      });
    }

    if (Array.isArray(clean.restTypes)) {
      base.restTypes = clean.restTypes.slice(0, 20).map(function (r) {
        return {
          id: Sec.isSafeId(r && r.id) ? r.id : Sec.makeSafeId('rest'),
          name: Sec.cleanText(r && r.name, 100) || 'Descanso'
        };
      });
    }

    if (clean.restLogs && typeof clean.restLogs === 'object') {
      Object.keys(clean.restLogs).slice(0, 30).forEach(function (rid) {
        if (!Sec.isSafeId(rid) || typeof clean.restLogs[rid] !== 'object') return;
        var map = {};
        Object.keys(clean.restLogs[rid]).forEach(function (d) {
          if (Sec.DATE_RE.test(d) && clean.restLogs[rid][d]) map[d] = true;
        });
        base.restLogs[rid] = map;
      });
    }

    if (clean.monthCovers && typeof clean.monthCovers === 'object') {
      for (var mc = 0; mc < 12; mc++) {
        var key = String(mc);
        var src = clean.monthCovers[key];
        if (!src || typeof src !== 'object') continue;
        base.monthCovers[key] = {
          imageDataUrl: Sec.isSafeImageDataUrl(src.imageDataUrl) ? src.imageDataUrl : '',
          quote: Sec.cleanText(src.quote, 220) || Cal.MONTHS[mc].quote,
          focus: Sec.cleanText(src.focus, 300)
        };
      }
    }

    if (clean.monthReflections && typeof clean.monthReflections === 'object') {
      for (var mr = 0; mr < 12; mr++) {
        var rkey = String(mr);
        var rsrc = clean.monthReflections[rkey];
        if (!rsrc || typeof rsrc !== 'object') continue;
        base.monthReflections[rkey] = {
          learned: Sec.cleanText(rsrc.learned, 1000),
          highlight: Sec.cleanText(rsrc.highlight, 400),
          favoriteFood: Sec.cleanText(rsrc.favoriteFood, 150),
          favoriteSong: Sec.cleanText(rsrc.favoriteSong, 150)
        };
      }
    }

    if (Array.isArray(clean.visionBoard)) {
      var validFrames = { polaroid: true, recorte: true, fita: true, nota: true };
      base.visionBoard = clean.visionBoard.slice(0, 60).map(function (v, idx) {
        var frame = v && validFrames[v.frame] ? v.frame : (v && v.imageDataUrl ? 'polaroid' : 'nota');
        return {
          id: Sec.isSafeId(v && v.id) ? v.id : Sec.makeSafeId('vb'),
          title: Sec.cleanText(v && v.title, 120),
          category: Sec.cleanText(v && v.category, 40) || 'Sonhos',
          note: Sec.cleanText(v && v.note, 400),
          imageDataUrl: Sec.isSafeImageDataUrl(v && v.imageDataUrl) ? v.imageDataUrl : '',
          x: Math.max(0, Math.min(88, Number.isFinite(Number(v && v.x)) ? Number(v.x) : ((idx % 4) * 22 + 3))),
          y: Math.max(0, Math.min(86, Number.isFinite(Number(v && v.y)) ? Number(v.y) : (Math.floor(idx / 4) * 28 + 4))),
          w: Math.max(120, Math.min(440, Number(v && v.w) || 210)),
          rot: Math.max(-30, Math.min(30, Number.isFinite(Number(v && v.rot)) ? Number(v.rot) : ((idx % 2 === 0 ? -2 : 2)))),
          z: Math.max(1, Math.min(9999, Number(v && v.z) || (idx + 1))),
          frame: frame
        };
      });
    }

    if (Array.isArray(clean.projects)) {
      base.projects = clean.projects.slice(0, 60).map(function (p) {
        return {
          id: Sec.isSafeId(p && p.id) ? p.id : Sec.makeSafeId('proj'),
          title: Sec.cleanText(p && p.title, 140),
          status: Sec.cleanText(p && p.status, 30) || 'Planejando',
          note: Sec.cleanText(p && p.note, 800),
          tasks: sanitizeTaskList(p && p.tasks)
        };
      });
    }

    if (Array.isArray(clean.readings)) {
      base.readings = clean.readings.slice(0, 120).map(function (r) {
        return {
          id: Sec.isSafeId(r && r.id) ? r.id : Sec.makeSafeId('read'),
          title: Sec.cleanText(r && r.title, 160),
          author: Sec.cleanText(r && r.author, 100),
          status: Sec.cleanText(r && r.status, 30) || 'Quero ler',
          note: Sec.cleanText(r && r.note, 600)
        };
      });
    }

    if (Array.isArray(clean.wishlist)) {
      base.wishlist = clean.wishlist.slice(0, 120).map(function (w) {
        return {
          id: Sec.isSafeId(w && w.id) ? w.id : Sec.makeSafeId('wish'),
          title: Sec.cleanText(w && w.title, 160),
          category: Sec.cleanText(w && w.category, 40) || 'Mimo',
          priority: Sec.cleanText(w && w.priority, 20) || 'Média',
          note: Sec.cleanText(w && w.note, 400),
          url: Sec.isSafeHttpUrl(w && w.url) ? String(w.url).trim().slice(0, 400) : '',
          done: Boolean(w && w.done)
        };
      });
    }

    return base;
  }

  function loadState(storage) {
    var st = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!st) return createDefaultState();
    try {
      var raw = st.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      return sanitizeState(JSON.parse(raw));
    } catch (_) {
      return createDefaultState();
    }
  }

  function saveState(state, storage) {
    var st = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!st) return { ok: false, error: 'Armazenamento indisponível.' };
    try {
      st.setItem(STORAGE_KEY, JSON.stringify(state));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: 'Limite de armazenamento atingido. Faça um backup e reduza imagens muito pesadas.' };
    }
  }

  function exportBackupPayload(state) {
    return {
      app: 'meu_planner_scarlet_2027',
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      data: state
    };
  }

  function parseBackupJson(jsonText) {
    if (typeof jsonText !== 'string' || !jsonText.trim()) {
      throw new Error('Arquivo de backup vazio.');
    }
    if (jsonText.length > Sec.MAX_BACKUP_BYTES) {
      throw new Error('Backup excede o tamanho máximo permitido (8 MB).');
    }
    var parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Formato de backup inválido.');
    }
    var clean = Sec.stripProto_(parsed);
    var payload = clean.data && typeof clean.data === 'object' ? clean.data : clean;
    return sanitizeState(payload);
  }

  // Métricas mensais e anuais com comparação entre períodos
  function computeMonthMetrics(state, monthIndex) {
    var prefix = '2027-' + Cal.pad2(monthIndex + 1) + '-';
    var done = 0;
    var pending = 0;

    // Tarefas diárias do mês
    Object.keys(state.dailyTasks || {}).forEach(function (dateIso) {
      if (dateIso.indexOf(prefix) !== 0) return;
      var list = state.dailyTasks[dateIso] || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].done) done++; else pending++;
      }
    });

    // Tarefas do planejamento anual daquele mês
    var annualList = (state.annualTasks && state.annualTasks[String(monthIndex)]) || [];
    for (var j = 0; j < annualList.length; j++) {
      if (annualList[j].done) done++; else pending++;
    }

    // Hábitos marcados no mês
    var daysInMonth = Cal.MONTHS[monthIndex].days;
    var habitChecks = 0;
    var habitTotalPossible = (state.habits || []).length * daysInMonth;
    (state.habits || []).forEach(function (h) {
      var logs = (state.habitLogs && state.habitLogs[h.id]) || {};
      Object.keys(logs).forEach(function (d) {
        if (d.indexOf(prefix) === 0 && logs[d]) habitChecks++;
      });
    });

    // Dias de descanso distintos no mês
    var restDaysSet = {};
    (state.restTypes || []).forEach(function (r) {
      var rlogs = (state.restLogs && state.restLogs[r.id]) || {};
      Object.keys(rlogs).forEach(function (d) {
        if (d.indexOf(prefix) === 0 && rlogs[d]) restDaysSet[d] = true;
      });
    });

    // Humor registrado no mês
    var moodCounts = {};
    var moodTotal = 0;
    Object.keys(state.moods || {}).forEach(function (d) {
      if (d.indexOf(prefix) !== 0) return;
      var mId = state.moods[d];
      moodCounts[mId] = (moodCounts[mId] || 0) + 1;
      moodTotal++;
    });

    var totalTasks = done + pending;
    var completionPct = totalTasks > 0 ? Math.round((done / totalTasks) * 100) : 0;
    var habitPct = habitTotalPossible > 0 ? Math.round((habitChecks / habitTotalPossible) * 100) : 0;

    return {
      monthIndex: monthIndex,
      monthName: Cal.MONTHS[monthIndex].name,
      done: done,
      pending: pending,
      totalTasks: totalTasks,
      completionPct: completionPct,
      habitChecks: habitChecks,
      habitPct: habitPct,
      restDays: Object.keys(restDaysSet).length,
      moodCounts: moodCounts,
      moodTotal: moodTotal
    };
  }

  function computePeriodComparison(state, monthIndex) {
    var current = computeMonthMetrics(state, monthIndex);
    var prev = monthIndex > 0 ? computeMonthMetrics(state, monthIndex - 1) : null;

    var yearDone = 0;
    var yearPending = 0;
    var yearHabitChecks = 0;
    var yearRestDays = 0;
    var byMonth = [];
    for (var m = 0; m < 12; m++) {
      var mm = computeMonthMetrics(state, m);
      byMonth.push(mm);
      yearDone += mm.done;
      yearPending += mm.pending;
      yearHabitChecks += mm.habitChecks;
      yearRestDays += mm.restDays;
    }
    var yearTotal = yearDone + yearPending;
    var activeGoals = (state.goals || []).filter(function (g) { return g.title.trim().length > 0; });
    var doneGoals = activeGoals.filter(function (g) { return g.done; }).length;

    return {
      currentMonth: current,
      previousMonth: prev,
      deltaCompletionPct: prev ? (current.completionPct - prev.completionPct) : 0,
      deltaHabitPct: prev ? (current.habitPct - prev.habitPct) : 0,
      year: {
        done: yearDone,
        pending: yearPending,
        totalTasks: yearTotal,
        completionPct: yearTotal > 0 ? Math.round((yearDone / yearTotal) * 100) : 0,
        habitChecks: yearHabitChecks,
        restDays: yearRestDays,
        activeGoals: activeGoals.length,
        doneGoals: doneGoals,
        byMonth: byMonth
      }
    };
  }

  var api = {
    STORAGE_KEY: STORAGE_KEY,
    SCHEMA_VERSION: SCHEMA_VERSION,
    MOOD_CATEGORIES: MOOD_CATEGORIES,
    MOOD_OPTIONS: MOOD_OPTIONS,
    getMoodList: getMoodList,
    DEFAULT_MENU_ITEMS: DEFAULT_MENU_ITEMS,
    DEFAULT_STICKERS: DEFAULT_STICKERS,
    createDefaultState: createDefaultState,
    sanitizeState: sanitizeState,
    loadState: loadState,
    saveState: saveState,
    exportBackupPayload: exportBackupPayload,
    parseBackupJson: parseBackupJson,
    computeMonthMetrics: computeMonthMetrics,
    computePeriodComparison: computePeriodComparison
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.PlannerStorage = api;
})(typeof window !== 'undefined' ? window : null);
