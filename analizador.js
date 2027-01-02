/* Tickora · Analizador de mercados (5-dic-2026), como el de TradingView Ultimate (y su analizador de Pine) y algo más.
   - Mercados: tu lista de seguimiento, tus favoritos, tus mercados de MT5, divisas, índices, materias primas, acciones por
     país, ETF, cripto por volumen, futuros, bonos o los que elijas a mano. Un marco y la vela que cuenta (la actual o la
     última cerrada).
   - Columnas: precio, cambio, hueco, volatilidad, volumen y volumen relativo, rendimiento (1 semana… 1 año y desde enero),
     máximo y mínimo de 52 semanas, cualquier línea de los 101 indicadores (con sus entradas y, si quieres, su propio marco),
     los niveles de los perfiles (POC, zona de valor, rango inicial) y el último patrón automático. Grupos de columnas como
     TradingView (Resumen, Rendimiento, Osciladores, Tendencia, Volatilidad, Volumen, Niveles) y «Mis columnas».
   - Filtros con los operadores de las alertas (mayor que, menor que, cruza, entra en el canal, sube %…) entre un dato y un
     número u otro dato; «todos» o «cualquiera». Ordenar por cualquier columna. Exportar a CSV.
   - Análisis guardados en tu cuenta (se guardan solos) y análisis listos para empezar.
   - Se calcula en el servidor (función «analizador», el mismo motor que las alertas): solo viajan los resultados.
   Describe lo que pasa en el gráfico; no recomienda nada. Diseño propio de Tickora. */
