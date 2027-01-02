/* Tickora · gráfico propio (KLineChart 10, Apache 2.0)
   Interfaz de trabajo al estilo de las plataformas profesionales: barra superior, herramientas de dibujo por grupos,
   barra flotante para el dibujo elegido, ventana de indicadores, ajustes de colores, captura y modo «volver atrás» con simuladas.
   Iconos y diseño propios de Tickora. */
(function () {
  "use strict";
  const KC = window.klinecharts;
  /* el texto de un dibujo es parte del dibujo (como en TradingView): pulsarlo lo elige y arrastrarlo lo mueve.
     La librería no deja pulsar figuras con ignoreEvent: en los dibujos (grupo «draw») se les quita a los textos. */
  if (KC && !KC.__tkTxClick) { const RO = KC.registerOverlay.bind(KC); KC.__tkTxClick = true;
    KC.registerOverlay = t => { if (t && typeof t.createPointFigures === "function") { const f0 = t.createPointFigures; t = Object.assign({}, t, { createPointFigures: function (p) { const r = f0.call(this, p && p.overlay && p.overlay.groupId === "draw" ? txtVis(p) : p); try { const o = p && p.overlay; if (o && o.groupId === "draw" && r) [].concat(r).forEach(g => { if (g && g.ignoreEvent === true && (g.type === "text" || g.type === "tkRotText")) g.ignoreEvent = false; }); } catch (e) { /* tal cual */ } return r; } }); } return RO(t); }; }
  if (!KC) { window.TkChart = null; return; }
  /* ---------- con el dedo (móvil y tableta), como en TradingView (13-dic) ----------
     1) La librería solo da por tocado un dibujo si el toque cae a 2 px de su línea: con el dedo casi nunca se acierta y
        había que pulsar varias veces. Con el dedo vale hasta TKFAT px alrededor (con el ratón, igual que antes).
     2) Si el dedo se mueve más de 5 px al tocar (lo normal), la librería no lo cuenta como toque: no se ponía el punto
        del dibujo, no se quitaba la selección… Los movimientos pequeños del principio no le llegan (TKSLOP). */
  const TKFAT = 10, TKSLOP = 12;
  if (!KC.__tkFat) { KC.__tkFat = true;
    let fatPx = 0;
    const on = e => { fatPx = e.pointerType === "touch" ? TKFAT : e.pointerType === "pen" ? 6 : 0; };
    window.addEventListener("pointerdown", on, true);
    window.addEventListener("pointermove", e => { if (e.pointerType === "mouse" && fatPx) fatPx = 0; }, { capture: true, passive: true });
    const RAD = [], DIR = []; for (let r = 2; r <= TKFAT; r += 2) RAD.push(r); for (let k = 0; k < 8; k++) DIR.push([Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)]);
    const fat = C => { const P = C && C.prototype; if (!P || P.__tkFat || typeof P.checkEventOnImp !== "function") return; const f0 = P.checkEventOnImp; P.__tkFat = true;
      P.checkEventOnImp = function (c, a, s) {
        if (f0.call(this, c, a, s)) return true; if (!fatPx || !c) return false;
        for (const r of RAD) { if (r > fatPx) break; for (const [dx, dy] of DIR) if (f0.call(this, Object.assign({}, c, { x: c.x + r * dx, y: c.y + r * dy }), a, s)) return true; }
        return false;
      }; };
    try { (KC.getSupportedFigures ? KC.getSupportedFigures() : ["line", "circle", "arc", "rect", "polygon", "text", "path"]).forEach(n => fat(KC.getFigureClass(n))); } catch (e) { /* tal cual */ }
    const RF = KC.registerFigure.bind(KC); KC.registerFigure = f => { const r = RF(f); try { fat(KC.getFigureClass(f.name)); } catch (e) { /* tal cual */ } return r; };
    let slop = null;
    window.addEventListener("touchstart", e => { slop = e.touches.length === 1 && e.target.closest && e.target.closest(".gx-chart") ? { x: e.touches[0].clientX, y: e.touches[0].clientY, id: e.touches[0].identifier, out: false } : null; }, { capture: true, passive: true });
    window.addEventListener("touchmove", e => {
      if (!slop || slop.out) return; const t = e.touches.length === 1 ? e.touches[0] : null;
      if (!t || t.identifier !== slop.id) { slop.out = true; return; }
      if (Math.abs(t.clientX - slop.x) + Math.abs(t.clientY - slop.y) < TKSLOP) e.stopPropagation(); else slop.out = true;
    }, { capture: true, passive: true });
    const end = () => { slop = null; }; window.addEventListener("touchend", end, true); window.addEventListener("touchcancel", end, true);
  }

  const NUMF = "Inter, system-ui, -apple-system, sans-serif";
  const TFS = [["1m", "1 minuto", { type: "minute", span: 1 }], ["3m", "3 minutos", { type: "minute", span: 3 }], ["5m", "5 minutos", { type: "minute", span: 5 }], ["15m", "15 minutos", { type: "minute", span: 15 }],
    ["30m", "30 minutos", { type: "minute", span: 30 }], ["45m", "45 minutos", { type: "minute", span: 45 }], ["1h", "1 hora", { type: "hour", span: 1 }], ["2h", "2 horas", { type: "hour", span: 2 }], ["4h", "4 horas", { type: "hour", span: 4 }],
    ["1d", "1 día", { type: "day", span: 1 }], ["1w", "1 semana", { type: "week", span: 1 }]];
  const TZLIST = [["auto", "La de tu dispositivo"], ["UTC", "UTC"], ["Europe/London", "Londres"], ["Europe/Lisbon", "Lisboa"], ["Europe/Madrid", "Madrid"], ["Europe/Berlin", "Fráncfort"], ["Europe/Zurich", "Zúrich"], ["Europe/Athens", "Atenas"], ["Europe/Istanbul", "Estambul"], ["Europe/Moscow", "Moscú"], ["Asia/Dubai", "Dubái"], ["Asia/Kolkata", "Bombay"], ["Asia/Singapore", "Singapur"], ["Asia/Hong_Kong", "Hong Kong"], ["Asia/Shanghai", "Shanghái"], ["Asia/Tokyo", "Tokio"], ["Australia/Sydney", "Sídney"], ["Pacific/Auckland", "Auckland"], ["America/Sao_Paulo", "São Paulo"], ["America/Argentina/Buenos_Aires", "Buenos Aires"], ["America/Santiago", "Santiago de Chile"], ["America/Caracas", "Caracas"], ["America/Bogota", "Bogotá"], ["America/Lima", "Lima"], ["America/New_York", "Nueva York"], ["America/Toronto", "Toronto"], ["America/Mexico_City", "Ciudad de México"], ["America/Chicago", "Chicago"], ["America/Denver", "Denver"], ["America/Los_Angeles", "Los Ángeles"]];
  const TF_SHORT = { "1m": "1m", "3m": "3m", "5m": "5m", "15m": "15m", "30m": "30m", "45m": "45m", "1h": "1h", "2h": "2h", "4h": "4h", "1d": "1D", "1w": "1S" };
  const TF_MS = { "1m": 6e4, "3m": 18e4, "5m": 3e5, "15m": 9e5, "30m": 18e5, "45m": 27e5, "1h": 36e5, "2h": 72e5, "4h": 144e5, "1d": 864e5, "1w": 6048e5 };
  /* marcos que se construyen juntando velas de uno menor (si la fuente no los da tal cual) */
  const DERIV = { "3m": ["1m", 3], "45m": ["15m", 3], "2h": ["1h", 2] };
  const bucketOf = (ts, ms) => { const d = Math.floor(ts / 864e5) * 864e5; return d + Math.floor((ts - d) / ms) * ms; };
  const monthOf = ts => { const d = new Date(ts); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1); };
  const weekOf = ts => { const d = Math.floor(ts / 864e5) * 864e5; return d - ((new Date(d).getUTCDay() + 6) % 7) * 864e5; }; // lunes, en UTC
  /* Marcos como en TradingView: de tiempo (segundos, minutos, horas, días, semanas y meses), de ticks («100T»: una vela
     cada 100 operaciones) y de rangos («100R»: una vela cada vez que el precio recorre 100 veces su paso mínimo).
     Los de ticks y rangos no tienen hora fija: sus velas salen de los ticks (precio público y Binance). */
  const tfParts = k => { const m = String(k).match(/^(\d+)(s|m|h|d|w|M|T|R)$/); return m ? { n: +m[1], u: m[2] } : null; };
  const tfKind = k => { const p = tfParts(k); return p && p.u === "T" ? "tick" : p && p.u === "R" ? "range" : "time"; };
  const isTR = k => tfKind(k) !== "time", isSec = k => /^\d+s$/.test(k);
  const MON0 = 4 * 864e5; // lunes 5 de enero de 1970: las semanas de 2, 3… semanas cuentan desde ahí
  function barKey(ts, tf) {
    const p = tfParts(tf);
    if (tf === "1w") return weekOf(ts);
    if (p && p.u === "w") { const w = weekOf(ts); return MON0 + Math.floor((w - MON0) / 6048e5 / p.n) * p.n * 6048e5; }
    if (p && p.u === "M") { const d = new Date(ts), m = d.getUTCFullYear() * 12 + d.getUTCMonth(), k = m - (m % p.n); return Date.UTC(Math.floor(k / 12), k % 12, 1); }
    if (p && p.u === "d" && p.n > 1) { const d0 = Math.floor(ts / 864e5) * 864e5; if (p.n >= 7) return Math.floor(d0 / 864e5 / p.n) * p.n * 864e5; const w = weekOf(ts); return w + Math.floor(Math.round((d0 - w) / 864e5) / p.n) * p.n * 864e5; } // 2 días: lunes-martes, miércoles-jueves, viernes
    return bucketOf(ts, TF_MS[tf] || 6e4);
  }
  /* orden del menú: ticks, luego de menor a mayor tiempo, y rangos al final */
  const tfRank = k => { const p = tfParts(k), n = p ? p.n : 0; return tfKind(k) === "tick" ? -1e9 + n : tfKind(k) === "range" ? 1e15 + n : TF_MS[k] || 0; };
  /* marcos a tu medida (7 min, 54 min, 3 h, 15 s, 2 días, 3 meses, 100 ticks, 50 rangos…) */
  function addTf(k) {
    if (TF_MS[k]) return true;
    if (k === "1M") { TFS.push(["1M", "1 mes", { type: "month", span: 1 }]); TF_SHORT["1M"] = "1M"; TF_MS["1M"] = 30 * 864e5; DERIV["1M"] = ["1d", 31]; return true; }
    const p = tfParts(k); if (!p || !(p.n >= 1)) return false; const n = p.n;
    if (p.u === "m" || p.u === "h") {
      const mins = p.u === "h" ? n * 60 : n; if (!(mins >= 2 && mins <= 1440)) return false;
      const base = [["1h", 60], ["15m", 15], ["5m", 5], ["1m", 1]].find(([, b]) => mins % b === 0 && mins / b <= 24 && mins > b) || ["1m", 1];
      TFS.push([k, p.u === "h" ? n + " horas" : n + " minutos", p.u === "h" ? { type: "hour", span: n } : { type: "minute", span: n }]);
      TF_SHORT[k] = p.u === "h" ? n + "h" : n + "m"; TF_MS[k] = mins * 6e4; DERIV[k] = [base[0], mins / base[1]];
    } else if (p.u === "s") {
      if (n > 59) return false;
      TFS.push([k, n === 1 ? "1 segundo" : n + " segundos", { type: "second", span: n }]); TF_SHORT[k] = n + "s"; TF_MS[k] = n * 1e3; if (n > 1) DERIV[k] = ["1s", n];
    } else if (p.u === "d") {
      if (n < 2 || n > 365) return false;
      TFS.push([k, n + " días", { type: "day", span: n }]); TF_SHORT[k] = n + "D"; TF_MS[k] = n * 864e5; DERIV[k] = ["1d", n];
    } else if (p.u === "w") {
      if (n < 2 || n > 52) return false;
      TFS.push([k, n + " semanas", { type: "week", span: n }]); TF_SHORT[k] = n + "S"; TF_MS[k] = n * 6048e5; DERIV[k] = ["1w", n];
    } else if (p.u === "M") {
      if (n < 2 || n > 12) return false;
      TFS.push([k, n === 12 ? "12 meses" : n + " meses", { type: "month", span: n }]); TF_SHORT[k] = n + "M"; TF_MS[k] = n * 30 * 864e5; DERIV[k] = ["1d", 31 * n];
    } else if (p.u === "T") {
      if (n > 100000) return false;
      TFS.push([k, n === 1 ? "1 tick" : n.toLocaleString("es-ES") + " ticks", { type: "second", span: 1 }]); TF_SHORT[k] = n + "T"; TF_MS[k] = 1000;
    } else if (p.u === "R") {
      if (n > 1000000) return false;
      TFS.push([k, n === 1 ? "1 rango" : n.toLocaleString("es-ES") + " rangos", { type: "second", span: 1 }]); TF_SHORT[k] = n + "R"; TF_MS[k] = 1000;
    } else return false;
    TFS.sort((a, b) => tfRank(a[0]) - tfRank(b[0])); return true;
  }
  /* los de siempre de TradingView (los tuyos se añaden desde el menú de marcos) */
  const TF_STD = ["1T", "10T", "100T", "1000T", "1s", "5s", "10s", "15s", "30s", "3M", "6M", "12M", "10R", "100R", "1000R"];
  /* cada vela en su sitio: ordenadas, sin repetidas y con la hora de su marco (la fuente pública añadía al final un
     punto con la hora exacta de ahora, y el gráfico lo pintaba como otra vela cada 15 segundos) */
  function tidyBars(list, tf, flat) { // flat === false: no tocar la apertura de velas de un solo precio (Dukascopy abre en su primer tick)
    if (isTR(tf)) return list.filter(b => b && isFinite(b.open) && isFinite(b.close)).sort((a, b) => a.timestamp - b.timestamp);
    const ms = TF_MS[tf] || 0, intra = ms && ms < 864e5, out = [];
    list.filter(b => b && isFinite(b.open) && isFinite(b.high) && isFinite(b.low) && isFinite(b.close)).sort((a, b) => a.timestamp - b.timestamp).forEach(b0 => {
      const b = Object.assign({}, b0); if (intra) b.timestamp = bucketOf(b.timestamp, ms);
      const l = out[out.length - 1];
      if (l && (b.timestamp === l.timestamp || (!intra && ms && b.timestamp - l.timestamp < ms * 0.9))) { l.high = Math.max(l.high, b.high); l.low = Math.min(l.low, b.low); l.close = b.close; l.volume = Math.max(l.volume || 0, b.volume || 0); }
      else out.push(b);
    });
    out.forEach((b, i) => { // máximo y mínimo siempre abarcan apertura y cierre; vela sin forma (un solo precio) abre donde cerró la anterior
      const p = out[i - 1];
      if (flat !== false && p && b.high === b.low && b.open === b.close && (!intra || b.timestamp - p.timestamp <= ms * 3)) b.open = p.close;
      b.high = Math.max(b.high, b.open, b.close); b.low = Math.min(b.low, b.open, b.close);
    });
    return out;
  }
  function aggBars(list, tf) {
    const out = []; let cur = null;
    for (const b of list) {
      const k = barKey(b.timestamp, tf);
      if (!cur || cur.timestamp !== k) { cur = { timestamp: k, open: b.open, high: b.high, low: b.low, close: b.close, volume: b.volume || 0 }; out.push(cur); }
      else { cur.high = Math.max(cur.high, b.high); cur.low = Math.min(cur.low, b.low); cur.close = b.close; cur.volume += b.volume || 0; }
    }
    return out;
  }
  function wd(p) { // como withDerived, pero la etiqueta, el retraso y el historial siguen vivos (son getters)
    const w = withDerived(p); if (w === p || !p) return w;
    ["label", "delayed", "deep", "live", "fast"].forEach(k => { const d = Object.getOwnPropertyDescriptor(p, k); if (d && d.get) Object.defineProperty(w, k, { get: () => p[k], enumerable: true, configurable: true }); });
    return w;
  }
  function withDerived(p) {
    if (!p || p.__der) return p;
    const native = p.native || [], seed = {}, nat = tf => native.includes(tf) || !!(p.nativeFn && p.nativeFn(tf));
    return Object.assign({}, p, {
      __der: true,
      async bars(sym, tf, to) {
        const d = DERIV[tf]; if (!d || nat(tf)) return p.bars(sym, tf, to);
        const r = await p.bars(sym, d[0], to), need = Math.min(350 * d[1], 9000);
        for (let g = 0; r.more && r.bars.length && r.bars.length < need && g < Math.min(d[1] - 1, 12); g++) { // más velas pequeñas para que salgan suficientes grandes
          const o = await p.bars(sym, d[0], r.bars[0].timestamp), older = o.bars.filter(b => b.timestamp < r.bars[0].timestamp);
          if (!older.length) { r.more = false; break; } r.bars = older.concat(r.bars); r.more = o.more;
        }
        if (!to) seed[sym + "|" + tf] = r.bars.slice(-d[1] * 2);
        let out = aggBars(r.bars, tf); if (r.more && out.length > 1) out = out.slice(1); // la primera puede venir a medias
        return Object.assign({}, r, { bars: out, more: r.more });
      },
      subscribe(sym, tf, cb) {
        const d = DERIV[tf]; if (!d || nat(tf)) return p.subscribe(sym, tf, cb);
        const base = new Map(); (seed[sym + "|" + tf] || []).forEach(b => base.set(b.timestamp, b));
        return p.subscribe(sym, d[0], b => {
          const bk = t => barKey(t, tf);
          base.set(b.timestamp, Object.assign({}, b)); const k = bk(b.timestamp);
          for (const t of Array.from(base.keys())) if (bk(t) < k) base.delete(t);
          const parts = Array.from(base.values()).filter(x => bk(x.timestamp) === k).sort((x, y) => x.timestamp - y.timestamp);
          const a = aggBars(parts, tf)[0]; if (a) cb(a);
        });
      }
    });
  }
  const CRYPTO = /^(BTC|ETH|SOL|XRP|BNB|ADA|DOGE|LTC|AVAX|DOT|LINK|TRX|TON|MATIC|SHIB)/;
  const PALETTE = ["#2443c7", "#14213a", "#0e9aa7", "#2f8f67", "#e0a33a", "#d9822b", "#c2412f", "#d6336c", "#7b4fd6", "#8a93a8"];
  let CUR_TF = "5m", CUR_DIGITS = 5;

  const LAST_SES = {}; // última herramienta de cada grupo de la barra lateral, solo hasta recargar
  try { localStorage.removeItem("tk-lasttool"); } catch (e) { /* sin almacenamiento */ }
  const ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } }
  };  addTf("1M"); TF_STD.forEach(addTf); ls.get("tk-tfcustom", []).forEach(addTf);

  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nf = (v, d) => Number(v).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });
  const fmtR = r => (r > 0 ? "+" : r < 0 ? "−" : "") + nf(Math.abs(r), 1) + " R";
  /* par de Binance: BTCUSD de siempre → BTCUSDT; cualquier par en USDT tal cual; las acciones (AAPL.US…) nunca son cripto */
  const binSym = s => { if (window.TkMarkets) return TkMarkets.binSym(s); const raw = String(s).toUpperCase().trim(); if (/\.[A-Z]{2}$/.test(raw) || /!$/.test(raw)) return null; const c = raw.replace(/[^A-Z0-9]/g, ""); if (/^[A-Z0-9]{2,15}(USDT|USDC|FDUSD)$/.test(c)) return c; const m = c.replace(/[0-9]/g, "").match(CRYPTO); return m ? m[1] + "USDT" : null; };
  const guessDigits = s => { const k = window.TkMarkets && TkMarkets.digits(s); if (k != null) return k; const c = String(s).toUpperCase(); if (/\.[A-Z]{2}$/.test(c)) return /\.JP$/.test(c) ? 0 : 2; if (binSym(c)) return /^(XRP|ADA|DOGE|TRX|SHIB|MATIC)/.test(c) ? 4 : 2; if (/JPY/.test(c)) return 3; if (/XAU|GOLD/.test(c)) return 2; if (/XAG|SILVER|OIL|WTI|BRENT/.test(c)) return 3; if (/^[A-Z]{6}/.test(c) && !/(NAS|US|GER|UK|SPA|FRA|JPN|DE|SPX|DJ)\d/.test(c)) return 5; return 1; };
  const alpha = (hex, a) => { if (!hex || hex[0] !== "#") return hex; let h = hex.slice(1); if (h.length === 3) h = h.split("").map(c => c + c).join(""); const n = parseInt(h, 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
  const dur = ms => { const m = Math.round(Math.abs(ms) / 6e4); if (m < 60) return m + " min"; const h = Math.floor(m / 60), r = m % 60; if (h < 48) return h + " h" + (r ? " " + r + " min" : ""); return Math.round(h / 24) + " días"; };

  KC.registerLocale("es-ES", { time: "Hora: ", open: "Ap: ", high: "Máx: ", low: "Mín: ", close: "Cierre: ", volume: "Vol: ", change: "Cambio: ", turnover: "Importe: ", second: "s", minute: "min", hour: "h", day: "D", week: "S", month: "M", year: "A" });

  /* ---------- colores ---------- */
  let DARK = false, BGC = null; // BGC: color de fondo real del gráfico (para el texto «en la línea»)
  const CFG_DEF = { up: null, down: null, bg: null, grid: true, type: "candle_solid",
    prevClose: false, glide: false, body: true, border: true, bUp: null, bDown: null, wick: true, wUp: null, wDown: null, prec: "auto",
    lgSym: true, lgSrc: true, lgOhlc: true, lgChg: true, lgInd: true, lgIv: true, lgNews: true,
    pos: "right", lastLbl: true, lastLine: true, lastStyle: "dashed", cd: true, hl: true, axSize: null, axCol: null, tz: "auto",
    bgMode: "solid", bg2: null, gridV: true, gridH: true, gridCol: null, gridStyle: "dashed", crossCol: null, crossStyle: "dashed", sepCol: null,
    wm: false, inv: false, scale: "normal", wmOp: 8, mTop: 20, mBot: 10, mRight: 8, showPos: true, showAlerts: true, showNews: true,
    lgLogo: true, lgTitle: "ticker", lgMkt: true, lgVol: false, lgDay: false, lgBg: false, lgBgOp: 70, lgIp: true,
    qoShow: true, quick: false, snd: false, sndVol: 60, onlyRej: false, execMk: true, execLbl: false,
    plusBtn: true, prevDay: "off", prevDayCol: null, xDow: true, xDate: "dmy", xH12: false, keepLeft: false, zoomOut: false,
    gridColV: null, gridColH: null, gridStyleV: null, gridStyleH: null, axLine: null, axLineOn: false, navBtns: "off", landFull: true,
    ethBg: true, ethCol: null, sessBreak: false, sessCol: null, sessStyle: "dashed", alertCol: null, alertActive: true, alertAutoHide: true, newsWarn: 0,
    rkMode: "atr", rkAtr: 14, rkBox: null, rkPct: 1, kgMode: "atr", kgAtr: 14, kgRev: null, kgPct: 1, pfMode: "atr", pfAtr: 14, pfBox: null, pfPct: 1, pfRev: 3, pfSrc: "close", lbN: 3,
    fpMode: "bs", fpRows: 0, fpImb: 300, fpPoc: true, fpSum: true,
    /* Mi plan en el gráfico (9-dic-2026): tu horario y las noticias por impacto, con su zona de no operar; viene puesto y cada uno lo cambia o lo quita */
    /* el horario va en una franja fina encima del eje de tiempo; sobre las velas solo si se pide (plOver) */
    plOn: true, plCol: null, plLbl: true, plOver: false, plBg: true, plBgCol: null, plBgOp: 6, plLines: true, plStyle: "dashed",
    /* noticias (Marcos): bajo en verde, medio en naranja y alto en rojo; la zona transparente (ajustable), sin línea fuerte,
       sobre las velas y en la franja: se puede poner en un sitio, en los dos o en ninguno */
    nwOn: true, nwHigh: true, nwMed: true, nwLow: false, nwColH: "#e5484d", nwColM: "#f2994a", nwColL: "#30a46c",
    nwChart: true, nwStrip: true, nwZone: true, nwBefore: 15, nwAfter: 15, nwMine: true, nwLine: false, nwOp: 14, nwV: 2 };
  /* la primera versión (9-dic, 1 h publicada) guardaba otros valores por defecto: se pasan a los nuevos una vez */
  const NW_KEYS = ["plOn", "plCol", "plLbl", "plOver", "plBg", "plBgCol", "plBgOp", "plLines", "plStyle", "nwOn", "nwHigh", "nwMed", "nwLow", "nwColH", "nwColM", "nwColL", "nwChart", "nwStrip", "nwZone", "nwBefore", "nwAfter", "nwMine", "nwLine", "nwOp"];
  // 10 dic: los botones −, +, ←, → y restablecer del gráfico se quitan (casi nadie los usaba); quien quiera, los vuelve a poner en Ajustes
  const uiMig = (C, sv) => { if (!sv || (sv.uiV || 0) >= 1) return; C.navBtns = "off"; C.axLineOn = false; C.uiV = 1; };
  const nwMig = (C, sv) => { if (!sv || (sv.nwV || 0) >= 2) return; NW_KEYS.forEach(k => { C[k] = CFG_DEF[k]; }); C.nwV = 2; if (sv.showNews === false) C.nwOn = false; };
  let CFG = Object.assign({}, CFG_DEF, ls.get("tk-cfg", {}));
  uiMig(CFG, ls.get("tk-cfg", {}) || {});
  nwMig(CFG, ls.get("tk-cfg", {}) || {}); // quien había quitado las noticias del gráfico no las vuelve a ver de golpe
  if (CFG.grid === false) { CFG.gridV = false; CFG.gridH = false; CFG.grid = true; } // antes había un interruptor general de la cuadrícula
  /* ¿el fondo del gráfico es oscuro? Con un fondo propio (Ajustes › Fondo y cuadrícula) manda ese color y no el tema de Tickora,
     así el texto de las escalas, la cruz, los dibujos y la leyenda se leen bien con cualquier fondo */
  const lumOf = c => { const m = /^#([0-9a-f]{6})$/i.exec(c || ""); if (!m) return null; const v = parseInt(m[1], 16); return 0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255); };
  let PX = null; // la hoja en blanco pinta con estas mismas herramientas, pero con sus colores (hoja-dib.js)
  function CDK() { if (PX) return PX.dark; const a = lumOf(CFG.bg); if (a == null) return DARK; const b = CFG.bgMode === "grad" ? lumOf(CFG.bg2 || (DARK ? "#1d2333" : "#e9edf6")) : null; return (b == null ? a : (a + b) / 2) < 140; }
  function pal() { const p = pal0(); return PX ? Object.assign(p, PX.pal) : p; }
  function pal0() {
    return CDK() ? { tinta: "#e9edf6", suave: "#8f9ab3", linea: "#232f4a", borde: "#33405f", card: "#141d33", cob: "#7b93ff", cobA: "rgba(123,147,255,.16)", stopA: "rgba(233,237,246,.10)", rot: "#fbe27a" }
      : { tinta: "#14213a", suave: "#556079", linea: "#e9edf3", borde: "#c9d1de", card: "#ffffff", cob: "#2443c7", cobA: "rgba(36,67,199,.12)", stopA: "rgba(20,33,58,.10)", rot: "#fbe27a" };
  }
  const upC = () => CFG.up || pal().cob, downC = () => CFG.down || (CDK() ? "#c6cee0" : "#14213a");
  /* tipos de gráfico propios: los de línea se dibujan con un indicador sobre el precio; Heikin Ashi, Renko y ruptura de líneas transforman las velas */
  const DRAWN = ["line", "linemk", "step", "base", "cols", "hl", "hlc", "vcandle", "kagi", "pnf", "footprint"], XFORM = ["ha", "renko", "lbreak", "kagi", "pnf"];
  const TRADE_HOOKS = new Set(); // huella de volumen: cada operación de Binance (mercado, hora, precio, cantidad, ¿agresor vendedor?)
  const NOTIME = ["renko", "lbreak", "kagi", "pnf"]; // sin tiempo fijo: se rehacen con las velas de debajo
  const haList = (list, prev) => { const out = []; let p = prev || null; for (const b of list) { const c = (b.open + b.high + b.low + b.close) / 4, o = p ? (p.open + p.close) / 2 : (b.open + b.close) / 2; p = { timestamp: b.timestamp, open: o, high: Math.max(b.high, o, c), low: Math.min(b.low, o, c), close: c, volume: b.volume }; out.push(p); } return out; };
  function boxOf(list, len) { const n = Math.min(Math.max(2, +len || 14), list.length - 1); if (n < 2) return null; let a = 0; for (let i = list.length - n; i < list.length; i++) { const c = list[i], pc = list[i - 1].close; a += Math.max(c.high - c.low, Math.abs(c.high - pc), Math.abs(c.low - pc)); } return a / n; }
  /* tamaño de la caja (Renko, punto y figura) o de la vuelta (Kagi), como en TradingView: ATR de N velas, fijo o un % del precio */
  function boxSize(list, mode, atrN, fixed, pct) {
    if (mode === "fixed" && +fixed > 0) return +fixed;
    if (mode === "pct" && +pct > 0 && list.length) return list[list.length - 1].close * +pct / 100;
    return boxOf(list, atrN);
  }
  /* la caja del tipo que se ve, calculada una vez al cargar: en vivo no cambia (como en TradingView), si no las cajas
     de antes se moverían con cada vela */
  const typeBox = list => CFG.type === "renko" ? boxSize(list, CFG.rkMode, CFG.rkAtr, CFG.rkBox, CFG.rkPct) : CFG.type === "kagi" ? boxSize(list, CFG.kgMode, CFG.kgAtr, CFG.kgRev, CFG.kgPct) : CFG.type === "pnf" ? boxSize(list, CFG.pfMode, CFG.pfAtr, CFG.pfBox, CFG.pfPct) : null;
  function renkoList(list, bx) {
    const box = bx || boxSize(list, CFG.rkMode, CFG.rkAtr, CFG.rkBox, CFG.rkPct); if (!box || !list.length) return list; const out = []; let top = list[0].close, bot = top - box, t = 0;
    for (const b of list) { let k = 0;
      while (b.close >= top + box) { out.push({ timestamp: Math.max(b.timestamp + k++, t + 1), open: top, high: top + box, low: top, close: top + box, volume: 0 }); t = out[out.length - 1].timestamp; bot = top; top += box; }
      while (b.close <= bot - box) { out.push({ timestamp: Math.max(b.timestamp + k++, t + 1), open: bot, high: bot, low: bot - box, close: bot - box, volume: 0 }); t = out[out.length - 1].timestamp; top = bot; bot -= box; } }
    return out.length ? out : list.slice(-1);
  }
  function lbreakList(list, n) {
    n = n || 3; if (!list.length) return list; const out = [{ timestamp: list[0].timestamp, open: list[0].open, high: Math.max(list[0].open, list[0].close), low: Math.min(list[0].open, list[0].close), close: list[0].close, volume: 0 }];
    for (const b of list.slice(1)) { const last = out[out.length - 1], up = last.close >= last.open, recent = out.slice(-n), hi = Math.max(...recent.map(x => Math.max(x.open, x.close))), lo = Math.min(...recent.map(x => Math.min(x.open, x.close)));
      if (b.close > (up ? last.close : hi)) out.push({ timestamp: b.timestamp, open: up ? last.close : last.open, high: b.close, low: up ? last.close : last.open, close: b.close, volume: 0 });
      else if (b.close < (up ? lo : last.close)) out.push({ timestamp: b.timestamp, open: up ? last.open : last.close, high: up ? last.open : last.close, low: b.close, close: b.close, volume: 0 }); }
    return out;
  }
  /* Kagi: una línea sigue mientras el precio va a su favor y da la vuelta cuando retrocede la cantidad elegida.
     Se hace gruesa (yang) al superar el hombro anterior y fina (yin) al perforar la cintura anterior; _kg guarda el grosor
     al empezar (s0), al acabar (s1) y el precio donde cambia (x). */
  function kagiList(list, bx) {
    const rev = bx || boxSize(list, CFG.kgMode, CFG.kgAtr, CFG.kgRev, CFG.kgPct); if (!rev || list.length < 2) return list;
    const L = []; let ln = null, t = 0;
    for (const b of list) {
      const pr = b.close;
      if (!ln) { ln = { timestamp: b.timestamp, open: pr, close: pr, dir: 0, volume: b.volume || 0 }; t = b.timestamp; continue; }
      ln.volume += b.volume || 0;
      if (!ln.dir) { if (Math.abs(pr - ln.open) >= rev) { ln.dir = pr > ln.open ? 1 : -1; ln.close = pr; } continue; }
      if (ln.dir > 0 ? pr > ln.close : pr < ln.close) { ln.close = pr; continue; }
      if (Math.abs(pr - ln.close) >= rev) { L.push(ln); t = Math.max(b.timestamp, t + 1); ln = { timestamp: t, open: ln.close, close: pr, dir: -ln.dir, volume: 0 }; }
    }
    if (ln) L.push(ln);
    let yang = L.length && L[0].dir >= 0, sh = null, wa = null;
    return L.map(l => {
      const s0 = yang; let x = null;
      if (l.dir > 0 && sh != null && !yang && l.close > sh) { yang = true; x = sh; }
      if (l.dir < 0 && wa != null && yang && l.close < wa) { yang = false; x = wa; }
      if (l.dir > 0) sh = l.close; else if (l.dir < 0) wa = l.close;
      return { timestamp: l.timestamp, open: l.open, close: l.close, high: Math.max(l.open, l.close), low: Math.min(l.open, l.close), volume: l.volume, _kg: { s0, s1: yang, x } };
    });
  }
  /* Punto y figura: columnas de X (sube) y de O (baja) en cajas de un tamaño; una columna nueva necesita «vuelta» cajas
     en contra (3 por defecto). Fuente: el cierre o el máximo y el mínimo. _pf: X u O y el tamaño de la caja. */
  function pnfList(list, bx) {
    const box = bx || boxSize(list, CFG.pfMode, CFG.pfAtr, CFG.pfBox, CFG.pfPct), rev = Math.max(1, Math.round(+CFG.pfRev || 3)), hl = CFG.pfSrc === "hl";
    if (!box || list.length < 2) return list;
    const ix = v => Math.floor(v / box + 1e-9), C = []; let c = null, t = 0;
    for (const b of list) {
      const hi = ix(hl ? b.high : b.close), lo = ix(hl ? b.low : b.close);
      if (!c) { c = { d: 0, a: ix(b.close), b: ix(b.close), t: b.timestamp, v: b.volume || 0 }; t = b.timestamp; continue; }
      c.v += b.volume || 0;
      if (c.d === 0) { if (hi > c.b) { c.d = 1; c.b = hi; } else if (lo < c.a) { c.d = -1; c.a = lo; } continue; }
      if (c.d > 0) { if (hi > c.b) c.b = hi; else if (lo <= c.b - rev) { C.push(c); t = Math.max(b.timestamp, t + 1); c = { d: -1, a: lo, b: c.b - 1, t, v: 0 }; } }
      else { if (lo < c.a) c.a = lo; else if (hi >= c.a + rev) { C.push(c); t = Math.max(b.timestamp, t + 1); c = { d: 1, a: c.a + 1, b: hi, t, v: 0 }; } }
    }
    if (c) C.push(c);
    return C.map(k => { const lo = k.a * box, hi = (k.b + 1) * box, up = k.d >= 0; return { timestamp: k.t, open: up ? lo : hi, close: up ? hi : lo, high: hi, low: lo, volume: k.v, _pf: { x: up, box } }; });
  }
  const xform = (list, bx) => CFG.type === "ha" ? haList(list) : CFG.type === "renko" ? renkoList(list, bx) : CFG.type === "lbreak" ? lbreakList(list, Math.max(2, Math.min(10, Math.round(+CFG.lbN || 3)))) : CFG.type === "kagi" ? kagiList(list, bx) : CFG.type === "pnf" ? pnfList(list, bx) : list;
  KC.registerIndicator({
    name: "TKTYPE", shortName: "", series: "price", calcParams: [], figures: [], calc: l => l.map(() => ({})),
    draw: ({ ctx, chart, indicator, xAxis, yAxis, bounding }) => {
      const t = (indicator.extendData || {}).t, list = chart.getDataList(), vr = chart.getVisibleRange(); if (!t || !list.length) return true;
      const p = pal(), up = upC(), down = downC(), bs = chart.getBarSpace(), from = Math.max(0, vr.from - 1), to = Math.min(list.length, vr.to + 1);
      const X = i => xAxis.convertToPixel(i), Y = v => yAxis.convertToPixel(v);
      ctx.save(); ctx.setLineDash([]); ctx.lineWidth = 1.6; ctx.lineJoin = "round";
      if (t === "line" || t === "linemk" || t === "step") { ctx.strokeStyle = p.cob; ctx.beginPath(); for (let i = from; i < to; i++) { const x = X(i), y = Y(list[i].close); if (i === from) ctx.moveTo(x, y); else if (t === "step") { ctx.lineTo(x, Y(list[i - 1].close)); ctx.lineTo(x, y); } else ctx.lineTo(x, y); } ctx.stroke();
        if (t === "linemk" && bs.bar > 3) { ctx.fillStyle = p.cob; for (let i = from; i < to; i++) { ctx.beginPath(); ctx.arc(X(i), Y(list[i].close), Math.min(3, bs.bar / 3), 0, Math.PI * 2); ctx.fill(); } } }
      if (t === "base") { const bv = list[Math.max(0, from)].close, by = Y(bv); ctx.setLineDash([3, 4]); ctx.strokeStyle = p.suave; ctx.beginPath(); ctx.moveTo(0, by); ctx.lineTo(bounding.width, by); ctx.stroke(); ctx.setLineDash([]);
        for (let i = Math.max(from, 1); i < to; i++) { const a = list[i - 1].close, b = list[i].close; ctx.strokeStyle = (a + b) / 2 >= bv ? up : down; ctx.beginPath(); ctx.moveTo(X(i - 1), Y(a)); ctx.lineTo(X(i), Y(b)); ctx.stroke(); } }
      if (t === "cols") { const w = Math.max(1, bs.bar * .8), by = bounding.height; for (let i = from; i < to; i++) { const k = list[i], y = Y(k.close); ctx.fillStyle = alpha(k.close >= (list[i - 1] || k).close ? up : down, .75); ctx.fillRect(X(i) - w / 2, y, w, by - y); } }
      if (t === "hl") { const w = Math.max(1, bs.bar * .7); for (let i = from; i < to; i++) { const k = list[i], y1 = Y(k.high), y2 = Y(k.low); ctx.fillStyle = alpha(k.close >= k.open ? up : down, .85); ctx.fillRect(X(i) - w / 2, y1, w, Math.max(1, y2 - y1)); } }
      if (t === "hlc") { // área HLC: máximos y mínimos con relleno hasta el cierre
        const path = f => { ctx.beginPath(); for (let i = from; i < to; i++) { const x = X(i), y = Y(f(list[i])); if (i === from) ctx.moveTo(x, y); else ctx.lineTo(x, y); } };
        const band = (fa, fb, col) => { ctx.beginPath(); for (let i = from; i < to; i++) { const x = X(i), y = Y(fa(list[i])); if (i === from) ctx.moveTo(x, y); else ctx.lineTo(x, y); } for (let i = to - 1; i >= from; i--) ctx.lineTo(X(i), Y(fb(list[i]))); ctx.closePath(); ctx.fillStyle = alpha(col, .16); ctx.fill(); };
        band(k => k.high, k => k.close, up); band(k => k.close, k => k.low, down);
        ctx.lineWidth = 1.2; ctx.strokeStyle = up; path(k => k.high); ctx.stroke(); ctx.strokeStyle = down; path(k => k.low); ctx.stroke(); ctx.lineWidth = 1.6; ctx.strokeStyle = p.tinta; path(k => k.close); ctx.stroke(); }
      if (t === "vcandle") { // velas de volumen: el ancho de cada vela según su volumen frente al mayor de lo que se ve
        let mx = 0; for (let i = from; i < to; i++) mx = Math.max(mx, list[i].volume || 0);
        for (let i = from; i < to; i++) { const k = list[i], col = k.close >= k.open ? up : down, f = mx > 0 ? Math.max(.12, Math.min(1, (k.volume || 0) / mx)) : .8, w = Math.max(1, bs.bar * .92 * f), x = X(i), yo = Y(k.open), yc = Y(k.close);
          ctx.fillStyle = col; ctx.fillRect(Math.round(x) - .5, Y(k.high), 1, Math.max(1, Y(k.low) - Y(k.high))); ctx.fillRect(x - w / 2, Math.min(yo, yc), w, Math.max(1, Math.abs(yc - yo))); } }
      if (t === "kagi") { // líneas gruesas (yang, color alcista) y finas (yin, color bajista), unidas por un tramo horizontal
        const seg = (yang, x1, y1, x2, y2) => { ctx.strokeStyle = yang ? up : down; ctx.lineWidth = yang ? 3 : 1.3; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
        ctx.lineCap = "square";
        for (let i = from; i < to; i++) { const k = list[i], g = k._kg; if (!g) continue; const x = X(i), yo = Y(k.open), yc = Y(k.close);
          if (i > 0) seg(g.s0, X(i - 1), yo, x, yo);
          if (g.x != null) { const yx = Y(g.x); seg(g.s0, x, yo, x, yx); seg(g.s1, x, yx, x, yc); } else seg(g.s0, x, yo, x, yc); } }
      if (t === "pnf") { // cajas con X (sube) u O (baja); muy alejado, una raya por columna
        for (let i = from; i < to; i++) { const k = list[i], g = k._pf; if (!g) continue; const x = X(i), col = g.x ? up : down, n = Math.max(1, Math.round((k.high - k.low) / g.box)), ch = Math.abs(Y(k.low + g.box) - Y(k.low)), w = Math.min(bs.bar * .8, ch * 1.1);
          ctx.strokeStyle = col; ctx.lineWidth = 1.4;
          if (w < 4 || ch < 3) { ctx.beginPath(); ctx.moveTo(x, Y(k.high)); ctx.lineTo(x, Y(k.low)); ctx.stroke(); continue; }
          for (let j = 0; j < n; j++) { const yb = Y(k.low + j * g.box), yt = Y(k.low + (j + 1) * g.box), cy = (yb + yt) / 2, r = Math.min(w, Math.abs(yb - yt)) * .38;
            ctx.beginPath(); if (g.x) { ctx.moveTo(x - r, cy - r); ctx.lineTo(x + r, cy + r); ctx.moveTo(x + r, cy - r); ctx.lineTo(x - r, cy + r); } else ctx.arc(x, cy, r, 0, Math.PI * 2); ctx.stroke(); } } }
      if (t === "footprint") { // huella de volumen: compras y ventas por nivel dentro de cada vela (los datos, en fp; ver fpLoad)
        const F = chart.__tkfp, step = F && F.step, mode = CFG.fpMode || "bs", imb = Math.max(1.01, (+CFG.fpImb || 300) / 100), bw = Math.max(3, bs.bar), half = bw / 2;
        const ref = list[Math.max(0, to - 1)] || list[list.length - 1], rowH = step ? Math.abs(Y(ref.close) - Y(ref.close + step)) : 0;
        const cell = (d, r) => d.m.get(r) || [0, 0];
        let mx = 0;
        if (step) for (let i = from; i < to; i++) { const d = F.bars.get(list[i].timestamp); if (!d) continue; for (let r = d.lo; r <= d.hi; r++) { const [b, sl] = cell(d, r); mx = Math.max(mx, mode === "delta" ? Math.abs(b - sl) : mode === "vol" ? b + sl : Math.max(b, sl)); } }
        const txt = bw >= 56 && rowH >= 9, fs = Math.max(8, Math.min(12, Math.floor(rowH) - 1)), mono = w => `${w} ${fs}px "JetBrains Mono", ui-monospace, monospace`;
        const fmtV = v => { v = Math.abs(v); return v >= 1e6 ? (v / 1e6).toFixed(1) + "M" : v >= 1e4 ? Math.round(v / 1e3) + "K" : v >= 1e3 ? (v / 1e3).toFixed(1) + "K" : v >= 100 ? String(Math.round(v)) : v >= 10 ? String(+v.toFixed(1)) : v >= 1 ? String(+v.toFixed(2)) : v > 0 ? String(+v.toPrecision(2)) : "0"; };
        for (let i = from; i < to; i++) {
          const k = list[i], x = X(i), d = step && F.bars.get(k.timestamp), col = k.close >= k.open ? up : down, xc = x - half + 1.5, yo = Y(k.open), yc = Y(k.close);
          ctx.fillStyle = col; ctx.fillRect(Math.round(xc) - .5, Y(k.high), 1, Math.max(1, Y(k.low) - Y(k.high))); ctx.fillRect(xc - 1.5, Math.min(yo, yc), 3, Math.max(1, Math.abs(yc - yo))); // la vela, fina, a la izquierda
          if (!d) continue;
          const x0 = x - half + 5, w = Math.max(2, bw - 6), cx = x0 + w / 2;
          let poc = d.lo, pv = -1, tb = 0, ts = 0; for (let r = d.lo; r <= d.hi; r++) { const [b, sl] = cell(d, r); tb += b; ts += sl; if (b + sl > pv) { pv = b + sl; poc = r; } }
          for (let r = d.lo; r <= d.hi; r++) {
            const [b, sl] = cell(d, r); if (!b && !sl) continue;
            const yt = Y((r + 1) * step), yb = Y(r * step), top = Math.min(yt, yb), h = Math.max(1, Math.abs(yb - yt) - (rowH > 4 ? 1 : 0)), dl = b - sl;
            if (txt) {
              const a = mx ? Math.min(1, (mode === "vol" ? b + sl : mode === "delta" ? Math.abs(dl) : Math.max(b, sl)) / mx) : 0;
              ctx.fillStyle = alpha(mode === "vol" ? p.cob : dl >= 0 ? up : down, .07 + a * .33); ctx.fillRect(x0, top, w, h);
              ctx.textBaseline = "middle"; const ym = top + h / 2;
              if (mode === "bs") {
                const bel = cell(d, r - 1)[1], abv = cell(d, r + 1)[0], bi = b > 0 && bel > 0 && b >= imb * bel, si = sl > 0 && abv > 0 && sl >= imb * abv;
                ctx.textAlign = "right"; ctx.font = mono(si ? 700 : 500); ctx.fillStyle = si ? down : p.tinta; ctx.fillText(fmtV(sl), cx - 3, ym);
                ctx.textAlign = "left"; ctx.font = mono(bi ? 700 : 500); ctx.fillStyle = bi ? up : p.tinta; ctx.fillText(fmtV(b), cx + 3, ym);
              } else { ctx.textAlign = "center"; ctx.font = mono(500); ctx.fillStyle = p.tinta; ctx.fillText(mode === "delta" ? (dl > 0 ? "+" : dl < 0 ? "−" : "") + fmtV(dl) : fmtV(b + sl), cx, ym); }
            } else if (mode === "bs") { const ls = mx ? (w / 2) * sl / mx : 0, lb = mx ? (w / 2) * b / mx : 0; ctx.fillStyle = alpha(down, .7); ctx.fillRect(cx - ls, top, ls, h); ctx.fillStyle = alpha(up, .7); ctx.fillRect(cx, top, lb, h); }
            else { const v = mode === "delta" ? dl : b + sl, l = mx ? w * Math.abs(v) / mx : 0; ctx.fillStyle = alpha(mode === "vol" ? p.cob : v >= 0 ? up : down, .7); ctx.fillRect(x0, top, l, h); }
          }
          if (CFG.fpPoc !== false && pv > 0 && rowH >= 3) { const yt = Y((poc + 1) * step), yb = Y(poc * step); ctx.strokeStyle = p.tinta; ctx.lineWidth = 1; ctx.strokeRect(x0 + .5, Math.min(yt, yb) + .5, Math.max(1, w - 1), Math.max(1, Math.abs(yb - yt) - 1)); }
          if (CFG.fpSum !== false && bw >= 40) { const dl = tb - ts, yl = Y(Math.min(k.low, d.lo * step)) + 5; ctx.font = "500 10px Inter, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "top"; ctx.fillStyle = dl >= 0 ? up : down; ctx.fillText((dl > 0 ? "+" : dl < 0 ? "−" : "") + fmtV(dl), cx, yl); ctx.fillStyle = p.suave; ctx.fillText(fmtV(tb + ts), cx, yl + 12); }
        }
        if (F && F.note) { ctx.font = "500 11px Inter, system-ui, sans-serif"; ctx.fillStyle = p.suave; ctx.textAlign = "left"; ctx.textBaseline = "bottom"; ctx.fillText(F.note, 10, bounding.height - 8); }
      }
      ctx.restore(); return true;
    }
  });
  function styles() {
    const p = pal(), up = upC(), down = downC();
    const axOn = CFG.axLineOn === true; // como TradingView: sin línea entre el gráfico y las escalas, para que parezca más grande
    const axis = { axisLine: { show: axOn, color: CFG.axLine || p.borde }, tickLine: { show: axOn, color: CFG.axLine || p.borde }, tickText: { color: CFG.axCol || p.suave, family: NUMF, size: +CFG.axSize || (matchMedia("(max-width: 760px)").matches ? 9.5 : 11) } };
    const T0 = "rgba(0,0,0,0)", dashOf = k => k === "solid" ? { style: "solid" } : { style: "dashed", dashedValue: k === "dotted" ? [1, 3] : [4, 4] };
    const bUp = CFG.body !== false ? up : T0, bDn = CFG.body !== false ? down : T0;
    const brUp = CFG.border !== false ? (CFG.bUp || up) : bUp, brDn = CFG.border !== false ? (CFG.bDown || down) : bDn;
    const wkUp = CFG.wick !== false ? (CFG.wUp || up) : T0, wkDn = CFG.wick !== false ? (CFG.wDown || down) : T0;
    const ctext = { color: CDK() ? "#0e1526" : "#ffffff", backgroundColor: p.tinta, borderColor: p.tinta, family: NUMF, size: 11 };
    return {
      grid: { show: CFG.gridV !== false || CFG.gridH !== false, horizontal: Object.assign({ show: CFG.gridH !== false, color: CFG.gridColH || CFG.gridCol || p.linea, size: 1 }, dashOf(CFG.gridStyleH || CFG.gridStyle || "dashed")), vertical: Object.assign({ show: CFG.gridV !== false, color: CFG.gridColV || CFG.gridCol || p.linea, size: 1 }, dashOf(CFG.gridStyleV || CFG.gridStyle || "dashed")) },
      candle: {
        type: DRAWN.includes(CFG.type) || XFORM.includes(CFG.type) ? "candle_solid" : CFG.type,
        bar: DRAWN.includes(CFG.type) ? { upColor: "rgba(0,0,0,0)", downColor: "rgba(0,0,0,0)", noChangeColor: "rgba(0,0,0,0)", upBorderColor: "rgba(0,0,0,0)", downBorderColor: "rgba(0,0,0,0)", noChangeBorderColor: "rgba(0,0,0,0)", upWickColor: "rgba(0,0,0,0)", downWickColor: "rgba(0,0,0,0)", noChangeWickColor: "rgba(0,0,0,0)" } : { compareRule: CFG.prevClose ? "previous_close" : "current_open", upColor: bUp, downColor: bDn, noChangeColor: CFG.body !== false ? p.suave : T0, upBorderColor: brUp, downBorderColor: brDn, noChangeBorderColor: p.suave, upWickColor: wkUp, downWickColor: wkDn, noChangeWickColor: CFG.wick !== false ? p.suave : T0 },
        area: { lineColor: p.cob, backgroundColor: [{ offset: 0, color: alpha(p.cob.length === 7 ? p.cob : "#2443c7", .02) }, { offset: 1, color: alpha(p.cob.length === 7 ? p.cob : "#2443c7", .22) }] },
        priceMark: { high: { show: CFG.hl !== false, color: p.suave, textFamily: NUMF }, low: { show: CFG.hl !== false, color: p.suave, textFamily: NUMF }, last: { show: CFG.lastLbl !== false || CFG.lastLine !== false, compareRule: CFG.prevClose ? "previous_close" : "current_open", upColor: CFG.lastColMode === "fixed" && CFG.lastCol ? CFG.lastCol : up, downColor: CFG.lastColMode === "fixed" && CFG.lastCol ? CFG.lastCol : down, noChangeColor: CFG.lastColMode === "fixed" && CFG.lastCol ? CFG.lastCol : p.suave, line: Object.assign({ show: CFG.lastLine !== false, size: 1 }, dashOf(CFG.lastStyle || "dashed")), text: { show: CFG.lastLbl !== false, family: NUMF, size: 11, color: CFG.lastColMode === "fixed" && CFG.lastCol && (lumOf(CFG.lastCol) || 0) > 165 ? "#14213a" : "#ffffff" } } },
        tooltip: { showRule: window.TkChartLegend ? "none" : "always", text: { color: p.suave, family: NUMF, size: 11 } }
      },
      indicator: { tooltip: { showRule: window.TkChartLegend ? "none" : "always", text: { color: p.suave, family: NUMF, size: 11 } }, lastValueMark: { show: CFG.indLbl !== false, text: { show: CFG.indLbl !== false, family: NUMF, size: 11, paddingLeft: 4, paddingRight: 4, paddingTop: 3, paddingBottom: 3, borderRadius: 2 } }, lines: IND_COLORS().map(c => ({ color: c, size: 1.5, style: "solid", smooth: false, dashedValue: [2, 2] })) },
      // la franja de tu horario y las noticias va debajo de las horas: el eje de tiempo se hace un poco más alto para que quepa
      xAxis: (CFG.plOn !== false || (CFG.nwOn !== false && CFG.nwStrip !== false)) ? Object.assign({}, axis, { tickText: Object.assign({}, axis.tickText, { marginStart: 3, marginEnd: 20 }) }) : axis, yAxis: axis,
      separator: { color: CFG.sepCol || p.linea, activeBackgroundColor: p.cobA },
      crosshair: { horizontal: { line: Object.assign({ color: CFG.crossCol || p.suave, size: 1 }, dashOf(CFG.crossStyle || "dashed")), text: ctext }, vertical: { line: Object.assign({ color: CFG.crossCol || p.suave, size: 1 }, dashOf(CFG.crossStyle || "dashed")), text: ctext } },
      overlay: {
        point: { color: p.cob, borderColor: p.cobA, activeColor: p.cob, activeBorderColor: p.cobA },
        line: { color: p.cob, size: 1.5 }, rect: { color: p.cobA, borderColor: p.cob }, polygon: { color: p.cobA, borderColor: p.cob },
        text: { color: p.tinta, family: "Inter, system-ui, sans-serif" },
        rectText: { color: "#ffffff", backgroundColor: p.cob, borderColor: p.cob, family: NUMF }
      }
    };
  }
  /* fechas y horas de la escala de tiempo y de la cruz, en español y como se elija en Ajustes › Escalas y líneas */
  const MES3 = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"], DIA3 = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  function fmtDate({ dateTimeFormat, timestamp, template, type }) {
    let P = {};
    try { dateTimeFormat.formatToParts(new Date(timestamp)).forEach(x => { P[x.type] = x.value; }); } catch (e) { const d0 = new Date(timestamp); P = { year: d0.getFullYear(), month: d0.getMonth() + 1, day: d0.getDate(), hour: d0.getHours(), minute: d0.getMinutes(), second: d0.getSeconds() }; }
    const y = +P.year, mo = +P.month, d = +P.day, h = (+P.hour) % 24, mi = +P.minute, se = +P.second || 0, p2 = v => String(v).padStart(2, "0");
    const dow = CFG.xDow !== false ? DIA3[new Date(Date.UTC(y, mo - 1, d)).getUTCDay()] + " " : "";
    const hm = sec => CFG.xH12 ? `${h % 12 || 12}:${p2(mi)}${sec ? ":" + p2(se) : ""} ${h < 12 ? "a. m." : "p. m."}` : `${p2(h)}:${p2(mi)}${sec ? ":" + p2(se) : ""}`;
    const f = CFG.xDate || "dmy";
    const date = () => f === "iso" ? `${y}-${p2(mo)}-${p2(d)}` : f === "dmyN" ? `${p2(d)}/${p2(mo)}/${String(y).slice(2)}` : f === "dmYN" ? `${p2(d)}/${p2(mo)}/${y}` : `${d} ${MES3[mo - 1]} '${String(y).slice(2)}`;
    if (type === "xAxis") {
      if (template === "YYYY") return String(y);
      if (template === "YYYY-MM") return MES3[mo - 1];
      if (template === "MM-DD") return (CFG.xDow !== false ? dow : "") + d;
      if (template === "HH:mm:ss") return hm(true);
      if (template === "HH:mm") return hm(false);
    }
    if (template === "YYYY") return String(y);
    if (template === "YYYY-MM") return MES3[mo - 1] + " " + y;
    if (/HH/.test(template) && template.length > 8) return dow + date() + "   " + hm(/ss/.test(template));
    if (/HH/.test(template)) return hm(/ss/.test(template));
    return dow + date();
  }
  const IND_COLORS = () => CDK() ? ["#7b93ff", "#e0a33a", "#c6cee0", "#4fbf8f", "#d6336c", "#0e9aa7"] : ["#2443c7", "#d9822b", "#14213a", "#2f8f67", "#d6336c", "#0e9aa7"];

  /* ---------- estilo de cada dibujo ---------- */
  const sty = o => { const ed = o.extendData || {}; return { oid: o.id, color: ed.color || pal().cob, width: ed.width || 1.5, dash: ed.dash || "solid", text: ed.text || "", size: ed.size || 14, fill: ed.fill !== false, bold: !!ed.bold, italic: !!ed.italic, tcolor: ed.tcolor || "", th: ed.th || "", tv: ed.tv || "", op: ed.op == null ? 100 : ed.op, fc: ed.fc || "", fop: ed.fop == null ? 14 : ed.fop, fopSet: ed.fop != null, tbg: ed.tbg || "", tbd: ed.tbd || "", lsz: ed.size || 0 }; };
  const fillCol = s => alpha(s.fc || s.color, (s.fop == null ? 14 : s.fop) / 100);
  const lineSt = s => ({ color: s.op != null && s.op < 100 ? alpha(s.color, s.op / 100) : s.color, size: s.width, style: s.dash === "solid" ? "solid" : "dashed", dashedValue: s.dash === "dotted" ? [2, 3] : [6, 4] });
  const textSt = (s, x) => {
    const t = Object.assign({ color: s.color, size: s.size, family: "Inter, system-ui, sans-serif", weight: 500, backgroundColor: "transparent", borderSize: 0, borderColor: "transparent", paddingLeft: 4, paddingRight: 4, paddingTop: 2, paddingBottom: 2, borderRadius: 4 }, x || {});
    if (s.bold) t.weight = 700; if (s.italic) t.weight = "italic " + t.weight; if (s.tcolor) t.color = s.tcolor; // opciones de texto del usuario
    if (s.tbg) t.backgroundColor = s.tbg === "none" ? "transparent" : s.tbg; if (s.tbd) { t.borderColor = s.tbd === "none" ? "transparent" : s.tbd; t.borderSize = s.tbd === "none" ? 0 : 1; } // fondo y borde del texto (ventana de configuración)
    return t;
  };
  const labelSt = (s, x) => textSt(s, Object.assign({ color: "#ffffff", backgroundColor: s.color, size: 12, family: NUMF, paddingLeft: 6, paddingRight: 6, paddingTop: 4, paddingBottom: 4 }, x || {}));
  /* ---------- texto en las líneas: va pegado a la línea, girado con ella y nunca boca abajo ---------- */
  /* Texto de los dibujos que se está escribiendo ahí mismo (grafico5.js): su texto no se pinta en el lienzo (lo enseña el
     cuadro de escritura, encima), pero sí su fondo. TXR guarda dónde se pintó por última vez el texto de cada dibujo
     (para saber si se ha pulsado encima y colocar el cuadro de escritura exactamente en su sitio). */
  const TXR = new Map(), TXE = { id: null }, LHK = 1.25; let MCR = null;
  const lineH = size => Math.round((size || 12) * LHK);
  KC.registerFigure({
    name: "tkRotText",
    checkEventOn: (c, a0, st0) => [].concat(a0).some(a => { // el rectángulo del texto, girado con la línea
      if (!a || a.text == null || a.text === "") return false;
      const size = st0.size || 13, lines = String(a.text).split("\n"), n = lines.length, lh = lineH(size), dy = a.dy || 0, bl = a.baseline || "middle";
      MCR = MCR || document.createElement("canvas").getContext("2d"); MCR.font = `${st0.weight || 500} ${size}px ${st0.family || "Inter, sans-serif"}`;
      const w = Math.max(0, ...lines.map(l => MCR.measureText(l).width)), ang = a.angle || 0, dx = c.x - a.x, dy2 = c.y - a.y;
      const u = dx * Math.cos(ang) + dy2 * Math.sin(ang), v = -dx * Math.sin(ang) + dy2 * Math.cos(ang), H = size + (n - 1) * lh;
      const u0 = a.align === "left" ? 0 : a.align === "right" ? -w : -w / 2, v0 = bl === "bottom" ? dy - H : bl === "top" ? dy : dy - H / 2;
      return u >= u0 - 4 && u <= u0 + w + 4 && v >= v0 - 4 && v <= v0 + H + 4;
    }),
    draw: (ctx, a, st0) => {
      const size = st0.size || 13, lines = String(a.text == null ? "" : a.text).split("\n"), n = lines.length, lh = lineH(size), dy = a.dy || 0, bl = a.baseline || "middle";
      ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(a.angle || 0);
      ctx.font = `${st0.weight || 500} ${size}px ${st0.family || "Inter, sans-serif"}`; ctx.textAlign = a.align || "center"; ctx.textBaseline = bl;
      const ws = lines.map(l => ctx.measureText(l).width), w = Math.max(0, ...ws);
      const yOf = k => bl === "bottom" ? dy - (n - 1 - k) * lh : bl === "top" ? dy + k * lh : dy + (k - (n - 1) / 2) * lh;
      if (a.bg) { const x0 = a.align === "left" ? 0 : a.align === "right" ? -w : -w / 2, h = size + 6 + (n - 1) * lh, y0 = bl === "bottom" ? dy - (n - 1) * lh : bl === "top" ? dy : dy - (n - 1) * lh / 2; ctx.fillStyle = a.bg; ctx.fillRect(x0 - 5, -(size + 6) / 2 + y0, w + 10, h); }
      if (a.__oid) TXR.set(a.__oid, { kind: "rot", x: a.x, y: a.y, ang: a.angle || 0, align: a.align || "center", bl, dy, w, n, lh, size, weight: st0.weight || 500, family: st0.family || "Inter, sans-serif", color: st0.color });
      if (!(a.__oid && a.__oid === TXE.id)) { ctx.fillStyle = st0.color; lines.forEach((l, k) => ctx.fillText(l, 0, yOf(k))); }
      ctx.restore();
    }
  });
  /* El texto de la librería, con varias líneas (Intro al escribir): cada línea debajo de la anterior, alineadas a la
     izquierda, al centro o a la derecha según el texto. Con una sola línea se pinta igual que siempre. */
  (() => {
    const C0 = KC.getFigureClass && KC.getFigureClass("text"), R0 = KC.getFigureClass && KC.getFigureClass("rect"); if (!C0 || !R0) return;
    const T0 = new C0({ attrs: null, styles: null }), B0 = new R0({ attrs: null, styles: null });
    let MC = null;
    const fnt = s => `${s.weight != null ? s.weight : "normal"} ${s.size != null ? s.size : 12}px ${s.family != null ? s.family : "Helvetica Neue"}`;
    const multi = t => t && typeof t.text === "string" && t.text.indexOf("\n") >= 0;
    const box = (t, s) => {
      const lines = String(t.text == null ? "" : t.text).split("\n"), size = s.size != null ? s.size : 12, pl = s.paddingLeft || 0, pr = s.paddingRight || 0, pt = s.paddingTop || 0, pb = s.paddingBottom || 0, lh = lineH(size);
      MC = MC || document.createElement("canvas").getContext("2d"); MC.font = fnt(s);
      const ws = lines.map(l => Math.round(MC.measureText(l).width)), tw = Math.max(0, ...ws);
      const w = t.width != null ? t.width : pl + tw + pr, h = t.height != null ? t.height : pt + size + (lines.length - 1) * lh + pb, al = t.align || "left", bl = t.baseline || "top";
      const x = al === "left" || al === "start" ? t.x : al === "right" || al === "end" ? t.x - w : t.x - w / 2;
      const y = bl === "top" || bl === "hanging" ? t.y : bl === "bottom" || bl === "ideographic" || bl === "alphabetic" ? t.y - h : t.y - h / 2;
      return { x, y, w, h, lines, ws, lh, size, pl, pr, pt, pb, al };
    };
    KC.registerFigure({
      name: "text",
      checkEventOn: (c, attrs, s) => { const A = [].concat(attrs); if (!A.some(multi)) return T0.setAttrs(attrs).setStyles(s).checkEventOn(c); return A.some(t => { const r = box(t, s); return c.x >= r.x && c.x <= r.x + r.w && c.y >= r.y && c.y <= r.y + r.h; }); },
      draw: (ctx, attrs, s) => {
        const A = [].concat(attrs);
        if (!A.some(t => t && (t.__oid || multi(t)))) { T0.setAttrs(attrs).setStyles(s).draw(ctx); return; }
        const R = A.map(t => box(t, s));
        B0.setAttrs(R.map(r => ({ x: r.x, y: r.y, width: r.w, height: r.h }))).setStyles(Object.assign({}, s, { color: s.backgroundColor })).draw(ctx);
        ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.font = fnt(s); ctx.fillStyle = s.color != null ? s.color : "currentColor";
        A.forEach((t, i) => {
          const r = R[i], inner = r.w - r.pl - r.pr;
          if (t.__oid) TXR.set(t.__oid, { kind: "box", x: r.x, y: r.y, w: r.w, h: r.h, pl: r.pl, pr: r.pr, pt: r.pt, pb: r.pb, al: r.al, n: r.lines.length, lh: r.lh, size: r.size, weight: s.weight != null ? s.weight : "normal", family: s.family || "Helvetica Neue", color: s.color });
          if (t.__oid && t.__oid === TXE.id) return;
          if (r.lines.length === 1) { ctx.fillText(r.lines[0], r.x + r.pl, r.y + r.pt, inner); return; }
          r.lines.forEach((l, k) => { const dx = r.al === "center" ? (inner - r.ws[k]) / 2 : r.al === "right" || r.al === "end" ? inner - r.ws[k] : 0; ctx.fillText(l, r.x + r.pl + dx, r.y + r.pt + k * r.lh); });
        });
      }
    });
  })();
  /* Texto en una línea, como TradingView: sin cuadro alrededor, girado con la línea y nunca boca abajo.
     Arriba / En el medio / Abajo (tv: t, m, b) e Izquierda / Centro / Derecha (th: l, c, r).
     En el medio, la línea se corta detrás del texto: si se pasan las figuras del dibujo (f), sus tramos de línea
     que van por encima del texto se parten y dejan un hueco (se ve el gráfico, no una caja). */
  let MCTX = null;
  const textW = (t, ts) => { try { MCTX = MCTX || document.createElement("canvas").getContext("2d"); MCTX.font = `${ts.weight || 500} ${ts.size || 13}px ${ts.family || "Inter, sans-serif"}`; return MCTX.measureText(t).width; } catch (e) { return t.length * (ts.size || 13) * .56; } };
  function cutLines(f, g) {
    const cs = Math.cos(g.ang), sn = Math.sin(g.ang), P = u => ({ x: g.x + u * cs, y: g.y + u * sn });
    const loc = q => ({ u: (q.x - g.x) * cs + (q.y - g.y) * sn, w: -(q.x - g.x) * sn + (q.y - g.y) * cs });
    for (let i = f.length - 1; i >= 0; i--) {
      const fg = f[i]; if (!fg || fg.type !== "line" || !fg.attrs || Array.isArray(fg.attrs)) continue;
      const C = fg.attrs.coordinates; if (!C || C.length !== 2) continue;
      const A = loc(C[0]), B = loc(C[1]); if (Math.abs(A.w) > 1.5 || Math.abs(B.w) > 1.5) continue;
      const lo = Math.min(A.u, B.u), hi = Math.max(A.u, B.u); if (hi <= g.u0 || lo >= g.u1) continue;
      const parts = [];
      if (lo < g.u0) parts.push(Object.assign({}, fg, { attrs: Object.assign({}, fg.attrs, { coordinates: [P(lo), P(g.u0)] }) }));
      if (hi > g.u1) parts.push(Object.assign({}, fg, { attrs: Object.assign({}, fg.attrs, { coordinates: [P(g.u1), P(hi)] }) }));
      f.splice(i, 1, ...parts);
    }
  }
  function lineTextFigs(a, b, s, f) {
    if (!s.text || !a || !b) return [];
    let ang = Math.atan2(b.y - a.y, b.x - a.x);
    if (ang > Math.PI / 2 + 1e-6 || ang < -Math.PI / 2 - 1e-6) { const t = a; a = b; b = t; ang = Math.atan2(b.y - a.y, b.x - a.x); }
    const h = s.th || "c", v = s.tv || "t", k = h === "l" ? 0 : h === "r" ? 1 : .5, pad = 8, ux = Math.cos(ang), uy = Math.sin(ang);
    let x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k;
    if (h === "l") { x += ux * pad; y += uy * pad; } if (h === "r") { x -= ux * pad; y -= uy * pad; }
    const ts = textSt(s, { size: s.size || 13 });
    if (v === "m" && Array.isArray(f)) {
      const w = Math.max(0, ...String(s.text).split("\n").map(l => textW(l, ts))), gp = 6, u0 = h === "l" ? -pad - 2 : h === "r" ? -w - gp : -w / 2 - gp, u1 = h === "l" ? w + gp : h === "r" ? pad + 2 : w / 2 + gp; // a la izquierda o a la derecha, sin el trocito de línea del extremo
      cutLines(f, { x, y, ang, u0, u1 });
    }
    return [{ type: "tkRotText", ignoreEvent: true, attrs: { __oid: s.oid, x, y, angle: ang, text: s.text, align: h === "l" ? "left" : h === "r" ? "right" : "center", baseline: v === "t" ? "bottom" : v === "b" ? "top" : "middle", dy: v === "t" ? -4 : v === "b" ? 4 : 0, bg: "" }, styles: { color: ts.color, size: ts.size, weight: ts.weight, family: ts.family } }];
  }
  /* las líneas de la librería, con su texto (se envuelven las originales para no cambiar cómo se dibujan) */
  const LINE_TEXT = ["segment", "rayLine", "straightLine", "horizontalStraightLine", "horizontalRayLine", "verticalStraightLine", "priceLine", "tkArrow"];
  (() => {
    const ends = (n, c, bd) => {
      if (n === "horizontalStraightLine") return [{ x: 0, y: c[0].y }, { x: bd.width, y: c[0].y }];
      if (n === "verticalStraightLine") return [{ x: c[0].x, y: bd.height }, { x: c[0].x, y: 0 }];
      if (n === "horizontalRayLine") return [c[0], { x: c[1] && c[0].x < c[1].x ? bd.width : 0, y: c[0].y }];
      if (n === "priceLine") return [c[0], { x: bd.width, y: c[0].y }];
      return c.length > 1 ? [c[0], c[1]] : [];
    };
    ["segment", "rayLine", "straightLine", "horizontalStraightLine", "horizontalRayLine", "verticalStraightLine", "priceLine"].forEach(n => {
      try {
        const C = KC.getOverlayClass && KC.getOverlayClass(n); if (!C) return; const b = new C(), orig = b.createPointFigures;
        KC.registerOverlay({ name: n, totalStep: b.totalStep, needDefaultPointFigure: b.needDefaultPointFigure, needDefaultXAxisFigure: b.needDefaultXAxisFigure, needDefaultYAxisFigure: b.needDefaultYAxisFigure,
          createXAxisFigures: b.createXAxisFigures, createYAxisFigures: b.createYAxisFigures, performEventPressedMove: b.performEventPressedMove, performEventMoveForDrawing: b.performEventMoveForDrawing,
          createPointFigures: p => { let f = orig ? orig(p) : []; f = f ? (Array.isArray(f) ? f : [f]) : []; if (!p.coordinates.length) return f; const e = ends(n, p.coordinates, p.bounding); if (!e.length) return f;
            const ed = p.overlay.extendData || {}, pt0 = (p.overlay.points || [])[0];
            if ((n === "horizontalStraightLine" || n === "horizontalRayLine") && ed.plab !== false && pt0 && pt0.value != null && e[1].x > e[0].x && e[1].x >= p.bounding.width - 1) e[1] = { x: e[1].x - textW(fmtP(pt0.value), { size: 11, weight: 600, family: NUMF }) - 18, y: e[1].y }; // deja sitio a la etiqueta de precio
            return f.concat(lineTextFigs(e[0], e[1], sty(p.overlay), f)); } });
      } catch (e) { /* si la librería cambia, la línea se queda sin texto */ }
    });
  })();
  const fmtP = v => PX && PX.nop ? "—" : nf(v, CUR_DIGITS); // (en la hoja, sin gráfico debajo, no hay precio)
  const hold = o => { const a = [CUR_DIGITS, CUR_TF, PX]; CUR_DIGITS = o.digits; CUR_TF = o.tf; PX = o; return () => { [CUR_DIGITS, CUR_TF, PX] = a; }; };
  const useAs = (o, f) => { const r = hold(o); try { return f(); } finally { r(); } };
  /* texto dentro de una forma, en la posición elegida (arriba, centro, abajo · izquierda, centro, derecha) */
  const boxText = (x, y, w, h, s) => { const H = s.th || "c", Vv = s.tv || "m", p = 6;
    return { type: "text", ignoreEvent: true, attrs: { __oid: s.oid, x: H === "l" ? x + p : H === "r" ? x + w - p : x + w / 2, y: Vv === "to" ? y - 4 : Vv === "bo" ? y + h + 4 : Vv === "t" ? y + p : Vv === "b" ? y + h - p : y + h / 2, text: s.text, align: H === "l" ? "left" : H === "r" ? "right" : "center", baseline: Vv === "t" || Vv === "bo" ? "top" : Vv === "b" || Vv === "to" ? "bottom" : "middle" }, styles: textSt(s, { color: pal().tinta }) }; };
  /* Retoques comunes a las figuras de los dibujos (también los usa grafico6.js):
     - «Borde» desactivado (extendData.bd === false): las figuras cerradas se quedan solo con el fondo;
     - asas en el centro de cada lado de las cajas (SIDE_BOX) con el dibujo elegido, para hacerlas más anchas,
       estrechas, altas o bajas sin moverlas (las mueve sideMove desde los eventos de evs). */
  const SIDE_BOX = ["tkRect"];
  function isSelOv(p) { try { const ci = p.chart.getChartStore().getClickOverlayInfo(); return !!(ci && ci.overlay && ci.overlay.id === p.overlay.id); } catch (e) { return TkChart.__sel === p.overlay.id; } }
  const TXT_TAG = ["tkText", "tkCallout", "tkPriceLabel", "tkNote", "tkPriceNote", "tkSignpost", "tkComment", "tkFlag", "tkArrowUp", "tkArrowDown", "tkPin"];
  /* El texto de una forma o de una línea no se queda solo: si en este marco la forma casi no se ve (menos de 40 px y el texto no cabe) y se
     dibujó en un marco menor, su texto tampoco sale. En su propio marco solo se esconde al alejar mucho el gráfico. Lo pidió el dueño
     (30-dic-2026): el tamaño de los dibujos NO se toca, siguen pegados a sus precios y horas. */
  function lowerTf(chart, pts) { // ¿se dibujó en un marco menor? sus horas no son las de ninguna vela de este
    const L = chart.getDataList(), n = L.length; if (n < 3) return false; const ms = Math.min(L[n - 1].timestamp - L[n - 2].timestamp, L[n - 2].timestamp - L[n - 3].timestamp) || 6e4;
    return pts.some(q => { const t = q.timestamp; if (!t || t < L[0].timestamp) return false; if (t > L[n - 1].timestamp) return (t - L[n - 1].timestamp) % ms !== 0; let a = 0, b = n - 1; while (a < b) { const m = (a + b) >> 1; if (L[m].timestamp < t) a = m + 1; else b = m; } return L[a].timestamp !== t; });
  }
  function txtVis(p) {
    const o = p.overlay, ed = (o && o.extendData) || {}, c = p.coordinates || []; if (!ed.text || !o.id || o.id === "hoja" || o.id === TXE.id || c.length < 2 || (o.currentStep != null && o.currentStep !== -1)) return p;
    if (!["tkRect", "tkCircle", "segment", "tkArrow", "tkInfoLine", "tkAngle"].includes(o.name) || ed.extL || ed.extR || (ed.ext && ed.ext !== "none")) return p;
    const box = o.name === "tkRect", d = Math.hypot(c[1].x - c[0].x, c[1].y - c[0].y), w = box ? Math.abs(c[1].x - c[0].x) : o.name === "tkCircle" ? d * 2 : d; if (w >= 40) return p;
    const s = sty(o), ts = textSt(s, { size: s.size || 13 }); if (Math.max(...String(ed.text).split("\n").map(l => textW(l, ts))) <= w) return p;
    let hide = false; try { hide = (w < 14 && p.chart.getBarSpace().bar < 4) || lowerTf(p.chart, o.points); } catch (e) { /* se ve */ }
    return hide ? Object.assign({}, p, { overlay: Object.create(o, { extendData: { value: Object.assign({}, ed, { text: "" }) } }) }) : p;
  }
  function postFig(p, f) {
    const o = p.overlay, ex = (o && o.extendData) || {};
    if (o && TXT_TAG.includes(o.name)) { const want = ex.text || ""; let done = false; f.forEach(g => { if (done || !g || g.type !== "text" || !g.attrs) return; [].concat(g.attrs).forEach(a => { if (!done && a && (want ? a.text === want : true)) { a.__oid = o.id; done = true; } }); }); }
    if (ex.bd === false) f.forEach(g => {
      if (!g || !g.styles || !/^(rect|polygon|circle)$/.test(g.type)) return;
      if (g.styles.style === "stroke_fill") g.styles = Object.assign({}, g.styles, { style: "fill" });
      else if (g.styles.style === "stroke") g.styles = Object.assign({}, g.styles, { style: "fill", color: "rgba(0,0,0,0)" });
    });
    const c = p.coordinates || [];
    if (o && SIDE_BOX.includes(o.name) && c.length >= 2 && !o.lock && isSelOv(p)) {
      const x0 = Math.min(c[0].x, c[1].x), x1 = Math.max(c[0].x, c[1].x), y0 = Math.min(c[0].y, c[1].y), y1 = Math.max(c[0].y, c[1].y), xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;
      let ps = {}; try { ps = p.chart.getStyles().overlay.point || {}; } catch (e) { /* estilos por defecto */ }
      const H = x => x === x0 ? "L" : "R", V = y => y === y0 ? "T" : "B"; // las dos esquinas que no son puntos del dibujo
      [["sideL", x0, ym], ["sideR", x1, ym], ["sideT", xm, y0], ["sideB", xm, y1], ["side" + V(c[1].y) + H(c[0].x), c[0].x, c[1].y], ["side" + V(c[0].y) + H(c[1].x), c[1].x, c[0].y]].forEach(([k, x, y]) => f.push({ key: k, type: "circle", attrs: { x, y, r: ps.radius || 5 }, styles: { style: "stroke_fill", color: ps.color || "#1677ff", borderColor: ps.borderColor || "rgba(22,119,255,.35)", borderSize: ps.borderSize || 1 } }));
    }
    return f;
  }
  /* arrastrar un asa de lado: solo cambia ese lado (el ancho o el alto); lo demás vuelve a donde estaba */
  function sideMove(o, S) {
    const P = o.points, sn = S.snap, k = S.k.slice(4), ts = sn.map(q => q.timestamp), vs = sn.map(q => q.value);
    const hv = /L/.test(k) ? Math.min(...ts) : /R/.test(k) ? Math.max(...ts) : null, vv = /T/.test(k) ? Math.max(...vs) : /B/.test(k) ? Math.min(...vs) : null;
    for (let i = 0; i < P.length && i < sn.length; i++) {
      const keep = Object.assign({}, sn[i]);
      if (hv != null && sn[i].timestamp === hv) { keep.timestamp = P[i].timestamp; keep.dataIndex = P[i].dataIndex; }
      if (vv != null && sn[i].value === vv) keep.value = P[i].value;
      Object.assign(P[i], keep);
    }
  }
  function reg(name, totalStep, fig, extra) {
    KC.registerOverlay(Object.assign({ name, totalStep, needDefaultPointFigure: true, needDefaultXAxisFigure: true, needDefaultYAxisFigure: true, createPointFigures: p => postFig(p, fig(p) || []) }, extra || {}));
  }
  reg("tkRect", 3, ({ coordinates: c, overlay: o }) => {
    if (c.length < 2) return [];
    const s = sty(o), x = Math.min(c[0].x, c[1].x), y = Math.min(c[0].y, c[1].y), w = Math.abs(c[1].x - c[0].x), h = Math.abs(c[1].y - c[0].y);
    const f = [{ type: "rect", attrs: { x, y, width: w, height: h }, styles: { style: s.fill ? "stroke_fill" : "stroke", color: fillCol(s), borderColor: s.color, borderSize: s.width, borderStyle: s.dash === "solid" ? "solid" : "dashed", borderDashedValue: s.dash === "dotted" ? [2, 3] : [6, 4] } }];
    if (s.text) f.push(boxText(x, y, w, h, s));
    return f;
  });
  reg("tkCircle", 3, ({ coordinates: c, overlay: o }) => {
    if (c.length < 2) return [];
    const s = sty(o), r = Math.hypot(c[1].x - c[0].x, c[1].y - c[0].y);
    const f = [{ type: "circle", attrs: { x: c[0].x, y: c[0].y, r }, styles: { style: s.fill ? "stroke_fill" : "stroke", color: fillCol(s), borderColor: s.color, borderSize: s.width } }];
    if (s.text) f.push(boxText(c[0].x - r * .72, c[0].y - r * .72, r * 1.44, r * 1.44, s));
    return f;
  });
  reg("tkTriangle", 4, ({ coordinates: c, overlay: o }) => {
    const s = sty(o);
    if (c.length < 3) return [{ type: "line", attrs: { coordinates: c }, styles: lineSt(s) }];
    return [{ type: "polygon", attrs: { coordinates: c }, styles: { style: s.fill ? "stroke_fill" : "stroke", color: fillCol(s), borderColor: s.color, borderSize: s.width } }];
  });
  reg("tkArrow", 3, ({ coordinates: c, overlay: o }) => {
    if (c.length < 2) return [];
    const s = sty(o), a = Math.atan2(c[1].y - c[0].y, c[1].x - c[0].x), L = 10 + s.width * 2;
    const h1 = { x: c[1].x - L * Math.cos(a - 0.45), y: c[1].y - L * Math.sin(a - 0.45) }, h2 = { x: c[1].x - L * Math.cos(a + 0.45), y: c[1].y - L * Math.sin(a + 0.45) };
    const f = [{ type: "line", attrs: { coordinates: [c[0], c[1]] }, styles: lineSt(s) }, { type: "polygon", attrs: { coordinates: [c[1], h1, h2] }, styles: { style: "fill", color: s.color } }];
    return f.concat(lineTextFigs(c[0], c[1], s, f));
  });
  reg("tkText", 2, ({ coordinates: c, overlay: o }) => {
    const s = sty(o);
    return [{ type: "text", attrs: { x: c[0].x, y: c[0].y, text: s.text || "Texto", align: "left", baseline: "middle" }, styles: textSt(s, { weight: 600, backgroundColor: (o.extendData || {}).bg ? alpha(s.color, .12) : "transparent" }) }];
  }, { needDefaultXAxisFigure: false });
  reg("tkCallout", 3, ({ coordinates: c, overlay: o }) => {
    const s = sty(o), f = [];
    if (c.length > 1) f.push({ type: "line", attrs: { coordinates: [c[0], c[1]] }, styles: { color: s.color, size: 1.5 } });
    f.push({ type: "circle", ignoreEvent: true, attrs: { x: c[0].x, y: c[0].y, r: 3 }, styles: { style: "fill", color: s.color } });
    const at = c[1] || c[0];
    f.push({ type: "text", attrs: { x: at.x, y: at.y, text: s.text || "Nota", align: "left", baseline: "middle" }, styles: textSt(s, { color: "#ffffff", backgroundColor: s.color, paddingLeft: 8, paddingRight: 8, paddingTop: 6, paddingBottom: 6, size: Math.min(s.size, 16) }) });
    return f;
  });
  reg("tkPriceLabel", 2, ({ coordinates: c, overlay: o }) => {
    const s = sty(o), v = o.points[0] && o.points[0].value;
    return [{ type: "text", attrs: { x: c[0].x, y: c[0].y, text: s.text || (v != null ? fmtP(v) : ""), align: "left", baseline: "middle" }, styles: labelSt(s) }, { type: "circle", ignoreEvent: true, attrs: { x: c[0].x, y: c[0].y, r: 3 }, styles: { style: "fill", color: s.color } }];
  }, { needDefaultXAxisFigure: false });
  KC.registerOverlay({ name: "tkFog", totalStep: 2, lock: true, needDefaultPointFigure: false, needDefaultXAxisFigure: false, needDefaultYAxisFigure: false,
    createPointFigures: ({ coordinates: c, bounding: b }) => { if (!c.length) return []; const x = Math.max(0, c[0].x + 3), P = pal();
      return [{ type: "rect", ignoreEvent: true, attrs: { x, y: 0, width: Math.max(0, b.width - x), height: b.height }, styles: { style: "fill", color: alpha(P.card, .97) } },
        { type: "line", ignoreEvent: true, attrs: { coordinates: [{ x, y: 0 }, { x, y: b.height }] }, styles: { color: "#e9b949", size: 2 } },
        { type: "text", ignoreEvent: true, attrs: { x: x + Math.max(0, b.width - x) / 2, y: b.height / 2, text: "Futuro oculto", align: "center", baseline: "middle" }, styles: { color: P.suave, size: 13, family: NUMF, weight: 600, backgroundColor: "transparent" } }]; } });
  reg("tkCross", 2, ({ coordinates: c, overlay: o, bounding: b }) => {
    const s = sty(o);
    return [{ type: "line", attrs: { coordinates: [{ x: 0, y: c[0].y }, { x: b.width, y: c[0].y }] }, styles: lineSt(s) }, { type: "line", attrs: { coordinates: [{ x: c[0].x, y: 0 }, { x: c[0].x, y: b.height }] }, styles: lineSt(s) }];
  });
  /* ---------- más herramientas de dibujo ---------- */
  const LN = (pts, s, o) => ({ type: "line", attrs: { coordinates: pts }, styles: Object.assign(lineSt(s), o || {}) });
  const LNi = (pts, s, o) => Object.assign(LN(pts, s, o), { ignoreEvent: true });
  const DASH = { style: "dashed", dashedValue: [4, 4] };
  const TX = (x, y, text, s, o, align, base) => ({ type: "text", ignoreEvent: true, attrs: { x, y, text, align: align || "left", baseline: base || "middle" }, styles: textSt(s, Object.assign({ size: 11, family: NUMF }, o || {})) });
  const POLY = (pts, s, a) => ({ type: "polygon", ignoreEvent: true, attrs: { coordinates: pts }, styles: { style: "fill", color: s.fill === false ? "transparent" : alpha(s.fc || s.color, s.fopSet ? s.fop / 100 : (a == null ? .1 : a)) } });
  const extendTo = (a, b, bd) => { const dx = b.x - a.x, dy = b.y - a.y; if (!dx && !dy) return b; const k = Math.max(bd.width, bd.height) * 4 / Math.hypot(dx, dy); return { x: a.x + dx * k, y: a.y + dy * k }; };
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const FIB = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
  const ratio = (a, b) => b ? nf(Math.abs(a / b), 3) : "—";
  // líneas
  reg("tkInfoLine", 3, ({ coordinates: c, overlay: o }) => {
    const s = sty(o); if (c.length < 2) return [];
    const p = o.points, dp = p[1].value - p[0].value, pct = p[0].value ? dp / p[0].value * 100 : 0, bars = Math.round(Math.abs((p[1].timestamp || 0) - (p[0].timestamp || 0)) / (TF_MS[CUR_TF] || 3e5));
    const ang = Math.atan2(c[0].y - c[1].y, c[1].x - c[0].x) * 180 / Math.PI;
    return [LN([c[0], c[1]], s), TX(c[1].x + 8, c[1].y, `${dp >= 0 ? "+" : "−"}${nf(Math.abs(dp), CUR_DIGITS)} (${pct >= 0 ? "+" : "−"}${nf(Math.abs(pct), 2)} %) · ${bars} velas · ${nf(ang, 1)}°`, s, { color: "#fff", backgroundColor: s.color, paddingLeft: 6, paddingRight: 6, paddingTop: 3, paddingBottom: 3, borderRadius: 4 })];
  });
  reg("tkAngle", 3, ({ coordinates: c, overlay: o }) => {
    const s = sty(o); if (c.length < 2) return [];
    const ang = Math.atan2(c[0].y - c[1].y, c[1].x - c[0].x), r = 30, f = [LN([c[0], c[1]], s), LNi([c[0], { x: c[0].x + 60, y: c[0].y }], s, DASH)];
    f.push({ type: "arc", ignoreEvent: true, attrs: { x: c[0].x, y: c[0].y, r, startAngle: Math.min(0, -ang), endAngle: Math.max(0, -ang) }, styles: { color: s.color, size: 1 } });
    f.push(TX(c[0].x + r + 6, c[0].y - (ang > 0 ? 10 : -10), nf(ang * 180 / Math.PI, 1) + "°", s, { weight: 700 }));
    return f;
  });
  // canales
  reg("tkRegression", 3, ({ coordinates: c, overlay: o, chart, xAxis, yAxis }) => {
    const s = sty(o); if (c.length < 2 || !chart || !xAxis || !yAxis) return c.length > 1 ? [LN([c[0], c[1]], s)] : [];
    const L = chart.getDataList(), t0 = Math.min(o.points[0].timestamp, o.points[1].timestamp), t1 = Math.max(o.points[0].timestamp, o.points[1].timestamp);
    const seg = L.filter(k => k.timestamp >= t0 && k.timestamp <= t1); if (seg.length < 2) return [LN([c[0], c[1]], s)];
    const n = seg.length; let sx = 0, sy = 0, sxy = 0, sxx = 0; seg.forEach((k, i) => { sx += i; sy += k.close; sxy += i * k.close; sxx += i * i; });
    const m = (n * sxy - sx * sy) / (n * sxx - sx * sx || 1), q = (sy - m * sx) / n; let dev = 0; seg.forEach((k, i) => { dev = Math.max(dev, Math.abs(k.close - (m * i + q))); });
    const X0 = xAxis.convertTimestampToPixel(seg[0].timestamp), X1 = xAxis.convertTimestampToPixel(seg[n - 1].timestamp), Y = v => yAxis.convertToPixel(v);
    const a = { x: X0, y: Y(q) }, b = { x: X1, y: Y(m * (n - 1) + q) }, au = { x: X0, y: Y(q + dev) }, bu = { x: X1, y: Y(m * (n - 1) + q + dev) }, ad = { x: X0, y: Y(q - dev) }, bd = { x: X1, y: Y(m * (n - 1) + q - dev) };
    return [POLY([au, bu, bd, ad], s, .08), LN([a, b], s), LNi([au, bu], s), LNi([ad, bd], s)];
  });
  reg("tkFlatTB", 4, ({ coordinates: c, overlay: o }) => {
    const s = sty(o), f = []; if (c.length > 1) f.push(LN([c[0], c[1]], s));
    if (c.length > 2) { const a = { x: c[0].x, y: c[2].y }, b = { x: c[1].x, y: c[2].y }; f.unshift(POLY([c[0], c[1], b, a], s)); f.push(LN([a, b], s)); }
    return f;
  });
  reg("tkDisjoint", 4, ({ coordinates: c, overlay: o }) => {
    const s = sty(o), f = []; if (c.length > 1) f.push(LN([c[0], c[1]], s));
    if (c.length > 2) { const d = { x: c[2].x + (c[1].x - c[0].x), y: c[2].y - (c[1].y - c[0].y) }; f.unshift(POLY([c[0], c[1], d, c[2]], s)); f.push(LN([c[2], d], s)); }
    return f;
  });
  function forkFig(kind) {
    return ({ coordinates: c, overlay: o, bounding: bd }) => {
      const s = sty(o); if (c.length < 2) return [];
      const f = [LN([c[0], c[1]], s, DASH)]; if (c.length < 3) return f;
      let origin = c[0];
      if (kind === "schiff") origin = { x: c[0].x, y: (c[0].y + c[1].y) / 2 };
      if (kind === "mschiff") origin = mid(c[0], c[1]);
      const m = mid(c[1], c[2]), dir = { x: m.x - origin.x, y: m.y - origin.y };
      const ray = p => [p, extendTo(p, { x: p.x + dir.x, y: p.y + dir.y }, bd)];
      const r1 = ray(c[1]), r2 = ray(c[2]);
      f.push(POLY([r1[0], r1[1], r2[1], r2[0]], s, .07));
      f.push(LN([c[1], c[2]], s), LN(ray(m).map((p, i) => i ? p : origin), s), LNi(r1, s), LNi(r2, s));
      if (kind === "inside") { f.push(LNi(ray(mid(c[1], m)), s, DASH), LNi(ray(mid(c[2], m)), s, DASH)); }
      return f;
    };
  }
  reg("tkPitchfork", 4, forkFig("std")); reg("tkSchiff", 4, forkFig("schiff")); reg("tkSchiffMod", 4, forkFig("mschiff")); reg("tkInsidePf", 4, forkFig("inside"));
  // Fibonacci y Gann
  reg("tkFibChannel", 4, ({ coordinates: c, overlay: o, bounding: bd }) => {
    const s = sty(o); if (c.length < 2) return [];
    const f = [LN([c[0], c[1]], s)]; if (c.length < 3) return f;
    const dx = c[1].x - c[0].x, dy = c[1].y - c[0].y, off = c[2].y - (c[0].y + (dx ? dy * (c[2].x - c[0].x) / dx : 0));
    [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618].forEach(k => { const a = { x: c[0].x, y: c[0].y + off * k }, b = extendTo(a, { x: a.x + dx, y: a.y + dy }, bd); f.push(LNi([a, b], s, { color: alpha(s.color, k === 0 || k === 1 ? 1 : .55) }), TX(a.x - 4, a.y, nf(k, 3), s, {}, "right")); });
    return f;
  });
  reg("tkFibTime", 3, ({ coordinates: c, overlay: o, bounding: bd }) => {
    const s = sty(o); if (c.length < 2) return [];
    const dx = c[1].x - c[0].x, f = [LN([c[0], c[1]], s, DASH)]; if (Math.abs(dx) < 2) return f;
    [0, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89].forEach(n => { const x = c[0].x + dx * n; if (x < -5 || x > bd.width + 5) return; f.push(LNi([{ x, y: 0 }, { x, y: bd.height }], s, { color: alpha(s.color, .7) }), TX(x + 3, 12, String(n), s)); });
    return f;
  });
  reg("tkFibTrendTime", 4, ({ coordinates: c, overlay: o, bounding: bd }) => {
    const s = sty(o); if (c.length < 2) return [];
    const f = [LN(c.slice(0, 3), s, DASH)]; if (c.length < 3) return f;
    const dx = c[1].x - c[0].x;
    [0, 0.382, 0.5, 0.618, 1, 1.382, 1.618, 2, 2.618].forEach(k => { const x = c[2].x + dx * k; f.push(LNi([{ x, y: 0 }, { x, y: bd.height }], s, { color: alpha(s.color, .7) }), TX(x + 3, 12, nf(k, 3), s)); });
    return f;
  });
  reg("tkFibFan", 3, ({ coordinates: c, overlay: o, bounding: bd }) => {
    const s = sty(o); if (c.length < 2) return [];
    const dx = c[1].x - c[0].x, dy = c[1].y - c[0].y, f = [LNi([c[0], { x: c[1].x, y: c[0].y }], s, DASH), LNi([{ x: c[1].x, y: c[0].y }, c[1]], s, DASH)];
    [0.25, 0.382, 0.5, 0.618, 0.75, 1].forEach(k => {
      const p1 = { x: c[1].x, y: c[0].y + dy * k }, p2 = { x: c[0].x + dx * k, y: c[1].y };
      f.push(LN([c[0], extendTo(c[0], p1, bd)], s, { color: alpha(s.color, k === 1 ? 1 : .6) }), TX(p1.x + 4, p1.y, nf(k, 3), s));
      if (k !== 1) f.push(LNi([c[0], extendTo(c[0], p2, bd)], s, { color: alpha(s.color, .4) }));
    });
    return f;
  });
  reg("tkFibCircles", 3, ({ coordinates: c, overlay: o }) => {
    const s = sty(o); if (c.length < 2) return [];
    const r = Math.hypot(c[1].x - c[0].x, c[1].y - c[0].y), f = [LN([c[0], c[1]], s, DASH)];
    [0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618].forEach(k => f.push({ type: "circle", ignoreEvent: true, attrs: { x: c[0].x, y: c[0].y, r: r * k }, styles: { style: "stroke", borderColor: alpha(s.color, k === 1 ? 1 : .6), borderSize: 1 } }));
    return f;
  });
  reg("tkFibArcs", 3, ({ coordinates: c, overlay: o }) => {
    const s = sty(o); if (c.length < 2) return [];
    const r = Math.hypot(c[1].x - c[0].x, c[1].y - c[0].y), up = c[0].y < c[1].y, f = [LN([c[0], c[1]], s, DASH)];
    [0.236, 0.382, 0.5, 0.618, 0.786, 1].forEach(k => { f.push({ type: "arc", ignoreEvent: true, attrs: { x: c[1].x, y: c[1].y, r: r * k, startAngle: up ? Math.PI : 0, endAngle: up ? 2 * Math.PI : Math.PI }, styles: { color: alpha(s.color, k === 1 ? 1 : .6), size: 1 } }); f.push(TX(c[1].x + 3, c[1].y + (up ? -r * k : r * k), nf(k, 3), s)); });
    return f;
  });
  reg("tkFibWedge", 4, ({ coordinates: c, overlay: o }) => {
    const s = sty(o); if (c.length < 2) return [];
    const f = [LN([c[0], c[1]], s)]; if (c.length < 3) return f;
    f.push(LN([c[0], c[2]], s));
    const r = Math.hypot(c[1].x - c[0].x, c[1].y - c[0].y), a1 = Math.atan2(c[1].y - c[0].y, c[1].x - c[0].x), a2 = Math.atan2(c[2].y - c[0].y, c[2].x - c[0].x);
    [0.236, 0.382, 0.5, 0.618, 0.786, 1].forEach(k => f.push({ type: "arc", ignoreEvent: true, attrs: { x: c[0].x, y: c[0].y, r: r * k, startAngle: Math.min(a1, a2), endAngle: Math.max(a1, a2) }, styles: { color: alpha(s.color, .7), size: 1 } }));
    return f;
  });
  reg("tkPitchfan", 4, ({ coordinates: c, overlay: o, bounding: bd }) => {
    const s = sty(o); if (c.length < 2) return [];
    const f = [LN([c[0], c[1]], s, DASH)]; if (c.length < 3) return f;
    f.push(LN([c[1], c[2]], s, DASH));
    [0, 0.382, 0.5, 0.618, 1].forEach(k => { const p = { x: c[1].x + (c[2].x - c[1].x) * k, y: c[1].y + (c[2].y - c[1].y) * k }; f.push(LNi([c[0], extendTo(c[0], p, bd)], s, { color: alpha(s.color, k === 0.5 ? 1 : .6) })); });
    return f;
  });
  reg("tkGannBox", 3, ({ coordinates: c, overlay: o }) => {
    const s = sty(o); if (c.length < 2) return [];
    const x = Math.min(c[0].x, c[1].x), y = Math.min(c[0].y, c[1].y), w = Math.abs(c[1].x - c[0].x), h = Math.abs(c[1].y - c[0].y);
    const f = [{ type: "rect", attrs: { x, y, width: w, height: h }, styles: { style: "stroke_fill", color: alpha(s.color, .06), borderColor: s.color, borderSize: 1 } }];
    [0.25, 0.382, 0.5, 0.618, 0.75].forEach(k => { f.push(LNi([{ x: x + w * k, y }, { x: x + w * k, y: y + h }], s, { color: alpha(s.color, .5) }), LNi([{ x, y: y + h * k }, { x: x + w, y: y + h * k }], s, { color: alpha(s.color, .5) })); f.push(TX(x + w * k, y - 8, nf(k, 3), s, {}, "center")); });
    f.push(LNi([{ x, y }, { x: x + w, y: y + h }], s, DASH), LNi([{ x, y: y + h }, { x: x + w, y }], s, DASH));
    return f;
  });
  reg("tkGannSq", 3, ({ coordinates: c, overlay: o }) => {
    const s = sty(o); if (c.length < 2) return [];
    const d = Math.max(Math.abs(c[1].x - c[0].x), Math.abs(c[1].y - c[0].y)), sx = Math.sign(c[1].x - c[0].x) || 1, sy = Math.sign(c[1].y - c[0].y) || 1;
    const x = sx > 0 ? c[0].x : c[0].x - d, y = sy > 0 ? c[0].y : c[0].y - d, f = [{ type: "rect", attrs: { x, y, width: d, height: d }, styles: { style: "stroke", borderColor: s.color, borderSize: 1 } }];
    [1 / 3, 2 / 3].forEach(k => f.push(LNi([{ x: x + d * k, y }, { x: x + d * k, y: y + d }], s, { color: alpha(s.color, .5) }), LNi([{ x, y: y + d * k }, { x: x + d, y: y + d * k }], s, { color: alpha(s.color, .5) })));
    f.push(LNi([{ x, y }, { x: x + d, y: y + d }], s), LNi([{ x, y: y + d }, { x: x + d, y }], s), { type: "circle", ignoreEvent: true, attrs: { x: x + d / 2, y: y + d / 2, r: d / 2 }, styles: { style: "stroke", borderColor: alpha(s.color, .5), borderSize: 1 } });
    return f;
  });
  reg("tkGannFan", 3, ({ coordinates: c, overlay: o, bounding: bd }) => {
    const s = sty(o); if (c.length < 2) return [];
    const dx = c[1].x - c[0].x, dy = c[1].y - c[0].y, f = [];
    [[1, 8], [1, 4], [1, 3], [1, 2], [1, 1], [2, 1], [3, 1], [4, 1], [8, 1]].forEach(([a, b]) => { const p = { x: c[0].x + dx * (b >= a ? 1 : a / b) / (b >= a ? 1 : 1), y: c[0].y + dy * (a / b) }; const q = b > a ? { x: c[0].x + dx, y: c[0].y + dy * a / b } : { x: c[0].x + dx * b / a, y: c[0].y + dy }; const e = extendTo(c[0], a === b ? c[1] : q, bd); f.push(LN([c[0], e], s, { color: alpha(s.color, a === b ? 1 : .55) }), TX((a === b ? c[1] : q).x + 4, (a === b ? c[1] : q).y, a + "x" + b, s)); });
    return f;
  });
  // patrones
  function pathFig(labels, opt) {
    opt = opt || {};
    return ({ coordinates: c, overlay: o }) => {
      const s = sty(o), f = []; if (c.length < 2) return [];
      if (opt.fill) opt.fill.forEach(t => { if (t.every(i => c[i])) f.push(POLY(t.map(i => c[i]), s, .12)); });
      f.push(LN(c, s));
      if (opt.dash) opt.dash.forEach(([a, b, num]) => { if (c[a] && c[b]) { f.push(LNi([c[a], c[b]], s, DASH)); if (num) { const v = num(o.points); if (v) f.push(TX((c[a].x + c[b].x) / 2, (c[a].y + c[b].y) / 2, v, s, { color: "#fff", backgroundColor: alpha(s.color, .85), paddingLeft: 4, paddingRight: 4, paddingTop: 2, paddingBottom: 2, borderRadius: 3 }, "center")); } } });
      c.forEach((p, i) => { if (!labels[i]) return; const up = i > 0 ? p.y <= c[i - 1].y : (c[1] ? p.y <= c[1].y : true), z = s.lsz || 12; f.push(TX(p.x, p.y + (up ? -(z + 2) : z + 2), labels[i], s, { weight: 700, size: z, color: s.tcolor || s.color }, "center")); });
      if (opt.neck && c[opt.neck[0]] && c[opt.neck[1]]) f.push(LNi([c[opt.neck[0]], c[opt.neck[1]]], s, { size: 2 }));
      return f;
    };
  }
  const rv = (p, a, b, c2, d) => { const x = Math.abs(p[b].value - p[a].value), y = Math.abs(p[d].value - p[c2].value); return x ? nf(y / x, 3) : null; };
  reg("tkXABCD", 6, pathFig(["X", "A", "B", "C", "D"], { fill: [[0, 1, 2], [2, 3, 4]], dash: [[0, 2, p => rv(p, 0, 1, 1, 2)], [1, 3, p => p[3] && rv(p, 1, 2, 2, 3)], [2, 4, p => p[4] && rv(p, 2, 3, 3, 4)], [0, 4, p => p[4] && rv(p, 0, 1, 1, 4)]] }));
  reg("tkCypher", 6, pathFig(["X", "A", "B", "C", "D"], { fill: [[0, 1, 2], [2, 3, 4]], dash: [[0, 2, p => rv(p, 0, 1, 1, 2)], [1, 3, p => p[3] && rv(p, 0, 1, 2, 3)], [0, 4, p => p[4] && rv(p, 0, 3, 3, 4)]] }));
  reg("tkABCD", 5, pathFig(["A", "B", "C", "D"], { dash: [[0, 2, p => rv(p, 0, 1, 1, 2)], [1, 3, p => p[3] && rv(p, 1, 2, 2, 3)]] }));
  reg("tkHS", 8, pathFig(["", "Hombro izq.", "", "Cabeza", "", "Hombro der.", ""], { fill: [[1, 2, 4, 5]], neck: [2, 4] }));
  reg("tkTriPat", 5, pathFig(["A", "B", "C", "D"], { fill: [[0, 1, 3, 2]], dash: [[0, 2], [1, 3]] }));
  reg("tkThreeDrives", 8, pathFig(["", "1", "", "2", "", "3", ""], {}));
  reg("tkEw5", 7, pathFig(["(0)", "(1)", "(2)", "(3)", "(4)", "(5)"]));
  reg("tkEwABC", 5, pathFig(["", "(A)", "(B)", "(C)"]));
  reg("tkEwTri", 7, pathFig(["", "(A)", "(B)", "(C)", "(D)", "(E)"]));
  reg("tkEwWXY", 5, pathFig(["", "(W)", "(X)", "(Y)"]));
  reg("tkEwWXYXZ", 7, pathFig(["", "(W)", "(X)", "(Y)", "(X)", "(Z)"]));
  reg("tkCyclic", 3, ({ coordinates: c, overlay: o, bounding: bd }) => {
    const s = sty(o); if (c.length < 2) return [];
    const dx = Math.abs(c[1].x - c[0].x), f = [LN([c[0], c[1]], s, DASH)]; if (dx < 3) return f;
    for (let x = c[0].x % dx; x < bd.width; x += dx) f.push(LNi([{ x, y: 0 }, { x, y: bd.height }], s, { color: alpha(s.color, .6) }));
    return f;
  });
  reg("tkTimeCycles", 3, ({ coordinates: c, overlay: o, bounding: bd }) => {
    const s = sty(o); if (c.length < 2) return [];
    const d = Math.abs(c[1].x - c[0].x), f = []; if (d < 3) return [LN([c[0], c[1]], s)];
    for (let x = Math.min(c[0].x, c[1].x) - d * Math.floor(Math.min(c[0].x, c[1].x) / d); x < bd.width + d; x += d) f.push({ type: "arc", attrs: { x: x + d / 2, y: c[0].y, r: d / 2, startAngle: Math.PI, endAngle: 2 * Math.PI }, styles: { color: s.color, size: s.width } });
    return f;
  });
  reg("tkSine", 3, ({ coordinates: c, overlay: o, bounding: bd }) => {
    const s = sty(o); if (c.length < 2) return [];
    const half = Math.abs(c[1].x - c[0].x) || 1, amp = (c[1].y - c[0].y) / 2, y0 = (c[0].y + c[1].y) / 2, pts = [];
    for (let x = 0; x <= bd.width; x += 3) pts.push({ x, y: y0 - amp * Math.cos(Math.PI * (x - c[0].x) / half) });
    return [LN(pts, s)];
  });
  // previsión y medición
  reg("tkForecast", 3, ({ coordinates: c, overlay: o }) => {
    const s = sty(o); if (c.length < 2) return [];
    const p = o.points, dp = p[1].value - p[0].value, pct = p[0].value ? dp / p[0].value * 100 : 0, bars = Math.round(Math.abs((p[1].timestamp || 0) - (p[0].timestamp || 0)) / (TF_MS[CUR_TF] || 3e5));
    return [LN([c[0], c[1]], s, DASH), { type: "circle", ignoreEvent: true, attrs: { x: c[1].x, y: c[1].y, r: 4 }, styles: { style: "fill", color: s.color } },
      TX(c[1].x + 8, c[1].y, `Previsión ${pct >= 0 ? "+" : "−"}${nf(Math.abs(pct), 2)} % · ${fmtP(p[1].value)} · ${bars} velas`, s, { color: "#fff", backgroundColor: s.color, paddingLeft: 6, paddingRight: 6, paddingTop: 3, paddingBottom: 3, borderRadius: 4 })];
  });
  reg("tkAvwap", 2, ({ coordinates: c, overlay: o, chart, xAxis, yAxis }) => {
    const s = sty(o); if (!c.length || !chart || !xAxis || !yAxis) return [];
    const L = chart.getDataList(), i0 = L.findIndex(k => k.timestamp >= o.points[0].timestamp); if (i0 < 0) return [];
    let pv = 0, vv = 0; const pts = [];
    for (let i = i0; i < L.length; i++) { const k = L[i], v = k.volume || 1, tp = (k.high + k.low + k.close) / 3; pv += tp * v; vv += v; pts.push({ x: xAxis.convertTimestampToPixel(k.timestamp), y: yAxis.convertToPixel(pv / vv) }); }
    const last = pts[pts.length - 1];
    return [LN(pts, s, { size: Math.max(1.5, s.width) }), { type: "circle", ignoreEvent: true, attrs: { x: c[0].x, y: c[0].y, r: 3.5 }, styles: { style: "fill", color: s.color } }, TX(last.x + 6, last.y, "VWAP anclado", s, { color: s.color, weight: 600 })];
  }, { needDefaultXAxisFigure: true });
  /* ---------- herramientas nuevas (28 nov): las que tiene TradingView y faltaban ---------- */
  const PHI = (1 + Math.sqrt(5)) / 2;
  // Espiral de Fibonacci: centro y un punto del radio; la espiral áurea crece φ cada cuarto de vuelta
  reg("tkFibSpiral", 3, ({ coordinates: c, overlay: o }) => {
    const s = sty(o); if (c.length < 2) return [];
    const r0 = Math.hypot(c[1].x - c[0].x, c[1].y - c[0].y), a0 = Math.atan2(c[1].y - c[0].y, c[1].x - c[0].x); if (r0 < 2) return [];
    const pts = [];
    for (let t = -6 * Math.PI; t <= 2.5 * Math.PI; t += 0.05) { const r = r0 * Math.pow(PHI, t * 2 / Math.PI); if (r > 4000) break; if (r < 0.5) continue; pts.push({ x: c[0].x + r * Math.cos(a0 + t), y: c[0].y + r * Math.sin(a0 + t) }); }
    return [LN(pts, s), LNi([c[0], c[1]], s, DASH)];
  });
  // Cuadrado de Gann (libre): rejilla en octavos, diagonales y los ángulos 1×2 y 2×1 desde cada esquina de abajo
  reg("tkGannSquare", 3, ({ coordinates: c, overlay: o }) => {
    const s = sty(o); if (c.length < 2) return [];
    const x = Math.min(c[0].x, c[1].x), y = Math.min(c[0].y, c[1].y), w = Math.abs(c[1].x - c[0].x), h = Math.abs(c[1].y - c[0].y);
    const f = [{ type: "rect", attrs: { x, y, width: w, height: h }, styles: { style: "stroke_fill", color: alpha(s.color, .05), borderColor: s.color, borderSize: 1 } }];
    for (let k = 1; k < 8; k++) { const a = k === 4 ? .7 : .35; f.push(LNi([{ x: x + w * k / 8, y }, { x: x + w * k / 8, y: y + h }], s, { color: alpha(s.color, a), size: 1 }), LNi([{ x, y: y + h * k / 8 }, { x: x + w, y: y + h * k / 8 }], s, { color: alpha(s.color, a), size: 1 })); }
    f.push(LNi([{ x, y: y + h }, { x: x + w, y }], s), LNi([{ x, y }, { x: x + w, y: y + h }], s));
    [[.5, 1], [1, .5]].forEach(([kx, ky]) => { f.push(LNi([{ x, y: y + h }, { x: x + w * kx, y: y + h - h * ky }], s, Object.assign({ color: alpha(s.color, .6) }, DASH)), LNi([{ x: x + w, y: y + h }, { x: x + w - w * kx, y: y + h - h * ky }], s, Object.assign({ color: alpha(s.color, .6) }, DASH))); });
    return f;
  });
  // Sector: centro, inicio del arco y final
  reg("tkSector", 4, ({ coordinates: c, overlay: o }) => {
    const s = sty(o); if (c.length < 2) return [];
    const r = Math.hypot(c[1].x - c[0].x, c[1].y - c[0].y), a1 = Math.atan2(c[1].y - c[0].y, c[1].x - c[0].x);
    if (c.length < 3) return [LN([c[0], c[1]], s)];
    let a2 = Math.atan2(c[2].y - c[0].y, c[2].x - c[0].x); let d = a2 - a1; while (d <= -Math.PI) d += 2 * Math.PI; while (d > Math.PI) d -= 2 * Math.PI;
    const pts = [c[0]]; for (let i = 0; i <= 40; i++) { const a = a1 + d * i / 40; pts.push({ x: c[0].x + r * Math.cos(a), y: c[0].y + r * Math.sin(a) }); }
    const deg = Math.abs(d * 180 / Math.PI);
    return [{ type: "polygon", attrs: { coordinates: pts }, styles: { style: s.fill ? "stroke_fill" : "stroke", color: fillCol(s), borderColor: s.color, borderSize: s.width } }, TX(c[0].x + 6, c[0].y - 10, nf(deg, 1) + "°", s, { color: s.color, weight: 600 })];
  });
  // velas de la serie que caen entre dos tiempos
  const barsIn = (chart, t0, t1) => { const L = chart.getDataList(), a = Math.min(t0, t1), b = Math.max(t0, t1); return L.filter(k => k.timestamp >= a && k.timestamp <= b); };
  const candleFigs = (list, xAt, yAt, bw, s, a) => {
    const f = [], up = alpha(upC(), a), dn = alpha(downC(), a);
    list.forEach((k, i) => { const x = xAt(i), yo = yAt(k.open), yc = yAt(k.close), col = k.close >= k.open ? up : dn;
      f.push({ type: "line", ignoreEvent: true, attrs: { coordinates: [{ x, y: yAt(k.high) }, { x, y: yAt(k.low) }] }, styles: { color: col, size: 1 } },
        { type: "rect", ignoreEvent: true, attrs: { x: x - bw / 2, y: Math.min(yo, yc), width: Math.max(1, bw), height: Math.max(1, Math.abs(yc - yo)) }, styles: { style: "fill", color: col } }); });
    return f;
  };
  // Patrón de barras: eliges un tramo de velas (2 puntos) y dónde copiarlo (3.er punto)
  reg("tkBarPattern", 4, ({ coordinates: c, overlay: o, chart, yAxis }) => {
    const s = sty(o); if (c.length < 2 || !chart || !yAxis) return [];
    const p = o.points, src = barsIn(chart, p[0].timestamp, p[1].timestamp), bs = (chart.getBarSpace() || {}).bar || 6, bw = Math.max(1, bs * .7);
    const x0 = Math.min(c[0].x, c[1].x), x1 = Math.max(c[0].x, c[1].x), hi = Math.max(...src.map(k => k.high), -Infinity), lo = Math.min(...src.map(k => k.low), Infinity);
    const f = src.length ? [{ type: "rect", attrs: { x: x0 - bs / 2, y: yAxis.convertToPixel(hi), width: x1 - x0 + bs, height: yAxis.convertToPixel(lo) - yAxis.convertToPixel(hi) }, styles: { style: "stroke_fill", color: alpha(s.color, .06), borderColor: alpha(s.color, .6), borderSize: 1, borderStyle: "dashed", borderDashedValue: [4, 4] } }] : [LN([c[0], c[1]], s)];
    if (c.length >= 3 && src.length) { const off = p[2].value - src[0].open; f.push(...candleFigs(src, i => c[2].x + i * bs, v => yAxis.convertToPixel(v + off), bw, s, .55)); f.push(TX(c[2].x, c[2].y - 14, "Patrón de barras · " + src.length + " velas", s, { color: s.color, weight: 600 })); }
    return f;
  }, { needDefaultXAxisFigure: true });
  // Ghost feed: marcas el camino que crees que hará el precio y lo dibuja como velas (hasta 6 puntos)
  reg("tkGhost", 7, ({ coordinates: c, overlay: o, chart, yAxis }) => {
    const s = sty(o); if (c.length < 2 || !chart || !yAxis) return c.length ? [] : [];
    const bs = (chart.getBarSpace() || {}).bar || 6, bw = Math.max(1, bs * .7), list = [], xs = [];
    for (let i = 1; i < c.length; i++) {
      const a = c[i - 1], b = c[i], n = Math.max(1, Math.round(Math.abs(b.x - a.x) / bs)), va = yAxis.convertFromPixel(a.y), vb = yAxis.convertFromPixel(b.y);
      for (let j = 1; j <= n; j++) { const op = va + (vb - va) * (j - 1) / n, cl = va + (vb - va) * j / n, sp = Math.abs(cl - op) * .45 + Math.abs(vb - va) * .02;
        list.push({ open: op, close: cl, high: Math.max(op, cl) + sp * (j % 2 ? .6 : 1), low: Math.min(op, cl) - sp * (j % 3 ? .8 : .4) }); xs.push(a.x + (b.x - a.x) * j / n); }
    }
    return [LN(c, s, Object.assign({ color: alpha(s.color, .35) }, DASH))].concat(candleFigs(list, i => xs[i], v => yAxis.convertToPixel(v), bw, s, .5)); // su recorrido se puede pulsar para elegirla
  }, { needDefaultXAxisFigure: false });
  // Perfil de volumen: de rango fijo (2 puntos) o anclado (desde un punto hasta la última vela)
  function vpFigs(c, o, chart, yAxis, xAxis, anchored) {
    const s = sty(o); if (!c.length || !chart || !yAxis || !xAxis) return [];
    const L = chart.getDataList(), p = o.points; if (!L.length) return [];
    const t1 = anchored ? L[L.length - 1].timestamp : (p[1] ? p[1].timestamp : p[0].timestamp), src = barsIn(chart, p[0].timestamp, t1);
    if (src.length < 2) return anchored ? [{ type: "circle", ignoreEvent: true, attrs: { x: c[0].x, y: c[0].y, r: 4 }, styles: { style: "fill", color: s.color } }] : [];
    const N = 24, hi = Math.max(...src.map(k => k.high)), lo = Math.min(...src.map(k => k.low)), st = (hi - lo) / N || 1, up = new Array(N).fill(0), dn = new Array(N).fill(0);
    src.forEach(k => { const v = k.volume || 1, a = Math.max(0, Math.min(N - 1, Math.floor((k.low - lo) / st))), b = Math.max(0, Math.min(N - 1, Math.floor((k.high - lo) / st))), each = v / (b - a + 1); for (let i = a; i <= b; i++) (k.close >= k.open ? up : dn)[i] += each; });
    const tot = up.map((u, i) => u + dn[i]), mx = Math.max(...tot) || 1, poc = tot.indexOf(mx);
    // zona de valor: 70 % del volumen alrededor del POC
    let va0 = poc, va1 = poc, acc = tot[poc]; const all = tot.reduce((a, b) => a + b, 0);
    while (acc < all * .7 && (va0 > 0 || va1 < N - 1)) { const dnv = va0 > 0 ? tot[va0 - 1] : -1, upv = va1 < N - 1 ? tot[va1 + 1] : -1; if (upv >= dnv) acc += tot[++va1]; else acc += tot[--va0]; }
    const xa = xAxis.convertTimestampToPixel(src[0].timestamp), xb = xAxis.convertTimestampToPixel(src[src.length - 1].timestamp), W = Math.max(40, Math.min(220, (xb - xa) * (anchored ? .35 : .6)));
    const f = [], cu = upC(), cd = downC(), y = v => yAxis.convertToPixel(v), right = anchored;
    if (!anchored) f.push({ type: "rect", attrs: { x: xa, y: y(hi), width: Math.max(2, xb - xa), height: y(lo) - y(hi) }, styles: { style: "stroke_fill", color: alpha(s.color, .04), borderColor: alpha(s.color, .4), borderSize: 1 } });
    for (let i = 0; i < N; i++) {
      const yt = y(lo + st * (i + 1)), yb = y(lo + st * i), hgt = Math.max(1, yb - yt - 1), inVa = i >= va0 && i <= va1, wu = W * up[i] / mx, wd = W * dn[i] / mx;
      const x0 = right ? xb - wu - wd : xa;
      f.push({ type: "rect", attrs: { x: x0, y: yt, width: wu, height: hgt }, styles: { style: "fill", color: alpha(cu, inVa ? .55 : .25) } },
        { type: "rect", attrs: { x: x0 + wu, y: yt, width: wd, height: hgt }, styles: { style: "fill", color: alpha(cd, inVa ? .55 : .25) } });
    }
    const yp = y(lo + st * (poc + .5));
    f.push(LN([{ x: xa, y: yp }, { x: xb, y: yp }], s, { size: 1.5 }), TX(right ? xb + 4 : xa + W + 4, yp, "POC " + fmtP(lo + st * (poc + .5)), s, { color: s.color, weight: 600 }));
    if (anchored) f.push({ type: "circle", attrs: { x: c[0].x, y: c[0].y, r: 4 }, styles: { style: "fill", color: s.color } }, LNi([{ x: xa, y: 0 }, { x: xa, y: 4000 }], s, Object.assign({ color: alpha(s.color, .35) }, DASH)));
    return f;
  }
  reg("tkVPFixed", 3, ({ coordinates: c, overlay: o, chart, yAxis, xAxis }) => c.length < 2 ? [LN(c.concat(c), sty(o))] : vpFigs(c, o, chart, yAxis, xAxis, false), { needDefaultXAxisFigure: true });
  reg("tkVPAnchor", 2, ({ coordinates: c, overlay: o, chart, yAxis, xAxis }) => vpFigs(c, o, chart, yAxis, xAxis, true), { needDefaultXAxisFigure: true });
  // Fijar: una chincheta con su nota encima
  reg("tkPin", 2, ({ coordinates: c, overlay: o }) => {
    const s = sty(o), x = c[0].x, y = c[0].y, f = [{ type: "polygon", attrs: { coordinates: [{ x, y }, { x: x - 6, y: y - 14 }, { x: x + 6, y: y - 14 }] }, styles: { style: "fill", color: s.color } }, { type: "circle", attrs: { x, y: y - 17, r: 7 }, styles: { style: "fill", color: s.color } }, { type: "circle", ignoreEvent: true, attrs: { x, y: y - 17, r: 2.6 }, styles: { style: "fill", color: "#fff" } }];
    if (s.text) f.push({ type: "text", attrs: { x, y: y - 30, text: s.text, align: "center", baseline: "bottom" }, styles: boxSt(s) });
    return f;
  }, { needDefaultXAxisFigure: false });
  // Tabla: filas separadas con «;» y columnas con «,» (en el texto del dibujo)
  reg("tkTable", 2, ({ coordinates: c, overlay: o }) => {
    const s = sty(o), rows = (s.text || "Mercado,Entrada,Stop;—,—,—").split(";").map(r => r.split(",").map(x => x.trim())).slice(0, 12), nc = Math.max(...rows.map(r => r.length)), fs = Math.max(10, Math.min(18, s.size || 12)), ch0 = fs * .62, rh = fs + 10;
    const cw = []; for (let j = 0; j < nc; j++) cw[j] = Math.max(36, ...rows.map(r => ((r[j] || "").length * ch0) + 16));
    const W = cw.reduce((a, b) => a + b, 0), H = rh * rows.length, x0 = c[0].x, y0 = c[0].y, p = pal(), f = [{ type: "rect", attrs: { x: x0, y: y0, width: W, height: H }, styles: { style: "stroke_fill", color: alpha(s.color, .08), borderColor: s.color, borderSize: 1 } }];
    f.push({ type: "rect", ignoreEvent: true, attrs: { x: x0, y: y0, width: W, height: rh }, styles: { style: "fill", color: alpha(s.color, .22) } });
    rows.forEach((r, i) => { if (i) f.push(LNi([{ x: x0, y: y0 + rh * i }, { x: x0 + W, y: y0 + rh * i }], s, { color: alpha(s.color, .4), size: 1 })); let x = x0; for (let j = 0; j < nc; j++) { f.push(TX(x + 8, y0 + rh * i + rh / 2, r[j] || "", s, { color: p.tinta, size: fs, family: "Inter, sans-serif", weight: i ? 500 : 700 })); x += cw[j]; if (j < nc - 1 && i === 0) f.push(LNi([{ x, y: y0 }, { x, y: y0 + H }], s, { color: alpha(s.color, .4), size: 1 })); } });
    return f;
  }, { needDefaultXAxisFigure: false });
  // Imagen: tu imagen (se reduce a 800 px) dentro de un rectángulo
  const IMGS = {};
  KC.registerFigure({
    name: "tkImg", checkEventOn: (c, a) => c.x >= a.x && c.x <= a.x + a.width && c.y >= a.y && c.y <= a.y + a.height,
    draw: (ctx, a) => {
      let im = IMGS[a.src]; if (!im) { im = IMGS[a.src] = new Image(); im.onload = () => { try { (window.TkChart && TkChart.all || []).forEach(i => i.X && i.X.ch && i.X.ch.resize()); } catch (e) { /* nada */ } }; im.src = a.src; }
      if (im.complete && im.naturalWidth) ctx.drawImage(im, a.x, a.y, a.width, a.height); else { ctx.strokeStyle = "rgba(128,128,128,.6)"; ctx.strokeRect(a.x, a.y, a.width, a.height); }
    }
  });
  reg("tkImage", 3, ({ coordinates: c, overlay: o }) => {
    if (c.length < 2) return [];
    const s = sty(o), ed = o.extendData || {}, x = Math.min(c[0].x, c[1].x), y = Math.min(c[0].y, c[1].y), w = Math.abs(c[1].x - c[0].x), h = Math.abs(c[1].y - c[0].y);
    return ed.img ? [{ type: "tkImg", attrs: { x, y, width: w, height: h, src: ed.img } }] : [{ type: "rect", attrs: { x, y, width: w, height: h }, styles: { style: "stroke", borderColor: s.color, borderSize: 1, borderStyle: "dashed", borderDashedValue: [4, 4] } }];
  });
  // formas
  reg("tkArrowMarker", 3, ({ coordinates: c, overlay: o }) => {
    const s = sty(o); if (c.length < 2) return [];
    const a = Math.atan2(c[1].y - c[0].y, c[1].x - c[0].x), L = Math.hypot(c[1].x - c[0].x, c[1].y - c[0].y), hw = Math.min(14, L / 3), sw = hw / 2.4, head = Math.min(L * .45, hw * 1.8);
    const P = (d, w) => ({ x: c[0].x + Math.cos(a) * d - Math.sin(a) * w, y: c[0].y + Math.sin(a) * d + Math.cos(a) * w });
    return [{ type: "polygon", attrs: { coordinates: [P(0, -sw), P(L - head, -sw), P(L - head, -hw), P(L, 0), P(L - head, hw), P(L - head, sw), P(0, sw)] }, styles: { style: "fill", color: s.color } }];
  });
  function markFig(up) {
    return ({ coordinates: c, overlay: o }) => {
      const s = sty(o), x = c[0].x, y = c[0].y, d = up ? 1 : -1, w = 9, h = 22;
      const f = [{ type: "polygon", attrs: { coordinates: [{ x, y }, { x: x + w, y: y + d * 10 }, { x: x + 4, y: y + d * 10 }, { x: x + 4, y: y + d * h }, { x: x - 4, y: y + d * h }, { x: x - 4, y: y + d * 10 }, { x: x - w, y: y + d * 10 }] }, styles: { style: "fill", color: s.color } }];
      if (s.text) f.push(TX(x, y + d * (h + 10), s.text, s, { color: s.color, size: s.size || 12, weight: 600, family: "Inter, sans-serif" }, "center"));
      return f;
    };
  }
  reg("tkArrowUp", 2, markFig(true), { needDefaultXAxisFigure: false }); reg("tkArrowDown", 2, markFig(false), { needDefaultXAxisFigure: false });
  reg("tkRotRect", 4, ({ coordinates: c, overlay: o }) => {
    const s = sty(o); if (c.length < 2) return [];
    if (c.length < 3) return [LN([c[0], c[1]], s)];
    const dx = c[1].x - c[0].x, dy = c[1].y - c[0].y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, w = (c[2].x - c[0].x) * nx + (c[2].y - c[0].y) * ny;
    const pts = [c[0], c[1], { x: c[1].x + nx * w, y: c[1].y + ny * w }, { x: c[0].x + nx * w, y: c[0].y + ny * w }];
    return [{ type: "polygon", attrs: { coordinates: pts }, styles: { style: s.fill ? "stroke_fill" : "stroke", color: fillCol(s), borderColor: s.color, borderSize: s.width } }];
  });
  reg("tkEllipse", 3, ({ coordinates: c, overlay: o }) => {
    const s = sty(o); if (c.length < 2) return [];
    const rx = Math.abs(c[1].x - c[0].x), ry = Math.abs(c[1].y - c[0].y), pts = [];
    for (let i = 0; i <= 64; i++) { const t = i / 64 * 2 * Math.PI; pts.push({ x: c[0].x + rx * Math.cos(t), y: c[0].y + ry * Math.sin(t) }); }
    return [{ type: "polygon", attrs: { coordinates: pts }, styles: { style: s.fill ? "stroke_fill" : "stroke", color: fillCol(s), borderColor: s.color, borderSize: s.width } }];
  });
  const bez = (p0, p1, p2, p3) => { const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40, u = 1 - t; pts.push(p3 ? { x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x, y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y } : { x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x, y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y }); } return pts; };
  reg("tkArc", 4, ({ coordinates: c, overlay: o }) => { const s = sty(o); if (c.length < 3) return c.length > 1 ? [LN(c, s)] : []; const m2 = mid(c[0], c[1]), ctl = { x: 2 * c[2].x - m2.x, y: 2 * c[2].y - m2.y }; return [LN(bez(c[0], ctl, c[1]), s)]; });
  reg("tkCurve", 4, ({ coordinates: c, overlay: o }) => { const s = sty(o); if (c.length < 3) return c.length > 1 ? [LN(c, s)] : []; return [LN(bez(c[0], c[2], c[1]), s), LNi([c[0], c[2], c[1]], s, Object.assign({ color: alpha(s.color, .3) }, DASH))]; });
  reg("tkDoubleCurve", 5, ({ coordinates: c, overlay: o }) => { const s = sty(o); if (c.length < 4) return c.length > 1 ? [LN(c, s)] : []; return [LN(bez(c[0], c[2], c[3], c[1]), s)]; });
  // trazos libres (pincel, rotulador, trayecto, polilínea): los puntos van en extendData.pts, relativos al primero
  function freeFig(kind) {
    return ({ overlay: o, chart }) => {
      const s = sty(o), ed = o.extendData || {}, p0 = o.points[0]; if (!chart || !p0 || !ed.pts) return [];
      let px = []; try { px = chart.convertToPixel(ed.pts.map(q => ({ timestamp: p0.timestamp + q[0], value: p0.value + q[1] })), { paneId: "candle_pane" }); } catch (e) { return []; }
      px = px.filter(q => q && isFinite(q.x) && isFinite(q.y)); if (px.length < 2) return [];
      const f = [];
      if (kind === "hl") f.push({ type: "line", attrs: { coordinates: px }, styles: { color: alpha(s.color, .35), size: Math.max(10, s.width * 6), style: "solid" } });
      else f.push({ type: "line", attrs: { coordinates: ed.closed ? px.concat([px[0]]) : px }, styles: lineSt(s) });
      if (kind === "path") { const a = px[px.length - 2], b = px[px.length - 1], ang = Math.atan2(b.y - a.y, b.x - a.x), L = 10 + s.width * 2; f.push({ type: "polygon", ignoreEvent: true, attrs: { coordinates: [b, { x: b.x - L * Math.cos(ang - .45), y: b.y - L * Math.sin(ang - .45) }, { x: b.x - L * Math.cos(ang + .45), y: b.y - L * Math.sin(ang + .45) }] }, styles: { style: "fill", color: s.color } }); }
      if (kind === "poly" && ed.closed && s.fill) f.unshift(POLY(px, s, .14));
      return f;
    };
  }
  [["tkBrush", "brush"], ["tkHighlighter", "hl"], ["tkPath", "path"], ["tkPolyline", "poly"]].forEach(([n, k]) => KC.registerOverlay({ name: n, totalStep: 2, needDefaultPointFigure: false, needDefaultXAxisFigure: false, needDefaultYAxisFigure: false, createPointFigures: freeFig(k) }));
  // anotaciones
  const boxSt = (s, o) => textSt(s, Object.assign({ color: pal().tinta, backgroundColor: pal().card, borderColor: s.color, borderSize: 1, borderRadius: 6, paddingLeft: 8, paddingRight: 8, paddingTop: 6, paddingBottom: 6, size: s.size || 13 }, o || {}));
  reg("tkNote", 2, ({ coordinates: c, overlay: o }) => { const s = sty(o); return [{ type: "circle", attrs: { x: c[0].x, y: c[0].y, r: 5 }, styles: { style: "fill", color: s.color } }, LNi([c[0], { x: c[0].x, y: c[0].y - 18 }], s), { type: "text", attrs: { x: c[0].x, y: c[0].y - 20, text: s.text || "Nota", align: "center", baseline: "bottom" }, styles: boxSt(s) }]; }, { needDefaultXAxisFigure: false });
  reg("tkPriceNote", 3, ({ coordinates: c, overlay: o }) => { const s = sty(o), v = o.points[0] && o.points[0].value, at = c[1] || c[0]; return [{ type: "circle", ignoreEvent: true, attrs: { x: c[0].x, y: c[0].y, r: 3.5 }, styles: { style: "fill", color: s.color } }, LN([c[0], at], s), { type: "text", attrs: { x: at.x, y: at.y, text: (s.text ? s.text + "  " : "") + (v != null ? fmtP(v) : ""), align: "left", baseline: "middle" }, styles: labelSt(s) }]; });
  reg("tkSignpost", 2, ({ coordinates: c, overlay: o }) => { const s = sty(o); return [LN([c[0], { x: c[0].x, y: c[0].y - 34 }], s, { size: 2 }), { type: "circle", ignoreEvent: true, attrs: { x: c[0].x, y: c[0].y, r: 3 }, styles: { style: "fill", color: s.color } }, { type: "text", attrs: { x: c[0].x, y: c[0].y - 36, text: s.text || "Señal", align: "center", baseline: "bottom" }, styles: textSt(s, { color: "#fff", backgroundColor: s.color, borderRadius: 4, paddingLeft: 8, paddingRight: 8, paddingTop: 5, paddingBottom: 5, size: s.size || 12, weight: 600 }) }]; }, { needDefaultXAxisFigure: false });
  reg("tkComment", 2, ({ coordinates: c, overlay: o }) => { const s = sty(o); return [{ type: "polygon", ignoreEvent: true, attrs: { coordinates: [c[0], { x: c[0].x + 8, y: c[0].y - 12 }, { x: c[0].x + 18, y: c[0].y - 12 }] }, styles: { style: "fill", color: s.color } }, { type: "text", attrs: { x: c[0].x, y: c[0].y - 12, text: s.text || "Comentario", align: "left", baseline: "bottom" }, styles: textSt(s, { color: "#fff", backgroundColor: s.color, borderRadius: 10, paddingLeft: 10, paddingRight: 10, paddingTop: 6, paddingBottom: 6, size: s.size || 13 }) }]; }, { needDefaultXAxisFigure: false });
  reg("tkFlag", 2, ({ coordinates: c, overlay: o }) => { const s = sty(o), x = c[0].x, y = c[0].y; const f = [LN([{ x, y }, { x, y: y - 26 }], s, { size: 2 }), { type: "polygon", attrs: { coordinates: [{ x, y: y - 26 }, { x: x + 16, y: y - 21 }, { x, y: y - 15 }] }, styles: { style: "fill", color: s.color } }]; if (s.text) f.push(TX(x + 20, y - 21, s.text, s, { color: s.color, size: s.size || 12, weight: 600 })); return f; }, { needDefaultXAxisFigure: false });
  reg("tkEmoji", 2, ({ coordinates: c, overlay: o }) => { const s = sty(o); return [{ type: "text", attrs: { x: c[0].x, y: c[0].y, text: s.text || "🙂", align: "center", baseline: "middle" }, styles: { color: "#000", size: s.size || 28, family: "Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, sans-serif", weight: 400, backgroundColor: "transparent", borderSize: 0, paddingLeft: 0, paddingRight: 0, paddingTop: 0, paddingBottom: 0 } }]; }, { needDefaultXAxisFigure: false, needDefaultYAxisFigure: false });
  function rangeFig(kind) {
    return ({ coordinates: c, overlay: o }) => {
      if (c.length < 2) return [];
      const s = sty(o), p = o.points, x = Math.min(c[0].x, c[1].x), y = Math.min(c[0].y, c[1].y), w = Math.abs(c[1].x - c[0].x), h = Math.abs(c[1].y - c[0].y);
      const dp = p[1].value - p[0].value, pct = p[0].value ? dp / p[0].value * 100 : 0, dt = (p[1].timestamp || 0) - (p[0].timestamp || 0), bars = Math.round(Math.abs(dt) / (TF_MS[CUR_TF] || 3e5));
      const col = kind === "date" ? s.color : dp >= 0 ? s.color : (CDK() ? "#c6cee0" : "#14213a");
      const f = [{ type: "rect", attrs: { x, y, width: w, height: h }, styles: { style: "fill", color: s.fill === false ? "rgba(0,0,0,0.001)" : alpha(s.fc || col, s.fopSet ? s.fop / 100 : .12) } }]; // pulsar dentro lo elige, como en TradingView
      const midX = x + w / 2, midY = y + h / 2;
      if (kind !== "date") f.push({ type: "line", attrs: { coordinates: [{ x: midX, y: c[0].y }, { x: midX, y: c[1].y }] }, styles: { color: col, size: 1.5 } });
      if (kind !== "price") f.push({ type: "line", attrs: { coordinates: [{ x: c[0].x, y: midY }, { x: c[1].x, y: midY }] }, styles: { color: col, size: 1.5 } });
      const parts = [];
      if (kind !== "date") parts.push((dp >= 0 ? "+" : "−") + nf(Math.abs(dp), CUR_DIGITS) + " (" + (pct >= 0 ? "+" : "−") + nf(Math.abs(pct), 2) + " %)");
      if (kind !== "price") parts.push(bars + " velas · " + dur(dt));
      f.push({ type: "text", ignoreEvent: true, attrs: { x: midX, y: y + h + 6, text: parts.join("  ·  "), align: "center", baseline: "top" }, styles: labelSt({ color: col, size: 12, width: 1, dash: "solid", text: "", fill: true }) });
      return f;
    };
  }
  reg("tkPriceRange", 3, rangeFig("price"));
  reg("tkDateRange", 3, rangeFig("date"));
  reg("tkMeasure", 3, rangeFig("both"));
  reg("tkFibExt", 4, ({ coordinates: c, overlay: o, bounding: b, yAxis }) => {
    const s = sty(o), f = [{ type: "line", attrs: { coordinates: c.slice(0, 3) }, styles: { color: s.color, size: 1, style: "dashed", dashedValue: [4, 4] } }];
    if (c.length < 3 || !yAxis) return f;
    const p = o.points, d = p[1].value - p[0].value;
    [0, 0.618, 1, 1.272, 1.618, 2, 2.618].forEach(k => {
      const v = p[2].value + d * k, yy = yAxis.convertToPixel(v);
      f.push({ type: "line", ignoreEvent: true, attrs: { coordinates: [{ x: c[2].x, y: yy }, { x: b.width, y: yy }] }, styles: { color: alpha(s.color, k === 1 || k === 1.618 ? 1 : .6), size: 1 } });
      f.push({ type: "text", ignoreEvent: true, attrs: { x: c[2].x + 4, y: yy - 2, text: nf(k, 3) + "  (" + fmtP(v) + ")", baseline: "bottom" }, styles: textSt(s, { size: 11, family: NUMF }) });
    });
    return f;
  });
  /* Posición larga y corta, como en TradingView: un clic la pone (stop a 1,5 ATR, objetivo a 2 R y 20 velas de ancho).
     Puntos: [entrada (inicio), stop, objetivo, final (borde derecho)]. Cada asa mueve lo suyo: la entrada cambia el precio
     de entrada y el inicio; el stop y el objetivo, solo su precio; el borde derecho, solo el ancho. Arrastrar la caja la mueve entera.
     Los de práctica y backtesting siguen con 3 puntos (el ancho lo da el segundo). Ajustes en extendData: acc, lot, risk, riskU,
     tpC, slC, tpOp, slOp, lnC, compact, statsAlw, fs. */
  /* Recorrido del precio dentro de una posición larga o corta, como TradingView:
     - la posición entra cuando una vela llega al precio de entrada (o lo salta con un hueco); antes no se oscurece nada;
     - desde la vela siguiente, se cierra en la primera que toca el stop (se mira primero) o el objetivo;
     - si no, sigue abierta con el último cierre dentro de la caja (en la vela de ahora, el precio en vivo).
     Devuelve la zona que se oscurece (de la entrada a ese punto, en la zona del objetivo si va ganando o en la del
     stop si va perdiendo), la línea discontinua de la entrada a ese punto y el resultado en R.
     La usan el dibujo (delante de las velas) y la capa TKPOSBG de grafico3.js (detrás). */
  function posShade(o, chart, xAxis, yAxis) {
    const pts = o.points, ex = o.extendData || {};
    if (!pts || pts.length < 4 || !pts[2] || pts[2].value == null || pts[0].timestamp == null || pts[3].timestamp == null) return null;
    const e = pts[0].value, s = pts[1].value, t = pts[2].value, buy = ex.side !== "sell", risk = Math.abs(e - s);
    if (!risk) return null;
    const L = chart.getDataList() || [], t0 = pts[0].timestamp, t1 = Math.max(t0, pts[3].timestamp);
    let lo = 0, hi = L.length; while (lo < hi) { const m = (lo + hi) >> 1; if (L[m].timestamp < t0) lo = m + 1; else hi = m; }
    let fill = -1, prev = lo > 0 ? L[lo - 1].close : null, end = null, hit = "";
    for (let k = lo; k < L.length; k++) {
      const b = L[k]; if (b.timestamp > t1) break;
      if (fill < 0) {
        if ((b.low <= e && b.high >= e) || (prev != null && ((prev < e && b.low > e) || (prev > e && b.high < e)))) { fill = k; end = { k, v: b.close }; }
        prev = b.close; continue;
      }
      if (buy ? b.low <= s : b.high >= s) { end = { k, v: s }; hit = "sl"; break; }
      if (buy ? b.high >= t : b.low <= t) { end = { k, v: t }; hit = "tp"; break; }
      end = { k, v: b.close };
    }
    if (fill < 0) return { state: "pend" };
    const r = (buy ? end.v - e : e - end.v) / risk, win = r >= 0;
    if (!xAxis || !yAxis) return { state: hit || "open", r };
    const bs = chart.getBarSpace ? chart.getBarSpace() : null, half = bs && bs.bar ? bs.bar / 2 : 3;
    const xBox0 = xAxis.convertTimestampToPixel(t0), xBox1 = Math.max(xBox0 + 12, xAxis.convertTimestampToPixel(pts[3].timestamp));
    const xs = fill === lo && L[lo].timestamp === t0 ? xBox0 : Math.max(xBox0, xAxis.convertToPixel(fill)), xc = xAxis.convertToPixel(end.k);
    const xe = Math.min(xBox1, xc + half), ye = yAxis.convertToPixel(e), yv = yAxis.convertToPixel(end.v);
    const op = win ? (ex.tpOp == null ? 20 : ex.tpOp) : (ex.slOp == null ? 20 : ex.slOp);
    return { state: hit || "open", r, win, rect: xe > xs ? { x: xs, y: Math.min(ye, yv), w: xe - xs, h: Math.abs(yv - ye) } : null,
      color: alpha(win ? (ex.tpC || "#2f9e6e") : (ex.slC || "#e5484d"), Math.min(.9, (op + 25) / 100)),
      line: [{ x: xs, y: ye }, { x: Math.min(xBox1, xc), y: yv }] };
  }
  /* con el oscurecido detrás de las velas, la capa de abajo se vuelve a pintar cuando cambia una posición */
  const POS_SIG = new Map(); let POS_RAF = 0; const POS_CH = new Set();
  function posBackSync(o, chart) {
    const ex = o.extendData || {}, back = ex.shade !== false && ex.shadeZ === "back";
    const sig = back ? JSON.stringify([o.points.map(q => [q.timestamp, q.value]), ex.tpC, ex.slC, ex.tpOp, ex.slOp, ex.side, o.visible]) : "";
    const was = POS_SIG.get(o.id) || ""; if (sig === was) return;
    POS_SIG.set(o.id, sig); POS_CH.add(chart);
    if (!POS_RAF) POS_RAF = requestAnimationFrame(() => { POS_RAF = 0; POS_CH.forEach(c2 => { try { c2.updatePane(0, "candle_pane"); } catch (x) { /* gráfico cerrado */ } }); POS_CH.clear(); });
  }
  /* Lo que mueve la herramienta de posición (como TradingView, pero con lotes reales):
     la cuenta es la tuya (saldo, divisa y riesgo del plan; con un reto de práctica, la del reto; si no, la de práctica),
     salvo lo que cambies en Entradas. Lotes con los datos de MT5 o el contrato habitual del mercado (TKAPP.posLots). */
  function posInfo(ex, chart, e, s, t) {
    ex = ex || {};
    const A = (() => { try { const h = TkChart.current && TkChart.current.hk; return h && h.acct ? h.acct() : null; } catch (x) { return null; } })();
    const T = window.TKAPP, R0 = A && A.ch ? null : (() => { try { return T && T.planRiskBal ? T.planRiskBal() : null; } catch (x) { return null; } })();
    const u0 = R0 && window.TkOperar ? TkOperar.unit(R0.cur) : null; // una cuenta de céntimos, en dólares o euros
    const B = R0 ? { bal: u0 ? R0.bal / u0.k : R0.bal, cur: u0 ? u0.cur : R0.cur, riskPct: R0.risk, src: "cuenta" } : A ? { bal: A.bal, cur: A.cur, riskPct: A.riskPct, src: A.ch ? "reto" : "práctica" } : { bal: 10000, cur: "USD", riskPct: 1, src: "" };
    const cur = String(ex.accCur || B.cur || "USD").toUpperCase(), acc = ex.acc || B.bal || 10000, rk = ex.risk == null ? (B.riskPct != null ? B.riskPct : 1) : ex.risk;
    const riskAmt = ex.riskU === "$" ? rk : acc * rk / 100, risk = Math.abs(e - s), rr = t != null && risk ? Math.abs(t - e) / risk : null;
    let sym = null; try { sym = chart && chart.getSymbol ? (chart.getSymbol() || {}).ticker : null; } catch (x) { /* nada */ }
    if (!sym) try { sym = TkChart.current.X.st.sym; } catch (x) { /* nada */ }
    let L = null; try { L = T && T.posLots && sym ? T.posLots(sym, e, s, riskAmt, cur, ex.lot || null) : null; } catch (x) { L = null; }
    const lots = L && !L.small && L.lots > 0 ? L.lots : null;
    const loss = lots ? lots * L.per : riskAmt, gain = rr == null ? null : lots ? lots * L.per * rr : riskAmt * rr;
    const qty = risk ? riskAmt / (risk * (ex.lot || 1)) : 0;
    return { B, cur, acc, rk, riskAmt, rr, sym, L, lots, loss, gain, qty, money: v => nf(v, 2) + " " + cur };
  }
  KC.registerOverlay({
    name: "tkPos", totalStep: 2, needDefaultPointFigure: true, needDefaultXAxisFigure: false, needDefaultYAxisFigure: true,
    performEventPressedMove: ({ points: P, performPointIndex: i }) => {
      if (!P || P.length < 4) return;
      if (i === 0) { P[1].timestamp = P[0].timestamp; P[2].timestamp = P[0].timestamp; P[3].value = P[0].value; }
      else if (i === 1 || i === 2) P[i].timestamp = P[0].timestamp;
      else if (i === 3) P[3].value = P[0].value;
    },
    createPointFigures: ({ coordinates: c, overlay: o, chart, xAxis, yAxis }) => {
      if (c.length < 2) return [];
      const p = pal(), ex = o.extendData || {}, pts = o.points, four = pts.length >= 4 && c[3];
      const x0 = c[0].x, x1 = four ? Math.max(c[3].x, x0 + 12) : Math.max(c[1].x, x0 + 36), w = x1 - x0;
      const e = pts[0].value, s = pts[1].value, t = pts[2] && pts[2].value != null ? pts[2].value : null;
      const buy = ex.side !== "sell", tpCol = ex.tpC || "#2f9e6e", slCol = ex.slC || "#e5484d";
      const tpA = alpha(tpCol, (ex.tpOp == null ? 20 : ex.tpOp) / 100), slA = alpha(slCol, (ex.slOp == null ? 20 : ex.slOp) / 100);
      const fz = ex.fs || 11, txt = { color: ex.tcolor || p.tinta, size: fz, family: NUMF, backgroundColor: "transparent", borderSize: 0, paddingLeft: 4, paddingRight: 4, paddingTop: 2, paddingBottom: 2 };
      const box = (bg, col) => Object.assign({}, txt, { color: "#ffffff", backgroundColor: col, borderRadius: 3, paddingLeft: 6, paddingRight: 6, paddingTop: 3, paddingBottom: 3 });
      // cada cartel con su fondo, borde y color de texto (Ajustes › Estilo › Carteles); sin tocar, como siempre
      const own3 = (k, base) => { const st = Object.assign({}, base), bg = ex[k + "Bg"], tx = ex[k + "Tx"], bd = ex[k + "BdOn"];
        if (bg) Object.assign(st, { backgroundColor: bg, borderRadius: 3, paddingLeft: 6, paddingRight: 6, paddingTop: 3, paddingBottom: 3 });
        if (tx) st.color = tx;
        if (bd === true) Object.assign(st, { borderColor: ex[k + "Bd"] || p.tinta, borderSize: 1, borderRadius: 3 }); else if (bd === false) st.borderSize = 0;
        return st; };
      const figs = [{ type: "rect", attrs: { x: x0, y: Math.min(c[0].y, c[1].y), width: w, height: Math.abs(c[1].y - c[0].y) }, styles: { style: "fill", color: four || ex.tpC || ex.slC ? slA : p.stopA } }];
      if (t != null && c[2] && !ex.noTp) figs.push({ type: "rect", attrs: { x: x0, y: Math.min(c[0].y, c[2].y), width: w, height: Math.abs(c[2].y - c[0].y) }, styles: { style: "fill", color: four || ex.tpC || ex.slC ? tpA : p.cobA } });
      const label = String(ex[buy ? "nmBuy" : "nmSell"] || "").trim() || (buy ? "COMPRA" : "VENTA"), risk = Math.abs(e - s), rr = t != null && risk ? Math.abs(t - e) / risk : null;
      const pc = v => e ? nf(Math.abs(v - e) / e * 100, 2) + " %" : "";
      // cuánto: tu cuenta, su divisa y lo que arriesgas → lotes, lo que pierdes en el stop y lo que ganas en el objetivo (posInfo)
      const PI = posInfo(ex, chart, e, s, t), { riskAmt, qty, money, lots, L: LT, loss, gain } = PI;
      const UN = LT && LT.u || "lotes", U1 = UN.charAt(0).toUpperCase() + UN.slice(1);
      const lotsTxt = lots ? U1 + ": " + nf(lots, LT.min >= 1 ? 0 : 2) : LT && LT.small ? U1 + ": menos de " + nf(LT.min, LT.min >= 1 ? 0 : 2) : "Cantidad: " + nf(qty, qty < 10 ? 2 : 0);
      const sel = TkChart.__sel === o.id, show = ex.lab !== false && (ex.statsAlw !== false || sel);
      // recorrido del precio desde la entrada (posShade): se oscurece la zona del objetivo si va ganando o la del stop si va perdiendo
      const run = four && t != null && chart ? (() => { try { return posShade(o, chart, xAxis, yAxis); } catch (x) { return null; } })() : null;
      if (four && chart) { try { posBackSync(o, chart); } catch (x) { /* nada */ } }
      if (run && run.rect && ex.shade !== false) {
        if (ex.shadeZ !== "back") figs.push({ type: "rect", ignoreEvent: true, attrs: { x: run.rect.x, y: run.rect.y, width: run.rect.w, height: run.rect.h }, styles: { style: "fill", color: run.color } });
        figs.push({ type: "line", ignoreEvent: true, attrs: { coordinates: run.line }, styles: { color: alpha(ex.lnC || p.tinta, .75), size: 1, style: "dashed", dashedValue: [4, 3] } });
      }
      const on = k => ex[k] !== false; // qué piezas salen en cada cartel (ventana de configuración)
      // textos propios de cada cartel (Ajustes › Estilo › Textos de los carteles); vacío = el de siempre
      const own = (k, d) => { const v = ex[k] == null ? "" : String(ex[k]).trim(); return v || d; };
      const nmTp = own("nmTp", "Objetivo"), nmSl = own("nmSl", "Stop"), note = ex.text == null ? "" : String(ex.text).trim();
      const join = a => a.filter(Boolean).join(" · ");
      const slTxt = ex.compact ? nmSl + ": " + fmtP(s) + (on("lbAmt") ? " · −" + money(loss) : "") : join([nmSl + (on("lbDist") ? ": " + fmtP(Math.abs(s - e)) + (on("lbPct") ? " (" + pc(s) + ")" : "") : on("lbPct") ? ": " + pc(s) : ""), on("lbR") && "−1 R", on("lbAmt") && "Pierdes " + money(loss)]);
      const tpTxt = ex.compact ? nmTp + ": " + fmtP(t) + (on("lbAmt") && rr != null ? " · +" + money(gain) : "") : join([nmTp + (on("lbDist") ? ": " + fmtP(Math.abs(t - e)) + (on("lbPct") ? " (" + pc(t) + ")" : "") : on("lbPct") ? ": " + pc(t) : ""), on("lbR") && rr != null && "+" + nf(rr, 2) + " R", on("lbAmt") && rr != null && "Ganas " + money(gain)]);
      const OM = !!ex.onlyMoney; // «Solo el dinero»: el stop y el objetivo dicen solo lo que pierdes o ganas, y el centro solo los lotes
      const slT = OM ? "−" + money(loss) : slTxt, tpT = OM ? (gain != null ? "+" + money(gain) : "") : tpTxt;
      if (show && on("labSl") && !ex.noSl) figs.push({ type: "text", ignoreEvent: true, attrs: { x: x0 + w / 2, y: c[1].y + (c[1].y > c[0].y ? 3 : -3), text: ex.noSl ? "Sin stop" : slT, align: "center", baseline: c[1].y > c[0].y ? "top" : "bottom" }, styles: own3("sl", four ? box(slA, slCol) : txt) });
      if (show && on("labTp") && t != null && c[2] && !ex.noTp) figs.push({ type: "text", ignoreEvent: true, attrs: { x: x0 + w / 2, y: c[2].y + (c[2].y > c[0].y ? 3 : -3), text: tpT, align: "center", baseline: c[2].y > c[0].y ? "top" : "bottom" }, styles: own3("tp", four ? box(tpA, tpCol) : Object.assign({}, txt, { color: p.cob })) });
      figs.push({ type: "line", ignoreEvent: true, attrs: { coordinates: [{ x: x0, y: c[0].y }, { x: x1, y: c[0].y }] }, styles: { color: ex.lnC || p.tinta, size: 1.5 } });
      if (t != null && c[2]) figs.push({ type: "line", ignoreEvent: true, attrs: { coordinates: [{ x: x0, y: c[2].y }, { x: x1, y: c[2].y }] }, styles: { color: four ? tpCol : "transparent", size: 1 } });
      figs.push({ type: "line", ignoreEvent: true, attrs: { coordinates: [{ x: x0, y: c[1].y }, { x: x1, y: c[1].y }] }, styles: { color: four && !ex.noSl ? slCol : "transparent", size: 1 } });
      const head = ex.result != null ? label + " · " + fmtR(ex.result) : (ex.pend ? (ex.pend === "lim" ? "LÍMITE " : "STOP ") : "") + label + (ex.lots ? " " + nf(ex.lots, 2) : "") + (ex.sim && !ex.pend ? " · PRÁCTICA" : "") + (ex.real ? " · MT5" : "") + (ex.frac && ex.frac < 1 ? " · " + Math.round(ex.frac * 100) + " %" : "") + " · " + (ex.plTxt != null ? ex.plTxt : ex.live != null ? fmtR(ex.live) : fmtP(e));
      if (four) {
        const pnl = !run ? "" : run.state === "pend" ? "Sin entrar: el precio no ha llegado a la entrada" : (run.state === "tp" ? "Cerrada en objetivo: " : run.state === "sl" ? "Cerrada en stop: " : "Abierta: ") + (run.r >= 0 ? "+" : "−") + nf(Math.abs(run.r), 2) + " R";
        const cTxt = ex.compact ? join([on("lbSide") && label, on("lbEntry") && fmtP(e), on("lbQty") && LT && lotsTxt, on("lbRR") && rr != null && "R:B " + nf(rr, 2), on("lbPnl") && pnl, note]) : join([on("lbSide") && label, on("lbEntry") && "Entrada " + fmtP(e), on("lbQty") && lotsTxt, on("lbRR") && rr != null && "Relación riesgo/beneficio: " + nf(rr, 2), on("lbPnl") && pnl, note]);
        const cT = OM ? (on("lbQty") && LT ? lotsTxt : "") + (note ? (on("lbQty") && LT ? " · " : "") + note : "") : cTxt;
        if (show && on("labC") && cT) figs.push({ type: "text", ignoreEvent: true, attrs: { x: x0 + w / 2, y: c[0].y, text: cT, align: "center", baseline: "middle" }, styles: own3("c", Object.assign({}, txt, { backgroundColor: p.card, borderColor: ex.lnC || p.tinta, borderSize: 1, borderRadius: 3, paddingLeft: 6, paddingRight: 6, paddingTop: 3, paddingBottom: 3 })) });
      } else {
        figs.push({ type: "text", ignoreEvent: true, attrs: { x: x1 - 4, y: c[0].y - 3, text: head, align: "right", baseline: "bottom" }, styles: Object.assign({}, txt, ex.result != null ? { color: "#14213a", backgroundColor: p.rot } : {}) });
      }
      return figs;
    }
  });

  /* Posición abierta con los botones de comprar y vender (práctica, backtesting y MT5): como en TradingView, tres líneas
     de lado a lado: la entrada, el stop en rojo y el objetivo en verde, cada una con su etiqueta. Se arrastra cada línea
     por separado (posLnEvents) y la «×» de la etiqueta cierra. Puntos: [entrada, stop, objetivo]. */
  const LN_RED = "#e5484d", LN_GREEN = "#2f9e6e";
  KC.registerOverlay({
    name: "tkPosLn", totalStep: 4, needDefaultPointFigure: false, needDefaultXAxisFigure: false, needDefaultYAxisFigure: true,
    createPointFigures: ({ coordinates: c, overlay: o, bounding: bd }) => {
      if (c.length < 3) return [];
      const p = pal(), ex = o.extendData || {}, pts = o.points, W = bd.width;
      const e = pts[0].value, s = pts[1].value, t = pts[2].value, dir = ex.side === "sell" ? -1 : 1, prot = (s - e) * dir >= 0;
      // la R se mide con el stop del principio (ex.risk). Sin él (MT5), solo si el stop sigue en el lado de la pérdida
      const risk = ex.risk || (prot ? 0 : Math.abs(e - s)), rOf = v => { const r = (v - e) * dir / risk; return " · " + (r > 0 ? "+" : r < 0 ? "−" : "") + nf(Math.abs(r), Math.abs(r % 1) < .005 ? 0 : 1) + " R"; };
      const figs = [];
      const lab = (key, y, text, bg, fg, right) => {
        const w = Math.ceil(text.length * 6.3) + 12, x = Math.max(4, W - (right || 0) - w - 64);
        figs.push({ key, type: "text", attrs: { x, y, text, baseline: "middle" }, styles: { color: fg, size: 11, family: NUMF, weight: 600, backgroundColor: bg, borderColor: bg, borderSize: 1, borderRadius: 3, paddingLeft: 6, paddingRight: 6, paddingTop: 3, paddingBottom: 3 } });
        return x;
      };
      if (ex.pill) { // el riesgo y el objetivo, con un tono muy suave (los carteles y sus botones los pone entradas.js)
        const zone = (y, color) => figs.push({ type: "rect", ignoreEvent: true, attrs: { x: 0, y: Math.min(c[0].y, y), width: W, height: Math.abs(c[0].y - y) }, styles: { style: "fill", color } });
        if (!ex.noSl && !prot) zone(c[1].y, "rgba(229,72,77,.08)"); if (!ex.noTp) zone(c[2].y, "rgba(47,158,110,.08)");
      }
      const line = (key, y, color, size, dash) => {
        figs.push({ key, type: "rect", attrs: { x: 0, y: y - 4, width: W, height: 8 }, styles: { style: "fill", color: "rgba(0,0,0,0)" } }); // zona para cogerla
        figs.push({ key, type: "line", ignoreEvent: true, attrs: { coordinates: [{ x: 0, y }, { x: W, y }] }, styles: { color, size, style: dash ? "dashed" : "solid", dashedValue: [6, 4] } });
      };
      if (!ex.noSl) { line("sl", c[1].y, LN_RED, 1, true); if (!ex.pill) lab("sl", c[1].y, "SL " + fmtP(s) + (ex.slTxt ? " · " + ex.slTxt : Math.abs(s - e) < 1e-9 ? " · en la entrada" : risk ? rOf(s) : " · con ganancia"), LN_RED, "#fff"); }
      if (!ex.noTp) { line("tp", c[2].y, LN_GREEN, 1, true); if (!ex.pill) lab("tp", c[2].y, "TP " + fmtP(t) + (ex.tpTxt ? " · " + ex.tpTxt : risk ? rOf(t) : ""), LN_GREEN, "#fff"); }
      const col = ex.pill ? (CDK() ? "#c49dff" : "#7b4fd6") : ex.side === "sell" ? p.tinta : p.cob;
      line("en", c[0].y, col, 1.5, !!ex.pend);
      if (ex.pill) return figs;
      const head = (ex.pend ? (ex.pend === "lim" ? "LÍMITE " : "STOP ") : "") + (ex.side === "sell" ? "VENTA" : "COMPRA") + (ex.lots ? " " + nf(ex.lots, 2) : "") + (ex.sim ? " · PRÁCTICA" : "") + (ex.real ? " · MT5" : "") + (ex.frac && ex.frac < 1 ? " · " + Math.round(ex.frac * 100) + " %" : "") + (ex.pend ? " · " + fmtP(e) : " · " + (ex.plTxt != null ? ex.plTxt : ex.live != null ? fmtR(ex.live) : fmtP(e))) + (ex.noSl ? " · sin stop" : "");
      const xh = lab("en", c[0].y, head, p.card, p.tinta, ex.closable ? 22 : 0);
      figs[figs.length - 1].styles.borderColor = col;
      if (ex.closable) { const w = Math.ceil(head.length * 6.3) + 12; figs.push({ key: "x", type: "text", attrs: { x: xh + w + 2, y: c[0].y, text: "×", baseline: "middle" }, styles: { color: "#fff", size: 13, family: NUMF, weight: 700, backgroundColor: col, borderColor: col, borderSize: 1, borderRadius: 3, paddingLeft: 6, paddingRight: 6, paddingTop: 1, paddingBottom: 2 } }); }
      return figs;
    }
  });
  /* Arrastrar una sola línea (la entrada solo si es una orden pendiente) y la «×» para cerrar.
     o: { movable(i) → bool, onEnd(points), onClose(), onSelected(), onDeselected() } */
  function posLnEvents(o) {
    let snap = null, idx = -1;
    const which = f => ({ en: 0, sl: 1, tp: 2 })[f && f.key];
    return {
      onSelected: () => o.onSelected && o.onSelected(), onDeselected: () => o.onDeselected && o.onDeselected(),
      // KLineChart no avisa de la selección en esta figura: se marca al hacer clic (quien la usa la quita con cualquier otro clic)
      onClick: ev => { if (ev.figure && ev.figure.key === "x" && o.onClose) { o.onClose(); return true; } if (o.onSelected) o.onSelected(); return false; },
      onPressedMoveStart: ev => { snap = ev.overlay.points.map(q => Object.assign({}, q)); const i = which(ev.figure); idx = i != null && (!o.movable || o.movable(i)) ? i : -1; },
      onPressedMoving: ev => {
        if (!snap) return; const P = ev.overlay.points;
        for (let i = 0; i < P.length && i < snap.length; i++) { const v = P[i].value; Object.assign(P[i], snap[i]); if (i === idx) P[i].value = v; }
        if (idx >= 0 && o.onMoving) o.onMoving(P, idx);
        if (idx < 0) ev.preventDefault && ev.preventDefault();
      },
      onPressedMoveEnd: ev => { const moved = idx >= 0; snap = null; idx = -1; if (moved && o.onEnd) o.onEnd(ev.overlay.points); }
    };
  }

  /* ---------- indicadores propios ---------- */
  const wilder = (list, n) => { let a = null; return list.map((k, i) => { const pc = i ? list[i - 1].close : k.close; const tr = Math.max(k.high - k.low, Math.abs(k.high - pc), Math.abs(k.low - pc)); a = a == null ? tr : (a * (n - 1) + tr) / n; return a; }); };
  const emaArr = (vals, n) => { const k = 2 / (n + 1); let e = null; return vals.map(v => (e = e == null ? v : v * k + e * (1 - k))); };
  const hh = (l, i, n) => { let m = -Infinity; for (let j = Math.max(0, i - n + 1); j <= i; j++) m = Math.max(m, l[j].high); return m; };
  const ll = (l, i, n) => { let m = Infinity; for (let j = Math.max(0, i - n + 1); j <= i; j++) m = Math.min(m, l[j].low); return m; };
  const smaArr = (vals, n) => vals.map((v, i) => { if (i < n - 1 || v == null) return null; let s = 0; for (let j = 0; j < n; j++) { if (vals[i - j] == null) return null; s += vals[i - j]; } return s / n; });
  KC.registerIndicator({ name: "ATR", shortName: "ATR", calcParams: [14], figures: [{ key: "atr", title: "ATR: ", type: "line" }], calc: (l, ind) => { const n = ind.calcParams[0] || 14, a = wilder(l, n); return a.map((v, i) => i >= n - 1 ? { atr: v } : {}); } });
  KC.registerIndicator({ name: "WMA", shortName: "WMA", calcParams: [20], figures: [{ key: "wma", title: "WMA: ", type: "line" }], calc: (l, ind) => { const n = ind.calcParams[0] || 20; return l.map((k, i) => { if (i < n - 1) return {}; let s = 0, w = 0; for (let j = 0; j < n; j++) { s += l[i - j].close * (n - j); w += n - j; } return { wma: s / w }; }); } });
  KC.registerIndicator({ name: "VWAP", shortName: "VWAP", calcParams: [], figures: [{ key: "vwap", title: "VWAP: ", type: "line" }], calc: l => { let day = "", pv = 0, vv = 0; return l.map(k => { const d = new Date(k.timestamp).toDateString(); if (d !== day) { day = d; pv = 0; vv = 0; } const v = k.volume > 0 ? k.volume : 1; pv += (k.high + k.low + k.close) / 3 * v; vv += v; return { vwap: pv / vv }; }); } });
  KC.registerIndicator({
    name: "ICHIMOKU", shortName: "Ichimoku", calcParams: [9, 26, 52],
    figures: [{ key: "ten", title: "Tenkan: ", type: "line" }, { key: "kij", title: "Kijun: ", type: "line" }, { key: "sa", title: "Senkou A: ", type: "line" }, { key: "sb", title: "Senkou B: ", type: "line" }, { key: "chi", title: "Chikou: ", type: "line" }],
    calc: (l, ind) => { const [a, b, c] = ind.calcParams; const ten = l.map((k, i) => i >= a - 1 ? (hh(l, i, a) + ll(l, i, a)) / 2 : null), kij = l.map((k, i) => i >= b - 1 ? (hh(l, i, b) + ll(l, i, b)) / 2 : null);
      return l.map((k, i) => { const o = {}; if (ten[i] != null) o.ten = ten[i]; if (kij[i] != null) o.kij = kij[i]; const j = i - b; if (j >= 0 && ten[j] != null && kij[j] != null) o.sa = (ten[j] + kij[j]) / 2; if (j >= c - 1) o.sb = (hh(l, j, c) + ll(l, j, c)) / 2; if (i + b < l.length) o.chi = l[i + b].close; return o; }); }
  });
  KC.registerIndicator({
    name: "SUPERTREND", shortName: "Supertrend", calcParams: [10, 3], figures: [{ key: "up", title: "Alcista: ", type: "line" }, { key: "dn", title: "Bajista: ", type: "line" }],
    calc: (l, ind) => { const [n, m] = ind.calcParams, a = wilder(l, n); let fu = null, fl = null, tr = 1;
      return l.map((k, i) => { const hl = (k.high + k.low) / 2, bu = hl + m * a[i], bl = hl - m * a[i], pc = i ? l[i - 1].close : k.close;
        fu = fu == null || bu < fu || pc > fu ? bu : fu; fl = fl == null || bl > fl || pc < fl ? bl : fl;
        if (tr === 1 && k.close < fl) tr = -1; else if (tr === -1 && k.close > fu) tr = 1;
        return i < n ? {} : tr === 1 ? { up: fl } : { dn: fu }; }); }
  });
  KC.registerIndicator({ name: "KELTNER", shortName: "Keltner", calcParams: [20, 2], figures: [{ key: "up", title: "Sup: ", type: "line" }, { key: "mid", title: "Media: ", type: "line" }, { key: "dn", title: "Inf: ", type: "line" }],
    calc: (l, ind) => { const [n, m] = ind.calcParams, e = emaArr(l.map(k => k.close), n), a = wilder(l, n); return l.map((k, i) => i < n - 1 ? {} : { up: e[i] + m * a[i], mid: e[i], dn: e[i] - m * a[i] }); } });
  KC.registerIndicator({ name: "DONCHIAN", shortName: "Donchian", calcParams: [20], figures: [{ key: "up", title: "Sup: ", type: "line" }, { key: "mid", title: "Media: ", type: "line" }, { key: "dn", title: "Inf: ", type: "line" }],
    calc: (l, ind) => { const n = ind.calcParams[0]; return l.map((k, i) => { if (i < n - 1) return {}; const u = hh(l, i, n), d = ll(l, i, n); return { up: u, mid: (u + d) / 2, dn: d }; }); } });
  KC.registerIndicator({ name: "STOCHRSI", shortName: "Stoch RSI", calcParams: [14, 14, 3, 3], minValue: 0, maxValue: 100, figures: [{ key: "k", title: "K: ", type: "line" }, { key: "d", title: "D: ", type: "line" }],
    calc: (l, ind) => { const [rn, sn, kn, dn] = ind.calcParams; let ag = 0, al = 0; const rsi = l.map((k, i) => { if (!i) return null; const ch = k.close - l[i - 1].close, g = Math.max(ch, 0), lo = Math.max(-ch, 0); if (i <= rn) { ag += g / rn; al += lo / rn; if (i < rn) return null; } else { ag = (ag * (rn - 1) + g) / rn; al = (al * (rn - 1) + lo) / rn; } return al === 0 ? 100 : 100 - 100 / (1 + ag / al); });
      const st = rsi.map((v, i) => { if (v == null || i < sn) return null; let mn = Infinity, mx = -Infinity; for (let j = i - sn + 1; j <= i; j++) { if (rsi[j] == null) return null; mn = Math.min(mn, rsi[j]); mx = Math.max(mx, rsi[j]); } return mx === mn ? 0 : (v - mn) / (mx - mn) * 100; });
      const K = smaArr(st, kn), D = smaArr(K, dn); return l.map((x, i) => { const o = {}; if (K[i] != null) o.k = K[i]; if (D[i] != null) o.d = D[i]; return o; }); } });

  /* catálogo: [nombre interno, símbolo, nombre, categoría, en el precio, parámetros, qué es] */
  const CATS = ["Tendencia", "Osciladores", "Volatilidad", "Volumen"];
  const IND = [
    ["MA", "MA", "Media móvil simple", "Tendencia", true, [20], "La media de los últimos cierres."],
    ["EMA", "EMA", "Media móvil exponencial", "Tendencia", true, [20, 50, 200], "Da más peso a los cierres recientes."],
    ["WMA", "WMA", "Media móvil ponderada", "Tendencia", true, [20], "Media que pesa más lo reciente, de forma lineal."],
    ["VWAP", "VWAP", "Precio medio ponderado por volumen", "Tendencia", true, [], "Precio medio del día; sin volumen real, pondera igual cada vela."],
    ["ICHIMOKU", "一目", "Nube de Ichimoku", "Tendencia", true, [9, 26, 52], "Tendencia, soportes y resistencias en un vistazo."],
    ["SUPERTREND", "ST", "Supertrend", "Tendencia", true, [10, 3], "Línea que sigue la tendencia con la volatilidad."],
    ["SAR", "SAR", "SAR parabólico", "Tendencia", true, [2, 2, 20], "Puntos que marcan posibles giros."],
    ["BBI", "BBI", "Índice alcista/bajista", "Tendencia", true, [3, 6, 12, 24], "Media de cuatro medias."],
    ["DMI", "ADX", "ADX / DMI", "Tendencia", false, [14, 6], "Fuerza de la tendencia y su dirección."],
    ["BOLL", "BB", "Bandas de Bollinger", "Volatilidad", true, [20, 2], "Media con bandas a dos desviaciones."],
    ["KELTNER", "KC", "Canal de Keltner", "Volatilidad", true, [20, 2], "Media exponencial con bandas de ATR."],
    ["DONCHIAN", "DC", "Canal de Donchian", "Volatilidad", true, [20], "Máximo y mínimo de los últimos periodos."],
    ["ATR", "ATR", "Rango verdadero medio (ATR)", "Volatilidad", false, [14], "Cuánto se mueve el precio de media."],
    ["RSI", "RSI", "Índice de fuerza relativa (RSI)", "Osciladores", false, [14], "Sobrecompra y sobreventa de 0 a 100."],
    ["MACD", "MACD", "MACD", "Osciladores", false, [12, 26, 9], "Cruce de medias y su histograma."],
    ["KDJ", "STO", "Estocástico (KDJ)", "Osciladores", false, [9, 3, 3], "Dónde cierra el precio dentro de su rango."],
    ["STOCHRSI", "SRSI", "RSI estocástico", "Osciladores", false, [14, 14, 3, 3], "Estocástico aplicado al RSI."],
    ["CCI", "CCI", "Índice de canal de materias primas (CCI)", "Osciladores", false, [20], "Distancia del precio a su media."],
    ["WR", "%R", "Williams %R", "Osciladores", false, [14], "Sobrecompra y sobreventa de 0 a −100."],
    ["AO", "AO", "Oscilador asombroso", "Osciladores", false, [5, 34], "Diferencia entre dos medias del precio medio."],
    ["MTM", "MOM", "Momento", "Osciladores", false, [12, 6], "Velocidad del cambio de precio."],
    ["ROC", "ROC", "Tasa de cambio (ROC)", "Osciladores", false, [12, 6], "Cambio porcentual frente a hace n velas."],
    ["TRIX", "TRIX", "TRIX", "Osciladores", false, [12, 9], "Triple media exponencial suavizada."],
    ["BIAS", "BIAS", "Desviación de la media (BIAS)", "Osciladores", false, [6, 12, 24], "Cuánto se separa el precio de sus medias."],
    ["PSY", "PSY", "Línea psicológica", "Osciladores", false, [12, 6], "Porcentaje de velas alcistas recientes."],
    ["BRAR", "BRAR", "Sentimiento (BRAR)", "Osciladores", false, [26], "Fuerza de compradores y vendedores."],
    ["CR", "CR", "Energía (CR)", "Osciladores", false, [26, 10, 20, 40, 60], "Impulso respecto al precio medio anterior."],
    ["VOL", "VOL", "Volumen", "Volumen", false, [5, 10, 20], "Volumen de cada vela (en divisas, el de tu bróker o ticks)."],
    ["OBV", "OBV", "Volumen en balance (OBV)", "Volumen", false, [30], "Suma el volumen de las velas alcistas y resta el de las bajistas."],
    ["PVT", "PVT", "Tendencia precio-volumen", "Volumen", false, [], "Volumen ponderado por el cambio de precio."],
    ["VR", "VR", "Ratio de volumen", "Volumen", false, [26, 6], "Volumen de subida frente al de bajada."],
    ["EMV", "EMV", "Facilidad de movimiento", "Volumen", false, [14, 9], "Lo que le cuesta al precio moverse."]
  ];
  const IND_BY = Object.fromEntries(IND.map(x => [x[0], x]));

  /* ---------- iconos propios ---------- */
  const IC = { // iconos propios de Tickora, estilo A (trazo fino y redondeado, nudos huecos)
    cursor: "<path d=\"M10 3v4.2M10 12.8V17M3 10h4.2M12.8 10H17\"/><circle cx=\"10\" cy=\"10\" r=\"0.8\" fill=\"currentColor\" stroke=\"none\"/>",
    cursorCross: "<path d=\"M10 3v4.2M10 12.8V17M3 10h4.2M12.8 10H17\"/><circle cx=\"10\" cy=\"10\" r=\"0.8\" fill=\"currentColor\" stroke=\"none\"/>",
    cursorDot: "<circle cx=\"10\" cy=\"10\" r=\"2.2\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"10\" cy=\"10\" r=\"5.5\" stroke-opacity=\".35\"/>",
    cursorArrow: "<path d=\"M6 3.5l9 6.2-4.1.9 2.3 4.6-1.7.8-2.3-4.6L6 14.2z\"/>",
    cursorDemo: "<path d=\"M6 3.5l9 6.2-4.1.9 2.3 4.6-1.7.8-2.3-4.6L6 14.2z\"/><path d=\"M2.5 17.5c1.5-1 2.5-1 3.5-2.2\" stroke-dasharray=\"1.4 2.2\"/>",
    eraser: "<path d=\"M3.5 13.2l7.7-7.7a1.4 1.4 0 0 1 2 0l2.8 2.8a1.4 1.4 0 0 1 0 2l-5.8 5.8H6.3z\"/><path d=\"M8 8.8l4.7 4.7M10.2 16.1H17\"/>",
    segment: "<path d=\"M5.1 14.9l9.8-9.8\"/><circle cx=\"4\" cy=\"16\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"16\" cy=\"4\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    rayLine: "<path d=\"M5.1 14.9L17.5 2.5\"/><circle cx=\"4\" cy=\"16\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"10\" cy=\"10\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    straightLine: "<path d=\"M2 18L18 2\"/><circle cx=\"7.5\" cy=\"12.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"12.5\" cy=\"7.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkInfoLine: "<path d=\"M4.4 13.6l6.2-6.2\"/><circle cx=\"3.3\" cy=\"14.7\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"11.7\" cy=\"6.3\" r=\"1.6\" fill=\"var(--card,#fff)\"/><rect x=\"12.5\" y=\"12\" width=\"5.5\" height=\"4.5\" rx=\"1\"/><path d=\"M14 14.2h2.5\"/>",
    tkAngle: "<path d=\"M3.5 16.5L15.5 4.5M3.5 16.5h13\"/><path d=\"M9 16.5a5.5 5.5 0 0 0-1.6-3.9\"/><circle cx=\"3.5\" cy=\"16.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    horizontalStraightLine: "<path d=\"M2 10h6.4M11.6 10H18\"/><circle cx=\"10\" cy=\"10\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    horizontalRayLine: "<path d=\"M7.6 10H18\"/><circle cx=\"6\" cy=\"10\" r=\"1.6\" fill=\"var(--card,#fff)\"/><path d=\"M15.5 7.8L18 10l-2.5 2.2\"/>",
    verticalStraightLine: "<path d=\"M10 2v6.4M10 11.6V18\"/><circle cx=\"10\" cy=\"10\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkCross: "<path d=\"M2 10h6.4M11.6 10H18M10 2v6.4M10 11.6V18\"/><circle cx=\"10\" cy=\"10\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    priceLine: "<path d=\"M2 10h8\"/><path d=\"M10.5 7.3h5.8l2.2 2.7-2.2 2.7h-5.8z\"/>",
    parallelStraightLine: "<path d=\"M2.5 12L12 2.5M8 17.5L17.5 8\"/><path d=\"M5.2 14.8l9.6-9.6\" stroke-dasharray=\"1.4 2.2\"/><circle cx=\"2.5\" cy=\"12\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"17.5\" cy=\"8\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkRegression: "<path d=\"M2.5 13.5l15-7\"/><path d=\"M2.5 9.5l15-7M2.5 17.5l15-7\" stroke-dasharray=\"1.4 2.2\"/>",
    tkFlatTB: "<path d=\"M2.5 15.5l15-7\"/><path d=\"M2.5 4.5h15\"/><circle cx=\"2.5\" cy=\"15.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"17.5\" cy=\"4.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkDisjoint: "<path d=\"M2.5 15l15-5M2.5 5l15 4\"/><circle cx=\"2.5\" cy=\"15\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"2.5\" cy=\"5\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    priceChannelLine: "<path d=\"M2.5 11l7-6h8M2.5 17l7-6h8\"/><path d=\"M2.5 14l7-6h8\" stroke-dasharray=\"1.4 2.2\"/>",
    tkPitchfork: "<path d=\"M3.6 10H18M6 4.5h12M6 15.5h12M6 4.5v11\"/><circle cx=\"2\" cy=\"10\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkSchiff: "<path d=\"M3.6 11.7L18 9M7 5l11-1.5M7 15.5L18 14M7 5v10.5\"/><circle cx=\"2\" cy=\"12\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkSchiffMod: "<path d=\"M4.6 12.6L18 9M8 5l10-1.5M8 15.5L18 14M8 5v10.5\"/><circle cx=\"3\" cy=\"13\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkInsidePf: "<path d=\"M3.6 10H18M6 4.5h12M6 15.5h12M6 4.5v11\"/><path d=\"M8 7.2h10M8 12.8h10\" stroke-dasharray=\"1.4 2.2\"/><circle cx=\"2\" cy=\"10\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    fibonacciLine: "<path d=\"M7 3.5h11M7 7.8h11M7 12.2h11M7 16.5h11\"/><path d=\"M3 16.5L6 3.5\" stroke-dasharray=\"1.4 2.2\"/><circle cx=\"3\" cy=\"16.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkFibExt: "<path d=\"M2.5 16l3.5-8 3.5 5\"/><path d=\"M12 3.5h6M12 7h6M12 10.5h6\"/><circle cx=\"2.5\" cy=\"16\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"6\" cy=\"8\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"9.5\" cy=\"13\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkFibChannel: "<path d=\"M2.5 14.5l12-12M5.5 17.5l12-12\"/><path d=\"M4 16l12-12\" stroke-dasharray=\"1.4 2.2\"/><path d=\"M8 18l9.5-9.5\" stroke-opacity=\".5\"/>",
    tkFibTime: "<path d=\"M3 3v14M5 3v14M7 3v14M10 3v14M15 3v14\"/>",
    tkFibTrendTime: "<path d=\"M2.5 15l3.5-7 3 5\"/><path d=\"M11 3v14M13.5 3v14M18 3v14\" stroke-dasharray=\"1.4 2.2\"/>",
    tkFibFan: "<path d=\"M3.5 16.5L18 3M3.5 16.5L18 7.5M3.5 16.5L18 12M3.5 16.5H18\"/><circle cx=\"3.5\" cy=\"16.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkFibCircles: "<circle cx=\"10\" cy=\"10\" r=\"2.5\"/><circle cx=\"10\" cy=\"10\" r=\"5\"/><circle cx=\"10\" cy=\"10\" r=\"7.8\"/>",
    tkFibSpiral: "<path d=\"M10 10.5a1.5 1.5 0 0 1 1.5-1.5 3 3 0 0 1 3 3 4.5 4.5 0 0 1-4.5 4.5A6 6 0 0 1 4 10.5 7.5 7.5 0 0 1 11.5 3h2\"/><circle cx=\"15.5\" cy=\"3\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkFibArcs: "<path d=\"M3.5 16.5a12.5 12.5 0 0 1 12.5-12.5M7.5 16.5A8.5 8.5 0 0 1 16 8M11.5 16.5a4.5 4.5 0 0 1 4.5-4.5\"/><circle cx=\"16\" cy=\"16.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkFibWedge: "<path d=\"M3.5 16.5l13-12.5M3.5 16.5h14\"/><path d=\"M9 16.5a5.5 5.5 0 0 0-1.6-3.9M13.5 16.5a10 10 0 0 0-3-7.2\"/><circle cx=\"3.5\" cy=\"16.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkPitchfan: "<path d=\"M3.5 16.5L17 3M3.5 16.5L18 8M3.5 16.5L18 13\"/><path d=\"M17 3l1 10\" stroke-dasharray=\"1.4 2.2\"/><circle cx=\"3.5\" cy=\"16.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkGannBox: "<rect x=\"3\" y=\"3\" width=\"14\" height=\"14\" rx=\"1\"/><path d=\"M7.7 3v14M12.3 3v14M3 7.7h14M3 12.3h14\" stroke-opacity=\".55\"/>",
    tkGannSq: "<rect x=\"3\" y=\"3\" width=\"14\" height=\"14\" rx=\"1\"/><path d=\"M3 3l14 14M17 3L3 17\"/>",
    tkGannSquare: "<rect x=\"3\" y=\"3\" width=\"14\" height=\"14\" rx=\"1\"/><path d=\"M3 17L17 3\"/><path d=\"M10 3v14M3 10h14\" stroke-opacity=\".55\"/>",
    tkGannFan: "<path d=\"M3.5 16.5L17 3M3.5 16.5L18 9.5M3.5 16.5L10.5 2M3.5 16.5H18M3.5 16.5V2\"/><circle cx=\"3.5\" cy=\"16.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkXABCD: "<path d=\"M2.5 15 L6 4.5 L10 11 L14 6 L17.5 15.5\"/><path d=\"M2.5 15L10 11\" stroke-dasharray=\"1.4 2.2\"/><circle cx=\"2.5\" cy=\"15\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"6\" cy=\"4.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"10\" cy=\"11\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"14\" cy=\"6\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"17.5\" cy=\"15.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkCypher: "<path d=\"M2.5 14 L6 5 L10 11 L14 3.5 L17.5 15\"/><circle cx=\"2.5\" cy=\"14\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"6\" cy=\"5\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"10\" cy=\"11\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"14\" cy=\"3.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"17.5\" cy=\"15\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkHS: "<path d=\"M1.5 15l3-6 3 3 2.5-8.5 2.5 8.5 3-3 3 6\"/><path d=\"M4 12h12\" stroke-dasharray=\"1.4 2.2\"/>",
    tkABCD: "<path d=\"M3 15 L8 5 L12 11 L17 3.5\"/><circle cx=\"3\" cy=\"15\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"8\" cy=\"5\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"12\" cy=\"11\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"17\" cy=\"3.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkTriPat: "<path d=\"M2.5 4l3.5 12 4-9 4 6 3.5-3\"/><path d=\"M2.5 4l15 5M6 16l11.5-7\" stroke-dasharray=\"1.4 2.2\"/>",
    tkThreeDrives: "<path d=\"M1.5 16l3-5 2 2 4-6 2 2 4-6 2.5 2\"/>",
    tkEw5: "<path d=\"M2 16l3-6 2 3 4-9 2 4 5-6\"/><text x=\"17.5\" y=\"17.5\" font-size=\"5\" text-anchor=\"middle\" fill=\"currentColor\" stroke=\"none\" font-family=\"Inter,sans-serif\" font-weight=\"600\">5</text>",
    tkEwABC: "<path d=\"M3 4l5 10 4-5 5 8\"/><text x=\"17\" y=\"6.5\" font-size=\"5\" text-anchor=\"middle\" fill=\"currentColor\" stroke=\"none\" font-family=\"Inter,sans-serif\" font-weight=\"600\">C</text>",
    tkEwTri: "<path d=\"M2 3l3 12 3-9 3 7 3-5 3 4\"/>",
    tkEwWXY: "<path d=\"M3 4l5 8 4-4 5 9\"/><text x=\"17\" y=\"6.5\" font-size=\"5\" text-anchor=\"middle\" fill=\"currentColor\" stroke=\"none\" font-family=\"Inter,sans-serif\" font-weight=\"600\">Y</text>",
    tkEwWXYXZ: "<path d=\"M1.5 4l3 7 3-3 3 6 3-3 3 4 2.5-2\"/>",
    tkCyclic: "<path d=\"M3 3v14M8 3v14M13 3v14M18 3v14\" stroke-opacity=\".9\"/><circle cx=\"3\" cy=\"10\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"8\" cy=\"10\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkTimeCycles: "<path d=\"M2 15a4 4 0 0 1 8 0 4 4 0 0 1 8 0\"/><path d=\"M2 17h16\" stroke-opacity=\".4\"/>",
    tkInfo: "<circle cx=\"10\" cy=\"10\" r=\"7.2\"/><path d=\"M10 6.2v4.6M10 13.6v.1\"/>",
    tkCode: "<path d=\"M7 6l-4 4 4 4M13 6l4 4-4 4M11.2 4.5l-2.4 11\"/>",
    tkSine: "<path d=\"M1.5 10c2-6 4-6 6 0s4 6 6 0 3.5-5 5-3\"/>",
    tkLong: "<rect x=\"3\" y=\"3\" width=\"14\" height=\"7\" rx=\"1\" fill=\"currentColor\" fill-opacity=\".14\"/><rect x=\"3\" y=\"10\" width=\"14\" height=\"7\" rx=\"1\"/><path d=\"M10 13.6V5.8M7.6 8.2L10 5.8l2.4 2.4\"/>",
    tkShort: "<rect x=\"3\" y=\"3\" width=\"14\" height=\"7\" rx=\"1\"/><rect x=\"3\" y=\"10\" width=\"14\" height=\"7\" rx=\"1\" fill=\"currentColor\" fill-opacity=\".14\"/><path d=\"M10 6.4v7.8M7.6 11.8l2.4 2.4 2.4-2.4\"/>",
    tkForecast: "<path d=\"M3 15.5l4-4\"/><path d=\"M7 11.5l8.5-6\" stroke-dasharray=\"1.4 2.2\"/><circle cx=\"3\" cy=\"15.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"16.5\" cy=\"4.8\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkBarPattern: "<path d=\"M4.5 3.5v13M10 5.5v10M15.5 3v11\"/><rect x=\"3\" y=\"6.5\" width=\"3\" height=\"5\" rx=\".5\"/><rect x=\"8.5\" y=\"8\" width=\"3\" height=\"4\" rx=\".5\"/><rect x=\"14\" y=\"5.5\" width=\"3\" height=\"5.5\" rx=\".5\" fill=\"currentColor\" fill-opacity=\".14\"/>",
    tkGhost: "<path d=\"M3 15.5l4.5-4.5 3 2 6-7\" stroke-dasharray=\"1.4 2.2\"/><path d=\"M7.5 7.5v7M13.5 4.5v6.5\"/><circle cx=\"3\" cy=\"15.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"16.5\" cy=\"6\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkSector: "<path d=\"M4 16V4a12 12 0 0 1 12 12z\" fill=\"currentColor\" fill-opacity=\".14\"/><circle cx=\"4\" cy=\"16\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkAvwap: "<path d=\"M3.6 13.6c2.4-.4 3.6-5.6 5.9-5.6s3.5 3.6 8 1.9\"/><circle cx=\"2.2\" cy=\"14\" r=\"1.6\" fill=\"var(--card,#fff)\"/><path d=\"M6 3.5v3M13.5 4.5v3\" stroke-opacity=\".55\"/>",
    tkVPFixed: "<path d=\"M3 2.5v15M17 2.5v15\"/><path d=\"M3 5h5M3 8h9M3 11h7M3 14h4\"/>",
    tkVPAnchor: "<circle cx=\"3.5\" cy=\"16\" r=\"1.6\" fill=\"var(--card,#fff)\"/><path d=\"M17 3v14\"/><path d=\"M17 5h-5M17 8h-8M17 11h-5.5M17 14h-3\"/>",
    tkPriceRange: "<path d=\"M4 2.5h12M4 17.5h12M10 5v10M7.6 7.4L10 5l2.4 2.4M7.6 12.6L10 15l2.4-2.4\"/>",
    tkDateRange: "<path d=\"M2.5 4v12M17.5 4v12M5 10h10M7.4 7.6L5 10l2.4 2.4M12.6 7.6L15 10l-2.4 2.4\"/>",
    tkMeasure: "<rect x=\"3\" y=\"3\" width=\"14\" height=\"14\" rx=\"1\" stroke-dasharray=\"1.4 2.2\"/><path d=\"M10 6v8M6 10h8M8.4 7.6L10 6l1.6 1.6M12.4 8.4L14 10l-1.6 1.6\"/>",
    ruler: "<path d=\"M3 13.8L13.8 3l3.2 3.2L6.2 17z\"/><path d=\"M6.3 10.5l1.5 1.5M8.8 8l1 1M11.3 5.5l1.5 1.5\"/>",
    tkBrush: "<path d=\"M13.2 3.3l3.5 3.5-7.4 7.4-3.5-3.5z\"/><path d=\"M5.8 10.7c-1.8.4-2.6 1.8-2.6 3.4 0 1.2-.5 2-1.2 2.4 2.6.8 6 .2 6.9-2.4\"/>",
    brushS: "<path d=\"M13.2 3.3l3.5 3.5-7.4 7.4-3.5-3.5z\"/><path d=\"M5.8 10.7c-1.8.4-2.6 1.8-2.6 3.4 0 1.2-.5 2-1.2 2.4 2.6.8 6 .2 6.9-2.4\"/>",
    tkHighlighter: "<path d=\"M3 16.5c3-1 2-5 5-6s3 3 5 2 3-5 4-7\" stroke-width=\"3.6\" stroke-opacity=\".3\"/><path d=\"M3 16.5c3-1 2-5 5-6s3 3 5 2 3-5 4-7\"/>",
    tkArrowMarker: "<path d=\"M3 14.5l7.5-7.5-1.8-1.8h7.3v7.3l-1.8-1.8L6.7 18.2z\" fill=\"currentColor\" fill-opacity=\".14\"/>",
    tkArrow: "<path d=\"M4 16L15.5 4.5\"/><path d=\"M9.5 4h6.5v6.5\"/>",
    tkArrowUp: "<path d=\"M10 2.5l6 6.5h-3.5v8.5h-5V9H4z\"/>",
    tkArrowDown: "<path d=\"M10 17.5L16 11h-3.5V2.5h-5V11H4z\"/>",
    tkRect: "<rect x=\"3.5\" y=\"5.5\" width=\"13\" height=\"9\" rx=\"1\"/><circle cx=\"3.5\" cy=\"5.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"16.5\" cy=\"14.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkRotRect: "<path d=\"M5.5 2.5l11.5 5-4 9.5L1.5 12z\"/><circle cx=\"5.5\" cy=\"2.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"13\" cy=\"17\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkPath: "<path d=\"M3 16l4-8 5 4 5-8\"/><path d=\"M14 4h3v3\"/>",
    tkCircle: "<circle cx=\"10\" cy=\"10\" r=\"7.2\"/><path d=\"M10 10l5.1-5.1\" stroke-dasharray=\"1.4 2.2\"/><circle cx=\"10\" cy=\"10\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkEllipse: "<ellipse cx=\"10\" cy=\"10\" rx=\"8\" ry=\"5\"/><circle cx=\"18\" cy=\"10\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkPolyline: "<path d=\"M3 15L6 5l6 4 5-5-1 12z\"/><circle cx=\"3\" cy=\"15\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"6\" cy=\"5\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"12\" cy=\"9\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"17\" cy=\"4\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkTriangle: "<path d=\"M10 3.5l6.8 12H3.2z\"/><circle cx=\"10\" cy=\"3.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"16.8\" cy=\"15.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"3.2\" cy=\"15.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkArc: "<path d=\"M2.5 15.5C5 5 15 5 17.5 15.5\"/><circle cx=\"2.5\" cy=\"15.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"17.5\" cy=\"15.5\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkCurve: "<path d=\"M3.4 14.8C5 6 9.5 4.2 16.4 4.1\"/><circle cx=\"2\" cy=\"16\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"18\" cy=\"4\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkDoubleCurve: "<path d=\"M2 14c3-10 6-10 8-4s5 6 8-4\"/><circle cx=\"2\" cy=\"14\" r=\"1.6\" fill=\"var(--card,#fff)\"/><circle cx=\"18\" cy=\"6\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkText: "<path d=\"M4.5 5.5V4h11v1.5M10 4v12.5M7.5 16.5h5\"/>",
    textOpt: "<path d=\"M2.5 15.5L6.5 4.5l4 11M4 11.8h5\"/><path d=\"M12.5 8.5h5M15 8.5v7\"/>",
    tkNote: "<path d=\"M4 3h12v10l-4 4H4z\"/><path d=\"M12 17v-4h4M7 7h6M7 10h4\"/>",
    tkPriceNote: "<path d=\"M3.2 14.8L8 10\"/><rect x=\"8\" y=\"4.5\" width=\"10\" height=\"7\" rx=\"1\"/><path d=\"M11 8h4\"/><circle cx=\"2\" cy=\"16\" r=\"1.6\" fill=\"var(--card,#fff)\"/>",
    tkPin: "<path d=\"M10 18.5v-6\"/><circle cx=\"10\" cy=\"7.5\" r=\"4.8\"/><circle cx=\"10\" cy=\"7.5\" r=\"1.3\" fill=\"currentColor\" stroke=\"none\"/>",
    tkTable: "<rect x=\"3\" y=\"4\" width=\"14\" height=\"12\" rx=\"1.5\"/><path d=\"M3 8h14M3 12h14M8 4v12M12.5 4v12\" stroke-opacity=\".7\"/>",
    tkCallout: "<path d=\"M3 3.5h14v9.5H9.5L5.5 16.5V13H3z\"/><path d=\"M6 7h8M6 10h5\"/>",
    tkComment: "<path d=\"M5 4h10a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3h-5l-4 3.5V13H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z\"/>",
    tkPriceLabel: "<path d=\"M2.5 10l4-5h11v10h-11z\"/><path d=\"M9 10h6\"/>",
    tkSignpost: "<path d=\"M10 18.5V7.5\"/><path d=\"M4 2.5h11l2.2 2.5L15 7.5H4z\"/>",
    tkFlag: "<path d=\"M5 18.5V2\"/><path d=\"M5 3h11l-3 4 3 4H5\"/>",
    tkImage: "<rect x=\"3\" y=\"4\" width=\"14\" height=\"12\" rx=\"1.5\"/><circle cx=\"7.5\" cy=\"8\" r=\"1.4\"/><path d=\"M3.5 14.5l4-3.5 3 2.5 2.5-2 3.5 3\"/>",
    tkEmoji: "<circle cx=\"10\" cy=\"10\" r=\"7.5\"/><path d=\"M6.8 12a4 4 0 0 0 6.4 0\"/><circle cx=\"7.5\" cy=\"8\" r=\"0.9\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"12.5\" cy=\"8\" r=\"0.9\" fill=\"currentColor\" stroke=\"none\"/>",
    zoom: "<circle cx=\"8.5\" cy=\"8.5\" r=\"5.5\"/><path d=\"M12.5 12.5L17.5 17.5M8.5 6v5M6 8.5h5\"/>",
    magnet: "<path d=\"M4.5 3h3.5v7a2 2 0 0 0 4 0V3h3.5v7a5.5 5.5 0 0 1-11 0z\"/><path d=\"M4.5 6.5H8M12 6.5h3.5\"/>",
    stay: "<path d=\"M4 16l1-4 8-8 3 3-8 8z\"/><path d=\"M11 6l3 3\"/><rect x=\"12.5\" y=\"13\" width=\"5\" height=\"4.5\" rx=\"1\"/><path d=\"M13.5 13v-1.3a1.5 1.5 0 0 1 3 0V13\"/>",
    lock: "<rect x=\"4\" y=\"9\" width=\"12\" height=\"9\" rx=\"2\"/><path d=\"M7 9V6.5a3 3 0 0 1 6 0V9\"/><circle cx=\"10\" cy=\"13.5\" r=\"1\" fill=\"currentColor\" stroke=\"none\"/>",
    eye: "<path d=\"M2 10s3-6 8-6 8 6 8 6-3 6-8 6-8-6-8-6z\"/><circle cx=\"10\" cy=\"10\" r=\"2.5\"/>",
    eyeOff: "<path d=\"M2 10s3-6 8-6c2 0 3.6.9 4.9 2M18 10s-3 6-8 6c-2 0-3.6-.9-4.9-2M3 17L17 3\"/>",
    trash: "<path d=\"M3.5 5.5h13M8 5.5V3.5h4v2M5.5 5.5l1 12h7l1-12M8.5 9v5.5M11.5 9v5.5\"/>",
    tree: "<path d=\"M3.5 4h5M3.5 10h5M3.5 16h5\"/><rect x=\"11\" y=\"2.5\" width=\"6\" height=\"3\" rx=\"1\"/><rect x=\"11\" y=\"8.5\" width=\"6\" height=\"3\" rx=\"1\"/><rect x=\"11\" y=\"14.5\" width=\"6\" height=\"3\" rx=\"1\"/>",
    kbd: "<rect x=\"2\" y=\"5\" width=\"16\" height=\"10\" rx=\"2\"/><path d=\"M5 8h1M8 8h1M11 8h1M14 8h1M6 12h8\"/>",
    star: "<path d=\"M10 2.6l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L2.8 7.9l5-.7z\"/>",
    starOn: "<path d=\"M10 2.6l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L2.8 7.9l5-.7z\" fill=\"currentColor\"/>",
    chevL: "<path d=\"M12 5l-5 5 5 5\"/>",
    chevR: "<path d=\"M8 5l5 5-5 5\"/>",
    chev: "<path d=\"M6 8l4 4 4-4\"/>",
    grip: "<circle cx=\"7\" cy=\"5\" r=\"1.1\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"7\" cy=\"10\" r=\"1.1\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"7\" cy=\"15\" r=\"1.1\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"13\" cy=\"5\" r=\"1.1\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"13\" cy=\"10\" r=\"1.1\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"13\" cy=\"15\" r=\"1.1\" fill=\"currentColor\" stroke=\"none\"/>",
    clock: "<circle cx=\"10\" cy=\"10\" r=\"7\"/><path d=\"M10 6v4l2.5 2\"/>",
    undo: "<path d=\"M7 5L3 9l4 4\"/><path d=\"M3 9h9a5 5 0 0 1 0 10H9\"/>",
    redo: "<path d=\"M13 5l4 4-4 4\"/><path d=\"M17 9H8a5 5 0 0 0 0 10h3\"/>",
    dots: "<circle cx=\"4.5\" cy=\"10\" r=\"1.1\" fill=\"currentColor\"/><circle cx=\"10\" cy=\"10\" r=\"1.1\" fill=\"currentColor\"/><circle cx=\"15.5\" cy=\"10\" r=\"1.1\" fill=\"currentColor\"/>",
    gear: "<path d=\"M10 2.5l1.3 2.1 2.4-.5.5 2.4 2.1 1.3-1.2 2.2 1.2 2.2-2.1 1.3-.5 2.4-2.4-.5L10 17.5l-1.3-2.1-2.4.5-.5-2.4-2.1-1.3L4.9 10 3.7 7.8l2.1-1.3.5-2.4 2.4.5z\"/><circle cx=\"10\" cy=\"10\" r=\"2.6\"/>",
    camera: "<path d=\"M3 6.5h3l1.5-2h5l1.5 2h3v9.5H3z\"/><circle cx=\"10\" cy=\"11\" r=\"3\"/>",
    copyI: "<rect x=\"6.5\" y=\"6.5\" width=\"10\" height=\"10\" rx=\"1.5\"/><path d=\"M13.5 6.5V4.5A1.5 1.5 0 0 0 12 3H4.5A1.5 1.5 0 0 0 3 4.5V12a1.5 1.5 0 0 0 1.5 1.5h2\"/>",
    downloadI: "<path d=\"M10 3v10M6 9.5l4 4 4-4M4 16.5h12\"/>",
    full: "<path d=\"M3 8V3h5M12 3h5v5M17 12v5h-5M8 17H3v-5\"/>",
    cut: "<circle cx=\"5.5\" cy=\"15\" r=\"2.5\"/><circle cx=\"14.5\" cy=\"15\" r=\"2.5\"/><path d=\"M7 13L15 2M13 13L5 2\"/>",
    replay: "<path d=\"M4 10a6 6 0 1 0 6-6H6\"/><path d=\"M7.5 1.5L5 4l2.5 2.5\"/><path d=\"M9 8v4l3-2z\" fill=\"currentColor\"/>",
    fx: "<path d=\"M8.5 3.5c-2 0-2.3 1.8-2.6 4.5S5 16.5 2.5 16.5M3.5 8H9\"/><path d=\"M11.5 9l5.5 7.5M17 9l-5.5 7.5\"/>",
    search: "<circle cx=\"9\" cy=\"9\" r=\"5.5\"/><path d=\"M13 13l4.5 4.5\"/>",
    qsearch: "<circle cx=\"8.5\" cy=\"8.5\" r=\"5.5\"/><path d=\"M12.5 12.5L17.5 17.5\"/><path d=\"M9.4 5.4L7.3 8.9h2.6l-2 3.4\"/>",
    candles: "<path d=\"M6 3v14M14 5v12\"/><rect x=\"4\" y=\"6\" width=\"4\" height=\"7\" rx=\".6\" fill=\"currentColor\"/><rect x=\"12\" y=\"8\" width=\"4\" height=\"6\" rx=\".6\"/>",
    candlesH: "<path d=\"M6 3v14M14 5v12\"/><rect x=\"4\" y=\"6\" width=\"4\" height=\"7\" rx=\".6\"/><rect x=\"12\" y=\"8\" width=\"4\" height=\"6\" rx=\".6\"/>",
    footprint: "<rect x=\"4.5\" y=\"3\" width=\"11\" height=\"14\" rx=\"1\"/><path d=\"M10 3v14M4.5 7.7h11M4.5 12.3h11\"/>",
    vcandles: "<path d=\"M5 4v12M14 3v14\"/><rect x=\"4\" y=\"7\" width=\"2\" height=\"5\" rx=\".5\" fill=\"currentColor\"/><rect x=\"11\" y=\"6\" width=\"6\" height=\"8\" rx=\".6\"/>",
    kagi: "<path d=\"M3 15V8h5v6h4V4h5\"/><path d=\"M12 4v6\" stroke-width=\"2.6\"/>",
    pnf: "<path d=\"M3 4l3 3M6 4L3 7M3 9l3 3M6 9l-3 3\"/><circle cx=\"10\" cy=\"8\" r=\"1.6\"/><circle cx=\"10\" cy=\"12.5\" r=\"1.6\"/><path d=\"M14 9l3 3M17 9l-3 3M14 14l3 3M17 14l-3 3\"/>",
    hlcArea: "<path d=\"M2 9l5-4 4 2 7-4\"/><path d=\"M2 15l5-3 4 1 7-4\"/><path d=\"M2 12l5-3.5 4 1.5 7-4\" stroke-dasharray=\"1.5 2\"/>",
    renkoI: "<rect x=\"2.5\" y=\"11\" width=\"4\" height=\"4\" rx=\".4\"/><rect x=\"7.5\" y=\"7\" width=\"4\" height=\"4\" rx=\".4\" fill=\"currentColor\"/><rect x=\"12.5\" y=\"3\" width=\"4\" height=\"4\" rx=\".4\" fill=\"currentColor\"/>",
    bars: "<path d=\"M6 3v14M3 6h3M6 13h3M14 5v12M11 8h3M14 14h3\"/>",
    area: "<path d=\"M2 15l5-6 4 3 7-8v14H2z\" fill=\"currentColor\" fill-opacity=\".14\"/><path d=\"M2 15l5-6 4 3 7-8\"/>",
    x: "<path d=\"M5 5l10 10M15 5L5 15\"/>",
    dup: "<rect x=\"6\" y=\"6\" width=\"11\" height=\"11\" rx=\"2\"/><path d=\"M3 13V5a2 2 0 0 1 2-2h8\"/>",
    tplMark: "<path d=\"M5.5 2.5h9a1 1 0 0 1 1 1v14l-5.5-3.6-5.5 3.6v-14a1 1 0 0 1 1-1z\"/><path d=\"M8 7.5h4\"/>",
    check: "<path d=\"M4 10.5l4 4 8-9\"/>",
    scaleAx: "<path d=\"M4 3v13.5h13.5\"/><path d=\"M4 3l-1.6 1.8M4 3l1.6 1.8M17.5 16.5l-1.8-1.6M17.5 16.5l-1.8 1.6\"/><path d=\"M7.5 13l3-3.5 2.5 2 3-4\"/>",
    trade: "<path d=\"M3 13l4-4 3 3 6.5-6.5\"/><path d=\"M12.5 5.5h4v4\"/><path d=\"M3 17h14\"/>",
    bellS: "<path d=\"M5 13.5V9a5 5 0 0 1 10 0v4.5l1.5 2h-13z\"/><path d=\"M8.5 17.5a1.8 1.8 0 0 0 3 0\"/>",
    calS: "<rect x=\"3\" y=\"4.5\" width=\"14\" height=\"12.5\" rx=\"2\"/><path d=\"M3 8.5h14M7 2.5v4M13 2.5v4\"/>"
  };;
  const icon = (n, s) => `<svg width="${s || 20}" height="${s || 20}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || ""}</svg>`;
  const GROUPS = [
    ["cursor", "Cursores", [["cursor", "Cruce"], ["cursorDot", "Punto"], ["cursorArrow", "Flecha"], ["cursorDemo", "Demostración"], ["eraser", "Borrador"]]],
    ["lines", "Herramientas de tendencia", [["#", "Líneas"], ["segment", "Línea de tendencia"], ["rayLine", "Rayo"], ["tkInfoLine", "Línea de información"], ["straightLine", "Línea extendida"], ["tkAngle", "Ángulo de tendencia"], ["horizontalStraightLine", "Línea horizontal"], ["horizontalRayLine", "Rayo horizontal"], ["verticalStraightLine", "Línea vertical"], ["tkCross", "Cruce de líneas"], ["priceLine", "Línea de precio"],
      ["#", "Canales"], ["parallelStraightLine", "Canal paralelo"], ["tkRegression", "Tendencia de regresión"], ["tkFlatTB", "Plano superior/inferior"], ["tkDisjoint", "Canal desconectado"], ["priceChannelLine", "Canal de precio"],
      ["#", "Tridentes"], ["tkPitchfork", "Herramienta tridente"], ["tkSchiff", "Tridente de Schiff"], ["tkSchiffMod", "Tridente de Schiff modificado"], ["tkInsidePf", "Tridente interno"]]],
    ["fib", "Herramientas de Gann y Fibonacci", [["#", "Fibonacci"], ["fibonacciLine", "Retroceso de Fibonacci"], ["tkFibExt", "Extensión de Fibonacci en función de las tendencias"], ["tkFibChannel", "Canal de Fibonacci"], ["tkFibTime", "Zona horaria de Fibonacci"], ["tkFibFan", "Abanico de Fibonacci de resistencia de velocidad"], ["tkFibTrendTime", "Proyección temporal de Fibonacci en función de las tendencias"], ["tkFibCircles", "Círculos de Fibonacci"], ["tkFibSpiral", "Espiral de Fibonacci"], ["tkFibArcs", "Arcos de Fibonacci de resistencia de velocidad"], ["tkFibWedge", "Cuña de Fibonacci"], ["tkPitchfan", "Herramienta abanico"],
      ["#", "Gann"], ["tkGannBox", "Cuadrícula de Gann"], ["tkGannSq", "Cuadrado de Gann fijo"], ["tkGannSquare", "Cuadrado de Gann"], ["tkGannFan", "Abanico de Gann"]]],
    ["patterns", "Patrones", [["#", "Patrones de gráficos"], ["tkXABCD", "Patrón XABCD"], ["tkCypher", "Patrón de cifrado"], ["tkHS", "Cabeza y hombros"], ["tkABCD", "Patrón ABCD"], ["tkTriPat", "Patrón de triángulo"], ["tkThreeDrives", "Patrón de tres impulsos"],
      ["#", "Ondas de Elliott"], ["tkEw5", "Onda de impulso de Elliott (1·2·3·4·5)"], ["tkEwABC", "Onda de corrección de Elliott (A·B·C)"], ["tkEwTri", "Onda triangular de Elliott (A·B·C·D·E)"], ["tkEwWXY", "Onda doble combinada de Elliott (W·X·Y)"], ["tkEwWXYXZ", "Onda triple combinada de Elliott (W·X·Y·X·Z)"],
      ["#", "Ciclos"], ["tkCyclic", "Líneas cíclicas"], ["tkTimeCycles", "Ciclos de tiempo"], ["tkSine", "Línea del seno"]]],
    ["measure", "Herramientas de previsión y medición", [["#", "Previsión"], ["tkLong", "Posición larga"], ["tkShort", "Posición corta"], ["tkForecast", "Previsión de la posición"], ["tkBarPattern", "Patrón de barras"], ["tkGhost", "Ghost feed"], ["tkSector", "Sector"],
      ["#", "En función del volumen"], ["tkAvwap", "VWAP anclado"], ["tkVPFixed", "Perfil de volumen de rango fijo"], ["tkVPAnchor", "Perfil de volumen anclado"],
      ["#", "Medidores"], ["tkPriceRange", "Rango de precios"], ["tkDateRange", "Rango de fechas"], ["tkMeasure", "Rango de fecha y precio"]]],
    ["shapes", "Formas geométricas", [["#", "Pinceles"], ["tkBrush", "Pincel"], ["tkHighlighter", "Resaltador"], ["#", "Flechas"], ["tkArrowMarker", "Marcador de flecha"], ["tkArrow", "Flecha"], ["tkArrowUp", "Marca de flecha hacia arriba"], ["tkArrowDown", "Marca de flecha hacia abajo"],
      ["#", "Figuras"], ["tkRect", "Rectángulo"], ["tkRotRect", "Rectángulo rotado"], ["tkPath", "Ruta"], ["tkCircle", "Círculo"], ["tkEllipse", "Elipse"], ["tkPolyline", "Polilínea"], ["tkTriangle", "Triángulo"], ["tkArc", "Arco"], ["tkCurve", "Curva"], ["tkDoubleCurve", "Doble curva"]]],
    ["text", "Herramientas de anotación", [["#", "Texto y notas"], ["tkText", "Texto"], ["tkNote", "Nota"], ["tkPriceNote", "Nota de precio"], ["tkPin", "Fijar"], ["tkTable", "Tabla"], ["tkCallout", "Leyenda"], ["tkComment", "Comentarios"], ["tkPriceLabel", "Etiqueta de precio"], ["tkSignpost", "Señal"], ["tkFlag", "Marca con bandera"],
      ["#", "Contenido"], ["tkImage", "Imagen"]]],
    ["emoji", "Iconos", [["tkEmoji", "Emojis y pegatinas"]]]
  ];
  const TOOL_NAME = Object.fromEntries(GROUPS.flatMap(g => g[2]).filter(x => x[0] !== "#"));
  const CURSORS = ["cursor", "cursorDot", "cursorArrow", "cursorDemo", "eraser"], FREE = ["tkBrush", "tkHighlighter", "tkPath", "tkPolyline"];
  const EMOJIS = "😀 😂 😍 🤔 😎 😴 😡 😱 🥳 🤑 👍 👎 👀 🙏 💪 🔥 🚀 💰 💸 📈 📉 ⚠️ ✅ ❌ ⭐ 🎯 ⏰ 🧠 💡 🔔 🏁 🛑 ⬆️ ⬇️ ➡️ ⬅️ 🐂 🐻 💎 🌙".split(" ");
  const TEXT_NEW = ["tkText", "tkNote", "tkCallout", "tkComment", "tkSignpost"]; // al colocarlos se empieza a escribir encima
  const TEXTABLE = ["tkRect", "tkCircle", "tkText", "tkCallout", "tkPriceLabel", "tkNote", "tkPriceNote", "tkSignpost", "tkComment", "tkFlag", "tkArrowUp", "tkArrowDown", "tkEmoji", "tkPin", "tkTable"];
  const FILLABLE = ["tkRect", "tkCircle", "tkTriangle", "tkRotRect", "tkEllipse", "tkPolyline", "tkSector"];
  const BUILTIN = ["segment", "rayLine", "straightLine", "horizontalStraightLine", "horizontalRayLine", "verticalStraightLine", "priceLine", "parallelStraightLine", "priceChannelLine", "fibonacciLine"];

  /* ---------- fuentes de precios ---------- */
  /* velas de ticks y de rangos con las operaciones de Binance («aggTrades», de 1.000 en 1.000 hacia atrás) */
  const BTR = {}; // mercado|marco → id de la operación más antigua cargada y última vela (para seguir en vivo)
  function trBuild(ticks, tf, digits, back) {
    const p = tfParts(tf);
    if (back && p.u === "T") { // hacia atrás: grupos completos que acaban justo antes de lo que ya se ve
      const out = [], N = p.n; let last = Infinity;
      for (let e = ticks.length; e - N >= 0; e -= N) { const g = ticks.slice(e - N, e), pr = g.map(x => x[1]); let ts = g[0][0]; if (ts >= last) ts = last - 1; last = ts; out.unshift({ timestamp: ts, open: g[0][1], high: Math.max(...pr), low: Math.min(...pr), close: g[g.length - 1][1], volume: +g.reduce((a, x) => a + (+x[2] || 0), 0).toFixed(6) }); }
      return { bars: out, cnt: 0 };
    }
    const A = trAgg(tf, digits), bars = A.build(ticks); return { bars, cnt: A.cnt };
  }
  function binance() {
    const iv = tf => tf === "1w" ? "1w" : tf;
    const dg = sym => guessDigits(sym);
    return {
      id: "binance", label: "Binance · en vivo", native: ["3m", "2h"], nativeFn: tf => isTR(tf),
      async bars(sym, tf, to) {
        if (isTR(tf)) {
          const b = binSym(sym), key = sym + "|" + tf, p = tfParts(tf), pages = 12, ticks = [];
          let from = to && BTR[key] ? BTR[key].firstId - 1000 : null, firstId = null;
          for (let g = 0; g < pages; g++) {
            if (from != null && from < 0) break;
            const r = await fetch(`https://data-api.binance.vision/api/v3/aggTrades?symbol=${b}&limit=1000${from != null ? "&fromId=" + from : ""}`);
            if (!r.ok) throw new Error("Binance " + r.status);
            const d = await r.json(); if (!Array.isArray(d) || !d.length) break;
            ticks.unshift(...d.map(x => [+x.T, +x.p, +x.q]));
            firstId = d[0].a; from = firstId - 1000;
            if (p.u === "T" && ticks.length >= Math.max(1000, p.n * 350)) break;
          }
          let lt = 0; ticks.forEach(x => { if (x[0] <= lt) x[0] = lt + 1; lt = x[0]; }); // varias operaciones en el mismo milisegundo: cada una con su hora
          const lim = to ? ticks.filter(x => x[0] < to) : ticks, res = trBuild(lim, tf, dg(sym), !!to);
          BTR[key] = Object.assign(BTR[key] || {}, { firstId: firstId != null ? firstId : (BTR[key] || {}).firstId });
          if (!to && res.bars.length) Object.assign(BTR[key], { bar: Object.assign({}, res.bars[res.bars.length - 1]), cnt: res.cnt, asof: ticks.length ? ticks[ticks.length - 1][0] : 0 });
          return { bars: res.bars, more: firstId != null && firstId > 0 && ticks.length > 0 };
        }
        const b = binSym(sym), lim = 1000;
        const r = await fetch(`https://data-api.binance.vision/api/v3/klines?symbol=${b}&interval=${iv(tf)}&limit=${lim}${to ? "&endTime=" + (to - 1) : ""}`);
        if (!r.ok) throw new Error("Binance " + r.status);
        const d = await r.json();
        return { bars: d.map(k => ({ timestamp: k[0], open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5] })), more: d.length === lim };
      },
      subscribe(sym, tf, cb) {
        if (isTR(tf)) { // velas de ticks o de rangos: cada operación entra en el constructor
          const d = dg(sym), E = tickEngine(tf, cb, v => +(+v).toFixed(d), trAgg(tf, d)), s0 = BTR[sym + "|" + tf]; if (s0 && s0.bar) E.seed(s0.bar, s0.asof, s0.cnt);
          let ws2 = null, alive2 = true, lt2 = s0 && s0.asof || 0;
          const open2 = () => { if (!alive2) return; ws2 = new WebSocket(`wss://data-stream.binance.vision/ws/${binSym(sym).toLowerCase()}@aggTrade`);
            ws2.onmessage = ev => { try { const x = JSON.parse(ev.data); if (x.e !== "aggTrade") return; let t = +x.T; if (t <= lt2) t = lt2 + 1; lt2 = t; E.ticks([[t, +x.p, +x.q]]); } catch (e) { /* mensaje raro */ } };
            ws2.onclose = () => { if (alive2) setTimeout(open2, 3000); }; };
          open2();
          return () => { alive2 = false; E.stop(); try { ws2 && ws2.close(); } catch (e) { /* ya cerrado */ } };
        }
        /* la vela llega cada 2 s por «kline»; entre medias, cada operación («aggTrade») mueve la vela al momento, como en MT5 */
        let ws = null, alive = true, cur = null, lastT = 0, raf = 0, dirty = false, lastEmit = 0;
        const flush = () => { raf = 0; if (!alive || !cur || !dirty) return; const now = performance.now(); if (now - lastEmit < 33 && !document.hidden) { if (!raf) raf = requestAnimationFrame(flush); return; } dirty = false; lastEmit = now; cb(Object.assign({}, cur)); };
        const kick = () => { dirty = true; if (document.hidden) flush(); else if (!raf) flush(); };
        const open = () => {
          if (!alive) return;
          const s0 = binSym(sym).toLowerCase();
          ws = new WebSocket(`wss://data-stream.binance.vision/stream?streams=${s0}@kline_${iv(tf)}/${s0}@aggTrade`);
          ws.onmessage = ev => {
            try {
              const m = JSON.parse(ev.data), d = m.data || m;
              if (d.e === "kline" && d.k) {
                const k = d.k, b = { timestamp: k.t, open: +k.o, high: +k.h, low: +k.l, close: +k.c, volume: +k.v };
                if (cur && b.timestamp < cur.timestamp) { cb(b); return; } // la vela anterior, ya cerrada
                if (cur && b.timestamp === cur.timestamp && lastT > d.E) { b.close = cur.close; b.high = Math.max(b.high, cur.high); b.low = Math.min(b.low, cur.low); b.volume = Math.max(b.volume, cur.volume); }
                cur = b; kick();
              } else if (d.e === "aggTrade") {
                if (!cur) return;
                const pr = +d.p, qn = +d.q, k = barKey(d.T, tf);
                if (k < cur.timestamp || !isFinite(pr)) return;
                if (k > cur.timestamp) cur = { timestamp: k, open: pr, high: pr, low: pr, close: pr, volume: qn };
                else { cur.high = Math.max(cur.high, pr); cur.low = Math.min(cur.low, pr); cur.close = pr; cur.volume += qn; }
                lastT = Math.max(lastT, d.T); kick();
                if (TRADE_HOOKS.size) TRADE_HOOKS.forEach(f => { try { f(sym, +d.T, pr, qn, !!d.m); } catch (e) { /* nada */ } });
              }
            } catch (e) { /* mensaje raro */ }
          };
          ws.onclose = () => { if (alive) setTimeout(open, 3000); };
        };
        open();
        return () => { alive = false; if (raf) cancelAnimationFrame(raf); try { ws && ws.close(); } catch (e) { /* ya cerrado */ } };
      }
    };
  }
  /* Velas de ticks y de rangos a partir de ticks [ms, precio, volumen]:
     - «N ticks»: cada vela junta N ticks; la siguiente empieza con el tick N+1.
     - «N rangos»: cada vela mide como mucho N pasos de precio (N × 10^-decimales). Cuando el precio se sale, la vela
       cierra en su borde y la siguiente abre ahí mismo (sin huecos); si el precio salta mucho, salen velas intermedias.
     Cada vela tiene una hora distinta (la de su primer tick, +1 ms si coincide). */
  function trAgg(tf, digits, size) {
    const p = tfParts(tf); if (!p || (p.u !== "T" && p.u !== "R")) return null;
    const N = p.n, rd = v => +(+v).toFixed(digits), R = size || rd(N * Math.pow(10, -digits));
    let cur = null, cnt = 0, lastTs = 0;
    const tsOf = t => { const v = Math.max(t, lastTs + 1); lastTs = v; return v; };
    const nb = (t, o, h, l, c, v) => ({ timestamp: tsOf(t), open: o, high: h, low: l, close: c, volume: v || 0 });
    return {
      kind: p.u, size: R,
      get cur() { return cur; }, get cnt() { return cnt; },
      seed(bar, c) { if (!bar) return; cur = Object.assign({}, bar); cnt = +c || (p.u === "T" ? N : 1); lastTs = Math.max(lastTs, bar.timestamp); },
      add(x) { // devuelve las velas que se cierran con este tick
        const t = +x[0], pr = rd(x[1]), v = +x[2] || 0, out = [];
        if (!isFinite(pr)) return out;
        if (!cur) { cur = nb(t, pr, pr, pr, pr, v); cnt = 1; return out; }
        if (p.u === "T") {
          if (cnt >= N) { out.push(cur); cur = nb(t, pr, pr, pr, pr, v); cnt = 1; }
          else { cur.high = Math.max(cur.high, pr); cur.low = Math.min(cur.low, pr); cur.close = pr; cur.volume = +(cur.volume + v).toFixed(6); cnt++; }
          return out;
        }
        const top = rd(cur.low + R), bot = rd(cur.high - R);
        if (pr > top) {
          cur.high = top; cur.close = top; out.push(cur); let o = top;
          for (let g = 0; pr > rd(o + R) && g < 500; g++) { out.push(nb(t, o, rd(o + R), o, rd(o + R), 0)); o = rd(o + R); }
          cur = nb(t, o, pr, o, pr, v);
        } else if (pr < bot) {
          cur.low = bot; cur.close = bot; out.push(cur); let o = bot;
          for (let g = 0; pr < rd(o - R) && g < 500; g++) { out.push(nb(t, o, o, rd(o - R), rd(o - R), 0)); o = rd(o - R); }
          cur = nb(t, o, o, pr, pr, v);
        } else { cur.high = Math.max(cur.high, pr); cur.low = Math.min(cur.low, pr); cur.close = pr; cur.volume = +(cur.volume + v).toFixed(6); }
        cnt++; return out;
      },
      build(ticks) { const out = []; (ticks || []).forEach(x => { this.add(x).forEach(b => out.push(b)); }); if (cur) out.push(Object.assign({}, cur)); return out; }
    };
  }
  /* Vela en vivo a partir de ticks: llegan en tandas de ~1 s y se reproducen con el ritmo con el que ocurrieron,
     así la vela se mueve tick a tick como en MetaTrader. Lo usan el precio público (ticks de la función «vivo») y
     tu MT5 (el programa 2.1 manda sus ticks junto a la vela). */
  function tickEngine(tf, cb, round, agg) {
    let cur = null, lastT = 0, lastQ = 0, raf = 0, dirty = false, lastEmit = 0, qEnd = 0, alive = true, lastArr = 0, ia = 0;
    const q = [], rd = round || (v => +v);
    const emit = () => { if (!cur || !alive) return; dirty = false; lastEmit = performance.now(); cb(Object.assign({}, cur)); };
    const setBar = b => { // una vela que manda (de «velas» o de MT5)
      if (!cur || b.timestamp > cur.timestamp) cur = Object.assign({}, b);
      else if (b.timestamp === cur.timestamp) Object.assign(cur, b);
      else { cb(Object.assign({}, b)); return; } // la vela anterior, ya cerrada: se corrige
      dirty = true;
    };
    const apply = it => {
      if (it.bar) { setBar(it.bar); return; }
      const x = it.x; if (x[0] <= lastT || (!cur && !agg)) return;
      if (agg) { agg.add(x).forEach(b => cb(Object.assign({}, b))); cur = agg.cur; lastT = x[0]; dirty = true; return; } // velas de ticks o de rangos
      const k = barKey(x[0], tf), pr = rd(x[1]);
      if (k > cur.timestamp) cur = { timestamp: k, open: pr, high: pr, low: pr, close: pr, volume: +x[2] || 0 };
      else if (k === cur.timestamp) { cur.high = Math.max(cur.high, pr); cur.low = Math.min(cur.low, pr); cur.close = pr; cur.volume = +((cur.volume || 0) + (+x[2] || 0)).toFixed(6); }
      else return;
      lastT = x[0]; dirty = true;
    };
    const pump = () => {
      raf = 0; if (!alive) return;
      const now = performance.now();
      while (q.length && q[0].due <= now) apply(q.shift());
      if (dirty && (now - lastEmit >= 33 || !q.length)) emit();
      if (q.length || dirty) raf = requestAnimationFrame(pump);
    };
    return {
      get cur() { return cur; }, get lastT() { return lastT; },
      seed(bar, asof, cnt) { if (bar && (!cur || bar.timestamp >= cur.timestamp)) { cur = Object.assign({}, bar); if (agg) agg.seed(bar, cnt); } if (asof > lastT) lastT = asof; if (lastQ < lastT) lastQ = lastT; },
      /* ticks [[ms, precio, volumen], …]; «after»: velas que mandan al acabar la tanda (MT5 manda la vela con sus ticks) */
      ticks(list, after) {
        if (!alive) return;
        const fresh = (Array.isArray(list) ? list : []).filter(x => Array.isArray(x) && x[0] > lastQ && isFinite(x[1])).sort((a, b) => a[0] - b[0]);
        const tail = (after || []).map(b => ({ bar: b }));
        if (!fresh.length && !tail.length) return;
        if (fresh.length) lastQ = fresh[fresh.length - 1][0];
        if (document.hidden || q.length > 400) { // en segundo plano: sin animar
          while (q.length) apply(q.shift()); fresh.forEach(x => apply({ x })); tail.forEach(apply); if (dirty) emit(); return;
        }
        const now = performance.now(), start = Math.max(now, qEnd), span0 = fresh.length ? fresh[fresh.length - 1][0] - fresh[0][0] : 0, span = span0 < 6 ? 0 : span0; // una tanda de la fuente rápida entra entera
        /* cada tanda se ve pasar en un cuarto de segundo como mucho: se aprecia el recorrido y el último precio sale enseguida
           (hasta el 2-ene-2027 ocupaba todo el rato hasta la siguiente, y con las rachas de Dukascopy eran 3 segundos). */
        if (lastArr) ia = ia ? ia * 0.7 + (now - lastArr) * 0.3 : now - lastArr; lastArr = now;
        const budget = Math.max(100, Math.min(250, (ia || 600) * 0.9)), k = Math.min(1, (start - now > 600 ? budget * 0.5 : budget) / Math.max(1, span));
        fresh.forEach(x => q.push({ x, due: start + (span ? (x[0] - fresh[0][0]) * k : 0) }));
        const endDue = start + span * k;
        tail.forEach(it => { it.due = endDue; q.push(it); });
        qEnd = span ? endDue + 1 : endDue;
        if (!raf) { if (now - lastEmit >= 16) pump(); else raf = requestAnimationFrame(pump); } // sin esperar a la siguiente imagen
      },
      /* las dos últimas velas de un sondeo: corrigen la anterior y completan la actual sin volver atrás en el tiempo */
      merge(bars, asof, flowing) {
        if (!alive) return;
        (bars || []).forEach(b => {
          if (!cur || b.timestamp > cur.timestamp) { if (cur) emit(); cur = Object.assign({}, b); if (asof > lastT) lastT = asof; dirty = true; }
          else if (b.timestamp === cur.timestamp) {
            cur.open = b.open; cur.high = Math.max(cur.high, b.high); cur.low = Math.min(cur.low, b.low);
            if (asof > lastT || !flowing) { cur.close = b.close; cur.volume = b.volume; if (asof > lastT) lastT = asof; } else cur.volume = Math.max(cur.volume || 0, b.volume || 0);
            dirty = true;
          } else cb(Object.assign({}, b));
        });
        if (lastQ < lastT) lastQ = lastT;
        if (dirty) emit();
      },
      stop() { alive = false; if (raf) cancelAnimationFrame(raf); raf = 0; q.length = 0; }
    };
  }
  /* gráficos de spread (como TradingView): una fórmula entre mercados, p. ej. EURUSD/GBPUSD, XAUUSD/XAGUSD o (US500+US100)*0.5.
     Cada vela se calcula con las de cada mercado a la misma hora (apertura, máximo, mínimo y cierre por separado; el máximo y el
     mínimo, los extremos). Solo para analizar: en un spread no se opera ni se ponen alertas. */
  const isExpr = s => { const t = String(s || ""); return /[\/*+()^]/.test(t) || /^[A-Z][A-Z0-9._!]*-[A-Z0-9(.]/i.test(t); };
  function exprParse(s) {
    const t = String(s).toUpperCase().replace(/\s+/g, ""), toks = t.match(/\d+(?:\.\d+)?|[A-Z][A-Z0-9._!]*|[-+*\/^()]/g);
    if (!toks || toks.join("") !== t) throw new Error("fórmula no válida");
    const out = [], ops = [], P = { "+": 1, "-": 1, "*": 2, "/": 2, "^": 3, "~": 4 }; let prev = null;
    for (const k of toks) {
      if (/^\d/.test(k)) out.push({ n: +k }); else if (/^[A-Z]/.test(k)) out.push({ s: k });
      else if (k === "(") ops.push(k);
      else if (k === ")") { while (ops.length && ops[ops.length - 1] !== "(") out.push({ o: ops.pop() }); if (!ops.length) throw new Error("sobra un paréntesis"); ops.pop(); }
      else { const o = k === "-" && (prev == null || /^[-+*\/^(]$/.test(prev)) ? "~" : k; // «-» al principio o tras otro signo: cambio de signo
        while (ops.length && ops[ops.length - 1] !== "(" && (P[ops[ops.length - 1]] > P[o] || (P[ops[ops.length - 1]] === P[o] && o !== "^" && o !== "~"))) out.push({ o: ops.pop() }); ops.push(o); }
      prev = k;
    }
    while (ops.length) { const o = ops.pop(); if (o === "(") throw new Error("falta cerrar un paréntesis"); out.push({ o }); }
    const syms = Array.from(new Set(out.filter(x => x.s).map(x => x.s))); if (!syms.length || syms.length > 6) throw new Error("hace falta de 1 a 6 mercados");
    const f = v => { const st = []; for (const x of out) { if (x.n != null) st.push(x.n); else if (x.s) st.push(v[x.s]); else if (x.o === "~") st.push(-st.pop()); else { const b = st.pop(), a = st.pop(); st.push(x.o === "+" ? a + b : x.o === "-" ? a - b : x.o === "*" ? a * b : x.o === "/" ? a / b : Math.pow(a, b)); } } return st.length === 1 ? st[0] : NaN; };
    if (!isFinite(f(Object.fromEntries(syms.map(x => [x, 1.37]))))) throw new Error("fórmula no válida");
    return { e: t, syms, f };
  }
  function spreadBar(E, bs) {
    const v = k => { const o = {}; E.syms.forEach((s, i) => { o[s] = bs[i][k]; }); return E.f(o); }, o = v("open"), c = v("close"), h = v("high"), l = v("low");
    return [o, c, h, l].every(isFinite) ? { timestamp: bs[0].timestamp, open: o, high: Math.max(o, c, h, l), low: Math.min(o, c, h, l), close: c, volume: 0 } : null;
  }
  function spread(mk) {
    const legs = {}, leg = s => legs[s] || (legs[s] = mk(s));
    return {
      id: "spread", label: "Spread · fórmula entre mercados", native: [], spread: true,
      async bars(sym, tf, to) {
        if (tfKind(tf) !== "time" || (TF_MS[tf] || 0) < 6e4) throw new Error("no disponible: los spreads funcionan con marcos de 1 minuto o más");
        const E = exprParse(sym), R = await Promise.all(E.syms.map(s => leg(s).bars(s, tf, to))), maps = R.map(r => new Map(((r && r.bars) || []).map(b => [b.timestamp, b])));
        const ts = Array.from(maps[0].keys()).filter(t => maps.every(m => m.has(t))).sort((a, b) => a - b);
        return { bars: ts.map(t => spreadBar(E, maps.map(m => m.get(t)))).filter(Boolean), more: R.every(r => r && r.more), delayed: R.some(r => r && r.delayed) };
      },
      subscribe(sym, tf, cb) {
        let E; try { E = exprParse(sym); } catch (e) { return () => {}; }
        const last = {}, uns = E.syms.map(s => leg(s).subscribe(s, tf, b => { last[s] = b; if (!E.syms.every(x => last[x])) return; const T = Math.max(...E.syms.map(x => last[x].timestamp));
          const c = spreadBar(E, E.syms.map(x => last[x].timestamp === T ? last[x] : { timestamp: T, open: last[x].close, high: last[x].close, low: last[x].close, close: last[x].close })); if (c) cb(c); })); // el que no ha cambiado de vela sigue con su último precio
        return () => uns.forEach(u => { try { u && u(); } catch (e) { /* nada */ } });
      }
    };
  }
  /* futuros con segundos: los que tienen su mercado de contado en Dukascopy (la misma lista que FUTPX en «velas») */
  const FSEC = new Set("NQ MNQ ES MES YM MYM RTY M2K NKD GC MGC SI SIL PL PA HG CL MCL BZ NG 6E 6B 6A 6N 6C 6S 6J BTC MBT ETH MET KC CC SB CT OJ ZS".split(" ")), futSec = s => FSEC.has(String(s || "").toUpperCase().trim().replace(/1!$/, ""));
  const PXT = {}, PXN = { "USATECH.IDX": "el Nasdaq 100 de contado", "USA500.IDX": "el S&P 500 de contado", "USA30.IDX": "el Dow Jones de contado", "USSC2000.IDX": "el Russell 2000 de contado", "JPN.IDX": "el Nikkei de contado", XAU: "el oro de contado", XAG: "la plata de contado", "XPT.CMD": "el platino de contado", "XPD.CMD": "el paladio de contado", "COPPER.CMD": "el cobre de contado", "LIGHT.CMD": "el petróleo WTI de contado", "BRENT.CMD": "el Brent de contado", "GAS.CMD": "el gas natural de contado", EUR: "el euro-dólar", GBP: "la libra-dólar", AUD: "el dólar australiano", NZD: "el dólar neozelandés", USD: "el cambio de contado", BTC: "el bitcoin de contado", ETH: "el ether de contado" };
  function publico(invoke, digits, live) {
    let delayed = false, deep = false, flowAt = 0, fast = ""; // fast: de dónde llega el precio al instante (precios.js)
    const V = window.TkVivo, canV = (sym, tf) => !!V && V.has(sym) && !isTR(tf) && (!/!$/.test(sym) || tf === "1d" || (TF_MS[tf] || 0) < 864e5), kOf = tf => t => barKey(t, tf);
    const round = v => +(+v).toFixed(digits);
    const snap = {}; // mercado|marco → última vela de «velas» y hasta qué tick llega (asof)
    const p = {
      id: "publico", nativeFn: tf => isSec(tf) || isTR(tf), // segundos, ticks y rangos: los arma la función «velas» con los ticks de Dukascopy
      get live() { return Date.now() - flowAt < 8000; },
      get fast() { return fast; },
      get label() { return fast ? "En vivo · " + fast : delayed ? "Precio público · con retraso" : p.live ? "Precio público · en vivo" : "Precio público"; }, get delayed() { return delayed; }, get deep() { return deep; },
      async bars(sym, tf, to, last) {
        if ((isTR(tf) || (isSec(tf) && !futSec(sym))) && /!$/.test(sym)) throw new Error("no disponible: los futuros de la fuente pública no tienen ticks");
        const aP = !to && canV(sym, tf) ? Promise.race([V.anchor(sym, invoke, last ? 50000 : 8000), new Promise(z => setTimeout(z, last ? 6000 : 2500))]) : null; // a la vez que las velas, el nivel de la fuente rápida
        const { data, error } = await invoke("velas", { sym, tf, to: to ? Math.floor(to / 1000) - 1 : undefined, toMs: to && isTR(tf) ? to - 1 : undefined, last: last ? 1 : undefined });
        if (error || !data || data.error) throw new Error((data && data.error) || (error && error.message) || "sin datos");
        delayed = !!data.delayed; deep = !!data.deep; if (data.digits != null && window.TkMarkets) TkMarkets.learn(sym, data.digits);
        const pk = sym + "|" + (isSec(tf) ? "s" : tf);
        if (data.proxy && !PXT[pk]) { PXT[pk] = 1; // futuro antiguo en minutos, o en segundos: se dice una vez de dónde salen las velas
          const nm = PXN[String(data.proxy).split("/")[0]] || data.proxy;
          try { window.toast && window.toast(isSec(tf) ? `${sym} en segundos: se calcula con ${nm}, con el mismo movimiento y llevado al precio del futuro. Puede variar un poco respecto al de la bolsa.` : `Velas antiguas de ${sym} en ${tf}: Yahoo no las guarda, así que salen de ${nm}, con el mismo movimiento y llevadas cada día al cierre del futuro.`); } catch (e) { /* nada */ } }
        let bars = tidyBars(data.bars.map(b => ({ timestamp: b[0], open: round(b[1]), high: round(b[2]), low: round(b[3]), close: round(b[4]), volume: b[5] || 0 })), tf, data.src !== "dukascopy" && !(isSec(tf) && data.proxy));
        let asof = +data.asof || 0, full = false;
        if (aP) { // lo que falta hasta ahora mismo, con la fuente rápida
          await aP; const f = isSec(tf) ? null : V.fill(sym, bars.map(b => [b.timestamp, b.open, b.high, b.low, b.close, b.volume]), asof, kOf(tf), tf);
          if (f) { full = true; asof = f.asof; delayed = false; fast = (f.fut ? "calculado con " : "") + f.label; bars = f.bars.map(b => ({ timestamp: b[0], open: round(b[1]), high: round(b[2]), low: round(b[3]), close: round(b[4]), volume: b[5] || 0 })); }
          else if (!isSec(tf) && !V.live(sym)) fast = "";
        }
        if (!to && bars.length) snap[sym + "|" + tf] = { at: Date.now(), full, bar: Object.assign({}, bars[bars.length - 1]), asof, cnt: +data.cnt || 0, size: +data.rs || 0, digits: data.digits != null ? +data.digits : digits };
        return { bars, more: !!data.more, asof };
      },
      /* ticks sueltos desde un momento (para rellenar un corte de los ticks en vivo) */
      async ticksAfter(sym, after) {
        try { const { data } = await invoke("velas", { sym, tf: "ticks", after: Math.floor(after) }); return data && Array.isArray(data.ticks) ? data.ticks : []; } catch (e) { return []; }
      },
      subscribe(sym, tf, cb) {
        /* Ticks en vivo (función «vivo», por Realtime) reproducidos con su ritmo: la vela se mueve tick a tick como en MT5.
           Cada 15 s (cada 60 s si llegan ticks) se piden las últimas velas a «velas» para corregir la vela anterior
           y por si se pierde algún tick. */
        let alive = true, t = null;
        if (isTR(tf)) { // velas de ticks o de rangos: solo con los ticks en vivo; si se cortan, se piden los que faltan
          const s0 = snap[sym + "|" + tf], dg0 = s0 && s0.digits != null ? s0.digits : digits, E = tickEngine(tf, cb, v => +(+v).toFixed(dg0), trAgg(tf, dg0, s0 && s0.size)); if (s0) E.seed(s0.bar, s0.asof, s0.cnt);
          let filling = false, held = [];
          const fill = async () => { filling = true; const gap = await p.ticksAfter(sym, E.lastT); if (!alive) return; filling = false; E.ticks(gap.filter(x => x[0] > E.lastT)); const h = held; held = []; h.forEach(l => E.ticks(l)); };
          const unR = live && live.subscribe && !/!$/.test(sym) ? live.subscribe(sym, list => {
            if (!alive || !Array.isArray(list) || !list.length) return;
            const back = flowAt > 0 && !p.live; flowAt = Date.now();
            if (filling) { held.push(list); return; }
            if (back && E.lastT) { held.push(list); fill(); return; }
            E.ticks(list);
          }) : null;
          if (s0 && s0.asof && Date.now() - s0.asof > 4000 && !/!$/.test(sym)) fill(); // lo que pasó entre la carga y ahora
          return () => { alive = false; E.stop(); if (unR) unR(); };
        }
        const E = tickEngine(tf, cb, round), s0 = snap[sym + "|" + tf];
        if (s0) E.seed(s0.bar, s0.asof);
        /* precio de siempre («vivo»): solo si no hay fuente rápida o si se ha caído */
        let unT = null;
        const slow = on => {
          if (!on) { if (unT) { unT(); unT = null; } return; }
          if (unT || !alive || !live || !live.subscribe || /!$/.test(sym)) return;
          unT = live.subscribe(sym, list => {
            if (!alive || !Array.isArray(list) || !list.length) return;
            const back = flowAt > 0 && !p.live; flowAt = Date.now(); E.ticks(list);
            if (back) { clearTimeout(t); t = setTimeout(poll, 400); } // vuelven los ticks tras un corte (pestaña oculta, relevo…): se rellena el hueco
          });
        };
        /* fuente rápida: antes de mover la vela tiene que estar relleno el hueco hasta ahora (si no, faltarían velas) */
        const useV = canV(sym, tf), dayFut = useV && /!$/.test(sym) && tf === "1d"; let up = false, whole = !!(s0 && s0.full && Date.now() - s0.at < 60000) || isSec(tf), dayBar = whole && s0 ? Object.assign({}, s0.bar) : null, lateT = null;
        const now2 = () => { clearTimeout(t); t = setTimeout(poll, 50); };
        const unV = useV ? V.subscribe(sym, invoke, list => {
          if (!alive) return; if (flowAt > 0 && Date.now() - flowAt > 60000 && !isSec(tf)) { whole = false; now2(); } flowAt = Date.now(); // tras un corte largo se rellena primero
          if (!whole) return;
          if (!dayFut) { E.ticks(list); return; }
          if (!dayBar || window.TkFast.ny(dayBar.timestamp).day !== window.TkFast.sessDay(Date.now())) return; // diaria de futuros: su hora no es la de las demás
          list.forEach(x => { const v = round(x[1]); dayBar.close = v; dayBar.high = Math.max(dayBar.high, v); dayBar.low = Math.min(dayBar.low, v); }); cb(Object.assign({}, dayBar));
        }, on => {
          up = on; clearTimeout(lateT); slow(!on);
          if (on) { if (isSec(tf)) fast = (V.calc(sym) ? "calculado con " : "") + V.label(sym); if (!whole) now2(); } else { fast = ""; whole = isSec(tf); now2(); }
        }) : null;
        if (!useV) slow(true); else lateT = setTimeout(() => { if (!up) slow(true); }, 5000);
        const poll = async () => {
          if (!alive) return; clearTimeout(t);
          try {
            const r = await p.bars(sym, tf, null, true), sn = snap[sym + "|" + tf];
            if (alive && r.bars.length) {
              if (dayFut) { dayBar = Object.assign({}, r.bars[r.bars.length - 1]); cb(Object.assign({}, dayBar)); }
              else { const c = E.cur, i = c ? r.bars.findIndex(b => b.timestamp >= c.timestamp) : -1; E.merge(r.bars.slice(i < 0 ? -2 : Math.min(Math.max(0, i - 1), r.bars.length - 2)), r.asof, p.live && whole); }
              if (up && sn && sn.full) whole = true;
            }
          } catch (e) { /* lo intenta otra vez */ }
          if (alive) { clearTimeout(t); t = setTimeout(poll, up && !whole ? 5000 : p.live ? 60000 : 15000); }
        };
        t = setTimeout(poll, useV && !whole ? 4000 : 15000);
        return () => { alive = false; clearTimeout(t); clearTimeout(lateT); E.stop(); if (unT) unT(); if (unV) unV(); };
      }
    };
    return p;
  }

  /* tus indicadores, los mismos en el gráfico y en la foto de una operación */
  function indList() {
    let a = ls.get("tk-ind2", null);
    if (!a) a = (ls.get("tk-ind", []) || []).filter(n => IND_BY[n]).map(n => ({ n, p: IND_BY[n][5].slice(), c: null }));
    if (window.TkInd) { const m = TkInd.migrate(a); if (m.changed) { a = m.list; ls.set("tk-ind2", a); } } // indicadores como TradingView (indicadores.js)
    return a.filter(x => IND_BY[x.n]);
  }
  /* los ajustes del gráfico viajan con la cuenta: se recuperan una vez, si los de la nube son más nuevos */
  let PULLED = false;
  async function cfgPull(load) {
    if (PULLED || !load) return; PULLED = true;
    try { const r = await load("__ajustes"); const d = r && r.list; if (d && d.cfg && (d.cfg.t || 0) > (CFG.t || 0)) { Object.keys(CFG).forEach(k => delete CFG[k]); Object.assign(CFG, CFG_DEF, d.cfg); uiMig(CFG, d.cfg); nwMig(CFG, d.cfg); if (d.tpl) ls.set("tk-cfgtpl", d.tpl); ls.set("tk-cfg", CFG); ALL.forEach(x => x.restyle && x.restyle()); } } catch (e) { /* sin conexión */ }
  }

  /* ---------- el gráfico ---------- */
  let inst = null;
  const ALL = new Set(), MODES = {}, TPLS = { data: null, t: 0, synced: false }; // plantillas de estilo (compartidas por todos los gráficos)
  function mount(el, opts) {
    for (const x of Array.from(ALL)) if (x.el === el || !document.body.contains(x.el)) destroyOne(x);
    const KEY = opts.key || "main", TFK = KEY === "main" ? "tk-tf" : "tk-tf-" + KEY;
    let MODE = MODES[KEY] || "live";
    let me = null;
    DARK = !!opts.dark;
    /* la barra de favoritos sale también en el móvil y la tableta (13-dic: en el móvil venía quitada y no había forma de verla) */
    function favShow0() { if (matchMedia("(hover: none)").matches && !ls.get("tk-favm1", false)) { ls.set("tk-favm1", 1); ls.set("tk-favshow", true); return true; } return ls.get("tk-favshow", true); }
    const st = { sym: opts.sym, tf: ls.get(TFK, opts.tf || "5m"), tool: "cursor", magnet: ls.get("tk-magnet", false), stay: ls.get("tk-stay", false), favShow: favShow0(), fav: ls.get("tk-fav", ["segment", "horizontalStraightLine", "fibonacciLine", "tkRect", "tkLong", "tkShort", "tkText"]), baseCur: ["cursor", "cursorDot", "cursorArrow"].includes(ls.get("tk-cur", "cursor")) ? ls.get("tk-cur", "cursor") : "cursor", emoji: "🚀", hidden: false, locked: false, sel: null, prov: null, unsub: null, quiet: false, price: null,
      color: ls.get("tk-color", null), last: LAST_SES, hist: [], fut: [] };
    if (!TF_MS[st.tf]) st.tf = "5m";
    CUR_TF = st.tf;
    const magMode = () => st.magnet === "strong" ? "strong_magnet" : st.magnet ? "weak_magnet" : "normal";
    const magTitle = () => st.magnet === "strong" ? "Imán fuerte: pega los puntos al precio exacto de la vela" : st.magnet ? "Imán débil: pega los puntos cuando estás cerca de la vela" : "Imán apagado";
    const HK = {}; // ganchos para grafico2.js (leyenda, práctica, informe…)
    const R = { on: false, all: [], idx: 0, timer: null, speed: ls.get("tk-speed", 2), cb: null, pos: null, trades: [], picking: false, tok: 0, more: false, fetching: false, fails: 0 };
    const groupBtn = g => { const cur = st.last[g[0]] && TOOL_NAME[st.last[g[0]]] ? st.last[g[0]] : g[2].find(x => x[0] !== "#")[0]; return `<div class="gx-grp" data-grp="${g[0]}"><button type="button" class="gx-tool" data-tool="${cur}" aria-pressed="${cur === "cursor"}" aria-label="${esc(TOOL_NAME[cur])}" title="${esc(TOOL_NAME[cur])}">${icon(cur)}</button>${g[2].length > 1 ? `<button type="button" class="gx-more" data-more="${g[0]}" aria-label="Más herramientas: ${esc(g[1])}" title="${esc(g[1])}"><svg width="6" height="6" viewBox="0 0 6 6" aria-hidden="true"><path d="M0 6L6 6 6 0z" fill="currentColor"/></svg></button>` : ""}</div>`; };
    el.innerHTML = `<div class="gx">
      <div class="gx-top" role="toolbar" aria-label="Barra del gráfico">
        <button type="button" class="gx-tb gx-sym" data-act="symbol" title="Buscar mercado">${icon("search", 16)}<b class="gx-symname">${esc(st.sym)}</b></button>
        <span class="gx-vs"></span>
        <div class="gx-tfq" role="group" aria-label="Marcos de tiempo favoritos"></div>
        <button type="button" class="gx-tb gx-tfdd" data-menu="tf" title="Todos los marcos (o escribe 5, 15, 1h, 4h, D…)"><b class="gx-tfname">${TF_SHORT[st.tf]}</b>${icon("chev", 14)}</button>
        <button type="button" class="gx-tb gx-typeb" data-menu="type" title="Tipo de gráfico"><span class="gx-typeic">${icon(typeIcon(CFG.type), 18)}</span>${icon("chev", 14)}</button>
        <span class="gx-vs"></span>
        <span class="gx-indg"><button type="button" class="gx-tb" data-act="ind" title="Indicadores (/)">${icon("fx", 18)}<span>Indicadores</span></button><button type="button" class="gx-tb gx-ic gx-indtpl" data-menu="indtpl" title="Plantillas de indicadores" aria-label="Plantillas de indicadores">${icon("chev", 14)}</button></span>
        <span class="gx-alslot"></span>
        <button type="button" class="gx-tb gx-rpbtn" data-mode="bt" aria-pressed="false" title="Reproducción: vuelve atrás en el tiempo y practica vela a vela">${icon("replay", 16)}<span>Reproducción</span></button>
        <span class="gx-vs"></span>
        <button type="button" class="gx-tb gx-ic" data-act="undo" title="Deshacer (Ctrl+Z)" aria-label="Deshacer">${icon("undo", 18)}</button>
        <button type="button" class="gx-tb gx-ic" data-act="redo" title="Rehacer" aria-label="Rehacer">${icon("redo", 18)}</button>
        <span class="gx-sp"></span>
        <span class="gx-src" aria-live="polite"></span>
        <span class="gx-layslot"></span>
        <button type="button" class="gx-tb gx-ic" data-act="qsearch" title="Búsqueda rápida (Ctrl + K)" aria-label="Búsqueda rápida">${icon("qsearch", 18)}</button>
        <button type="button" class="gx-tb gx-ic" data-act="shot" title="Captura del gráfico" aria-label="Captura del gráfico">${icon("camera", 18)}</button>
        <button type="button" class="gx-tb gx-ic" data-act="settings" title="Ajustes del gráfico" aria-label="Ajustes del gráfico">${icon("gear", 18)}</button>
        <button type="button" class="gx-tb gx-ic" data-act="full" title="Pantalla completa (Mayús + F)" aria-label="Pantalla completa">${icon("full", 18)}</button>
        <span class="gx-fullslot"></span>
        <button type="button" class="gx-tb gx-ic gx-moreb" data-menu="more" aria-haspopup="menu" title="Más: comparar, noticias, varios gráficos, captura…" aria-label="Más opciones del gráfico">${icon("dots", 18)}</button>
        <span class="gx-acslot"></span>
        <button type="button" class="gx-tb gx-operar" data-act="operar" aria-pressed="false" title="Operar: posiciones, órdenes y cuenta (práctica o tu MT5)">Operar</button>
      </div>
      <div class="gx-body">
        <div class="gx-tools" role="toolbar" aria-label="Herramientas de dibujo">
          ${GROUPS.map(groupBtn).join("")}
          <span class="gx-tsep"></span>
          <button type="button" class="gx-tool" data-act="ruler" aria-label="Medir" title="Medir (Mayús + clic en el gráfico)">${icon("ruler")}</button>
          <button type="button" class="gx-tool" data-act="zoom" aria-label="Acercar" title="Acercar (Mayús + clic para alejar)">${icon("zoom")}</button>
          <span class="gx-tsep"></span>
          <button type="button" class="gx-tool gx-mag" data-act="magnet" aria-pressed="${!!st.magnet}" data-strong="${st.magnet === "strong"}" aria-label="Imán" title="${magTitle()}">${icon("magnet")}</button>
          <button type="button" class="gx-tool" data-act="stay" aria-pressed="${st.stay}" aria-label="Seguir dibujando" title="Seguir en modo dibujo: la herramienta no se suelta al terminar">${icon("stay")}</button>
          <button type="button" class="gx-tool" data-act="lockall" aria-pressed="false" aria-label="Bloquear todos los dibujos" title="Bloquear todos los dibujos">${icon("lock")}</button>
          <button type="button" class="gx-tool" data-act="hide" aria-pressed="false" aria-label="Ocultar todos los dibujos" title="Ocultar todos los dibujos">${icon("eye")}</button>
          <span class="gx-tsep"></span>
          <button type="button" class="gx-tool" data-act="clear" aria-label="Borrar todos los dibujos de este mercado" title="Borrar todos los dibujos de este mercado">${icon("trash")}</button>
          <span class="gx-tsep"></span>
          <button type="button" class="gx-tool" data-act="tree" aria-label="Lista de dibujos" title="Lista de dibujos">${icon("tree")}</button>
          <button type="button" class="gx-tool gx-hidet" data-act="hidetools" aria-label="Guardar la barra de herramientas" title="Guardar la barra de herramientas">${icon("chevL")}</button>
          <button type="button" class="gx-tool" data-act="keys" aria-label="Atajos de teclado" title="Atajos de teclado (?)">${icon("kbd")}</button>
          <button type="button" class="gx-tool" data-act="favbar" aria-pressed="${st.favShow}" aria-label="Barra de favoritos" title="Barra de favoritos (marca herramientas con la estrella)">${icon(st.favShow ? "starOn" : "star")}</button>
        </div>
        <div class="gx-canvas"><div class="gx-tfbox" hidden role="status"><span>Marco</span><b></b><small>Intro para cambiar</small></div><button type="button" class="gx-showtools" data-act="showtools" aria-label="Mostrar la barra de herramientas" title="Mostrar la barra de herramientas">${icon("chevR", 14)}</button><div class="gx-chart"></div><svg class="gx-free" hidden aria-hidden="true"></svg><div class="gx-favbar" hidden role="toolbar" aria-label="Herramientas favoritas"><span class="gx-fgrip" title="Arrastra para mover">${icon("grip", 16)}</span><div class="gx-favs"></div></div><div class="gx-btbadge" hidden>Backtesting · <span></span></div><div class="gx-msg" hidden></div><div class="gx-hint" hidden></div>
          <div class="gx-float" hidden role="toolbar" aria-label="Dibujo elegido">
            <div class="gx-sw">${PALETTE.map(c => `<button type="button" class="gx-c" data-color="${c}" style="background:${c}" aria-label="Color ${c}"></button>`).join("")}<label class="gx-cc" title="Otro color"><input type="color" data-f="color" aria-label="Otro color"></label></div>
            <span class="gx-vs"></span>
            <label class="gx-fl"><span class="sr">Grosor</span><select data-f="width">${[1, 1.5, 2, 3, 4].map(w => `<option value="${w}">${String(w).replace(".", ",")} px</option>`).join("")}</select></label>
            <label class="gx-fl"><span class="sr">Estilo de línea</span><select data-f="dash"><option value="solid">Continua</option><option value="dashed">Discontinua</option><option value="dotted">Punteada</option></select></label>
            <span class="gx-ftext"><span class="gx-vs"></span><textarea data-f="text" rows="1" placeholder="Escribe un texto…" aria-label="Texto del dibujo" maxlength="500"></textarea>
              <label class="gx-fl"><span class="sr">Tamaño del texto</span><select data-f="size">${[11, 12, 14, 16, 20, 24, 32].map(s => `<option value="${s}">${s}</option>`).join("")}</select></label></span>
            <label class="gx-fill"><input type="checkbox" data-f="fill"> Relleno</label>
            <button type="button" class="gx-tb gx-ic" data-fa="txt" title="Opciones de texto: tamaño, negrita, cursiva, color y posición" aria-label="Opciones de texto">${icon("textOpt", 17)}</button>
            <button type="button" class="gx-tb gx-ic" data-fa="tpl" title="Plantillas: guarda este estilo y úsalo en otros dibujos" aria-label="Plantillas de estilo">${icon("tplMark", 17)}</button>
            <button type="button" class="gx-tb gx-ic" data-fa="tfs" title="En qué marcos de tiempo se ve este dibujo" aria-label="Marcos en los que se ve">${icon("clock", 17)}</button>
            <span class="gx-vs"></span>
            <button type="button" class="gx-tb gx-ic" data-fa="lock" aria-pressed="false" title="Bloquear" aria-label="Bloquear dibujo">${icon("lock", 17)}</button>
            <button type="button" class="gx-tb gx-ic" data-fa="dup" title="Duplicar" aria-label="Duplicar dibujo">${icon("dup", 17)}</button>
            <button type="button" class="gx-tb gx-ic" data-fa="del" title="Borrar (Supr)" aria-label="Borrar dibujo">${icon("trash", 17)}</button>
          </div>
        </div>
      </div>
      <div class="gx-pop" hidden></div>
      <div class="gx-modal" hidden><div class="gx-dlg" role="dialog" aria-modal="true"></div></div>
      <div class="gx-replay" hidden>
        <div class="gx-rrow gx-start">
          <b class="gx-rtitle">¿Desde cuándo quieres practicar?</b>
          <button type="button" class="gx-btn" data-back="1">Hace 1 día</button><button type="button" class="gx-btn" data-back="7">1 semana</button><button type="button" class="gx-btn" data-back="30">1 mes</button><button type="button" class="gx-btn" data-back="90">3 meses</button>
          <label class="gx-date"><span class="sr">Fecha y hora</span><input type="datetime-local" class="gx-in"></label><button type="button" class="gx-btn" data-act="godate">Ir</button>
          <span class="gx-rhelp">o toca una vela del gráfico</span>
        </div>
        <div class="gx-play" hidden>
          <div class="gx-pmain">
            <button type="button" class="gx-pb" data-act="back10" aria-label="Retroceder 10 velas" title="Retroceder 10 velas (Mayús + ←)"><svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.5 5l-5 5 5 5M15.5 5l-5 5 5 5"/></svg></button>
            <button type="button" class="gx-pb" data-act="prev" aria-label="Retroceder una vela" title="Retroceder una vela (←)"><svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" stroke="currentColor" stroke-width="0" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4.5v11L6 10z"/></svg></button>
            <button type="button" class="gx-pb gx-main gx-pround" data-act="play" aria-label="Reproducir" title="Reproducir / pausa (espacio)"><svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M6 3.8v12.4L16.5 10z"/></svg></button>
            <button type="button" class="gx-pb" data-act="next" aria-label="Avanzar una vela" title="Avanzar una vela (→)"><svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" stroke="currentColor" stroke-width="0" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4.5v11L12.5 10zM13.6 4.5h2.2v11h-2.2z"/></svg></button>
            <button type="button" class="gx-pb" data-act="fwd10" aria-label="Avanzar 10 velas" title="Avanzar 10 velas (Mayús + →)"><svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 5l5 5-5 5M9.5 5l5 5-5 5"/></svg></button>
            <label class="gx-spd" title="Velocidad (velas por segundo)"><span class="sr">Velocidad</span><select class="gx-in" data-act="speed">${[1, 2, 5, 10, 20].map(v => `<option value="${v}" ${v === R.speed ? "selected" : ""}>${v}×</option>`).join("")}</select></label>
            <span class="gx-pbrk"></span>
            <div class="gx-scrub" title="Arrastra para ir a cualquier punto"><span class="gx-s0" hidden></span><input type="range" class="gx-range" min="1" max="2" value="1" step="1" aria-label="Arrastra para ir a cualquier punto"><span class="gx-s1" hidden>Ahora</span></div>
            <span class="gx-when"></span>
            <span class="gx-ptr"><button type="button" class="gx-sb gx-sell gx-pq" data-sim="sell" title="Vender: abre una simulada en venta. Mueve el stop y el objetivo arrastrando sus puntos; se guardan aparte de tus operaciones reales."><small>V</small><b class="gx-pqs">—</b></button><button type="button" class="gx-sb gx-buy gx-pq" data-sim="buy" title="Comprar: abre una simulada en compra. Mueve el stop y el objetivo arrastrando sus puntos; se guardan aparte de tus operaciones reales."><small>C</small><b class="gx-pqb">—</b></button>
            <button type="button" class="gx-btn" data-act="closesim" hidden>Cerrar ahora</button></span>
            <span class="gx-pmw"><button type="button" class="gx-pb gx-pmore" data-act="pmore" aria-haspopup="menu" aria-expanded="false" aria-label="Más opciones" title="Más: elegir punto, otra fecha y tu práctica de hoy">···</button>
              <span class="gx-pmenu" role="menu" hidden>
                <span class="gx-rrow gx-stats"></span>
                <button type="button" role="menuitemcheckbox" class="gx-pmi gx-cutb" data-act="cut" aria-pressed="false" title="Toca cualquier vela, atrás o adelante, y sigue desde ahí (C)">${icon("cut", 16)}<span>Elegir punto</span></button>
                <button type="button" role="menuitem" class="gx-pmi" data-act="restart"><svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="13" height="12" rx="2.5"/><path d="M3.5 8.5h13M7 3v3M13 3v3"/></svg><span>Otra fecha</span></button>
              </span></span>
          </div>
        </div>
      </div>
    </div>`;
    const $ = s => el.querySelector(s), $$ = s => Array.from(el.querySelectorAll(s));
    const box = $(".gx-chart");
    const ch = KC.init(box, { locale: "es-ES", timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Madrid", styles: styles(), decimalFold: { threshold: 99 } });
    /* las líneas de la librería (horizontal, vertical, línea de precio, canal…) se pintan con «styles»: al cambiar su estilo
       desde cualquier sitio (ventana de ajustes, plantillas, barra) se rehace a partir de extendData, para que lo que ves sea lo guardado */
    /* ojo: la librería MEZCLA extendData (lo que no viene se queda, y en listas y objetos por dentro también). Con __replace se sustituye entero:
       para plantillas, «predeterminados» y Cancelar, que el dibujo quede exactamente como se pide */
    { const oo0 = ch.overrideOverlay.bind(ch); ch.overrideOverlay = f => { if (f && f.__replace && f.id && f.extendData) { const g = Object.assign({}, f); delete g.__replace; try { oo0({ id: f.id, extendData: null }); } catch (e) { /* sigue */ } f = g; } try { if (f && f.id && f.extendData && !f.styles) { const o = (ch.getOverlays({ id: f.id }) || [])[0]; if (o && BUILTIN.includes(o.name)) f = Object.assign({}, f, { styles: { line: lineSt(sty({ extendData: f.extendData })), text: { color: f.extendData.color || pal().cob } } }); } } catch (e) { /* tal cual */ } return oo0(f); }; }
    const markBg = () => { const cv = box.closest(".gx-canvas") || box.parentNode, cd = CDK(); if (!cv) return; if (cd !== DARK) cv.dataset.cbg = cd ? "dark" : "light"; else delete cv.dataset.cbg; };
    let cd0 = CDK(); // si el fondo pasa de claro a oscuro (o al revés) se rehacen los indicadores con sus colores legibles
    // color propio de la escala de precios (la barra con los precios), en el panel de velas y en los de indicadores
    const paintAxis = () => { try { const ids = [].concat(ch.getPaneOptions ? ch.getPaneOptions() : []).map(o => o && o.id).filter(Boolean); (ids.length ? ids : ["candle_pane"]).forEach(id => { const d = ch.getDom(id, "yAxis"); if (d) d.style.background = CFG.axBgMode === "own" ? (CFG.axBg || (CDK() ? "#20232c" : "#eef1f7")) : ""; }); } catch (e) { /* aún montando */ } };
    const paintBg = () => { markBg(); setTimeout(paintAxis, 0); box.style.background = CFG.bgMode === "grad" ? `linear-gradient(180deg, ${CFG.bg || pal().card}, ${CFG.bg2 || (DARK ? "#1d2333" : "#e9edf6")})` : (CFG.bg || ""); if (CFG.bgMode === "grad") { BGC = CFG.bg || pal().card; return; } setTimeout(() => { let n = box, c = ""; while (n && n.nodeType === 1) { c = getComputedStyle(n).backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) break; n = n.parentNode; c = ""; } BGC = c || null; }, 0); };
    paintBg();
    let lastCross = null;
    ch.subscribeAction("onCrosshairChange", d => { lastCross = d; });
    function crossBar() {
      if (!lastCross) return null;
      if (lastCross.kLineData) return lastCross.kLineData;
      return lastCross.x == null ? null : barAtPx(lastCross.x, lastCross.y, lastCross.paneId);
    }
    function barAtPx(x, y, paneId) { // la vela que hay en ese punto del gráfico
      try {
        let r = ch.convertFromPixel([{ x, y }], { paneId: paneId || "candle_pane" }); r = Array.isArray(r) ? r[0] : r;
        const list = ch.getDataList(); if (!r || !list.length) return null;
        if (r.dataIndex != null) return list[Math.max(0, Math.min(list.length - 1, r.dataIndex))] || null;
        if (r.timestamp != null) { let best = null; for (const b of list) { if (b.timestamp <= r.timestamp) best = b; else break; } return best; }
      } catch (e) { /* fuera del gráfico */ }
      return null;
    }

    const msg = t => { const m = $(".gx-msg"); m.hidden = !t; m.textContent = t || ""; };
    const hint = t => { const m = $(".gx-hint"); m.hidden = !t; m.textContent = t || ""; };
    const setSrc = () => { $(".gx-src").textContent = R.on ? "Práctica · " + (st.prov ? st.prov.label.split(" · ")[0] : "") : (st.prov ? st.prov.label : ""); };
    const digits = () => { if (isExpr(st.sym)) { const c = Math.abs((st.lastBar && st.lastBar.close) || 1); return c >= 1000 ? 2 : c >= 10 ? 3 : c >= 1 ? 4 : 5; } const v = opts.digits && opts.digits(st.sym); return v != null && isFinite(v) ? v : guessDigits(st.sym); };
    const curColor = () => st.color || pal().cob;
    function pickProv() {
      if (isExpr(st.sym)) return wd(spread(s => binSym(s) ? binance() : publico(opts.invoke, guessDigits(s), opts.ticks)));
      if (opts.mt5 && opts.mt5.has(st.sym) && (KEY === "main" || !(window.TkVivo && TkVivo.has(st.sym)))) return wd(opts.mt5.provider(st.sym));
      if (binSym(st.sym)) return wd(binance());
      return wd(publico(opts.invoke, digits(), opts.ticks));
    }

    /* datos en vivo (en KLineChart 10, «forward» = velas más antiguas y «backward» = más nuevas) */
    const live = {
      getBars: async ({ type, timestamp, callback }) => {
        if (type === "backward") { callback([], { backward: false }); return; }
        if (type === "init" && st.xfServe) { const L = st.xfServe; st.xfServe = null; callback(L, { forward: false, backward: false }); return; }
        const prov = st.prov;
        try {
          if (type === "init") msg("Cargando precios…");
          const r = await prov.bars(st.sym, st.tf, type === "forward" ? timestamp : null);
          if (prov !== st.prov) return;
          if (type === "init" && st.anchor && r.bars.length) {
            const need = st.anchor - (TF_MS[st.tf] || 3e5) * 60; let guard = 0;
            while (r.more && r.bars.length && r.bars[0].timestamp > need && guard++ < 18) {
              const o = await prov.bars(st.sym, st.tf, r.bars[0].timestamp); if (prov !== st.prov) return;
              const older = o.bars.filter(b => b.timestamp < r.bars[0].timestamp); if (!older.length) { r.more = false; break; }
              r.bars = older.concat(r.bars); r.more = o.more;
            }
            st.anchor = null;
          }
          msg(type === "init" && !r.bars.length ? "No hay velas para este mercado en este marco." : "");
          const bx = NOTIME.includes(CFG.type) && type === "init" ? typeBox(r.bars) : null;
          const nb = XFORM.includes(CFG.type) ? xform(r.bars, bx) : r.bars;
          if (NOTIME.includes(CFG.type) && type === "init") { st.xfBase = r.bars.slice(); st.xfOut = nb; st.xfBox = bx; // para seguir en vivo
            const bsp = Math.max(4, Math.min(CFG.type === "pnf" ? 26 : 18, (box.clientWidth || 800) * 0.8 / Math.max(10, nb.length))); setTimeout(() => { try { ch.setBarSpace(bsp); ch.scrollToRealTime(); } catch (e) { /* nada */ } }, 0); } // pocas cajas o columnas: que se vean bien
          callback(nb, { forward: r.more && r.bars.length > 0 && !NOTIME.includes(CFG.type), backward: false });
          if (type === "forward" && !r.more && prov.id === "publico" && !prov.deep && st.limTold !== st.tf) { // al llegar al principio de lo que guarda la fuente pública
            st.limTold = st.tf; const d = { "1m": "un mes", "3m": "un mes", "5m": "dos meses", "15m": "dos meses", "30m": "dos meses", "45m": "dos meses", "1h": "dos años", "2h": "dos años", "4h": "dos años" }[st.tf];
            if (d) { hint(`El precio público solo guarda ${d} de velas de ${tfName(st.tf)}. Para ver más atrás, usa un marco mayor o conecta tu MT5.`); setTimeout(() => hint(""), 6000); }
          }
          if (type === "init" && r.bars.length) { st.lastBar = r.bars[r.bars.length - 1]; HK.onData && HK.onData(); if (CFG.type === "footprint") setTimeout(fpLoad, 120); if (isExpr(st.sym)) setTimeout(applyLook, 0); /* spreads: decimales según el valor */ st.price = r.bars[r.bars.length - 1].close; opts.onPrice && opts.onPrice(st.price, st.sym); }
          setSrc();
        } catch (e) {
          if (type === "init") msg(isExpr(st.sym) ? "La fórmula «" + st.sym + "» no se puede dibujar: " + (/no disponible/i.test(e.message) ? e.message.replace(/^no disponible: /, "") : /fórmula|paréntesis|mercados/.test(e.message) ? e.message : "algún mercado no tiene precios ahora") + ". Ejemplos: EURUSD/GBPUSD, XAUUSD/XAGUSD, (US500+US100)/2."
            : "No se pudieron cargar los precios de " + st.sym + ". " + (/no disponible/i.test(e.message) ? "Este mercado o marco aún no tiene precios públicos." : "Prueba otra vez en un momento."));
          callback([], false);
        }
      },
      subscribeBar: ({ callback }) => {
        if (st.unsub) st.unsub();
        glideStop(false); GL.cur = null; GL.lastIn = 0; // otro mercado o marco: nada se desliza desde el anterior
        st.unsub = st.prov.subscribe(st.sym, st.tf, bar => { feedLive(bar, callback); st.price = bar.close; st.lastBar = bar; opts.onPrice && opts.onPrice(bar.close, st.sym); HK.onBar && HK.onBar(bar, "live"); if (st.prov && st.prov.label !== st.srcShown) { st.srcShown = st.prov.label; setSrc(); } });
      },
      unsubscribeBar: () => { glideStop(false); GL.cur = null; if (st.unsub) { st.unsub(); st.unsub = null; } }
    };
    function feedLive(bar, cb) {
      if (CFG.type === "ha") { const dl = ch.getDataList(), last = dl[dl.length - 1], prev = last && last.timestamp === bar.timestamp ? dl[dl.length - 2] : last; cb(haList([bar], prev)[0]); return; }
      if (NOTIME.includes(CFG.type)) { xfLive(bar, cb); return; }
      glide(bar, cb);
    }
    /* Renko, ruptura de líneas, Kagi y punto y figura en vivo: la vela que llega entra en las de debajo (st.xfBase), se
       rehacen las cajas o líneas (como mucho 10 veces por segundo) y solo se mandan al gráfico las que cambian o son nuevas. */
    function xfLive(bar, cb) {
      const B = st.xfBase; if (!B || !B.length) return;
      const L = B[B.length - 1];
      if (bar.timestamp === L.timestamp) B[B.length - 1] = Object.assign({}, bar); else if (bar.timestamp > L.timestamp) { B.push(Object.assign({}, bar)); if (B.length > 20000) B.shift(); } else return;
      st.xfCb = cb; if (st.xfT) return;
      st.xfT = setTimeout(() => {
        st.xfT = 0; if (R.on || !NOTIME.includes(CFG.type)) return;
        const out = xform(st.xfBase, st.xfBox), prev = st.xfOut || [], same = (a, b) => a && b && a.timestamp === b.timestamp && a.open === b.open && a.high === b.high && a.low === b.low && a.close === b.close;
        let i = 0; while (i < out.length && i < prev.length && same(out[i], prev[i])) i++;
        if (i >= out.length && out.length === prev.length) return;
        if (i < prev.length - 1) { st.xfOut = out; st.xfServe = out; ch.resetData(); return; } // cambió algo de antes: se repinta todo (sin pedir velas otra vez)
        st.xfOut = out; for (let j = i; j < out.length; j++) st.xfCb(Object.assign({}, out[j]));
      }, 100);
    }
    /* Movimiento suave de la vela en vivo: entre un precio y el siguiente, el cierre (y con él la mecha, la etiqueta y la
       línea del último precio) se desliza en lo que tarda en llegar el siguiente (de 60 a 260 ms), en vez de saltar.
       Una vela nueva o una corrección de la anterior se pinta al momento. Desde el 2-ene-2027 viene apagado, porque enseña cada precio hasta 0,26 s tarde; se enciende en Ajustes → Símbolo. */
    const GL = { cur: null, from: 0, hi: 0, lo: 0, to: null, t0: 0, dur: 0, raf: 0, cb: null, lastIn: 0, lastF: 0 };
    function glideStop(fin) { if (GL.raf) cancelAnimationFrame(GL.raf); GL.raf = 0; if (fin && GL.to && GL.cb) { GL.cur = Object.assign({}, GL.to); GL.cb(Object.assign({}, GL.to)); } GL.to = null; }
    function glide(bar, cb) {
      const now = performance.now(), gap = GL.lastIn ? now - GL.lastIn : 200; GL.lastIn = now;
      if (!CFG.glide || document.hidden || !GL.cur || bar.timestamp !== GL.cur.timestamp || !isFinite(bar.close)) {
        if (GL.cur && bar.timestamp > GL.cur.timestamp) glideStop(true); else glideStop(false);
        if (!GL.cur || bar.timestamp >= GL.cur.timestamp) GL.cur = Object.assign({}, bar);
        cb(bar); return;
      }
      const shown = GL.cur; GL.cb = cb; GL.from = shown.close; GL.hi = shown.high; GL.lo = shown.low; GL.to = Object.assign({}, bar); GL.t0 = now;
      GL.dur = Math.max(60, Math.min(260, gap * 0.85));
      if (Math.abs(bar.close - shown.close) < 1e-12) { glideStop(true); return; }
      if (!GL.raf) GL.raf = requestAnimationFrame(glideStep);
    }
    function glideStep(now) {
      GL.raf = 0; const T = GL.to; if (!T || !GL.cb) return;
      if (now - GL.lastF < 20 && now - GL.t0 < GL.dur) { GL.raf = requestAnimationFrame(glideStep); return; } // ~50 imágenes por segundo como mucho
      GL.lastF = now;
      const k = Math.min(1, (now - GL.t0) / GL.dur), e = 1 - Math.pow(1 - k, 3), c = GL.from + (T.close - GL.from) * e;
      if (k >= 1) { glideStop(true); return; }
      const b = Object.assign({}, T, { close: c, high: Math.max(GL.hi, c), low: Math.min(GL.lo, c) });
      b.high = Math.min(Math.max(b.high, b.open, c), Math.max(T.high, c)); b.low = Math.max(Math.min(b.low, b.open, c), Math.min(T.low, c));
      GL.cur = b; GL.cb(b);
      GL.raf = requestAnimationFrame(glideStep);
    }
    const feedReplay = b => { if (!R.cb) return; if (CFG.type === "ha") { const dl = ch.getDataList(), last = dl[dl.length - 1], prev = last && last.timestamp === b.timestamp ? dl[dl.length - 2] : last; R.cb(haList([b], prev)[0]); } else R.cb(b); };
    const replayLoader = {
      getBars: ({ type, callback }) => { if (type === "init") callback(CFG.type === "ha" ? haList(R.all.slice(0, R.idx + 1)) : R.all.slice(0, R.idx + 1), { backward: false, forward: false }); else callback([], false); },
      subscribeBar: ({ callback }) => { R.cb = callback; },
      unsubscribeBar: () => { R.cb = null; }
    };
    const pp = () => CFG.prec != null && CFG.prec !== "auto" ? +CFG.prec : digits();
    function applyLook() {
      try { const sy = ch.getSymbol && ch.getSymbol(); if (!sy || sy.pricePrecision !== pp()) ch.setSymbol({ ticker: st.sym, pricePrecision: pp(), volumePrecision: 0 }); } catch (e) { /* nada */ }
      try { const tz = !CFG.tz || CFG.tz === "auto" ? Intl.DateTimeFormat().resolvedOptions().timeZone : CFG.tz; if (!ch.getTimezone || ch.getTimezone() !== tz) ch.setTimezone(tz); } catch (e) { /* nada */ }
      try { const fk = [CFG.xDow, CFG.xDate, CFG.xH12].join("|"); if (st.fmtK !== fk) { st.fmtK = fk; ch.setFormatter({ formatDate: fmtDate }); } } catch (e) { /* versión sin formato propio */ }
      let wm = box.querySelector(".gx-wm"); if (CFG.wm) { if (!wm) { wm = document.createElement("div"); wm.className = "gx-wm"; box.insertBefore(wm, box.firstChild); } wm.textContent = st.sym + " · " + (TF_SHORT[st.tf] || st.tf); wm.style.opacity = Math.max(2, Math.min(40, +CFG.wmOp || 8)) / 100; } else if (wm) wm.remove();
    }
    function load() {
      st.prov = pickProv(); setSrc(); CUR_DIGITS = digits(); CUR_TF = st.tf;
      ch.setSymbol({ ticker: st.sym, pricePrecision: pp(), volumePrecision: 0 }); setTimeout(applyLook, 0);
      ch.setPeriod(TFS.find(t => t[0] === st.tf)[2]);
      $(".gx-symname").textContent = st.sym;
    }
    ch.setDataLoader(live);

    /* ---------- indicadores ---------- */
    const activeInd = indList;
    function applyInd() { setTimeout(() => { try { paintAxis(); } catch (e) { /* aún montando */ } }, 60);
      ch.removeIndicator();
      const def = IND_COLORS();
      activeInd().forEach(x => {
        if (window.TkInd && TkInd.has(x.n)) { try { TkInd.create(ch, x, { tf: st.tf, digits: digits(), sym: st.sym, fetch: tf => st.prov ? st.prov.bars(st.sym, tf, null) : Promise.resolve([]), list: () => activeInd() }); } catch (e) { console.error("indicador", x.n, e); } return; }
        const meta = IND_BY[x.n], v = { name: x.n, calcParams: x.p && x.p.length ? x.p : meta[5] };
        if (["RSI", "MACD", "KDJ", "STOCHRSI", "CCI", "WR", "DMI", "PSY", "BIAS", "VR", "BRAR", "CR", "TRIX", "ROC"].includes(x.n)) v.precision = 2;
        if (["ATR", "MA", "EMA", "WMA", "VWAP", "BOLL", "SAR", "BBI", "ICHIMOKU", "SUPERTREND", "KELTNER", "DONCHIAN"].includes(x.n)) v.precision = digits();
        if (x.c) { const cols = [x.c].concat(def.filter(c => c !== x.c)); v.styles = { lines: cols.map(c => ({ color: c, size: 1.5, style: "solid", smooth: false, dashedValue: [2, 2] })) }; }
        if (x.h || (x.tfs && x.tfs.length && !x.tfs.includes(st.tf))) v.visible = false;
        if (x.w || x.ls) { v.styles = v.styles || { lines: def.map(c => ({ color: c, size: 1.5, style: "solid", smooth: false, dashedValue: [2, 2] })) }; v.styles.lines = v.styles.lines.map(l => Object.assign({}, l, x.w ? { size: x.w } : {}, x.ls ? { style: x.ls === "solid" ? "solid" : "dashed", dashedValue: x.ls === "dotted" ? [1, 3] : [5, 4] } : {})); }
        if (HK.indCreate) HK.indCreate(v, x);
        if (meta[4] || x.ov) { v.paneId = "candle_pane"; ch.createIndicator(v, true); } else ch.createIndicator(v, false);
      });
      applyType();
      HK.afterInd && HK.afterInd();
    }
    function applyType() { try { ch.removeIndicator({ name: "TKTYPE" }); } catch (e) { /* no estaba */ } if (DRAWN.includes(CFG.type)) ch.createIndicator({ name: "TKTYPE", paneId: "candle_pane", extendData: { t: CFG.type } }, true); if (CFG.type === "footprint") setTimeout(fpLoad, 50); else if (FP.key) fpReset(); fpZoom(); }
    /* la huella necesita velas anchas para leer los números: hasta 240 px (con velas, 50 como siempre) */
    function fpZoom() {
      const on = CFG.type === "footprint", bsp = ch.getBarSpace(), cur = bsp && bsp.bar ? bsp.bar : 8;
      try { ch.setLayoutOptions({ barSpaceLimit: { max: on ? 240 : 50 } }); } catch (e) { /* versión sin límites */ }
      if (on && !FP.zoomed && cur < 40) { FP.zoomed = true; try { ch.setBarSpace(90); applyRight(); ch.scrollToRealTime(); } catch (e) { /* nada */ } }
      if (!on) { FP.zoomed = false; if (cur > 50) try { ch.setBarSpace(12); } catch (e) { /* nada */ } }
    }
    /* ===== huella de volumen: compras y ventas por nivel de precio dentro de cada vela =====
       Cripto: volumen real de Binance (de cada segundo o minuto, con lo que compró y vendió el agresor) y, en vivo, cada operación.
       Resto: función «velas» (fp) con los ticks de Dukascopy; como en divisas no hay volumen central, cada tick cuenta como compra
       si sube y como venta si baja (aproximado, y así se dice en el gráfico). La vela de ahora se pide de nuevo cada 15 s. */
    const FP = { key: "", step: 0, bars: new Map(), have: new Set(), busy: false, note: "", ver: 0, poll: 0, hook: null, histEnd: 0, liveFrom: 0, kick: 0, err: 0 };
    const fpOk = () => CFG.type === "footprint" && tfKind(st.tf) === "time" && (TF_MS[st.tf] || 0) >= 6e4;
    ch.__tkfp = FP; // el dibujo (TKTYPE) lee la huella de aquí: lo que va en extendData se copia
    function fpRepaint() { if (CFG.type !== "footprint") return; try { ch.overrideIndicator({ name: "TKTYPE", extendData: { t: "footprint", v: ++FP.ver } }); } catch (e) { /* nada */ } }
    function fpReset() { FP.bars.clear(); FP.have.clear(); FP.key = ""; FP.note = ""; FP.histEnd = 0; FP.liveFrom = 0; FP.err = 0; if (FP.poll) { clearInterval(FP.poll); FP.poll = 0; } if (FP.hook) { TRADE_HOOKS.delete(FP.hook); FP.hook = null; } }
    function fpStepOf(list) { // filas: «ticks por fila» o, en automático, unas 10 filas en una vela normal (1, 2 o 5 ticks por potencia de 10)
      const dg = digits(), tick = Math.pow(10, -dg), n = Math.round(+CFG.fpRows || 0);
      if (n > 0) return +(n * tick).toFixed(dg + 2);
      const rg = list.slice(-150).map(b => b.high - b.low).filter(v => v > 0).sort((a, b) => a - b), med = rg[Math.floor(rg.length / 2)] || tick * 10;
      const raw = Math.max(1, med / 10 / tick), e = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / e;
      return +(tick * (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * e).toFixed(dg + 2);
    }
    function fpAdd(t, lo, hi, buy, sell) { // reparte entre las filas que tocó
      const s = FP.step, a = Math.floor(lo / s + 1e-9), z = Math.max(a, Math.floor(hi / s + 1e-9)), n = z - a + 1; let d = FP.bars.get(t);
      if (!d) { d = { m: new Map(), lo: a, hi: z }; FP.bars.set(t, d); }
      for (let r = a; r <= z; r++) { const c = d.m.get(r) || [0, 0]; c[0] += buy / n; c[1] += sell / n; d.m.set(r, c); }
      d.lo = Math.min(d.lo, a); d.hi = Math.max(d.hi, z);
    }
    function fpSet(t, r0, b, sl) { const d = { m: new Map(), lo: r0, hi: r0 + b.length - 1 }; b.forEach((v, j) => { if (v || sl[j]) d.m.set(r0 + j, [v, sl[j]]); }); FP.bars.set(t, d); }
    function fpKick() { if (FP.kick) return; FP.kick = setTimeout(() => { FP.kick = 0; fpRepaint(); }, 250); }
    function fpLive() {
      if (R.on) return; FP.liveFrom = barKey(Date.now(), st.tf);
      if (binSym(st.sym)) { FP.hook = (sym, T, pr, q, sellAgg) => { if (sym !== st.sym || T <= FP.histEnd || !FP.step) return; const t = barKey(T, st.tf); fpAdd(t, pr, pr, sellAgg ? 0 : q, sellAgg ? q : 0); FP.have.add(t); fpKick(); }; TRADE_HOOKS.add(FP.hook); return; }
      FP.poll = setInterval(async () => {
        if (CFG.type !== "footprint" || document.hidden || !FP.step) return;
        try { const { data } = await opts.invoke("velas", { sym: st.sym, tf: "fp", bt: st.tf, n: 2, step: FP.step }); ((data && data.bars) || []).forEach(([t, r0, b, sl]) => { fpSet(t, r0, b, sl); FP.have.add(t); }); fpRepaint(); } catch (e) { /* la siguiente */ }
      }, 15000);
    }
    async function fpLoad() {
      if (CFG.type !== "footprint" || FP.busy) return;
      if (!fpOk()) { FP.note = "La huella de volumen necesita un marco de tiempo de 1 minuto o más."; fpRepaint(); return; }
      const list = ch.getDataList(); if (!list.length) return;
      const key = st.sym + "|" + st.tf + "|" + Math.round(+CFG.fpRows || 0) + "|" + (R.on ? "r" : "v");
      if (FP.key !== key) { fpReset(); FP.key = key; FP.step = fpStepOf(list); fpLive(); }
      const vr = ch.getVisibleRange(), ms = TF_MS[st.tf], a = Math.max(0, Math.floor(vr.from) - 3), b = Math.min(list.length - 1, Math.ceil(vr.to));
      const want = []; for (let i = a; i <= b; i++) { const t = list[i].timestamp; if (!FP.have.has(t) && !(FP.liveFrom && t > FP.liveFrom && binSym(st.sym))) want.push(t); }
      if (!want.length || FP.err > 3) return;
      FP.busy = true; const k0 = FP.key;
      try {
        const from = want[0], to = Math.min(Date.now(), want[want.length - 1] + ms);
        if (binSym(st.sym)) { // velas pequeñas con lo que compró el agresor (columna 9 de Binance)
          const L = [[1e3, "1s"], [6e4, "1m"], [3e5, "5m"], [9e5, "15m"], [36e5, "1h"]].find(([m]) => m < ms && (to - from) / m <= 12000) || [36e5, "1h"];
          let t = from, n = 0; const bs = binSym(st.sym);
          while (t < to && n < 14) {
            const r = await fetch(`https://data-api.binance.vision/api/v3/klines?symbol=${bs}&interval=${L[1]}&startTime=${t}&endTime=${to - 1}&limit=1000`); if (!r.ok) throw new Error("Binance " + r.status);
            const j = await r.json(); if (FP.key !== k0) return; if (!Array.isArray(j) || !j.length) break;
            j.forEach(k => { const v = +k[5], bv = +k[9]; fpAdd(barKey(+k[0], st.tf), +k[3], +k[2], bv, Math.max(0, v - bv)); });
            t = +j[j.length - 1][0] + L[0]; n++;
          }
          if (to >= Date.now() - ms) FP.histEnd = Math.max(FP.histEnd, Date.now());
          FP.note = "Huella con el volumen real de Binance (" + (L[0] === 1e3 ? "segundo a segundo" : "vela de " + L[1]) + "; en vivo, cada operación).";
        } else {
          const { data, error } = await opts.invoke("velas", { sym: st.sym, tf: "fp", bt: st.tf, n: Math.min(300, want.length + 1), fromMs: from, toMs: to, step: FP.step });
          if (FP.key !== k0) return; if (error || !data || !Array.isArray(data.bars)) throw new Error((data && data.error) || "sin respuesta");
          data.bars.forEach(([t, r0, bb, sl]) => fpSet(t, r0, bb, sl));
          FP.note = "Huella aproximada" + (data.src === "ticks" ? ": en divisas no hay volumen central; cada tick cuenta como compra si sube y como venta si baja." : " con velas de " + String(data.src || "").replace("MIN", " min").replace("HOUR", " h").toLowerCase() + ": la que sube cuenta como compra y la que baja como venta.") + (/mt5/i.test((st.prov || {}).id || "") ? " Con el precio público." : "");
        }
        want.forEach(t => FP.have.add(t)); FP.err = 0;
      } catch (e) { FP.err++; FP.note = "No se pudo cargar la huella: " + (e.message || e); }
      finally { FP.busy = false; }
      fpRepaint();
    }
    { let tm = 0; ch.subscribeAction("onVisibleRangeChange", () => { if (CFG.type !== "footprint") return; clearTimeout(tm); tm = setTimeout(fpLoad, 350); }); }
    function saveInd(a) { ls.set("tk-ind2", a); applyInd(); }
    function applyScale() { try { ch.overrideYAxis({ paneId: "candle_pane", name: (HK.scaleName && HK.scaleName()) || CFG.scale || "normal", reverse: !!CFG.inv, position: CFG.pos === "left" ? "left" : "right", gap: { top: (+CFG.mTop >= 0 ? +CFG.mTop : 20) / 100, bottom: (+CFG.mBot >= 0 ? +CFG.mBot : 10) / 100 } }); } catch (e) { /* versión sin ejes propios */ } }
    function applyRight() { try { const bs = ch.getBarSpace(), w = (bs && bs.bar) || 8; ch.setOffsetRightDistance(Math.max(0, +CFG.mRight || 0) * w * (CFG.type === "footprint" && w > 40 ? .25 : 1)); } catch (e) { /* nada */ } } // con la huella (velas anchas), menos hueco a la derecha

    /* ---------- dibujos ---------- */
    /* Mayús al dibujar o al mover un punto: líneas a 0°, 45° o 90°; rectángulos y elipses perfectos */
    const SNAP_LINE = ["segment", "rayLine", "straightLine", "tkInfoLine", "tkAngle", "tkArrow", "tkArrowMarker", "tkForecast", "fibonacciLine", "tkFibExt", "parallelStraightLine", "priceChannelLine", "tkRegression", "tkPriceNote", "tkTriangle", "tkPitchfork", "tkSchiff", "tkSchiffMod", "tkInsidePf", "tkFibChannel", "tkFibFan", "tkGannFan", "tkXABCD", "tkCypher", "tkABCD", "tkHS", "tkTriPat", "tkThreeDrives", "tkEw5", "tkEwABC", "tkEwTri", "tkEwWXY", "tkEwWXYXZ", "tkCurve", "tkArc", "tkDoubleCurve", "tkRotRect", "tkPriceRange", "tkDateRange"];
    const SNAP_BOX = ["tkRect", "tkEllipse", "tkCircle", "tkGannBox", "tkGannSq", "tkMeasure", "tkFibCircles"];
    function snapPoint(points, idx, pt, box2) {
      if (!st.shift || points.length < 2 || !pt) return;
      const ai = idx > 0 ? idx - 1 : 1, a = points[ai]; if (!a || a.value == null) return;
      try {
        const [pa, pb] = ch.convertToPixel([{ timestamp: a.timestamp, dataIndex: a.dataIndex, value: a.value }, { timestamp: pt.timestamp, dataIndex: pt.dataIndex, value: pt.value }], { paneId: "candle_pane" });
        const dx = pb.x - pa.x, dy = pb.y - pa.y, T = Math.tan(Math.PI / 8);
        if (box2) { const d = Math.max(Math.abs(dx), Math.abs(dy)); const y = pa.y + (dy < 0 ? -1 : 1) * Math.abs(dx); const v = ch.convertFromPixel([{ x: pb.x, y }], { paneId: "candle_pane" }); const r = Array.isArray(v) ? v[0] : v; if (r && r.value != null && d) pt.value = r.value; return; }
        if (Math.abs(dy) <= Math.abs(dx) * T) { pt.value = a.value; return; }                         // horizontal
        if (Math.abs(dx) <= Math.abs(dy) * T) { pt.timestamp = a.timestamp; if (a.dataIndex != null) pt.dataIndex = a.dataIndex; return; } // vertical
        const y = pa.y + (dy < 0 ? -1 : 1) * Math.abs(dx), v = ch.convertFromPixel([{ x: pb.x, y }], { paneId: "candle_pane" }), r = Array.isArray(v) ? v[0] : v; if (r && r.value != null) pt.value = r.value; // 45°
      } catch (e) { /* sin ajuste */ }
    }
    const snapHooks = name => SNAP_LINE.includes(name) || SNAP_BOX.includes(name) ? {
      performEventMoveForDrawing: ({ points, performPointIndex, performPoint }) => snapPoint(points, performPointIndex, performPoint, SNAP_BOX.includes(name)),
      performEventPressedMove: ({ points, performPointIndex, performPoint }) => { if (st.dragging) snapPoint(points, performPointIndex, performPoint, SNAP_BOX.includes(name)); }
    } : {};
    let SIDE = null; // asa de lado que se está arrastrando (sideMove)
    const evs = name => Object.assign({
      onDrawEnd: e => { const k = st.tool, n = e.overlay.name, id = e.overlay.id; afterDraw(e.overlay); save(); doneTool(k);
        if (st.stay) return;
        if (HK.textEdit && TEXT_NEW.includes(n)) { showFloat(id, false); setTimeout(() => { if (getOv(id)) HK.textEdit(id, { all: true }); }, 40); return; } // como en TradingView: se escribe ahí mismo
        showFloat(id, TEXTABLE.includes(n) && n !== "tkEmoji"); },
      onPressedMoveEnd: e => { st.dragging = false; SIDE = null; afterDraw(e.overlay); save(); },
      onRemoved: () => { if (!st.quiet) queueSave(); },
      onRightClick: e => { const o = e.overlay; if (HK.ovMenu && o && o.groupId === "draw" && !(o.isDrawing && o.isDrawing())) { try { e.preventDefault && e.preventDefault(); } catch (x) { /* nada */ } HK.ovMenu(o, e); return true; } removeSel(o.id); return true; }, // botón derecho: menú del dibujo (grafico3.js)
      onSelected: e => { if (st.tool === "eraser") { removeSel(e.overlay.id); return; } showFloat(e.overlay.id, false); },
      onDeselected: () => hideFloat(true), // lo avisa la librería: ella ya sabe a cuál pasa (no hay que tocar su selección)
      /* la librería solo avisa «elegido» la primera vez: si lo quitaste con Esc o pulsando fuera del lienzo, para ella seguía elegido
         y al volver a pulsarlo no se marcaba (y Supr no lo borraba). Pulsarlo o arrastrarlo lo elige siempre. */
      onClick: e => { const o = e && e.overlay; if (o && o.groupId === "draw" && st.sel !== o.id && st.tool !== "eraser" && !(o.isDrawing && o.isDrawing())) showFloat(o.id, false); return false; },
      onPressedMoveStart: e => { const o0 = e && e.overlay; if (o0 && o0.groupId === "draw" && st.sel !== o0.id) showFloat(o0.id, false); st.dragging = true; const k = e && e.figure && e.figure.key; SIDE = /^side(?=[TBLR])[TB]?[LR]?$/.test(k || "") ? { k, snap: e.overlay.points.map(q => Object.assign({}, q)) } : null; },
      onPressedMoving: e => { st.dragging = true; if (SIDE && e && e.overlay) sideMove(e.overlay, SIDE); }
    }, snapHooks(name));
    function posComplete(o) {
      const P = o.points.map(q => ({ timestamp: q.timestamp, value: q.value })), e = P[0].value, buy = (o.extendData || {}).side !== "sell";
      const L = ch.getDataList(), ms = TF_MS[st.tf] || 3e5;
      let i = L.findIndex(k => k.timestamp >= P[0].timestamp); if (i < 0) i = L.length - 1;
      const endTs = n => (i + n < L.length ? L[i + n].timestamp : L[L.length - 1].timestamp + (i + n - L.length + 1) * ms);
      if (P.length >= 3) { const end = P[1].timestamp > P[0].timestamp ? P[1].timestamp : endTs(20); ch.overrideOverlay({ id: o.id, points: [P[0], { timestamp: P[0].timestamp, value: P[1].value }, { timestamp: P[0].timestamp, value: P[2].value }, { timestamp: end, value: e }] }); return; }
      let tr = 0, n = 0; for (let j = Math.max(1, i - 14); j <= i && j < L.length; j++) { const k = L[j], pc = L[j - 1].close; tr += Math.max(k.high - k.low, Math.abs(k.high - pc), Math.abs(k.low - pc)); n++; }
      const r = (n ? tr / n * 1.5 : 0) || Math.abs(e) * .004, sl = buy ? e - r : e + r, tp = buy ? e + 2 * r : e - 2 * r;
      ch.overrideOverlay({ id: o.id, points: [P[0], { timestamp: P[0].timestamp, value: sl }, { timestamp: P[0].timestamp, value: tp }, { timestamp: endTs(20), value: e }] });
    }
    function afterDraw(o) {
      if (o.name === "tkPos" && o.groupId === "draw" && !(o.extendData && o.extendData.sim) && o.points.length < 4) { posComplete(o); o = getOv(o.id) || o; }
      if (o.name === "tkPos" && !(o.extendData && o.extendData.sim) && o.points.length >= 3 && opts.onPosition) {
        opts.onPosition({ side: o.extendData.side, entry: o.points[0].value, stop: o.points[1].value, tp: o.points[2].value, digits: digits() });
      }
    }
    const getOv = id => ch.getOverlays({ id })[0];
    const tfOk = tfs => !tfs || !tfs.length || tfs.includes(st.tf);
    function serial() { return ch.getOverlays({ groupId: "draw" }).map(o => Object.assign({ name: o.name, points: o.points.map(p => ({ timestamp: p.timestamp, value: p.value })), extendData: o.extendData, styles: o.styles, lock: o.lock }, o.zLevel ? { z: o.zLevel } : {}, (st.tfsById || {})[o.id] ? { tfs: st.tfsById[o.id] } : {})); }
    function applyTfVis() { const m = st.tfsById || {}; ch.getOverlays({ groupId: "draw" }).forEach(o => { if (m[o.id]) ch.overrideOverlay({ id: o.id, visible: !st.hidden && tfOk(m[o.id]) }); }); }
    let saveT = null;
    let pend = null, qT = null;
    function flushRemote() { clearTimeout(saveT); if (!pend) return; const p = pend; pend = null; try { opts.saveDrawings && opts.saveDrawings(p.sym, p.list, p.t); } catch (e) { /* lo reintenta la copia local */ } }
    /* dónde se guardan los dibujos: por mercado (todos los gráficos de ese mercado los comparten y se ven a la vez), o por
       gráfico si en «Varios gráficos» se quita «Dibujos» de lo que se sincroniza */
    const dk = () => opts.drawKey ? opts.drawKey(st.sym) : st.sym;
    function persist(list) { const sym = dk(), t = Date.now(); ls.set("tk-draw-" + sym, { t, list }); pend = { sym, list, t }; clearTimeout(saveT); saveT = setTimeout(flushRemote, 500);
      ls.set("tk-hist-" + sym, { h: st.hist.slice(-30), f: st.fut.slice(-30) }); // deshacer que sigue al recargar
      ALL.forEach(x => { if (x !== me && x.drawKey === sym && x.reloadDraw) x.reloadDraw(list); }); } // los demás gráficos que comparten dibujos
    const queueSave = () => { clearTimeout(qT); qT = setTimeout(() => { if (!st.quiet) save(); }, 0); };
    const onHide = () => { if (document.visibilityState === "hidden") flushRemote(); };
    document.addEventListener("visibilitychange", onHide); window.addEventListener("pagehide", flushRemote);
    function save() {
      const list = serial(), j = JSON.stringify(list);
      if (st.hist[st.hist.length - 1] !== j) { st.hist.push(j); if (st.hist.length > 60) st.hist.shift(); st.fut = []; }
      persist(list);
    }
    /* el 30-dic-2026 hubo unas horas en que los dibujos podían guardarse con el tamaño fijo: aquí vuelven a los precios y horas donde se pusieron */
    const unfix = d => {
      const ed = d.extendData; if (!ed || !("fix" in ed || ed.fxo || ed.fx0)) return d; const e = Object.assign({}, ed); ["fix", "fxo", "fxs", "fxq", "fx0"].forEach(k => delete e[k]);
      const ok = Array.isArray(ed.fx0) && ed.fx0.length === d.points.length && ed.fxs === d.points.map(q => q.timestamp + ":" + q.value).join("|"); return Object.assign({}, d, { extendData: e }, ok ? { points: ed.fx0.map(q => ({ timestamp: q[0], value: q[1] })) } : {});
    };
    function build(list) {
      st.quiet = true; ch.removeOverlay({ groupId: "draw" }); st.quiet = false;
      st.tfsById = {};
      (list || []).forEach(d => { if (d && d.name && d.points) { d = unfix(d); const id = ch.createOverlay(Object.assign({ name: d.name, groupId: "draw", points: d.points, extendData: d.extendData, styles: d.styles, lock: !!d.lock || st.locked, visible: !st.hidden && tfOk(d.tfs), zLevel: +d.z || 0, mode: magMode() }, evs(d.name))); if (id && d.tfs && d.tfs.length) st.tfsById[id] = d.tfs.slice(); } });
    }
    async function restore() {
      const key = dk(), loc = ls.get("tk-draw-" + key, null), lt = loc && !Array.isArray(loc) ? loc.t || 0 : 0;
      let list = loc ? (Array.isArray(loc) ? loc : loc.list) : null;
      if (opts.loadDrawings) {
        try {
          const rem = await opts.loadDrawings(key);
          if (rem) { const rl = Array.isArray(rem) ? rem : rem.list, rt = Array.isArray(rem) ? 0 : rem.t || 0; if (!loc || rt > lt || (!lt && !rt && rl)) list = rl; else if (lt > rt && loc) { pend = { sym: key, list, t: lt }; flushRemote(); } }
        } catch (e) { /* uso la copia local */ }
      }
      if (key !== dk()) return; // mientras tanto cambió de mercado
      build(list); const cur = JSON.stringify(serial()), hs = ls.get("tk-hist-" + key, null);
      if (hs && hs.h && hs.h.length && hs.h[hs.h.length - 1] === cur) { st.hist = hs.h; st.fut = hs.f || []; } else { st.hist = [cur]; st.fut = []; }
    }
    function undo() { if (st.hist.length < 2) return; st.fut.push(st.hist.pop()); const l = JSON.parse(st.hist[st.hist.length - 1]); build(l); persist(l); hideFloat(); }
    function redo() { if (!st.fut.length) return; const j = st.fut.pop(); st.hist.push(j); const l = JSON.parse(j); build(l); persist(l); hideFloat(); }
    function newStyle(name, factory) {
      const ed = { color: factory ? pal().cob : curColor(), width: 1.5, dash: "solid" };
      if (name === "tkText") { ed.text = "Texto"; ed.size = 16; }
      if (name === "tkCallout") { ed.text = "Nota"; ed.size = 13; }
      if (name === "tkNote") { ed.text = "Nota"; ed.size = 13; }
      if (name === "tkPin") { ed.text = ""; ed.size = 13; }
      if (name === "tkTable") { ed.text = "Mercado,Entrada,Stop;" + st.sym + ",—,—"; ed.size = 12; }
      if (name === "tkImage" && st.pendingImg) { ed.img = st.pendingImg; }
      if (name === "tkSignpost") { ed.text = "Señal"; ed.size = 12; }
      if (name === "tkComment") { ed.text = "Comentario"; ed.size = 13; }
      if (name === "tkPriceNote" || name === "tkFlag" || name === "tkArrowUp" || name === "tkArrowDown") { ed.text = ""; ed.size = 12; }
      if (name === "tkEmoji") { ed.text = st.emoji || "🙂"; ed.size = 28; }
      if (FILLABLE.includes(name)) ed.fop = 24; // que el color del fondo se vea desde que lo colocas
      const def = !factory && (tplAll()[name] || {}).def; if (def) Object.assign(ed, JSON.parse(JSON.stringify(def))); // como TradingView: el último estilo que usaste en esta herramienta
      ["fix", "fxo", "fxs", "fxq", "fx0"].forEach(k => delete ed[k]); return ed;
    }
    /* Cursor de demostración (como en TradingView): deja un rastro que se desvanece, para enseñar el gráfico a otros */
    let DEMO = null;
    function demoTrail(on) {
      const cv0 = el.querySelector(".gx-canvas"); if (!cv0) return;
      if (!on) { if (DEMO) { cv0.removeEventListener("pointermove", DEMO.mv); cancelAnimationFrame(DEMO.raf); DEMO.cv.remove(); DEMO = null; } return; }
      if (DEMO) return;
      const cv = document.createElement("canvas"); cv.className = "gx-demo"; cv.setAttribute("aria-hidden", "true"); cv0.appendChild(cv);
      DEMO = { cv, pts: [], raf: 0 };
      DEMO.mv = e => { const r = cv0.getBoundingClientRect(); DEMO.pts.push({ x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() }); if (!DEMO.raf) DEMO.raf = requestAnimationFrame(paint); };
      const paint = () => { if (!DEMO) return; const r = cv0.getBoundingClientRect(), dpr = devicePixelRatio || 1; if (cv.width !== Math.round(r.width * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
        const x = cv.getContext("2d"), now = performance.now(); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, r.width, r.height); DEMO.pts = DEMO.pts.filter(p => now - p.t < 900);
        x.lineCap = "round"; x.lineJoin = "round"; for (let i = 1; i < DEMO.pts.length; i++) { const a = DEMO.pts[i - 1], b = DEMO.pts[i], k = 1 - (now - b.t) / 900; x.strokeStyle = alpha(pal().cob, (k * .85).toFixed(3)); x.lineWidth = 2 + 4 * k; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); }
        DEMO.raf = DEMO.pts.length ? requestAnimationFrame(paint) : 0; };
      cv0.addEventListener("pointermove", DEMO.mv);
    }
    function applyCursor() {
      const c = st.tool === "eraser" ? "eraser" : st.baseCur, g = el.querySelector(".gx"); g.dataset.cur = c === "cursorDot" ? "dot" : c === "cursorArrow" || c === "cursorDemo" ? "arrow" : c === "eraser" ? "eraser" : "";
      demoTrail(c === "cursorDemo");
      try { const show = c === "cursor" || c === "eraser"; ch.setStyles({ crosshair: { horizontal: { line: { show } }, vertical: { line: { show } } } }); } catch (e) { /* estilo no disponible */ }
    }
    /* quita el dibujo que se estaba empezando (para que al cambiar de herramienta no se quede «enganchado») */
    function cancelDrawing() {
      try { ch.getOverlays({ groupId: "draw" }).filter(o => o.currentStep != null && o.currentStep !== -1).forEach(o => { st.quiet = true; ch.removeOverlay({ id: o.id }); st.quiet = false; }); } catch (e) { st.quiet = false; }
    }
    /* Imagen: se elige un archivo, se reduce a 800 px (JPEG) y luego se dibuja el rectángulo donde va */
    function pickImage() {
      const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*";
      inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) { setTool("__base"); return; }
        const rd = new FileReader(); rd.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, 800 / Math.max(im.width, im.height)), cv = document.createElement("canvas"); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
          st.pendingImg = cv.toDataURL(/png|gif|svg/.test(f.type) ? "image/png" : "image/jpeg", .82); if (st.pendingImg.length > 900000) st.pendingImg = cv.toDataURL("image/jpeg", .7);
          setTool("tkImage"); st.pendingImg = null; hint("Dibuja el rectángulo donde va la imagen."); setTimeout(() => hint(""), 2500); }; im.onerror = () => { hint("No se pudo abrir esa imagen."); setTool("__base"); }; im.src = rd.result; }; rd.readAsDataURL(f); };
      inp.click();
    }
    function setTool(k) {
      if (FR && FR.k !== k) endFree(false);
      cancelDrawing();
      if (k === "__base") k = st.baseCur || "cursor";            // volver al cursor de siempre (tras dibujar, Esc…)
      st.tool = k;
      if (CURSORS.includes(k)) showInGroup("cursor", k);
      $$("[data-tool]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.tool === k)));
      if (CURSORS.includes(k)) {
        if (k !== "eraser") { st.baseCur = k; ls.set("tk-cur", k); }  // el borrador nunca se queda como cursor por defecto
        applyCursor();
        if (k === "eraser") { hint("Borrador: toca un dibujo para borrarlo. Esc o la cruz para salir."); setTimeout(() => hint(""), 2600); }
        return;
      }
      applyCursor();
      hideFloat();
      if (FREE.includes(k)) { startFree(k); return; }
      if (k === "tkImage" && !st.pendingImg) { pickImage(); return; } // primero eliges la imagen, luego dibujas dónde va
      const name = k === "tkLong" || k === "tkShort" ? "tkPos" : k;
      const TD = tplAll()[name] || {};
      const ed = k === "tkLong" || k === "tkShort" ? Object.assign(TD.def ? JSON.parse(JSON.stringify(TD.def)) : {}, { side: k === "tkLong" ? "buy" : "sell" }) : newStyle(name);
      const o = { name, groupId: "draw", extendData: ed, mode: magMode() };
      if (BUILTIN.includes(name)) o.styles = { line: lineSt(sty({ extendData: ed })), text: { color: ed.color || pal().cob } };
      const nid = ch.createOverlay(Object.assign(o, evs(name)));
      if (nid && typeof nid === "string" && TD.def && TD.defV && TD.defV.length) { st.tfsById = st.tfsById || {}; st.tfsById[nid] = TD.defV.slice(); } // visibilidad de lo último usado
    }
    const doneTool = k => setTool(st.stay && k && !CURSORS.includes(k) ? k : "__base");
    /* favoritos */
    function toggleFav(k) { const i = st.fav.indexOf(k); if (i >= 0) st.fav.splice(i, 1); else st.fav.push(k); ls.set("tk-fav", st.fav); renderFav(); return i < 0; }
    function renderFav() {
      const bar = $(".gx-favbar"), box2 = $(".gx-favs");
      box2.innerHTML = st.fav.filter(k => TOOL_NAME[k]).map(k => `<button type="button" class="gx-tool" data-tool="${k}" aria-pressed="${st.tool === k}" aria-label="${esc(TOOL_NAME[k])}" title="${esc(TOOL_NAME[k])}">${icon(k)}</button>`).join("");
      bar.hidden = !st.favShow || !st.fav.length;
      const p = ls.get("tk-favpos", null);
      if (p) { const pr = bar.parentNode, mw = pr ? pr.clientWidth - bar.offsetWidth : 1e9, mh = pr ? pr.clientHeight - bar.offsetHeight : 1e9; bar.style.left = Math.max(0, Math.min(mw, p.x)) + "px"; bar.style.top = Math.max(0, Math.min(mh, p.y)) + "px"; bar.style.transform = "none"; }
      favLow();
      const fb = $('[data-act="favbar"]'); if (fb) { fb.setAttribute("aria-pressed", String(st.favShow)); fb.innerHTML = icon(st.favShow ? "starOn" : "star"); }
    }
    /* va abajo, encima del eje de tiempo, mientras no la muevas: arriba tapaba la leyenda y los botones de compra y venta */
    function favLow() {
      const bar = $(".gx-favbar"); if (!bar) return; const low = !ls.get("tk-favpos", null); bar.classList.toggle("lowfav", low); if (!low) return;
      let ax = 30; try { const d = ch.getDom("x_axis_pane", "main") || ch.getDom("x_axis_pane"); if (d) ax = d.getBoundingClientRect().height || ax; } catch (e) { /* lo de siempre */ }
      bar.style.setProperty("--favb", Math.round(ax + 10) + "px");
    }
    window.addEventListener("resize", () => { if (document.body.contains(el)) setTimeout(renderFav, 150); });
    (() => {
      const grip = $(".gx-fgrip"), bar = $(".gx-favbar"); let d = null;
      grip.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); const r = bar.getBoundingClientRect(), pr = bar.parentNode.getBoundingClientRect(); d = { dx: e.clientX - r.left, dy: e.clientY - r.top, pr }; grip.setPointerCapture(e.pointerId); });
      grip.addEventListener("pointermove", e => { if (!d) return; const x = Math.max(0, Math.min(d.pr.width - bar.offsetWidth, e.clientX - d.pr.left - d.dx)), y = Math.max(0, Math.min(d.pr.height - bar.offsetHeight, e.clientY - d.pr.top - d.dy)); bar.style.left = x + "px"; bar.style.top = y + "px"; bar.style.transform = "none"; });
      grip.addEventListener("pointerup", () => { if (!d) return; d = null; ls.set("tk-favpos", { x: parseFloat(bar.style.left) || 0, y: parseFloat(bar.style.top) || 0 }); });
    })();
    function menuEmoji(btn) {
      openPop(btn, `<div class="gx-mh">Emojis</div><div class="gx-emojis">${EMOJIS.map(e => `<button type="button" class="gx-emo" data-pick="${e}" aria-label="${e}">${e}</button>`).join("")}</div>
        <div class="gx-mrow"><span class="gx-muted" style="padding:6px 8px">Elige uno y toca el gráfico</span><button type="button" class="gx-star" data-fav="tkEmoji" aria-pressed="${st.fav.includes("tkEmoji")}" aria-label="Favoritos" title="Favoritos">${icon(st.fav.includes("tkEmoji") ? "starOn" : "star", 15)}</button></div>`, k => { st.emoji = k; setTool("tkEmoji"); });
    }
    /* trazos libres */
    const SVGF = $(".gx-free"); let FR = null;
    function startFree(k) { FR = { k, px: [], down: false, hover: null }; SVGF.hidden = false; SVGF.innerHTML = ""; el.querySelector(".gx").classList.add("free"); hint(k === "tkBrush" || k === "tkHighlighter" ? "Arrastra sobre el gráfico para dibujar." : (matchMedia("(hover: none)").matches ? "Toca para añadir puntos. Dos toques seguidos para terminar" + (k === "tkPolyline" ? ", o toca el primer punto para cerrarla" : "") + "." : "Haz clic para añadir puntos. Doble clic o Intro para terminar" + (k === "tkPolyline" ? ", o toca el primer punto para cerrarla" : "") + ". Esc cancela.")); }
    function drawFree() {
      if (!FR) return; const pts = FR.px.concat(FR.down || !FR.hover ? [] : [FR.hover]), col = curColor();
      SVGF.innerHTML = pts.length ? `<polyline points="${pts.map(p => p.x.toFixed(1) + "," + p.y.toFixed(1)).join(" ")}" fill="none" stroke="${col}" stroke-opacity="${FR.k === "tkHighlighter" ? .35 : 1}" stroke-width="${FR.k === "tkHighlighter" ? 10 : 2}" stroke-linecap="round" stroke-linejoin="round"/>` + (FR.k === "tkPath" || FR.k === "tkPolyline" ? FR.px.map(p => `<circle cx="${p.x}" cy="${p.y}" r="3" fill="${col}"/>`).join("") : "") : "";
    }
    function pxToPts(px, paneId) {
      let r = ch.convertFromPixel(px.map(p => ({ x: p.x, y: p.y })), { paneId: paneId || "candle_pane" }); r = Array.isArray(r) ? r : [r];
      const L = ch.getDataList(), last = L[L.length - 1];
      return r.map(q => { let ts = q.timestamp; if (ts == null && q.dataIndex != null) ts = L[q.dataIndex] ? L[q.dataIndex].timestamp : last.timestamp + (q.dataIndex - (L.length - 1)) * TF_MS[st.tf]; return { timestamp: ts, value: q.value }; }).filter(q => q.timestamp != null && q.value != null);
    }
    function endFree(commit) {
      if (!FR) return; const f = FR; FR = null; SVGF.hidden = true; SVGF.innerHTML = ""; el.querySelector(".gx").classList.remove("free"); hint("");
      if (commit && f.px.length >= 2) {
        try {
          const pts = pxToPts(f.px); if (pts.length >= 2) {
            const p0 = pts[0], ed = Object.assign(newStyle(f.k), { pts: pts.map(q => [q.timestamp - p0.timestamp, q.value - p0.value]), closed: !!f.closed });
            if (f.k === "tkHighlighter") ed.color = st.color || "#e9b949";
            ch.createOverlay(Object.assign({ name: f.k, groupId: "draw", points: [p0, pts[pts.length - 1]], extendData: ed }, evs())); save();
          }
        } catch (e) { hint("No se pudo dibujar ahí."); setTimeout(() => hint(""), 2000); }
      }
      if (commit) doneTool(f.k); else setTool("__base");
    }
    (() => {
      const pos = e => { const r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
      const block = e => { if (!FR) return; e.stopPropagation(); if (e.cancelable) e.preventDefault(); };
      ["mousedown", "mousemove", "mouseup", "touchstart", "touchmove", "touchend", "click"].forEach(t => box.addEventListener(t, block, { capture: true, passive: false }));
      box.addEventListener("pointerdown", e => {
        if (!FR) return; e.stopPropagation(); e.preventDefault(); const p = pos(e);
        if (FR.k === "tkBrush" || FR.k === "tkHighlighter") { FR.down = true; FR.px = [p]; try { box.setPointerCapture(e.pointerId); } catch (x) { /* sin captura */ } }
        else {
          const near = e.pointerType === "touch" ? 22 : 9;
          if (FR.k === "tkPolyline" && FR.px.length > 2 && Math.hypot(p.x - FR.px[0].x, p.y - FR.px[0].y) < near) { FR.closed = true; endFree(true); return; }
          /* con el dedo no hay doble clic: dos toques seguidos en el mismo sitio terminan la ruta o la polilínea */
          const lt = FR.lastTap, now = performance.now(); FR.lastTap = e.pointerType === "touch" ? { x: p.x, y: p.y, t: now } : null;
          if (lt && now - lt.t < 450 && Math.hypot(p.x - lt.x, p.y - lt.y) < 24 && FR.px.length >= 2) { endFree(true); return; }
          FR.px.push(p);
        }
        drawFree();
      }, true);
      box.addEventListener("pointermove", e => { if (!FR) return; e.stopPropagation(); const p = pos(e); if (FR.down) { const l = FR.px[FR.px.length - 1]; if (Math.hypot(p.x - l.x, p.y - l.y) > 2.5) FR.px.push(p); } else FR.hover = p; drawFree(); }, true);
      box.addEventListener("pointerup", e => { if (!FR) return; e.stopPropagation(); if (FR.down) { FR.down = false; endFree(true); } }, true);
      box.addEventListener("dblclick", e => { if (!FR) return; e.stopPropagation(); e.preventDefault(); if (!FR.down) { const a = FR.px[FR.px.length - 1], b = FR.px[FR.px.length - 2]; if (a && b && Math.hypot(a.x - b.x, a.y - b.y) < 4) FR.px.pop(); endFree(true); } }, true);
    })();
    /* lista de dibujos */
    function modalTree() {
      const nameOf = o => o.name === "tkPos" ? ((o.extendData || {}).side === "sell" ? "Posición corta" : "Posición larga") : TOOL_NAME[o.name] || ({ segment: "Línea de tendencia" })[o.name] || o.name;
      const paint = () => {
        const list = ch.getOverlays({ groupId: "draw" });
        DLG.querySelector(".gx-tree").innerHTML = list.length ? list.map(o => `<div class="gx-trow"><span class="gx-tic">${icon(o.name === "tkPos" ? ((o.extendData || {}).side === "sell" ? "tkShort" : "tkLong") : o.name, 18)}</span><span class="gx-tname">${esc(nameOf(o))}${(o.extendData || {}).text ? " · " + esc(String(o.extendData.text).slice(0, 24)) : ""}</span>
          <button type="button" class="gx-tb gx-ic" data-tv="${o.id}" aria-label="${o.visible === false ? "Mostrar" : "Ocultar"}" title="${o.visible === false ? "Mostrar" : "Ocultar"}">${icon(o.visible === false ? "eyeOff" : "eye", 16)}</button>
          <button type="button" class="gx-tb gx-ic" data-tl="${o.id}" aria-pressed="${!!o.lock}" aria-label="Bloquear" title="Bloquear">${icon("lock", 16)}</button>
          <button type="button" class="gx-tb gx-ic" data-td="${o.id}" aria-label="Borrar" title="Borrar">${icon("trash", 16)}</button></div>`).join("") : `<div class="gx-muted" style="padding:16px">Aún no hay dibujos en ${esc(st.sym)}.</div>`;
      };
      openModal(`<div class="gx-dh"><h3>Dibujos de ${esc(st.sym)}</h3><button type="button" class="gx-tb gx-ic" data-close aria-label="Cerrar">${icon("x", 18)}</button></div><div class="gx-tree"></div>`, () => {
        paint();
        DLG.onclick = e => {
          const b = e.target.closest("button"); if (!b) return;
          if (b.hasAttribute("data-close")) { closeModal(); return; }
          if (b.dataset.tv) { const o = getOv(b.dataset.tv); ch.overrideOverlay({ id: o.id, visible: o.visible === false }); }
          if (b.dataset.tl) { const o = getOv(b.dataset.tl); ch.overrideOverlay({ id: o.id, lock: !o.lock }); }
          if (b.dataset.td) { st.quiet = true; ch.removeOverlay({ id: b.dataset.td }); st.quiet = false; hideFloat(); }
          save(); paint();
        };
      });
    }
    /* barra flotante del dibujo elegido */
    const F = $(".gx-float");
    function showFloat(id, focusText) {
      const o = getOv(id); if (!o || o.groupId !== "draw") return;
      st.sel = id; const s = sty(o);
      F.hidden = false;
      F.querySelector('[data-f="color"]').value = /^#[0-9a-f]{6}$/i.test(s.color) ? s.color : "#2443c7";
      $$(".gx-c").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.color.toLowerCase() === String(s.color).toLowerCase())));
      F.querySelector('[data-f="width"]').value = String(s.width);
      F.querySelector('[data-f="dash"]').value = s.dash;
      const tx = (TEXTABLE.includes(o.name) || LINE_TEXT.includes(o.name)) && o.name !== "tkEmoji", fl = FILLABLE.includes(o.name), noLine = ["tkText", "tkPriceLabel", "tkPos"].includes(o.name);
      F.querySelector('[data-fa="txt"]').hidden = !tx; F.querySelector('[data-fa="tpl"]').hidden = o.name === "tkPos";
      F.querySelector('[data-f="text"]').placeholder = LINE_TEXT.includes(o.name) ? "Texto en la línea…" : "Escribe un texto…";
      F.querySelector(".gx-ftext").hidden = !(tx || o.name === "tkEmoji");
      F.querySelector('[data-f="text"]').value = s.text; fitTa(F.querySelector('[data-f="text"]'));
      const sz = F.querySelector('[data-f="size"]'); if (![...sz.options].some(x => x.value === String(s.size))) sz.add(new Option(String(s.size), String(s.size))); sz.value = String(s.size);
      F.querySelector(".gx-fill").hidden = !fl; F.querySelector('[data-f="fill"]').checked = s.fill;
      F.querySelector('[data-f="width"]').parentNode.hidden = noLine; F.querySelector('[data-f="dash"]').parentNode.hidden = noLine;
      F.querySelector(".gx-sw").hidden = o.name === "tkPos";
      F.querySelector('[data-fa="lock"]').setAttribute("aria-pressed", String(!!o.lock));
      if (focusText && tx) setTimeout(() => { const i = F.querySelector('[data-f="text"]'); i.focus(); i.select(); }, 30);
    }
    /* los cuadros de texto crecen con las líneas que se escriben (Intro hace una línea nueva), hasta 4 */
    function fitTa(t) { if (t && t.tagName === "TEXTAREA") t.rows = Math.min(4, Math.max(1, t.value.split("\n").length)); }
    function hideFloat(fromLib) { if (F.contains(document.activeElement)) document.activeElement.blur(); F.hidden = true; st.sel = null; if (!fromLib) libDesel(); if (POP.dataset.kind === "sel") closePop(); }
    /* quitar también la selección de la librería (Esc, pulsar fuera del lienzo…): si no, el dibujo seguía con sus puntos a la vista,
       parecía elegido y Supr no hacía nada */
    function libDesel() { try { const S0 = ch.getChartStore(), c = S0.getClickOverlayInfo(); if (c && c.overlay && c.overlay.groupId === "draw") S0.setClickOverlayInfo({ paneId: c.paneId, overlay: null, figureType: "none", figureIndex: -1, figure: null }, () => {}, () => {}); } catch (e) { /* versión sin esto */ } }
    const libSel = () => { try { const c = ch.getChartStore().getClickOverlayInfo(); return c && c.overlay && c.overlay.groupId === "draw" ? c.overlay.id : null; } catch (e) { return null; } };
    /* ---------- opciones de texto del dibujo elegido ---------- */
    const hex6 = c => /^#[0-9a-f]{6}$/i.test(c || "") ? c : "#2443c7";
    function menuText(btn) {
      const o = st.sel && getOv(st.sel); if (!o) return;
      const s = sty(o), isLine = LINE_TEXT.includes(o.name), box = ["tkRect", "tkCircle"].includes(o.name), sizes = [10, 11, 12, 13, 14, 16, 20, 24, 28, 32, 40];
      if (!sizes.includes(s.size)) sizes.push(s.size); sizes.sort((a, b) => a - b);
      const seg = (attr, cur, list) => `<div class="gx-seg" role="group">${list.map(([k, l]) => `<button type="button" data-${attr}="${k}" aria-pressed="${cur === k}">${l}</button>`).join("")}</div>`;
      openPop(btn, `<div class="gx-mh">Texto</div><div class="gx-tpo">
        <textarea data-f="text" rows="${Math.min(4, Math.max(1, String(s.text).split("\n").length))}" placeholder="${isLine ? "Texto en la línea…" : "Escribe un texto…"}" maxlength="500" aria-label="Texto">${esc(s.text)}</textarea>
        <div class="gx-tpr"><label class="gx-cc" title="Color del texto"><input type="color" data-f="tcolor" value="${hex6(s.tcolor || (box ? pal().tinta : s.color))}" aria-label="Color del texto"></label>
          <select data-f="size" aria-label="Tamaño del texto">${sizes.map(z => `<option value="${z}" ${z === s.size ? "selected" : ""}>${z}</option>`).join("")}</select>
          <button type="button" class="gx-tbb" data-tb="bold" aria-pressed="${s.bold}" aria-label="Negrita" title="Negrita"><b>N</b></button>
          <button type="button" class="gx-tbb" data-tb="italic" aria-pressed="${s.italic}" aria-label="Cursiva" title="Cursiva"><i>K</i></button></div>
        ${isLine || box ? `<div class="gx-tpl2"><small>Horizontal</small>${seg("th", s.th || "c", [["l", "Izquierda"], ["c", "Centro"], ["r", "Derecha"]])}</div>
          <div class="gx-tpl2"><small>Vertical</small>${seg("tv", s.tv || (isLine ? "t" : "m"), isLine ? [["t", "Encima"], ["m", "En la línea"], ["b", "Debajo"]] : [["t", "Arriba"], ["m", "Centro"], ["b", "Abajo"]])}</div>` : ""}
        ${s.tcolor ? `<button type="button" class="gx-lnk" data-tcreset>Texto del mismo color que el dibujo</button>` : ""}</div>`);
      POP.dataset.kind = "sel";
      POP.onclick = e => {
        const b = e.target.closest("[data-tb],[data-th],[data-tv],[data-tcreset]"); if (!b) return;
        if (b.dataset.tb) { const k = b.dataset.tb, v = b.getAttribute("aria-pressed") !== "true"; patchSel({ [k]: v }); b.setAttribute("aria-pressed", String(v)); }
        if (b.dataset.th || b.dataset.tv) { const k = b.dataset.th ? "th" : "tv"; patchSel({ [k]: b.dataset[k] }); b.parentNode.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); }
        if (b.hasAttribute("data-tcreset")) { patchSel({ tcolor: "" }); menuText(btn); }
      };
      const i = POP.querySelector('[data-f="text"]'); setTimeout(() => { i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 30);
    }
    /* ---------- plantillas: guardar el estilo de un dibujo y reutilizarlo ---------- */
    /* la plantilla guarda TODO lo de la ventana del dibujo (estilo, texto, niveles, visibilidad, «detrás de las velas»…), menos lo que es contenido:
       lo escrito, el nombre, la imagen, el trazo a mano y el lado de la posición. Al ponerla, el dibujo queda idéntico al guardado. */
    /* como TradingView, la plantilla guarda también el texto escrito (un rectángulo «Zona de compra» se copia con su texto).
       No guarda el nombre, la imagen, el trazo a mano ni el lado de la posición. v: 2 = ya guarda el texto */
    const TPL_SKIP = ["title", "img", "pts", "side", "sim", "result", "fix", "fxo", "fxs", "fxq", "fx0"];
    const pickStyle = ed => { const r = {}; Object.keys(ed || {}).forEach(k => { if (!TPL_SKIP.includes(k) && ed[k] !== undefined) r[k] = ed[k]; }); return JSON.parse(JSON.stringify(r)); };
    const tplOf = id => { const o = getOv(id); if (!o) return null; const t = { v: 2, ed: pickStyle(o.extendData) }, v = (st.tfsById || {})[id]; if (v && v.length) t.tfs = v.slice(); return t; };
    /* como TradingView: cada herramienta recuerda el último estilo que usaste y los dibujos nuevos salen así */
    /* como TradingView, la herramienta recuerda lo último que usaste. Si lo último fue poner una plantilla, se recuerda entera, también su texto:
       así, tras ponerla una vez, cada dibujo nuevo de esa herramienta sale igual. Si cambias algo a mano, se recuerda el estilo sin el texto. */
    function tplRemember(id, withText) {
      const o = getOv(id); if (!o || o.groupId !== "draw" || !o.name) return; const t = tplOf(id); if (!t) return;
      if (!withText) delete t.ed.text;
      const A = tplAll(), T = A[o.name] || (A[o.name] = { list: [], def: null });
      if (JSON.stringify(T.def) === JSON.stringify(t.ed) && JSON.stringify(T.defV || null) === JSON.stringify(t.tfs || null)) return;
      T.def = t.ed; T.defV = t.tfs || null; tplPush();
    }
    const factoryOf = name => { if (name === "tkPos") return {}; const e = pickStyle(newStyle(name, true)); delete e.text; return e; };
    function tplFactory(id, remember) { const o = getOv(id); if (!o) return; tplApply(id, { ed: factoryOf(o.name) }, remember); }
    const tplSorted = T => T.list.map((x, i) => [x, i]).sort((a, b) => String(a[0].n).localeCompare(String(b[0].n), "es", { sensitivity: "base", numeric: true }));
    /* «Guardar plantilla de dibujo como…»: una ventana propia, como la de TradingView. Si el nombre ya existe, pregunta si sustituirla */
    function askName({ title, label, value, exists, okTxt }) {
      if (window.tkAsk) return window.tkAsk({ title, label, value, exists, okTxt, existsMsg: n => `Ya tienes una plantilla «${n}». ¿Quieres sustituirla?` }); // la misma ventana que en el resto de Tickora
      return new Promise(res => {
        const M = document.createElement("div"); M.className = "tk-askn"; M.setAttribute("role", "dialog"); M.setAttribute("aria-modal", "true"); M.setAttribute("aria-label", title);
        M.innerHTML = `<div class="tk-askn-b"><div class="tk-askn-h">${esc(title)}</div><label class="tk-askn-l"><span>${esc(label)}</span><input type="text" maxlength="40" value="${esc(value || "")}" autocomplete="off"></label><div class="tk-askn-w" hidden></div><div class="tk-askn-f"><button type="button" class="tk-askn-c">Cancelar</button><button type="button" class="tk-askn-o">${esc(okTxt || "Guardar")}</button></div></div>`;
        document.body.appendChild(M); const inp = M.querySelector("input"), w = M.querySelector(".tk-askn-w"), okB = M.querySelector(".tk-askn-o"); let conf = "";
        const done = v => { M.remove(); res(v); };
        const go = () => { const n = inp.value.trim().slice(0, 40); if (!n) { w.hidden = false; w.textContent = "Escribe un nombre."; inp.focus(); return; }
          if (exists && exists(n) && conf !== n) { conf = n; w.hidden = false; w.textContent = `Ya tienes una plantilla «${n}». ¿Quieres sustituirla?`; okB.textContent = "Sustituir"; return; } done(n); };
        inp.oninput = () => { conf = ""; w.hidden = true; okB.textContent = okTxt || "Guardar"; };
        M.onclick = e => { if (e.target === M || e.target.closest(".tk-askn-c")) done(null); else if (e.target.closest(".tk-askn-o")) go(); };
        M.onkeydown = e => { e.stopPropagation(); if (e.key === "Escape") done(null); if (e.key === "Enter") { e.preventDefault(); go(); } };
        setTimeout(() => { inp.focus(); inp.select(); }, 30);
      });
    }
    async function tplSaveAs(id) {
      const o = getOv(id); if (!o) return null; const A = tplAll(), T = A[o.name] || (A[o.name] = { list: [], def: null });
      const name = await askName({ title: "Guardar plantilla de dibujo como", label: "Nombre de la plantilla", value: "", exists: n => T.list.some(x => String(x.n).toLowerCase() === n.toLowerCase()) });
      if (!name) return null; const t = tplOf(id) || { ed: pickStyle(o.extendData) }, i = T.list.findIndex(x => String(x.n).toLowerCase() === name.toLowerCase());
      const e = Object.assign({ n: name }, t); if (i >= 0) T.list[i] = e; else T.list.push(e); tplPush(); return name;
    }
    function tplApply(id, x, remember) {
      const o = getOv(id); if (!o || !x) return;
      const cur = o.extendData || {}, ed = JSON.parse(JSON.stringify(x.ed || {}));
      TPL_SKIP.forEach(k => { if (cur[k] !== undefined) ed[k] = cur[k]; });
      if (!(x.v >= 2) && cur.text !== undefined && ed.text === undefined) ed.text = cur.text; // las plantillas de antes (y la predeterminada) no traen texto: se deja el que tenía
      st.tfsById = st.tfsById || {};
      if (x.tfs && x.tfs.length) st.tfsById[id] = x.tfs.slice(); else delete st.tfsById[id];
      const upd = { id, extendData: ed, visible: !st.hidden && tfOk(st.tfsById[id]), __replace: true };
      if (BUILTIN.includes(o.name)) upd.styles = { line: lineSt(sty({ extendData: ed })), text: { color: ed.color || pal().cob } };
      ch.overrideOverlay(upd);
      if (remember !== false) tplRemember(id, !!(x.n && x.v >= 2)); // una plantilla guardada: se recuerda con su texto
    }
    /* las plantillas de indicadores y los «predeterminados» de cada indicador viajan con las de dibujos a tu cuenta (antes solo en este navegador) */
    const MIRROR = [["tk-indtpl", "@ind"], ["tk-inddef", "@inddef"]];
    const tplAll = () => { if (!TPLS.data) { const l = ls.get("tk-tpl", null); TPLS.data = (l && l.data) || {}; TPLS.t = (l && l.t) || 0; MIRROR.forEach(([k, t]) => { const v = ls.get(k, null); if (!TPLS.data[t] && v && Object.keys(v).length) TPLS.data[t] = v; }); } return TPLS.data; };
    const mirrorIn = () => MIRROR.forEach(([k, t]) => { if (TPLS.data && TPLS.data[t]) ls.set(k, TPLS.data[t]); });
    function mirrorOut(k) { const m = MIRROR.find(x => x[0] === k); if (!m) return; tplAll()[m[1]] = ls.get(k, {}); tplPush(); }
    window.tkTplMirror = mirrorOut;
    let tplTm = 0;
    function tplPush() { TPLS.t = Date.now(); ls.set("tk-tpl", { t: TPLS.t, data: TPLS.data }); clearTimeout(tplTm); tplTm = setTimeout(() => { try { opts.saveDrawings && opts.saveDrawings("__plantillas", TPLS.data, TPLS.t); } catch (e) { /* queda en este navegador */ } }, 1200); }
    async function tplSync() {
      if (TPLS.synced || !opts.loadDrawings) return; TPLS.synced = true; tplAll();
      try { const r = await opts.loadDrawings("__plantillas"); if (r && r.list && !Array.isArray(r.list) && (r.t || 0) > TPLS.t) { TPLS.data = r.list; TPLS.t = r.t; ls.set("tk-tpl", { t: TPLS.t, data: TPLS.data }); mirrorIn(); } else if ((TPLS.t || MIRROR.some(([, t]) => TPLS.data[t])) && (!r || (r.t || 0) < (TPLS.t || 1))) tplPush(); } catch (e) { TPLS.synced = false; }
    }
    function menuTpl(btn) {
      const o = st.sel && getOv(st.sel); if (!o) return;
      const n = o.name, A = tplAll(), T = A[n] || (A[n] = { list: [], def: null }), L = tplSorted(T);
      openPop(btn, `<button type="button" class="gx-mi" data-tpsaveas>${icon("downloadI", 15)}<span>Guardar plantilla de dibujo como…</span></button>
        <button type="button" class="gx-mi" data-tpfac>${icon("undo", 15)}<span>Aplicar plantilla de dibujo predeterminada</span></button>
        ${L.length ? `<div class="gx-msep"></div>` + L.map(([x, i]) => `<div class="gx-mrow"><button type="button" class="gx-mi" data-tpa="${i}"><span>${esc(x.n)}</span></button><button type="button" class="gx-star" data-tpdel="${i}" aria-label="Eliminar la plantilla ${esc(x.n)}" title="Eliminar">${icon("trash", 14)}</button></div>`).join("") : ""}`);
      POP.dataset.kind = "sel";
      POP.onclick = async e => {
        const b = e.target.closest("[data-tpa],[data-tpdel],[data-tpsaveas],[data-tpfac]"); if (!b) return;
        const id = st.sel;
        if (b.dataset.tpa) { tplApply(id, T.list[+b.dataset.tpa]); save(); showFloat(id, false); closePop(); try { me.X.tvbRender && me.X.tvbRender(); } catch (e2) { /* sin barra nueva */ } return; }
        if (b.dataset.tpdel) { const x = T.list[+b.dataset.tpdel]; closePop(); if (!x || !(await tkConfirm(`¿Eliminar la plantilla de dibujo «${x.n}»?`, { ok: "Eliminar", danger: true }))) return; const i = T.list.indexOf(x); if (i >= 0) T.list.splice(i, 1); tplPush(); return; }
        if (b.hasAttribute("data-tpfac")) { tplFactory(id); save(); showFloat(id, false); closePop(); try { me.X.tvbRender && me.X.tvbRender(); } catch (e2) { /* sin barra nueva */ } return; }
        if (b.hasAttribute("data-tpsaveas")) { closePop(); const nm = await tplSaveAs(id); if (nm) { hint(`Plantilla «${nm}» guardada.`); setTimeout(() => hint(""), 2200); } }
      };
    }
    function patchSel(patch) {
      const o = st.sel && getOv(st.sel); if (!o) return;
      const ed = Object.assign({}, o.extendData || {}, patch), upd = { id: o.id, extendData: ed };
      if (BUILTIN.includes(o.name)) upd.styles = { line: lineSt(sty({ extendData: ed })), text: { color: ed.color || pal().cob } };
      ch.overrideOverlay(upd);
      if (patch.color) { st.color = patch.color; ls.set("tk-color", patch.color); $$(".gx-c").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.color === patch.color))); }
      save(); tplRemember(o.id);
    }
    function removeSel(id) { const i = id || st.sel; if (!i) return; ch.removeOverlay({ id: i }); F.hidden = true; st.sel = null; queueSave(); }
    /* mover el dibujo elegido: ←/→ una vela, ↑/↓ un píxel (Mayús ×10) */
    let nudgeT = null;
    function shiftTs(ts, n) {
      const L = ch.getDataList(), ms = TF_MS[st.tf] || 3e5; if (!L.length) return ts + n * ms;
      let i = L.findIndex(b => b.timestamp >= ts); if (i < 0) return ts + n * ms; if (L[i].timestamp !== ts) return ts + n * ms;
      const j = i + n; if (j < 0) return L[0].timestamp + j * ms; if (j >= L.length) return L[L.length - 1].timestamp + (j - L.length + 1) * ms; return L[j].timestamp;
    }
    function nudge(dxBars, dyPx) {
      const o = getOv(st.sel); if (!o || o.lock || st.locked) { if (o) { hint("Este dibujo está bloqueado."); setTimeout(() => hint(""), 1500); } return; }
      let pts = o.points.map(p => ({ timestamp: p.timestamp, value: p.value }));
      if (dyPx) { try { const px = ch.convertToPixel(pts, { paneId: "candle_pane" }); let v = ch.convertFromPixel(px.map(q => ({ x: q.x, y: q.y + dyPx })), { paneId: "candle_pane" }); v = Array.isArray(v) ? v : [v]; pts = pts.map((p, i) => ({ timestamp: p.timestamp, value: v[i] && v[i].value != null ? v[i].value : p.value })); } catch (e) { /* sin mover */ } }
      if (dxBars) pts = pts.map(p => ({ timestamp: shiftTs(p.timestamp, dxBars), value: p.value }));
      ch.overrideOverlay({ id: o.id, points: pts }); showFloat(o.id, false);
      clearTimeout(nudgeT); nudgeT = setTimeout(save, 300);
    }
    function quickLine(name, at) {
      let pt = at && at.value != null && at.timestamp != null ? { timestamp: at.timestamp, value: at.value } : null;
      try { if (!pt && lastCross && lastCross.x != null) { let r = ch.convertFromPixel([{ x: lastCross.x, y: lastCross.y }], { paneId: "candle_pane" }); r = Array.isArray(r) ? r[0] : r; const kb = crossBar(); if (r && r.value != null) pt = { timestamp: kb ? kb.timestamp : r.timestamp, value: r.value }; } } catch (e) { /* sin cruz */ }
      if (!pt) { const L = ch.getDataList(), b = L[L.length - 1]; if (!b) return; pt = { timestamp: b.timestamp, value: b.close }; }
      const ed = newStyle(name), o = { name, groupId: "draw", points: [pt], extendData: ed, mode: magMode(), styles: { line: lineSt(sty({ extendData: ed })), text: { color: ed.color } } };
      ch.createOverlay(Object.assign(o, evs(name))); save();
    }
    function modalKeys() {
      const K = (k, t) => `<div class="gx-krow"><span>${t}</span><span>${k.split(" ").map(x => `<kbd>${esc(x)}</kbd>`).join(" ")}</span></div>`, mac = /Mac|iPhone|iPad/.test(navigator.platform), M = mac ? "⌘" : "Ctrl", A = mac ? "⌥" : "Alt";
      openModal(`<div class="gx-dh"><h3>Atajos de teclado</h3><button type="button" class="gx-tb gx-ic" data-close aria-label="Cerrar">${icon("x", 18)}</button></div><div class="gx-keys">
        <div class="gx-msub">General</div>
        ${K(M + " K", "Búsqueda rápida: mercados, marcos, dibujos, indicadores y acciones")}
        <div class="gx-msub">Dibujos</div>
        ${K("Mayús", "Mantener al dibujar o mover un punto: línea recta (0°, 45°, 90°) o forma cuadrada")}
        ${K("← → ↑ ↓", "Mover el dibujo seleccionado (con Mayús, 10 veces más)")}
        ${K(M + " C", "Copiar dibujo")}${K(M + " V", "Pegar dibujo")}${K(M + " D", "Duplicar dibujo")}
        ${K("Supr", "Borrar dibujo")}${K(M + " Z", "Deshacer")}${K(M + " Mayús Z", "Rehacer")}${K("Esc", "Cancelar dibujo o cerrar menú")}
        <div class="gx-msub">Herramientas</div>
        ${K(A + " T", "Línea de tendencia")}${K(A + " H", "Línea horizontal en el cursor")}${K(A + " V", "Línea vertical en el cursor")}${K(A + " J", "Rayo horizontal")}${K(A + " F", "Retroceso de Fibonacci")}
        <div class="gx-msub">Gráfico</div>
        ${K("5 15 1h D …", "Escribir el marco y pulsar Intro")}${K("A … Z", "Empezar a escribir un mercado para buscarlo")}${K("Mayús F", "Pantalla completa")}${K(A + " R", "Restablecer la vista y volver a las últimas velas")}${K(A + " G", "Ir a una fecha")}${K(A + " A", "Crear una alerta")}${K(A + " L", "Escala logarítmica")}${K(A + " P", "Escala en porcentaje")}${K(A + " I", "Invertir la escala")}${K("/", "Añadir indicador")}${K("Botón derecho", "Menú del gráfico o del dibujo")}${K("?", "Ver estos atajos")}
        <div class="gx-msub">Backtesting</div>
        ${K("← →", "Una vela atrás o adelante")}${K("Mayús ← →", "Diez velas")}${K("Espacio", "Reproducir o pausar")}${K("C", "Elegir punto")}
      </div>`, () => { DLG.onclick = e => { if (e.target.closest("[data-close]")) closeModal(); }; });
    }
    function pasteClip() {
      const c = st.clip; c.n++; const off = c.sym === st.sym ? 5 * c.n : 0;
      const pts = c.points.map(p => ({ timestamp: off ? shiftTs(p.timestamp, off) : p.timestamp, value: p.value }));
      const o = { name: c.name, groupId: "draw", points: pts, extendData: JSON.parse(JSON.stringify(c.extendData)), styles: c.styles, mode: magMode() };
      const id = ch.createOverlay(Object.assign(o, evs(c.name))); save(); if (typeof id === "string") { showFloat(id, false); }
    }
    function dupSel() {
      const o = st.sel && getOv(st.sel); if (!o) return;
      const dt = (TF_MS[st.tf] || 3e5) * 5;
      ch.createOverlay(Object.assign({ name: o.name, groupId: "draw", points: o.points.map(p => ({ timestamp: p.timestamp + dt, value: p.value })), extendData: Object.assign({}, o.extendData), styles: o.styles, mode: magMode() }, evs(o.name)));
      save();
    }

    /* ---------- menús y ventanas ---------- */
    const POP = $(".gx-pop"), MOD = $(".gx-modal"), DLG = $(".gx-dlg");
    function openPop(anchor, html, onPick) {
      POP.innerHTML = html; POP.hidden = false; delete POP.dataset.kind; delete POP.dataset.grp;
      const a = anchor.getBoundingClientRect(), r = el.getBoundingClientRect();
      const left = Math.min(a.left - r.left, r.width - POP.offsetWidth - 6), top = a.bottom - r.top + 4;
      if (anchor.closest(".gx-tools") && window.innerWidth >= 1024) { POP.style.left = (a.right - r.left + 4) + "px"; POP.style.top = (a.top - r.top) + "px"; }
      else { POP.style.left = Math.max(4, left) + "px"; POP.style.top = top + "px"; }
      POP.onclick = e => { const fv = e.target.closest("[data-fav]"); if (fv) { const on = toggleFav(fv.dataset.fav); fv.setAttribute("aria-pressed", String(on)); fv.innerHTML = icon(on ? "starOn" : "star", 15); return; } const b = e.target.closest("[data-pick]"); if (b) { onPick(b.dataset.pick); closePop(); } };
    }
    function closePop() { POP.hidden = true; POP.innerHTML = ""; delete POP.dataset.kind; delete POP.dataset.grp; }
    function openModal(html, bind) { DLG.onclick = null; DLG.onchange = null; DLG.oninput = null; DLG.classList.remove("gxi-dlg", "gal-dlg", "cod-dlg"); DLG.innerHTML = html; MOD.hidden = false; bind && bind(); const f = DLG.querySelector("input,button"); f && f.focus(); }
    function closeModal() { MOD.hidden = true; DLG.innerHTML = ""; DLG.oninput = null; DLG.classList.remove("gxi-dlg", "gal-dlg", "cod-dlg"); }
    function typeIcon(t) { return { vcandle: "vcandles", kagi: "kagi", pnf: "pnf", hlc: "hlcArea", renko: "renkoI", footprint: "footprint" }[t] || (t === "candle_stroke" || t === "candle_up_stroke" ? "candlesH" : t === "ohlc" || t === "hl" || t === "cols" || t === "lbreak" ? "bars" : ["area", "line", "linemk", "step", "base"].includes(t) ? "area" : "candles"); }
    st.tfFav = ls.get("tk-tffav", []); // como TradingView: solo el marco actual; los que marques con la estrella salen al lado
    /* en backtesting con el precio público, los marcos pequeños solo existen para fechas recientes */
    const PUB_DAYS = { "1m": 29, "3m": 29, "5m": 59, "15m": 59, "30m": 59, "45m": 59, "1h": 729, "2h": 729, "4h": 729 };
    const PUB_TXT = { 29: "el último mes", 59: "los dos últimos meses", 729: "los dos últimos años" };
    function tfNoData(k) {
      if (!R.on || R.picking || !st.prov || st.prov.id !== "publico" || st.prov.deep || !PUB_DAYS[k]) return "";
      const at = bar() ? bar().timestamp : R.at; if (!at) return "";
      if (Date.now() - at < (PUB_DAYS[k] - 1) * 864e5) return "";
      const alt = TFS.map(t => t[0]).find(x => TF_MS[x] > TF_MS[k] && (!PUB_DAYS[x] || Date.now() - at < (PUB_DAYS[x] - 1) * 864e5));
      return `Para esta fecha no hay velas de ${tfName(k)}: el precio público solo guarda ${PUB_TXT[PUB_DAYS[k]]}.${alt ? ` Usa ${tfName(alt)} o más` : ""}, o conecta tu MT5 para tener todo el historial.`;
    }
    function renderTfq() {
      const q = $(".gx-tfq"); if (!q) return;
      q.innerHTML = TFS.filter(([k]) => st.tfFav.includes(k)).map(([k, l]) => { const no = tfOff(k); return `<button type="button" class="gx-tfb${no ? " off" : ""}" data-tfq="${k}" aria-pressed="${k === st.tf}" ${no ? `aria-disabled="true" title="${esc(no)}"` : `title="${l}"`}>${TF_SHORT[k]}</button>`; }).join("");
      $(".gx-tfdd").classList.toggle("on", !st.tfFav.includes(st.tf));
    }
    /* Menú de marcos como en TradingView: por grupos que se pliegan (ticks, segundos, minutos, horas, días y rangos),
       la estrella para tenerlos en la barra, los tuyos con su × y, abajo, «Añadir marco a medida». */
    const TFG = [["tick", "Ticks"], ["s", "Segundos"], ["m", "Minutos"], ["h", "Horas"], ["d", "Días"], ["range", "Rangos"]];
    const tfGroupOf = k => { const kd = tfKind(k); if (kd !== "time") return kd; const p = tfParts(k); return !p ? "d" : p.u === "s" ? "s" : p.u === "m" ? "m" : p.u === "h" ? "h" : "d"; };
    function tfOff(k) {
      if (isTR(k) && R.on) return "Los ticks y los rangos no tienen hora fija: en la práctica usa segundos, minutos u horas.";
      if (isTR(k) && /!$/.test(st.sym)) return "Los futuros de la fuente pública no tienen ticks: sin ticks ni rangos.";
      if (isSec(k) && /!$/.test(st.sym) && !futSec(st.sym)) return "Este futuro no tiene velas de segundos en la fuente pública: usa 1 minuto o más.";
      return tfNoData(k);
    }
    function menuTf(btn) {
      const shut = ls.get("tk-tfgrp2", { tick: true, range: true }), mine = ls.get("tk-tfcustom", []); // ticks y rangos empiezan plegados; los segundos, a la vista
      const row = ([k, l]) => { const no = tfOff(k); return `<div class="gx-mrow"><button type="button" class="gx-mi${no ? " off" : ""}" data-pick="${k}" aria-pressed="${k === st.tf}"${no ? ` aria-disabled="true" title="${esc(no)}"` : ""}><b style="min-width:42px">${TF_SHORT[k]}</b><span>${l}</span></button>${mine.includes(k) && k !== st.tf ? `<button type="button" class="gx-star gx-tfdel" data-tfdel="${k}" aria-label="Quitar ${esc(l)}" title="Quitar este marco">${icon("x", 13)}</button>` : ""}<button type="button" class="gx-star" data-tfstar="${k}" aria-pressed="${st.tfFav.includes(k)}" aria-label="Mostrar ${esc(l)} en la barra" title="Mostrar en la barra">${icon(st.tfFav.includes(k) ? "starOn" : "star", 15)}</button></div>`; };
      const grp = ([g, l]) => { const L = TFS.filter(t => tfGroupOf(t[0]) === g); if (!L.length) return ""; const open = !shut[g] || L.some(t => t[0] === st.tf);
        return `<button type="button" class="gx-tfg" data-tfg="${g}" aria-expanded="${open}">${l}${icon("chev", 13)}</button><div class="gx-tfgl"${open ? "" : " hidden"}>${L.map(row).join("")}</div>`; };
      const units = [["m", "minutos"], ["h", "horas"], ["s", "segundos"], ["T", "ticks"], ["R", "rangos"], ["d", "días"], ["w", "semanas"], ["M", "meses"]];
      openPop(btn, `<div class="gx-mh">Marco de tiempo</div>${TFG.map(grp).join("")}
        <div class="gx-tfadd"><span>Añadir marco a medida</span><span class="gx-tfaddr"><input class="gx-in" type="number" min="1" max="100000" value="2" aria-label="Cantidad"><select class="gx-in" aria-label="Unidad">${units.map(([u, t]) => `<option value="${u}">${t}</option>`).join("")}</select><button type="button" class="gx-btn" data-tfaddgo>Añadir</button></span></div>
        <div class="gx-muted" style="padding:6px 10px 4px;font-size:12px">Atajo: escribe el marco en el gráfico (5, 15, 1h, 4h, D, 30seg, 100t, 10r…) y pulsa Intro.</div>`, k => setTf(k));
      POP.dataset.kind = "tf";
      if (!POP.__tfStar) { POP.__tfStar = 1; POP.addEventListener("click", e => {
        if (POP.dataset.kind !== "tf") return;
        const sb = e.target.closest("[data-tfstar]");
        if (sb) { e.stopPropagation(); const k = sb.dataset.tfstar, i = st.tfFav.indexOf(k); if (i >= 0) st.tfFav.splice(i, 1); else st.tfFav.push(k); ls.set("tk-tffav", st.tfFav); sb.setAttribute("aria-pressed", String(i < 0)); sb.innerHTML = icon(i < 0 ? "starOn" : "star", 15); renderTfq(); return; }
        const gb = e.target.closest("[data-tfg]");
        if (gb) { e.stopPropagation(); const sh = ls.get("tk-tfgrp2", { tick: true, range: true }), open = gb.getAttribute("aria-expanded") !== "true"; sh[gb.dataset.tfg] = !open; ls.set("tk-tfgrp2", sh); gb.setAttribute("aria-expanded", String(open)); gb.nextElementSibling.hidden = !open; return; }
        const db = e.target.closest("[data-tfdel]");
        if (db) { e.stopPropagation(); const k = db.dataset.tfdel; ls.set("tk-tfcustom", ls.get("tk-tfcustom", []).filter(x => x !== k)); st.tfFav = st.tfFav.filter(x => x !== k); ls.set("tk-tffav", st.tfFav); const i = TFS.findIndex(t => t[0] === k); if (i >= 0 && !ALL_TF_IN_USE(k)) TFS.splice(i, 1); renderTfq(); db.closest(".gx-mrow").remove(); return; }
        if (e.target.closest("[data-tfaddgo]")) { e.stopPropagation(); const box = POP.querySelector(".gx-tfadd"), n = Math.floor(+box.querySelector("input").value), u = box.querySelector("select").value;
          const k = n + u, ok = n >= 1 && (TF_MS[k] || addTf(k));
          if (!ok) { hint(u === "s" ? "Los segundos van de 1 a 59." : u === "d" ? "Los días a medida van de 2 a 365." : u === "w" ? "Las semanas a medida van de 2 a 52." : u === "M" ? "Los meses a medida van de 2 a 12." : u === "m" ? "Los minutos a medida van de 2 a 1.440." : "Ese marco no se puede usar."); setTimeout(() => hint(""), 3000); return; }
          if (!TF_STD.includes(k) && !["1m", "3m", "5m", "15m", "30m", "45m", "1h", "2h", "4h", "1d", "1w", "1M"].includes(k)) { const c = ls.get("tk-tfcustom", []); if (!c.includes(k)) { c.push(k); ls.set("tk-tfcustom", c); } }
          closePop(); setTf(k); return; }
      }, true); }
    }
    const ALL_TF_IN_USE = k => Array.from(ALL).some(x => x.tf === k);
    /* escribir el marco con el teclado: 5, 15, 1h, 240, D, W… */
    let tfBuf = "", tfT = null;
    function tfBox(show) { const b = $(".gx-tfbox"); if (!b) return; b.hidden = !show; if (show) b.querySelector("b").textContent = tfBuf; }
    function parseTf(v) {
      v = v.trim().toLowerCase(); if (!v) return null;
      if (v === "d" || v === "1d") return "1d"; if (v === "w" || v === "s" || v === "1w" || v === "1s") return "1w";
      if (v === "1mes" || v === "mes" || v === "1mo" || v === "mo") { addTf("1M"); return "1M"; }
      let m0 = v.match(/^(\d+)\s*(seg|sec)$/); if (m0) v = m0[1] + "x"; // «30seg»: segundos (la «s» sola es semana)
      m0 = v.match(/^(\d+)\s*(mes|mo)$/); if (m0) v = m0[1] + "y";
      const m = v.match(/^(\d+)\s*([mhdwstrxy]?)$/); if (!m) return null; let n = +m[1], u = m[2] || "m";
      if (u === "m" && n % 60 === 0 && n >= 60) { u = "h"; n = n / 60; }
      if (u === "h" && n === 24) { u = "d"; n = 1; }
      const k = n + ({ s: "w", x: "s", y: "M", t: "T", r: "R" }[u] || u); if (TFS.some(x => x[0] === k)) return k;
      if (addTf(k)) { if (!TF_STD.includes(k)) { const c = ls.get("tk-tfcustom", []); if (!c.includes(k)) { c.push(k); ls.set("tk-tfcustom", c); } } return k; }
      return null;
    }
    function tfKey(e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return false;
      const k = e.key;
      if (!tfBuf && !/^[0-9dDwW]$/.test(k)) return false;
      if (tfBuf && /^[a-zA-Z]$/.test(k) && /^\d+[a-zA-Z]{0,2}$/.test(tfBuf) && tfBuf.length < 7) { tfBuf += k.toUpperCase(); tfBox(true); clearTimeout(tfT); tfT = setTimeout(() => { tfBuf = ""; tfBox(false); }, 4000); return true; } // «30SEG», «100T», «3MES»
      if (tfBuf && k === "Escape") { tfBuf = ""; tfBox(false); return true; }
      if (tfBuf && k === "Enter") { const t = parseTf(tfBuf); tfBuf = ""; tfBox(false); if (t) setTf(t); else { hint("Ese marco no está disponible. Prueba 1, 5, 15, 30, 1h, 4h, D o W."); setTimeout(() => hint(""), 2600); } return true; }
      if (tfBuf && k === "Backspace") { tfBuf = tfBuf.slice(0, -1); tfBox(!!tfBuf); return true; }
      if (tfBuf && /^[DW]$/.test(tfBuf) && /^[a-zA-Z]$/.test(k) && window.TkMarkets) { const q = tfBuf + k.toUpperCase(); tfBuf = ""; tfBox(false); clearTimeout(tfT); openSearch(q); return true; } // «DA…», «WTI»: es un mercado
      if (/^[0-9a-zA-Z]$/.test(k) && tfBuf.length < 7) { tfBuf += k.toUpperCase(); tfBox(true); clearTimeout(tfT); tfT = setTimeout(() => { tfBuf = ""; tfBox(false); }, 4000); return true; }
      return false;
    }
    function menuType(btn) {
      const t = [["Velas", [["ohlc", "Barras", "bars"], ["candle_solid", "Velas", "candles"], ["candle_stroke", "Velas huecas", "candlesH"], ["candle_up_stroke", "Velas huecas alcistas", "candlesH"], ["vcandle", "Velas de volumen", "vcandles"], ["footprint", "Huella de volumen", "footprint"], ["ha", "Heikin Ashi", "candles"], ["hl", "Alto y bajo", "bars"]]],
        ["Líneas", [["line", "Línea", "area"], ["linemk", "Línea con puntos", "area"], ["step", "Escalones", "area"], ["area", "Área", "area"], ["hlc", "Área HLC", "hlcArea"], ["base", "Línea base", "area"], ["cols", "Columnas", "bars"]]],
        ["Sin tiempo fijo", [["renko", "Renko", "renkoI"], ["lbreak", "Ruptura de líneas", "bars"], ["kagi", "Kagi", "kagi"], ["pnf", "Punto y figura", "pnf"]]]];
      openPop(btn, t.map(([g, l]) => `<div class="gx-mh">${g}</div>` + l.map(([k, n, i]) => `<button type="button" class="gx-mi${R.on && NOTIME.includes(k) ? " off" : ""}" data-pick="${k}" aria-pressed="${k === CFG.type}"${R.on && NOTIME.includes(k) ? ' aria-disabled="true" title="No disponible en backtesting"' : ""}>${icon(i, 18)}<span>${n}</span></button>`).join("")).join("") + `<div class="gx-muted" style="padding:6px 10px 4px;font-size:12px">El tamaño de las cajas de Renko, Kagi y punto y figura está en Ajustes → Símbolo.</div>`, k => {
        if (R.on && NOTIME.includes(k)) { hint("Renko, Kagi, punto y figura y ruptura de líneas no funcionan en backtesting."); setTimeout(() => hint(""), 3000); return; }
        const was = CFG.type; CFG.type = k; ls.set("tk-cfg", CFG); ch.setStyles(styles()); applyType(); $(".gx-typeic").innerHTML = icon(typeIcon(k), 18);
        if (XFORM.includes(was) || XFORM.includes(k)) { if (R.on) ch.resetData(); else ch.resetData(); } });
    }
    function showInGroup(gid, k) {
      st.last[gid] = k; // solo mientras la página está abierta: al recargar, la barra vuelve a su estado de siempre
      const main = el.querySelector(`[data-grp="${gid}"] .gx-tool`); if (!main) return;
      main.dataset.tool = k; main.innerHTML = icon(k); main.title = TOOL_NAME[k]; main.setAttribute("aria-label", TOOL_NAME[k]);
    }
    function menuGroup(btn, gid) {
      const g = GROUPS.find(x => x[0] === gid);
      openPop(btn, `<div class="gx-mh">${esc(g[1])}</div>` + g[2].map(([k, l]) => k === "#" ? `<div class="gx-msub">${esc(l)}</div>` : `<div class="gx-mrow"><button type="button" class="gx-mi" data-pick="${k}" aria-pressed="${k === st.tool}">${icon(k, 18)}<span>${esc(l)}</span></button>${CURSORS.includes(k) ? "" : `<button type="button" class="gx-star" data-fav="${k}" aria-pressed="${st.fav.includes(k)}" aria-label="${st.fav.includes(k) ? "Quitar de" : "Añadir a"} favoritos: ${esc(l)}" title="Favoritos">${icon(st.fav.includes(k) ? "starOn" : "star", 15)}</button>`}</div>`).join(""), k => {
        showInGroup(gid, k);
        setTool(k);
      });
    }
    function viewAnchor() {
      try {
        const L = ch.getDataList(), v = ch.getVisibleRange(); if (!L.length || !v) return null;
        if (st.anchorKeep && st.anchorKeep.tf === st.tf && st.anchorKeep.vr === JSON.stringify(v)) return { ts: st.anchorKeep.ts, left: st.anchorKeep.left }; // no se ha movido desde el último cambio
        st.anchorKeep = null;
        const last = Math.min(L.length - 1, Math.max(0, (v.realTo != null ? v.realTo : v.to) - 1)), first = Math.max(0, v.realFrom != null ? v.realFrom : v.from);
        if (last >= L.length - 2) return null; // estaba viendo lo último: sigue en vivo
        if (CFG.keepLeft) return { ts: L[first].timestamp, right: L[last].timestamp, left: true };
        return { ts: L[Math.floor((first + last) / 2)].timestamp, right: L[last].timestamp };
      } catch (e) { return null; }
    }
    function goAnchor(a) {
      if (!a) return;
      const L = ch.getDataList(); if (!L.length) return;
      let i = L.findIndex(b => b.timestamp > a.ts) - 1; if (i < -1) i = L.length - 1; if (i < 0) { i = 0; hint("No hay velas tan antiguas en este marco: te dejo en la más antigua."); setTimeout(() => hint(""), 2800); }
      const v = ch.getVisibleRange(), span = v ? Math.max(10, (v.realTo || v.to) - (v.realFrom || v.from)) : 80, half = Math.max(5, Math.floor(span / 2));
      try { ch.scrollToDataIndex(Math.min(L.length - 1, i + (a.left ? span - 1 : half)), 0); } catch (e) { /* sin desplazar */ }
      setTimeout(() => { try { st.anchorKeep = { ts: a.ts, left: !!a.left, tf: st.tf, vr: JSON.stringify(ch.getVisibleRange()) }; } catch (e) { /* nada */ } }, 60);
    }
    function setTf(k, to) { // to: hora a la que ir al cambiar de marco (si no, se queda donde estabas)
      if (k === st.tf) return;
      const no = tfOff(k); if (no) { hint(no); clearTimeout(st.noT); st.noT = setTimeout(() => { if ($(".gx-hint").textContent === no) hint(""); }, 7000); return; }
      if (R.on && !R.picking && (bar() || R.at)) { replayTf(k); return; } // en backtesting: cargamos solo las velas de esa fecha
      const was = R.on, keep = R.on && !R.picking && bar() ? bar().timestamp : null, hadPos = !!R.pos;
      const anchor = R.on ? null : typeof to === "number" ? { ts: to } : viewAnchor();
      if (R.on) exitReplay();
      st.anchor = anchor ? anchor.ts : null;
      st.tf = k; CUR_TF = k; ls.set(TFK, k); opts.onTf && opts.onTf(k); $(".gx-tfname").textContent = TF_SHORT[k]; renderTfq(); applyTfVis();
      st.prov = pickProv(); setSrc(); ch.setPeriod(TFS.find(x => x[0] === k)[2]);
      if (anchor) whenLoaded(() => setTimeout(() => goAnchor(anchor), 30));
      if (was) { enterReplay(); if (keep) whenLoaded(() => { startAt(keep); if (hadPos) { hint("La simulada abierta se ha cerrado al cambiar de marco."); setTimeout(() => hint(""), 3000); } }); }
    }
    /* buscador de mercados nuevo (mercados.js); el de antes queda de respaldo */
    function openSearch(q) {
      if (!window.TkMarkets) { modalSymbol(); return; }
      closePop();
      TkMarkets.open({
        q: q || "", current: st.sym, invoke: opts.invoke,
        mt5: opts.mt5Syms, traded: opts.traded, cached: opts.cachedQuote, onAdd: opts.onAddWatch,
        onPick: sym => { opts.onSymbol ? opts.onSymbol(sym) : inst.setSymbol(sym); },
        onOther: opts.onSymbolOther && ALL.size > 1 ? sym => opts.onSymbolOther(sym, me) : null
      });
    }
    function modalSymbol() {
      const groups = (opts.symbols && opts.symbols()) || [];
      const list = q => groups.map(([g, l]) => [g, l.filter(s => !q || s.toLowerCase().includes(q))]).filter(g => g[1].length)
        .map(([g, l]) => `<div class="gx-mh">${esc(g)}</div>` + l.map(s => `<button type="button" class="gx-row" data-sym="${esc(s)}"><b>${esc(s)}</b><span>${esc(g)}${binSym(s) ? " · en vivo" : ""}</span></button>`).join("")).join("") || `<div class="gx-empty">No hay mercados con ese nombre.</div>`;
      openModal(`<div class="gx-dh"><h3>Buscar mercado</h3><button type="button" class="gx-tb gx-ic" data-close aria-label="Cerrar">${icon("x", 18)}</button></div>
        <label class="gx-search">${icon("search", 16)}<input type="search" placeholder="EURUSD, oro, Nasdaq…" aria-label="Buscar mercado" autocomplete="off"></label>
        <div class="gx-list">${list("")}</div>`, () => {
        const i = DLG.querySelector("input"), L = DLG.querySelector(".gx-list");
        i.oninput = () => { L.innerHTML = list(i.value.trim().toLowerCase().replace("oro", "xau").replace("nasdaq", "nas")); };
        i.onkeydown = e => { if (e.key === "Enter") { const b = L.querySelector("[data-sym]"); if (b) b.click(); } };
      });
    }
    /* Plantillas de indicadores (como el ⌄ de «Indicadores» en TradingView): guardar los de ahora con un nombre (y, si quieres, el mercado
       y el marco), cargarlos con un clic, quitarlos, y unas plantillas de Tickora para empezar. Se guardan también en tu cuenta. */
    const IND_PRESETS = [
      ["Tendencia · EMA 20, 50 y 200", [{ n: "EMA", i: { len: 20 }, c: "#f2b705" }, { n: "EMA", i: { len: 50 }, c: "#2962ff" }, { n: "EMA", i: { len: 200 }, c: "#e5484d" }]],
      ["Momento · RSI y MACD", [{ n: "RSI" }, { n: "MACD" }]],
      ["Volatilidad · Bollinger y ATR", [{ n: "BOLL" }, { n: "ATR" }]],
      ["Parabolic SAR y medias de color", [{ n: "PSAR" }, { n: "CEMA" }]]
    ];
    const indTplList = x => (Array.isArray(x) ? x : (x && x.list) || []);
    function indTplUse(x, name) {
      let list = JSON.parse(JSON.stringify(indTplList(x)));
      if (window.TkInd) list = TkInd.migrate(list).list;
      saveInd(list.filter(y => IND_BY[y.n]).map(y => Object.assign({}, y, { p: (y.p || []).slice() })));
      if (x && x.sym && x.sym !== st.sym) { opts.onSymbol ? opts.onSymbol(x.sym) : inst.setSymbol(x.sym); }
      if (x && x.tf && x.tf !== st.tf) setTf(x.tf);
      hint("Plantilla «" + name + "» cargada"); setTimeout(() => hint(""), 2000);
    }
    function menuIndTpl(btn) {
      const T = ls.get("tk-indtpl", {}), names = Object.keys(T).sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base", numeric: true })), act = activeInd();
      const what = x => indTplList(x).map(y => IND_BY[y.n] ? IND_BY[y.n][1] : y.n).join(", ") + (x && (x.sym || x.tf) ? " · " + [x.sym, x.tf].filter(Boolean).join(" ") : "");
      openPop(btn, `<button type="button" class="gx-mi" data-pick="save">${icon("downloadI", 15)}<span>Guardar plantilla de indicadores…</span></button>
        <div class="gx-msep"></div><div class="gx-mh">Mis plantillas</div>${names.length ? names.map(n => `<div class="gx-mrow"><button type="button" class="gx-mi" data-pick="use:${esc(n)}"><span>${esc(n)}</span><small>${esc(what(T[n]))}</small></button><button type="button" class="gx-fav" data-tpldel="${esc(n)}" aria-label="Quitar la plantilla ${esc(n)}" title="Quitar">${icon("x", 14)}</button></div>`).join("") : `<div class="gx-msub">Aún no tienes plantillas: guarda los indicadores de ahora con un nombre.</div>`}
        <div class="gx-mh">Plantillas de Tickora</div>${IND_PRESETS.map(([n, l], i) => `<button type="button" class="gx-mi" data-pick="pre:${i}"><span>${esc(n)}</span><small>${esc(what(l))}</small></button>`).join("")}`, async k => {
        if (k === "save") {
          if (!act.length) { hint("Pon algún indicador en el gráfico para guardarlo como plantilla."); setTimeout(() => hint(""), 2600); return; }
          const r = window.tkAsk ? await window.tkAsk({ title: "Guardar plantilla de indicadores", label: "Nombre de la plantilla", exists: n => !!ls.get("tk-indtpl", {})[n], existsMsg: n => `Ya tienes una plantilla «${n}». ¿Quieres sustituirla?`, checks: [{ k: "sym", label: `Recordar el mercado (${st.sym})`, on: false }, { k: "tf", label: `Recordar el marco (${st.tf})`, on: false }] }) : null;
          if (!r || !r.name) return; const T2 = ls.get("tk-indtpl", {}); T2[r.name] = { v: 2, list: activeInd(), sym: r.checks.sym ? st.sym : undefined, tf: r.checks.tf ? st.tf : undefined }; ls.set("tk-indtpl", T2); mirrorOut("tk-indtpl");
          hint("Plantilla «" + r.name + "» guardada"); setTimeout(() => hint(""), 2000); return;
        }
        if (k.startsWith("use:")) { const n = k.slice(4), t = ls.get("tk-indtpl", {})[n]; if (t) indTplUse(t, n); return; }
        if (k.startsWith("pre:")) { const x = IND_PRESETS[+k.slice(4)]; if (x) indTplUse({ list: x[1] }, x[0]); }
      });
      const base = POP.onclick; // un solo manejador: antes se sumaba uno cada vez que se abría el menú
      POP.onclick = async e => { const d = e.target.closest("[data-tpldel]"); if (!d) return base && base(e); e.stopPropagation(); const n = d.dataset.tpldel; closePop(); if (!(await tkConfirm(`¿Quitar la plantilla «${n}»?`, { ok: "Quitar", danger: true }))) return; const T2 = ls.get("tk-indtpl", {}); delete T2[n]; ls.set("tk-indtpl", T2); mirrorOut("tk-indtpl"); };
    }
    /* «Más» (···): la barra de arriba lleva solo lo de cada día y lo demás está aquí, con su nombre. Cada botón sigue en la barra,
       plegado, y la estrella lo saca (se guarda en tk-toppin). Ajustes y pantalla completa van siempre a la vista: lo pidió el dueño. Los que acaban en 1 solo salen aquí cuando no caben en la barra. Para añadir algo: su botón en la barra, una fila aquí y su regla en extra2.css. */
    const TOPX = [["undo", "Deshacer", '[data-act="undo"]', "Ctrl + Z", 1], ["redo", "Rehacer", '[data-act="redo"]', "", 1], ["bt", "Reproducción", ".gx-rpbtn", "", 1], ["alr", "Crear una alerta", "[data-alr]", "", 1], ["type", "Tipo de gráfico", ".gx-typeb", "", 1],
      ["cmp", "Comparar con otro mercado", ".g3-cmpb"], ["news", "Noticias del día", ".gx-nwbtn"], ["tpl", "Plantillas de indicadores", ".gx-indtpl"], ["lay", "Varios gráficos y diseños", "#layBtn"],
      ["find", "Búsqueda rápida", '[data-act="qsearch"]', "Ctrl + K"], ["shot", "Captura y exportar datos", '[data-act="shot"]'], ["full", "Pantalla completa", "#fullBtn", "Mayús + F", 1], ["set", "Ajustes del gráfico", '[data-act="settings"]', "", 1]];
    const topPins = () => { const l = ls.get("tk-toppin", []); return Array.isArray(l) ? l : []; }, paintPins = () => { $(".gx-top").dataset.pin = topPins().join(" "); };
    paintPins();
    function menuMore(btn) {
      const top = $(".gx-top"), gone = b => !b.offsetWidth || getComputedStyle(b).visibility === "hidden", pins = topPins();
      const rows = TOPX.map(x => [x, top.querySelector(x[2])]).filter(([x, b]) => b && !(x[4] && !gone(b))), IC = { tpl: "tplMark" };
      openPop(btn, rows.map(([x, b]) => { const on = pins.includes(x[0]), t = x[0] === "bt" && R.on ? "Salir de la reproducción" : x[1];
        return `<div class="gx-mrow"><button type="button" class="gx-mi" data-pick="${x[0]}">${IC[x[0]] ? icon(IC[x[0]], 18) : (b.querySelector("svg") || { outerHTML: "" }).outerHTML}<span>${t}</span>${x[3] ? `<small>${x[3]}</small>` : ""}</button>${x[4] ? "" : `<button type="button" class="gx-star" data-pin="${x[0]}" aria-pressed="${on}" aria-label="${on ? "Quitar de" : "Poner en"} la barra: ${x[1]}" title="${on ? "Quitar de la barra" : "Tenerlo siempre en la barra"}">${icon(on ? "starOn" : "star", 15)}</button>`}</div>`; }).join("")
        + (window.innerWidth > 860 ? `<div class="gx-mnote">La estrella lo deja siempre en la barra.</div>` : ""), k => {
        const x = TOPX.find(z => z[0] === k), b = x && top.querySelector(x[2]); if (!b) return;
        setTimeout(() => { if (k === "tpl") menuIndTpl(btn); else if (k === "type") menuType(btn); else b.click(); }, 0); // después de cerrar este menú
      });
      POP.dataset.kind = "more"; const base = POP.onclick; POP.onclick = e => { const s = e.target.closest("[data-pin]"); if (!s) return base(e); e.stopPropagation(); const k = s.dataset.pin, l = topPins(); ls.set("tk-toppin", l.includes(k) ? l.filter(z => z !== k) : l.concat(k)); paintPins(); menuMore(btn); };
    }
    /* Búsqueda rápida (Ctrl + K): mercados, marcos, herramientas, indicadores y acciones del gráfico */
    function modalQuick() {
      const click = q => () => { const b = el.querySelector(q); if (b) b.click(); };
      const items = [].concat(
        [["Buscar un mercado", "Mercado", () => openSearch()], ["Comparar con otro mercado", "Acción", click(".g3-cmpb")], ["Crear una alerta", "Acción", click("[data-alr]")],
         [R.on ? "Salir de la reproducción" : "Reproducción (backtesting)", "Acción", () => { if (R.on) exitReplay(); else enterReplay(); }], ["Ajustes del gráfico", "Acción", () => modalSettings()],
         ["Pantalla completa", "Acción", () => toggleFull()], ["Captura del gráfico", "Acción", () => shot()], ["Exportar los datos del gráfico (CSV)", "Acción", () => modalCsv()], ["Deshacer", "Acción", () => undo()], ["Rehacer", "Acción", () => redo()],
         ["Operar: posiciones y órdenes", "Acción", () => me.X && me.X.bpToggle && me.X.bpToggle(true)], ["Lista de dibujos", "Acción", () => modalTree()], ["Atajos de teclado", "Acción", () => modalKeys()],
         ["Ir a una fecha", "Acción", click('[data-g3="goto"]')], ["Ventana de datos", "Acción", click('[data-g3="dw"]')]],
        TFS.map(([k, l]) => [l, "Marco", () => setTf(k)]),
        Object.entries(TOOL_NAME).filter(([k]) => !/^cursor/.test(k)).map(([k, n]) => [n, "Dibujo", () => setTool(k)]),
        IND.map(m => [m[2] + " (" + m[1] + ")", "Indicador", () => { const a = activeInd(); if (!a.some(x => x.n === m[0])) saveInd(a.concat([{ n: m[0], p: m[5].slice(), c: null }])); }]));
      const norm = x => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      let sel = 0, list = [];
      const paint = q => { const w = norm(q).split(/\s+/).filter(Boolean); list = items.filter(it => w.every(x => norm(it[0] + " " + it[1]).includes(x))).slice(0, 40); sel = 0;
        DLG.querySelector(".gx-list").innerHTML = list.map((it, i) => `<button type="button" class="gx-qrow" data-qi="${i}" aria-selected="${i === 0}"><span>${esc(it[0])}</span><small>${esc(it[1])}</small></button>`).join("") || `<div class="gx-empty">Nada con ese nombre.</div>`; };
      const run = i => { const it = list[i]; if (!it) return; closeModal(); setTimeout(it[2], 0); };
      openModal(`<div class="gx-dh"><h3>Búsqueda rápida</h3><button type="button" class="gx-tb gx-ic" data-close aria-label="Cerrar">${icon("x", 18)}</button></div>
        <label class="gx-search">${icon("search", 16)}<input type="search" placeholder="Escribe: rsi, fibonacci, 15 minutos, pantalla completa…" aria-label="Buscar en el gráfico" autocomplete="off"></label><div class="gx-list gx-qlist"></div>`, () => {
        const i = DLG.querySelector('input[type="search"]'); paint(""); setTimeout(() => i.focus(), 30);
        i.oninput = () => paint(i.value.trim());
        i.onkeydown = e => { const n = list.length; if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); sel = (sel + (e.key === "ArrowDown" ? 1 : n - 1)) % Math.max(1, n); DLG.querySelectorAll("[data-qi]").forEach(b => b.setAttribute("aria-selected", String(+b.dataset.qi === sel))); const b = DLG.querySelector(`[data-qi="${sel}"]`); if (b) b.scrollIntoView({ block: "nearest" }); } if (e.key === "Enter") { e.preventDefault(); run(sel); } };
        DLG.onclick = e => { if (e.target.closest("[data-close]")) { closeModal(); return; } const b = e.target.closest("[data-qi]"); if (b) run(+b.dataset.qi); };
      });
    }
    /* ---------- ventana de indicadores, ordenada como en TradingView ----------
       Izquierda: «Favoritos» y «En el gráfico» (lo tuyo) y los tipos de indicador; a la derecha, la lista: cada fila es
       el indicador (nombre, para qué sirve y su abreviatura), con la estrella para guardarlo en favoritos. Pulsar una
       fila lo añade y la ventana sigue abierta (se puede añadir el mismo varias veces). El buscador busca en todos;
       ↑ ↓ e Intro también funcionan. En el móvil, los tipos pasan a una fila de botones encima de la lista. */
    const IND_ICON = { "Con código": "tkCode", Favoritos: "star", "En el gráfico": "candles", Todos: "fx", Tendencia: "segment", Osciladores: "tkSine", Volatilidad: "tkPriceRange", Volumen: "bars", Niveles: "fibonacciLine" };
    let IND_TAB = "Todos";
    function modalInd(tab, onRef) {
      if (tab) IND_TAB = tab;
      let ON = onRef || ""; // «Sobre»: lo que se añada usa como fuente esta línea de otro indicador (como «Añadir indicador sobre…» de TradingView)
      const onOpts = () => { const out = [["", "El precio"]]; if (!window.TkInd) return out; activeInd().forEach(y => { if (!y.id || !TkInd.has(y.n)) return; const SY = TkInd.SPECS[y.n]; if (SY.noScale) return; const lab = TkInd.label(y) || SY.short;
        (TkInd.livePlots ? TkInd.livePlots(SY, y) : SY.plots).forEach((p, j) => out.push(["ind:" + y.id + ":" + p.id, j === 0 && p.t === SY.short ? lab : lab + " · " + p.t])); }); return out; };
      const TV = n => !!(window.TkInd && TkInd.has(n));
      const favs = () => (Array.isArray(CFG.indFav) ? CFG.indFav : []).filter(k => IND_BY[k]);
      let q = "", hi = -1, msgT = 0;
      const count = tb => tb === "Favoritos" ? favs().length : tb === "En el gráfico" ? activeInd().length : tb === "Todos" ? IND.length : IND.filter(m => m[3] === tb).length;
      const side = () => `<div class="gxi-sh">Lo tuyo</div>${["Favoritos", "En el gráfico"].concat(COD() ? ["Con código"] : []).map(sideBtn).join("")}<div class="gxi-sh">Indicadores técnicos</div>${["Todos"].concat(CATS).map(sideBtn).join("")}`;
      const sideBtn = tb => `<button type="button" class="gxi-sb" data-tab="${esc(tb)}" aria-current="${!q && tb === IND_TAB}">${icon(IND_ICON[tb] || "fx", 16)}<span>${esc(tb)}</span><i>${count(tb) || ""}</i></button>`;
      const COD = () => window.TkCode || null; // indicadores con código del usuario (codigo.js)
      const onCount = n => activeInd().filter(x => x.n === n).length;
      const row = m => { const f = favs().includes(m[0]), k = onCount(m[0]);
        return `<div class="gxi-row${k ? " on" : ""}"><button type="button" class="gxi-add" data-add="${m[0]}" title="Añadir al gráfico"><span class="gxi-t"><b>${esc(m[2])}</b><small>${esc(m[6])}</small></span>${k ? `<span class="gxi-on" title="${k === 1 ? "Ya está en el gráfico" : `Está ${k} veces en el gráfico`}">${icon("check", 13)}${k > 1 ? k : ""}</span>` : ""}${m[1] === m[2] ? "" : `<span class="gxi-code">${esc(m[1])}</span>`}</button>${m[3] === "Con código" ? `<button type="button" class="gxi-ib" data-cod="${esc(m[0])}" title="Ver y cambiar el código" aria-label="Ver y cambiar el código de ${esc(m[2])}">${icon("tkCode", 16)}</button>` : ""}
          <button type="button" class="gxi-star" data-fav="${m[0]}" aria-pressed="${f}" aria-label="${f ? "Quitar de favoritos" : "Añadir a favoritos"}" title="${f ? "Quitar de favoritos" : "Añadir a favoritos"}">${icon(f ? "starOn" : "star", 16)}</button></div>`; };
      const mine = () => { const act = activeInd(); return act.length ? act.map((x, i) => { const m = IND_BY[x.n]; if (!m) return ""; const tv = TV(x.n), lab = tv ? (TkInd.label(x) || "").replace(m[1], "").trim() : "";
          return `<div class="gxi-row gxi-mine"><span class="gxi-t"><b>${esc(m[2])}</b><small>${esc(m[1])}${lab ? " · " + esc(lab) : ""}</small></span>
            ${!tv && m[5].length ? `<label class="gxi-par">Valores <input class="gx-in" data-par="${i}" value="${esc((x.p && x.p.length ? x.p : m[5]).join(", "))}" inputmode="decimal"></label>` : ""}${tv ? "" : `<label class="gxi-col" title="Color"><input type="color" data-col="${i}" value="${x.c || IND_COLORS()[0]}" aria-label="Color"></label>`}
            <button type="button" class="gxi-ib" data-iset="${i}" title="Ajustes" aria-label="Ajustes de ${esc(m[2])}">${icon("gear", 16)}</button><button type="button" class="gxi-ib" ${tv ? `data-deli="${i}"` : `data-del="${x.n}"`} title="Quitar" aria-label="Quitar ${esc(m[2])}">${icon("trash", 16)}</button></div>`; }).join("")
        : `<div class="gxi-empty"><b>Aún no hay indicadores en el gráfico</b><span>Pulsa cualquiera de la lista para añadirlo.</span></div>`; };
      const items = () => {
        const qq = q.toLowerCase();
        if (qq) return IND.filter(m => (m[1] + " " + m[2] + " " + m[0] + " " + m[3]).toLowerCase().includes(qq)).sort((x, y) => (y[0] === "PSAR") - (x[0] === "PSAR")); /* el PSAR de everget, el que se usa en TradingView, antes que el integrado */
        if (IND_TAB === "Favoritos") return favs().map(k => IND_BY[k]);
        return IND.filter(m => IND_TAB === "Todos" || m[3] === IND_TAB);
      };
      const list = () => {
        if (!q && IND_TAB === "En el gráfico") return `<div class="gxi-lh">En el gráfico</div>${mine()}`;
        const L = items(), nw = !q && IND_TAB === "Con código" && COD();
        if (nw) return `<button type="button" class="cod-new" data-cod="">${icon("tkCode", 20)}<span><b>Nuevo indicador con código</b><small>Escríbelo o pega uno en Pine Script, el lenguaje de TradingView</small></span></button>${L.length ? `<div class="gxi-lh">Tus indicadores · ${L.length}</div>${L.map(row).join("")}` : `<div class="gxi-empty"><b>Aún no has creado ninguno</b><span>Dentro tienes ejemplos y una forma de hacerlo sin saber programar.</span></div>`}`;
        const head = q ? `Resultados · ${L.length}` : IND_TAB === "Todos" ? `Todos los indicadores · ${L.length}` : `${IND_TAB} · ${L.length}`;
        if (!L.length) return `<div class="gxi-lh">${esc(head)}</div><div class="gxi-empty">${q ? `<b>Ningún indicador con «${esc(q)}»</b><span>Prueba con su abreviatura (RSI, MACD, EMA…) o con lo que mide.</span>` : `<b>Aún no tienes favoritos</b><span>Pulsa la estrella de un indicador y saldrá aquí.</span>`}</div>`;
        return `<div class="gxi-lh">${esc(head)}</div>${L.map(row).join("")}`;
      };
      const paint = keep => {
        const S = DLG.querySelector(".gxi-side"), L = DLG.querySelector(".gxi-list"); if (!S || !L) return;
        const top = L.scrollTop; S.innerHTML = side(); L.innerHTML = list(); if (keep) L.scrollTop = top; else L.scrollTop = 0;
        hi = -1; const c = S.querySelector('[aria-current="true"]'); if (c && c.scrollIntoView && matchMedia("(max-width: 760px)").matches) c.scrollIntoView({ block: "nearest", inline: "nearest" });
      };
      const say = t => { const m = DLG.querySelector(".gxi-msg"); if (!m) return; m.textContent = t; m.classList.add("on"); clearTimeout(msgT); msgT = setTimeout(() => m.classList.remove("on"), 2400); };
      const add = n => { const m = IND_BY[n]; if (!m) return; const a = activeInd();
        if (!TV(n) && a.some(x => x.n === n)) { say(`${m[1]} ya está en el gráfico: cámbialo en «En el gráfico».`); return; }
        const srcIn = ON && TV(n) ? (TkInd.SPECS[n].inputs.find(q => q.t === "src") || null) : null;
        a.push(srcIn ? { n, p: [], c: null, i: { [srcIn.id]: ON } } : { n, p: m[5].slice(), c: null }); saveInd(a); paint(true);
        say(ON && !srcIn ? `Añadido sobre el precio: ${m[1]} no tiene «Fuente».` : `Añadido: ${m[2]} (${m[1]})${srcIn ? " sobre " + ((onOpts().find(o => o[0] === ON) || [0, ""])[1]) : ""}`); };
      openModal(`<div class="gx-dh gxi-dh"><h3>Indicadores</h3><button type="button" class="gx-tb gx-ic" data-close aria-label="Cerrar">${icon("x", 18)}</button></div>
        <div class="gxi-top"><label class="gx-search gxi-search">${icon("search", 16)}<input type="search" placeholder="Buscar: RSI, medias, Fibonacci…" aria-label="Buscar indicador" autocomplete="off"></label>
        ${onOpts().length > 1 ? `<label class="gxi-on" title="Los indicadores que añadas usarán esta línea como fuente">Sobre <select class="gx-in" data-on>${onOpts().map(([v, l]) => `<option value="${esc(v)}"${v === ON ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label>` : ""}</div>
        <div class="gxi-body"><nav class="gxi-side" aria-label="Tipos de indicador"></nav><div class="gxi-list" role="listbox" aria-label="Indicadores"></div></div>
        <div class="gxi-foot"><span class="gxi-msg" role="status" aria-live="polite"></span><span class="gxi-tip">Pulsa un indicador para añadirlo · ↑ ↓ e Intro desde el buscador</span></div>`, () => {
        DLG.classList.add("gxi-dlg"); paint();
        const i = DLG.querySelector('input[type="search"]'), L = DLG.querySelector(".gxi-list");
        setTimeout(() => { if (!DLG.contains(i)) return; if (matchMedia("(hover: hover)").matches) i.focus(); else if (DLG.contains(document.activeElement)) document.activeElement.blur(); }, 0); // con ratón, se escribe ya en el buscador; en el móvil no sale el teclado
        const move = d => { const R = [...L.querySelectorAll(".gxi-add")]; if (!R.length) return; hi = (hi + d + R.length) % R.length; if (hi < 0) hi = 0; R.forEach((b, k) => b.classList.toggle("hi", k === hi)); R[hi].scrollIntoView({ block: "nearest" }); };
        i.oninput = () => { q = i.value.trim(); paint(); };
        i.onkeydown = e => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); move(e.key === "ArrowDown" ? 1 : -1); }
          else if (e.key === "Enter") { e.preventDefault(); const R = [...L.querySelectorAll(".gxi-add")], b = R[hi >= 0 ? hi : 0]; if (b && (q || hi >= 0)) add(b.dataset.add); }
        };
        DLG.onclick = e => {
          const t = e.target.closest("[data-cod],[data-tab],[data-add],[data-del],[data-deli],[data-close],[data-iset],[data-fav]"); if (!t) return;
          if (t.dataset.cod != null) { closeModal(); COD().edit(me.X, t.dataset.cod); return; }
          if (t.dataset.fav) { const f = favs(), k = t.dataset.fav, on = f.includes(k); CFG.indFav = on ? f.filter(x => x !== k) : f.concat(k); cfgSave(); paint(true); say(on ? "Quitado de favoritos." : "Guardado en favoritos."); return; }
          if (t.dataset.deli != null) { const a = activeInd(); a.splice(+t.dataset.deli, 1); saveInd(a); paint(true); return; }
          if (t.dataset.iset != null && HK.indDialog) { closeModal(); HK.indDialog(+t.dataset.iset); return; }
          if (t.dataset.tab) { IND_TAB = t.dataset.tab; if (q) { q = ""; i.value = ""; } paint(); return; }
          if (t.dataset.add) { add(t.dataset.add); return; }
          if (t.dataset.del) { saveInd(activeInd().filter(x => x.n !== t.dataset.del)); paint(true); return; }
          if (t.hasAttribute("data-close")) closeModal();
        };
        DLG.onchange = e => {
          const t = e.target, a = activeInd();
          if (t.dataset.on != null) { ON = t.value; say(ON ? "Lo que añadas usará esa línea como fuente." : "Lo que añadas irá sobre el precio."); return; }
          if (t.dataset.par != null) { const v = t.value.split(/[;,\s]+/).map(Number).filter(x => isFinite(x) && x > 0); if (v.length) { a[+t.dataset.par].p = v; saveInd(a); } }
          if (t.dataset.col != null) { a[+t.dataset.col].c = t.value; saveInd(a); }
        };
      });
    }
    /* ---------- ajustes del gráfico (como en las plataformas profesionales) ---------- */
    let SETTAB = "velas", SETAT = "sec", SETQ = ""; // apartado, si en el móvil se ve la lista o un apartado, y lo escrito en el buscador
    const cfgSave = () => { CFG.t = Date.now(); ls.set("tk-cfg", CFG); try { window.dispatchEvent(new Event("tk-land")); } catch (e) { /* nada */ } clearTimeout(cfgSave.tm); cfgSave.tm = setTimeout(() => { try { opts.saveDrawings && opts.saveDrawings("__ajustes", { cfg: CFG, tpl: ls.get("tk-cfgtpl", {}) }, CFG.t); } catch (e) { /* queda en este navegador */ } }, 800); };
    const cfgSync = () => cfgPull(opts.loadDrawings);
    const restyleAll = () => { ALL.forEach(x => { try { x.restyle(); } catch (e) { /* gráfico cerrado */ } }); };
    let SETSNAP = null; // ajustes al abrir la ventana (para «Cancelar»)
    function modalSettings(again, go) {
      if (!again) { const c = Object.assign({}, CFG); delete c.t; SETSNAP = JSON.stringify(c); }
      const p = pal(), upD = /^#/.test(p.cob) ? p.cob : "#2443c7", dnD = CDK() ? "#c6cee0" : "#14213a";
      const hex = (v, d) => /^#[0-9a-f]{6}$/i.test(String(v || "")) ? v : d;
      const col = (k, def) => `<input type="color" data-cfg="${k}" value="${esc(hex(CFG[k], def))}" aria-label="Color">`;
      const on = k => (CFG[k] ?? CFG_DEF[k]) !== false && (CFG[k] ?? CFG_DEF[k]) != null;
      const chk = (k, l, extra, cls) => `<label class="gx-srow${cls ? " " + cls : ""}"><span class="gx-sl"><input type="checkbox" data-cfg="${k}" ${on(k) ? "checked" : ""}> ${l}</span>${extra || ""}</label>`;
      const desc = t => `<p class="gx-sdesc">${t}</p>`;
      const selI = (k, opts2) => `<select class="gx-in" data-cfg="${k}">${opts2.map(([v, t]) => `<option value="${v}" ${String(CFG[k] ?? CFG_DEF[k] ?? "") === String(v) ? "selected" : ""}>${t}</option>`).join("")}</select>`;
      const sel = (k, opts2, l) => `<label class="gx-srow"><span class="gx-sl">${l}</span>${selI(k, opts2)}</label>`;
      const num = (k, l, min, max, unit) => `<label class="gx-srow"><span class="gx-sl">${l}</span><span class="gx-snum"><input class="gx-in" type="number" data-cfg="${k}" min="${min}" max="${max}" value="${esc(CFG[k] ?? CFG_DEF[k] ?? "")}">${unit ? `<i>${unit}</i>` : ""}</span></label>`;
      const range = (k, min, max, unit) => `<span class="gx-srng"><input type="range" data-cfg="${k}" min="${min}" max="${max}" value="${esc(CFG[k] ?? CFG_DEF[k])}" aria-label="Cantidad"><i>${esc(CFG[k] ?? CFG_DEF[k])}${unit || ""}</i></span>`;
      const LS = [["solid", "Continua"], ["dashed", "Discontinua"], ["dotted", "Puntos"]];
      const styleSel = (k, def) => `<select class="gx-in gx-ssty" data-cfg="${k}" aria-label="Estilo de línea">${LS.map(([v, t]) => `<option value="${v}" ${(CFG[k] || def) === v ? "selected" : ""}>${t}</option>`).join("")}</select>`;
      const pair = (a, ad, b, bd) => `<span class="gx-spair">${col(a, ad)}${col(b, bd)}</span>`;
      const sec = t => `<div class="gx-mh gx-ssec">${t}</div>`;
      const lineC = hex(p.linea, CDK() ? "#26262e" : "#e6e8ee"), softC = hex(p.suave, "#8a93a8");
      const tzName = v => { try { const z = v === "auto" ? Intl.DateTimeFormat().resolvedOptions().timeZone : v; const x = new Intl.DateTimeFormat("en-US", { timeZone: z, timeZoneName: "shortOffset" }).formatToParts(new Date()).find(q => q.type === "timeZoneName"); return x ? "(" + x.value.replace("GMT", "UTC") + ") " : ""; } catch (e) { return ""; } };
      const tpls = ls.get("tk-cfgtpl", {}), tn = Object.keys(tpls);
      const prev = () => `<div class="gx-sprev">${[[1, 0, .8, .2, .9], [0, .7, .9, .4, .3], [1, .35, .6, .2, .7], [1, .55, .75, .45, .95], [0, .85, .95, .5, .6], [0, .5, .65, .1, .2]].map(([u, o, h, l, c]) => { const up = !!u, bc = up ? (CFG.body !== false ? (CFG.up || upD) : "transparent") : (CFG.body !== false ? (CFG.down || dnD) : "transparent"), br = CFG.border !== false ? (up ? CFG.bUp || CFG.up || upD : CFG.bDown || CFG.down || dnD) : bc, wk = CFG.wick !== false ? (up ? CFG.wUp || CFG.up || upD : CFG.wDown || CFG.down || dnD) : "transparent", top = (1 - Math.max(o, c)) * 100, bot = Math.min(o, c) * 100; return `<span class="gx-spc"><i class="w" style="background:${esc(wk)};top:${(1 - h) * 100}%;bottom:${l * 100}%"></i><i class="b" style="background:${esc(bc)};border-color:${esc(br)};top:${top}%;bottom:${bot}%"></i></span>`; }).join("")}</div>`;
      /* apartados: cada cosa en uno solo, con nombres de andar por casa. [clave, nombre, qué hay, icono, otros nombres para el buscador] */
      const TABS = [["velas", "Velas", "Colores, movimiento y decimales", "candles", "simbolo symbol"], ["fondo", "Fondo y cuadrícula", "Fondo, líneas y cruz del cursor", "brushS", "lienzo canvas"], ["escalas", "Precio y hora", "Escalas, último precio y zona horaria", "scaleAx", "ejes"], ["datos", "Datos de arriba", "Lo que pone encima del gráfico", "textOpt", "linea de estado leyenda"], ["operar", "Operar", "Botones, sonido y marcas", "trade", "trading"], ["plan", "Tu plan y noticias", "Horario y noticias en el gráfico", "clock", "mi plan eventos calendario"], ["alertas", "Alertas", "Líneas y avisos", "bellS", ""], ["zoom", "Zoom y márgenes", "Espacios, botones y móvil", "zoom", "comportamiento"]];
      const small = matchMedia("(max-width:700px)").matches;
      if (typeof go === "string") { SETTAB = go; SETAT = "sec"; } else if (!again) SETAT = small ? "list" : "sec";
      if (!TABS.some(t => t[0] === SETTAB)) SETTAB = "velas";
      if (!again) SETQ = "";
      /* una tarjeta con su título; las palabras de «w» solo las usa el buscador */
      const card = (t, h, w) => `<section class="gx-card" data-w="${w || ""}"><h4>${t}</h4>${h}</section>`;
      /* Renko, Kagi, punto y figura y ruptura de líneas: sus cajas, como en TradingView (solo los del tipo que se ve) */
      const numF = (k, l, ph) => `<label class="gx-srow"><span class="gx-sl">${l}</span><span class="gx-snum"><input class="gx-in" type="number" step="any" min="0" max="1000000000" data-cfg="${k}" value="${esc(CFG[k] ?? "")}" placeholder="${esc(ph || "")}"></span></label>`;
      const boxSec = () => {
        const T = CFG.type;
        if (T === "footprint") return card("Huella de volumen", sel("fpMode", [["bs", "Compras y ventas"], ["delta", "Delta"], ["vol", "Volumen"]], "Tipo") + num("fpRows", "Ticks por fila (0 = automático)", 0, 100000)
          + num("fpImb", "Desequilibrio (%)", 101, 2000) + chk("fpPoc", "Resaltar el POC de cada vela") + chk("fpSum", "Delta y volumen debajo de cada vela")
          + desc((FP.note ? FP.note + " " : "") + "Acerca el gráfico para ver los números: de lejos se ven barras de compras (derecha) y ventas (izquierda). En negrita, los desequilibrios: compras de una fila frente a las ventas de la fila de debajo, y al revés."));
        if (!NOTIME.includes(T)) return "";
        const pre = { renko: "rk", kagi: "kg", pnf: "pf" }[T], mode = pre ? CFG[pre + "Mode"] || "atr" : null, base = st.xfBase || [], sug = base.length ? boxOf(base, CFG[pre + "Atr"]) : null, dg = pp();
        const tt = { renko: "Renko", kagi: "Kagi", pnf: "Punto y figura", lbreak: "Ruptura de líneas" }[T]; let h = "";
        if (T === "lbreak") return card(tt, num("lbN", "Número de líneas", 2, 10) + desc("Una línea nueva sale cuando el cierre supera el máximo o el mínimo de las últimas líneas."));
        h += sel(pre + "Mode", [["atr", "ATR"], ["fixed", "Fijo"], ["pct", "Porcentaje"]], T === "kagi" ? "Cantidad para dar la vuelta" : "Tamaño de la caja");
        if (mode === "atr") h += num(pre + "Atr", "Longitud del ATR", 2, 200);
        if (mode === "fixed") h += numF(pre + (T === "kagi" ? "Rev" : "Box"), T === "kagi" ? "Vuelta (precio)" : "Caja (precio)", sug ? sug.toFixed(dg) : "");
        if (mode === "pct") h += numF(pre + "Pct", "Porcentaje del precio", "1");
        if (T === "pnf") h += num("pfRev", "Vuelta (cajas)", 1, 20) + sel("pfSrc", [["close", "Cierre"], ["hl", "Máximo y mínimo"]], "Fuente");
        return card(tt, h + desc(sug ? `Con ATR, ahora mismo sería unos ${nf(sug, dg)}.` : ""));
      };
      const mk = () => ({ // se vuelve a hacer al buscar, para que salga lo que acabas de cambiar
        velas: `${prev()}${boxSec()}${card("Colores de las velas", `<div class="gx-srow gx-chd"><span></span><span class="gx-spair"><i>Sube</i><i>Baja</i></span></div>
          <label class="gx-srow"><span class="gx-sl"><input type="checkbox" data-cfg="body" ${CFG.body !== false ? "checked" : ""}> Cuerpo</span>${pair("up", upD, "down", dnD)}</label>
          <label class="gx-srow"><span class="gx-sl"><input type="checkbox" data-cfg="border" ${CFG.border !== false ? "checked" : ""}> Bordes</span>${pair("bUp", CFG.up || upD, "bDown", CFG.down || dnD)}</label>
          <label class="gx-srow"><span class="gx-sl"><input type="checkbox" data-cfg="wick" ${CFG.wick !== false ? "checked" : ""}> Mecha</span>${pair("wUp", CFG.up || upD, "wDown", CFG.down || dnD)}</label>
          <div class="gx-quick"><button type="button" class="gx-btn" data-q="tickora">Tickora</button><button type="button" class="gx-btn" data-q="clasica">Verde y rojo</button><button type="button" class="gx-btn" data-q="mono">Blanco y negro</button><button type="button" class="gx-btn" data-q="hueca">Huecas</button></div>
          ${chk("prevClose", "Colorear según el cierre anterior")}`, "alcista bajista huecas")}
          ${card("Precio en vivo", `${chk("glide", "Movimiento suave")}
          ${desc("La vela se desliza de un precio al siguiente en vez de saltar. Apagado va a la máxima velocidad; encendido, cada precio se ve hasta 0,3 segundos más tarde.")}
          ${sel("prec", [["auto", "Automáticos"], ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(n => [String(n), n === 0 ? "Sin decimales" : n + (n === 1 ? " decimal" : " decimales")])], "Decimales del precio")}`, "precision")}`,
        fondo: `${card("Fondo", `<label class="gx-srow"><span class="gx-sl">Color</span><span class="gx-spair">${selI("bgMode", [["solid", "Liso"], ["grad", "Degradado"]])}${col("bg", p.card.length === 7 ? p.card : (DARK ? "#16161d" : "#ffffff"))}${CFG.bgMode === "grad" ? col("bg2", DARK ? "#1d2333" : "#e9edf6") : ""}</span></label>
          ${chk("ethBg", "Otro color con la bolsa cerrada", col("ethCol", CDK() ? "#2a3045" : "#dfe4ee"))}
          ${desc("En acciones, índices y futuros de índices de EE. UU., Europa y Asia.")}
          ${chk("wm", "Marca de agua (mercado y marco)", `<span class="gx-snum"><input class="gx-in" type="number" data-cfg="wmOp" min="2" max="40" value="${esc(CFG.wmOp ?? 8)}" aria-label="Intensidad"><i>%</i></span>`)}`, "horario regular")}
          ${card("Cuadrícula", `${chk("gridV", "Líneas verticales", `<span class="gx-spair">${col("gridColV", hex(CFG.gridCol, lineC))}${styleSel("gridStyleV", CFG.gridStyle || "dashed")}</span>`)}
          ${chk("gridH", "Líneas horizontales", `<span class="gx-spair">${col("gridColH", hex(CFG.gridCol, lineC))}${styleSel("gridStyleH", CFG.gridStyle || "dashed")}</span>`)}
          ${chk("sessBreak", "Separar los días", `<span class="gx-spair">${col("sessCol", softC)}${styleSel("sessStyle", "dashed")}</span>`)}`, "rejilla eventos separacion")}
          ${card("Otras líneas", `<label class="gx-srow"><span class="gx-sl">Cruz del cursor</span><span class="gx-spair">${col("crossCol", softC)}${styleSel("crossStyle", "dashed")}</span></label>
          <label class="gx-srow"><span class="gx-sl">Separador de paneles</span>${col("sepCol", lineC)}</label>`, "reticula raton indicadores")}`,
        escalas: `${card("Escala de precios", `${sel("scale", [["normal", "Normal"], ["logarithm", "Logarítmica"], ["percentage", "En porcentaje"]], "Tipo")}
          ${sel("pos", [["right", "A la derecha"], ["left", "A la izquierda"]], "Lado")}
          ${chk("inv", "Ponerla al revés")}
          ${chk("plusBtn", "Botón «+» en la escala")}${desc("Al pasar el ratón, un «+» para crear una alerta o una línea en ese precio.")}
          ${chk("hl", "Máximo y mínimo de lo que ves")}`, "eje invertir colocacion")}
          ${card("Último precio", `${chk("lastLine", "Línea", styleSel("lastStyle", "dashed"))}
          ${chk("lastLbl", "Etiqueta en la escala")}
          <label class="gx-srow"><span class="gx-sl">Color de la etiqueta</span><span class="gx-spair">${selI("lastColMode", [["auto", "Según la vela"], ["fixed", "Color fijo"]])}${CFG.lastColMode === "fixed" ? col("lastCol", "#4b6bfb") : ""}</span></label>
          ${chk("cd", "Cuenta atrás del cierre de la vela")}`, "actual")}
          ${card("Cierre del día anterior", `<label class="gx-srow"><span class="gx-sl">Mostrar</span><span class="gx-spair">${selI("prevDay", [["off", "Oculto"], ["line", "Línea"], ["both", "Línea y valor"]])}${col("prevDayCol", softC)}</span></label>`, "ayer")}
          ${card("Hora y fecha", `${sel("tz", TZLIST.map(([v, l]) => [v, tzName(v) + l]), "Zona horaria")}
          ${sel("xH12", [["false", "24 horas"], ["true", "12 horas"]], "Formato de la hora")}
          ${sel("xDate", [["dmy", "25 nov '26"], ["dmyN", "25/11/26"], ["dmYN", "25/11/2026"], ["iso", "2026-11-25"]], "Formato de la fecha")}
          ${chk("xDow", "Día de la semana")}`, "tiempo utc reloj")}
          ${card("Aspecto de las escalas", `<label class="gx-srow"><span class="gx-sl">Letra</span><span class="gx-spair">${col("axCol", softC)}${selI("axSize", [["", "Automático"], ...[9, 10, 11, 12, 13, 14].map(n => [String(n), n + " px"])])}</span></label>
          <label class="gx-srow"><span class="gx-sl">Fondo de la de precios</span><span class="gx-spair">${selI("axBgMode", [["auto", "Como el gráfico"], ["own", "Color propio"]])}${CFG.axBgMode === "own" ? col("axBg", p.card.length === 7 ? p.card : "#20232c") : ""}</span></label>
          <label class="gx-srow"><span class="gx-sl"><input type="checkbox" data-cfg="axLineOn" ${CFG.axLineOn === true ? "checked" : ""}> Línea que las separa del gráfico</span>${col("axLine", hex(p.borde, lineC))}</label>`, "texto tamaño color")}`,
        datos: `${card("Del mercado", `${chk("lgLogo", "Logo")}
          ${chk("lgSym", "Nombre", selI("lgTitle", [["ticker", "Símbolo"], ["desc", "Nombre"], ["both", "Símbolo y nombre"]]))}
          ${chk("lgMkt", "Si está abierto o cerrado")}
          ${chk("lgSrc", "De dónde salen los precios y su retraso")}`, "titulo fuente situacion")}
          ${card("De la vela", `${chk("lgOhlc", "Apertura, máximo, mínimo y cierre")}
          ${chk("lgChg", "Cambio de la vela")}
          ${chk("lgDay", "Cambio del día")}
          ${chk("lgVol", "Volumen")}
          ${chk("lgNews", "Noticia de esa vela")}`, "valores ohlc")}
          ${card("De los indicadores", `${chk("lgInd", "Nombres")}${chk("lgIp", "Sus números (parámetros)")}${chk("lgIv", "Valores")}`)}
          ${card("Aspecto", chk("lgBg", "Fondo detrás de los datos", range("lgBgOp", 10, 100, " %")))}`,
        operar: `${card("Comprar y vender", `${chk("qoShow", "Botones de comprar y vender")}
          ${chk("quick", "Entrar con un solo toque")}${desc("Sin esto, al pulsar Comprar o Vender ves antes la entrada, el stop y el objetivo sobre el gráfico: los mueves y confirmas. Con esto, entra al momento.")}
          ${desc("Van a la cuenta de práctica. Con tu MT5 conectado (programa 2.2), toca el botón de la cuenta, en la barra de arriba, y elige la tuya: al principio solo en cuentas demo, siempre con stop y respetando tu plan.")}`, "orden operaciones clic confirmar")}
          ${card("En el gráfico", `${chk("showPos", "Posiciones y órdenes")}
          ${chk("execMk", "Flechas donde entraste y saliste")}${desc("Tus operaciones reales del diario y las de práctica de este mercado.")}
          <div class="gx-sind">${chk("execLbl", "Con su precio y resultado")}</div>`, "marcas etiquetas ejecucion")}
          ${card("Sonido y avisos", `${chk("snd", "Sonido al ejecutarse una orden", `<span class="gx-spair">${range("sndVol", 5, 100, " %")}<button type="button" class="gx-btn" data-q="sndtest">Probar</button></span>`)}
          ${chk("onlyRej", "Avisar solo si falla una orden")}${desc("Sin el aviso de «orden ejecutada» u «operación cerrada».")}`, "volumen rechazo")}`,
        plan: (() => { const A = window.TKAPP, W = A && A.winsTxt && A.S ? A.winsTxt(A.S.plan) : "—", has = W && W !== "—", cob0 = /^#/.test(p.cob) ? p.cob : "#2443c7";
          return `${card("Tu horario", `${chk("plOn", "Tu horario en la franja", col("plCol", cob0))}
          ${desc(has ? `Es el horario de tu plan: <b>${esc(W)}</b>. Se cambia en Plan.` : "Aún no has puesto horario en tu plan. Cuando lo pongas en Plan, saldrá aquí.")}
          <div class="gx-sind">${chk("plLbl", "Cuenta atrás")}${desc("Encima de la franja: cuánto queda de tu horario o cuánto falta para que empiece.")}
          ${chk("plOver", "Marcarlo también sobre las velas")}
          ${on("plOver") ? `<div class="gx-sind">${chk("plBg", "Fondo fuera de tu horario", col("plBgCol", CDK() ? "#ffffff" : "#14213a"))}<label class="gx-srow"><span class="gx-sl">Intensidad del fondo</span>${range("plBgOp", 1, 40, " %")}</label>
          ${chk("plLines", "Línea al empezar y al acabar", `<span class="gx-spair">${styleSel("plStyle", "dashed")}</span>`)}</div>` : ""}</div>`, "franja sesion")}
          ${card("Noticias", `${chk("nwOn", "Noticias en el gráfico")}${CFG.nwOn === false ? chk("showNews", "Las fuertes, en el eje de tiempo") : ""}
          <div class="gx-sind">${chk("nwChart", "Sobre las velas")}${chk("nwStrip", "En la franja de abajo")}</div>`)}
          ${card("Qué noticias", `${chk("nwHigh", "Impacto alto", col("nwColH", "#e5484d"))}
          ${chk("nwMed", "Impacto medio", col("nwColM", "#f2994a"))}
          ${chk("nwLow", "Impacto bajo", col("nwColL", "#30a46c"))}
          ${chk("nwMine", "Solo las divisas de este mercado")}${desc("En EURUSD, las de EUR y USD. Si lo quitas, salen las de todas las divisas.")}`, "impacto")}
          ${card("Zona de no operar", `${chk("nwZone", "Marcar la zona de no operar")}
          ${num("nwBefore", "Desde", 0, 240, "min antes")}${num("nwAfter", "Hasta", 0, 240, "min después")}
          <label class="gx-srow"><span class="gx-sl">Intensidad del color</span>${range("nwOp", 4, 50, " %")}</label>
          ${desc("Del color de su impacto, transparente y algo más intenso a la hora de la noticia.")}
          ${chk("nwLine", "Marcar la hora exacta")}${desc("Una línea fina a la hora de la noticia (y un punto en la franja).")}
`)}
          ${card("Avisos", `${sel("newsWarn", [["0", "No"], ["5", "5 minutos antes"], ["15", "15 minutos antes"], ["30", "30 minutos antes"], ["60", "1 hora antes"]], "Avisarme antes de una noticia fuerte")}
          ${desc("El aviso sale aunque estés en otra parte de Tickora.")}`)}
          ${desc("Solo en marcos de menos de un día. Al pasar el cursor por una vela con noticia, la línea de estado dice cuál es, su previsión y el dato anterior.")}`; })(),
        alertas: `${card("Líneas en el gráfico", `${chk("showAlerts", "Mostrar las alertas", col("alertCol", CDK() ? "#5fd4c0" : "#0e8f7e"))}
          ${chk("alertActive", "Solo las activas")}${desc("Si lo quitas, también se ven en gris las que ya saltaron.")}`)}
          ${card("Avisos", `${chk("alertAutoHide", "Que se escondan solos")}${desc("Si lo quitas, el aviso se queda en la pantalla hasta que lo cierres.")}`, "ocultar automaticamente")}`,
        zoom: `${card("Espacio alrededor de las velas", `${num("mTop", "Arriba", 0, 45, "%")}${num("mBot", "Abajo", 0, 45, "%")}${num("mRight", "A la derecha", 0, 100, "velas")}`, "margenes")}
          ${card("Al moverte", `${sel("navBtns", [["hover", "Al pasar el ratón"], ["always", "Siempre"], ["off", "Ocultos"]], "Botones de acercar, alejar y mover")}
          ${chk("zoomOut", "Poder alejar más el gráfico")}
          ${chk("keepLeft", "Al cambiar de marco, mantener el borde izquierdo")}${desc("Si no, se mantiene el centro de lo que estabas viendo.")}`, "navegacion")}
          ${card("En el móvil", `${chk("landFull", "Al girarlo, gráfico a pantalla completa")}${desc("Se esconden los menús de Tickora. Al ponerlo en vertical, todo vuelve a su sitio.")}`, "horizontal")}`
      });
      const norm = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""), T0 = TABS.find(t => t[0] === SETTAB);
      const panel = () => `<button type="button" class="gx-sback" data-sback>${icon("chevL", 17)}<span>Todos los ajustes</span></button><h4 class="gx-sttl">${T0[1]}</h4>${mk()[SETTAB]}<button type="button" class="gx-sreset" data-sreset>Dejar «${T0[1]}» como venía</button>`;
      /* el buscador mira todos los apartados: el nombre del ajuste, el de su tarjeta y los nombres de antes */
      const find = q => {
        const box = document.createElement("div"), W = norm(q).split(/\s+/).filter(Boolean), hit = t => W.every(w => t.includes(w)); let n = 0; const body = mk();
        box.innerHTML = TABS.map(t => `<div class="gx-sres" data-t="${norm(t[1] + " " + t[4])}"><button type="button" class="gx-sgo" data-stab="${t[0]}">${icon(t[3], 15)}<span>${t[1]}</span>${icon("chev", 13)}</button>${body[t[0]]}</div>`).join("");
        box.querySelectorAll(".gx-sprev").forEach(x => x.remove());
        box.querySelectorAll(".gx-sres").forEach(R => { let any = 0; const tab = R.dataset.t;
          R.querySelectorAll(".gx-card").forEach(C => { const head = norm(C.querySelector("h4").textContent + " " + C.dataset.w), all = hit(tab) || hit(head); let k = 0, was = false;
            C.querySelectorAll(".gx-srow,.gx-sdesc,.gx-quick").forEach(r => { if (r.matches(".gx-sdesc")) { if (!all && !was) r.remove(); return; } const own = [...r.querySelectorAll("select")].reduce((a, s) => a + " " + s.textContent, r.textContent); was = all || hit(tab + " " + head + " " + norm(own)); if (!was || r.matches(".gx-chd")) r.remove(); else k++; });
            if (!k) C.remove(); any += k; });
          if (!any) R.remove(); n += any; });
        return n ? box.innerHTML : `<div class="gx-snone"><b>No hay ningún ajuste con «${esc(q)}»</b><span>Prueba con otra palabra: fondo, hora, velas, sonido…</span></div>`;
      };
      openModal(`<div class="gx-dh"><h3>Ajustes del gráfico</h3><button type="button" class="gx-tb gx-ic" data-ok aria-label="Cerrar">${icon("x", 18)}</button></div>
        <label class="gx-search gx-sfind">${icon("search", 16)}<input type="search" data-sfind placeholder="Buscar un ajuste: fondo, hora, cuadrícula…" aria-label="Buscar un ajuste" autocomplete="off" value="${esc(SETQ)}"></label>
        <div class="gx-sset" data-at="${SETQ ? "find" : SETAT}"><nav class="gx-stabs" role="tablist" aria-label="Apartados de los ajustes">${TABS.map(([k, l, d, ic]) => `<button type="button" role="tab" data-stab="${k}" aria-selected="${!SETQ && SETTAB === k}">${icon(ic, 17)}<span>${l}<small>${d}</small></span></button>`).join("")}</nav>
        <div class="gx-set gx-sbody" role="tabpanel">${SETQ ? find(SETQ) : panel()}</div></div>
        <div class="gx-sfoot"><span class="gx-ctplw"><button type="button" class="gx-btn gx-ctplb" data-ctpl aria-haspopup="menu" aria-expanded="false">Plantilla ${icon("chev", 14)}</button>
          <div class="gx-ctplm" role="menu" hidden><button type="button" role="menuitem" data-ctsave>Guardar como…</button><button type="button" role="menuitem" data-q="reset">Aplicar valores predeterminados</button>${tn.length ? `<div class="gx-ctsep"></div>` + tn.slice().sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base", numeric: true })).map(n => `<div class="gx-ctrow"><button type="button" role="menuitem" data-ctuse="${esc(n)}">${esc(n)}</button><button type="button" class="gx-ctx" data-ctdel="${esc(n)}" aria-label="Quitar la plantilla ${esc(n)}" title="Quitar">${icon("x", 13)}</button></div>`).join("") : ""}</div></span><span class="gx-sp"></span><button type="button" class="gx-btn" data-cancel>Cancelar</button><button type="button" class="gx-btn gx-pri" data-ok>Aceptar</button></div>`, () => {
        const sb = DLG.querySelector(".gx-sbody"); if (modalSettings.top != null && again) sb.scrollTop = modalSettings.top;
        sb.addEventListener("scroll", () => { modalSettings.top = sb.scrollTop; });
        const fi = DLG.querySelector("[data-sfind]"), look = () => { SETQ = fi.value.trim(); modalSettings.top = 0; const at = DLG.querySelector(".gx-sset"); at.dataset.at = SETQ ? "find" : SETAT; sb.innerHTML = SETQ ? find(SETQ) : panel(); sb.scrollTop = 0; DLG.querySelectorAll(".gx-stabs [data-stab]").forEach(b => b.setAttribute("aria-selected", String(!SETQ && b.dataset.stab === SETTAB))); };
        DLG.oninput = e => { const t = e.target; if (t === fi) { look(); return; } if (t.type === "range") { const i = t.parentElement.querySelector("i"); if (i) i.textContent = t.value + (["lgBgOp", "sndVol", "plBgOp", "nwOp"].includes(t.dataset.cfg) ? " %" : ""); } };
        DLG.onchange = e => {
          const t = e.target;
          const k = t.dataset.cfg; if (!k) return;
          let v = t.type === "checkbox" ? t.checked : t.value;
          if (t.type === "number" || t.type === "range") { v = parseFloat(v); if (!isFinite(v)) return; v = Math.max(+t.min, Math.min(+t.max, v)); }
          if (k === "axSize" && v === "") v = null;
          if (k === "xH12") v = v === "true";
          if (k === "newsWarn") v = +v || 0;
          if (k === "gridColV" || k === "gridColH") CFG.gridCol = CFG.gridCol || null;
          CFG[k] = v; cfgSave(); restyleAll(); if (k === "mRight") applyRight();
          if (["body", "border", "wick", "up", "down", "bUp", "bDown", "wUp", "wDown", "bgMode", "axBgMode", "lastColMode", "rkMode", "kgMode", "pfMode", "plOver", "nwOn"].includes(k)) modalSettings(true);
        };
        DLG.onclick = e => {
          /* «Plantilla ▾» como en TradingView: guardar como…, aplicar valores predeterminados y tus plantillas (con quitar) */
          const menu = DLG.querySelector(".gx-ctplm"), m = e.target.closest("[data-ctpl],[data-ctsave],[data-ctuse],[data-ctdel]");
          if (m) {
            const T = ls.get("tk-cfgtpl", {});
            if (m.hasAttribute("data-ctpl")) { menu.hidden = !menu.hidden; m.setAttribute("aria-expanded", String(!menu.hidden)); return; }
            if (m.hasAttribute("data-ctsave")) { menu.hidden = true; askName({ title: "Guardar plantilla de ajustes", label: "Nombre de la plantilla", exists: n => !!T[n] }).then(n => { if (n) { const c = JSON.parse(JSON.stringify(CFG)); delete c.t; delete c.indFav; T[n] = c; ls.set("tk-cfgtpl", T); cfgSave(); } modalSettings(true); }); return; }
            if (m.dataset.ctuse != null && T[m.dataset.ctuse]) { const x = T[m.dataset.ctuse], keep = CFG.type, fv = CFG.indFav; Object.keys(CFG).forEach(k => delete CFG[k]); Object.assign(CFG, CFG_DEF, JSON.parse(JSON.stringify(x))); nwMig(CFG, x); if (!CFG.type) CFG.type = keep; if (fv) CFG.indFav = fv; cfgSave(); restyleAll(); applyRight(); modalSettings(true); return; }
            if (m.dataset.ctdel != null) { const n = m.dataset.ctdel; menu.hidden = true; tkConfirm(`¿Quitar la plantilla «${n}»?`, { ok: "Quitar", danger: true }).then(ok => { if (!ok) return; const T2 = ls.get("tk-cfgtpl", {}); delete T2[n]; ls.set("tk-cfgtpl", T2); cfgSave(); modalSettings(true); }); return; }
          }
          if (menu && !menu.hidden && !e.target.closest(".gx-ctplm")) { menu.hidden = true; const b0 = DLG.querySelector("[data-ctpl]"); if (b0) b0.setAttribute("aria-expanded", "false"); }
          const t = e.target.closest("[data-q],[data-ok],[data-cancel],[data-stab],[data-sback],[data-sreset]"); if (!t) return;
          if (t.dataset.stab) { SETQ = ""; modalSettings.top = 0; return modalSettings(true, t.dataset.stab); }
          if (t.hasAttribute("data-sback")) { SETAT = "list"; return modalSettings(true); }
          if (t.hasAttribute("data-sreset")) { sb.querySelectorAll("[data-cfg]").forEach(x => { const k = x.dataset.cfg; if (k in CFG_DEF) CFG[k] = CFG_DEF[k]; else delete CFG[k]; }); if (SETTAB === "fondo") { CFG.gridCol = CFG_DEF.gridCol; CFG.gridStyle = CFG_DEF.gridStyle; } cfgSave(); restyleAll(); applyRight(); return modalSettings(true); } // solo este apartado; «Cancelar» lo deshace
          if (t.hasAttribute("data-ok")) return closeModal();
          if (t.hasAttribute("data-cancel")) { if (SETSNAP) { Object.keys(CFG).forEach(k => delete CFG[k]); Object.assign(CFG, JSON.parse(SETSNAP)); cfgSave(); restyleAll(); applyRight(); } return closeModal(); }
          const q = t.dataset.q;
          if (q === "sndtest") { HK.sound && HK.sound("fill", true); return; }
          if (q === "tickora") Object.assign(CFG, { up: null, down: null, bUp: null, bDown: null, wUp: null, wDown: null, body: true, border: true, wick: true });
          if (q === "clasica") Object.assign(CFG, { up: "#26a69a", down: "#ef5350", bUp: null, bDown: null, wUp: null, wDown: null, body: true, border: true, wick: true });
          if (q === "mono") Object.assign(CFG, { up: CDK() ? "#e9edf6" : "#ffffff", down: CDK() ? "#5e6a85" : "#14213a", bUp: CDK() ? "#e9edf6" : "#14213a", bDown: CDK() ? "#5e6a85" : "#14213a", wUp: CDK() ? "#e9edf6" : "#14213a", wDown: CDK() ? "#5e6a85" : "#14213a", body: true, border: true, wick: true });
          if (q === "hueca") Object.assign(CFG, { body: false, border: true, wick: true });
          if (q === "reset") { const fv = CFG.indFav; Object.keys(CFG).forEach(k => delete CFG[k]); Object.assign(CFG, CFG_DEF); if (fv) CFG.indFav = fv; } // los favoritos de indicadores no son un ajuste del gráfico
          cfgSave(); restyleAll(); applyRight(); modalSettings(true);
        };
      });
    }
    async function shotCopy() {
      try { if (HK.photo) await HK.photo(true); const url = ch.getConvertPictureUrl(true, "png", CFG.bg || pal().card); if (HK.photo) HK.photo(false); const blob = await (await fetch(url)).blob(); await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]); hint("Imagen copiada."); }
      catch (e) { hint("Este navegador no deja copiar imágenes: usa «Descargar la imagen»."); }
      setTimeout(() => hint(""), 2500);
    }
    /* exportar los datos (como «Exportar datos del gráfico» de TradingView): velas cargadas y las líneas de cada indicador */
    function modalCsv() {
      const f = { fmt: ls.get("tk-csvfmt", "es"), time: ls.get("tk-csvtime", "local") }, n = ch.getDataList().length;
      const paint = () => openModal(`<div class="gx-dh"><h3>Exportar los datos del gráfico</h3><button type="button" class="gx-tb gx-ic" data-x aria-label="Cerrar">${icon("x", 18)}</button></div>
        <div class="gx-ot"><div class="gx-og"><label>Formato<select class="gx-in" data-cf="fmt"><option value="es"${f.fmt === "es" ? " selected" : ""}>Excel en español (punto y coma, coma decimal)</option><option value="std"${f.fmt === "std" ? " selected" : ""}>Estándar, como TradingView (coma, punto decimal)</option></select></label>
          <label>Hora<select class="gx-in" data-cf="time"><option value="local"${f.time === "local" ? " selected" : ""}>Fecha y hora local</option><option value="iso"${f.time === "iso" ? " selected" : ""}>ISO (UTC)</option><option value="unix"${f.time === "unix" ? " selected" : ""}>UNIX (segundos)</option></select></label></div>
          <p class="gx-muted" style="margin:0">${esc(st.sym)} · ${esc(TF_SHORT[st.tf] || st.tf)} · ${n.toLocaleString("es-ES")} velas cargadas (si quieres más historial, ve hacia atrás en el gráfico antes de exportar), con apertura, máximo, mínimo, cierre, volumen y las líneas de los indicadores.</p>
          <div class="gx-dact"><button type="button" class="gx-btn" data-x>Cancelar</button><button type="button" class="gx-btn gx-pri" data-csvgo>Exportar</button></div></div>`, () => {
        DLG.onchange = e => { const k = e.target.dataset.cf; if (k) { f[k] = e.target.value; ls.set(k === "fmt" ? "tk-csvfmt" : "tk-csvtime", f[k]); } };
        DLG.onclick = e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.x != null) { closeModal(); return; } if (b.dataset.csvgo != null) { exportCsv(f.fmt, f.time); closeModal(); } }; });
      paint();
    }
    function exportCsv(fmt, timeFmt) {
      const list = ch.getDataList(); if (!list.length) { hint("Aún no hay velas."); setTimeout(() => hint(""), 2000); return; }
      const es = fmt === "es", sep = es ? ";" : ",", clean = v => v == null || !isFinite(v) ? "" : String(+(+v).toPrecision(12)), num = v => es ? clean(v).replace(".", ",") : clean(v);
      const p2 = x => String(x).padStart(2, "0"), when = t => { if (timeFmt === "unix") return String(Math.floor(t / 1000)); if (timeFmt === "iso") return new Date(t).toISOString().replace(".000", ""); const d = new Date(t); return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}${d.getSeconds() ? ":" + p2(d.getSeconds()) : ""}`; };
      const cols = [["time", null], ["open", list.map(b => b.open)], ["high", list.map(b => b.high)], ["low", list.map(b => b.low)], ["close", list.map(b => b.close)]];
      if (list.some(b => +b.volume > 0)) cols.push(["Volume", list.map(b => b.volume)]);
      const objs = (() => { try { return ch.getIndicators() || []; } catch (e) { return []; } })();
      activeInd().forEach(x => {
        if (window.TkInd && TkInd.has(x.n)) { const lab = TkInd.label(x) || x.n; (TkInd.series ? TkInd.series(ch, x) : []).forEach(sr => cols.push([lab + ": " + sr.t, sr.a])); }
        else { const o = objs.find(y => y.name === x.n); if (o && o.result) (o.figures || []).forEach(fg => cols.push([x.n + ": " + String(fg.title || fg.key).replace(/:\s*$/, ""), list.map((_, i) => (o.result[i] || {})[fg.key])])); }
      });
      const q = v => /[",;\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
      const lines = [cols.map(c => q(c[0])).join(sep)];
      for (let i = 0; i < list.length; i++) lines.push(cols.map((c, k) => k === 0 ? q(when(list[i].timestamp)) : num(c[1][i])).join(sep));
      const blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }), a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = `tickora-${st.sym.replace(/[^\w.!-]+/g, "_")}-${TF_SHORT[st.tf] || st.tf}-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      hint(`Exportadas ${list.length.toLocaleString("es-ES")} velas y ${cols.length - 1} columnas.`); setTimeout(() => hint(""), 2500);
    }
    async function shot() {
      try {
        if (HK.photo) await HK.photo(true);
        const url = ch.getConvertPictureUrl(true, "png", CFG.bg || pal().card);
        const a = document.createElement("a"); a.href = url; a.download = `tickora-${st.sym}-${TF_SHORT[st.tf]}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "")}.png`;
        document.body.appendChild(a); a.click(); a.remove();
      } catch (e) { hint("No se pudo guardar la imagen."); setTimeout(() => hint(""), 2500); }
      if (HK.photo) HK.photo(false);
    }

    /* ---------- volver atrás y simuladas ---------- */
    const bar = () => R.all[R.idx];
    function favBt() { const fb = $(".gx-favbar"); if (!fb || ls.get("tk-favpos", null)) return; ["top", "left", "right", "transform"].forEach(k => fb.style.removeProperty(k)); } // la barra ya no tapa nada: la de favoritos se queda en su sitio

    // menú «···» de la barra del backtesting: elegir punto, otra fecha y hacerla pequeña
    const pmOut = e => { if (!e.target.closest(".gx-pmw")) pmenu(false); };
    function pmenu(open) { const m = $(".gx-pmenu"), b = $(".gx-pmore"); if (!m) return; m.hidden = !open; if (b) b.setAttribute("aria-expanded", String(!!open)); if (open) setTimeout(() => document.addEventListener("pointerdown", pmOut, true), 0); else document.removeEventListener("pointerdown", pmOut, true); }
    const fmtWhen = ts => new Date(ts).toLocaleString("es-ES", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    function stats() {
      const n = R.trades.length, tot = R.trades.reduce((a, t) => a + t.r, 0), win = R.trades.filter(t => t.r > 0).length;
      $(".gx-stats").innerHTML = n ? `<span title="Se guardan aparte: nunca cuentan como operaciones reales">Hoy: <b>${n}</b> simulada${n > 1 ? "s" : ""}</span><span>Resultado <b class="gx-hl">${fmtR(tot)}</b></span><span>Acierto <b>${Math.round(win / n * 100)} %</b></span>`
        : "";
      $('[data-act="closesim"]').hidden = !R.pos;
      $$("[data-sim]").forEach(b => { b.disabled = !HK.openSim && !!R.pos; });
      if (R.on && bar()) { const w = fmtWhen(bar().timestamp); { const we = $(".gx-when"); we.textContent = new Date(bar().timestamp).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }); we.title = w; } $(".gx-btbadge span").textContent = w;
        const q = HK.quote ? HK.quote() : null, qs = $(".gx-pqs"), qb = $(".gx-pqb"); if (qs && qb) { qs.textContent = q ? q.sell : "—"; qb.textContent = q ? q.buy : "—"; } } // Vender y Comprar con el precio de esta vela
      favBt();
      HK.stats && HK.stats();
      const rg = $(".gx-range");
      if (rg && R.all.length) { rg.max = R.all.length - 1; rg.value = R.idx; $(".gx-s0").textContent = fmtWhen(R.all[0].timestamp); rg.style.setProperty("--p", ((R.idx - 1) / Math.max(1, R.all.length - 2) * 100).toFixed(1) + "%"); }
    }
    function syncMode() {
      MODE = R.on ? "bt" : "live"; MODES[KEY] = MODE;
      $$("[data-mode]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.mode === MODE)));
      el.querySelector(".gx").classList.toggle("bt", R.on);
      $(".gx-btbadge").hidden = !R.on || R.picking;
      opts.onMode && opts.onMode(MODE);
      HK.onMode && HK.onMode(MODE);
    }
    function enterReplay() {
      if (R.on) return;
      if (NOTIME.includes(CFG.type)) { st.typeBefore = CFG.type; CFG.type = "candle_solid"; ch.setStyles(styles()); applyType(); $(".gx-typeic").innerHTML = icon(typeIcon(CFG.type), 18); setTimeout(() => { hint("Renko, Kagi, punto y figura y ruptura de líneas no tienen tiempo fijo: en backtesting se usan velas."); setTimeout(() => hint(""), 4000); }, 300); }
      if (isTR(st.tf)) { st.tfBefore = st.tf; setTf("1m"); setTimeout(() => { hint("Los ticks y los rangos no tienen hora fija: la práctica va en velas de 1 minuto."); setTimeout(() => hint(""), 4000); }, 300); }
      R.on = true; R.picking = true; R.trades = R.trades || [];
      $(".gx-replay").hidden = false; $(".gx-start").hidden = false; $(".gx-play").hidden = true; $(".gx-stats").innerHTML = "";
      syncMode();
      hint("Toca la vela desde la que quieres practicar, o elige una fecha abajo.");
      setSrc(); setTimeout(() => ch.resize(), 0);
    }
    /* velas alrededor de una fecha, pidiéndolas de golpe a esa fecha (antes se iba hacia atrás página a página desde hoy, y en marcos pequeños tardaba muchísimo) */
    const tfName = k => (TFS.find(t => t[0] === k) || [0, k])[1];
    async function loadWindow(ts) {
      const prov = st.prov, tf = st.tf, ms = TF_MS[tf] || 3e5;
      const r = await prov.bars(st.sym, tf, ts + ms * 700);
      if (prov !== st.prov || tf !== st.tf) return null;
      let list = r.bars.slice();
      if (list.filter(b => b.timestamp <= ts).length < 150 && (r.more || !list.length || list[0].timestamp > ts)) { // un poco más de contexto antes (algunas fuentes dan pocas velas por petición)
        try { const o = await prov.bars(st.sym, tf, list.length ? Math.min(list[0].timestamp, ts + ms) : ts + ms); if (prov !== st.prov || tf !== st.tf) return null; list = o.bars.filter(b => !list.length || b.timestamp < list[0].timestamp).concat(list); } catch (e) { /* seguimos con lo que hay */ }
      }
      return list;
    }
    const moreAfter = list => !!list.length && list[list.length - 1].timestamp < Date.now() - (TF_MS[st.tf] || 3e5) * 3 && !(R.end && list[list.length - 1].timestamp + (TF_MS[st.tf] || 3e5) * 2 > R.end);
    async function startAt(ts) {
      const tok = ++R.tok, ms = TF_MS[st.tf] || 3e5;
      let list = ch.getDataList().slice();
      if (st.prov && (!list.length || ts < list[0].timestamp + ms * 150)) {
        msg("Cargando velas de esa fecha…");
        try { const w = await loadWindow(ts); if (tok !== R.tok) return; if (w && w.length && (!list.length || w[0].timestamp < list[0].timestamp)) list = w; } catch (e) { /* seguimos con lo que hay */ }
        msg("");
      }
      if (!list.length) { hint("No se pudieron cargar las velas. Prueba otra vez en un momento."); setTimeout(() => hint(""), 3500); return; }
      if (ts < list[0].timestamp) hint("No hay velas tan antiguas en este marco: empiezo en la más antigua que hay. Prueba un marco mayor para ir más atrás.");
      let idx = list.findIndex(b => b.timestamp > ts) - 1;
      if (idx < 0) idx = ts < list[0].timestamp ? Math.min(60, list.length - 2) : list.length - 1;
      R.more = moreAfter(list); R.fails = 0;
      begin(list, idx);
    }
    /* cambiar de marco en mitad del backtesting: se queda en el mismo momento, sin ver el futuro */
    function tfUI(k) { st.tf = k; CUR_TF = k; ls.set(TFK, k); applyTfVis(); opts.onTf && opts.onTf(k); $(".gx-tfname").textContent = TF_SHORT[k]; renderTfq(); st.prov = pickProv(); setSrc(); ch.setDataLoader(replayLoader); ch.setPeriod(TFS.find(x => x[0] === k)[2]); }
    async function replayTf(k) {
      const old = st.tf, oldMs = TF_MS[old] || 3e5, now = R.at || (R.clock && R.clockIdx === R.idx ? R.clock : bar().timestamp + oldMs), hadPos = !!R.pos, tok = ++R.tok;
      if (R.all.length) R.snap = { tf: old, all: R.all, idx: R.idx, more: R.more }; // para volver tal cual si no llegan las velas
      R.at = now; // el momento del backtesting, por si cambias otra vez de marco mientras carga
      pause(); if (R.cut) cutMode(false);
      if (R.pos) { ch.removeOverlay({ id: R.pos.id }); R.pos = null; }
      R.all = []; R.idx = 0; R.more = false; R.fetching = false; R.fails = 0;
      HK.onReset && HK.onReset("tf");
      tfUI(k);
      msg(`Cargando velas de ${tfName(k)}…`);
      let w = null; try { w = await loadWindow(now - (TF_MS[k] || 3e5)); } catch (e) { w = null; }
      if (tok !== R.tok) return;
      msg("");
      const ms = TF_MS[k] || 3e5;
      let idx = -1; if (w) for (let i = w.length - 1; i >= 0; i--) if (w[i].timestamp + ms <= now) { idx = i; break; }
      if (!w || !w.length || idx < 1) {
        const sn = R.snap; R.snap = null;
        if (sn) { tfUI(sn.tf); R.more = sn.more; begin(sn.all, sn.idx); R.clock = now; R.clockIdx = R.idx; }
        hint(sn ? `No se pudieron cargar velas de ${tfName(k)} de esta fecha. Sigues en ${tfName(sn.tf)}; prueba otra vez en unos segundos.` : "No se pudieron cargar las velas. Prueba otra vez en un momento."); setTimeout(() => hint(""), 6000);
        return;
      }
      R.snap = null; R.more = moreAfter(w);
      begin(w, idx); R.clock = now; R.clockIdx = R.idx; // si vuelves al marco pequeño sin avanzar, sigues en el mismo minuto
      if (hadPos) { hint("La simulada abierta se ha cerrado al cambiar de marco."); setTimeout(() => hint(""), 3000); }
    }
    /* más velas hacia delante, poco a poco, mientras avanzas */
    async function ahead() {
      if (R.fetching || !R.more || !R.all.length || !st.prov) return;
      R.fetching = true; const tok = R.tok, prov = st.prov, tf = st.tf, ms = TF_MS[tf] || 3e5, last = R.all[R.all.length - 1].timestamp;
      try {
        let to = last, add = [];
        for (let g = 0; g < 8 && !add.length && to < Date.now() && !(R.end && to > R.end); g++) { // salta fines de semana y festivos
          to += ms * 900;
          const r = await prov.bars(st.sym, tf, to); if (tok !== R.tok || prov !== st.prov) return;
          add = r.bars.filter(b => b.timestamp > last && (!R.end || b.timestamp <= R.end));
        }
        if (add.length) R.all = R.all.concat(add);
        R.more = !!add.length && moreAfter(R.all); R.fails = 0;
      } catch (e) { if (tok === R.tok && ++R.fails >= 3) R.more = false; }
      finally { if (tok === R.tok) { R.fetching = false; stats(); } }
    }
    function begin(list, idx) {
      if (R.end) { const k = list.findIndex(b => b.timestamp > R.end); if (k > 0) list = list.slice(0, k); } // la sesión no deja ver más allá de su fecha final
      R.all = list; R.idx = Math.max(1, Math.min(idx, list.length - 2)); R.picking = false; R.at = null;
      if (!/No hay velas tan antiguas/.test($(".gx-hint").textContent)) hint("");
      $(".gx-start").hidden = true; $(".gx-play").hidden = false;
      ch.setDataLoader(replayLoader); ch.resetData(); syncMode();
      stats(); renderTfq(); const h0 = $(".gx-hint").textContent; setTimeout(() => { if ($(".gx-hint").textContent === h0) hint(""); }, 4000); // no borra un aviso nuevo
    }
    /* el gráfico se queda quieto en la pantalla al ir hacia atrás: las velas se borran por la derecha y queda el hueco
       (como en TradingView). Al avanzar, las nuevas van llenando ese hueco y, cuando llegan al margen derecho de siempre,
       el gráfico corre con ellas. Si te habías ido a mirar velas antiguas, tampoco se mueve. */
    const iniOff = () => { try { const S0 = ch.getChartStore(); return S0.getInitialOffsetRightDistance ? S0.getInitialOffsetRightDistance() : null; } catch (e) { return null; } };
    function viewKeep(fn) {
      const i0 = R.idx, ref = R.all[1] && R.all[1].timestamp;
      const xAt = t => { try { const q = ch.convertToPixel({ timestamp: t, value: 1 }, { paneId: "candle_pane" }); return q && isFinite(q.x) ? q.x : null; } catch (e) { return null; } };
      const x0 = ref != null && R.on && !R.picking ? xAt(ref) : null, lx0 = x0 != null && R.all[i0] ? xAt(R.all[i0].timestamp) : null;
      const out = fn();
      if (x0 == null || !R.on || R.idx === i0) return out;
      const x1 = xAt(ref); if (x1 == null) return out;
      let dx = x0 - x1;
      if (R.idx > i0 && lx0 != null && R.all[R.idx]) {
        const lx1 = xAt(R.all[R.idx].timestamp), w = ((ch.getSize && ch.getSize("candle_pane", "main")) || {}).width || box.clientWidth || 800, maxX = w - (iniOff() || 80); // el margen derecho de siempre (no el de ahora, que cambia al desplazar)
        if (lx1 != null && lx0 <= maxX + 1 && lx1 + dx > maxX) dx -= lx1 + dx - maxX;
      }
      if (Math.abs(dx) >= 0.5) { try { ch.scrollByDistance(dx, 0); } catch (e) { /* sin mover */ } }
      return out;
    }
    const step = () => viewKeep(step0), back = () => viewKeep(back0), jumpTo = i => viewKeep(() => jumpTo0(i)), cutAt = ts => viewKeep(() => cutAt0(ts));
    function step0() {
      if (R.cut) cutMode(false);
      if (R.idx >= R.all.length - 1) {
        if (R.more) { ahead(); hint("Cargando más velas…"); setTimeout(() => { if (/Cargando más velas/.test($(".gx-hint").textContent)) hint(""); }, 1500); return true; }
        pause(); hint("Has llegado al presente."); setTimeout(() => hint(""), 2500); return false;
      }
      if (R.end && bar() && bar().timestamp >= R.end) { pause(); hint("Has llegado al final del periodo de esta sesión."); setTimeout(() => hint(""), 3500); opts.onSessionEnd && opts.onSessionEnd(); return false; }
      R.idx++; const b = bar(); feedReplay(b); if (HK.onBar) HK.onBar(b, "replay"); else checkSim(b); stats(); opts.onReplay && opts.onReplay(b.timestamp);
      if (R.more && R.all.length - 1 - R.idx < 150) ahead();
      return true;
    }
    function back0() {
      if (R.cut) cutMode(false);
      if (R.idx <= 1) return; pause(); R.idx--; HK.onBack && HK.onBack(R.idx);
      if (R.pos && R.idx < R.pos.entryIdx) { ch.removeOverlay({ id: R.pos.id }); R.pos = null; hint("Simulada anulada: has vuelto a antes de la entrada."); setTimeout(() => hint(""), 2500); }
      ch.resetData(); stats();
    }
    const PLAY_I = '<svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M6 3.8v12.4L16.5 10z"/></svg>', PAUSE_I = '<svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5.5 4h3v12h-3zM11.5 4h3v12h-3z"/></svg>';
    function play() { if (R.timer) { pause(); return; } $('[data-act="play"]').innerHTML = PAUSE_I; $('[data-act="play"]').setAttribute("aria-label", "Pausa"); R.timer = setInterval(() => { if (!step()) pause(); }, 1000 / R.speed); }
    function pause() { if (R.timer) clearInterval(R.timer); R.timer = null; const b = $('[data-act="play"]'); if (b) { b.innerHTML = PLAY_I; b.setAttribute("aria-label", "Reproducir"); } }
    function exitReplay() {
      R.tok++; R.more = false; R.fetching = false; R.at = null; msg("");
      pause(); if (R.cut) { R.cut = false; ch.removeOverlay({ id: "tkfog" }); el.querySelector(".gx").classList.remove("cut"); $('[data-act="cut"]').setAttribute("aria-pressed", "false"); } if (R.pos) { ch.removeOverlay({ id: R.pos.id }); R.pos = null; }
      ch.removeOverlay({ groupId: "sim" });
      R.on = false; R.picking = false; hint(""); HK.onReset && HK.onReset("exit");
      if (st.typeBefore) { CFG.type = st.typeBefore; st.typeBefore = null; ch.setStyles(styles()); applyType(); $(".gx-typeic").innerHTML = icon(typeIcon(CFG.type), 18); }
      $(".gx-replay").hidden = true; syncMode(); renderTfq(); favBt();
      ch.setDataLoader(live); ch.resetData(); setSrc(); setTimeout(() => ch.resize(), 0);
      if (st.tfBefore) { const k = st.tfBefore; st.tfBefore = null; setTimeout(() => setTf(k), 0); }
    }
    const fullLoader = { getBars: ({ type, callback }) => { if (type === "init") callback(R.all.slice(), { backward: false, forward: false }); else callback([], false); }, subscribeBar: () => {}, unsubscribeBar: () => {} };
    function cutMode(on) {
      if (!R.on || R.picking || !R.all.length) return;
      pause(); R.cut = on;
      $('[data-act="cut"]').setAttribute("aria-pressed", String(on)); el.querySelector(".gx").classList.toggle("cut", on);
      ch.removeOverlay({ id: "tkfog" });
      if (on) {
        ch.setDataLoader(fullLoader); ch.resetData();
        setTimeout(() => {
          try { const bs = ch.getBarSpace(), sp = (bs && (bs.bar || bs)) || 8, w = box.clientWidth || 800, ahead = Math.max(5, Math.floor(w / sp * 0.35)); ch.scrollToDataIndex(Math.min(R.all.length - 1, R.idx + ahead), 0); } catch (e) { /* sin desplazar */ }
          try { ch.createOverlay({ id: "tkfog", name: "tkFog", groupId: "fog", lock: true, points: [{ timestamp: bar().timestamp, value: bar().close }] }); } catch (e) { /* sin niebla */ }
        }, 60);
        hint("Toca la vela desde la que quieres seguir: a la izquierda vuelves atrás, en la zona oculta avanzas. Esc para cancelar.");
      } else { ch.setDataLoader(replayLoader); ch.resetData(); hint(""); stats(); }
    }
    function cutAt0(ts) {
      const i = R.all.findIndex(b => b.timestamp === ts); if (i < 1) return;
      ch.removeOverlay({ id: "tkfog" }); R.cut = false; $('[data-act="cut"]').setAttribute("aria-pressed", "false"); el.querySelector(".gx").classList.remove("cut");
      ch.setDataLoader(replayLoader);
      const old = R.idx; R.idx = old; jumpTo0(i); if (i === old) { ch.resetData(); stats(); }
      hint(""); 
    }
    function jumpTo0(i) {
      if (!R.all.length) return;
      if (R.cut) { R.cut = false; ch.removeOverlay({ id: "tkfog" }); el.querySelector(".gx").classList.remove("cut"); $('[data-act="cut"]').setAttribute("aria-pressed", "false"); ch.setDataLoader(replayLoader); }
      i = Math.max(1, Math.min(i, R.all.length - 1)); if (i === R.idx) return; pause();
      if (R.more && R.all.length - 1 - i < 150) ahead();
      if (i > R.idx) { for (let k = R.idx + 1; k <= i; k++) { R.idx = k; if (HK.onBar) HK.onBar(R.all[k], "replay", true); else checkSim(R.all[k]); } }
      else { R.idx = i; if (R.pos && R.idx < R.pos.entryIdx) { ch.removeOverlay({ id: R.pos.id }); R.pos = null; hint("Simulada anulada: has vuelto a antes de la entrada."); setTimeout(() => hint(""), 2500); } }
      ch.resetData(); stats();
    }
    function tfReady() { const l = ch.getDataList(); if (l.length < 3) return false; let m = Infinity; for (let i = Math.max(1, l.length - 20); i < l.length; i++) m = Math.min(m, l[i].timestamp - l[i - 1].timestamp); return m === TF_MS[st.tf]; }
    async function whenLoaded(fn) { await new Promise(r => setTimeout(r, 200)); for (let i = 0; i < 50; i++) { if (tfReady()) return fn(); await new Promise(r => setTimeout(r, 150)); } if (ch.getDataList().length) fn(); }
    function atr(i) { const n = 14; let a = null; for (let k = Math.max(1, i - 100); k <= i; k++) { const c = R.all[k], pc = R.all[k - 1].close; const tr = Math.max(c.high - c.low, Math.abs(c.high - pc), Math.abs(c.low - pc)); a = a == null ? tr : (a * (n - 1) + tr) / n; } return a; }
    function openSim(side) {
      if (R.pos || !bar()) return;
      const b = bar(), dg = digits(), rd = v => +v.toFixed(dg), e = rd(b.close), d = (atr(R.idx) || e * 0.002) * 1.5;
      const s = rd(side === "buy" ? e - d : e + d), t = rd(side === "buy" ? e + 2 * d : e - 2 * d), tw = TF_MS[st.tf] * 24;
      const id = ch.createOverlay({
        name: "tkPos", groupId: "sim", extendData: { side, sim: true }, points: [{ timestamp: b.timestamp, value: e }, { timestamp: b.timestamp + tw, value: s }, { timestamp: b.timestamp + tw, value: t }],
        onPressedMoveEnd: ev => {
          const p = R.pos; if (!p || ev.overlay.id !== p.id) return;
          const pts = ev.overlay.points, ns = pts[1].value, nt = pts[2] ? pts[2].value : null;
          const okS = side === "buy" ? ns < bar().close : ns > bar().close, okT = nt == null || (side === "buy" ? nt > p.entry : nt < p.entry);
          if (okS) p.stop = rd(ns); if (okT && nt != null) p.tp = rd(nt);
          ch.overrideOverlay({ id: p.id, points: [{ timestamp: p.entryTime, value: p.entry }, { timestamp: pts[1].timestamp, value: p.stop }, { timestamp: pts[1].timestamp, value: p.tp }] });
        }
      });
      R.pos = { id, side, entry: e, stop: s, tp: t, risk: Math.abs(e - s), entryIdx: R.idx, entryTime: b.timestamp };
      stats();
    }
    function checkSim(b) {
      const p = R.pos; if (!p) return;
      const hitS = p.side === "buy" ? b.low <= p.stop : b.high >= p.stop;
      const hitT = p.tp != null && (p.side === "buy" ? b.high >= p.tp : b.low <= p.tp);
      if (hitS) closeSim(p.stop, b); else if (hitT) closeSim(p.tp, b);
    }
    function closeSim(price, b) {
      const p = R.pos; if (!p) return;
      const r = Math.round(((price - p.entry) / p.risk * (p.side === "buy" ? 1 : -1)) * 100) / 100;
      ch.overrideOverlay({ id: p.id, extendData: { side: p.side, sim: true, result: r }, lock: true, points: [{ timestamp: p.entryTime, value: p.entry }, { timestamp: b.timestamp, value: p.stop }, { timestamp: b.timestamp, value: p.tp }] });
      const rec = { id: "sim:" + p.entryTime + ":" + Math.random().toString(36).slice(2, 8), symbol: st.sym, tf: st.tf, side: p.side, entry_time: new Date(p.entryTime).toISOString(), entry: p.entry, stop: p.stop, tp: p.tp, exit_time: new Date(b.timestamp).toISOString(), exit: price, r };
      R.trades.push(rec); R.pos = null;
      opts.saveSim && opts.saveSim(rec);
      hint("Simulada cerrada: " + fmtR(r)); setTimeout(() => hint(""), 2500);
      stats();
    }

    /* ---------- eventos ---------- */
    /* clic derecho en un grupo de la barra lateral: abre su lista de herramientas (como la flechita) */
    el.addEventListener("contextmenu", e => {
      const g = e.target.closest(".gx-tools [data-grp]"); if (!g) return;
      e.preventDefault();
      const gid = g.dataset.grp, main = g.querySelector(".gx-tool"); if (!main) return;
      if (!POP.hidden && POP.dataset.grp === gid) { closePop(); return; }
      if (main.dataset.tool === "tkEmoji") menuEmoji(main);
      else if (g.querySelector("[data-more]")) menuGroup(main, gid);
      POP.dataset.grp = gid;
    });
    /* con el dedo, la flechita de cada grupo (14 px en una esquina) casi no se acierta: tocar el grupo abre su lista,
       como en TradingView en el móvil (con el ratón sigue igual: clic elige, la flechita abre la lista) */
    const pickBar = kb => { if (R.cut) { cutAt(kb.timestamp); return; } if (R.picking) { const list = ch.getDataList(); const i = list.findIndex(b => b.timestamp === kb.timestamp); if (i > 0) begin(list.slice(), i); } };
    /* con el dedo, la librería se queda el toque y el navegador no manda «click» sobre las velas: para elegir la vela del
       backtesting se mira el propio toque (corto, con un dedo y casi sin moverse; si no, es para desplazar el gráfico) */
    { let tc = null;
      el.addEventListener("touchstart", e => { const p = e.touches[0]; tc = e.touches.length === 1 && R.on && (R.cut || R.picking) && e.target.closest(".gx-chart") && !e.target.closest("button,input,select,label") ? { x: p.clientX, y: p.clientY, t: Date.now() } : null; }, { capture: true, passive: true });
      el.addEventListener("touchend", e => {
        const s = tc, p = e.changedTouches[0]; tc = null;
        if (!s || !p || !POP.hidden || !MOD.hidden || Math.hypot(p.clientX - s.x, p.clientY - s.y) > 12 || Date.now() - s.t > 700) return;
        const b = box.getBoundingClientRect(), kb = barAtPx(p.clientX - b.left, p.clientY - b.top); if (!kb) return;
        if (e.cancelable) e.preventDefault(); // que no llegue además un «click» y elija dos veces
        pickBar(kb);
      }, { capture: true, passive: false }); }
    let lastPT = "mouse"; el.addEventListener("pointerdown", e => { lastPT = e.pointerType || "mouse"; }, true);
    el.addEventListener("click", e => {
      if (!e.target.isConnected) return; // el menú se volvió a pintar con este clic
      const tg = lastPT === "touch" && e.target.closest ? e.target.closest(".gx-tools [data-grp] > .gx-tool") : null;
      if (tg) { const gid = tg.closest("[data-grp]").dataset.grp; if (el.querySelector(`[data-more="${gid}"]`)) { const was = !POP.hidden && POP.dataset.grp === gid; closePop(); if (!was) { if (tg.dataset.tool === "tkEmoji") menuEmoji(tg); else menuGroup(tg, gid); POP.dataset.grp = gid; } return; } }
      if (!POP.hidden && !e.target.closest(".gx-pop,[data-menu],[data-more]")) closePop();
      if (e.target === MOD) { closeModal(); return; }
      const t = e.target.closest("button,input,select,label");
      if (!t) {
        const kb = (R.on && (R.cut || R.picking) && e.target.closest(".gx-chart")) ? crossBar() : null;
        if (kb) pickBar(kb);
        return;
      }
      if (t.closest(".gx-dlg") || t.closest(".gx-pop")) { if (t.dataset.sym) { closeModal(); opts.onSymbol ? opts.onSymbol(t.dataset.sym) : inst.setSymbol(t.dataset.sym); } else if (t.hasAttribute("data-close")) closeModal(); return; }
      if (t.dataset.menu === "tf") { POP.hidden ? menuTf(t) : closePop(); return; }
      if (t.dataset.menu === "indtpl") { POP.hidden ? menuIndTpl(t) : closePop(); return; }
      if (t.dataset.menu === "more") { POP.hidden ? menuMore(t) : closePop(); return; }
      if (t.dataset.tfq) { setTf(t.dataset.tfq); return; }
      if (t.dataset.menu === "type") { POP.hidden ? menuType(t) : closePop(); return; }
      if (t.dataset.more) { menuGroup(t, t.dataset.more); return; }
      if (t.dataset.tool === "tkEmoji") { menuEmoji(t); return; }
      if (t.dataset.tool) { const g = t.closest("[data-grp]"); if (g && st.tool === t.dataset.tool && t.dataset.tool !== "cursor" && el.querySelector(`[data-more="${g.dataset.grp}"]`)) { menuGroup(t, g.dataset.grp); return; } setTool(t.dataset.tool); return; }
      if (t.dataset.color) { patchSel({ color: t.dataset.color }); return; }
      if (t.dataset.fa === "del") { removeSel(); return; }
      if (t.dataset.fa === "txt") { menuText(t); return; }
      if (t.dataset.fa === "tpl") { menuTpl(t); return; }
      if (t.dataset.fa === "tfs") { const id = st.sel; if (!id) return; const cur = (st.tfsById || {})[id] || [];
        openPop(t, `<div class="gx-mh">Se ve en estos marcos</div><div class="gx-tfs">${TFS.map(([k]) => `<label class="gx-chk"><input type="checkbox" data-tfv="${k}" ${cur.includes(k) ? "checked" : ""}> ${TF_SHORT[k]}</label>`).join("")}</div><div class="gx-muted" style="padding:6px 10px 4px;font-size:12px">Sin marcar ninguno: se ve en todos.</div>`);
        POP.onchange = e => { const k = e.target.dataset.tfv; if (!k) return; st.tfsById = st.tfsById || {}; const s2 = new Set(st.tfsById[id] || []); e.target.checked ? s2.add(k) : s2.delete(k); if (s2.size) st.tfsById[id] = Array.from(s2); else delete st.tfsById[id]; ch.overrideOverlay({ id, visible: !st.hidden && tfOk(st.tfsById[id]) }); save(); };
        return; }
      if (t.dataset.fa === "dup") { dupSel(); return; }
      if (t.dataset.fa === "lock") { const o = st.sel && getOv(st.sel); if (o) { ch.overrideOverlay({ id: o.id, lock: !o.lock }); t.setAttribute("aria-pressed", String(!o.lock)); save(); } return; }
      if (t.dataset.back) { startAt(Date.now() - (+t.dataset.back) * 864e5); return; }
      if (t.dataset.sim) { if (HK.openSim) HK.openSim(t.dataset.sim); else openSim(t.dataset.sim); return; }
      const a = t.dataset.act;
      if (a === "symbol") { openSearch(); return; }
      if (a === "ind") { modalInd(); return; }
      if (a === "settings") { modalSettings(); return; }
      if (a === "shot") { openPop(t, [["png", "Descargar la imagen", "camera"], ["copy", "Copiar la imagen", "copyI"], ["csv", "Exportar los datos (CSV)…", "downloadI"]].map(([k, l, i]) => `<button type="button" class="gx-mi" data-pick="${k}">${icon(i, 18)}<span>${l}</span></button>`).join(""),
          k => { closePop(); if (k === "png") shot(); else if (k === "copy") shotCopy(); else modalCsv(); }); return; } // como TradingView: imagen o datos
      if (a === "undo") { undo(); return; }
      if (a === "redo") { redo(); return; }
      if (t.dataset.mode) { if (R.on) exitReplay(); else enterReplay(); return; }
      if (a === "operar") { if (me.X && me.X.bpToggle) me.X.bpToggle(); return; }
      if (a === "qsearch") { modalQuick(); return; }
      if (a === "full") { toggleFull(); return; }
      if (a === "magnet") { st.magnet = !st.magnet ? "weak" : st.magnet === "weak" || st.magnet === true ? "strong" : false; ls.set("tk-magnet", st.magnet); t.setAttribute("aria-pressed", String(!!st.magnet)); t.dataset.strong = String(st.magnet === "strong"); t.title = magTitle(); hint(magTitle()); setTimeout(() => hint(""), 1800); ch.getOverlays({ groupId: "draw" }).forEach(o => ch.overrideOverlay({ id: o.id, mode: magMode() })); return; }
      if (a === "stay") { st.stay = !st.stay; ls.set("tk-stay", st.stay); t.setAttribute("aria-pressed", String(st.stay)); hint(st.stay ? "Seguir dibujando: activado" : "Seguir dibujando: desactivado"); setTimeout(() => hint(""), 1500); return; }
      if (a === "ruler") { setTool(st.tool === "tkMeasure" ? "__base" : "tkMeasure"); return; }
      if (a === "zoom") { try { ch.zoomAtCoordinate(e.shiftKey ? 0.75 : 1.35, undefined, 160); } catch (x) { /* sin zoom */ } return; }
      if (a === "tree") { modalTree(); return; }
      if (a === "keys") { modalKeys(); return; }
      if (a === "hidetools" || a === "showtools") { const h = a === "hidetools"; ls.set("tk-notools", h); el.querySelector(".gx").classList.toggle("notools", h); setTimeout(() => ch.resize(), 30); return; }
      if (a === "favbar") { st.favShow = !st.favShow; ls.set("tk-favshow", st.favShow); renderFav(); if (st.favShow && !st.fav.length) { hint("Marca herramientas con la estrella en sus menús para verlas aquí."); setTimeout(() => hint(""), 3000); } return; }
      if (a === "lockall") { st.locked = !st.locked; t.setAttribute("aria-pressed", String(st.locked)); ch.getOverlays({ groupId: "draw" }).forEach(o => ch.overrideOverlay({ id: o.id, lock: st.locked })); return; }
      if (a === "hide") { st.hidden = !st.hidden; t.setAttribute("aria-pressed", String(st.hidden)); ch.getOverlays({ groupId: "draw" }).forEach(o => ch.overrideOverlay({ id: o.id, visible: !st.hidden })); return; }
      if (a === "clear") { if (ch.getOverlays({ groupId: "draw" }).length) tkConfirm("¿Borrar todos los dibujos de " + st.sym + "? Puedes deshacerlo con la flecha de deshacer.", { ok: "Borrar", danger: true }).then(ok => { if (ok) { ch.removeOverlay({ groupId: "draw" }); F.hidden = true; queueSave(); } }); return; }
      if (a === "exit") { exitReplay(); return; }
      if (a === "restart") { pmenu(false); }
      if (a === "restart") { pause(); if (R.pos) { ch.removeOverlay({ id: R.pos.id }); R.pos = null; } HK.onReset && HK.onReset("restart"); R.picking = true; $(".gx-start").hidden = false; $(".gx-play").hidden = true; ch.setDataLoader(live); ch.resetData(); hint("Toca otra vela o elige una fecha."); return; }
      if (a === "pmore") { const m = $(".gx-pmenu"), open = m.hidden; pmenu(open); return; }
      if (a === "play") { play(); return; }
      if (a === "next") { pause(); step(); return; }
      if (a === "prev") { back(); return; }
      if (a === "cut") { pmenu(false); cutMode(!R.cut); return; }
      if (a === "back10") { if (R.cut) cutMode(false); jumpTo(R.idx - 10); return; }
      if (a === "fwd10") { jumpTo(R.idx + 10); return; }
      if (a === "closesim") { if (HK.closeAll) HK.closeAll(); else if (R.pos) closeSim(bar().close, bar()); return; }
      if (a === "godate") { const v = $(".gx-date input").value; if (v) startAt(new Date(v).getTime()); return; }
    });
    el.addEventListener("input", e => { const f = e.target.dataset.f; if (f === "text") { patchSel({ text: e.target.value }); fitTa(e.target); const other = [...el.querySelectorAll('[data-f="text"]')].find(x => x !== e.target); if (other) { other.value = e.target.value; fitTa(other); } } if (e.target.classList.contains("gx-range")) jumpTo(+e.target.value); });
    el.addEventListener("change", e => {
      const t = e.target, f = t.dataset.f;
      if (f === "color") patchSel({ color: t.value });
      if (f === "width") patchSel({ width: +t.value });
      if (f === "dash") patchSel({ dash: t.value });
      if (f === "size") { patchSel({ size: +t.value }); el.querySelectorAll('[data-f="size"]').forEach(x => { if (x !== t) { if (![...x.options].some(q => q.value === t.value)) x.add(new Option(t.value, t.value)); x.value = t.value; } }); }
      if (f === "tcolor") patchSel({ tcolor: t.value });
      if (f === "fill") patchSel({ fill: t.checked });
      if (t.dataset.act === "speed") { R.speed = +t.value; ls.set("tk-speed", R.speed); if (R.timer) { pause(); play(); } }
    });
    /* pantalla completa de verdad (como Mayús + F en TradingView): solo el gráfico y sus opciones, sin el menú de Tickora
       ni las barras del navegador. Si el navegador no deja (iPhone), ocupa toda la ventana. */
    function setFull(on) {
      const card = el.closest(".tvcard") || el;
      card.classList.toggle("full", on); document.body.classList.toggle("tk-fullchart", on); document.body.style.overflow = on ? "hidden" : "";
      $$('[data-act="full"]').forEach(b => { b.title = on ? "Salir de pantalla completa (Mayús + F o Esc)" : "Pantalla completa (Mayús + F)"; b.setAttribute("aria-label", on ? "Salir de pantalla completa" : "Pantalla completa"); b.setAttribute("aria-pressed", String(on)); });
      setTimeout(() => { ALL.forEach(x => { try { x.ch.resize(); } catch (e) { /* nada */ } }); }, 60);
    }
    function toggleFull() {
      const fb = document.getElementById("fullBtn"); if (fb && fb.closest(".tvcard") === el.closest(".tvcard")) { fb.click(); return; } // el botón de la página lleva la cuenta
      const card = el.closest(".tvcard") || el, on = !card.classList.contains("full"), d = document, de = d.documentElement;
      setFull(on);
      try {
        if (on && de.requestFullscreen && !d.fullscreenElement) de.requestFullscreen({ navigationUI: "hide" }).catch(() => { /* sin permiso: queda en toda la ventana */ });
        else if (!on && d.fullscreenElement && d.exitFullscreen) d.exitFullscreen().catch(() => { /* nada */ });
      } catch (e) { /* navegador sin pantalla completa */ }
    }
    const onFs = () => { const card = el.closest(".tvcard") || el; if (!document.fullscreenElement && card.classList.contains("full")) setFull(false); };
    document.addEventListener("fullscreenchange", onFs);
    const onKey = e => {
      if (!document.body.contains(el) || (me && inst !== me)) return;
      const typing = (e.target.matches && e.target.matches("input,textarea,select")) || e.target.isContentEditable;
      if (window.TkMarkets && TkMarkets.isOpen) return;
      if (!typing && !(R.on && !R.picking && (e.key === " " || e.key === "c" || e.key === "C")) && tfKey(e)) { e.preventDefault(); return; }
      if (!typing && e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey && e.code === "KeyF" && MOD.hidden && POP.hidden && !(window.TkMarkets && TkMarkets.isOpen)) { e.preventDefault(); toggleFull(); return; }
      /* como en las plataformas profesionales: empezar a escribir una letra encima del gráfico abre el buscador de mercados */
      if (!typing && MOD.hidden && POP.hidden && !FR && /^[a-zA-Z]$/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey && !(R.on && !R.picking && (e.key === "c" || e.key === "C"))) { e.preventDefault(); openSearch(e.key.toUpperCase()); return; }
      if (FR && (e.key === "Enter" || e.key === "Escape")) { e.preventDefault(); endFree(e.key === "Enter"); return; }
      if (e.key === "Escape") {
        if (!MOD.hidden) closeModal(); else if (!POP.hidden) closePop(); else if (R.cut) cutMode(false);
        else if (!CURSORS.includes(st.tool) || st.tool === "eraser") setTool("__base");
        else if (st.sel) { hideFloat(); }
        return;
      }
      if (typing) return;
      if (e.altKey && !e.metaKey && !e.ctrlKey && MOD.hidden) {
        const c = e.code;
        if (c === "KeyT") { e.preventDefault(); setTool("segment"); return; }
        if (c === "KeyF") { e.preventDefault(); setTool("fibonacciLine"); return; }
        if (c === "KeyJ") { e.preventDefault(); setTool("horizontalRayLine"); return; }
        if (c === "KeyH" || c === "KeyV") { e.preventDefault(); quickLine(c === "KeyH" ? "horizontalStraightLine" : "verticalStraightLine"); return; }
        if (c === "KeyR") { e.preventDefault(); try { ch.scrollToRealTime(200); } catch (x) { /* nada */ } return; }
      }
      if (e.key === "?" && MOD.hidden) { e.preventDefault(); modalKeys(); return; }
      if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K") && MOD.hidden) { e.preventDefault(); modalQuick(); return; }
      if (R.on && !R.picking && MOD.hidden) {
        if (e.key === "ArrowRight") { e.preventDefault(); e.shiftKey ? jumpTo(R.idx + 10) : (pause(), step()); return; }
        if (e.key === "ArrowLeft") { e.preventDefault(); e.shiftKey ? jumpTo(R.idx - 10) : back(); return; }
        if (e.key === " " && !(e.target.closest && e.target.closest("button"))) { e.preventDefault(); play(); return; }
        if ((e.key === "c" || e.key === "C") && !e.metaKey && !e.ctrlKey) { e.preventDefault(); cutMode(!R.cut); return; }
      }
      const mod = e.metaKey || e.ctrlKey;
      if (st.sel && !mod && /^Arrow(Left|Right|Up|Down)$/.test(e.key) && MOD.hidden && POP.hidden) {
        e.preventDefault(); const k = e.shiftKey ? 10 : 1;
        nudge(e.key === "ArrowLeft" ? -k : e.key === "ArrowRight" ? k : 0, e.key === "ArrowUp" ? -k : e.key === "ArrowDown" ? k : 0); return;
      }
      if (mod && String(e.key || "").toLowerCase() === "c" && st.sel && !window.getSelection().toString()) { const o = getOv(st.sel); if (o) { st.clip = { name: o.name, points: o.points.map(p => ({ timestamp: p.timestamp, value: p.value })), extendData: JSON.parse(JSON.stringify(o.extendData || {})), styles: o.styles, sym: st.sym, n: 0 }; hint("Dibujo copiado. Ctrl/Cmd + V para pegarlo."); setTimeout(() => hint(""), 1800); } e.preventDefault(); return; }
      if (mod && String(e.key || "").toLowerCase() === "v" && st.clip) { e.preventDefault(); pasteClip(); return; }
      if (mod && String(e.key || "").toLowerCase() === "d" && st.sel) { e.preventDefault(); dupSel(); return; }
      if (mod && String(e.key || "").toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
      if ((e.key === "Delete" || e.key === "Backspace") && (st.sel || libSel())) { e.preventDefault(); removeSel(st.sel || libSel()); return; }
      if ((e.key === "Delete" || e.key === "Backspace") && !typing && HK.delSel && HK.delSel()) e.preventDefault();
    };
    document.addEventListener("keydown", onKey);
    /* en el backtesting, Mayús + flecha salta 10 velas: la librería tiene su propio atajo con esas teclas (mueve el gráfico 3 velas)
       y escucha antes que nosotros; aquí se atiende primero y no le llega */
    const btShiftArrow = e => {
      if (!R.on || R.picking || !MOD.hidden || !e.shiftKey || e.altKey || e.ctrlKey || e.metaKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
      if (!document.body.contains(el) || (me && inst !== me)) return;
      if ((e.target.matches && e.target.matches("input,textarea,select")) || e.target.isContentEditable) return;
      e.preventDefault(); e.stopPropagation(); jumpTo(R.idx + (e.key === "ArrowRight" ? 10 : -10));
    };
    window.addEventListener("keydown", btShiftArrow, true);
    const shiftTrack = e => { st.shift = !!e.shiftKey; };
    document.addEventListener("keyup", shiftTrack); document.addEventListener("keydown", shiftTrack, true);
    box.addEventListener("pointermove", shiftTrack, true); box.addEventListener("pointerdown", shiftTrack, true);
    window.addEventListener("blur", () => { st.shift = false; });
    /* dibujar de un gesto, con el dedo o con el ratón: aprietas, estiras y sueltas. La librería solo entiende toques sueltos,
       así que con el dedo no se veía nada mientras estirabas. Tocar un punto y luego otro sigue funcionando igual. */
    { let g = null; const SL = 8;
      const prog = () => { if (R.picking || R.cut || CURSORS.includes(st.tool)) return null; try { const i = ch.getChartStore().getProgressOverlayInfo(); return i && i.overlay && i.overlay.groupId === "draw" ? i.overlay : null; } catch (e) { return null; } };
      const paneAt = y => { let ids = ["candle_pane"]; try { ids = ids.concat(ch.getIndicators().map(i => i.paneId)); } catch (e) { /* solo el de las velas */ } for (const id of new Set(ids)) { const d = ch.getDom(id, "main"), b = d && d.getBoundingClientRect(); if (b && y >= b.top && y < b.bottom) return { id, b }; } return null; };
      const inMain = (x, y) => { const q = paneAt(y); return q && x >= q.b.left && x < q.b.right ? q : null; };
      const send = (n, x, y) => { const q = g.q, X0 = Math.max(0, Math.min(q.b.width - 1, x - q.b.left)), Y0 = Math.max(0, Math.min(q.b.height - 1, y - q.b.top)); try { ch.getDrawPaneById(q.id).getMainWidget().dispatchEvent(n, { x: X0, y: Y0, pageX: x, pageY: y }); ch.getChartStore().setCrosshair({ x: X0, y: Y0, paneId: q.id }); ch.updatePane(1); } catch (e) { /* la librería ha cambiado: quedan los toques */ } };
      const down = (e, x, y) => { g = null; const o = prog(), q = o && inMain(x, y); if (!q) return; g = { x, y, q, out: false }; e.stopPropagation(); };
      const move = (x, y) => { if (!g.out && Math.hypot(x - g.x, y - g.y) < SL) return; const o = prog(); if (!o) return; if (!g.out) { g.out = true; if (o.isStart() && o.totalStep > 2) send("mouseClickEvent", g.x, g.y); } send("mouseMoveEvent", x, y); };
      const up = (x, y) => { if (prog()) { send("mouseMoveEvent", x, y); send("mouseClickEvent", x, y); } g = null; };
      box.addEventListener("touchstart", e => { if (e.touches.length > 1) { g = null; return; } down(e, e.touches[0].clientX, e.touches[0].clientY); }, { capture: true, passive: true });
      box.addEventListener("touchmove", e => { if (!g) return; e.stopPropagation(); if (e.cancelable) e.preventDefault(); move(e.touches[0].clientX, e.touches[0].clientY); }, { capture: true, passive: false });
      box.addEventListener("touchend", e => { if (!g) return; e.stopPropagation(); if (e.cancelable) e.preventDefault(); const t = e.changedTouches[0]; up(t.clientX, t.clientY); }, { capture: true, passive: false });
      box.addEventListener("touchcancel", () => { g = null; }, true);
      box.addEventListener("mousedown", e => { if (e.button === 0) down(e, e.clientX, e.clientY); }, true);
      box.addEventListener("mousemove", e => { if (!g) return; if (!(e.buttons & 1)) { g = null; return; } e.stopPropagation(); move(e.clientX, e.clientY); }, true);
      box.addEventListener("mouseup", e => { if (!g || e.button !== 0) return; up(e.clientX, e.clientY); }, true);
    }
    tplSync();
    if (MODE === "bt") whenLoaded(() => enterReplay()); else if (opts.onMode) opts.onMode("live");
    const ro = new ResizeObserver(() => ch.resize()); ro.observe(box);
    box.addEventListener("dblclick", e => { // doble clic en las escalas: ajustar el precio o volver al presente
      const r = box.getBoundingClientRect(), yA = ch.getSize("candle_pane", "yAxis"), xA = ch.getSize("x_axis_pane", "main") || ch.getSize("x_axis_pane");
      if (yA && e.clientX - r.left > r.width - yA.width - 2) { applyScale(); ch.resize(); return; }
      if (e.clientY - r.top > r.height - 28) { ch.scrollToRealTime(200); }
    });

    const activate = () => { if (inst === me) return; inst = me; CUR_TF = st.tf; CUR_DIGITS = digits(); ALL.forEach(x => x.el.classList.toggle("tk-act", x === me)); opts.onActive && opts.onActive(me); };
    el.addEventListener("pointerdown", activate, true);
    me = inst = {
      el, ch, ro, onKey, onFs, key: KEY, activate, flush: () => { flushRemote(); document.removeEventListener("visibilitychange", onHide); window.removeEventListener("pagehide", flushRemote); },
      get sym() { return st.sym; }, get tf() { return st.tf; },
      startBacktest(ts, o) { o = o || {}; if (o.sym && o.sym !== st.sym) { st.sym = o.sym; F.hidden = true; load(); restore(); } R.end = o.end || null; R.trades = []; if (!R.on) enterReplay(); whenLoaded(() => startAt(ts)); },
      stopBacktest() { R.end = null; if (R.on) exitReplay(); },
      get replayTs() { return R.on && !R.picking && bar() ? bar().timestamp : null; },
      setSymbol(sym) { if (sym === st.sym) return; flushRemote(); const was = R.on; if (R.on) exitReplay(); st.sym = sym; F.hidden = true; load(); restore(); if (was) enterReplay(); },
      setTheme(dark) { DARK = !!dark; cd0 = CDK(); ch.setStyles(styles()); applyInd(); paintBg(); applyCursor(); HK.onRestyle && HK.onRestyle(); },
      restyle() { ch.setStyles(styles()); paintBg(); applyScale(); applyLook(); { const cd = CDK(); if (cd !== cd0) { cd0 = cd; applyInd(); } } if (CFG.type === "footprint") { fpLoad(); fpRepaint(); }
        { const xk = CFG.type + "|" + (NOTIME.includes(CFG.type) ? ["rkMode", "rkAtr", "rkBox", "rkPct", "kgMode", "kgAtr", "kgRev", "kgPct", "pfMode", "pfAtr", "pfBox", "pfPct", "pfRev", "pfSrc", "lbN"].map(k => CFG[k]).join(",") : ""); if (st.xfK && st.xfK !== xk && !R.on) { const was = st.xfK.split("|")[0]; applyType(); if (XFORM.includes(was) || XFORM.includes(CFG.type)) ch.resetData(); } st.xfK = xk; } try { $(".gx-typeic").innerHTML = icon(typeIcon(CFG.type), 18); } catch (e) { /* nada */ } HK.onRestyle && HK.onRestyle(); },
      price: () => st.price,
      reloadDraw(list) { build(list); st.hist.push(JSON.stringify(serial())); },
      get drawKey() { return dk(); }, reloadDrawings() { flushRemote(); restore(); },
      stop() { pause(); fpReset(); if (st.unsub) { st.unsub(); st.unsub = null; } }
    };
    me.hk = HK;
    me.X = { posInfo, tfOff, st, R, ch, $, $$, hint, msg, digits, pp, applyLook, bar, applyInd, activeInd, saveInd, openModal, closeModal, openPop, closePop, stats, setSrc, opts, tfName, fmtWhen, load, setTf, fp: FP, fpLoad, live, replayLoader, pause, step, get MODE() { return MODE; },
      quickLine, getOv, save, setTool, modalInd, modalSettings, modalTree, goAnchor, applyScale, applyRight, showFloat, hideFloat, crossBar, whenLoaded, removeSel, dupSel, cfgSave, restyleAll, openSearch, pasteClip, viewAnchor, PUB_DAYS, MOD, POP, F, HK, get lastCross() { return lastCross; },
      TOOL_NAME, TEXTABLE, FILLABLE, LINE_TEXT, patchSel, menuTpl, menuText, tplAll, tplPush, pickStyle, tplOf, tplApply, tplRemember, newStyle, tplFactory, tplSaveAs, tplSorted, askName, applyTfVis, queueSave, DLG };
    ALL.add(me); ALL.forEach(x => x.el.classList.toggle("tk-act", x === me));
    /* tu MT5 había dejado de responder y ha vuelto: se vuelve a sus precios sin recargar la página */
    window.addEventListener("tk-mt5-back", function back(e) {
      if (!document.body.contains(el)) { window.removeEventListener("tk-mt5-back", back); return; } if (R.on || e.detail !== st.sym) return;
      const a = viewAnchor(); st.prov = pickProv(); setSrc(); ch.setDataLoader(live); ch.resetData(); if (a) whenLoaded(() => setTimeout(() => goAnchor(a), 30));
    });
    load(); applyInd(); applyScale(); setTimeout(applyRight, 600); restore(); cfgSync(); renderFav(); applyCursor(); renderTfq();
    if (ls.get("tk-notools", false)) el.querySelector(".gx").classList.add("notools");
    if (st.last.cursor === "eraser" || !st.last.cursor) showInGroup("cursor", st.baseCur);
    st.tool = st.baseCur; $$("[data-tool]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.tool === st.baseCur)));
    (window.TkChartExt || []).forEach(f => { try { f(me, me.X, HK); } catch (e) { console.error("TkChartExt", e); } });
    return me;
  }
  function destroyOne(x) {
    try { x.flush && x.flush(); } catch (e) { /* nada pendiente */ }
    try { x.hk && x.hk.destroy && x.hk.destroy(); } catch (e) { /* nada */ }
    try { x.stop(); x.ro.disconnect(); document.removeEventListener("keydown", x.onKey); if (x.onFs) document.removeEventListener("fullscreenchange", x.onFs); KC.dispose(x.el.querySelector(".gx-chart")); } catch (e) { /* ya no existe */ }
    ALL.delete(x); if (inst === x) inst = Array.from(ALL)[0] || null;
  }
  function destroy(x) { if (x) { destroyOne(x); return; } Array.from(ALL).forEach(destroyOne); inst = null; }
  /* precio y cambio del día para la lista de seguimiento */
  async function quote(sym, o) {
    o = o || {};
    const prov = binSym(sym) ? binance() : publico(o.invoke, o.digits != null ? o.digits : guessDigits(sym));
    const r = await prov.bars(sym, "1d", null), b = r.bars;
    if (!b.length) return null;
    const last = b[b.length - 1], prev = b.length > 1 ? b[b.length - 2].close : last.open;
    return { last: last.close, chg: prev ? (last.close - prev) / prev * 100 : null };
  }
  /* velas sueltas para el cuadro de la portada */
  function bars(sym, tf, o) { o = o || {}; const prov = binSym(sym) ? binance() : publico(o.invoke, o.digits != null ? o.digits : guessDigits(sym)); return prov.bars(sym, tf, null, o.last); }
  /* Un gráfico quieto con el aspecto de cada uno (colores, fondo, tipo de vela, cuadrícula, escala e indicadores), para hacerle
     una foto (foto.js). Renko, Kagi y parecidos no tienen hora fija y la huella necesita otros datos: ahí van velas.
     o: { sym, tf, bars, digits, dark, ind: con indicadores ("price": solo los del precio), fetch(tf): velas de otro marco, right: hueco a la derecha en píxeles,
          span: velas a la vista, range(lo, hi) → [lo, hi] } → { ch, paint(lienzo): todo junto, close() } */
  function still(el, o) {
    DARK = !!o.dark; CUR_DIGITS = o.digits; CUR_TF = o.tf;
    const own = CFG.type, type = NOTIME.includes(own) || own === "footprint" ? "candle_solid" : own; let Y;
    CFG.type = type; try { Y = styles(); } finally { CFG.type = own; }
    Object.assign(Y.candle.priceMark.last, { show: false }); Y.candle.priceMark.high.show = Y.candle.priceMark.low.show = false; Y.candle.tooltip.showRule = Y.indicator.tooltip.showRule = "none";
    Y.xAxis = Object.assign({}, Y.yAxis); // sin la franja del horario y las noticias, que aquí no va
    const list = type === "ha" ? haList(o.bars) : o.bars, ch = KC.init(el, { locale: "es-ES", timezone: !CFG.tz || CFG.tz === "auto" ? Intl.DateTimeFormat().resolvedOptions().timeZone : CFG.tz, styles: Y, decimalFold: { threshold: 99 } });
    ch.setFormatter({ formatDate: fmtDate });
    ch.setSymbol({ ticker: o.sym, pricePrecision: CFG.prec != null && CFG.prec !== "auto" ? +CFG.prec : o.digits, volumePrecision: 0 }); ch.setPeriod(TFS.find(t => t[0] === o.tf)[2]);
    ch.setDataLoader({ getBars: ({ type: k, callback }) => callback(k === "init" ? list : [], { forward: false, backward: false }) });
    if (o.ind) indList().forEach(x => {
      if (x.h || (x.tfs && x.tfs.length && !x.tfs.includes(o.tf))) return;
      if (o.ind === "price" && !(x.ov || (window.TkInd && TkInd.has(x.n) ? TkInd.SPECS[x.n].ov : IND_BY[x.n][4]))) return; // en pequeño, solo los que van sobre el precio
      try {
        if (window.TkInd && TkInd.has(x.n)) { TkInd.create(ch, x, { tf: o.tf, digits: o.digits, sym: o.sym, fetch: o.fetch, list: indList }); return; }
        const m = IND_BY[x.n], v = { name: x.n, calcParams: x.p && x.p.length ? x.p : m[5] }; if (m[4] || x.ov) { v.paneId = "candle_pane"; ch.createIndicator(v, true); } else ch.createIndicator(v, false);
      } catch (e) { console.error("indicador", x.n, e); }
    });
    if (DRAWN.includes(type)) ch.createIndicator({ name: "TKTYPE", paneId: "candle_pane", extendData: { t: type } }, true);
    ch.overrideYAxis({ paneId: "candle_pane", name: "normal", reverse: !!CFG.inv, position: CFG.pos === "left" ? "left" : "right", gap: { top: .08, bottom: .08 },
      createRange: ({ defaultRange: d }) => { const [a, b] = o.range ? o.range(d.from, d.to) : [d.from, d.to], g = (b - a) * .08, f = a - g, t = b + g; return { from: f, to: t, range: t - f, realFrom: f, realTo: t, realRange: t - f, displayFrom: f, displayTo: t, displayRange: t - f }; } });
    const W = ch.getSize("candle_pane", "main").width; ch.setLayoutOptions({ barSpaceLimit: { min: .5, max: 50 } });
    ch.setBarSpace(Math.max(.5, Math.min(26, (W - o.right) / o.span))); ch.setOffsetRightDistance(o.right); ch.scrollToRealTime();
    return { ch,
      async paint(cv) {
        const img = new Image(); img.src = ch.getConvertPictureUrl(true, "png", "rgba(0,0,0,0)"); await img.decode();
        const g = cv.getContext("2d"), k = img.width / el.clientWidth, p = pal(); cv.width = img.width; cv.height = img.height;
        const c1 = CFG.bg || o.bg || p.card; g.fillStyle = c1; if (CFG.bgMode === "grad") { const q = g.createLinearGradient(0, 0, 0, cv.height); q.addColorStop(0, c1); q.addColorStop(1, CFG.bg2 || (DARK ? "#1d2333" : "#e9edf6")); g.fillStyle = q; } g.fillRect(0, 0, cv.width, cv.height);
        if (CFG.axBgMode === "own") { const w = ch.getSize("candle_pane", "yAxis").width * k; g.fillStyle = CFG.axBg || (CDK() ? "#20232c" : "#eef1f7"); g.fillRect(CFG.pos === "left" ? 0 : cv.width - w, 0, w, cv.height); }
        if (CFG.wm) { g.save(); g.globalAlpha = Math.max(2, Math.min(40, +CFG.wmOp || 8)) / 100; g.fillStyle = p.tinta; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `700 ${Math.round(cv.width / 14)}px Inter, system-ui, sans-serif`; g.fillText(o.sym + " · " + (TF_SHORT[o.tf] || o.tf), cv.width / 2, cv.height / 2); g.restore(); }
        g.drawImage(img, 0, 0);
      },
      close() { try { KC.dispose(el); } catch (e) { /* ya no está */ } } };
  }
  window.TkChart = { mount, still, indList, cfgPull, destroy, quote, bars, digits: guessDigits, sources: { binance, publico, tickEngine }, U: { D: { hold, use: useAs, T: { GROUPS, TOOL_NAME, TEXTABLE, FILLABLE, LINE_TEXT, posInfo }, textW, TXR, TXE, lineH, posShade, postFig, sty, lineSt, textSt, lineTextFigs, fillCol, alpha, boxText, fmtP: v => fmtP(v), dur, PALETTE, get digits() { return CUR_DIGITS; }, get tf() { return CUR_TF; } }, TFS, TF_MS, TF_SHORT, DERIV, tfKind, tfParts, isTR, trAgg, barKey, isExpr, IND, IND_BY, CATS, CFG, pal, styles, aggBars, tidyBars, fmtR, icon, addTf, withDerived, binSym, posLnEvents, TZS: TZLIST, get DARK() { return DARK; }, get CDARK() { return CDK(); } }, get current() { return inst; }, get all() { return Array.from(ALL); } };
})();
