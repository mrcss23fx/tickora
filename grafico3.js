/* Tickora · gráfico, parte 3 (como en las plataformas profesionales):
   - barra de abajo: rangos 1D … Todo, ir a una fecha (Alt + G), hora con su zona horaria, escala %, log y auto
   - menú del botón derecho: en el gráfico, en la escala de precios y en cada dibujo
   - comparar con otros mercados (hasta 5, en % desde la primera vela que se ve)
   - ventana de datos: los valores de la vela bajo el cursor
   Se engancha a cada gráfico con window.TkChartExt2 (lo llama grafico2.js). */
(function () {
  "use strict";
  const KC = window.klinecharts;
  if (!KC || !window.TkChart) return;
  const TK = window.TkChart, U = TK.U;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nf = (v, d) => (v == null || !isFinite(v)) ? "—" : Number(v).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });
  const big = v => (v == null || !isFinite(v)) ? "—" : Math.abs(v) >= 1e5 ? Number(v).toLocaleString("es-ES", { notation: "compact", maximumFractionDigits: 2 }) : Number(v).toLocaleString("es-ES", { maximumFractionDigits: Math.abs(v) >= 100 ? 0 : 2 });
  const ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* lleno */ } }
  };
  const mac = /Mac|iPhone|iPad/.test(navigator.platform), ALT = mac ? "⌥" : "Alt", CMD = mac ? "⌘" : "Ctrl";
  const SV = (d, s) => `<svg width="${s || 16}" height="${s || 16}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  /* iconos propios de Tickora (trazo fino, esquinas redondeadas) */
  const IC3 = {
    cal: '<rect x="3" y="4.5" width="14" height="12.5" rx="2"/><path d="M3 8.5h14M7 2.5v4M13 2.5v4M7 12.5h2.5"/>',
    table: '<rect x="3" y="3.5" width="14" height="13" rx="2"/><path d="M3 8h14M3 12.3h14M8.5 8v8.5"/>',
    cmp: '<path d="M2.5 15l4.2-4.6 3 2.6 4.6-6.2 3.2 3.2"/><path d="M2.5 9.5l4.2 2.2 3-3.4 4.6 1.6 3.2-2.4" stroke-dasharray="1.6 2.2"/>',
    plusc: '<circle cx="10" cy="10" r="7.3"/><path d="M10 6.6v6.8M6.6 10h6.8"/>',
    copy: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M13 7V5a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2"/>',
    paste: '<rect x="4" y="4" width="12" height="13.5" rx="2"/><path d="M7.5 4V2.5h5V4M7.5 9h5M7.5 12.5h5"/>',
    bell: '<path d="M5 13.5V9a5 5 0 0110 0v4.5l1.5 2h-13z"/><path d="M8.5 17.5a1.8 1.8 0 003 0"/>',
    hline: '<path d="M2.5 10h15"/><circle cx="10" cy="10" r="1.7"/>',
    vline: '<path d="M10 2.5v15"/><circle cx="10" cy="10" r="1.7"/>',
    reset: '<path d="M4.2 10.5a5.8 5.8 0 1 0 1.7-4.6"/><path d="M4 3.4v3.4h3.4"/>',
    front: '<rect x="3" y="3" width="9" height="9" rx="1.6" stroke-dasharray="2 2"/><rect x="8" y="8" width="9" height="9" rx="1.6" style="fill:var(--card)"/><rect x="8" y="8" width="9" height="9" rx="1.6" fill="currentColor" fill-opacity=".28"/>',
    back: '<rect x="8" y="8" width="9" height="9" rx="1.6" fill="currentColor" fill-opacity=".28"/><rect x="3" y="3" width="9" height="9" rx="1.6" stroke-dasharray="2 2" style="fill:var(--card)"/>',
    scale: '<path d="M14.5 3v14M14.5 5H17M14.5 10H17M14.5 15H17"/><path d="M3 14.5l3.4-4.6 2.8 2.3 2.8-4.2"/>',
    brush: '<path d="M12.5 3.5l4 4-7 7-4-4z"/><path d="M5.5 10.5l-2 6 6-2"/>',
    x: '<path d="M5 5l10 10M15 5L5 15"/>',
    dot: '<circle cx="10" cy="10" r="3.2" fill="currentColor" stroke="none"/>'
  };
  const ic = (n, s) => IC3[n] ? SV(IC3[n], s || 16) : U.icon(n, s || 16);
  const CMP_COL = () => U.CDARK ? ["#b394ff", "#4fd1db", "#f07cc0", "#e9c948", "#aab4c8"] : ["#7b4fd6", "#0b8a96", "#b0287a", "#8c6f00", "#5a6478"];
  const RANGES = [["1D", "1m", 1, "Último día, en velas de 1 minuto"], ["5D", "5m", 5, "Últimos 5 días, en velas de 5 minutos"], ["1M", "30m", 30, "Último mes, en velas de 30 minutos"],
    ["3M", "1h", 91, "Últimos 3 meses, en velas de 1 hora"], ["6M", "2h", 182, "Últimos 6 meses, en velas de 2 horas"], ["YTD", "1d", "ytd", "Desde el 1 de enero, en velas diarias"],
    ["1A", "1d", 365, "Último año, en velas diarias"], ["5A", "1w", 1826, "Últimos 5 años, en velas semanales"], ["Todo", "1M", "all", "Todo el historial, en velas mensuales"]];

  /* ---------- horas y zonas horarias ---------- */
  const devTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch (e) { return "UTC"; } };
  const tzOf = () => { const z = (U.CFG || {}).tz; return !z || z === "auto" ? devTz() : z; };
  const FMT = {};
  function fmt(tz, o) { const k = tz + JSON.stringify(o); try { return FMT[k] || (FMT[k] = new Intl.DateTimeFormat("es-ES", Object.assign({ timeZone: tz }, o))); } catch (e) { return FMT[k] = new Intl.DateTimeFormat("es-ES", o); } }
  function parts(ms, tz) {
    const p = {}; try { new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(ms)).forEach(x => { p[x.type] = x.value; }); } catch (e) { const d = new Date(ms); return { y: d.getFullYear(), mo: d.getMonth() + 1, d: d.getDate(), h: d.getHours(), mi: d.getMinutes(), s: d.getSeconds() }; }
    return { y: +p.year, mo: +p.month, d: +p.day, h: (+p.hour) % 24, mi: +p.minute, s: +p.second };
  }
  const tzOff = (ms, tz) => { const p = parts(ms, tz); return Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s) - Math.floor(ms / 1000) * 1000; };
  function localMs(y, mo, d, h, mi, tz) { const g = Date.UTC(y, mo - 1, d, h || 0, mi || 0); let t = g - tzOff(g, tz); t = g - tzOff(t, tz); return t; }
  const p2 = n => String(n).padStart(2, "0");
  const dateStr = (ms, tz) => { const p = parts(ms, tz); return `${p.y}-${p2(p.mo)}-${p2(p.d)}`; };
  const timeStr = (ms, tz) => { const p = parts(ms, tz); return `${p2(p.h)}:${p2(p.mi)}`; };
  function offLabel(tz) {
    try { const x = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "shortOffset" }).formatToParts(new Date()).find(z => z.type === "timeZoneName"); if (x) return x.value.replace("GMT", "UTC"); } catch (e) { /* navegador antiguo */ }
    const m = Math.round(tzOff(Date.now(), tz) / 6e4); if (!m) return "UTC"; const a = Math.abs(m); return "UTC" + (m > 0 ? "+" : "−") + Math.floor(a / 60) + (a % 60 ? ":" + p2(a % 60) : "");
  }
  const tzName = tz => { const f = (U.TZS || []).find(x => x[0] === tz); return f ? f[1] : tz.split("/").pop().replace(/_/g, " "); };
  const lowerBound = (L, ts) => { let lo = 0, hi = L.length; while (lo < hi) { const m = (lo + hi) >> 1; if (L[m].timestamp < ts) lo = m + 1; else hi = m; } return lo; };
  const upperBound = (L, ts) => { let lo = 0, hi = L.length; while (lo < hi) { const m = (lo + hi) >> 1; if (L[m].timestamp <= ts) lo = m + 1; else hi = m; } return lo; };

  /* ---------- un solo menú flotante para todos los gráficos ---------- */
  const MENU = (() => {
    let el = null, items = [], prev = null;
    function ensure() {
      if (el && document.body.contains(el)) return el;
      el = document.createElement("div"); el.className = "gx-pop g3-cm"; el.hidden = true; el.tabIndex = -1;
      el.setAttribute("role", "menu");
      el.addEventListener("click", e => {
        const b = e.target.closest("[data-mi]"); if (!b || b.disabled) return;
        const it = items[+b.dataset.mi]; close(true);
        if (it && it.f) { try { it.f(); } catch (x) { console.error("menú", x); } }
      });
      el.addEventListener("contextmenu", e => e.preventDefault());
      document.body.appendChild(el); return el;
    }
    const btns = () => Array.from(el.querySelectorAll("[data-mi]:not(:disabled)"));
    function key(e) {
      if (!el || el.hidden) return;
      const k = e.key, list = btns(), i = list.indexOf(document.activeElement);
      if (k === "Escape" || k === "Tab") { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (k === "ArrowDown" || k === "ArrowUp" || k === "Home" || k === "End") {
        e.preventDefault(); e.stopPropagation(); if (!list.length) return;
        const n = k === "Home" ? 0 : k === "End" ? list.length - 1 : k === "ArrowDown" ? (i + 1) % list.length : (i <= 0 ? list.length - 1 : i - 1);
        list[n].focus(); return;
      }
      if ((k === "Enter" || k === " ") && i >= 0) { e.preventDefault(); e.stopPropagation(); list[i].click(); return; }
      if (k.length === 1 && !e.ctrlKey && !e.metaKey) { e.stopPropagation(); close(); }
    }
    function outside(e) { if (el && !el.contains(e.target)) close(true); }
    function wheel(e) { if (el && !el.contains(e.target)) close(true); }
    function render(list) {
      items = []; let html = "", lastSep = true;
      list.filter(Boolean).forEach((it, n, arr) => {
        if (it === "-") { if (!lastSep && arr.slice(n + 1).some(z => z && z !== "-" && !z.head)) { html += '<div class="g3-sep" role="separator"></div>'; lastSep = true; } return; }
        if (it.head) { html += `<div class="gx-mh">${esc(it.head)}</div>`; lastSep = true; return; }
        const k = items.push(it) - 1, chk = it.on != null || it.radio != null, on = !!(it.on || it.radio);
        const role = it.radio != null ? "menuitemradio" : it.on != null ? "menuitemcheckbox" : "menuitem";
        const lead = chk ? (on ? (it.radio != null ? ic("dot", 16) : U.icon("check", 16)) : (it.ic ? ic(it.ic, 16) : "")) : (it.ic ? ic(it.ic, 16) : "");
        html += `<button type="button" class="gx-mi g3-mi" role="${role}" data-mi="${k}"${chk ? ` aria-checked="${on}"` : ""}${it.dis ? " disabled" : ""}${it.title ? ` title="${esc(it.title)}"` : ""}><span class="g3-mic">${lead}</span><span class="g3-l">${esc(it.t)}</span>${it.k ? `<small>${esc(it.k)}</small>` : ""}</button>`;
        lastSep = false;
      });
      return html.replace(/(<div class="g3-sep" role="separator"><\/div>)+$/, "");
    }
    function open(list, cx, cy, o) {
      o = o || {}; ensure(); close();
      el.innerHTML = render(list); if (!items.length) return;
      el.setAttribute("aria-label", o.label || "Menú");
      el.style.left = "0px"; el.style.top = "0px"; el.style.minWidth = o.minW ? o.minW + "px" : ""; el.hidden = false;
      const w = el.offsetWidth, h = el.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
      let x = o.alignRight ? cx - w : cx, y = o.above ? cy - h - 6 : cy;
      if (x + w > vw - 8) x = o.alignRight ? vw - w - 8 : cx - w;
      x = Math.max(8, Math.min(x, vw - w - 8));
      if (y + h > vh - 8) y = Math.max(8, cy - h);
      if (y < 8) y = 8;
      el.style.left = Math.round(x) + "px"; el.style.top = Math.round(y) + "px";
      prev = document.activeElement;
      try { el.focus({ preventScroll: true }); } catch (e) { /* nada */ }
      if (o.focusFirst) { const b = btns()[0]; b && b.focus(); }
      document.addEventListener("pointerdown", outside, true);
      document.addEventListener("keydown", key, true);
      document.addEventListener("wheel", wheel, { capture: true, passive: true });
      window.addEventListener("blur", onBlur); window.addEventListener("resize", onBlur);
    }
    const onBlur = () => close(true);
    function close(keepFocus) {
      if (!el || el.hidden) return;
      el.hidden = true; el.innerHTML = ""; items = [];
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", key, true);
      document.removeEventListener("wheel", wheel, { capture: true });
      window.removeEventListener("blur", onBlur); window.removeEventListener("resize", onBlur);
      if (!keepFocus && prev && prev.focus && document.body.contains(prev)) { try { prev.focus({ preventScroll: true }); } catch (e) { /* nada */ } }
      prev = null;
    }
    return { open, close, get isOpen() { return !!el && !el.hidden; } };
  })();

  /* ---------- la línea de cada mercado comparado (un indicador sobre las velas) ---------- */
  const CALC = {};
  KC.registerIndicator({
    name: "TKCMP", shortName: "Comparar", series: "price", precision: 10, calcParams: [0, 0], figures: [],
    calc: (list, ind) => { const f = CALC[(ind.extendData || {}).key]; return f ? f(list, +ind.calcParams[0] || 0) : list.map(() => ({})); }
  });

  /* ---------- capas propias sobre las velas: cierre de ayer, separación de días, horario de la bolsa y marcas de ejecución ---------- */
  const LAY = {}; // por gráfico: funciones que dibujan
  const layer = (name, z) => KC.registerIndicator({
    name, shortName: "", series: "price", precision: 10, calcParams: [], figures: [], zLevel: z || 0,
    calc: list => list.map(() => ({})),
    draw: a => { const ed = a.indicator.extendData || {}, L = LAY[ed.key]; if (L && L[name]) { try { L[name](a); } catch (e) { /* nada */ } } return true; }
  });
  layer("TKPDC"); layer("TKBRK", -1); layer("TKSESS", -1); layer("TKEXEC", 1); layer("TKPOSBG", -1); layer("TKDRAWBG", -1); layer("TKPLAN", -1); layer("TKNEWS", -1); layer("TKPLANL", 1);
  /* horario normal de cada bolsa [zona, abre, cierra] en minutos del día */
  const SESS = { US: ["America/New_York", 570, 960], EU: ["Europe/Berlin", 540, 1050], GB: ["Europe/London", 480, 990], CH: ["Europe/Zurich", 540, 1050],
    JP: ["Asia/Tokyo", 540, 900], HK: ["Asia/Hong_Kong", 570, 960], AU: ["Australia/Sydney", 600, 960] };
  function sessOf(sym) {
    const s = String(sym || "").toUpperCase(), m = s.match(/\.([A-Z]{2})$/);
    if (m) return m[1] === "US" ? SESS.US : m[1] === "GB" ? SESS.GB : m[1] === "CH" ? SESS.CH : m[1] === "JP" ? SESS.JP : m[1] === "HK" ? SESS.HK : /^(DE|FR|ES|IT|NL|AT|BE|FI|IE|PT|DK|SE|NO)$/.test(m[1]) ? SESS.EU : null;
    if (/^(M?ES|M?NQ|M?YM|RTY|M2K)1!$/.test(s) || /^(US30|DJ30|US500|SPX500|NAS100|US100|USTEC|US2000)/.test(s)) return SESS.US;
    if (/^(GER40|DE40|FRA40|SPA35|ES35|EU50|STOXX50|ITA40|NLD25)/.test(s)) return SESS.EU;
    if (/^UK100/.test(s)) return SESS.GB; if (/^SWI20/.test(s)) return SESS.CH; if (/^(JPN225|JP225)/.test(s)) return SESS.JP; if (/^HK50/.test(s)) return SESS.HK; if (/^AUS200/.test(s)) return SESS.AU;
    return null;
  }
  const OFFC = new Map();
  function offAt(ts, tz) { // minutos que suma la zona horaria a la hora universal (se guarda por hora)
    const k = tz + "|" + Math.floor(ts / 36e5); let v = OFFC.get(k); if (v != null) return v;
    try { const p = {}; new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(ts)).forEach(x => { p[x.type] = x.value; });
      v = Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute) - Math.floor(ts / 6e4) * 6e4) / 6e4); } catch (e) { v = 0; }
    if (OFFC.size > 5000) OFFC.clear(); OFFC.set(k, v); return v;
  }
  const localMin = (ts, tz) => Math.floor(ts / 6e4) + offAt(ts, tz); // minutos desde 1970 en la hora local de esa zona
  function minOfDay(ts, tz) { const lm = localMin(ts, tz); return { m: ((lm % 1440) + 1440) % 1440, day: Math.floor(lm / 1440) }; }
  /* sonido corto al ejecutarse una orden de práctica (sin archivos: se genera en el navegador) */
  let AC = null;
  function beep(kind, vol) {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume();
      const g = AC.createGain(), t0 = AC.currentTime, v = Math.max(0.01, Math.min(1, (vol || 60) / 100)) * 0.25; g.connect(AC.destination);
      const notes = kind === "close" ? [784, 523] : [660, 990];
      notes.forEach((f, i) => { const o = AC.createOscillator(); o.type = "sine"; o.frequency.value = f; const gg = AC.createGain(); gg.gain.setValueAtTime(0, t0 + i * 0.11); gg.gain.linearRampToValueAtTime(v, t0 + i * 0.11 + 0.01); gg.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.11 + 0.18); o.connect(gg); gg.connect(g); o.start(t0 + i * 0.11); o.stop(t0 + i * 0.11 + 0.2); });
    } catch (e) { /* sin sonido */ }
  }
  const PAINT = new Set(); // barras de abajo abiertas (para repintar todas a la vez)
  const repaintAll = () => PAINT.forEach(f => { try { f(); } catch (e) { /* gráfico cerrado */ } });

  function ext(me, X, HK) {
    const { st, ch, $ } = X, opts = X.opts || {};
    const gx = $(".gx"), body = $(".gx-body"), canvas = $(".gx-canvas"), box = $(".gx-chart");
    if (!gx || !body || !canvas || !box) return;
    let alive = true;
    const say = (t, ms) => { X.hint(t); clearTimeout(say.t); say.t = setTimeout(() => { if (alive) X.hint(""); }, ms || 3200); };
    const CFG = U.CFG;
    const digitsOf = s => TK.digits(s);

    /* ===== esperar a que lleguen las velas nuevas ===== */
    let pend = null, pendT = 0;
    function afterLoad(fn) { pend = fn; clearTimeout(pendT); if (fn) pendT = setTimeout(() => { pend = null; }, 30000); }
    { const prevOD = HK.onData; HK.onData = () => { prevOD && prevOD(); if (pend) { const f = pend; pend = null; setTimeout(() => { if (alive) try { f(); } catch (e) { console.error(e); } }, 60); } }; }

    /* ===== escala: normal, log, %, auto ===== */
    const C = { list: [], ver: 0, from: 0, raw: [], base: [], pct: false };
    HK.scaleName = () => C.pct && C.list.length && !X.R.on ? "percentage" : null;
    const effScale = () => (HK.scaleName && HK.scaleName()) || CFG.scale || "normal";
    function yAx() { try { const p = ch.getDrawPaneById("candle_pane"); return p.getYAxisComponentById ? p.getYAxisComponentById(p.getDefaultYAxisId()) : p.getYAxisComponents()[0]; } catch (e) { return null; } }
    function autoOn() { const a = yAx(); return !a || !a.getAutoCalcTickFlag || !!a.getAutoCalcTickFlag(); }
    const scaleAll = () => { TK.all.forEach(x => { try { x.X && x.X.applyScale(); } catch (e) { /* nada */ } }); repaintAll(); };
    function setScale(name) { C.pct = false; CFG.scale = name; X.cfgSave(); scaleAll(); }
    function toggleScale(name) { setScale(effScale() === name ? "normal" : name); say(effScale() === "logarithm" ? "Escala logarítmica" : effScale() === "percentage" ? "Escala en porcentaje desde la primera vela que se ve" : "Escala normal", 1800); }
    function setAuto(on) { if (on) X.applyScale(); else { const a = yAx(); if (a && a.setAutoCalcTickFlag) a.setAutoCalcTickFlag(false); } paintBot(); }
    function invert() { CFG.inv = !CFG.inv; X.cfgSave(); scaleAll(); say(CFG.inv ? "Escala invertida" : "Escala normal (sin invertir)", 1600); }
    /* se puede alejar más (como en las plataformas profesionales): así «1D» cabe entero en velas de 1 minuto (más aún con «Permitir alejar más») */
    try { ch.setLayoutOptions({ barSpaceLimit: { min: CFG.zoomOut ? 0.12 : 0.5, max: 50 } }); } catch (e) { /* versión sin la opción */ }
    let defBS = 8; try { const b = ch.getBarSpace(); defBS = (b && (b.bar || b)) || 8; } catch (e) { /* nada */ }
    function resetView(scroll) {
      try { ch.setBarSpace(defBS); } catch (e) { /* nada */ }
      X.applyScale(); X.applyRight && X.applyRight();
      if (scroll) { try { ch.scrollToRealTime(200); } catch (e) { /* nada */ } }
      paintBot();
    }

    /* ===== encajar un rango de fechas en la pantalla ===== */
    function fitRange(start, end) {
      const L = ch.getDataList(); if (!L.length) return;
      let i0 = 0, i1 = L.length - 1;
      if (start != null) i0 = Math.min(i1, lowerBound(L, start));
      if (end != null) i1 = Math.max(i0, upperBound(L, end) - 1);
      const n = i1 - i0 + 1, mb = ch.getSize("candle_pane", "main"), w = (mb && mb.width) || box.clientWidth || 600;
      const extra = end != null ? 0.5 : Math.max(0, +CFG.mRight || 0) + 0.5;
      const bs = Math.max(CFG.zoomOut ? 0.12 : 0.5, Math.min(50, w / (n + extra)));
      try { ch.setBarSpace(bs); } catch (e) { /* nada */ }
      X.applyRight && X.applyRight();
      try { if (end != null) ch.scrollToDataIndex(i1); else ch.scrollToRealTime(); } catch (e) { /* nada */ }
      X.applyScale(); paintBot();
    }
    const ytdStart = end => { const p = parts(end, tzOf()); return localMs(p.y, 1, 1, 0, 0, tzOf()); };
    function doRange(r) {
      if (X.R.on) { say("Los rangos son para el gráfico en vivo: sal de la práctica para usarlos."); return; }
      const tf = r[1], span = r[2];
      if (!U.TF_MS[tf]) U.addTf(tf);
      const startFor = end => span === "all" ? null : span === "ytd" ? ytdStart(end) : end - span * 864e5;
      const fitNow = () => { const L = ch.getDataList(); if (!L.length) return; fitRange(startFor(L[L.length - 1].timestamp), null); };
      const L = ch.getDataList();
      if (st.tf !== tf) {
        afterLoad(fitNow);
        try { ch.scrollToRealTime(); } catch (e) { /* nada */ }
        X.setTf(tf);
        if (st.tf !== tf) { afterLoad(null); return; }
        const s0 = startFor(Date.now()); if (s0 != null) st.anchor = s0 - 4 * 864e5; // margen por fines de semana y festivos
        return;
      }
      const s0 = L.length ? startFor(L[L.length - 1].timestamp) : null;
      if (s0 != null && L.length && L[0].timestamp > s0) { afterLoad(fitNow); try { ch.scrollToRealTime(); } catch (e) { /* nada */ } st.anchor = s0 - 864e5; ch.resetData(); }
      else fitNow();
    }

    /* ===== ir a una fecha ===== */
    function tfFor(age, bars, from) {
      const pub = st.prov && st.prov.id === "publico" && !st.prov.deep;
      const ok = k => (!pub || !X.PUB_DAYS[k] || age < (X.PUB_DAYS[k] - 1) * 864e5) && bars(k) <= 8000;
      const timeTf = k => !U.tfKind || U.tfKind(k) === "time";
      if (!timeTf(from)) from = "1m"; // en ticks o rangos, ir a una fecha pasa a velas de tiempo
      if (ok(from)) return from;
      return U.TFS.map(t => t[0]).filter(k => timeTf(k) && U.TF_MS[k] > U.TF_MS[from]).sort((a, b) => U.TF_MS[a] - U.TF_MS[b]).find(ok) || "1w";
    }
    function flashAt(ts) {
      const L = ch.getDataList(); if (!L.length) return;
      const i = Math.max(0, upperBound(L, ts) - 1);
      let px = null; try { px = ch.convertToPixel({ dataIndex: i, timestamp: L[i].timestamp }, { paneId: "candle_pane", absolute: true }); } catch (e) { /* fuera */ }
      if (!px || px.x == null || !isFinite(px.x)) return;
      const mb = ch.getSize("candle_pane", "main"), m = document.createElement("div"); m.className = "g3-flash";
      m.style.left = Math.round(px.x + (mb && mb.left > 2 && px.x < mb.left ? mb.left : 0)) + "px"; canvas.appendChild(m);
      setTimeout(() => m.remove(), 2700);
    }
    function goDate(ts) {
      if (X.R.on) { say("En práctica, elige la fecha con «Otra fecha»."); return; }
      const age = Math.max(0, Date.now() - ts), tf = tfFor(age, k => age / U.TF_MS[k], st.tf), L = ch.getDataList();
      const done = () => { X.goAnchor({ ts }); setTimeout(() => flashAt(ts), 90); };
      if (tf === st.tf && L.length && L[0].timestamp <= ts) { done(); return; }
      if (tf !== st.tf) say(`En ${X.tfName(st.tf)} no hay velas de esa fecha: te la enseño en ${X.tfName(tf)}.`, 4200);
      afterLoad(done);
      try { ch.scrollToRealTime(); } catch (e) { /* nada */ }
      const changed = tf !== st.tf;
      if (changed) { X.setTf(tf, ts); if (st.tf !== tf) { afterLoad(null); return; } }
      st.anchor = ts;
      if (!changed) ch.resetData();
    }
    HK.goDate = goDate; // lo usa el desplegable de noticias (noticias-grafico.js)
    function goRange(a, b) {
      if (X.R.on) { say("En práctica, elige la fecha con «Otra fecha»."); return; }
      if (b < a) { const t = a; a = b; b = t; }
      const age = Math.max(0, Date.now() - a), tf = tfFor(age, k => Math.max((b - a) / U.TF_MS[k] * 2.6, age / U.TF_MS[k]), st.tf), L = ch.getDataList();
      const done = () => { fitRange(a, b); setTimeout(() => flashAt(a), 90); };
      if (tf === st.tf && L.length && L[0].timestamp <= a) { done(); return; }
      if (tf !== st.tf) say(`Para ese rango uso velas de ${X.tfName(tf)}.`, 3600);
      afterLoad(done);
      try { ch.scrollToRealTime(); } catch (e) { /* nada */ }
      const changed = tf !== st.tf;
      if (changed) { X.setTf(tf); if (st.tf !== tf) { afterLoad(null); return; } }
      st.anchor = a;
      if (!changed) ch.resetData();
    }
    function gotoDialog(tab) {
      if (X.R.on) { say("En práctica, elige la fecha con «Otra fecha»."); return; }
      MENU.close(true);
      const tz = tzOf(), L = ch.getDataList(), last = L.length ? L[L.length - 1].timestamp : Date.now();
      let v0 = last - 30 * 864e5, v1 = last; try { const v = ch.getVisibleRange(); if (v && L.length) { v0 = L[Math.max(0, v.from)].timestamp; v1 = L[Math.min(L.length - 1, Math.max(0, v.to - 1))].timestamp; } } catch (e) { /* nada */ }
      const intra = (U.TF_MS[st.tf] || 0) < 864e5;
      const f = (k, lab, type, val, dis) => `<label>${lab}<input type="${type}" class="gx-in" data-gi="${k}" value="${val}"${dis ? " disabled" : ""}></label>`;
      X.openModal(`<div class="gx-dh"><h3>Ir a</h3><button type="button" class="gx-tb gx-ic" data-close aria-label="Cerrar">${U.icon("x", 18)}</button></div>
        <div class="g3-go">
          <div class="gx-seg" role="tablist" aria-label="Qué quieres ver"><button type="button" role="tab" data-gt="d" aria-pressed="${tab !== "r"}">Fecha</button><button type="button" role="tab" data-gt="r" aria-pressed="${tab === "r"}">Rango de fechas</button></div>
          <div class="g3-gp" data-gp="d"${tab === "r" ? " hidden" : ""}>${f("d", "Fecha", "date", dateStr(last, tz))}${f("t", "Hora", "time", intra ? timeStr(last, tz) : "12:00", !intra)}</div>
          <div class="g3-gp" data-gp="r"${tab === "r" ? "" : " hidden"}>${f("d0", "Desde", "date", dateStr(v0, tz))}${f("t0", "Hora", "time", "00:00", !intra)}${f("d1", "Hasta", "date", dateStr(v1, tz))}${f("t1", "Hora", "time", "23:59", !intra)}</div>
          <p class="g3-note">Horas de ${esc(tzName(tz))} (${esc(offLabel(tz))}). Si en ${esc(X.tfName(st.tf))} no hay velas tan antiguas, el gráfico cambia solo a un marco mayor.</p>
          <div class="g3-act"><button type="button" class="gx-btn" data-close>Cancelar</button><button type="button" class="gx-btn g3-pri" data-go>Ir</button></div>
        </div>`, () => {
        const D = $(".gx-dlg"), q = k => D.querySelector(`[data-gi="${k}"]`);
        const msOf = (dk, tk, dflt) => { const d = (q(dk).value || "").split("-").map(Number); if (d.length !== 3 || !d[0]) return null; const t = ((intra && q(tk).value) || dflt).split(":").map(Number); return localMs(d[0], d[1], d[2], t[0] || 0, t[1] || 0, tz); };
        const go = () => {
          const rng = D.querySelector('[data-gt="r"]').getAttribute("aria-pressed") === "true";
          if (rng) { const a = msOf("d0", "t0", "00:00"), b = msOf("d1", "t1", "23:59"); if (a == null || b == null) return; X.closeModal(); goRange(a, b); }
          else { const a = msOf("d", "t", "12:00"); if (a == null) return; X.closeModal(); goDate(a); }
        };
        D.onclick = e => {
          const b = e.target.closest("button"); if (!b) return;
          if (b.hasAttribute("data-close")) { X.closeModal(); return; }
          if (b.dataset.gt) { D.querySelectorAll("[data-gt]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); D.querySelectorAll("[data-gp]").forEach(p => { p.hidden = p.dataset.gp !== b.dataset.gt; }); const i = D.querySelector(`[data-gp="${b.dataset.gt}"] input`); i && i.focus(); return; }
          if (b.hasAttribute("data-go")) go();
        };
        D.onkeydown = e => { if (e.key === "Enter" && e.target.matches("input")) { e.preventDefault(); go(); } };
        const first = D.querySelector(`[data-gp="${tab === "r" ? "r" : "d"}"] input`); if (first) setTimeout(() => first.focus(), 30);
      });
    }

    /* ===== barra de abajo ===== */
    const bot = document.createElement("div"); bot.className = "g3-bot"; bot.setAttribute("role", "toolbar"); bot.setAttribute("aria-label", "Rango de fechas, hora y escala");
    bot.innerHTML = `<div class="g3-rng" role="group" aria-label="Rango de fechas">${RANGES.map((r, i) => `<button type="button" class="g3-b" data-g3r="${i}" title="${esc(r[3])}">${r[0]}</button>`).join("")}</div>
      <span class="gx-vs"></span>
      <button type="button" class="g3-b g3-ic" data-g3="goto" title="Ir a una fecha (${ALT} + G)" aria-label="Ir a una fecha">${ic("cal", 16)}</button>
      <span class="gx-sp"></span>
      <button type="button" class="g3-b g3-clock" data-g3="tz" aria-haspopup="menu" title="Zona horaria del gráfico"><span class="g3-t"></span><span class="g3-z"></span></button>
      <span class="gx-vs"></span>
      <button type="button" class="g3-b g3-ic" data-g3="dw" aria-pressed="false" title="Ventana de datos: los valores de la vela bajo el cursor" aria-label="Ventana de datos">${ic("table", 16)}</button>
      <button type="button" class="g3-b" data-g3="pct" aria-pressed="false" title="Escala en porcentaje desde la primera vela que se ve (${ALT} + P)">%</button>
      <button type="button" class="g3-b" data-g3="log" aria-pressed="false" title="Escala logarítmica (${ALT} + L)">log</button>
      <button type="button" class="g3-b" data-g3="auto" aria-pressed="true" title="Ajustar el precio a la pantalla automáticamente">auto</button>`;
    body.after(bot);
    { const rp = $(".gx-replay"); if (rp) bot.before(rp); } // la barra del backtesting va justo debajo del gráfico, encima de esta
    const clockT = bot.querySelector(".g3-t"), clockZ = bot.querySelector(".g3-z");
    let lastAuto = null;
    function paintBot() {
      if (!alive) return;
      const sc = effScale(), a = autoOn(); lastAuto = a;
      bot.querySelector('[data-g3="pct"]').setAttribute("aria-pressed", String(sc === "percentage"));
      bot.querySelector('[data-g3="log"]').setAttribute("aria-pressed", String(sc === "logarithm"));
      bot.querySelector('[data-g3="auto"]').setAttribute("aria-pressed", String(a));
      bot.querySelector('[data-g3="dw"]').setAttribute("aria-pressed", String(dwOn));
      bot.querySelectorAll("[data-g3r]").forEach((b, i) => { b.disabled = !!X.R.on; b.title = X.R.on ? "En el backtesting el rango lo marca la línea del tiempo de arriba" : RANGES[i][3]; });
    }
    function paintClock() { const tz = tzOf(); clockT.textContent = fmt(tz, { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(new Date()); clockZ.textContent = " (" + offLabel(tz) + ")"; clockZ.parentElement.title = "Zona horaria del gráfico: " + tzName(tz) + ". Toca para cambiarla."; }
    PAINT.add(paintBot);
    function tzMenu(btn) {
      const cur = CFG.tz || "auto", r = btn.getBoundingClientRect();
      MENU.open([{ head: "Zona horaria del gráfico" }].concat((U.TZS || [["auto", "La de tu dispositivo"], ["UTC", "UTC"]]).map(([v, l]) => ({
        t: `${l} · ${offLabel(v === "auto" ? devTz() : v)}`, radio: v === cur,
        f: () => { CFG.tz = v; X.cfgSave(); X.restyleAll(); repaintAll(); paintClock(); }
      }))), r.right, r.top, { above: true, alignRight: true, minW: 250, label: "Zona horaria" });
    }
    bot.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b || b.disabled) return;
      if (b.dataset.g3r) { doRange(RANGES[+b.dataset.g3r]); return; }
      const a = b.dataset.g3;
      if (a === "goto") gotoDialog();
      else if (a === "tz") tzMenu(b);
      else if (a === "dw") dwToggle();
      else if (a === "pct") toggleScale("percentage");
      else if (a === "log") toggleScale("logarithm");
      else if (a === "auto") setAuto(!autoOn());
    });
    canvas.addEventListener("pointerup", () => setTimeout(() => { if (alive && autoOn() !== lastAuto) paintBot(); }, 30));
    canvas.addEventListener("wheel", () => setTimeout(() => { if (alive && autoOn() !== lastAuto) paintBot(); }, 60), { passive: true });

    /* ===== ventana de datos ===== */
    const DW = document.createElement("div"); DW.className = "g3-dw"; DW.hidden = true; DW.setAttribute("role", "region"); DW.setAttribute("aria-label", "Ventana de datos"); canvas.appendChild(DW);
    let dwOn = !!ls.get("tk-dw-" + me.key, false), dwIdx = null;
    ch.subscribeAction("onCrosshairChange", d => {
      let ni = d ? d.dataIndex : null;
      if (d && ni == null && d.x != null && isFinite(d.x)) { try { let r = ch.convertFromPixel([{ x: d.x, y: d.y }], { paneId: d.paneId || "candle_pane" }); r = Array.isArray(r) ? r[0] : r; ni = r ? r.dataIndex : null; } catch (e) { ni = null; } }
      if (ni != null && !isFinite(ni)) ni = null;
      if (ni !== dwIdx) { dwIdx = ni; if (dwOn) dwPaint(); }
    });
    function dwToggle(on) { dwOn = on == null ? !dwOn : !!on; ls.set("tk-dw-" + me.key, dwOn); dwPaint(); paintBot(); }
    function dwPaint() {
      if (!alive) return;
      if (!dwOn) { DW.hidden = true; return; }
      const L = ch.getDataList(); if (!L.length) { DW.hidden = true; return; }
      const i = dwIdx != null ? Math.max(0, Math.min(L.length - 1, dwIdx)) : L.length - 1, b = L[i], pb = L[i - 1], d = X.digits(), tz = tzOf();
      const chg = pb ? b.close - pb.close : b.close - b.open, pct = pb && pb.close ? chg / pb.close * 100 : (b.open ? chg / b.open * 100 : 0);
      const intra = (U.TF_MS[st.tf] || 0) < 864e5;
      const row = (k, v, cls, sty) => `<dt>${esc(k)}</dt><dd${cls ? ` class="${cls}"` : ""}${sty ? ` style="${sty}"` : ""}>${v}</dd>`;
      let h = row("Fecha", esc(fmt(tz, { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date(b.timestamp))));
      if (intra) h += row("Hora", esc(fmt(tz, { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(b.timestamp))));
      h += row("Apertura", nf(b.open, d)) + row("Máximo", nf(b.high, d)) + row("Mínimo", nf(b.low, d)) + row("Cierre", nf(b.close, d), chg >= 0 ? "up" : "dn");
      h += row("Cambio", `${chg >= 0 ? "+" : "−"}${nf(Math.abs(chg), d)} (${chg >= 0 ? "+" : "−"}${nf(Math.abs(pct), 2)} %)`, chg >= 0 ? "up" : "dn");
      if (b.volume) h += row("Volumen", big(b.volume));
      if (C.list.length && !X.R.on) {
        h += `<div class="g3-dws">Comparados</div>`; const cols = CMP_COL();
        C.list.forEach((x, k) => { const v = C.raw[k] ? C.raw[k][i] : null, j = C.base[k], bv = j >= 0 && C.raw[k] ? C.raw[k][j] : null, pc = v != null && bv ? (v / bv - 1) * 100 : null; h += row(x.s, v == null ? "—" : `${nf(v, digitsOf(x.s))}${pc != null ? ` <small>${pc >= 0 ? "+" : "−"}${nf(Math.abs(pc), 2)} %</small>` : ""}`, "", `color:${cols[x.ci % 5]}`); });
      }
      const inds = X.activeInd(), objs = ch.getIndicators();
      const rows = inds.map(x => {
        if (window.TkInd && TkInd.has(x.n)) { const vs = (TkInd.values(ch, x, i) || []).filter(z => z.v !== "∅"), lab2 = TkInd.label(x); if (!vs.length) return ""; return vs.length === 1 ? row(lab2, esc(vs[0].v)) : `<div class="g3-dwi">${esc(lab2)}</div>` + vs.slice(0, 8).map(z => row(z.t, esc(z.v))).join(""); }
        const o = objs.find(y => y.name === x.n); if (!o || !o.result || !o.result[i]) return "";
        const meta = U.IND_BY[x.n], lab = (meta ? meta[1] : x.n) + (x.p && x.p.length ? " " + x.p.join(", ") : "");
        const figs = (o.figures || []).filter(f => o.result[i][f.key] != null); if (!figs.length) return "";
        const pr = o.precision != null && o.precision < 9 ? o.precision : d;
        return figs.length === 1 ? row(lab, Math.abs(o.result[i][figs[0].key]) >= 1e5 ? big(o.result[i][figs[0].key]) : nf(o.result[i][figs[0].key], pr))
          : `<div class="g3-dwi">${esc(lab)}</div>` + figs.slice(0, 6).map(f => row(String(f.title || f.key).replace(/[:：]\s*$/, ""), Math.abs(o.result[i][f.key]) >= 1e5 ? big(o.result[i][f.key]) : nf(o.result[i][f.key], pr))).join("");
      }).join("");
      if (rows) h += `<div class="g3-dws">Indicadores</div>` + rows;
      DW.innerHTML = `<div class="g3-dwh"><b>${esc(st.sym)} · ${esc(U.TF_SHORT[st.tf] || st.tf)}</b><button type="button" data-g3dw="x" title="Cerrar la ventana de datos" aria-label="Cerrar la ventana de datos">${ic("x", 14)}</button></div><dl class="g3-dl">${h}</dl>`;
      let right = 8; try { const ya = ch.getSize("candle_pane", "yAxis"); if (ya && CFG.pos !== "left") right = Math.round(ya.width) + 8; } catch (e) { /* nada */ }
      DW.style.right = right + "px"; DW.hidden = false;
    }
    DW.addEventListener("click", e => { if (e.target.closest('[data-g3dw="x"]')) dwToggle(false); });

    /* ===== comparar con otros mercados ===== */
    function provFor(sym) {
      const wd = U.withDerived;
      if (opts.mt5 && opts.mt5.has && opts.mt5.has(sym) && !(window.TkVivo && TkVivo.has(sym))) return wd(opts.mt5.provider(sym));
      if (U.binSym(sym)) return wd(TK.sources.binance());
      return wd(TK.sources.publico(opts.invoke, digitsOf(sym)));
    }
    const cmpSave = () => ls.set("tk-cmp-" + me.key, C.list.map(x => ({ s: x.s, ci: x.ci, h: x.h ? 1 : 0 })));
    function cmpApply() {
      try { ch.removeIndicator({ name: "TKCMP" }); } catch (e) { /* no estaba */ }
      if (!C.list.length) return;
      const cols = CMP_COL();
      try {
        ch.createIndicator({
          name: "TKCMP", paneId: "candle_pane", calcParams: [C.from, C.ver], precision: 10, extendData: { key: me.key },
          figures: C.list.map((x, k) => ({ key: "c" + k, title: x.s + ": ", type: "line" })),
          styles: { lines: C.list.map(x => ({ color: cols[x.ci % 5], size: 1.6, style: "solid", smooth: false, dashedValue: [2, 2] })) }
        }, true);
      } catch (e) { console.error("comparar", e); }
    }
    function bump() {
      if (!alive) return; C.ver++;
      try { ch.overrideIndicator({ name: "TKCMP", calcParams: [C.from, C.ver] }); } catch (e) { /* aún no está */ }
      HK.repaint && HK.repaint(); dwPaint();
    }
    async function cmpLoad(x, older) {
      if (x.loading || !alive) return;
      if (older && (!x.more || !x.bars.length)) return;
      const tf = st.tf;
      if (x.tf !== tf) { x.tf = tf; x.bars = []; x.more = true; x.err = ""; x.prov = null; x.t = 0; }
      x.loading = true;
      try {
        const prov = x.prov || (x.prov = provFor(x.s)), to = older ? x.bars[0].timestamp : null;
        const r = await prov.bars(x.s, tf, to);
        if (!alive || !C.list.includes(x) || x.tf !== tf) return;
        let nb = (r && r.bars) || [];
        if (to) { nb = nb.filter(b => b.timestamp < to); x.bars = nb.concat(x.bars); x.more = !!(r && r.more) && nb.length > 0; }
        else { x.bars = nb; x.more = !!(r && r.more); x.t = Date.now(); }
        x.err = x.bars.length ? "" : "sin datos";
      } catch (e) { x.err = "sin datos"; x.t = Date.now(); }
      finally { x.loading = false; }
      bump();
    }
    CALC[me.key] = (list, from) => {
      const n = list.length, out = new Array(n); for (let i = 0; i < n; i++) out[i] = {};
      C.raw = []; C.base = [];
      if (!n || !C.list.length || X.R.on) return out;
      const need = [];
      C.raw = C.list.map(x => {
        const a = new Array(n).fill(null);
        if (x.tf !== st.tf) { if (!x.loading) need.push([x, false]); return a; }
        const B = x.bars; if (!B.length) return a;
        let j = 0;
        for (let i = 0; i < n; i++) {
          const t = list[i].timestamp; if (t < B[0].timestamp) continue;
          while (j + 1 < B.length && B[j + 1].timestamp <= t) j++;
          a[i] = B[j].close;
        }
        if (x.more && !x.loading && !x.err && B[0].timestamp > list[0].timestamp) need.push([x, true]);
        return a;
      });
      const b0 = Math.max(0, Math.min(n - 1, from));
      C.base = C.raw.map(a => { let j = b0; while (j < n && a[j] == null) j++; return j < n ? j : -1; });
      C.list.forEach((x, k) => {
        const a = C.raw[k], j = C.base[k]; if (x.h || j < 0 || !a[j]) return;
        const m = list[j].close / a[j], key = "c" + k;
        for (let i = 0; i < n; i++) if (a[i] != null) out[i][key] = a[i] * m;
      });
      if (need.length) setTimeout(() => need.forEach(([x, older]) => cmpLoad(x, older)), 0);
      return out;
    };
    /* al desplazarte, la base (0 %) es la primera vela que se ve, como en la escala en % */
    let rafV = 0;
    ch.subscribeAction("onVisibleRangeChange", v => {
      if (!C.list.length || !v) return;
      const f = Math.max(0, v.from || 0); if (f === C.from) return;
      C.from = f; cancelAnimationFrame(rafV);
      rafV = requestAnimationFrame(() => { if (!alive) return; try { ch.overrideIndicator({ name: "TKCMP", calcParams: [C.from, C.ver] }); } catch (e) { /* nada */ } });
    });
    function cmpAdd(sym) {
      if (C.list.some(x => x.s === sym)) return true;
      if (sym === st.sym) { (window.toast || say)("Ese es el mercado del gráfico: elige otro para comparar."); return false; }
      if (C.list.length >= 5) { (window.toast || say)("Puedes comparar hasta 5 mercados a la vez. Quita uno desde la leyenda."); return false; }
      const used = new Set(C.list.map(x => x.ci)); let ci = 0; while (used.has(ci)) ci++;
      const x = { s: sym, ci, h: false, bars: [], more: true, tf: null, err: "", loading: false };
      if (!C.list.length && (CFG.scale || "normal") === "normal") C.pct = true;
      C.list.push(x); cmpSave();
      try { const v = ch.getVisibleRange(); C.from = Math.max(0, (v && v.from) || 0); } catch (e) { /* nada */ }
      cmpApply(); X.applyScale(); paintBot(); cmpLoad(x);
      return true;
    }
    function cmpDel(k) {
      C.list.splice(k, 1); cmpSave();
      if (!C.list.length) C.pct = false;
      cmpApply(); X.applyScale(); paintBot(); HK.repaint && HK.repaint(); dwPaint();
    }
    function cmpOpen() {
      MENU.close(true);
      if (X.R.on) { say("En práctica no se comparan mercados: verías velas del futuro. Vuelve a «Analizar» para comparar."); return; }
      if (!window.TkMarkets) { say("El buscador de mercados aún se está cargando. Prueba en un momento."); return; }
      TkMarkets.open({
        mode: "add", title: "Comparar con otro mercado", addVerb: "comparar", current: st.sym, invoke: opts.invoke,
        mt5: opts.mt5Syms, traded: opts.traded, cached: opts.cachedQuote, added: C.list.map(x => x.s), onAdd: cmpAdd
      });
    }
    HK.lgExtra = i => {
      if (!C.list.length || X.R.on) return "";
      const cols = CMP_COL();
      return C.list.map((x, k) => {
        const col = cols[x.ci % 5], a = C.raw[k], v = a ? a[i] : null, j = C.base[k], bv = a && j >= 0 ? a[j] : null, pc = v != null && bv ? (v / bv - 1) * 100 : null;
        const val = x.h ? "" : x.err && !x.bars.length ? `<i class="g3-mut">sin precios</i>` : v == null ? `<i class="g3-mut">${x.loading ? "cargando…" : "—"}</i>`
          : `<i style="color:${col}">${nf(v, digitsOf(x.s))}</i>${pc != null ? `<i class="${pc >= 0 ? "up" : "dn"}" title="Cambio desde la primera vela que se ve">${pc >= 0 ? "+" : "−"}${nf(Math.abs(pc), 2)} %</i>` : ""}`;
        return `<div class="gx-lgr g3-lgc${x.h ? " off" : ""}"><span class="n"><i class="g3-dot" style="background:${col}"></i>${esc(x.s)}</span>${val}<span class="a"><button type="button" data-g3c="eye" data-k="${k}" title="${x.h ? "Mostrar" : "Ocultar"}" aria-label="${x.h ? "Mostrar" : "Ocultar"} ${esc(x.s)}">${U.icon(x.h ? "eyeOff" : "eye", 14)}</button><button type="button" data-g3c="del" data-k="${k}" title="Dejar de comparar" aria-label="Dejar de comparar ${esc(x.s)}">${ic("x", 14)}</button></span></div>`;
      }).join("");
    };
    const lg = $(".gx-lg");
    if (lg) lg.addEventListener("click", e => {
      const b = e.target.closest("[data-g3c]"); if (!b) return; e.stopPropagation();
      const k = +b.dataset.k, x = C.list[k]; if (!x) return;
      if (b.dataset.g3c === "eye") { x.h = !x.h; cmpSave(); bump(); }
      if (b.dataset.g3c === "del") cmpDel(k);
    });
    /* precio al día de los comparados: lo que ya trae la lista de seguimiento, y cada pocos minutos las últimas velas */
    async function cmpRefresh() {
      if (!alive || !C.list.length || X.R.on || document.hidden || !document.body.contains(me.el)) return;
      let changed = false; const now = Date.now(), ms = U.TF_MS[st.tf] || 6e4;
      for (const x of C.list) {
        if (x.loading || x.tf !== st.tf || !x.bars.length) continue;
        const q = opts.cachedQuote && opts.cachedQuote(x.s), lb = x.bars[x.bars.length - 1];
        if (q && q.last != null && isFinite(q.last) && now - lb.timestamp < ms && lb.close !== q.last) { lb.close = q.last; lb.high = Math.max(lb.high, q.last); lb.low = Math.min(lb.low, q.last); changed = true; }
        const every = U.binSym(x.s) ? 20000 : Math.max(120000, Math.min(ms, 600000));
        if (now - (x.t || 0) < every) continue;
        x.loading = true;
        try {
          const r = await (x.prov || (x.prov = provFor(x.s))).bars(x.s, st.tf, null), nb = (r && r.bars) || [];
          if (nb.length && alive && C.list.includes(x) && x.tf === st.tf) { const t0 = nb[0].timestamp; x.bars = x.bars.filter(b => b.timestamp < t0).concat(nb); changed = true; }
        } catch (e) { /* sigue con lo que hay */ }
        finally { x.t = Date.now(); x.loading = false; }
      }
      if (changed) bump();
    }
    C.list = (ls.get("tk-cmp-" + me.key, []) || []).filter(x => x && x.s).slice(0, 5).map((x, k) => ({ s: x.s, ci: x.ci != null ? x.ci : k, h: !!x.h, bars: [], more: true, tf: null, err: "", loading: false }));
    if (C.list.length && (CFG.scale || "normal") === "normal") C.pct = true;
    { const prevAI = HK.afterInd; HK.afterInd = () => { prevAI && prevAI(); cmpApply(); }; }
    if (C.list.length) setTimeout(() => { if (alive) { X.applyScale(); paintBot(); } }, 0);
    const sym = $(".gx-sym");
    if (sym) {
      const cb = document.createElement("button"); cb.type = "button"; cb.className = "gx-tb gx-ic g3-cmpb";
      cb.title = "Comparar con otro mercado"; cb.setAttribute("aria-label", "Comparar con otro mercado"); cb.innerHTML = ic("plusc", 18);
      sym.after(cb); cb.addEventListener("click", cmpOpen);
    }

    /* ===== menús del botón derecho ===== */
    const DRAW_NAME = { segment: "Línea de tendencia", rayLine: "Rayo", straightLine: "Línea extendida", horizontalStraightLine: "Línea horizontal", horizontalRayLine: "Rayo horizontal", horizontalSegment: "Segmento horizontal", verticalStraightLine: "Línea vertical", priceLine: "Línea de precio", parallelStraightLine: "Canal paralelo", fibonacciLine: "Retroceso de Fibonacci", tkRect: "Rectángulo", tkText: "Texto", tkArrow: "Flecha", tkPriceRange: "Rango de precio", tkLong: "Posición larga", tkShort: "Posición corta" };
    const drawName = o => o.name === "tkPos" ? ((o.extendData || {}).side === "sell" ? "Posición corta" : "Posición larga") : DRAW_NAME[o.name] || "Dibujo";
    function areaAt(cx, cy) {
      try {
        const r = box.getBoundingClientRect(), x = cx - r.left, y = cy - r.top;
        const pane = ch.getSize("candle_pane", "root"), ya = ch.getSize("candle_pane", "yAxis");
        if (!pane || y < pane.top || y > pane.top + pane.height) return "other";
        if (ya && x >= ya.left && x <= ya.left + ya.width) return "y";
        return "main";
      } catch (e) { return "main"; }
    }
    function ptAt(cx, cy) {
      try {
        const r = box.getBoundingClientRect(), mb = ch.getSize("candle_pane", "main"), pane = ch.getSize("candle_pane", "root");
        const x = cx - r.left - ((mb && mb.left) || 0), y = cy - r.top;
        let p = ch.convertFromPixel([{ x, y }], { paneId: "candle_pane", absolute: true }); p = Array.isArray(p) ? p[0] : p;
        if (!p || p.value == null || !isFinite(p.value) || (pane && (y < pane.top || y > pane.top + pane.height))) return null;
        const L = ch.getDataList(), di = p.dataIndex;
        const ts = di != null && di >= 0 && di < L.length ? L[di].timestamp : p.timestamp != null ? p.timestamp : (L.length ? L[L.length - 1].timestamp : Date.now());
        return { timestamp: ts, value: +(+p.value).toFixed(X.digits()) };
      } catch (e) { return null; }
    }
    function copyText(t, okMsg) {
      const done = () => say(okMsg || "Copiado: " + t, 1800);
      try { navigator.clipboard.writeText(t).then(done, () => say("No se pudo copiar. Precio: " + t, 3000)); } catch (e) { say("Precio: " + t, 3000); }
    }
    const clickTool = a => { const b = X.$(`.gx-tools [data-act="${a}"]`); if (b) b.click(); };
    function chartMenu(cx, cy) {
      const p = areaAt(cx, cy) === "main" ? ptAt(cx, cy) : null, d = X.digits(), pt = p ? nf(p.value, d) : "";
      const draws = ch.getOverlays({ groupId: "draw" }).length, inds = X.activeInd().length;
      MENU.open([
        { t: "Restablecer la vista del gráfico", k: ALT + " R", ic: "reset", f: () => resetView(true) },
        "-",
        p && { t: "Copiar el precio " + pt, ic: "copy", f: () => copyText(String(p.value), "Precio copiado: " + pt) },
        st.clip && { t: "Pegar el dibujo", k: CMD + " V", ic: "paste", f: () => X.pasteClip() },
        "-",
        p && HK.alertDialog && { t: "Crear una alerta en " + pt, k: ALT + " A", ic: "bell", f: () => HK.alertDialog({ value: p.value }) },
        p && { t: "Línea horizontal en " + pt, k: ALT + " H", ic: "hline", f: () => X.quickLine("horizontalStraightLine", p) },
        p && { t: "Línea vertical aquí", k: ALT + " V", ic: "vline", f: () => X.quickLine("verticalStraightLine", p) },
        "-",
        { t: "Añadir indicador…", k: "/", ic: "fx", f: () => X.modalInd() },
        !X.R.on && { t: "Comparar con otro mercado…", ic: "cmp", f: cmpOpen },
        !X.R.on && { t: "Ir a una fecha…", k: ALT + " G", ic: "cal", f: () => gotoDialog() },
        { t: "Ventana de datos", on: dwOn, ic: "table", f: () => dwToggle() },
        "-",
        draws && { t: "Lista de dibujos…", ic: "tree", f: () => X.modalTree() },
        draws && { t: st.hidden ? "Mostrar los dibujos" : "Ocultar los dibujos", ic: st.hidden ? "eye" : "eyeOff", f: () => clickTool("hide") },
        draws && { t: st.locked ? "Desbloquear los dibujos" : "Bloquear los dibujos", ic: "lock", f: () => clickTool("lockall") },
        draws && { t: `Borrar los dibujos (${draws})`, ic: "trash", f: () => clickTool("clear") },
        inds && { t: `Quitar los indicadores (${inds})`, ic: "trash", f: () => { tkConfirm(`¿Quitar ${inds === 1 ? "el indicador" : "los " + inds + " indicadores"} de este gráfico?`, { ok: "Quitar", danger: true }).then(ok => { if (ok) X.saveInd([]); }); } },
        "-",
        { t: "Ajustes del gráfico…", ic: "gear", f: () => X.modalSettings() }
      ], cx, cy, { label: "Menú del gráfico" });
    }
    function scaleMenu(cx, cy) {
      const sc = effScale(), a = autoOn();
      MENU.open([
        { head: "Escala de precios" },
        { t: "Ajuste automático", on: a, ic: "scale", f: () => setAuto(!a) },
        { t: "Restablecer la escala", k: ALT + " R", ic: "reset", f: () => resetView(false) },
        "-",
        { t: "Normal", radio: sc === "normal", f: () => setScale("normal") },
        { t: "Logarítmica", k: ALT + " L", radio: sc === "logarithm", f: () => setScale("logarithm") },
        { t: "En porcentaje", k: ALT + " P", radio: sc === "percentage", f: () => setScale("percentage") },
        "-",
        { t: "Invertir la escala", k: ALT + " I", on: !!CFG.inv, f: invert },
        { t: CFG.pos === "left" ? "Llevar la escala a la derecha" : "Llevar la escala a la izquierda", ic: "scale", f: () => { CFG.pos = CFG.pos === "left" ? "right" : "left"; X.cfgSave(); X.restyleAll(); repaintAll(); dwPaint(); } },
        "-",
        { t: "Ajustes de la escala…", ic: "gear", f: () => X.modalSettings(false, "escalas") }
      ], cx, cy, { label: "Menú de la escala de precios" });
    }
    function zOrder(id, how) {
      const all = ch.getOverlays({ groupId: "draw" }).slice().sort((p, q) => (p.zLevel || 0) - (q.zLevel || 0)), me2 = all.find(o => o.id === id); if (!me2) return;
      const rest = all.filter(o => o.id !== id), seq = how === "front" ? rest.concat([me2]) : [me2].concat(rest);
      seq.forEach((o, i) => { if ((o.zLevel || 0) !== i) ch.overrideOverlay({ id: o.id, zLevel: i }); });
      X.save();
    }
    function copyDrawing(o) {
      st.clip = { name: o.name, points: o.points.map(p => ({ timestamp: p.timestamp, value: p.value })), extendData: JSON.parse(JSON.stringify(o.extendData || {})), styles: o.styles, sym: st.sym, n: 0 };
      say(`Dibujo copiado. ${CMD} + V para pegarlo (también en otro mercado).`, 2200);
    }
    let ovPend = false; // el botón derecho de este clic ya abrió el menú del dibujo
    HK.ovMenu = (o, ev) => {
      ovPend = true;
      const id = o.id, cx = ev && ev.pageX != null ? ev.pageX - window.scrollX : null, cy = ev && ev.pageY != null ? ev.pageY - window.scrollY : null;
      if (cx == null || cy == null) return;
      X.showFloat(id, false);
      const ov = X.getOv(id) || o, lineLike = /^(segment|rayLine|straightLine|horizontalStraightLine|horizontalRayLine|horizontalSegment|priceLine)$/.test(ov.name);
      const F = X.F, fBtn = k => F && F.querySelector(`[data-fa="${k}"]`);
      MENU.open([
        { head: drawName(ov) },
        { t: "Duplicar", k: CMD + " D", ic: "dup", f: () => { X.showFloat(id, false); X.dupSel(); } },
        { t: "Copiar", k: CMD + " C", ic: "copy", f: () => copyDrawing(ov) },
        st.clip && { t: "Pegar", k: CMD + " V", ic: "paste", f: () => X.pasteClip() },
        "-",
        { t: "Traer al frente", ic: "front", f: () => zOrder(id, "front") },
        { t: "Enviar al fondo", ic: "back", f: () => zOrder(id, "back") },
        { t: "Detrás de las velas", on: !!(ov.extendData && ov.extendData.zb), ic: "back", f: () => { const o2 = X.getOv(id); if (!o2) return; if (me.__wrapZ) me.__wrapZ(o2); ch.overrideOverlay({ id, extendData: Object.assign({}, o2.extendData || {}, { zb: !(o2.extendData && o2.extendData.zb) }) }); X.save(); } },
        "-",
        (HK.drawSettings || fBtn("tfs")) && { t: "Marcos en los que se ve…", ic: "clock", f: () => { X.showFloat(id, false); if (HK.drawSettings) { HK.drawSettings(id, "vi"); return; } const b = fBtn("tfs"); b && b.click(); } },
        ov.name !== "tkPos" && { t: "Plantillas de estilo…", ic: "brush", f: () => { X.showFloat(id, false); setTimeout(() => { const b = (F && F.querySelector('.tvb [data-tv="tpl"]')) || fBtn("tpl"); b && b.click(); }, 30); } },
        { t: "Ocultar", ic: "eyeOff", f: () => { ch.overrideOverlay({ id, visible: false }); X.hideFloat(); say("Dibujo oculto. Lo vuelves a ver en la lista de dibujos.", 2600); } },
        { t: ov.lock ? "Desbloquear" : "Bloquear", on: !!ov.lock, ic: "lock", f: () => { ch.overrideOverlay({ id, lock: !ov.lock }); const b = fBtn("lock"); if (b) b.setAttribute("aria-pressed", String(!ov.lock)); X.save(); } },
        lineLike && HK.alertDialog && { t: "Crear una alerta en este dibujo", ic: "bell", f: () => { X.showFloat(id, false); HK.alertDialog({ fromSel: true }); } },
        "-",
        HK.drawSettings && { t: "Configuración…", ic: "gear", f: () => HK.drawSettings(id) },
        { t: "Borrar", k: "Supr", ic: "trash", f: () => X.removeSel(id) }
      ], cx, cy, { label: "Menú del dibujo" });
    };
    let lastPT = "mouse";
    canvas.addEventListener("pointerdown", e => { lastPT = e.pointerType || "mouse"; ovPend = false; }, true);
    canvas.addEventListener("contextmenu", e => {
      if (e.target.closest(".g3-dw, .gx-float, .gx-pop, .gx-qo, input, textarea, select")) return;
      e.preventDefault();
      if (lastPT === "touch" || lastPT === "pen") return; // mantener pulsado en el móvil sigue siendo la cruz
      if (ovPend) { ovPend = false; return; } // ya está abierto el menú del dibujo
      if (!document.body.contains(me.el)) return;
      try { me.activate && me.activate(); } catch (x) { /* nada */ }
      if (areaAt(e.clientX, e.clientY) === "y") scaleMenu(e.clientX, e.clientY); else chartMenu(e.clientX, e.clientY);
    }, true);

    /* ===== capas de los ajustes: cierre de ayer, separación de días, horario de la bolsa y marcas de ejecución ===== */
    const intra = () => (U.TF_MS[st.tf] || 0) < 864e5;
    const dash = k => k === "solid" ? [] : k === "dotted" ? [1, 3] : [4, 4];
    const rgba = (hexc, a) => { const m = /^#([0-9a-f]{6})$/i.exec(hexc || ""); if (!m) return hexc; const n = parseInt(m[1], 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
    /* el fondo del gráfico puede ser claro aunque Tickora esté en modo oscuro (o al revés): los colores se eligen según el fondo de verdad */
    const darkBg = () => !!U.CDARK;
    const softCol = () => darkBg() ? "#8a93a8" : "#6b7385";
    { let rq = 0; const rp = () => { if (!rq) rq = requestAnimationFrame(() => { rq = 0; try { ch.updatePane(0, "candle_pane"); } catch (e) { /* cerrado */ } }); };
      const ro = ch.removeOverlay.bind(ch), oo = ch.overrideOverlay.bind(ch);
      ch.removeOverlay = f => { const r = ro(f); rp(); return r; }; ch.overrideOverlay = f => { const r = oo(f); rp(); return r; };
      /* Dibujos detrás de las velas (extendData.zb): delante quedan invisibles pero se pueden elegir y arrastrar igual
         (sus asas sí se ven), y la capa TKDRAWBG los pinta en el panel de las velas, por detrás. */
      const SIG = new Map(), TR = "rgba(0,0,0,0)";
      const wrapZ = o => {
        if (!o || o.__tkz || o.groupId !== "draw" || typeof o.createPointFigures !== "function") return;
        const orig = o.createPointFigures; o.__tkz = orig;
        o.createPointFigures = function (p) {
          let f = orig.call(this, p) || []; f = Array.isArray(f) ? f : [f];
          const ov = p.overlay || o, ed = ov.extendData || {};
          const sig = ed.zb ? JSON.stringify([(ov.points || []).map(q => [q.timestamp, q.value]), ov.visible, ov.styles]) + "|" + Object.keys(ed).length : "";
          if (SIG.get(ov.id) !== sig || (ed.zb && SIG.get(ov.id + "#") !== ed)) { SIG.set(ov.id, sig); SIG.set(ov.id + "#", ed); rp(); }
          if (!ed.zb) return f;
          return f.filter(g => g && (!g.ignoreEvent || /^side/.test(g.key || ""))).map(g => /^side/.test(g.key || "") ? g : Object.assign({}, g, { styles: Object.assign({}, g.styles || {}, { color: TR, borderColor: TR, backgroundColor: TR }) }));
        };
      };
      const co = ch.createOverlay.bind(ch);
      ch.createOverlay = v => { const r = co(v); try { [].concat(r).forEach(id => { if (typeof id === "string") (ch.getOverlays({ id }) || []).forEach(wrapZ); }); } catch (e) { /* nada */ } return r; };
      try { (ch.getOverlays({ groupId: "draw" }) || []).forEach(wrapZ); } catch (e) { /* nada */ }
      me.__wrapZ = wrapZ; }
    /* ===== tu plan en el gráfico (9-dic-2026): el horario de tu plan y las noticias según su impacto, con su zona de no operar =====
       TKPLANL pinta la franja junto a la hora; TKPLAN y TKNEWS, solo si se piden, el fondo y las líneas por detrás de las velas. Todo se cambia en Ajustes › Mi plan. */
    const PL = { nl: 0 };
    const tsX = (chart, xAxis, ts) => {
      const L = chart.getDataList(), n = L.length; if (!n) return null; const bs = chart.getBarSpace().bar, ms = U.TF_MS[st.tf];
      const last = L[n - 1].timestamp;
      if (ts >= last) return ms ? xAxis.convertToPixel(n - 1) - bs / 2 + (ts - last) / ms * bs : null; // a la derecha, en el hueco que queda libre
      if (ts <= L[0].timestamp) return ms ? xAxis.convertToPixel(0) - bs / 2 - (L[0].timestamp - ts) / ms * bs : -1e4;
      let lo = 0, hi = n - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (L[m].timestamp <= ts) lo = m; else hi = m - 1; }
      return xAxis.convertToPixel(lo) - bs / 2 + Math.min(1, (ts - L[lo].timestamp) / (ms || Math.max(1, ((L[lo + 1] || L[lo]).timestamp - L[lo].timestamp)))) * bs;
    };
    const spanOf = (chart, xAxis, b) => { const L = chart.getDataList(), n = L.length, vr = chart.getVisibleRange(), bs = chart.getBarSpace().bar, ms = U.TF_MS[st.tf] || 0;
      const t0 = L[Math.max(0, Math.min(n - 1, vr.from - 1))].timestamp, xl = xAxis.convertToPixel(n - 1); return { t0, t1: L[n - 1].timestamp + (ms ? Math.max(1, (b.width - xl) / bs + 2) * ms : 0) }; };
    const planIv = (t0, t1) => {
      const A = window.TKAPP, W = A && A.planWins && A.S ? A.planWins(A.S.plan) : []; if (!W.length) return [];
      const out = [], d = new Date(t0); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 1);
      for (let g = 0; g < 420 && d.getTime() <= t1 + 864e5; g++) { W.forEach(([a, z]) => { const s0 = new Date(d), e0 = new Date(d); s0.setMinutes(a); e0.setMinutes(z); out.push([s0.getTime(), e0.getTime()]); }); d.setDate(d.getDate() + 1); }
      return out;
    };
    const nowTs = () => X.R && X.R.on ? null : Date.now();
    const durTxt = m => { m = Math.max(1, Math.round(m)); const h = Math.floor(m / 60), r = m % 60; return h ? h + " h" + (r ? " " + r + " min" : "") : r + " min"; };
    /* varias noticias a la misma hora (las 3 del FOMC a las 20:00) se pintan como una sola, con el impacto más alto: si no, la zona sale más oscura */
    const oneAt = L => { const RKo = { High: 3, Medium: 2, Low: 1 }, M = new Map(); L.forEach(e => { const k = Math.round(e.ts / 6e4), o = M.get(k); if (!o || (RKo[e.impact] || 0) > (RKo[o.impact] || 0)) M.set(k, e); }); return Array.from(M.values()); };
    function planPaint({ ctx, chart, bounding: b, xAxis }, lab) {
      if (CFG.plOn === false || !intra()) return; const L = chart.getDataList(); if (!L.length) return;
      const { t0, t1 } = spanOf(chart, xAxis, b), iv = planIv(t0, t1); if (!iv.length) return;
      const xo = ts => tsX(chart, xAxis, ts), dk = darkBg(), cob = (U.pal && U.pal().cob) || "#2443c7", lc = CFG.plCol || (/^#/.test(cob) ? cob : "#2443c7");
      ctx.save();
      if (!lab) {
        if (CFG.plBg !== false) { // fondo fuera de tu horario
          const op = Math.max(1, Math.min(60, +CFG.plBgOp || 6)) / 100; ctx.fillStyle = CFG.plBgCol ? rgba(CFG.plBgCol, op) : dk ? `rgba(255,255,255,${op})` : `rgba(20,33,58,${op * 1.2})`;
          let cur = t0 - 864e5 * 3; const fill = (a, z) => { const x0 = Math.max(0, xo(a) ?? b.width), x1 = Math.min(b.width, xo(z) ?? b.width); if (x1 - x0 > .5) ctx.fillRect(x0, 0, x1 - x0, b.height); };
          iv.forEach(([a, z]) => { if (a > cur) fill(cur, a); cur = Math.max(cur, z); }); fill(cur, t1 + 864e5);
        }
        if (CFG.plLines !== false) {
          ctx.strokeStyle = rgba(lc, .75); ctx.lineWidth = 1; ctx.setLineDash(dash(CFG.plStyle || "dashed"));
          iv.forEach(w => w.forEach(t => { const x = xo(t); if (x == null || x < 0 || x > b.width) return; const xx = Math.round(x) + .5; ctx.beginPath(); ctx.moveTo(xx, 0); ctx.lineTo(xx, b.height); ctx.stroke(); }));
        }
      }
      ctx.restore();
    }
    function newsPaint({ ctx, chart, bounding: b, xAxis }, lab) {
      if (CFG.nwOn === false || !intra() || !window.TkG2 || !TkG2.newsList) return; const L = chart.getDataList(); if (!L.length) return;
      const A = window.TKAPP; if (A && A.S && !A.S.news && window.tkLoadNews && Date.now() - PL.nl > 6e4) { PL.nl = Date.now(); window.tkLoadNews().then(() => { try { HK.onRestyle && HK.onRestyle(); } catch (e) { /* nada */ } }, () => {}); }
      const { t0, t1 } = spanOf(chart, xAxis, b), bef = Math.max(0, +CFG.nwBefore || 0) * 6e4, aft = Math.max(0, +CFG.nwAfter || 0) * 6e4;
      const ev = oneAt(TkG2.newsList(st.sym).filter(e => e.ts + aft >= t0 && e.ts - bef <= t1)); if (!ev.length) return;
      const colOf = e => ({ High: CFG.nwColH || "#e5484d", Medium: CFG.nwColM || "#f2994a", Low: CFG.nwColL || "#30a46c" })[e.impact] || "#8a93a8";
      const xo = ts => tsX(chart, xAxis, ts), dk = darkBg(), RK = { High: 3, Medium: 2, Low: 1 };
      ev.sort((x, y) => (RK[x.impact] || 0) - (RK[y.impact] || 0)); // las fuertes, encima
      ctx.save();
      if (!lab) {
        const op = Math.max(2, Math.min(60, +CFG.nwOp || 14)) / 100;
        ev.forEach(e => {
          const c = colOf(e), xm = xo(e.ts); if (xm == null) return;
          if (CFG.nwZone !== false && (bef || aft)) { // zona de no operar: más fuerte cerca de la hora de la noticia
            const x0 = xo(e.ts - bef) ?? xm, x1 = xo(e.ts + aft) ?? xm;
            if (x1 - x0 > .5 && x1 > 0 && x0 < b.width) { const g = ctx.createLinearGradient(x0, 0, x1, 0), f = Math.max(0, Math.min(1, (xm - x0) / (x1 - x0)));
              g.addColorStop(0, rgba(c, op * .7)); g.addColorStop(f, rgba(c, Math.min(.9, op * 1.35))); g.addColorStop(1, rgba(c, op * .7)); ctx.fillStyle = g; ctx.fillRect(x0, 0, x1 - x0, b.height); }
          }
          if (CFG.nwLine === true && xm >= 0 && xm <= b.width) { ctx.strokeStyle = rgba(c, .7); ctx.lineWidth = 1; ctx.setLineDash([]); const xx = Math.round(xm) + .5; ctx.beginPath(); ctx.moveTo(xx, 0); ctx.lineTo(xx, b.height); ctx.stroke(); }
        });
      }
      ctx.restore();
    }
    /* la franja (opción A, elegida por Marcos): una tira fina encima del eje de tiempo con tu horario en cobalto y cada noticia
       con su zona de no operar y un punto a su hora, del color de su impacto. Encima de las velas no se dibuja nada (salvo que se pida). */
    /* la franja va en la zona de las horas, debajo de ellas (10-dic, pedido de Marcos: «que aparezca en la zona del horario, abajo, no encima»).
       Se pinta en un lienzo propio dentro del eje de tiempo; el eje es más alto para que quepa (grafico.js, styles). Las noticias se pueden tocar. */
    const AXS = { cv: null, dom: null, hits: [] };
    function axCv() {
      let d = null; try { d = ch.getDom("x_axis_pane", "main"); } catch (e) { /* aún montando */ } if (!d) return null;
      if (!AXS.cv || AXS.cv.parentNode !== d) {
        if (getComputedStyle(d).position === "static") d.style.position = "relative";
        const c = document.createElement("canvas"); c.className = "g3-axs"; c.setAttribute("aria-hidden", "true"); c.style.cssText = "position:absolute;left:0;top:0;pointer-events:none;z-index:3"; d.appendChild(c); AXS.cv = c;
        if (AXS.dom !== d) { AXS.dom = d; axBind(d); }
      }
      const w = d.clientWidth, h = d.clientHeight, r = window.devicePixelRatio || 1, c = AXS.cv;
      if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); c.style.width = w + "px"; c.style.height = h + "px"; }
      const x = c.getContext("2d"); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h); return { ctx: x, w, h };
    }
    function axClear() { AXS.hits = []; if (!AXS.cv) return; const x = AXS.cv.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, AXS.cv.width, AXS.cv.height); }
    const hitAt = (x, y) => { if (!AXS.cv) return null; const h = AXS.cv.clientHeight; if (y < h - 19) return null; let best = null; AXS.hits.forEach(t => { if (x >= t.x0 - 3 && x <= t.x1 + 3 && (!best || t.rk > best.rk || (t.rk === best.rk && Math.abs(x - t.xm) < Math.abs(x - best.xm)))) best = t; }); return best; };
    function axBind(d) {
      let down = null;
      d.addEventListener("pointerdown", e => { down = { x: e.clientX, y: e.clientY }; }, true);
      d.addEventListener("pointerup", e => {
        const s0 = down; down = null; if (!s0 || Math.abs(e.clientX - s0.x) > 4 || Math.abs(e.clientY - s0.y) > 4) return;
        const r = d.getBoundingClientRect(), t = hitAt(e.clientX - r.left, e.clientY - r.top); if (t) { nwPop(t, e.clientX - canvas.getBoundingClientRect().left); e.stopPropagation(); }
      }, true);
      d.addEventListener("pointermove", e => { if (e.buttons) return; const r = d.getBoundingClientRect(), t = hitAt(e.clientX - r.left, e.clientY - r.top); d.style.cursor = t ? "pointer" : ""; d.title = t ? "Toca para ver la noticia" : ""; });
      d.addEventListener("pointerleave", () => { d.style.cursor = ""; });
    }
    /* el detalle de una noticia: qué es, por qué importa, su hora, la zona de no operar y los datos */
    const IMPN = { High: "alto", Medium: "medio", Low: "bajo" };
    function nwPop(t, px) {
      nwPopClose();
      const e0 = t.e, k = Math.round(e0.ts / 6e4), all = TkG2.newsList(st.sym).filter(x => Math.round(x.ts / 6e4) === k), RK = { High: 3, Medium: 2, Low: 1 };
      all.sort((a, b) => (RK[b.impact] || 0) - (RK[a.impact] || 0));
      const colOf = e => ({ High: CFG.nwColH || "#e5484d", Medium: CFG.nwColM || "#f2994a", Low: CFG.nwColL || "#30a46c" })[e.impact] || "#8a93a8";
      const bef = Math.max(0, +CFG.nwBefore || 0), aft = Math.max(0, +CFG.nwAfter || 0), hm = ts => new Date(ts).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
      const day = new Date(e0.ts).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" }), m = Math.round((e0.ts - Date.now()) / 6e4);
      const when = X.R && X.R.on ? "" : m > 0 ? (m < 60 ? `dentro de ${m} min` : m < 1440 ? `dentro de ${Math.floor(m / 60)} h${m % 60 ? " " + (m % 60) + " min" : ""}` : `dentro de ${Math.floor(m / 1440)} d`) : m > -60 ? (m === 0 ? "ahora" : `hace ${-m} min`) : "ya ha salido";
      const ex = window.tkNewsExplain, sp = window.tkNewsSurprise;
      const one = e => { const x = ex ? ex(e) : null, su = sp ? sp(e) : "—", has = e.actual || e.forecast || e.previous;
        return `<div class="g3-nwe"><div class="g3-nwt"><i style="background:${esc(colOf(e))}"></i><b>${esc(e.title || "Noticia")}</b></div>
          <div class="g3-nwm">${esc(e.country || "")} · impacto ${IMPN[e.impact] || "alto"}</div>
          ${x ? `<p class="g3-nwx">${esc(x[0])}</p><p class="g3-nwx g3-nwy">${esc(x[1])}</p>` : ""}
          ${has ? `<div class="g3-nwd"><span><em>Real</em><b>${esc(e.actual || "—")}</b></span><span><em>Previsión</em><b>${esc(e.forecast || "—")}</b></span><span><em>Anterior</em><b>${esc(e.previous || "—")}</b></span>${e.actual && su !== "—" ? `<span><em>Sorpresa</em><b>${esc(su)}</b></span>` : ""}</div>` : ""}</div>`; };
      const p = document.createElement("div"); p.className = "g3-nwpop"; p.setAttribute("role", "dialog"); p.setAttribute("aria-label", "Noticia");
      p.innerHTML = `<div class="g3-nwh"><span>${esc(day.charAt(0).toUpperCase() + day.slice(1))} · <b>${hm(e0.ts)}</b>${when ? ` · ${esc(when)}` : ""}</span><button type="button" class="g3-nwc" aria-label="Cerrar">${SV('<path d="M5 5l10 10M15 5L5 15"/>', 14)}</button></div>
        ${all.map(one).join("")}
        ${CFG.nwZone !== false && (bef || aft) ? `<div class="g3-nwz">Zona de no operar: de ${hm(e0.ts - bef * 6e4)} a ${hm(e0.ts + aft * 6e4)}</div>` : ""}
        <a class="g3-nwl" href="#noticias">Ver todas las noticias</a>`;
      canvas.appendChild(p);
      const W = canvas.clientWidth, pw = p.offsetWidth; p.style.left = Math.max(8, Math.min(W - pw - 8, px - pw / 2)) + "px";
      const ax = AXS.dom ? AXS.dom.getBoundingClientRect() : null, cb = canvas.getBoundingClientRect(); p.style.bottom = (ax ? cb.bottom - ax.top + 8 : 40) + "px";
      p.querySelector(".g3-nwc").onclick = nwPopClose;
      setTimeout(() => { document.addEventListener("pointerdown", nwOut, true); document.addEventListener("keydown", nwKey, true); }, 0);
    }
    const nwOut = e => { if (!e.target.closest(".g3-nwpop")) nwPopClose(); };
    const nwKey = e => { if (e.key === "Escape") { nwPopClose(); e.stopPropagation(); } };
    function nwPopClose() { canvas.querySelectorAll(".g3-nwpop").forEach(n => n.remove()); document.removeEventListener("pointerdown", nwOut, true); document.removeEventListener("keydown", nwKey, true); }

    function stripPaint({ ctx, chart, bounding: b, xAxis }) {
      if (!intra()) { axClear(); return; } const L = chart.getDataList(); if (!L.length) { axClear(); return; }
      const pOn = CFG.plOn !== false, nOn = CFG.nwOn !== false && CFG.nwStrip !== false && !!(window.TkG2 && TkG2.newsList); if (!pOn && !nOn) { axClear(); return; }
      const { t0, t1 } = spanOf(chart, xAxis, b), xo = ts => tsX(chart, xAxis, ts), dk = darkBg();
      const iv = pOn ? planIv(t0, t1) : [], bef = Math.max(0, +CFG.nwBefore || 0) * 6e4, aft = Math.max(0, +CFG.nwAfter || 0) * 6e4;
      if (nOn) { const A = window.TKAPP; if (A && A.S && !A.S.news && window.tkLoadNews && Date.now() - PL.nl > 6e4) { PL.nl = Date.now(); window.tkLoadNews().then(() => { try { HK.onRestyle && HK.onRestyle(); } catch (e) { /* nada */ } }, () => {}); } }
      const RK = { High: 3, Medium: 2, Low: 1 }, ev = nOn ? oneAt(TkG2.newsList(st.sym).filter(e => e.ts + aft >= t0 && e.ts - bef <= t1)).sort((x, y) => (RK[x.impact] || 0) - (RK[y.impact] || 0)) : [];
      const A2 = axCv(); AXS.hits = []; if (!A2) return;
      if (!iv.length && !ev.length) return;
      /* diseño D (elegido por Marcos el 10-dic): tu horario es una raya fina abajo del todo; cada noticia, un punto a su hora con su zona
         de no operar en suave, encima de la raya y sin pisarla. Nada se mezcla: hay aire entre las horas, las noticias y el horario. */
      const g = A2.ctx, W = Math.min(A2.w, b.width), LH = 2, ly = A2.h - 3 - LH, ZH = 9, zy = ly - 3 - ZH, cy = zy + ZH / 2, bg = dk ? "#16161d" : "#ffffff";
      const cob = (U.pal && U.pal().cob) || "#2443c7", lc = CFG.plCol || (/^#/.test(cob) ? cob : "#2443c7");
      const colOf = e => ({ High: CFG.nwColH || "#e5484d", Medium: CFG.nwColM || "#f2994a", Low: CFG.nwColL || "#30a46c" })[e.impact] || "#8a93a8";
      const box = (x0, x1, y0, hh, r) => { x0 = Math.max(0, x0); x1 = Math.min(W, x1); if (x1 - x0 < .5) return null; g.beginPath(); if (g.roundRect) g.roundRect(x0, y0, x1 - x0, hh, r); else g.rect(x0, y0, x1 - x0, hh); g.fill(); return [x0, x1]; };
      const span = (a, z) => { const x0 = xo(a), x1 = xo(z); if (x0 == null && x1 == null) return null; return [x0 == null ? W : x0, x1 == null ? W : x1]; };
      g.save();
      g.fillStyle = rgba(lc, .9); iv.forEach(([a, z]) => { const q = span(a, z); if (q) box(q[0], q[1], ly, LH, 1); }); // tu horario
      const za = Math.max(.1, Math.min(.6, (Math.max(2, Math.min(60, +CFG.nwOp || 14)) / 100) * 1.6)), zon = CFG.nwZone !== false && (bef || aft);
      ev.forEach(e => { const c = colOf(e), xm = xo(e.ts); let r = null;
        if (zon) { const q = span(e.ts - bef, e.ts + aft); if (q) { g.fillStyle = rgba(c, za); r = box(q[0], q[1], zy, ZH, 3); } }
        if (xm != null && xm > -8 && xm < W + 8) AXS.hits.push({ x0: r ? Math.min(r[0], xm - 7) : xm - 7, x1: r ? Math.max(r[1], xm + 7) : xm + 7, xm, e, rk: RK[e.impact] || 0 }); });
      ev.forEach(e => { const x = xo(e.ts); if (x == null || x < -4 || x > W + 4) return; g.fillStyle = colOf(e); g.strokeStyle = bg; g.lineWidth = 1.5; g.beginPath(); g.arc(x, cy, 3.5, 0, 7); g.fill(); g.stroke(); }); // la hora de la noticia
      g.restore();
      const now = nowTs();
      if (pOn && CFG.plLbl !== false && now != null && iv.length) { // cuenta atrás: un texto pequeño abajo, encima de las horas
        const w = iv.find(([a, z]) => now >= a && now < z), nx = w ? null : iv.filter(([a]) => a > now).sort((p1, p2) => p1[0] - p2[0])[0];
        const t = w ? w[1] : nx ? nx[0] : null;
        if (t != null && t - now < 864e5) {
          let x = xo(t); const txt = w ? "quedan " + durTxt((t - now) / 6e4) : "tu horario empieza en " + durTxt((t - now) / 6e4), yb = b.height - 4;
          ctx.save(); ctx.font = "500 10.5px Inter, system-ui, sans-serif"; ctx.textBaseline = "bottom"; const tw = ctx.measureText(txt).width;
          if (x == null || x > b.width - 4) x = b.width - 4; let tx = w ? x - tw - 4 : x + 4; tx = Math.max(4, Math.min(b.width - tw - 4, tx));
          ctx.fillStyle = bg; ctx.globalAlpha = .75; ctx.fillRect(tx - 3, yb - 14, tw + 6, 14); ctx.globalAlpha = 1; ctx.fillStyle = lc; ctx.textAlign = "left"; ctx.fillText(txt, tx, yb - 1); ctx.restore();
        }
      }
    }
    LAY[me.key] = {
      TKPLAN: a => planPaint(a, false),
      TKNEWS: a => newsPaint(a, false),
      TKPLANL: a => stripPaint(a),
      /* recorrido del precio de las posiciones larga y corta que lo tienen «detrás de las velas» (lo calcula posShade de grafico.js) */
      TKDRAWBG: ({ ctx, chart, xAxis, yAxis, bounding }) => {
        let DS = {}; try { DS = chart.getStyles().overlay || {}; } catch (e) { /* estilos por defecto */ }
        const list = (ch.getOverlays({ groupId: "draw" }) || []).filter(o => o.extendData && o.extendData.zb && o.visible !== false && o.__tkz && (!o.paneId || o.paneId === "candle_pane"));
        // se pinta por detrás de lo que ya hay (destination-over): de arriba abajo, para que se respete el orden de cada dibujo
        for (let i = list.length - 1; i >= 0; i--) {
          const o = list[i];
          try {
            const coordinates = o.points.map(q => ({ x: q.timestamp != null ? xAxis.convertTimestampToPixel(q.timestamp) : xAxis.convertToPixel(q.dataIndex), y: yAxis.convertToPixel(q.value) }));
            let f = o.__tkz.call(o, { chart, overlay: o, coordinates, bounding, xAxis, yAxis }) || []; f = Array.isArray(f) ? f : [f];
            for (let j = f.length - 1; j >= 0; j--) {
              const g = f[j]; if (!g || /^side/.test(g.key || "")) continue;
              const C = KC.getFigureClass(g.type); if (!C) continue;
              const ss = Object.assign({}, DS[g.type] || {}, (o.styles || {})[g.type] || {}, g.styles || {});
              [].concat(g.attrs).forEach(at => { try { new C({ name: g.type, attrs: at, styles: ss }).draw(ctx); } catch (e) { /* figura rara */ } });
            }
          } catch (e) { /* dibujo sin puntos */ }
        }
      },
      TKPOSBG: ({ ctx, chart, xAxis, yAxis }) => {
        const f = TkChart.U && TkChart.U.D && TkChart.U.D.posShade; if (!f) return;
        ch.getOverlays({ name: "tkPos" }).forEach(o => {
          const ed = o.extendData || {}; if (o.visible === false || ed.shade === false || ed.shadeZ !== "back") return;
          const g = f(o, chart, xAxis, yAxis); if (!g || !g.rect) return;
          ctx.fillStyle = g.color; ctx.fillRect(g.rect.x, g.rect.y, g.rect.w, g.rect.h);
        });
      },
      TKPDC: ({ ctx, bounding: b, yAxis }) => {
        const v = HK.prevDayClose && HK.prevDayClose(); if (v == null || !isFinite(v)) return;
        const y = yAxis.convertToPixel(v); if (!isFinite(y) || y < 0 || y > b.height) return;
        const c = CFG.prevDayCol || softCol(); ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(0, Math.round(y) + .5); ctx.lineTo(b.width, Math.round(y) + .5); ctx.stroke(); ctx.setLineDash([]);
        if (CFG.prevDay === "both") {
          const t = "Cierre anterior " + nf(v, X.digits()); ctx.font = "500 10.5px Inter, system-ui, sans-serif"; const w = ctx.measureText(t).width + 12;
          ctx.fillStyle = darkBg() ? "#16161d" : "#ffffff"; ctx.strokeStyle = c; ctx.beginPath(); ctx.rect(b.width - w - 6, y - 9, w, 18); ctx.fill(); ctx.stroke();
          ctx.fillStyle = c; ctx.textBaseline = "middle"; ctx.fillText(t, b.width - w, y);
        }
        ctx.restore();
      },
      TKBRK: ({ ctx, chart, bounding: b, xAxis }) => {
        if (!intra()) return; const L = chart.getDataList(), vr = chart.getVisibleRange(); if (!L.length) return;
        const tz = (CFG.tz && CFG.tz !== "auto") ? CFG.tz : Intl.DateTimeFormat().resolvedOptions().timeZone; let prev = null;
        ctx.save(); ctx.strokeStyle = rgba(CFG.sessCol || softCol(), .55); ctx.lineWidth = 1; ctx.setLineDash(dash(CFG.sessStyle || "dashed"));
        for (let i = Math.max(0, vr.from - 1); i < Math.min(L.length, vr.to + 1); i++) {
          const k = minOfDay(L[i].timestamp, tz).day;
          if (prev != null && k !== prev) { const x = Math.round(xAxis.convertToPixel(i) - (chart.getBarSpace().bar / 2)) + .5; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, b.height); ctx.stroke(); }
          prev = k;
        }
        ctx.restore();
      },
      TKSESS: ({ ctx, chart, bounding: b, xAxis }) => {
        const se = sessOf(st.sym); if (!se || !intra()) return; const L = chart.getDataList(), vr = chart.getVisibleRange(); if (!L.length) return;
        const bs = chart.getBarSpace().bar, dk = darkBg(); ctx.save(); ctx.fillStyle = CFG.ethCol ? rgba(CFG.ethCol, .5) : (dk ? "rgba(255,255,255,.05)" : "rgba(20,33,58,.07)");
        let x0 = null;
        for (let i = Math.max(0, vr.from - 1); i <= Math.min(L.length, vr.to + 1); i++) {
          let out = false; if (i < L.length) { const q = minOfDay(L[i].timestamp, se[0]); out = q.m < se[1] || q.m >= se[2]; }
          const x = i < L.length ? xAxis.convertToPixel(i) - bs / 2 : null;
          if (out && x0 == null) x0 = x; if ((!out || i >= Math.min(L.length, vr.to + 1)) && x0 != null) { const x1 = x != null ? x : xAxis.convertToPixel(L.length - 1) + bs / 2; ctx.fillRect(x0, 0, Math.max(1, x1 - x0), b.height); x0 = null; }
        }
        ctx.restore();
      },
      TKEXEC: ({ ctx, chart, xAxis, yAxis }) => {
        const L = chart.getDataList(); if (!L.length) return; const ms = U.TF_MS[st.tf] || 3e5, d = X.digits();
        const idx = ts => { let lo = 0, hi = L.length - 1; if (ts < L[0].timestamp || ts > L[hi].timestamp + ms) return -1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (L[m].timestamp <= ts) lo = m; else hi = m - 1; } return lo; };
        const mk = (ts, px, buy, entry, lbl, real) => {
          const i = idx(ts); if (i < 0 || px == null || !isFinite(px)) return; const x = xAxis.convertToPixel(i), y = yAxis.convertToPixel(+px); if (!isFinite(x) || !isFinite(y)) return;
          const dk = darkBg(), up = entry ? buy : !buy, c = up ? (dk ? "#86a9ff" : "#2443c7") : (dk ? "#e9edf6" : "#14213a"), s = 6, yy = up ? y + 10 : y - 10;
          ctx.fillStyle = c; ctx.strokeStyle = dk ? "#0b0b10" : "#ffffff"; ctx.lineWidth = 1.5; ctx.beginPath();
          if (up) { ctx.moveTo(x, yy - s); ctx.lineTo(x - s, yy + s * .6); ctx.lineTo(x + s, yy + s * .6); } else { ctx.moveTo(x, yy + s); ctx.lineTo(x - s, yy - s * .6); ctx.lineTo(x + s, yy - s * .6); }
          ctx.closePath(); ctx.stroke(); ctx.fill(); if (!real) { ctx.fillStyle = dk ? "#0b0b10" : "#ffffff"; ctx.beginPath(); ctx.arc(x, yy + (up ? 1 : -1), 1.6, 0, 7); ctx.fill(); }
          if (CFG.execLbl && lbl) { ctx.font = "500 10.5px Inter, system-ui, sans-serif"; ctx.fillStyle = c; ctx.textAlign = "center"; ctx.textBaseline = up ? "top" : "bottom"; ctx.fillText(lbl, x, up ? yy + s + 3 : yy - s - 3); ctx.textAlign = "start"; }
        };
        ctx.save();
        const A = window.TKAPP, flatS = v => String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, ""), me2 = flatS(st.sym);
        const same = s2 => { const f = flatS(s2); if (!f) return false; if (f === me2 || f.startsWith(me2) || me2.startsWith(f)) return true; try { return window.TkMarkets && TkMarkets.info(s2).s === st.sym; } catch (e) { return false; } };
        if (!X.R.on && A && A.S && Array.isArray(A.S.trades)) A.S.trades.forEach(t => {
          if (!same(t.symbol)) return; const buy = /buy|compra/i.test(t.side || t.type || "");
          mk(new Date(t.open_time).getTime(), t.open_price, buy, true, (buy ? "Compra " : "Venta ") + nf(+t.open_price, d), true);
          if (t.close_time && t.close_price != null) mk(new Date(t.close_time).getTime(), t.close_price, buy, false, "Cierre" + (t.r != null && isFinite(t.r) ? " " + (t.r >= 0 ? "+" : "−") + nf(Math.abs(t.r), 1) + " R" : ""), true);
        });
        const P = HK.P; if (P && Array.isArray(P.hist)) P.hist.forEach(h => {
          if (h.symbol !== st.sym || (h.mode === "replay") !== !!X.R.on) return; const buy = h.side === "buy";
          mk(new Date(h.entry_time).getTime(), h.entry, buy, true, (buy ? "Compra " : "Venta ") + nf(+h.entry, d), false);
          if (h.exit_time) mk(new Date(h.exit_time).getTime(), h.exit, buy, false, "Cierre" + (h.r != null ? " " + (h.r >= 0 ? "+" : "−") + nf(Math.abs(h.r), 1) + " R" : ""), false);
        });
        ctx.restore();
      }
    };
    function g3apply() {
      if (!alive) return;
      try { ch.setLayoutOptions({ barSpaceLimit: { min: CFG.zoomOut ? 0.12 : 0.5, max: 50 } }); } catch (e) { /* nada */ }
      const want = { TKPLAN: CFG.plOn !== false && !!CFG.plOver && intra(), TKNEWS: CFG.nwOn !== false && CFG.nwChart !== false && intra(), TKPLANL: (CFG.plOn !== false || (CFG.nwOn !== false && CFG.nwStrip !== false)) && intra(), TKDRAWBG: true, TKPOSBG: true, TKPDC: CFG.prevDay && CFG.prevDay !== "off" && intra(), TKBRK: !!CFG.sessBreak && intra(), TKSESS: CFG.ethBg !== false && !!sessOf(st.sym) && intra(), TKEXEC: CFG.execMk !== false };
      Object.keys(want).forEach(n => {
        const has = ch.getIndicators({ name: n }).length > 0;
        if (want[n] && !has) { try { ch.createIndicator({ name: n, paneId: "candle_pane", zLevel: n === "TKBRK" || n === "TKSESS" || n === "TKPOSBG" || n === "TKDRAWBG" || n === "TKPLAN" || n === "TKNEWS" ? -1 : 1, extendData: { key: me.key } }, true); } catch (e) { /* nada */ } }
        else if (!want[n] && has) { try { ch.removeIndicator({ name: n }); } catch (e) { /* nada */ } }
        if (n === "TKPLANL" && !want[n]) { axClear(); nwPopClose(); }
      });
      nav.dataset.mode = CFG.navBtns || "hover";
      if (CFG.plusBtn === false) plus.hidden = true;
    }
    { const prevAI2 = HK.afterInd; HK.afterInd = () => { prevAI2 && prevAI2(); setTimeout(g3apply, 0); }; }

    /* ===== botones de navegación (acercar, alejar, mover, restablecer) ===== */
    const nav = document.createElement("div"); nav.className = "g3-nav"; nav.setAttribute("role", "toolbar"); nav.setAttribute("aria-label", "Navegación del gráfico");
    nav.innerHTML = [["out", "Alejar", '<path d="M5 10h10"/>'], ["in", "Acercar", '<path d="M5 10h10M10 5v10"/>'], ["left", "Ir atrás", '<path d="M12 5l-5 5 5 5"/>'], ["right", "Ir adelante", '<path d="M8 5l5 5-5 5"/>'], ["reset", "Restablecer la vista (Alt + R)", IC3.reset]]
      .map(([k, t, d]) => `<button type="button" data-g3n="${k}" title="${t}" aria-label="${t}">${SV(d, 16)}</button>`).join("");
    canvas.appendChild(nav);
    nav.addEventListener("click", e => {
      const b = e.target.closest("[data-g3n]"); if (!b) return; const k = b.dataset.g3n, w = (ch.getSize("candle_pane", "main") || {}).width || 600;
      if (k === "in" || k === "out") { try { ch.zoomAtCoordinate(k === "in" ? 1.25 : 0.8, { x: w * 0.75, y: 0 }, 160); } catch (x) { /* nada */ } }
      else if (k === "left" || k === "right") { try { ch.scrollByDistance((k === "left" ? 1 : -1) * w * 0.3, 220); } catch (x) { /* nada */ } }
      else if (k === "reset") resetView(true);
    });

    /* ===== botón «+» en la escala de precios ===== */
    const plus = document.createElement("button"); plus.type = "button"; plus.className = "g3-plus"; plus.hidden = true; plus.title = "Alerta, línea o copiar este precio"; plus.setAttribute("aria-label", "Opciones en este precio"); plus.innerHTML = SV('<path d="M10 5v10M5 10h10"/>', 14);
    canvas.appendChild(plus);
    let plusV = null, plusHide = 0, plusOver = false;
    let plusRo = null; try { plusRo = new ResizeObserver(() => { plus.hidden = true; }); plusRo.observe(canvas); } catch (e) { /* sin ResizeObserver */ } // al abrir un panel la escala se mueve: el «+» se esconde hasta el siguiente movimiento
    ch.subscribeAction("onCrosshairChange", d => {
      if (!alive || CFG.plusBtn === false || X.R.picking) { plus.hidden = true; return; }
      clearTimeout(plusHide);
      if (!d || d.y == null || !isFinite(d.y) || (d.paneId && d.paneId !== "candle_pane")) { plusHide = setTimeout(() => { if (!plusOver) plus.hidden = true; }, 220); return; }
      try {
        const ya = ch.getSize("candle_pane", "yAxis"), pane = ch.getSize("candle_pane", "root"); if (!ya || !pane) return;
        let r = ch.convertFromPixel([{ y: d.y }], { paneId: "candle_pane" }); r = Array.isArray(r) ? r[0] : r; if (!r || r.value == null) return;
        plusV = r.value; const left = CFG.pos === "left" ? ya.left + ya.width + 2 : ya.left - 24;
        plus.style.left = Math.round(left) + "px"; plus.style.top = Math.round(pane.top + d.y - 10) + "px"; plus.hidden = false;
      } catch (e) { /* nada */ }
    });
    plus.addEventListener("pointerenter", () => { plusOver = true; clearTimeout(plusHide); });
    plus.addEventListener("pointerleave", () => { plusOver = false; plusHide = setTimeout(() => { plus.hidden = true; }, 400); });
    plus.addEventListener("click", e => {
      e.stopPropagation(); if (plusV == null) return; const d = X.digits(), v = +(+plusV).toFixed(d), pt = nf(v, d), L = ch.getDataList(), at = { timestamp: L.length ? L[L.length - 1].timestamp : Date.now(), value: v };
      const r = plus.getBoundingClientRect();
      MENU.open([
        { head: "Precio " + pt },
        HK.alertDialog && { t: "Crear una alerta en " + pt, k: ALT + " A", ic: "bell", f: () => HK.alertDialog({ value: v }) },
        { t: "Línea horizontal en " + pt, k: ALT + " H", ic: "hline", f: () => X.quickLine("horizontalStraightLine", at) },
        { t: "Copiar el precio " + pt, ic: "copy", f: () => copyText(String(v), "Precio copiado: " + pt) }
      ], CFG.pos === "left" ? r.right : r.left, r.top, { alignRight: CFG.pos !== "left", label: "Opciones del precio" });
    });

    /* ===== operaciones de práctica: confirmar, sonido y avisos ===== */
    canvas.addEventListener("click", e => {
      const b = e.target.closest && e.target.closest('.gx-qo [data-qo="buy"], .gx-qo [data-qo="sell"]'); if (!b || CFG.oneClick !== false || !HK.place) return;
      e.stopPropagation(); e.preventDefault(); const side = b.dataset.qo, r = b.getBoundingClientRect();
      const real = HK.qoReal && HK.qoReal.on();
      MENU.open([{ head: real ? HK.qoReal.label() + " · a mercado" : "Práctica · a mercado" }, { t: side === "buy" ? "Comprar ahora" : "Vender ahora", ic: "check", f: () => { if (X.opts.onEnter) X.opts.onEnter(side); return real ? HK.qoReal.click(side) : HK.place({ side }); } }, { t: "Cancelar", ic: "x" }], r.left, r.bottom + 6, { label: "Confirmar la orden", focusFirst: true });
    }, true);
    HK.sound = (kind, force) => { if (force || CFG.snd) beep(kind, CFG.sndVol); };
    { const h0 = X.hint; X.hint = t => {
      const s = String(t || ""), ok = /^(Práctica cerrada|Orden ejecutada|Cerrada una parte)/.test(s);
      if (ok) HK.sound(/^Orden/.test(s) ? "fill" : "close");
      if (ok && CFG.onlyRej) return; h0(t);
    }; }
    const seenP = new Set(); let seenInit = false;
    function watchFills() {
      const P = HK.P; if (!P || !Array.isArray(P.list)) return;
      P.list.forEach(p => { if (!seenP.has(p.id)) { seenP.add(p.id); if (seenInit && p.status === "open") HK.sound("fill"); } });
      seenInit = true;
    }

    /* ===== aviso antes de una noticia fuerte de este mercado ===== */
    const warned = new Set();
    function newsWarn() {
      const mins = +CFG.newsWarn || 0; if (!mins || X.R.on || !window.TkG2 || !TkG2.newsFor) return;
      if (TK.current !== me && me.key !== "main") return;
      const now = Date.now();
      TkG2.newsFor(st.sym).forEach(ev => {
        const left = ev.ts - now, k = st.sym + "|" + ev.ts + "|" + ev.country; if (left <= 0 || left > mins * 6e4 || warned.has(k)) return; warned.add(k);
        const txt = `Noticia fuerte en ${Math.max(1, Math.round(left / 6e4))} min · ${ev.country}${ev.title ? " · " + ev.title : ""} (mueve ${st.sym})`;
        if (CFG.alertAutoHide === false && window.tkSticky) window.tkSticky(txt); else if (window.toast) window.toast(txt); else say(txt, 6000);
      });
    }

    /* ===== atajos de teclado ===== */
    const onKey3 = e => {
      if (!alive || !document.body.contains(me.el) || TK.current !== me || MENU.isOpen) return;
      if (window.TkMarkets && TkMarkets.isOpen) return;
      const t = e.target, typing = (t && t.matches && t.matches("input,textarea,select")) || (t && t.isContentEditable);
      if (typing || (X.MOD && !X.MOD.hidden)) return;
      const alt = e.altKey && !e.ctrlKey && !e.metaKey;
      if (alt && e.code === "KeyG") { e.preventDefault(); gotoDialog(); return; }
      if (alt && e.code === "KeyR") { setTimeout(() => { if (!alive) return; resetView(false); try { ch.scrollToRealTime(); } catch (x) { /* nada */ } }, 260); return; } // grafico.js ya empieza a volver a las últimas velas
      if (alt && e.code === "KeyL") { e.preventDefault(); toggleScale("logarithm"); return; }
      if (alt && e.code === "KeyP") { e.preventDefault(); toggleScale("percentage"); return; }
      if (alt && e.code === "KeyI") { e.preventDefault(); invert(); return; }
      if (!e.altKey && !e.ctrlKey && !e.metaKey && e.key === "/") { e.preventDefault(); X.modalInd(); }
    };
    document.addEventListener("keydown", onKey3);

    /* ===== reloj y ciclo ===== */
    paintClock(); paintBot(); dwPaint();
    const tick = setInterval(() => { if (!alive || !document.body.contains(me.el)) return; paintClock(); if (autoOn() !== lastAuto) paintBot(); watchFills(); }, 1000);
    const slow = setInterval(() => { cmpRefresh(); newsWarn(); }, 15000);
    { const pr = HK.onRestyle; HK.onRestyle = () => { pr && pr(); cmpApply(); paintBot(); dwPaint(); g3apply(); }; }
    /* en práctica no hay rangos ni comparados (se verían velas del futuro); al volver, todo vuelve */
    { const pm = HK.onMode; HK.onMode = m => { pm && pm(m); MENU.close(true); setTimeout(() => { if (!alive) return; X.applyScale(); paintBot(); HK.repaint && HK.repaint(); dwPaint(); }, 60); }; }
    { const prevOD2 = HK.onData; HK.onData = () => { prevOD2 && prevOD2(); setTimeout(() => { if (alive) { paintBot(); dwPaint(); g3apply(); } }, 80); }; }
    { const pd = HK.destroy; HK.destroy = () => { alive = false; try { nwPopClose(); } catch (e) { /* nada */ } clearInterval(tick); clearInterval(slow); if (plusRo) plusRo.disconnect(); document.removeEventListener("keydown", onKey3); PAINT.delete(paintBot); delete CALC[me.key]; delete LAY[me.key]; MENU.close(true); pd && pd(); }; }
    setTimeout(g3apply, 0); setTimeout(newsWarn, 4000);
    setTimeout(() => { try { ch.resize(); } catch (e) { /* nada */ } }, 30);
  }
  window.TkChartExt2 = (window.TkChartExt2 || []).concat([ext]);
  window.TkG3 = { MENU };
})();