(function () {
  "use strict";
  const A = window.TKAPP, V = window.TK_VIEWS; if (!A || !V) return;
  const { S, sb, esc, toast, lsGet, lsSet } = A;
  const TI = () => window.TkInd || null, TM = () => window.TkMarkets || null;
  const $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s));
  const svg = (d, s, w) => `<svg width="${s || 16}" height="${s || 16}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="${w || 1.7}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    run: '<path d="M16 10a6 6 0 1 1-1.8-4.3"/><path d="M16.2 3.5v3.2H13"/>', down: '<path d="M10 3.5v9M6 9l4 4 4-4M4 16.5h12"/>', plus: '<path d="M10 4.5v11M4.5 10h11"/>',
    x: '<path d="M5 5l10 10M15 5L5 15"/>', star: '<path d="M10 2.8l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L2.8 8.1l5-.7z"/>', cols: '<rect x="3" y="4" width="14" height="12" rx="1.5"/><path d="M8 4v12M12.5 4v12"/>',
    up: '<path d="M10 15V5M6 9l4-4 4 4"/>', dn: '<path d="M10 5v10M6 11l4 4 4-4"/>', edit: '<path d="M4 16h3l8.5-8.5a2.1 2.1 0 0 0-3-3L4 13z"/>', chev: '<path d="M6 8l4 4 4-4"/>',
    list: '<path d="M4 5.5h12M4 10h12M4 14.5h7"/>', filt: '<path d="M3.5 5h13l-5 6v4.5l-3 1.5v-6z"/>'
  };
  const nf = (v, d) => v == null || !isFinite(v) ? "—" : Number(v).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });
  const nIn = v => v == null || v === "" || !isFinite(v) ? "" : String(v).replace(".", ",");
  const parseN = s => { let t = String(s == null ? "" : s).trim().replace(/\s/g, ""); if (t.includes(",") && t.includes(".")) t = t.replace(/\./g, ""); t = t.replace(",", "."); return t === "" ? NaN : Number(t); };
  const cmp = new Intl.NumberFormat("es-ES", { notation: "compact", maximumFractionDigits: 2 });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const clone = o => JSON.parse(JSON.stringify(o));

  /* ---------- catálogo de datos ---------- */
  const TFS = [["1m", "1 minuto"], ["5m", "5 minutos"], ["15m", "15 minutos"], ["30m", "30 minutos"], ["1h", "1 hora"], ["4h", "4 horas"], ["1d", "1 día"], ["1w", "1 semana"]];
  const TFT = Object.fromEntries(TFS), TFC = { "1m": "1 min", "5m": "5 min", "15m": "15 min", "30m": "30 min", "1h": "1 h", "4h": "4 h", "1d": "1 D", "1w": "1 S" };
  const PRICE = [["close", "Precio"], ["open", "Apertura"], ["high", "Máximo"], ["low", "Mínimo"], ["volume", "Volumen"], ["hl2", "(Máx + mín) / 2"], ["hlc3", "(Máx + mín + cierre) / 3"], ["ohlc4", "(A + M + m + C) / 4"]];
  const PT = Object.fromEntries(PRICE);
  /* t: nombre; h: cabecera corta; u: formato (pct con signo y color, pct0 sin signo, px precio, vol volumen, número de decimales); d: con velas diarias */
  const FLD = {
    chg: { t: "Cambio %", h: "Cambio %", u: "pct" }, chga: { t: "Cambio", h: "Cambio", u: "pxs" }, chgo: { t: "Cambio desde la apertura %", h: "Desde apertura %", u: "pct" },
    gap: { t: "Hueco %", h: "Hueco %", u: "pct" }, rng: { t: "Volatilidad % (rango de la vela)", h: "Volatilidad %", u: "pct0" }, rvol: { t: "Volumen relativo (frente a las 10 velas anteriores)", h: "Vol. relativo", u: 2 },
    avgv: { t: "Volumen medio (10 velas)", h: "Vol. medio", u: "vol" },
    p1w: { t: "Rendimiento: 1 semana", h: "1 semana", u: "pct", d: 1 }, p1m: { t: "Rendimiento: 1 mes", h: "1 mes", u: "pct", d: 1 }, p3m: { t: "Rendimiento: 3 meses", h: "3 meses", u: "pct", d: 1 },
    p6m: { t: "Rendimiento: 6 meses", h: "6 meses", u: "pct", d: 1 }, pytd: { t: "Rendimiento: desde enero", h: "Desde enero", u: "pct", d: 1 }, p1y: { t: "Rendimiento: 1 año", h: "1 año", u: "pct", d: 1 },
    h52: { t: "Máximo de 52 semanas", h: "Máx. 52 sem.", u: "px", d: 1 }, l52: { t: "Mínimo de 52 semanas", h: "Mín. 52 sem.", u: "px", d: 1 }
  };
  const FGROUPS = [["Cambio y volumen", ["chg", "chga", "chgo", "gap", "rng", "rvol", "avgv"]], ["Rendimiento (con velas diarias)", ["p1w", "p1m", "p3m", "p6m", "pytd", "p1y", "h52", "l52"]]];
  /* los 7 indicadores que calcula KLineChart: el servidor hace las mismas cuentas */
  const LEG = {
    BBI: { n: "Índice alcista/bajista", s: "BBI", cat: "Tendencia", p: [3, 6, 12, 24], pr: 1, keys: () => [["bbi", "BBI"]] },
    KDJ: { n: "Estocástico (KDJ)", s: "KDJ", cat: "Osciladores", p: [9, 3, 3], keys: () => [["k", "K"], ["d", "D"], ["j", "J"]] },
    BIAS: { n: "Desviación de la media (BIAS)", s: "BIAS", cat: "Osciladores", p: [6, 12, 24], keys: p => p.map((n, j) => ["bias" + (j + 1), "BIAS" + n]) },
    PSY: { n: "Línea psicológica", s: "PSY", cat: "Osciladores", p: [12, 6], keys: () => [["psy", "PSY"], ["maPsy", "MAPSY"]] },
    BRAR: { n: "Sentimiento (BRAR)", s: "BRAR", cat: "Osciladores", p: [26], keys: () => [["br", "BR"], ["ar", "AR"]] },
    CR: { n: "Energía (CR)", s: "CR", cat: "Osciladores", p: [26, 10, 20, 40, 60], keys: () => [["cr", "CR"], ["ma1", "MA1"], ["ma2", "MA2"], ["ma3", "MA3"], ["ma4", "MA4"]] },
    VR: { n: "Ratio de volumen", s: "VR", cat: "Volumen", p: [26, 6], keys: () => [["vr", "VR"], ["maVr", "MAVR"]] }
  };
  /* niveles de los perfiles (el servidor los saca de cada sesión) */
  const VIRT = { SVP: [["poc", "POC"], ["vah", "Máximo de la zona de valor (VAH)"], ["val", "Mínimo de la zona de valor (VAL)"]] };
  VIRT.PVP = VIRT.SVP; VIRT.TPO = VIRT.SVP.concat([["ibh", "Máximo del rango inicial"], ["ibl", "Mínimo del rango inicial"]]);
  const NOPICK = new Set(["FRACTALS", "PIVHL", "ZIGZAG", "AUTOPAT"]); // solo dibujan (o van aparte, como los patrones)
  const CATS = ["Tendencia", "Osciladores", "Volatilidad", "Volumen", "Niveles"];
  /* patrones automáticos (los mismos nombres que el indicador) */
  const PATN = { dt: ["Doble techo", "bear"], db: ["Doble suelo", "bull"], tt: ["Triple techo", "bear"], tb: ["Triple suelo", "bull"], hs: ["Hombro-cabeza-hombro", "bear"], ihs: ["HCH invertido", "bull"],
    at: ["Triángulo ascendente", "bull"], dtr: ["Triángulo descendente", "bear"], str: ["Triángulo simétrico", "neu"], rw: ["Cuña ascendente", "bear"], fw: ["Cuña descendente", "bull"],
    cu: ["Canal alcista", "neu"], cd: ["Canal bajista", "neu"], rect: ["Rectángulo", "neu"], brd: ["Ensanchamiento", "neu"],
    bf: ["Bandera alcista", "bull"], bef: ["Bandera bajista", "bear"], bp: ["Banderín alcista", "bull"], bep: ["Banderín bajista", "bear"], ewu: ["Impulso alcista (Elliott)", "bull"], ewd: ["Impulso bajista (Elliott)", "bear"] };
  const PDIR = { any: "Cualquiera", bull: "Alcistas", bear: "Bajistas", neu: "Neutrales" };
  /* operadores: los de las alertas */
  const OPS = [["above", "Mayor que"], ["below", "Menor que"], ["cross", "Cruza"], ["up", "Cruza al alza"], ["down", "Cruza a la baja"], ["inside", "Dentro del canal"], ["outside", "Fuera del canal"],
    ["enter", "Entra en el canal"], ["exit", "Sale del canal"], ["mup", "Sube"], ["mdn", "Baja"], ["mupp", "Sube %"], ["mdnp", "Baja %"]];
  const OPT = { above: ">", below: "<", cross: "cruza", up: "cruza al alza", down: "cruza a la baja", inside: "entre", outside: "fuera de", enter: "entra entre", exit: "sale de entre", mup: "sube", mdn: "baja", mupp: "sube", mdnp: "baja" };
  const CHAN = new Set(["enter", "exit", "inside", "outside"]), MOVE = new Set(["mup", "mdn", "mupp", "mdnp"]), PCT = new Set(["mupp", "mdnp"]);

  /* ---------- columnas ---------- */
  const P = f => ({ a: { k: "price", f } }), F = f => FLD[f].d ? { a: { k: "fld", f }, tf: "1d" } : { a: { k: "fld", f } };
  const IND = (n, i, p) => ({ a: { k: "ind", n, i: i || {}, p } });
  const PAT = () => ({ pat: { pv: "any", ps: "any", pn: 0 } });
  const SETS = [
    ["res", "Resumen", () => [P("close"), F("chg"), F("chga"), P("high"), P("low"), P("volume"), F("rvol"), F("rng")]],
    ["rend", "Rendimiento", () => [P("close"), F("chg"), F("p1w"), F("p1m"), F("p3m"), F("p6m"), F("pytd"), F("p1y")]],
    ["osc", "Osciladores", () => [P("close"), IND("RSI", { len: 14 }, "rsi"), IND("STOCH", { k: 14, sk: 3, d: 3 }, "k"), IND("CCI", { len: 20 }, "cci"), IND("ADX", { adxLen: 14, diLen: 14 }, "adx"), IND("AO", {}, "ao"), IND("MTM", { len: 10 }, "m"), IND("MACD", {}, "macd"), IND("MACD", {}, "signal"), IND("WR", { len: 14 }, "r"), IND("UO", {}, "u")]],
    ["ten", "Tendencia", () => [P("close"), IND("EMA", { len: 20 }, "ma"), IND("EMA", { len: 50 }, "ma"), IND("EMA", { len: 200 }, "ma"), IND("MA", { len: 50 }, "ma"), IND("MA", { len: 200 }, "ma"), IND("ICHIMOKU", {}, "base"), IND("VWMA", { len: 20 }, "ma"), IND("HMA", { len: 9 }, "ma")]],
    ["vola", "Volatilidad", () => [P("close"), F("rng"), IND("ATR", { len: 14 }, "a"), IND("ADR", { len: 14 }, "a"), IND("BBPB", {}, "b"), IND("BBW", {}, "w"), IND("STDEV", { len: 20 }, "s"), IND("HV", { len: 10 }, "h")]],
    ["volu", "Volumen", () => [P("close"), F("chg"), P("volume"), F("avgv"), F("rvol"), IND("OBV", {}, "o"), IND("MFI", { len: 14 }, "m"), IND("CMF", { len: 20 }, "m"), IND("VWAP", {}, "vw")]],
    ["niv", "Niveles", () => [P("close"), F("h52"), F("l52"), IND("SVP", {}, "poc"), IND("SVP", {}, "vah"), IND("SVP", {}, "val"), IND("PIVOT", {}, "P"), IND("PIVOT", {}, "R1"), IND("PIVOT", {}, "S1"), PAT()]],
    ["mine", "Mis columnas", null]
  ];
  const SETT = Object.fromEntries(SETS.map(s => [s[0], s[1]]));
  const ck = c => JSON.stringify([c.a || null, c.pat || null, c.tf || ""]);
  const specOf = c => c && c.a && c.a.k === "ind" && !c.a.lp ? (TI() && TI().SPECS[c.a.n]) || null : null;
  function inputsFull(S0, i) { const T = TI(); if (!T || !S0) return Object.assign({}, i || {}); return T.inputsOf(S0, { i: i || {} }); }
  /* entradas que se ven en el nombre: los números antes del primer grupo (como «RSI (14)» o «MACD (12, 26, 9)») */
  function inTxt(S0, I) {
    const out = []; let seen = false; // un grupo al principio («Configuración del RSI») no corta
    for (const q of S0.inputs || []) { if (q.g) { if (seen) break; continue; } seen = true; if (!q.id || q.id === "off" || q.id.startsWith("__")) continue; if (q.t === "int" || q.t === "float") out.push(String(I[q.id]).replace(".", ",")); }
    return out.length ? " (" + out.join(", ") + ")" : "";
  }
  function plotsOf(n) {
    if (LEG[n]) return LEG[n].keys(LEG[n].p);
    const S0 = TI() && TI().SPECS[n]; if (!S0) return [];
    return VIRT[n] || (S0.plots || []).map(p => [p.id, p.t]);
  }
  function aText(a, tf, mainTf, short) {
    if (!a) return "";
    if (a.k === "num") return nf(+a.v, Number.isInteger(+a.v) ? 0 : 2);
    if (a.k === "price") return PT[a.f || "close"] || "Precio";
    if (a.k === "fld") return (FLD[a.f] || {})[short ? "h" : "t"] || a.f;
    let t = "";
    if (a.lp) { const L = LEG[a.n]; if (!L) return a.n; t = L.s + " (" + a.lp.join(", ") + ")"; const ks = L.keys(a.lp); if (ks.length > 1) { const k = ks.find(x => x[0] === a.p); t += " · " + (k ? k[1] : a.p); } }
    else {
      const S0 = TI() && TI().SPECS[a.n]; if (!S0) return a.n;
      const I = inputsFull(S0, a.i); t = S0.short + inTxt(S0, I);
      const ps = plotsOf(a.n), pl = ps.find(x => x[0] === a.p);
      if (ps.length > 1 && pl && pl[1] !== S0.short) t += " · " + pl[1];
    }
    return t + (tf && tf !== mainTf && !(a.k === "fld") ? " · " + TFC[tf] : "");
  }
  function colText(c, mainTf, short) {
    if (c.pat) return "Patrón" + (c.tf && c.tf !== mainTf ? " · " + TFC[c.tf] : "");
    return aText(c.a, c.tf, mainTf, short);
  }
  /* formato de cada columna */
  function unitOf(c) {
    if (c.pat) return "pat";
    const a = c.a; if (!a) return 2;
    if (a.k === "price") return a.f === "volume" ? "vol" : "px";
    if (a.k === "fld") return FLD[a.f] ? FLD[a.f].u : 2;
    if (a.lp) return LEG[a.n] && LEG[a.n].pr ? "px" : 2;
    const S0 = TI() && TI().SPECS[a.n]; if (!S0) return 2;
    if (VIRT[a.n]) return "px";
    return S0.prec === "price" ? "px" : S0.prec === "price+" ? "px+" : S0.prec === 0 ? "vol" : typeof S0.prec === "number" ? S0.prec : 2;
  }
  const colored = u => u === "pct" || u === "pxs";
  function fmtVal(v, u, d) {
    if (u === "pat") { if (!v) return "—"; const p = PATN[v[0]]; return (p ? p[0] : v[0]) + " · " + (v[1] === "b" ? (v[2] ? "hace " + v[2] + (v[2] === 1 ? " vela" : " velas") : "en esta vela") : "formándose"); }
    if (v == null || !isFinite(v)) return "—";
    if (u === "pct") return (v > 0 ? "+" : v < 0 ? "−" : "") + nf(Math.abs(v), 2) + " %";
    if (u === "pct0") return nf(v, 2) + " %";
    if (u === "px") return nf(v, d);
    if (u === "px+") return nf(v, Math.min(8, d + 1));
    if (u === "pxs") return (v > 0 ? "+" : v < 0 ? "−" : "") + nf(Math.abs(v), d);
    if (u === "vol") return Math.abs(v) >= 1e4 ? cmp.format(v) : nf(v, Math.abs(v) >= 100 || Number.isInteger(v) ? 0 : 2);
    return nf(v, typeof u === "number" ? u : 2);
  }

  /* ---------- listas de mercados ---------- */
  const MAJ = new Set(["USD", "EUR", "GBP", "JPY", "CHF", "AUD", "CAD", "NZD"]), EU = new Set(["DE", "FR", "IT", "NL", "CH", "GB", "SE", "DK", "FI", "BE", "NO", "IE", "AT", "PT"]);
  const SRC = [
    ["wl", "Mi lista de seguimiento"], ["fav", "Mis favoritos"], ["mt5", "Mis mercados de MT5"],
    ["fxm", "Divisas principales"], ["fxx", "Divisas: principales y sus cruces"], ["fx", "Divisas: todas"],
    ["idx", "Índices"], ["met", "Metales"], ["com", "Materias primas"],
    ["stkUS", "Acciones de EE. UU."], ["stkES", "Acciones de España"], ["stkEU", "Acciones de Europa"], ["stkAS", "Acciones de Japón y Hong Kong"], ["stkMX", "Acciones de México"],
    ["etf", "ETF"], ["cry50", "Cripto: las 50 con más volumen"], ["cry100", "Cripto: las 100 con más volumen"], ["cry200", "Cripto: las 200 con más volumen"],
    ["fut", "Futuros"], ["bnd", "Bonos"], ["own", "Elegidos a mano"]
  ];
  const SRCT = Object.fromEntries(SRC);
  const MAX_SYMS = 700;
  function symsOf(sc) {
    const k = sc.src, M = TM(), all = M && M.all ? M.all() : [], by = (f, sortVr) => all.filter(f).sort(sortVr ? (a, b) => (a.vr ?? 1e9) - (b.vr ?? 1e9) : (a, b) => (b.r || 0) - (a.r || 0) || a.s.localeCompare(b.s)).map(m => m.s);
    let out = [];
    if (k === "wl") out = window.tkWatchList ? window.tkWatchList() : [];
    else if (k === "fav") out = M && M.favs ? M.favs() : [];
    else if (k === "mt5") out = (A.symbolsInfo ? A.symbolsInfo() : []).map(x => x.s);
    else if (k === "own") out = Array.isArray(sc.own) ? sc.own : [];
    else if (k === "fxm") out = by(m => m.c === "fx" && m.g === "may");
    else if (k === "fxx") out = by(m => m.c === "fx" && MAJ.has(m.s.slice(0, 3)) && MAJ.has(m.s.slice(3, 6)));
    else if (k === "fx") out = by(m => m.c === "fx");
    else if (k === "idx") out = by(m => m.c === "idx");
    else if (k === "met") out = by(m => m.c === "com" && m.g === "met");
    else if (k === "com") out = by(m => m.c === "com");
    else if (k === "stkUS") out = by(m => m.c === "stk" && m.cc === "US");
    else if (k === "stkES") out = by(m => m.c === "stk" && m.cc === "ES");
    else if (k === "stkEU") out = by(m => m.c === "stk" && EU.has(m.cc));
    else if (k === "stkAS") out = by(m => m.c === "stk" && (m.cc === "JP" || m.cc === "HK"));
    else if (k === "stkMX") out = by(m => m.c === "stk" && m.cc === "MX");
    else if (k === "etf") out = by(m => m.c === "etf");
    else if (/^cry\d+$/.test(k)) out = by(m => m.c === "cry", true).slice(0, +k.slice(3));
    else if (k === "fut") out = by(m => m.c === "fut");
    else if (k === "bnd") out = by(m => m.c === "bnd");
    const U = window.TkChart && window.TkChart.U, isX = s => !!(U && U.isExpr && U.isExpr(s)); // los gráficos de spread no se analizan
    return Array.from(new Set(out.filter(s => typeof s === "string" && /^[A-Za-z0-9._!\/-]{1,24}$/.test(s) && !isX(s)))).slice(0, MAX_SYMS);
  }

  /* ---------- análisis guardados (en el navegador y en tu cuenta) ---------- */
  let uid = 0; const newId = () => "a" + Date.now().toString(36) + (uid++).toString(36);
  const blank = (name, base) => Object.assign({ id: newId(), name: name || "Mi análisis", src: (window.tkWatchList && window.tkWatchList().length) ? "wl" : "fxm", own: [], tf: "1d", mode: "live", set: "res", mine: null, filt: [], logic: "all", sort: { k: ck(F("chg")), d: -1 }, auto: false }, base || {});
  let ST = null, cloudT = null, pulled = false;
  function store() {
    if (ST) return ST;
    const s = lsGet("tk-scan", null);
    ST = s && Array.isArray(s.list) && s.list.length ? s : { v: 1, t: 0, cur: null, list: [blank()] };
    if (!ST.list.some(x => x.id === ST.cur)) ST.cur = ST.list[0].id;
    return ST;
  }
  const cur = () => { const s = store(); return s.list.find(x => x.id === s.cur) || s.list[0]; };
  function save(remote) {
    const s = store(); s.t = Date.now(); lsSet("tk-scan", s);
    if (remote !== false && S.user) { clearTimeout(cloudT); cloudT = setTimeout(() => { sb.from("docs").upsert({ user_id: S.user.id, col: "prefs", id: "analizador", data: s, updated_at: new Date().toISOString() }).then(() => { }, () => { }); }, 900); }
  }
  async function pull() {
    if (pulled || !S.user) return; pulled = true;
    try {
      const { data } = await sb.from("docs").select("data").eq("col", "prefs").eq("id", "analizador").maybeSingle(); const d = data && data.data;
      const s = store();
      if (d && Array.isArray(d.list) && d.list.length && (d.t || 0) > (s.t || 0)) { ST = d; if (!ST.list.some(x => x.id === ST.cur)) ST.cur = ST.list[0].id; lsSet("tk-scan", ST); RUN.key = ""; rerender(); }
      else if (s.t && (!d || (d.t || 0) < s.t)) save(true);
    } catch (e) { pulled = false; }
  }

  /* análisis listos para empezar (se crean como análisis tuyos, con tu lista y tu marco) */
  const rsi = IND("RSI", { len: 14 }, "rsi").a, num = v => ({ k: "num", v });
  const PRESETS = [
    ["Los que más suben", { set: "res", sort: { k: ck(F("chg")), d: -1 } }],
    ["Los que más bajan", { set: "res", sort: { k: ck(F("chg")), d: 1 } }],
    ["Sobreventa: RSI (14) por debajo de 30", { set: "osc", filt: [{ a: rsi, op: "below", b: num(30) }], sort: { k: ck(IND("RSI", { len: 14 }, "rsi")), d: 1 } }],
    ["Sobrecompra: RSI (14) por encima de 70", { set: "osc", filt: [{ a: rsi, op: "above", b: num(70) }], sort: { k: ck(IND("RSI", { len: 14 }, "rsi")), d: -1 } }],
    ["Cruce alcista: EMA 50 cruza al alza la EMA 200", { set: "ten", filt: [{ a: IND("EMA", { len: 50 }, "ma").a, op: "up", b: IND("EMA", { len: 200 }, "ma").a }] }],
    ["Por encima de la EMA 200", { set: "ten", filt: [{ a: P("close").a, op: "above", b: IND("EMA", { len: 200 }, "ma").a }] }],
    ["Tendencia fuerte: ADX (14) por encima de 25", { set: "osc", filt: [{ a: IND("ADX", { adxLen: 14, diLen: 14 }, "adx").a, op: "above", b: num(25) }], sort: { k: ck(IND("ADX", { adxLen: 14, diLen: 14 }, "adx")), d: -1 } }],
    ["Volumen inusual: más del doble de lo normal", { set: "volu", filt: [{ a: F("rvol").a, op: "above", b: num(2) }], sort: { k: ck(F("rvol")), d: -1 } }],
    ["Patrón alcista en las últimas 5 velas", { set: "niv", filt: [{ op: "pat", pat: { pv: "bull", ps: "any", pn: 5 } }] }],
    ["Patrón bajista en las últimas 5 velas", { set: "niv", filt: [{ op: "pat", pat: { pv: "bear", ps: "any", pn: 5 } }] }]
  ];

  /* ---------- análisis ---------- */
  const RUN = { id: 0, key: "", busy: false, rows: new Map(), total: 0, done: 0, err: "", at: 0, cols: [], filt: 0, syms: [] };
  const colsOf = sc => sc.set === "mine" ? (sc.mine && sc.mine.length ? sc.mine : SETS[0][2]()) : (SETS.find(s => s[0] === sc.set) || SETS[0])[2]();
  /* lo que va al servidor: entradas completas (con tus valores predeterminados del gráfico), sin el «Marco» propio del indicador */
  function aPay(a) {
    if (!a || a.k !== "ind" || a.lp) return a;
    const S0 = TI() && TI().SPECS[a.n], I = inputsFull(S0, a.i), out = {};
    Object.keys(I).forEach(k => { if (!k.startsWith("__") && (typeof I[k] === "number" || typeof I[k] === "string" || typeof I[k] === "boolean")) out[k] = I[k]; });
    return { k: "ind", n: a.n, i: out, p: a.p };
  }
  const cPay = c => c.pat ? { pat: c.pat, tf: c.tf || undefined } : { a: aPay(c.a), tf: c.tf || undefined };
  const fPay = f => f.op === "pat" ? { op: "pat", pat: f.pat, tf: f.tf || undefined } : { op: f.op, a: aPay(f.a), b: aPay(f.b), b2: f.b2 ? aPay(f.b2) : undefined, n: f.n, tf: f.tf || undefined };
  const keyOf = sc => JSON.stringify([symsOf(sc), sc.tf, sc.mode, colsOf(sc).map(cPay), sc.filt.map(fPay), sc.logic]);
  async function call(body) {
    const { data, error } = await sb.functions.invoke("analizador", { body });
    if (error) { let m = error.message || "No respondió", st = 0; try { st = error.context && error.context.status || 0; const j = await error.context.json(); if (j && j.error) m = j.error; } catch (e) { /* sin detalle */ } const er = new Error(m); er.status = st; throw er; }
    return data || {};
  }
  let timer = null, autoT = null;
  function schedule(ms) { clearTimeout(timer); timer = setTimeout(() => run(), ms == null ? 250 : ms); }
  async function run(force) {
    const sc = cur(), syms = symsOf(sc), key = keyOf(sc);
    if (!force && key === RUN.key && (RUN.busy || RUN.at)) return;
    const id = ++RUN.id, cols = colsOf(sc), base = { tf: sc.tf, mode: sc.mode, logic: sc.logic, cols: cols.map(cPay), filt: sc.filt.map(fPay) };
    Object.assign(RUN, { key, busy: !!syms.length, rows: new Map(), total: syms.length, done: 0, err: "", at: 0, cols, filt: sc.filt.length, syms });
    paintRes();
    if (!syms.length) return;
    const parts = []; for (let i = 0; i < syms.length; i += 40) parts.push(syms.slice(i, i + 40));
    let k = 0;
    await Promise.all([0, 1].map(async () => {
      while (k < parts.length && RUN.id === id && !RUN.err) {
        let part = parts[k++];
        for (let tries = 0; part.length && tries < 5 && RUN.id === id; tries++) {
          try {
            const d = await call({ scan: Object.assign({}, base, { syms: part }) }); if (RUN.id !== id) return;
            (d.res || []).forEach(x => RUN.rows.set(x.s, x));
            const left = Array.isArray(d.left) ? d.left : []; RUN.done += part.length - left.length; part = left; paintRes(true);
          } catch (e) {
            if (RUN.id !== id) return;
            if (e.status === 429 || e.status === 503) { await sleep(e.status === 429 ? 12000 : 3000); continue; }
            RUN.err = e.message || "El analizador no respondió"; break;
          }
        }
      }
    }));
    if (RUN.id !== id) return;
    RUN.busy = false; RUN.at = Date.now(); paintRes();
    clearTimeout(autoT);
    /* «Cada minuto»: solo con la página a la vista (y sin ventanas abiertas); si no, se mira otra vez en 15 s */
    const tick = () => { if (!cur().auto) return; if (location.hash.startsWith("#analizador") && !document.hidden && !document.querySelector(".az-modal")) run(true); else autoT = setTimeout(tick, 15000); };
    if (sc.auto && syms.length <= 200) autoT = setTimeout(tick, 60000);
  }
  /* vuelve a pintar la página; «focus»: lo que tenía el foco (un desplegable, una pestaña…) lo recupera */
  function rerender(focus) { if (!location.hash.startsWith("#analizador")) return; S.lastView = null; A.render(); if (focus) { const el = document.querySelector(focus); if (el) el.focus(); } }

  /* ---------- la página ---------- */
  function optsTf(v, withMain) { return (withMain ? `<option value="" ${!v ? "selected" : ""}>El del análisis</option>` : "") + TFS.map(([k, l]) => `<option value="${k}" ${k === v ? "selected" : ""}>${l}</option>`).join(""); }
  function srcOpts(sc) {
    const M = TM(), loading = M && !M.ready;
    return SRC.map(([k, l]) => { const n = k === sc.src ? symsOf(sc).length : symsOf(Object.assign({}, sc, { src: k })).length; return `<option value="${k}" ${k === sc.src ? "selected" : ""}>${esc(l)}${n || !loading ? " (" + n + ")" : ""}</option>`; }).join("");
  }
  function fText(f, mainTf) {
    if (f.op === "pat") { const q = f.pat || {}; return "Patrón " + (q.pv && q.pv !== "any" ? (PATN[q.pv] ? PATN[q.pv][0].toLowerCase() : PDIR[q.pv].toLowerCase().replace(/s$/, "")) : "") + (q.ps === "f" ? " formándose" : q.ps === "b" ? " roto" : "") + (q.pn ? " (últimas " + q.pn + " velas)" : "") + (f.tf && f.tf !== mainTf ? " · " + TFC[f.tf] : ""); }
    const A0 = aText(f.a, f.tf, mainTf, true), B = f.b ? aText(f.b, f.tf, mainTf, true) : "";
    if (CHAN.has(f.op)) return `${A0} ${OPT[f.op]} ${B} y ${aText(f.b2, f.tf, mainTf, true)}`;
    if (MOVE.has(f.op)) { const n = Math.max(1, +f.n || 1); return `${A0} ${OPT[f.op]} ${PCT.has(f.op) ? nf(+(f.b || {}).v, 2) + " %" : B} en ${n} ${n === 1 ? "vela" : "velas"}`; }
    return `${A0} ${OPT[f.op]} ${B}`;
  }
  function view() {
    const sc = cur(), cols = colsOf(sc);
    return `<div class="stack az" style="gap:16px">
      <div class="xhead"><div><h1>Analizador de mercados</h1><div class="small muted">Filtra y ordena mercados con los indicadores de Tickstride. Describe lo que pasa en el gráfico: no es una recomendación.</div></div>
        <div class="az-hb"><button type="button" class="btn2 az-mine" id="azMine" aria-haspopup="menu" aria-expanded="false">${svg(IC.list, 16)}<span>${esc(sc.name)}</span>${svg(IC.chev, 14)}</button></div></div>
      <div class="card xcard az-card">
        <div class="az-bar">
          <label class="az-f az-src"><span class="lbl">Mercados</span><select class="xsel" id="azSrc">${srcOpts(sc)}</select></label>
          ${sc.src === "own" ? `<button type="button" class="az-ib" id="azOwn">${svg(IC.edit, 15)} Elegir (${(sc.own || []).length})</button>` : ""}
          <label class="az-f"><span class="lbl">Marco</span><select class="xsel" id="azTf">${optsTf(sc.tf)}</select></label>
          <label class="az-f"><span class="lbl">Vela</span><select class="xsel" id="azMode"><option value="live" ${sc.mode !== "close" ? "selected" : ""}>La actual</option><option value="close" ${sc.mode === "close" ? "selected" : ""}>La última cerrada</option></select></label>
          <span class="az-sp"></span>
          <label class="az-auto"><input type="checkbox" id="azAuto" ${sc.auto ? "checked" : ""}> Cada minuto</label>
          <button type="button" class="az-ib" id="azRun" title="Analizar otra vez">${svg(IC.run, 15)} Actualizar</button>
          <button type="button" class="az-ib" id="azCsv" title="Exportar los resultados">${svg(IC.down, 15)} CSV</button>
        </div>
        <div class="az-fil" role="group" aria-label="Filtros">
          <span class="lbl">${svg(IC.filt, 14)} Filtros</span>
          ${sc.filt.map((f, i) => `<span class="az-pill"><button type="button" class="az-pt" data-fed="${i}" title="Cambiar este filtro">${esc(fText(f, sc.tf))}</button><button type="button" class="az-px" data-fdel="${i}" aria-label="Quitar el filtro ${esc(fText(f, sc.tf))}">${svg(IC.x, 12, 2)}</button></span>`).join("")}
          <button type="button" class="az-add" id="azFAdd">${svg(IC.plus, 14, 2)} Añadir filtro</button>
          ${sc.filt.length > 1 ? `<select class="xsel az-logic" id="azLogic" aria-label="Cómo se combinan los filtros"><option value="all" ${sc.logic !== "any" ? "selected" : ""}>Que cumplan todos</option><option value="any" ${sc.logic === "any" ? "selected" : ""}>Que cumplan alguno</option></select>` : ""}
        </div>
        <div class="az-tabs" role="tablist" aria-label="Grupos de columnas">
          ${SETS.map(([k, l]) => `<button type="button" role="tab" data-set="${k}" aria-selected="${sc.set === k}">${l}</button>`).join("")}
          <button type="button" class="az-add az-ec" id="azCols">${svg(IC.cols, 14)} Editar columnas</button>
        </div>
        <div id="azRes" class="az-res" aria-live="polite">${resHtml(sc, cols)}</div>
      </div>
    </div>`;
  }
  const digitsOf = (sym, r) => { const M = TM(), d = M && M.digits ? M.digits(sym) : null; return d != null && isFinite(d) ? d : r && r.d != null ? r.d : 2; };
  function sortedRows(sc) {
    const cols = RUN.cols, keyIdx = cols.findIndex(c => ck(c) === (sc.sort || {}).k), dir = (sc.sort || {}).d || -1, out = [];
    RUN.syms.forEach((s, i) => { const r = RUN.rows.get(s); if (r && !r.e && (RUN.filt ? r.ok : true)) out.push([s, r, i]); });
    const val = r => { if (keyIdx < 0) return null; const v = r.v ? r.v[keyIdx] : null; return cols[keyIdx].pat ? (v ? v[2] : null) : v; };
    if ((sc.sort || {}).k === "sym") out.sort((a, b) => dir * a[0].localeCompare(b[0]));
    else if (keyIdx >= 0) out.sort((a, b) => { const x = val(a[1]), y = val(b[1]); if (x == null && y == null) return a[2] - b[2]; if (x == null) return 1; if (y == null) return -1; return cols[keyIdx].pat ? x - y : dir * (x - y); });
    return out;
  }
  function resHtml(sc, cols) {
    cols = RUN.key ? RUN.cols : cols;
    const tot = RUN.total, done = Math.min(tot, RUN.done), bad = Array.from(RUN.rows.values()).filter(r => r.e).length;
    const rows = RUN.key ? sortedRows(sc) : [], wl = window.tkWatchList ? window.tkWatchList() : [];
    const M = TM();
    let st = "";
    if (RUN.err) st = `<div class="az-err" role="alert">${esc(RUN.err)} <button type="button" class="az-ib" data-retry>Reintentar</button></div>`;
    else if (RUN.busy) st = `<div class="az-st"><span>Analizando ${done} de ${tot} mercados…</span><span class="az-bar2" aria-hidden="true"><i style="width:${tot ? Math.round(done / tot * 100) : 0}%"></i></span></div>`;
    else if (RUN.at) st = `<div class="az-st"><span>${RUN.filt ? `<b>${rows.length}</b> de ${tot - bad} mercados cumplen ${RUN.filt > 1 ? (sc.logic === "any" ? "alguno de los filtros" : "los filtros") : "el filtro"}` : `<b>${rows.length}</b> mercados`}${bad ? ` · ${bad} sin datos` : ""} · ${new Date(RUN.at).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}</span></div>`;
    if (!tot && !RUN.busy) {
      const why = sc.src === "wl" ? "Tu lista de seguimiento está vacía: añade mercados desde el gráfico o elige otra lista." : sc.src === "own" ? "Aún no has elegido mercados." : sc.src === "fav" ? "Aún no tienes favoritos: márcalos con la estrella en el buscador de mercados." : sc.src === "mt5" ? "Conecta MT5 para ver aquí tus mercados." : M && !M.ready ? "Cargando la lista de mercados…" : "No hay mercados en esta lista.";
      return st + `<div class="xchart-empty">${esc(why)}${sc.src === "own" ? ` <button type="button" class="az-ib" data-own>Elegir mercados</button>` : ""}</div>`;
    }
    const arrow = c => { const k = c === "sym" ? "sym" : ck(c); return (sc.sort || {}).k === k ? svg((sc.sort.d || -1) > 0 ? IC.up : IC.dn, 12, 2) : ""; };
    const ariaSort = c => { const k = c === "sym" ? "sym" : ck(c); return (sc.sort || {}).k === k ? ((sc.sort.d || -1) > 0 ? "ascending" : "descending") : "none"; };
    const head = `<tr><th class="az-sym" aria-sort="${ariaSort("sym")}"><button type="button" data-sort="sym">Mercado ${arrow("sym")}</button></th>${cols.map((c, i) => `<th class="az-n" aria-sort="${ariaSort(c)}"><button type="button" data-sort="${i}" title="${esc(colText(c, sc.tf, false))}">${esc(colText(c, sc.tf, true))} ${arrow(c)}</button></th>`).join("")}</tr>`;
    const body = rows.map(([s, r]) => {
      const m = M && M.info ? M.info(s) : null, d = digitsOf(s, r), on = wl.includes(s);
      return `<tr data-sym="${esc(s)}" tabindex="0"><td class="az-sym"><span class="az-sc"><button type="button" class="az-star" data-star="${esc(s)}" aria-pressed="${on}" aria-label="${on ? "Quitar " + esc(s) + " de" : "Añadir " + esc(s) + " a"} tu lista de seguimiento" title="${on ? "En tu lista de seguimiento" : "Añadir a tu lista de seguimiento"}">${svg(IC.star, 15)}</button><span class="az-nm"><b>${esc(m && m.t ? m.t : s)}</b><small>${esc(m && m.n ? m.n : "")}</small></span></span></td>${cols.map((c, i) => {
        const u = unitOf(c), v = r.v ? r.v[i] : null, cls = colored(u) && typeof v === "number" ? (v > 0 ? " up" : v < 0 ? " dn" : "") : "";
        return `<td class="az-n${cls}${u === "pat" && v ? " az-p-" + ((PATN[v[0]] || [])[1] || "neu") : ""}">${esc(fmtVal(v, u, d))}</td>`;
      }).join("")}</tr>`;
    }).join("");
    const empty = !rows.length && !RUN.busy && RUN.at ? `<div class="xchart-empty">${RUN.filt ? "Ningún mercado cumple los filtros ahora mismo." : "No hay datos de estos mercados ahora mismo."}${RUN.filt ? ` <button type="button" class="az-ib" data-nofilt>Quitar los filtros</button>` : ""}</div>` : "";
    const note = `<div class="az-note small muted">Toca un mercado para abrirlo en el gráfico. Precios públicos (divisas, índices, materias primas y acciones de Dukascopy, cripto de Binance y futuros con 10 min de retraso); se actualizan cada minuto más o menos.</div>`;
    return st + (rows.length || RUN.busy ? `<div class="xtablewrap az-wrap"><table class="xtable az-t"><thead>${head}</thead><tbody>${body}</tbody></table></div>` : "") + empty + note;
  }
  let paintQ = 0;
  function paintRes(soon) {
    const go = () => { const el = $("#azRes"); if (!el) return; const sc = cur(), x = el.querySelector(".az-wrap"), sl = x ? x.scrollLeft : 0, f = document.activeElement && document.activeElement.closest && document.activeElement.closest("#azRes") ? (document.activeElement.dataset.sort || "") : null; el.innerHTML = resHtml(sc, colsOf(sc)); const y = el.querySelector(".az-wrap"); if (y) y.scrollLeft = sl; if (f != null && f !== "") { const b = el.querySelector(`[data-sort="${CSS.escape(f)}"]`); if (b) b.focus(); } };
    if (!soon) { cancelAnimationFrame(paintQ); go(); return; }
    cancelAnimationFrame(paintQ); paintQ = requestAnimationFrame(go);
  }

  /* ---------- abrir en el gráfico, lista de seguimiento ---------- */
  function openChart(sym) { const a = S.an || (S.an = {}); a.sym = sym; a.entry = ""; a.stop = ""; a.tp = ""; lsSet("tk-ansym", sym); location.hash = "#analizar"; }
  function toggleWatch(sym, btn) {
    const on = (window.tkWatchList ? window.tkWatchList() : []).includes(sym);
    if (on) { if (A.delWatch) A.delWatch(sym); toast(sym + " quitado de tu lista"); } else if (A.addWatch) A.addWatch(sym);
    if (btn) { btn.setAttribute("aria-pressed", String(!on)); btn.setAttribute("aria-label", (!on ? "Quitar " + sym + " de" : "Añadir " + sym + " a") + " tu lista de seguimiento"); }
    const sc = cur(); if (sc.src === "wl") { RUN.key = ""; schedule(400); }
  }

  /* ---------- CSV (mismo formato que el del gráfico: Excel en español o estándar) ---------- */
  function exportCsv() {
    const sc = cur(), cols = RUN.cols, rows = sortedRows(sc); if (!rows.length) { toast("No hay resultados que exportar"); return; }
    const es = (lsGet("tk-csvfmt", "es") || "es") !== "std", sep = es ? ";" : ",";
    const q = v => { const s = String(v == null ? "" : v); return /[";,\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const n = v => v == null || !isFinite(v) ? "" : es ? String(+v.toPrecision(12)).replace(".", ",") : String(+v.toPrecision(12));
    const M = TM(), head = ["Mercado", "Nombre"].concat(cols.map(c => colText(c, sc.tf, false)));
    const lines = [head.map(q).join(sep)].concat(rows.map(([s, r]) => { const m = M && M.info ? M.info(s) : null; return [q(s), q(m && m.n ? m.n : "")].concat(cols.map((c, i) => { const v = r.v ? r.v[i] : null; return c.pat ? q(fmtVal(v, "pat")) : n(v); })).join(sep); }));
    const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "tickstride-analizador-" + new Date().toISOString().slice(0, 10) + ".csv"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    toast("Exportados " + rows.length + " mercados");
  }

  /* ---------- ventanas ---------- */
  let MOD = null;
  function modal(html, label, onKey) {
    close();
    const w = document.createElement("div"); w.className = "az-modal"; w.innerHTML = `<div class="gx-dlg tvdlg az-dlg" role="dialog" aria-modal="true" aria-label="${esc(label)}">${html}</div>`;
    document.body.appendChild(w); const prev = document.activeElement;
    MOD = { w, prev, onKey };
    w.addEventListener("mousedown", e => { if (e.target === w) close(); });
    w.addEventListener("keydown", e => {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key === "Tab") { const f = Array.from(w.querySelectorAll("button,input,select,textarea")).filter(x => !x.disabled && x.offsetParent !== null); if (!f.length) return; if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } }
      if (onKey) onKey(e);
    });
    setTimeout(() => { const f = w.querySelector("[data-first]") || w.querySelector("select,input,button.tvd-ok"); if (f) f.focus(); }, 30);
    return w;
  }
  function close() { if (!MOD) return; const m = MOD; MOD = null; m.w.remove(); try { if (m.prev && m.prev.isConnected) m.prev.focus(); } catch (e) { /* nada */ } }
  const head = t => `<div class="tvd-h"><h2 class="tvd-t"><span>${esc(t)}</span></h2><button type="button" class="tvd-x" data-x aria-label="Cerrar">${svg(IC.x, 18)}</button></div>`;
  /* avisos dentro de la ventana (los de abajo de la pantalla quedarían tapados) */
  function say(w, t) { let m = w.querySelector(".az-msg"); if (!m) { m = document.createElement("div"); m.className = "az-msg"; m.setAttribute("role", "alert"); const f = w.querySelector(".tvd-f"); (f || w.firstElementChild).insertBefore(m, f ? f.firstChild : null); } m.textContent = t; }
  const ROW = (l, c) => `<div class="tvd-row"><span class="tvd-l">${l}</span><span class="tvd-c">${c}</span></div>`;

  /* el selector de un dato (columna o lado de un filtro): precio, cambio y rendimiento, patrón o cualquier indicador */
  function dataOpts(v, withNum) {
    const T = TI(), sp = T ? T.SPECS : {}, by = {};
    Object.values(sp).forEach(S0 => { if (NOPICK.has(S0.id) || S0.code) return; if (S0.noScale && !VIRT[S0.id] && !(S0.plots || []).length) return; (by[S0.cat] = by[S0.cat] || []).push(["ind:" + S0.id, S0.name + (S0.short && S0.short !== S0.name ? " (" + S0.short + ")" : "")]); });
    Object.entries(LEG).forEach(([k, L]) => { (by[L.cat] = by[L.cat] || []).push(["leg:" + k, L.n]); });
    const o = (k, l) => `<option value="${esc(k)}" ${k === v ? "selected" : ""}>${esc(l)}</option>`;
    return (withNum ? o("num", "Un número") : "") + `<optgroup label="Precio y volumen">${PRICE.map(([k, l]) => o("price:" + k, l)).join("")}</optgroup>`
      + FGROUPS.map(([g, ks]) => `<optgroup label="${esc(g)}">${ks.map(k => o("fld:" + k, FLD[k].t)).join("")}</optgroup>`).join("")
      + `<optgroup label="Patrones">${o("pat", "Patrón automático")}</optgroup>`
      + CATS.filter(c => by[c]).map(c => `<optgroup label="Indicadores · ${esc(c)}">${by[c].sort((a, b) => a[1].localeCompare(b[1], "es")).map(([k, l]) => o(k, l)).join("")}</optgroup>`).join("");
  }
  const kindOf = (c, a) => c && c.pat ? "pat" : !a ? "num" : a.k === "num" ? "num" : a.k === "price" ? "price:" + (a.f || "close") : a.k === "fld" ? "fld:" + a.f : a.lp ? "leg:" + a.n : "ind:" + a.n;
  /* q: { a, pat, tf }; pre: prefijo de los data-* para tener varios en la misma ventana; o.num: admite «Un número»; o.noTf: sin marco propio; o.noPat */
  function picker(q, pre, o) {
    o = o || {}; const a = q.a, k = kindOf(q, a);
    let h = ROW(o.label || "Dato", `<select class="xsel tvd-sel az-dsel" data-${pre}="k" ${o.first ? "data-first" : ""} aria-label="${esc(o.label || "Dato")}">${dataOpts(k, o.num).replace(o.noPat ? /<optgroup label="Patrones">.*?<\/optgroup>/ : /$^/, "")}</select>`);
    if (k === "num") h += ROW("Valor", `<input type="text" inputmode="decimal" class="tvd-num" style="width:140px" data-${pre}="v" value="${esc(nIn(a ? a.v : ""))}" aria-label="Valor">`);
    else if (k === "pat") {
      const p = q.pat || {};
      h += ROW("Tipo", `<select class="xsel tvd-sel" data-${pre}="pv">${Object.entries(PDIR).map(([x, l]) => `<option value="${x}" ${x === (p.pv || "any") ? "selected" : ""}>${l}</option>`).join("")}<optgroup label="Uno en concreto">${Object.entries(PATN).map(([x, l]) => `<option value="${x}" ${x === p.pv ? "selected" : ""}>${esc(l[0])}</option>`).join("")}</optgroup></select>`);
      h += ROW("Estado", `<select class="xsel tvd-sel" data-${pre}="ps"><option value="any" ${(p.ps || "any") === "any" ? "selected" : ""}>Formándose o roto</option><option value="f" ${p.ps === "f" ? "selected" : ""}>Formándose</option><option value="b" ${p.ps === "b" ? "selected" : ""}>Roto (o terminado)</option></select>`);
      h += ROW("En las últimas velas", `<input type="number" class="tvd-num" style="width:90px" min="0" max="200" data-${pre}="pn" value="${esc(p.pn || 0)}" aria-label="En las últimas velas (0: cualquiera)"><span class="tvd-note">0: cualquiera</span>`);
    } else if (k.startsWith("leg:")) {
      const L = LEG[a.n], lp = a.lp && a.lp.length ? a.lp : L.p, ks = L.keys(lp);
      if (ks.length > 1) h += ROW("Línea", `<select class="xsel tvd-sel" data-${pre}="p">${ks.map(([x, l]) => `<option value="${esc(x)}" ${x === a.p ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`);
      h += `<div class="tvd-sub">Entradas</div>` + lp.map((v, j) => ROW("Periodo " + (j + 1), `<input type="number" class="tvd-num" style="width:110px" min="1" max="1000" step="1" data-${pre}="lp${j}" value="${esc(v)}">`)).join("");
    } else if (k.startsWith("ind:")) {
      const S0 = TI() && TI().SPECS[a.n]; if (S0) {
        const I = inputsFull(S0, a.i), ps = plotsOf(a.n);
        if (ps.length > 1) h += ROW("Línea", `<select class="xsel tvd-sel" data-${pre}="p">${ps.map(([x, l]) => `<option value="${esc(x)}" ${x === a.p ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`);
        /* las entradas principales (las del primer grupo) a la vista; el resto, en «Más entradas» */
        let ins = "", more = "", seen = false, cut = false; const SRCS = [["close", "Cierre"], ["open", "Apertura"], ["high", "Máximo"], ["low", "Mínimo"], ["hl2", "(Máx + mín) / 2"], ["hlc3", "(Máx + mín + cierre) / 3"], ["ohlc4", "(A + M + m + C) / 4"], ["hlcc4", "(M + m + 2C) / 4"], ["volume", "Volumen"]];
        (S0.inputs || []).forEach(x => {
          if (x.g) { if (seen) cut = true; if (cut && !/marco/i.test(x.g)) more += `<div class="tvd-sub">${esc(x.g)}</div>`; return; }
          if (!x.id || x.id.startsWith("__")) return; seen = true; const v = I[x.id]; let r = "";
          if (x.t === "bool") r = ROW(`<label class="tvd-chk"><input type="checkbox" data-${pre}-in="${x.id}" ${v ? "checked" : ""}><span>${esc(x.l)}</span></label>`, "");
          else if (x.t === "src") { const vv = typeof v === "string" ? v : "close"; r = ROW(esc(x.l), `<select class="xsel tvd-sel" data-${pre}-in="${x.id}">${SRCS.map(([y, l]) => `<option value="${y}" ${y === vv ? "selected" : ""}>${l}</option>`).join("")}</select>`); }
          else if (x.t === "sel") r = ROW(esc(x.l), `<select class="xsel tvd-sel" data-${pre}-in="${x.id}">${(x.opts || []).map(([y, l]) => `<option value="${esc(y)}" ${String(y) === String(v) ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`);
          else if (x.t === "int" || x.t === "float") r = ROW(esc(x.l), `<input type="number" class="tvd-num" style="width:110px" data-${pre}-in="${x.id}" data-t="${x.t}" value="${esc(v)}" step="${x.step || (x.t === "int" ? 1 : "any")}"${x.min != null ? ` min="${x.min}"` : ""}${x.max != null ? ` max="${x.max}"` : ""}>`);
          if (cut) more += r; else ins += r;
        });
        h += ins;
        if (/data-/.test(more)) h += `<details class="az-ins"><summary>Más entradas</summary>${more}</details>`;
      }
    }
    if (!o.noTf && k !== "num") {
      if (k.startsWith("fld:") && FLD[k.slice(4)].d) h += ROW("Marco", `<span class="tvd-note">Velas diarias</span>`);
      else h += ROW("Marco", `<select class="xsel tvd-sel" data-${pre}="tf">${optsTf(q.tf || "", true)}</select>`);
    }
    return h;
  }
  /* lee el selector; devuelve { a } o { pat } con su marco */
  function readPicker(root, pre, keepI) {
    const g = n => root.querySelector(`[data-${pre}="${n}"]`), k = g("k").value, tfEl = g("tf"), tf = tfEl ? tfEl.value : "";
    if (k === "num") { const v = parseN(g("v") ? g("v").value : ""); return { a: { k: "num", v: isFinite(v) ? v : 0 } }; }
    if (k === "pat") return { pat: { pv: g("pv") ? g("pv").value : "any", ps: g("ps") ? g("ps").value : "any", pn: Math.max(0, Math.min(200, Math.round(+(g("pn") || {}).value || 0))) }, tf: tf || undefined };
    if (k.startsWith("price:")) return { a: { k: "price", f: k.slice(6) }, tf: tf || undefined };
    if (k.startsWith("fld:")) { const f = k.slice(4); return FLD[f].d ? { a: { k: "fld", f }, tf: "1d" } : { a: { k: "fld", f }, tf: tf || undefined }; }
    if (k.startsWith("leg:")) {
      const n = k.slice(4), L = LEG[n], lp = L.p.map((d0, j) => { const el = g("lp" + j); const v = el ? Math.round(+el.value) : d0; return v >= 1 && v <= 1000 ? v : d0; });
      const ks = L.keys(lp), pEl = g("p"); return { a: { k: "ind", n, lp, p: pEl && ks.some(x => x[0] === pEl.value) ? pEl.value : ks[0][0] }, tf: tf || undefined };
    }
    const n = k.slice(4), S0 = TI() && TI().SPECS[n], ps = plotsOf(n), pEl = g("p"), i = {};
    if (S0) root.querySelectorAll(`[data-${pre}-in]`).forEach(el => {
      const id = el.getAttribute(`data-${pre}-in`), x = (S0.inputs || []).find(y => y.id === id); if (!x) return;
      if (x.t === "bool") i[id] = el.checked; else if (x.t === "int" || x.t === "float") { let v = Number(el.value); if (!isFinite(v)) return; if (x.min != null) v = Math.max(x.min, v); if (x.max != null) v = Math.min(x.max, v); i[id] = x.t === "int" ? Math.round(v) : v; } else i[id] = el.value;
    });
    if (keepI && !Object.keys(i).length && keepI.i) Object.assign(i, keepI.i);
    const defs = S0 ? inputsFull(S0, {}) : {}; Object.keys(i).forEach(x => { if (i[x] === defs[x] && !(keepI && keepI.i && x in keepI.i)) delete i[x]; });
    return { a: { k: "ind", n, i, p: pEl && ps.some(x => x[0] === pEl.value) ? pEl.value : (ps[0] || [""])[0] }, tf: tf || undefined };
  }
  /* al cambiar el tipo de dato, el indicador nuevo empieza con su línea principal y sus entradas de siempre */
  function fresh(k) {
    if (k === "num") return { a: { k: "num", v: 0 } };
    if (k === "pat") return PAT();
    if (k.startsWith("price:")) return P(k.slice(6));
    if (k.startsWith("fld:")) return F(k.slice(4));
    if (k.startsWith("leg:")) { const n = k.slice(4); return { a: { k: "ind", n, lp: LEG[n].p.slice(), p: LEG[n].keys(LEG[n].p)[0][0] } }; }
    const n = k.slice(4), S0 = TI() && TI().SPECS[n], ps = plotsOf(n), pl = S0 && !VIRT[n] ? (S0.plots || []) : [];
    const main = pl.find(p => p.t === S0.short) || pl.find(p => !p.off && p.type !== "cross") || null; // la línea que da nombre al indicador (MACD, RSI…) o la primera
    return { a: { k: "ind", n, i: {}, p: main ? main.id : (ps[0] || [""])[0] } };
  }

  /* filtro: dato, condición y con qué se compara */
  function filterDlg(idx) {
    const sc = cur(), isNew = idx == null || !sc.filt[idx];
    let f = isNew ? { a: clone(rsi), op: "below", b: num(30) } : clone(sc.filt[idx]);
    const w = modal(`${head(isNew ? "Añadir filtro" : "Cambiar el filtro")}<div class="tvd-b" data-body></div><div class="tvd-f">${isNew ? "" : `<button type="button" class="tvd-cn" data-del>Quitar</button>`}<span class="tvd-sp"></span><button type="button" class="tvd-cn" data-x>Cancelar</button><button type="button" class="tvd-ok" data-ok>${isNew ? "Añadir" : "Aplicar"}</button></div>`, isNew ? "Añadir filtro" : "Cambiar el filtro");
    const body = w.querySelector("[data-body]");
    const paint = () => {
      const isPat = f.op === "pat", aQ = isPat ? { pat: f.pat, tf: f.tf } : { a: f.a, tf: f.tf };
      let h = picker(aQ, "fa", { first: true, label: "Dato" });
      if (!isPat) {
        h += ROW("Condición", `<select class="xsel tvd-sel" data-op>${OPS.map(([k, l]) => `<option value="${k}" ${k === f.op ? "selected" : ""}>${l}</option>`).join("")}</select>`);
        if (MOVE.has(f.op)) {
          h += ROW(PCT.has(f.op) ? "Cuánto (%)" : "Cuánto", `<input type="text" inputmode="decimal" class="tvd-num" style="width:120px" data-fb="v" value="${esc(nIn(f.b && f.b.k === "num" ? f.b.v : 1))}"><input type="hidden" data-fb="k" value="num">`);
          h += ROW("En", `<input type="number" class="tvd-num" style="width:90px" min="1" max="500" data-fn value="${esc(f.n || 1)}"> <span class="tvd-note">velas</span>`);
        } else {
          h += `<div class="tvd-sub">${CHAN.has(f.op) ? "Canal: entre" : "Con"}</div>` + picker({ a: f.b || num(0) }, "fb", { num: true, noTf: true, noPat: true, label: CHAN.has(f.op) ? "Límite 1" : "Comparar con" });
          if (CHAN.has(f.op)) h += picker({ a: f.b2 || num(0) }, "fc", { num: true, noTf: true, noPat: true, label: "Límite 2" });
        }
      }
      h += `<div class="tvd-note az-prev">${esc(fText(Object.assign({}, f), sc.tf))}</div>`;
      body.innerHTML = h;
    };
    const readAll = () => {
      const qa = readPicker(body, "fa", f.a);
      if (qa.pat) { f = { op: "pat", pat: qa.pat, tf: qa.tf }; return; }
      const opEl = body.querySelector("[data-op]"), op = opEl ? opEl.value : (f.op === "pat" ? "above" : f.op);
      const nf2 = { a: qa.a, op, tf: qa.tf };
      if (MOVE.has(op)) { const el = body.querySelector('[data-fb="v"]'), v = parseN(el ? el.value : "1"); nf2.b = num(isFinite(v) && v > 0 ? v : 1); const ne = body.querySelector("[data-fn]"); nf2.n = Math.max(1, Math.min(500, Math.round(+(ne ? ne.value : 1) || 1))); }
      else { const kEl = body.querySelector('[data-fb="k"]'); nf2.b = kEl && kEl.tagName === "SELECT" ? readPicker(body, "fb", f.b).a : num(0); if (CHAN.has(op)) nf2.b2 = body.querySelector('[data-fc="k"]') ? readPicker(body, "fc", f.b2).a : num(0); }
      f = nf2;
    };
    body.addEventListener("change", e => {
      const t = e.target;
      if (t.matches('[data-fa="k"]')) {
        const q = fresh(t.value), wasPat = f.op === "pat";
        if (q.pat) f = { op: "pat", pat: q.pat, tf: f.tf };
        else { if (!wasPat) readAll(); f.a = q.a; f.tf = q.tf; if (wasPat) { f.op = "below"; f.b = num(30); } }
        paint(); const s = body.querySelector('[data-fa="k"]'); if (s) s.focus(); return;
      }
      if (t.matches('[data-fb="k"]') || t.matches('[data-fc="k"]')) { const side = t.matches('[data-fb="k"]') ? "b" : "b2"; readAll(); f[side] = fresh(t.value).a; paint(); const s = body.querySelector(`[data-f${side === "b" ? "b" : "c"}="k"]`); if (s) s.focus(); return; }
      if (t.matches("[data-op]")) { readAll(); if (MOVE.has(f.op) && (!f.b || f.b.k !== "num")) f.b = num(1); paint(); const s = body.querySelector("[data-op]"); if (s) s.focus(); return; }
      if (t.tagName === "SELECT" || t.type === "checkbox") { readAll(); const prev = body.querySelector(".az-prev"); if (prev) prev.textContent = fText(f, sc.tf); }
    });
    body.addEventListener("input", () => { try { readAll(); const prev = body.querySelector(".az-prev"); if (prev) prev.textContent = fText(f, sc.tf); } catch (e) { /* a medio escribir */ } });
    paint();
    w.addEventListener("click", e => {
      const t = e.target.closest("button"); if (!t) return;
      if (t.hasAttribute("data-x")) { close(); return; }
      if (t.hasAttribute("data-del")) { sc.filt.splice(idx, 1); save(); close(); rerender(); return; }
      if (t.hasAttribute("data-ok")) {
        readAll();
        if (f.op !== "pat" && (!f.a || (f.b && f.b.k === "num" && !isFinite(f.b.v)))) { say(w, "Falta un valor."); return; }
        if (isNew) { if (sc.filt.length >= 10) { say(w, "Como mucho 10 filtros."); return; } sc.filt.push(f); } else sc.filt[idx] = f;
        save(); close(); rerender();
      }
    });
  }

  /* columnas: el grupo que ves, para ordenar, cambiar, quitar o añadir */
  function colsDlg(editAt) {
    const sc = cur(); let list = colsOf(sc).map(clone), mode = editAt != null ? "edit" : "list", at = editAt != null ? editAt : -1, q = null;
    const w = modal(`${head("Columnas")}<div class="tvd-b" data-body></div><div class="tvd-f" data-foot></div>`, "Columnas");
    const body = w.querySelector("[data-body]"), foot = w.querySelector("[data-foot]");
    const paint = () => {
      if (mode === "list") {
        body.innerHTML = `<div class="tvd-note">${sc.set === "mine" ? "Tus columnas." : "Si cambias las columnas de «" + esc(SETT[sc.set]) + "», se guardan en «Mis columnas»."} Hasta 30.</div>
          <ul class="az-cl" role="list">${list.map((c, i) => `<li class="az-ci"><span class="az-cn">${esc(colText(c, sc.tf, false))}</span><span class="az-cb">
            <button type="button" class="tvd-x" data-up="${i}" ${i ? "" : "disabled"} aria-label="Subir ${esc(colText(c, sc.tf, false))}">${svg(IC.up, 15)}</button><button type="button" class="tvd-x" data-dn="${i}" ${i < list.length - 1 ? "" : "disabled"} aria-label="Bajar ${esc(colText(c, sc.tf, false))}">${svg(IC.dn, 15)}</button>
            <button type="button" class="tvd-x" data-ed="${i}" aria-label="Cambiar ${esc(colText(c, sc.tf, false))}">${svg(IC.edit, 15)}</button><button type="button" class="tvd-x" data-rm="${i}" aria-label="Quitar ${esc(colText(c, sc.tf, false))}">${svg(IC.x, 15)}</button></span></li>`).join("")}</ul>
          <button type="button" class="az-add" data-add ${list.length >= 30 ? "disabled" : ""}>${svg(IC.plus, 14, 2)} Añadir columna</button>`;
        foot.innerHTML = `<button type="button" class="tvd-cn" data-reset>Volver a las de «${esc(SETT[sc.set === "mine" ? "res" : sc.set])}»</button><span class="tvd-sp"></span><button type="button" class="tvd-cn" data-x>Cancelar</button><button type="button" class="tvd-ok" data-ok>Aplicar</button>`;
      } else {
        body.innerHTML = picker(q, "cp", { first: true, label: "Columna" });
        foot.innerHTML = `<button type="button" class="tvd-cn" data-back>Volver</button><span class="tvd-sp"></span><button type="button" class="tvd-ok" data-keep>${at < 0 ? "Añadir columna" : "Guardar columna"}</button>`;
      }
    };
    const edit = i => { at = i; q = i < 0 ? IND("EMA", { len: 50 }, "ma") : clone(list[i]); mode = "edit"; paint(); };
    if (mode === "edit") { q = clone(list[at] || IND("EMA", { len: 50 }, "ma")); }
    body.addEventListener("change", e => { if (mode !== "edit") return; const t = e.target; if (t.matches('[data-cp="k"]')) { q = fresh(t.value); paint(); const s = body.querySelector('[data-cp="k"]'); if (s) s.focus(); } });
    w.addEventListener("click", e => {
      const t = e.target.closest("button"); if (!t || t.disabled) return;
      if (t.hasAttribute("data-x")) { close(); return; }
      if (t.dataset.up) { const i = +t.dataset.up; [list[i - 1], list[i]] = [list[i], list[i - 1]]; paint(); const b = body.querySelector(`[data-up="${i - 1}"]`) || body.querySelector(`[data-dn="${i - 1}"]`); if (b) b.focus(); return; }
      if (t.dataset.dn) { const i = +t.dataset.dn; [list[i + 1], list[i]] = [list[i], list[i + 1]]; paint(); const b = body.querySelector(`[data-dn="${i + 1}"]`) || body.querySelector(`[data-up="${i + 1}"]`); if (b) b.focus(); return; }
      if (t.dataset.rm) { list.splice(+t.dataset.rm, 1); paint(); const b = body.querySelector("[data-add]"); if (b) b.focus(); return; }
      if (t.dataset.ed) { edit(+t.dataset.ed); return; }
      if (t.hasAttribute("data-add")) { edit(-1); return; }
      if (t.hasAttribute("data-back")) { mode = "list"; paint(); return; }
      if (t.hasAttribute("data-keep")) { const c = readPicker(body, "cp", q && q.a); if (c.a && c.a.k === "num") return; if (at < 0) list.push(c); else list[at] = c; mode = "list"; paint(); return; }
      if (t.hasAttribute("data-reset")) { list = (SETS.find(s => s[0] === (sc.set === "mine" ? "res" : sc.set)) || SETS[0])[2](); paint(); return; }
      if (t.hasAttribute("data-ok")) {
        if (!list.length) { say(w, "Deja al menos una columna."); return; }
        const same = JSON.stringify(list.map(ck)) === JSON.stringify(colsOf(sc).map(ck));
        if (!same) { sc.mine = list.slice(0, 30); if (sc.set !== "mine") toast("Guardado en «Mis columnas»"); sc.set = "mine"; save(); }
        close(); rerender();
      }
    });
    paint();
  }

  /* mercados elegidos a mano: con el buscador de mercados (o escribiéndolos) */
  function ownDlg() {
    const sc = cur(); let list = (sc.own || []).slice();
    const w = modal(`${head("Elegir mercados")}<div class="tvd-b" data-body></div><div class="tvd-f"><button type="button" class="tvd-cn" data-find>${svg(IC.plus, 14, 2)} Buscar mercados</button><span class="tvd-sp"></span><button type="button" class="tvd-cn" data-x>Cancelar</button><button type="button" class="tvd-ok" data-ok>Aplicar</button></div>`, "Elegir mercados");
    const body = w.querySelector("[data-body]");
    const paint = () => { body.innerHTML = `<label class="tvd-l" for="azOwnT">Escribe los mercados separados por comas o espacios (hasta ${MAX_SYMS}).</label><textarea id="azOwnT" class="tvd-ta" data-first rows="6" placeholder="EURUSD, XAUUSD, NAS100, AAPL.US, BTCUSDT…">${esc(list.join(", "))}</textarea><div class="tvd-note">${list.length} mercados</div>`; };
    const read = () => { const t = body.querySelector("textarea"); list = Array.from(new Set(String(t ? t.value : "").toUpperCase().split(/[\s,;]+/).map(s => s.trim()).filter(s => /^[A-Z0-9._!\/-]{1,24}$/.test(s)))).slice(0, MAX_SYMS); };
    body.addEventListener("input", () => { read(); const n = body.querySelector(".tvd-note"); if (n) n.textContent = list.length + " mercados"; });
    w.addEventListener("click", e => {
      const t = e.target.closest("button"); if (!t) return;
      if (t.hasAttribute("data-x")) { close(); return; }
      if (t.hasAttribute("data-find")) { read(); const M = TM(); if (!M || !M.open) return; M.open({ mode: "add", addVerb: "añadir al análisis", added: list, onAdd: s => { if (!list.includes(s)) list.push(s); paint(); } }); return; }
      if (t.hasAttribute("data-ok")) { read(); sc.own = list; save(); close(); RUN.key = ""; rerender(); }
    });
    paint();
  }

  /* nombre de un análisis */
  function nameDlg(title, val, done) {
    const w = modal(`${head(title)}<div class="tvd-b"><label class="tvd-l" for="azNm">Nombre</label><input id="azNm" class="tvd-num" data-first maxlength="60" value="${esc(val || "")}" style="width:100%"></div><div class="tvd-f"><span class="tvd-sp"></span><button type="button" class="tvd-cn" data-x>Cancelar</button><button type="button" class="tvd-ok" data-ok>Guardar</button></div>`, title, e => { if (e.key === "Enter" && e.target.id === "azNm") { e.preventDefault(); ok(); } });
    const ok = () => { const v = (w.querySelector("#azNm").value || "").trim().slice(0, 60); if (!v) return; close(); done(v); };
    w.addEventListener("click", e => { const t = e.target.closest("button"); if (!t) return; if (t.hasAttribute("data-x")) close(); if (t.hasAttribute("data-ok")) ok(); });
  }

  /* menú «Mis análisis» */
  function mineMenu(btn) {
    const old = document.querySelector(".az-menu"); if (old) { old.remove(); btn.setAttribute("aria-expanded", "false"); return; }
    const s = store(), sc = cur(), m = document.createElement("div"); m.className = "az-menu"; m.setAttribute("role", "menu");
    m.innerHTML = `<div class="lbl">Tus análisis</div>${s.list.map(x => `<div class="az-mr"><button type="button" role="menuitemradio" aria-checked="${x.id === sc.id}" data-use="${esc(x.id)}">${esc(x.name)}</button>${s.list.length > 1 ? `<button type="button" class="az-mx" data-drop="${esc(x.id)}" aria-label="Borrar «${esc(x.name)}»" title="Borrar">${svg(IC.x, 13, 2)}</button>` : ""}</div>`).join("")}
      <button type="button" role="menuitem" data-new>${svg(IC.plus, 14, 2)} Nuevo análisis</button><button type="button" role="menuitem" data-ren>Cambiar el nombre…</button><button type="button" role="menuitem" data-dup>Guardar una copia…</button>
      <div class="lbl">Para empezar</div>${PRESETS.map((p, i) => `<button type="button" role="menuitem" data-pre="${i}">${esc(p[0])}</button>`).join("")}`;
    btn.parentElement.appendChild(m); btn.setAttribute("aria-expanded", "true");
    const shut = () => { m.remove(); btn.setAttribute("aria-expanded", "false"); document.removeEventListener("pointerdown", out, true); };
    const out = e => { if (!m.contains(e.target) && e.target !== btn && !btn.contains(e.target)) shut(); };
    setTimeout(() => document.addEventListener("pointerdown", out, true), 0);
    m.addEventListener("keydown", e => { if (e.key === "Escape") { shut(); btn.focus(); } if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); const b = Array.from(m.querySelectorAll("button")), i = b.indexOf(document.activeElement); (b[(i + (e.key === "ArrowDown" ? 1 : b.length - 1)) % b.length] || b[0]).focus(); } });
    m.addEventListener("click", e => {
      const t = e.target.closest("button"); if (!t) return;
      if (t.dataset.use) { s.cur = t.dataset.use; save(); shut(); RUN.key = ""; rerender(); return; }
      if (t.dataset.drop) { const x = s.list.find(y => y.id === t.dataset.drop); shut(); if (!x) return; s.list = s.list.filter(y => y.id !== x.id); if (s.cur === x.id) s.cur = s.list[0].id; save(); RUN.key = ""; rerender(); toast("Análisis «" + x.name + "» borrado"); return; }
      if (t.hasAttribute("data-new")) { shut(); nameDlg("Nuevo análisis", "Mi análisis " + (s.list.length + 1), v => { const x = blank(v, { src: sc.src, own: (sc.own || []).slice(), tf: sc.tf }); s.list.push(x); s.cur = x.id; save(); RUN.key = ""; rerender(); }); return; }
      if (t.hasAttribute("data-ren")) { shut(); nameDlg("Cambiar el nombre", sc.name, v => { sc.name = v; save(); rerender(); }); return; }
      if (t.hasAttribute("data-dup")) { shut(); nameDlg("Guardar una copia", sc.name + " (copia)", v => { const x = Object.assign(clone(sc), { id: newId(), name: v }); s.list.push(x); s.cur = x.id; save(); rerender(); toast("Copia guardada"); }); return; }
      if (t.dataset.pre) { const p = PRESETS[+t.dataset.pre]; shut(); if (s.list.length >= 50) { toast("Como mucho 50 análisis: borra alguno"); return; } const x = blank(p[0], Object.assign({ src: sc.src, own: (sc.own || []).slice(), tf: sc.tf, mode: sc.mode }, clone(p[1]))); s.list.push(x); s.cur = x.id; save(); RUN.key = ""; rerender(); }
    });
    const f = m.querySelector('[aria-checked="true"]') || m.querySelector("button"); if (f) f.focus();
  }

  /* ---------- eventos de la página ---------- */
  let onMk = false;
  function bind() {
    const sc = cur(), root = document.querySelector(".az"); if (!root) return;
    const M = TM();
    if (M && A.marketsCloud) A.marketsCloud();
    if (M && !onMk && M.on) { onMk = true; M.on(() => { if (!location.hash.startsWith("#analizador")) return; const s = $("#azSrc"); if (s && !s.matches(":focus")) s.innerHTML = srcOpts(cur()); if (keyOf(cur()) !== RUN.key && !RUN.busy) schedule(300); }); }
    pull();
    const set = (k, v, focus) => { sc[k] = v; save(); RUN.key = ""; rerender(focus); };
    $("#azSrc").onchange = e => { set("src", e.target.value, "#azSrc"); if (e.target.value === "own" && !(cur().own || []).length) setTimeout(ownDlg, 50); };
    $("#azTf").onchange = e => set("tf", e.target.value, "#azTf");
    $("#azMode").onchange = e => set("mode", e.target.value, "#azMode");
    $("#azAuto").onchange = e => { sc.auto = e.target.checked; save(); if (sc.auto) run(true); else clearTimeout(autoT); };
    const lg = $("#azLogic"); if (lg) lg.onchange = e => set("logic", e.target.value, "#azLogic");
    $("#azRun").onclick = () => { RUN.key = ""; run(true); };
    $("#azCsv").onclick = exportCsv;
    $("#azFAdd").onclick = () => filterDlg(null);
    $("#azCols").onclick = () => colsDlg();
    $("#azMine").onclick = e => mineMenu(e.currentTarget);
    const own = $("#azOwn"); if (own) own.onclick = ownDlg;
    $$("[data-fed]").forEach(b => b.onclick = () => filterDlg(+b.dataset.fed));
    $$("[data-fdel]").forEach(b => b.onclick = () => { sc.filt.splice(+b.dataset.fdel, 1); save(); rerender("#azFAdd"); });
    $$("[data-set]").forEach(b => b.onclick = () => { if (sc.set === b.dataset.set) return; sc.set = b.dataset.set; save(); rerender(`[data-set="${b.dataset.set}"]`); });
    const tl = root.querySelector(".az-tabs"); tl.addEventListener("keydown", e => { if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return; const b = Array.from(tl.querySelectorAll("[data-set]")), i = b.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); const n = b[(i + (e.key === "ArrowRight" ? 1 : b.length - 1)) % b.length]; n.focus(); n.click(); });
    const res = $("#azRes");
    res.addEventListener("click", e => {
      const t = e.target.closest("button,tr[data-sym]"); if (!t) return;
      if (t.dataset.sort != null && t.tagName === "BUTTON") {
        const c = t.dataset.sort === "sym" ? "sym" : ck(RUN.cols[+t.dataset.sort]); if (!c) return;
        const s0 = cur(); s0.sort = s0.sort && s0.sort.k === c ? { k: c, d: -(s0.sort.d || -1) } : { k: c, d: c === "sym" ? 1 : -1 }; save(false); clearTimeout(cloudT); cloudT = setTimeout(() => save(), 1500); paintRes(); return;
      }
      if (t.dataset.star) { e.stopPropagation(); toggleWatch(t.dataset.star, t); return; }
      if (t.hasAttribute("data-retry")) { RUN.key = ""; run(true); return; }
      if (t.hasAttribute("data-nofilt")) { cur().filt = []; save(); rerender(); return; }
      if (t.hasAttribute("data-own")) { ownDlg(); return; }
      if (t.dataset.sym) openChart(t.dataset.sym);
    });
    res.addEventListener("keydown", e => {
      const tr = e.target.closest && e.target.closest("tr[data-sym]"); if (!tr || e.target !== tr) return;
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openChart(tr.dataset.sym); }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); const n = e.key === "ArrowDown" ? tr.nextElementSibling : tr.previousElementSibling; if (n) n.focus(); }
    });
    if (keyOf(sc) !== RUN.key) schedule(60); else if (!RUN.busy) paintRes();
  }

  V.analizador = { view, bind };
  window.TkScan = { run: () => run(true), state: () => RUN, cur, fText, colText, symsOf };
})();
