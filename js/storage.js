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
      id: 'alegria',
      title: 'Alegria e Energia',
      shortTitle: 'Alegria',
      color: '#E6A82E',
      borderColor: '#A66A08',
      textColor: '#2E0D18',
      logic: 'Amarelo-âmbar: calor, vitalidade, otimismo e estímulo',
      role: 'Destaque luminoso / picos',
      items: ['Entusiasmada', 'Grata', 'Orgulhosa', 'Inspirada', 'Confiante', 'Empolgada'],
      emotions: [
        { label: 'Entusiasmada', color: '#F2B705', borderColor: '#B57B00', desc: 'Brilho máximo, impulso' },
        { label: 'Grata', color: '#E8C547', borderColor: '#A8840F', desc: 'Calor acolhedor, abertura' },
        { label: 'Orgulhosa', color: '#D48806', borderColor: '#8F5A00', desc: 'Densidade nobre, firmeza' },
        { label: 'Inspirada', color: '#F6D06F', borderColor: '#B07D12', desc: 'Leveza criativa, clareza' },
        { label: 'Confiante', color: '#C97A16', borderColor: '#8A4F08', desc: 'Estabilidade luminosa' },
        { label: 'Empolgada', color: '#FF8F1C', borderColor: '#B85A00', desc: 'Vibração alta, quase coral-âmbar' }
      ]
    },
    {
      id: 'calma',
      title: 'Calma e Equilíbrio',
      shortTitle: 'Calma',
      color: '#3D8B85',
      borderColor: '#24595C',
      textColor: '#FFFFFF',
      logic: 'Verde-azulado/sálvia: serenidade, segurança, frescor',
      role: 'Base estável / recuperação',
      items: ['Serena', 'Aliviada', 'Satisfeita', 'Segura', 'Acolhida', 'Leve'],
      emotions: [
        { label: 'Serena', color: '#5FA89D', borderColor: '#2F6F73', desc: 'Suavidade contínua' },
        { label: 'Aliviada', color: '#88C4B4', borderColor: '#3D8B85', desc: 'Respiro, redução de tensão' },
        { label: 'Satisfeita', color: '#3D8B85', borderColor: '#24595C', desc: 'Plenitude equilibrada' },
        { label: 'Segura', color: '#2F6F73', borderColor: '#1E4A4D', desc: 'Firmeza tranquila na família verde-água' },
        { label: 'Acolhida', color: '#A8D5BA', borderColor: '#3D8B85', desc: 'Conforto orgânico' },
        { label: 'Leve', color: '#C5E3D8', borderColor: '#3D8B85', desc: 'Baixa densidade visual' }
      ]
    },
    {
      id: 'tristeza',
      title: 'Tristeza e Desânimo',
      shortTitle: 'Tristeza',
      color: '#5B739E',
      borderColor: '#394B63',
      textColor: '#FFFFFF',
      logic: 'Azul-ardósia: introspecção, recolhimento, peso moderado',
      role: 'Quedas suaves / baixa energia',
      items: ['Melancólica', 'Solitária', 'Decepcionada', 'Nostálgica', 'Apática', 'Vulnerável'],
      emotions: [
        { label: 'Melancólica', color: '#4A658A', borderColor: '#2E4059', desc: 'Profundidade clássica' },
        { label: 'Solitária', color: '#6B7F99', borderColor: '#394B63', desc: 'Distância fria, contida' },
        { label: 'Decepcionada', color: '#394B63', borderColor: '#233042', desc: 'Queda mais escura' },
        { label: 'Nostálgica', color: '#8A9BB0', borderColor: '#4A658A', desc: 'Memória difusa, envelhecida' },
        { label: 'Apática', color: '#9BA3AE', borderColor: '#4A658A', desc: 'Dessaturação próxima ao neutro' },
        { label: 'Vulnerável', color: '#7C98B3', borderColor: '#394B63', desc: 'Sensibilidade exposta' }
      ]
    },
    {
      id: 'medo',
      title: 'Medo e Ansiedade',
      shortTitle: 'Medo',
      color: '#8B5F9E',
      borderColor: '#5E3A73',
      textColor: '#FFFFFF',
      logic: 'Roxo-lavanda/ameixa: tensão mental, incerteza, alerta',
      role: 'Dispersão / vigilância',
      items: ['Apreensiva', 'Insegura', 'Sobrecarregada', 'Preocupada', 'Confusa', 'Pressionada'],
      emotions: [
        { label: 'Apreensiva', color: '#9E7BB5', borderColor: '#5E3A73', desc: 'Expectativa tensa' },
        { label: 'Insegura', color: '#B59EC9', borderColor: '#5E3A73', desc: 'Indefinição, borda suave' },
        { label: 'Sobrecarregada', color: '#5E3A73', borderColor: '#3B214A', desc: 'Saturação e peso cognitivo' },
        { label: 'Preocupada', color: '#7D5694', borderColor: '#4A2B5C', desc: 'Foco persistente' },
        { label: 'Confusa', color: '#A688B8', borderColor: '#5E3A73', desc: 'Tom intermediário de ruído' },
        { label: 'Pressionada', color: '#4A2B5C', borderColor: '#2E183B', desc: 'Compressão visual' }
      ]
    },
    {
      id: 'raiva',
      title: 'Raiva e Frustração',
      shortTitle: 'Raiva',
      color: '#C94A38',
      borderColor: '#8F261F',
      textColor: '#FFFFFF',
      logic: 'Vermelho-terracota: ativação, atrito, urgência',
      role: 'Alertas / sobrecarga',
      items: ['Impaciente', 'Indignada', 'Incomodada', 'Magoada', 'Estressada', 'Exausta'],
      emotions: [
        { label: 'Impaciente', color: '#E06D53', borderColor: '#A13A24', desc: 'Atrito imediato' },
        { label: 'Indignada', color: '#B8332A', borderColor: '#7A1E18', desc: 'Reação forte, frontal' },
        { label: 'Incomodada', color: '#E59889', borderColor: '#B8332A', desc: 'Irritação branda' },
        { label: 'Magoada', color: '#9E475A', borderColor: '#692938', desc: 'Interseção com dor e mágoa' },
        { label: 'Estressada', color: '#D1493F', borderColor: '#8C2720', desc: 'Tensão contínua' },
        { label: 'Exausta', color: '#6E3B3B', borderColor: '#472222', desc: 'Esgotamento térmico e emocional' }
      ]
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

  var DEFAULT_DAILY_TRACKERS = [
    { id: 'dt_agua', emoji: '🥤', label: 'Água' },
    { id: 'dt_alimentacao', emoji: '🥗', label: 'Alimentação' },
    { id: 'dt_remedios', emoji: '💊', label: 'Remédios' },
    { id: 'dt_exercicio', emoji: '🏃🏻‍♀️', label: 'Exercício Físico' },
    { id: 'dt_sexo', emoji: '🔥', label: 'Sexo' }
  ];

  var DEFAULT_CALENDAR_CATEGORIES = [
    { id: 'cat_ferias', emoji: '⛱️', label: 'Férias' },
    { id: 'cat_aniversario', emoji: '🎂', label: 'Aniversário' },
    { id: 'cat_reuniao', emoji: '🎯', label: 'Reunião mensal de planejamento' },
    { id: 'cat_feriado', emoji: '🎉', label: 'Feriado' }
  ];

  var BOOKMARK_STYLES = [
    { id: 'corvo', name: 'Corvo & Lua', subtitle: 'Noite Gótica', bg: '#160B12', accent: '#D4A857', image: 'icons/bm-corvo.jpg' },
    { id: 'rosa', name: 'Rosa Sangue', subtitle: 'Botânica Sombria', bg: '#3E0818', accent: '#E0B566', image: 'icons/bm-rosa.jpg' },
    { id: 'tarot', name: 'Arcano Lunar', subtitle: 'Tarot Místico', bg: '#1A0F26', accent: '#DFB668', image: 'icons/bm-tarot.jpg' },
    { id: 'morte', name: 'Memento Mori', subtitle: 'Crânio Floral', bg: '#140C10', accent: '#D9A758', image: 'icons/bm-morte.jpg' },
    { id: 'adaga', name: 'Adaga Estelar', subtitle: 'Clássico Literário', bg: '#280713', accent: '#E2BA6F', image: 'icons/bm-adaga.jpg' }
  ];

  var MONTH_COLOR_PALETTE = [
    { hex: '#6E142D', name: 'Bordô Real' },
    { hex: '#8A1C3A', name: 'Vinho Clássico' },
    { hex: '#C2185B', name: 'Magenta Intenso' },
    { hex: '#B5486F', name: 'Rosa Antigo' },
    { hex: '#B5542E', name: 'Terracota' },
    { hex: '#D65F45', name: 'Coral Queimado' },
    { hex: '#C97A16', name: 'Âmbar Dourado' },
    { hex: '#A67C1E', name: 'Mostarda Nobre' },
    { hex: '#556B2F', name: 'Oliva Profundo' },
    { hex: '#3D8B85', name: 'Verde Sálvia' },
    { hex: '#1E6B52', name: 'Esmeralda Escuro' },
    { hex: '#24523A', name: 'Verde Floresta' },
    { hex: '#1D5B6E', name: 'Petróleo' },
    { hex: '#2B5B9E', name: 'Azul Cobalto' },
    { hex: '#1E3A6D', name: 'Azul Marinho' },
    { hex: '#4A658A', name: 'Azul Ardósia' },
    { hex: '#6B5B95', name: 'Lavanda Profunda' },
    { hex: '#6E2C6B', name: 'Ameixa Real' },
    { hex: '#5B2C6F', name: 'Roxo Uva' },
    { hex: '#7D4E6D', name: 'Malva Escuro' },
    { hex: '#5C3A2E', name: 'Chocolate Amargo' },
    { hex: '#8C5327', name: 'Caramelo' },
    { hex: '#3C424D', name: 'Grafite Elegante' },
    { hex: '#3D1E2B', name: 'Ônix Rosado' }
  ];

  var LEGACY_MOOD_MAP = {};
  MOOD_OPTIONS.forEach(function (m) { LEGACY_MOOD_MAP[m.id] = m.label; });

  var MOOD_BY_LABEL = {};
  MOOD_CATEGORIES.forEach(function (cat) {
    cat.emotions.forEach(function (em) {
      MOOD_BY_LABEL[em.label] = {
        label: em.label,
        color: em.color,
        borderColor: em.borderColor,
        desc: em.desc,
        groupId: cat.id,
        groupTitle: cat.title,
        groupShortTitle: cat.shortTitle,
        groupColor: cat.color,
        groupBorderColor: cat.borderColor
      };
    });
  });

  function normalizeMoodLabel(rawLabel) {
    if (typeof rawLabel !== 'string') return '';
    if (MOOD_BY_LABEL[rawLabel]) return rawLabel;
    if (LEGACY_MOOD_MAP[rawLabel]) return LEGACY_MOOD_MAP[rawLabel];
    return '';
  }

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
    { id: 'mensal', label: 'Despejo', icon: '💭', visible: true, locked: false, custom: false },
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
        favoriteSong: '',
        habitsNote: ''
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
      menuOrderVersion: 2,
      menuCustomized: false,
      customPages: {},
      moods: {},
      dailyTrackers: DEFAULT_DAILY_TRACKERS.map(function (t) { return Object.assign({}, t); }),
      dailyTrackerVersion: 2,
      dailyTrackerLogs: {},
      calendarCategories: DEFAULT_CALENDAR_CATEGORIES.map(function (c) { return Object.assign({}, c); }),
      calendarEvents: [],
      bioimpedanceEntries: [],
      dailyTasks: {},
      dailyNotes: {},
      goals: createDefaultGoals(),
      actionPlans: {},
      annualTasks: annualTasks,
      brainDump: {},
      weeklyTasks: {},
      weeklyNotes: {},
      habits: [
        { id: 'hab_agua', name: 'Beber 2L de água', frequency: 7, trigger: 'Ao acordar', reward: 'Mais disposição', minViable: '1 copo logo cedo', days: [] },
        { id: 'hab_movimento', name: 'Movimentar o corpo', frequency: 4, trigger: 'Fim da tarde', reward: 'Banho relaxante', minViable: '15 min de alongamento', days: [] },
        { id: 'hab_leitura', name: 'Ler 15 min', frequency: 5, trigger: 'Antes de dormir', reward: 'Chá tranquilo', minViable: '2 páginas', days: [] }
      ],
      habitLogs: {},
      restTypes: [
        { id: 'rest_livre', name: 'Dia livre / Folga' },
        { id: 'rest_offline', name: 'Descanso offline (sem telas)' },
        { id: 'rest_autocuidado', name: 'Autocuidado / Lazer' }
      ],
      restLogs: {},
      habitsIntention: '',
      monthColors: {},
      monthCovers: monthCovers,
      monthReflections: monthReflections,
      visionBoard: [],
      projects: [],
      readings: [],
      wishlist: [],
      bookmark: { style: 'corvo', target: null }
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
      var savedById = {};
      var customItems = [];
      var merged = [];
      clean.menuItems.slice(0, 40).forEach(function (item) {
        if (!item || !Sec.isSafeId(item.id) || item.id === 'semanal' || seenIds[item.id]) return;
        seenIds[item.id] = true;
        var def = builtInMap[item.id];
        var rawMenuLabel = Sec.cleanText(item.label, 40);
        if (def && item.id === 'mensal' && (!rawMenuLabel || rawMenuLabel === 'Planejamento Mensal')) {
          rawMenuLabel = def.label;
        }
        var rawMenuIcon = Sec.cleanText(item.icon, 8);
        if (def && item.id === 'mensal' && (!rawMenuIcon || rawMenuIcon === '📆')) {
          rawMenuIcon = def.icon;
        }
        var normalized = {
          id: item.id,
          label: rawMenuLabel || (def ? def.label : 'Nova Aba'),
          icon: rawMenuIcon || (def ? def.icon : '📌'),
          visible: def && def.locked ? true : item.visible !== false,
          locked: Boolean(def && def.locked),
          custom: def ? false : true
        };
        savedById[item.id] = normalized;
        if (normalized.custom) customItems.push(normalized);
        merged.push(normalized);
      });

      var savedOrderVer = Number(clean.menuOrderVersion) || 1;
      var wasCustomized = Boolean(clean.menuCustomized);

      if (savedOrderVer < 2 && !wasCustomized) {
        // Migra perfis antigos (onde abas novas ficaram após Configurações) para a ordem padrão oficial
        var canonical = DEFAULT_MENU_ITEMS.map(function (def) {
          var prev = savedById[def.id];
          return prev ? Object.assign({}, def, { visible: def.locked ? true : prev.visible }) : Object.assign({}, def);
        });
        var cfgPos = canonical.findIndex(function (x) { return x.id === 'config'; });
        if (customItems.length) {
          var insertAt = cfgPos >= 0 ? cfgPos : canonical.length;
          canonical.splice.apply(canonical, [insertAt, 0].concat(customItems));
        }
        base.menuItems = canonical;
      } else {
        // Insere novas abas padrão na posição canônica (nunca depois de Configurações)
        DEFAULT_MENU_ITEMS.forEach(function (def, defIdx) {
          if (seenIds[def.id]) return;
          var copy = Object.assign({}, def);
          var prevId = defIdx > 0 ? DEFAULT_MENU_ITEMS[defIdx - 1].id : null;
          var prevPos = prevId ? merged.findIndex(function (x) { return x.id === prevId; }) : -1;
          if (prevPos >= 0) {
            merged.splice(prevPos + 1, 0, copy);
          } else {
            var cIdx = merged.findIndex(function (x) { return x.id === 'config'; });
            if (cIdx >= 0) merged.splice(cIdx, 0, copy);
            else merged.push(copy);
          }
        });
        base.menuItems = merged;
      }
      base.menuOrderVersion = 2;
      base.menuCustomized = wasCustomized;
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

    if (Array.isArray(clean.dailyTrackers)) {
      var seenDtIds = {};
      base.dailyTrackers = clean.dailyTrackers.slice(0, 30).reduce(function (acc, t) {
        if (!t || typeof t !== 'object') return acc;
        var tid = Sec.isSafeId(t.id) && !seenDtIds[t.id] ? t.id : Sec.makeSafeId('dt');
        seenDtIds[tid] = true;
        var emoji = Sec.cleanText(t.emoji, 16) || '✨';
        var label = Sec.cleanText(t.label, 60) || 'Categoria';
        acc.push({ id: tid, emoji: emoji, label: label });
        return acc;
      }, []);
      var savedDtVer = Number(clean.dailyTrackerVersion) || 1;
      if (savedDtVer < 2 && !seenDtIds.dt_agua) {
        var aguaDef = DEFAULT_DAILY_TRACKERS[0];
        base.dailyTrackers.unshift(Object.assign({}, aguaDef));
      }
      base.dailyTrackerVersion = 2;
    }

    if (clean.dailyTrackerLogs && typeof clean.dailyTrackerLogs === 'object') {
      Object.keys(clean.dailyTrackerLogs).slice(0, 40).forEach(function (tid) {
        if (!Sec.isSafeId(tid) || typeof clean.dailyTrackerLogs[tid] !== 'object') return;
        var map = {};
        Object.keys(clean.dailyTrackerLogs[tid]).forEach(function (d) {
          if (Sec.DATE_RE.test(d) && clean.dailyTrackerLogs[tid][d]) map[d] = true;
        });
        base.dailyTrackerLogs[tid] = map;
      });
    }

    if (Array.isArray(clean.calendarCategories)) {
      var seenCatIds = {};
      base.calendarCategories = clean.calendarCategories.slice(0, 30).reduce(function (acc, c) {
        if (!c || typeof c !== 'object') return acc;
        var cid = Sec.isSafeId(c.id) && !seenCatIds[c.id] ? c.id : Sec.makeSafeId('cat');
        seenCatIds[cid] = true;
        acc.push({
          id: cid,
          emoji: Sec.cleanText(c.emoji, 16) || '📌',
          label: Sec.cleanText(c.label, 60) || 'Categoria'
        });
        return acc;
      }, []);
    }

    if (Array.isArray(clean.calendarEvents)) {
      var seenEvIds = {};
      base.calendarEvents = clean.calendarEvents.slice(0, 400).reduce(function (acc, ev) {
        if (!ev || typeof ev !== 'object') return acc;
        var dt = String(ev.date || '');
        if (!Sec.DATE_RE.test(dt)) return acc;
        var endDt = String(ev.endDate || '');
        if (!Sec.DATE_RE.test(endDt) || endDt < dt) endDt = dt;
        var eid = Sec.isSafeId(ev.id) && !seenEvIds[ev.id] ? ev.id : Sec.makeSafeId('cev');
        seenEvIds[eid] = true;
        var catId = Sec.isSafeId(ev.categoryId) ? ev.categoryId : (base.calendarCategories[0] ? base.calendarCategories[0].id : 'cat_ferias');
        acc.push({
          id: eid,
          date: dt,
          endDate: endDt,
          categoryId: catId,
          title: Sec.cleanText(ev.title, 120)
        });
        return acc;
      }, []);
      base.calendarEvents.sort(function (a, b) {
        return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0);
      });
    }

    if (Array.isArray(clean.bioimpedanceEntries)) {
      var seenBioIds = {};
      base.bioimpedanceEntries = clean.bioimpedanceEntries.slice(0, 120).reduce(function (acc, be) {
        if (!be || typeof be !== 'object') return acc;
        var bDate = String(be.date || '');
        if (!Sec.DATE_RE.test(bDate)) return acc;
        var bid = Sec.isSafeId(be.id) && !seenBioIds[be.id] ? be.id : Sec.makeSafeId('bio');
        seenBioIds[bid] = true;
        var sKind = ['pdf', 'image', 'manual'].indexOf(be.sourceKind) >= 0 ? be.sourceKind : 'manual';
        acc.push({
          id: bid,
          date: bDate,
          sourceName: Sec.cleanText(be.sourceName, 120),
          sourceKind: sKind,
          previewDataUrl: Sec.isSafeImageDataUrl(be.previewDataUrl) ? be.previewDataUrl : '',
          weightKg: Sec.cleanText(be.weightKg, 20),
          bodyFatPct: Sec.cleanText(be.bodyFatPct, 20),
          muscleMassKg: Sec.cleanText(be.muscleMassKg, 20),
          visceralFat: Sec.cleanText(be.visceralFat, 20),
          notes: Sec.cleanText(be.notes, 400)
        });
        return acc;
      }, []);
      base.bioimpedanceEntries.sort(function (a, b) {
        return a.date > b.date ? -1 : (a.date < b.date ? 1 : 0);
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
      if (Array.isArray(clean.brainDump.geral)) {
        base.brainDump.geral = sanitizeTaskList(clean.brainDump.geral);
      }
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
        var rawDays = Array.isArray(h && h.days) ? h.days : [];
        var seenDays = {};
        var cleanDays = [];
        rawDays.forEach(function (d) {
          var n = Number(d);
          if (Number.isInteger(n) && n >= 0 && n <= 6 && !seenDays[n]) {
            seenDays[n] = true;
            cleanDays.push(n);
          }
        });
        cleanDays.sort(function (a, b) { return a - b; });
        return {
          id: Sec.isSafeId(h && h.id) ? h.id : Sec.makeSafeId('hab'),
          name: Sec.cleanText(h && h.name, 100) || 'Hábito',
          frequency: Math.max(1, Math.min(7, Number(h && h.frequency) || 7)),
          trigger: Sec.cleanText(h && h.trigger, 120),
          reward: Sec.cleanText(h && h.reward, 120),
          minViable: Sec.cleanText(h && h.minViable, 120),
          days: cleanDays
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

    base.habitsIntention = Sec.cleanText(clean.habitsIntention, 2000);

    if (clean.monthColors && typeof clean.monthColors === 'object') {
      for (var mcKey = 0; mcKey < 12; mcKey++) {
        var rawCol = clean.monthColors[String(mcKey)];
        if (typeof rawCol === 'string' && /^#[0-9A-Fa-f]{6}$/.test(rawCol.trim())) {
          base.monthColors[String(mcKey)] = rawCol.trim().toUpperCase();
        }
      }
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
          favoriteSong: Sec.cleanText(rsrc.favoriteSong, 150),
          habitsNote: Sec.cleanText(rsrc.habitsNote, 1500)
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

    if (clean.bookmark && typeof clean.bookmark === 'object') {
      var validBmStyles = {};
      BOOKMARK_STYLES.forEach(function (s) { validBmStyles[s.id] = true; });
      var bmStyle = validBmStyles[clean.bookmark.style] ? clean.bookmark.style : 'corvo';
      var rawT = clean.bookmark.target;
      var safeTarget = null;
      if (rawT && typeof rawT === 'object') {
        var bmMode = rawT.mode === 'month' ? 'month' : 'tab';
        var bmTab = Sec.isSafeId(rawT.activeTab) ? rawT.activeTab : 'inicio';
        var bmMonth = Math.max(0, Math.min(11, Number(rawT.activeMonth) || 0));
        var bmPage = Math.max(0, Math.min(25, Number(rawT.monthPage) || 0));
        var bmWeek = Sec.isSafeId(rawT.activeWeekId) ? rawT.activeWeekId : '';
        var bmMensalM = rawT.mensalTabMonth === 'geral' ? 'geral' : Math.max(0, Math.min(11, Number(rawT.mensalTabMonth) || 0));
        var bmDate = Sec.DATE_RE.test(rawT.selectedDate) ? rawT.selectedDate : '';
        var bmLabel = Sec.cleanText(rawT.label, 80)
          .replace(/Diário\s*\((\d+\s*a\s*\d+)\)/gi, 'Dias $1')
          .replace(/Diário\s*\(dia\s*(\d+)\)/gi, 'Dia $1');
        var bmSub = Sec.cleanText(rawT.sublabel, 80)
          .replace(/\s*\(([^)]+)\)/g, ' · $1');
        if (bmLabel) {
          safeTarget = {
            mode: bmMode,
            activeTab: bmTab,
            activeMonth: bmMonth,
            monthPage: bmPage,
            activeWeekId: bmWeek,
            mensalTabMonth: bmMensalM,
            selectedDate: bmDate,
            label: bmLabel,
            sublabel: bmSub,
            placedAt: Sec.cleanText(rawT.placedAt, 40)
          };
        }
      }
      base.bookmark = { style: bmStyle, target: safeTarget };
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
      var list = getMoodList(state, d);
      var hasValid = false;
      for (var mi = 0; mi < list.length; mi++) {
        var norm = normalizeMoodLabel(list[mi]);
        if (!norm) continue;
        moodCounts[norm] = (moodCounts[norm] || 0) + 1;
        hasValid = true;
      }
      if (hasValid) moodTotal++;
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

  function computeMoodAnalytics(state, monthIndexOrNull) {
    var isYear = monthIndexOrNull === null || monthIndexOrNull === undefined || monthIndexOrNull === 'year';
    var mIdx = isYear ? null : Math.max(0, Math.min(11, Number(monthIndexOrNull) || 0));
    var prefix = isYear ? '2027-' : ('2027-' + Cal.pad2(mIdx + 1) + '-');

    var emotionCounts = {};
    var emotionDates = {};
    var groupDatesSet = {};
    MOOD_CATEGORIES.forEach(function (cat) {
      groupDatesSet[cat.id] = {};
      cat.emotions.forEach(function (em) {
        emotionCounts[em.label] = 0;
        emotionDates[em.label] = [];
      });
    });

    var byDate = {};
    var byMonthGroupCounts = [];
    for (var bm = 0; bm < 12; bm++) {
      var gMap = {};
      MOOD_CATEGORIES.forEach(function (cat) { gMap[cat.id] = 0; });
      byMonthGroupCounts.push({ monthIndex: bm, total: 0, days: 0, counts: gMap });
    }

    var dates = Object.keys(state && state.moods ? state.moods : {}).filter(function (d) {
      return Sec.DATE_RE.test(d) && d.indexOf(prefix) === 0;
    }).sort();

    var totalDays = 0;
    var totalMarks = 0;

    dates.forEach(function (dateIso) {
      var rawList = getMoodList(state, dateIso);
      var seenDay = {};
      var dayLabels = [];
      var dayGroupCounts = {};
      for (var i = 0; i < rawList.length; i++) {
        var norm = normalizeMoodLabel(rawList[i]);
        if (!norm || seenDay[norm]) continue;
        seenDay[norm] = true;
        var info = MOOD_BY_LABEL[norm];
        if (!info) continue;
        dayLabels.push(norm);
        emotionCounts[norm]++;
        emotionDates[norm].push(dateIso);
        groupDatesSet[info.groupId][dateIso] = true;
        dayGroupCounts[info.groupId] = (dayGroupCounts[info.groupId] || 0) + 1;
        totalMarks++;
      }
      if (!dayLabels.length) return;
      totalDays++;

      var dayGroups = [];
      var dominantGroup = null;
      MOOD_CATEGORIES.forEach(function (cat) {
        var c = dayGroupCounts[cat.id] || 0;
        if (!c) return;
        var entry = {
          id: cat.id,
          title: cat.title,
          shortTitle: cat.shortTitle,
          color: cat.color,
          borderColor: cat.borderColor,
          count: c,
          share: c / dayLabels.length
        };
        dayGroups.push(entry);
        if (!dominantGroup || c > dominantGroup.count) dominantGroup = entry;
      });

      byDate[dateIso] = {
        dateIso: dateIso,
        labels: dayLabels,
        groups: dayGroups,
        dominantGroupId: dominantGroup ? dominantGroup.id : '',
        dominantColor: dominantGroup ? dominantGroup.color : ''
      };

      var parsed = Cal.parseIso(dateIso);
      if (parsed && parsed.monthIndex >= 0 && parsed.monthIndex < 12) {
        var mSlot = byMonthGroupCounts[parsed.monthIndex];
        mSlot.days++;
        dayGroups.forEach(function (dg) {
          mSlot.counts[dg.id] += dg.count;
          mSlot.total += dg.count;
        });
      }
    });

    var maxEmotionCount = 0;
    Object.keys(emotionCounts).forEach(function (lbl) {
      if (emotionCounts[lbl] > maxEmotionCount) maxEmotionCount = emotionCounts[lbl];
    });

    var dominantGroupSummary = null;
    var groups = MOOD_CATEGORIES.map(function (cat) {
      var gCount = 0;
      var emotions = cat.emotions.map(function (em) {
        var c = emotionCounts[em.label] || 0;
        gCount += c;
        return {
          label: em.label,
          color: em.color,
          borderColor: em.borderColor,
          desc: em.desc,
          count: c,
          pct: totalMarks > 0 ? Math.round((c / totalMarks) * 100) : 0,
          dates: emotionDates[em.label] || []
        };
      });
      var gDates = Object.keys(groupDatesSet[cat.id]).sort();
      var gSummary = {
        id: cat.id,
        title: cat.title,
        shortTitle: cat.shortTitle,
        color: cat.color,
        borderColor: cat.borderColor,
        textColor: cat.textColor,
        logic: cat.logic,
        role: cat.role,
        count: gCount,
        pct: totalMarks > 0 ? Math.round((gCount / totalMarks) * 100) : 0,
        daysCount: gDates.length,
        dates: gDates,
        emotions: emotions
      };
      if (gCount > 0 && (!dominantGroupSummary || gCount > dominantGroupSummary.count)) {
        dominantGroupSummary = gSummary;
      }
      return gSummary;
    });

    var byMonth = byMonthGroupCounts.map(function (slot) {
      var mGroups = [];
      MOOD_CATEGORIES.forEach(function (cat) {
        var c = slot.counts[cat.id] || 0;
        if (c > 0) {
          mGroups.push({
            id: cat.id,
            title: cat.title,
            shortTitle: cat.shortTitle,
            color: cat.color,
            borderColor: cat.borderColor,
            count: c,
            share: slot.total > 0 ? (c / slot.total) : 0
          });
        }
      });
      return {
        monthIndex: slot.monthIndex,
        code: Cal.MONTHS[slot.monthIndex].code,
        name: Cal.MONTHS[slot.monthIndex].name,
        days: slot.days,
        total: slot.total,
        groups: mGroups
      };
    });

    return {
      scope: isYear ? 'year' : 'month',
      monthIndex: mIdx,
      totalDays: totalDays,
      totalMarks: totalMarks,
      maxEmotionCount: maxEmotionCount,
      dominantGroup: dominantGroupSummary,
      groups: groups,
      byDate: byDate,
      byMonth: byMonth
    };
  }

  function computeDailyTrackerMetrics(state, monthIndex) {
    var mIdx = Math.max(0, Math.min(11, Number(monthIndex) || 0));
    var prefix = '2027-' + Cal.pad2(mIdx + 1) + '-';
    var prevPrefix = mIdx > 0 ? ('2027-' + Cal.pad2(mIdx) + '-') : null;
    var daysInMonth = Cal.MONTHS[mIdx].days;
    var trackers = Array.isArray(state && state.dailyTrackers) ? state.dailyTrackers : [];
    var allLogs = (state && state.dailyTrackerLogs) || {};

    var totalMonthMarks = 0;
    var totalYearMarks = 0;

    var items = trackers.map(function (tr) {
      var logs = allLogs[tr.id] || {};
      var monthCount = 0;
      var prevMonthCount = prevPrefix ? 0 : null;
      var yearCount = 0;
      var byMonth = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

      Object.keys(logs).forEach(function (d) {
        if (!logs[d] || !Sec.DATE_RE.test(d)) return;
        yearCount++;
        var p = Cal.parseIso(d);
        if (p && p.monthIndex >= 0 && p.monthIndex < 12) byMonth[p.monthIndex]++;
        if (d.indexOf(prefix) === 0) monthCount++;
        if (prevPrefix && d.indexOf(prevPrefix) === 0) prevMonthCount++;
      });

      totalMonthMarks += monthCount;
      totalYearMarks += yearCount;

      return {
        id: tr.id,
        emoji: tr.emoji,
        label: tr.label,
        monthCount: monthCount,
        monthPct: daysInMonth > 0 ? Math.round((monthCount / daysInMonth) * 100) : 0,
        prevMonthCount: prevMonthCount,
        deltaCount: prevMonthCount !== null ? (monthCount - prevMonthCount) : 0,
        yearCount: yearCount,
        byMonth: byMonth
      };
    });

    return {
      monthIndex: mIdx,
      monthName: Cal.MONTHS[mIdx].name,
      prevMonthName: mIdx > 0 ? Cal.MONTHS[mIdx - 1].name : null,
      daysInMonth: daysInMonth,
      totalMonthMarks: totalMonthMarks,
      totalYearMarks: totalYearMarks,
      items: items
    };
  }

  function getCalendarCategoryById(state, catId) {
    var list = (state && state.calendarCategories) || DEFAULT_CALENDAR_CATEGORIES;
    var found = list.find(function (c) { return c.id === catId; });
    if (found) return found;
    var defFound = DEFAULT_CALENDAR_CATEGORIES.find(function (c) { return c.id === catId; });
    return defFound || { id: catId || '', emoji: '📌', label: 'Evento' };
  }

  function resolveCalendarEvent(state, ev) {
    var cat = getCalendarCategoryById(state, ev.categoryId);
    var endDate = (ev.endDate && ev.endDate >= ev.date) ? ev.endDate : ev.date;
    return {
      id: ev.id,
      date: ev.date,
      endDate: endDate,
      categoryId: ev.categoryId,
      emoji: cat.emoji,
      categoryLabel: cat.label,
      title: ev.title && ev.title.trim() ? ev.title.trim() : cat.label
    };
  }

  function getCalendarEventsForDate(state, dateIso) {
    var events = (state && state.calendarEvents) || [];
    var out = [];
    for (var i = 0; i < events.length; i++) {
      var ev = events[i];
      var endDt = (ev.endDate && ev.endDate >= ev.date) ? ev.endDate : ev.date;
      if (dateIso >= ev.date && dateIso <= endDt) {
        out.push(resolveCalendarEvent(state, ev));
      }
    }
    return out;
  }

  function getCalendarEventsForMonth(state, monthIndex) {
    var mIdx = Math.max(0, Math.min(11, Number(monthIndex) || 0));
    var mInfo = Cal.MONTHS[mIdx];
    var mStart = Cal.toIso(2027, mIdx, 1);
    var mEnd = Cal.toIso(2027, mIdx, mInfo.days);
    var events = (state && state.calendarEvents) || [];
    var out = [];
    for (var i = 0; i < events.length; i++) {
      var ev = events[i];
      var endDt = (ev.endDate && ev.endDate >= ev.date) ? ev.endDate : ev.date;
      if (endDt >= mStart && ev.date <= mEnd) {
        var resolved = resolveCalendarEvent(state, ev);
        resolved.dateLabel = resolved.endDate > resolved.date
          ? (Cal.formatShortBr(resolved.date) + ' a ' + Cal.formatShortBr(resolved.endDate))
          : Cal.formatShortBr(resolved.date);
        out.push(resolved);
      }
    }
    out.sort(function (a, b) {
      return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0);
    });
    return out;
  }

  function getMonthColor(state, monthIndex) {
    var idx = Math.max(0, Math.min(11, Number(monthIndex) || 0));
    var custom = state && state.monthColors && state.monthColors[String(idx)];
    if (typeof custom === 'string' && /^#[0-9A-Fa-f]{6}$/.test(custom)) return custom;
    return (Cal.MONTHS[idx] && Cal.MONTHS[idx].color) || '#6E142D';
  }

  function hexToRgb(hex) {
    var clean = String(hex || '#6E142D').replace('#', '');
    if (clean.length !== 6) return { r: 110, g: 20, b: 45 };
    return {
      r: parseInt(clean.slice(0, 2), 16) || 0,
      g: parseInt(clean.slice(2, 4), 16) || 0,
      b: parseInt(clean.slice(4, 6), 16) || 0
    };
  }

  function mixHex(hex, targetR, targetG, targetB, ratio) {
    var c = hexToRgb(hex);
    var r = Math.round(c.r + (targetR - c.r) * ratio);
    var g = Math.round(c.g + (targetG - c.g) * ratio);
    var b = Math.round(c.b + (targetB - c.b) * ratio);
    var h = function (v) {
      var s = Math.max(0, Math.min(255, v)).toString(16);
      return s.length < 2 ? '0' + s : s;
    };
    return '#' + h(r) + h(g) + h(b);
  }

  function getMonthPaletteVars(hex) {
    var base = /^#[0-9A-Fa-f]{6}$/.test(String(hex || '')) ? hex : '#6E142D';
    return {
      base: base,
      dark: mixHex(base, 18, 6, 12, 0.42),
      bright: mixHex(base, 255, 225, 235, 0.2),
      soft: mixHex(base, 255, 250, 251, 0.88),
      softStrong: mixHex(base, 255, 245, 248, 0.78),
      line: mixHex(base, 255, 245, 248, 0.72),
      lineStrong: mixHex(base, 255, 245, 248, 0.54)
    };
  }

  function isHabitActiveForDate(habit, dateIso) {
    if (!habit) return false;
    var days = Array.isArray(habit.days) ? habit.days : [];
    if (!days.length) return true;
    var p = Cal.parseIso(dateIso);
    if (!p) return true;
    var wk = Cal.getWeekdayMon(p.year, p.monthIndex, p.day);
    return days.indexOf(wk) >= 0;
  }

  var api = {
    STORAGE_KEY: STORAGE_KEY,
    SCHEMA_VERSION: SCHEMA_VERSION,
    MOOD_CATEGORIES: MOOD_CATEGORIES,
    MOOD_OPTIONS: MOOD_OPTIONS,
    DEFAULT_DAILY_TRACKERS: DEFAULT_DAILY_TRACKERS,
    DEFAULT_CALENDAR_CATEGORIES: DEFAULT_CALENDAR_CATEGORIES,
    BOOKMARK_STYLES: BOOKMARK_STYLES,
    MONTH_COLOR_PALETTE: MONTH_COLOR_PALETTE,
    getMonthColor: getMonthColor,
    getMonthPaletteVars: getMonthPaletteVars,
    isHabitActiveForDate: isHabitActiveForDate,
    MOOD_BY_LABEL: MOOD_BY_LABEL,
    normalizeMoodLabel: normalizeMoodLabel,
    getMoodList: getMoodList,
    getCalendarCategoryById: getCalendarCategoryById,
    getCalendarEventsForDate: getCalendarEventsForDate,
    getCalendarEventsForMonth: getCalendarEventsForMonth,
    DEFAULT_MENU_ITEMS: DEFAULT_MENU_ITEMS,
    DEFAULT_STICKERS: DEFAULT_STICKERS,
    createDefaultState: createDefaultState,
    sanitizeState: sanitizeState,
    loadState: loadState,
    saveState: saveState,
    exportBackupPayload: exportBackupPayload,
    parseBackupJson: parseBackupJson,
    computeMonthMetrics: computeMonthMetrics,
    computePeriodComparison: computePeriodComparison,
    computeMoodAnalytics: computeMoodAnalytics,
    computeDailyTrackerMetrics: computeDailyTrackerMetrics
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.PlannerStorage = api;
})(typeof window !== 'undefined' ? window : null);
