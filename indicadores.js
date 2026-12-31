/* Tickora · indicadores como TradingView
   Cada indicador tiene las mismas entradas que el de TradingView (nombre, orden y valores por defecto), y en Estilo
   cada línea (casilla, color con opacidad, grosor, tipo de trazo y línea de precio), los niveles, los fondos,
   la precisión, las etiquetas en la escala y los valores en la línea de estado. Visibilidad por marcos de tiempo.
   Se puede poner varias veces el mismo indicador (cada copia con su id).
   Lo que se guarda de cada indicador (tk-ind2): { n, id, i: entradas, s: estilo, h, tfs, ov }.
   Se calcula en `calc` (series con null donde no hay valor) y se pinta en `draw` con el lienzo del panel. */
(() => {
  "use strict";
  if (!window.TkChart || !window.klinecharts) return;
  const KC = window.klinecharts, U = TkChart.U;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ok = v => v != null && isFinite(v);
  const NA = n => new Array(n).fill(null);

  /* ======================= series (como las funciones ta.* de Pine) ======================= */
  const M = {};
  M.src = (B, k) => Array.isArray(k) ? k : B.map(b => k === "open" ? b.open : k === "high" ? b.high : k === "low" ? b.low : k === "hl2" ? (b.high + b.low) / 2
    : k === "hlc3" ? (b.high + b.low + b.close) / 3 : k === "ohlc4" ? (b.open + b.high + b.low + b.close) / 4 : k === "hlcc4" ? (b.high + b.low + 2 * b.close) / 4 : b.close);
  M.vol = B => { const v = B.map(b => +b.volume || 0); return v.some(x => x > 0) ? v : v.map(() => 1); }; // sin volumen real, cada vela pesa igual
  M.op = (a, b, f) => a.map((x, i) => { const y = typeof b === "number" ? b : b[i]; return ok(x) && ok(y) ? f(x, y) : null; });
  M.map = (a, f) => a.map((x, i) => ok(x) ? f(x, i) : null);
  M.shift = (a, k) => a.map((_, i) => i - k >= 0 && i - k < a.length && ok(a[i - k]) ? a[i - k] : null);
  M.change = (a, k = 1) => a.map((x, i) => i >= k && ok(x) && ok(a[i - k]) ? x - a[i - k] : null);
  M.nz = (a, d = 0) => a.map(x => ok(x) ? x : d);
  M.cum = a => { let s = 0; return a.map(x => { if (ok(x)) s += x; return s; }); };
  M.sum = (a, n) => { const r = NA(a.length); let s = 0, run = 0; for (let i = 0; i < a.length; i++) { const v = a[i]; if (!ok(v)) { s = 0; run = 0; continue; } s += v; run++; if (run > n) s -= a[i - n]; if (run >= n) r[i] = s; } return r; };
  M.sma = (a, n) => M.map(M.sum(a, n), x => x / n);
  M.ema = (a, n, al) => {
    al = al || 2 / (n + 1); const r = NA(a.length); let prev = null, s = 0, run = 0;
    for (let i = 0; i < a.length; i++) {
      const v = a[i]; if (!ok(v)) { prev = null; s = 0; run = 0; continue; }
      if (prev == null) { s += v; run++; if (run > n) s -= a[i - n]; if (run >= n) { prev = s / n; r[i] = prev; } } else { prev = al * v + (1 - al) * prev; r[i] = prev; }
    }
    return r;
  };
  M.rma = (a, n) => M.ema(a, n, 1 / n);
  M.wma = (a, n) => { const r = NA(a.length), den = n * (n + 1) / 2; let run = 0; for (let i = 0; i < a.length; i++) { if (!ok(a[i])) { run = 0; continue; } run++; if (run < n) continue; let s = 0; for (let j = 0; j < n; j++) s += a[i - j] * (n - j); r[i] = s / den; } return r; };
  M.vwma = (a, v, n) => M.op(M.sma(M.op(a, v, (x, y) => x * y), n), M.sma(v, n), (x, y) => y ? x / y : null);
  M.hma = (a, n) => M.wma(M.op(M.wma(a, Math.max(1, Math.floor(n / 2))), M.wma(a, n), (x, y) => 2 * x - y), Math.max(1, Math.round(Math.sqrt(n))));
  M.win = (a, n, f) => { const r = NA(a.length); let run = 0; for (let i = 0; i < a.length; i++) { if (!ok(a[i])) { run = 0; continue; } run++; if (run >= n) r[i] = f(i); } return r; };
  M.stdev = (a, n) => M.win(a, n, i => { let s = 0; for (let j = 0; j < n; j++) s += a[i - j]; const m = s / n; let q = 0; for (let j = 0; j < n; j++) q += (a[i - j] - m) ** 2; return Math.sqrt(q / n); });
  M.dev = (a, n) => M.win(a, n, i => { let s = 0; for (let j = 0; j < n; j++) s += a[i - j]; const m = s / n; let q = 0; for (let j = 0; j < n; j++) q += Math.abs(a[i - j] - m); return q / n; });
  M.highest = (a, n) => M.win(a, n, i => { let m = -Infinity; for (let j = 0; j < n; j++) if (a[i - j] > m) m = a[i - j]; return m; });
  M.lowest = (a, n) => M.win(a, n, i => { let m = Infinity; for (let j = 0; j < n; j++) if (a[i - j] < m) m = a[i - j]; return m; });
  M.hbars = (a, n) => M.win(a, n, i => { let m = -Infinity, k = 0; for (let j = 0; j < n; j++) if (a[i - j] > m) { m = a[i - j]; k = -j; } return k; });
  M.lbars = (a, n) => M.win(a, n, i => { let m = Infinity, k = 0; for (let j = 0; j < n; j++) if (a[i - j] < m) { m = a[i - j]; k = -j; } return k; });
  M.tr = B => B.map((b, i) => i ? Math.max(b.high - b.low, Math.abs(b.high - B[i - 1].close), Math.abs(b.low - B[i - 1].close)) : b.high - b.low);
  M.atr = (B, n) => M.rma(M.tr(B), n);
  M.rsi = (a, n) => { const c = M.change(a), up = M.rma(M.map(c, x => Math.max(x, 0)), n), dn = M.rma(M.map(c, x => -Math.min(x, 0)), n); return M.op(up, dn, (u, d) => d === 0 ? 100 : u === 0 ? 0 : 100 - 100 / (1 + u / d)); };
  M.stoch = (s, h, l, n) => { const hh = M.highest(h, n), ll = M.lowest(l, n); return s.map((x, i) => ok(x) && ok(hh[i]) && ok(ll[i]) ? (hh[i] - ll[i] ? 100 * (x - ll[i]) / (hh[i] - ll[i]) : null) : null); };
  M.linreg = (a, n, off = 0) => M.win(a, n, i => { let sx = 0, sy = 0, sxy = 0, sxx = 0; for (let j = 0; j < n; j++) { const x = j, y = a[i - n + 1 + j]; sx += x; sy += y; sxy += x * y; sxx += x * x; } const sl = (n * sxy - sx * sy) / (n * sxx - sx * sx || 1), ic = (sy - sl * sx) / n; return ic + sl * (n - 1 - off); });
  M.alma = (a, n, off, sig) => { const m = off * (n - 1), s = n / sig, w = []; let nm = 0; for (let j = 0; j < n; j++) { const x = Math.exp(-((j - m) ** 2) / (2 * s * s)); w.push(x); nm += x; } return M.win(a, n, i => { let t = 0; for (let j = 0; j < n; j++) t += a[i - (n - 1 - j)] * w[j]; return t / nm; }); };
  M.swma = a => a.map((x, i) => i >= 3 && [x, a[i - 1], a[i - 2], a[i - 3]].every(ok) ? a[i - 3] / 6 + a[i - 2] * 2 / 6 + a[i - 1] * 2 / 6 + x / 6 : null);
  M.ma = (t, a, n, B) => t === "EMA" ? M.ema(a, n) : t === "SMMA (RMA)" || t === "RMA" ? M.rma(a, n) : t === "WMA" ? M.wma(a, n) : t === "VWMA" ? M.vwma(a, M.vol(B), n) : t === "HMA" ? M.hma(a, n) : M.sma(a, n);
  /* ta.sar de Pine, paso a paso como su código de referencia (inicio en la vela 1, giro al máximo/mínimo del tramo, tope con las 2 velas anteriores) */
  M.sar = (B, start, inc, max) => {
    const n = B.length, r = NA(n); let res = NaN, mm = NaN, acc = NaN, below = false;
    for (let i = 1; i < n; i++) {
      const b = B[i]; let first = false;
      if (i === 1) { if (b.close > B[0].close) { below = true; mm = b.high; res = B[0].low; } else { below = false; mm = b.low; res = B[0].high; } first = true; acc = start; }
      res = res + acc * (mm - res);
      if (below) { if (res > b.low) { first = true; below = false; res = Math.max(b.high, mm); mm = b.low; acc = start; } }
      else if (res < b.high) { first = true; below = true; res = Math.min(b.low, mm); mm = b.high; acc = start; }
      if (!first) { if (below) { if (b.high > mm) { mm = b.high; acc = Math.min(acc + inc, max); } } else if (b.low < mm) { mm = b.low; acc = Math.min(acc + inc, max); } }
      if (below) { res = Math.min(res, B[i - 1].low); if (i > 1) res = Math.min(res, B[i - 2].low); }
      else { res = Math.max(res, B[i - 1].high); if (i > 1) res = Math.max(res, B[i - 2].high); }
      r[i] = ok(res) ? res : null;
    }
    return r;
  };
  M.ad = B => { const v = M.vol(B); return B.map((b, i) => (b.close === b.high && b.close === b.low) || b.high === b.low ? 0 : ((2 * b.close - b.low - b.high) / (b.high - b.low)) * v[i]); };
  M.pivots = (a, L, R, hi) => a.map((x, i) => { if (i < L || i + R >= a.length || !ok(x)) return false; for (let j = 1; j <= L; j++) if (!ok(a[i - j]) || (hi ? a[i - j] > x : a[i - j] < x)) return false; for (let j = 1; j <= R; j++) if (!ok(a[i + j]) || (hi ? a[i + j] >= x : a[i + j] <= x)) return false; return true; });

  /* ======================= definiciones (como los indicadores integrados de TradingView) ======================= */
  const SRC = [["close", "close"], ["open", "open"], ["high", "high"], ["low", "low"], ["hl2", "hl2"], ["hlc3", "hlc3"], ["ohlc4", "ohlc4"], ["hlcc4", "hlcc4"]];
  const MA5 = ["SMA", "EMA", "SMMA (RMA)", "WMA", "VWMA"].map(x => [x, x]);
  const SMOOTH = [["None", "Ninguno"], ["SMA", "SMA"], ["SMA + Bollinger Bands", "SMA + Bandas de Bollinger"], ["EMA", "EMA"], ["SMMA (RMA)", "SMMA (RMA)"], ["WMA", "WMA"], ["VWMA", "VWMA"]];
  const In = {
    i: (id, l, d, o) => Object.assign({ id, l, t: "int", d, min: 1 }, o), f: (id, l, d, o) => Object.assign({ id, l, t: "float", d }, o),
    s: (id, l, d, o) => Object.assign({ id, l: l || "Fuente", t: "src", d: d || "close" }, o), b: (id, l, d, o) => Object.assign({ id, l, t: "bool", d: !!d, sl: false }, o),
    o: (id, l, d, opts, o) => Object.assign({ id, l, t: "sel", d, opts }, o), g: l => ({ g: l }),
    off: () => ({ id: "off", l: "Desplazamiento", t: "int", d: 0, min: -500, max: 500, sl: false })
  };
  const P = (id, t, c, o) => Object.assign({ id, t, c, w: 1, type: "line" }, o);
  const H = (id, t, v, c, s) => ({ id, t, v, c: c || "#787B86", s: s || "dashed", w: 1 });
  const FI = (id, t, a, b, c, o) => Object.assign({ id, t, a, b, c }, o);
  const MID = "rgba(120,123,134,0.5)";
  const smoothIn = (len, def) => [In.g("Suavizado"), In.o("maType", "Tipo", def || "None", SMOOTH, { sl: false }), In.i("maLen", "Longitud", len || 14, { sl: false }), In.f("bbMult", "Desv. est. de BB", 2, { min: 0.001, max: 50, step: 0.5, sl: false })];
  const smoothPlots = base => [P("sm", "Media basada en " + base, "#FFEB3B"), P("bbu", "Banda superior de Bollinger", "#4CAF50"), P("bbl", "Banda inferior de Bollinger", "#4CAF50")];
  const smoothFill = () => FI("bbf", "Relleno del fondo de las bandas de Bollinger", "bbu", "bbl", "rgba(76,175,80,0.1)");
  const smoothCalc = (R, a, I, B) => {
    if (I.maType === "None") return R; const isBB = I.maType === "SMA + Bollinger Bands";
    R.sm = M.ma(isBB ? "SMA" : I.maType, a, I.maLen, B);
    if (isBB) { const sd = M.stdev(a, I.maLen); R.bbu = M.op(R.sm, sd, (m, d) => m + d * I.bbMult); R.bbl = M.op(R.sm, sd, (m, d) => m - d * I.bbMult); }
    return R;
  };
  const bands3 = (up, mid, dn, bg) => ({ hlines: [H("up", "Banda superior", up), H("mid", "Banda media", mid, MID), H("dn", "Banda inferior", dn)], fills: [FI("bg", "Fondo", "h:up", "h:dn", bg || "rgba(33,150,243,0.1)")] });

  const SPECS = {};
  const def = (id, s) => {
    s.id = id; s.inputs = s.inputs || []; s.plots = s.plots || []; s.hlines = s.hlines || []; s.fills = s.fills || []; s.shapes = s.shapes || [];
    if (s.tfable !== false) s.inputs = s.inputs.concat([In.g("Marco temporal"), { id: "__tf", l: "Marco temporal", t: "tf", d: "" }, In.b("__wait", "Esperar al cierre del marco", true)]); // como TradingView: el indicador de otro marco
    SPECS[id] = s;
  };

  /* ----- medias ----- */
  const maSpec = (id, name, short, fn, len, extra) => def(id, Object.assign({
    name, short, cat: "Tendencia", ov: true, prec: "price",
    inputs: [In.i("len", "Longitud", len || 9), In.s("src"), In.off()].concat(smoothIn(14)),
    plots: [P("ma", short === "SMA" ? "MA" : short, "#2962FF", { offKey: "off" })].concat(smoothPlots(short)), fills: [smoothFill()],
    calc: (B, I) => { const a = M.src(B, I.src), ma = fn(a, I.len, B, I); return smoothCalc({ ma }, ma, I, B); },
    mig: p => p && p.length ? p.map(n => ({ len: n })) : null
  }, extra || {}));
  maSpec("MA", "Media móvil simple", "SMA", (a, n) => M.sma(a, n), 9, { desc: "La media de los últimos cierres." });
  maSpec("EMA", "Media móvil exponencial", "EMA", (a, n) => M.ema(a, n), 9, { desc: "Da más peso a los cierres recientes." });
  def("WMA", { name: "Media móvil ponderada", short: "WMA", cat: "Tendencia", ov: true, prec: "price", desc: "Media que pesa más lo reciente, de forma lineal.",
    inputs: [In.i("len", "Longitud", 9), In.s("src"), In.off()], plots: [P("ma", "WMA", "#2962FF", { offKey: "off" })],
    calc: (B, I) => ({ ma: M.wma(M.src(B, I.src), I.len) }), mig: p => p && p.length ? p.map(n => ({ len: n })) : null });
  def("HMA", { name: "Media móvil de Hull", short: "HMA", cat: "Tendencia", ov: true, prec: "price", desc: "Media rápida y suave que reacciona antes a los giros.",
    inputs: [In.i("len", "Longitud", 9), In.s("src")], plots: [P("ma", "HMA", "#2962FF")],
    calc: (B, I) => ({ ma: M.hma(M.src(B, I.src), I.len) }), mig: p => p && p.length ? [{ len: p[0] }] : null });
  maSpec("VWMA", "Media móvil ponderada por volumen", "VWMA", (a, n, B) => M.vwma(a, M.vol(B), n), 20, { desc: "Pesa más las velas con más volumen." });
  def("SMMA", { name: "Media móvil suavizada", short: "SMMA", cat: "Tendencia", ov: true, prec: "price", desc: "Media muy suave (la RMA de Wilder).",
    inputs: [In.i("len", "Longitud", 7), In.s("src")], plots: [P("ma", "SMMA", "#673AB7")], calc: (B, I) => ({ ma: M.rma(M.src(B, I.src), I.len) }) });
  def("DEMA", { name: "Media móvil exponencial doble", short: "DEMA", cat: "Tendencia", ov: true, prec: "price", desc: "EMA con menos retraso: 2 × EMA − EMA de la EMA.",
    inputs: [In.i("len", "Longitud", 9), In.s("src")], plots: [P("ma", "DEMA", "#43A047")],
    calc: (B, I) => { const e1 = M.ema(M.src(B, I.src), I.len), e2 = M.ema(e1, I.len); return { ma: M.op(e1, e2, (x, y) => 2 * x - y) }; } });
  def("TEMA", { name: "Media móvil exponencial triple", short: "TEMA", cat: "Tendencia", ov: true, prec: "price", desc: "Triple EMA, aún menos retraso.",
    inputs: [In.i("len", "Longitud", 9), In.s("src")], plots: [P("ma", "TEMA", "#2962FF")],
    calc: (B, I) => { const e1 = M.ema(M.src(B, I.src), I.len), e2 = M.ema(e1, I.len), e3 = M.ema(e2, I.len); return { ma: e1.map((x, i) => ok(x) && ok(e2[i]) && ok(e3[i]) ? 3 * (x - e2[i]) + e3[i] : null) }; } });
  def("ALMA", { name: "Media móvil de Arnaud Legoux", short: "ALMA", cat: "Tendencia", ov: true, prec: "price", desc: "Media con forma de campana: suave y con poco retraso.",
    inputs: [In.i("len", "Tamaño de la ventana", 9), In.f("aoff", "Desplazamiento", 0.85, { step: 0.05 }), In.f("sig", "Sigma", 6), In.s("src")], plots: [P("ma", "ALMA", "#2962FF")],
    calc: (B, I) => ({ ma: M.alma(M.src(B, I.src), I.len, I.aoff, I.sig) }) });
  def("LSMA", { name: "Media móvil de mínimos cuadrados", short: "LSMA", cat: "Tendencia", ov: true, prec: "price", desc: "El final de la recta de regresión de los últimos precios.",
    inputs: [In.i("len", "Longitud", 25), In.i("loff", "Desplazamiento", 0, { min: -500 }), In.s("src")], plots: [P("ma", "LSMA", "#2962FF")],
    calc: (B, I) => ({ ma: M.linreg(M.src(B, I.src), I.len, I.loff) }) });
  def("MCGINLEY", { name: "McGinley Dynamic", short: "McGinley", cat: "Tendencia", ov: true, prec: "price", desc: "Media que se ajusta sola a la velocidad del mercado.",
    inputs: [In.i("len", "Longitud", 14), In.s("src")], plots: [P("ma", "McGinley Dynamic", "#2962FF")],
    calc: (B, I) => { const a = M.src(B, I.src), e = M.ema(a, I.len), r = NA(a.length); for (let i = 0; i < a.length; i++) { const p = i ? r[i - 1] : null; r[i] = p == null ? e[i] : p + (a[i] - p) / (I.len * Math.pow(a[i] / p, 4)); } return { ma: r }; } });
  def("MARIBBON", { name: "Cinta de medias móviles", short: "MA Ribbon", cat: "Tendencia", ov: true, prec: "price", desc: "Cuatro medias a la vez (20, 50, 100 y 200).",
    inputs: [1, 2, 3, 4].flatMap((k, j) => [In.g("Media n.º " + k), In.b("on" + k, "Mostrar", true), In.o("t" + k, "Tipo", "SMA", MA5, { sl: false }), In.s("s" + k, "Fuente", "close", { sl: false }), In.i("l" + k, "Longitud", [20, 50, 100, 200][j])]),
    plots: [["#F6C309", 1], ["#FB9800", 2], ["#FB6500", 3], ["#F60C0C", 4]].map(([c, k]) => P("m" + k, "Media n.º " + k, c)),
    calc: (B, I) => { const R = {}; [1, 2, 3, 4].forEach(k => { R["m" + k] = I["on" + k] ? M.ma(I["t" + k], M.src(B, I["s" + k]), I["l" + k], B) : NA(B.length); }); return R; } });

  /* ----- bandas y canales ----- */
  def("BOLL", { name: "Bandas de Bollinger", short: "BB", cat: "Volatilidad", ov: true, prec: "price", desc: "Media con bandas a dos desviaciones.",
    inputs: [In.i("len", "Longitud", 20), In.o("maType", "Tipo de media de la base", "SMA", MA5), In.s("src"), In.f("mult", "Desv. est.", 2, { min: 0.001, max: 50 }), In.off()],
    plots: [P("basis", "Base", "#2962FF", { offKey: "off" }), P("upper", "Superior", "#F23645", { offKey: "off" }), P("lower", "Inferior", "#089981", { offKey: "off" })],
    fills: [FI("bg", "Fondo", "upper", "lower", "rgba(33,150,243,0.05)")],
    calc: (B, I) => { const a = M.src(B, I.src), b = M.ma(I.maType, a, I.len, B), d = M.stdev(a, I.len); return { basis: b, upper: M.op(b, d, (x, y) => x + I.mult * y), lower: M.op(b, d, (x, y) => x - I.mult * y) }; },
    mig: p => p && p.length ? [{ len: p[0], mult: p[1] || 2 }] : null });
  def("BBPB", { name: "Bandas de Bollinger %B", short: "BB %B", cat: "Volatilidad", ov: false, prec: 2, desc: "Dónde está el precio dentro de las bandas: 1 arriba, 0 abajo.",
    inputs: [In.i("len", "Longitud", 20), In.s("src"), In.f("mult", "Desv. est.", 2, { min: 0.001, max: 50 })], plots: [P("b", "Bandas de Bollinger %B", "#26A69A")],
    hlines: [H("up", "Sobrecompra", 1), H("mid", "Banda media", 0.5, MID), H("dn", "Sobreventa", 0)], fills: [FI("bg", "Fondo", "h:up", "h:dn", "rgba(38,166,154,0.1)")],
    calc: (B, I) => { const a = M.src(B, I.src), b = M.sma(a, I.len), d = M.stdev(a, I.len); return { b: a.map((x, i) => ok(b[i]) && ok(d[i]) && d[i] ? (x - (b[i] - I.mult * d[i])) / (2 * I.mult * d[i]) : null) }; } });
  def("BBW", { name: "Ancho de las bandas de Bollinger", short: "BBW", cat: "Volatilidad", ov: false, prec: 2, desc: "Lo separadas que están las bandas: bajo = compresión antes de un movimiento.",
    inputs: [In.i("len", "Longitud", 20), In.s("src"), In.f("mult", "Desv. est.", 2, { min: 0.001, max: 50 }), In.i("hiLen", "Longitud de la expansión máxima", 125), In.i("loLen", "Longitud de la contracción mínima", 125)],
    plots: [P("w", "Ancho de las bandas de Bollinger", "#2962FF"), P("hi", "Expansión máxima", "#F23645"), P("lo", "Contracción mínima", "#26A69A")],
    calc: (B, I) => { const a = M.src(B, I.src), b = M.sma(a, I.len), d = M.stdev(a, I.len), w = M.op(b, d, (x, y) => x ? 2 * I.mult * y / x * 100 : null); return { w, hi: M.highest(w, I.hiLen), lo: M.lowest(w, I.loLen) }; } });
  def("KELTNER", { name: "Canales de Keltner", short: "KC", cat: "Volatilidad", ov: true, prec: "price", desc: "Media con bandas según la volatilidad (ATR).",
    inputs: [In.i("len", "Longitud", 20), In.f("mult", "Multiplicador", 2), In.s("src"), In.b("exp", "Usar media exponencial", true), In.o("bands", "Estilo de las bandas", "Average True Range", [["Average True Range", "Rango verdadero medio"], ["True Range", "Rango verdadero"], ["Range", "Rango"]], { sl: false }), In.i("atrLen", "Longitud del ATR", 10)],
    plots: [P("upper", "Superior", "#2962FF"), P("basis", "Base", "#2962FF"), P("lower", "Inferior", "#2962FF")], fills: [FI("bg", "Fondo", "upper", "lower", "rgba(33,150,243,0.05)")],
    calc: (B, I) => { const a = M.src(B, I.src), m = I.exp ? M.ema(a, I.len) : M.sma(a, I.len), rg = I.bands === "True Range" ? M.tr(B) : I.bands === "Average True Range" ? M.atr(B, I.atrLen) : M.rma(B.map(b => b.high - b.low), I.len);
      return { basis: m, upper: M.op(m, rg, (x, y) => x + y * I.mult), lower: M.op(m, rg, (x, y) => x - y * I.mult) }; },
    mig: p => p && p.length ? [{ len: p[0], mult: p[1] || 2 }] : null });
  def("DONCHIAN", { name: "Canales de Donchian", short: "DC", cat: "Volatilidad", ov: true, prec: "price", desc: "Máximo y mínimo de los últimos periodos.",
    inputs: [In.i("len", "Longitud", 20), In.off()], plots: [P("lower", "Inferior", "#2962FF", { offKey: "off" }), P("upper", "Superior", "#2962FF", { offKey: "off" }), P("basis", "Base", "#FF6D00", { offKey: "off" })],
    fills: [FI("bg", "Fondo", "upper", "lower", "rgba(33,150,243,0.05)")],
    calc: (B, I) => { const lo = M.lowest(B.map(b => b.low), I.len), hi = M.highest(B.map(b => b.high), I.len); return { lower: lo, upper: hi, basis: M.op(hi, lo, (x, y) => (x + y) / 2) }; },
    mig: p => p && p.length ? [{ len: p[0] }] : null });
  def("ENVELOPE", { name: "Envolvente", short: "Env", cat: "Volatilidad", ov: true, prec: "price", desc: "Media con bandas a un porcentaje fijo.",
    inputs: [In.i("len", "Longitud", 20), In.f("pct", "Porcentaje", 10), In.s("src"), In.b("exp", "Exponencial", false)],
    plots: [P("basis", "Base", "#FF6D00"), P("upper", "Superior", "#2962FF"), P("lower", "Inferior", "#2962FF")], fills: [FI("bg", "Fondo", "upper", "lower", "rgba(33,150,243,0.05)")],
    calc: (B, I) => { const a = M.src(B, I.src), b = I.exp ? M.ema(a, I.len) : M.sma(a, I.len); return { basis: b, upper: M.map(b, x => x * (1 + I.pct / 100)), lower: M.map(b, x => x * (1 - I.pct / 100)) }; } });

  /* ----- tendencia ----- */
  const donch = (B, n) => { const hi = M.highest(B.map(b => b.high), n), lo = M.lowest(B.map(b => b.low), n); return M.op(hi, lo, (x, y) => (x + y) / 2); };
  def("ICHIMOKU", { name: "Nube de Ichimoku", short: "Ichimoku", cat: "Tendencia", ov: true, prec: "price", desc: "Tendencia, soportes y resistencias en un vistazo.",
    inputs: [In.i("conv", "Longitud de la línea de conversión", 9), In.i("base", "Longitud de la línea base", 26), In.i("spanB", "Longitud del tramo adelantado B", 52), In.i("disp", "Desplazamiento rezagado", 26)],
    plots: [P("conv", "Línea de conversión", "#2962FF"), P("base", "Línea base", "#B71C1C"), P("lag", "Tramo rezagado", "#43A047", { offFn: I => -I.disp + 1 }),
      P("spA", "Tramo adelantado A", "#A5D6A7", { offFn: I => I.disp - 1 }), P("spB", "Tramo adelantado B", "#EF9A9A", { offFn: I => I.disp - 1 })],
    fills: [FI("cloud", "Relleno de la nube", "spA", "spB", null, { cols: [["Nube alcista", "rgba(67,160,71,0.1)"], ["Nube bajista", "rgba(244,67,54,0.1)"]] })],
    calc: (B, I) => { const conv = donch(B, I.conv), base = donch(B, I.base), spA = M.op(conv, base, (x, y) => (x + y) / 2), spB = donch(B, I.spanB);
      return { conv, base, lag: B.map(b => b.close), spA, spB, $fill: { cloud: spA.map((x, i) => ok(x) && ok(spB[i]) ? (x > spB[i] ? 0 : 1) : 0) } }; },
    mig: p => p && p.length >= 3 ? [{ conv: p[0], base: p[1], spanB: p[2] }] : null });
  def("SUPERTREND", { name: "Supertrend", short: "Supertrend", cat: "Tendencia", ov: true, prec: "price", desc: "Línea que sigue la tendencia con la volatilidad.",
    inputs: [In.i("atrLen", "Longitud del ATR", 10), In.f("factor", "Factor", 3, { min: 0.01, step: 0.01 })],
    plots: [P("mid", "Medio del cuerpo", "#787B86", { off: true }), P("up", "Tendencia alcista", "#4CAF50", { type: "linebr" }), P("dn", "Tendencia bajista", "#FF5252", { type: "linebr" })],
    fills: [FI("upbg", "Fondo de la tendencia alcista", "mid", "up", "rgba(76,175,80,0.1)", { nogap: true }), FI("dnbg", "Fondo de la tendencia bajista", "mid", "dn", "rgba(255,82,82,0.1)", { nogap: true })],
    calc: (B, I) => {
      const atr = M.atr(B, I.atrLen), n = B.length, up = NA(n), dn = NA(n), mid = B.map((b, i) => i ? (b.open + b.close) / 2 : null);
      let pl = null, pu = null, ps = null, dir = 1;
      for (let i = 0; i < n; i++) {
        const b = B[i], src = (b.high + b.low) / 2; if (!ok(atr[i])) continue;
        let lo = src - I.factor * atr[i], hi = src + I.factor * atr[i];
        const pc = i ? B[i - 1].close : b.close;
        lo = pl == null ? lo : (lo > pl || pc < pl ? lo : pl); hi = pu == null ? hi : (hi < pu || pc > pu ? hi : pu);
        if (!ok(atr[i - 1])) dir = 1; else if (ps === pu) dir = b.close > hi ? -1 : 1; else dir = b.close < lo ? 1 : -1;
        const st = dir === -1 ? lo : hi; if (dir < 0) up[i] = st; else dn[i] = st;
        pl = lo; pu = hi; ps = st;
      }
      return { mid, up, dn };
    }, mig: p => p && p.length ? [{ atrLen: p[0], factor: p[1] || 3 }] : null });
  def("SAR", { name: "SAR parabólico", short: "SAR", cat: "Tendencia", ov: true, prec: "price", desc: "Puntos que marcan posibles giros.",
    inputs: [In.f("start", "Inicio", 0.02, { step: 0.01 }), In.f("inc", "Incremento", 0.02, { step: 0.01 }), In.f("max", "Valor máximo", 0.2, { step: 0.01 })],
    plots: [P("sar", "SAR parabólico", "#2962FF", { type: "cross" })],
    calc: (B, I) => ({ sar: M.sar(B, I.start, I.inc, I.max) }), /* como ta.sar de TradingView */
    mig: p => p && p.length >= 3 ? [{ start: p[0] / 100, inc: p[1] / 100, max: p[2] / 100 }] : null });

  /* ----- de la comunidad de TradingView, idénticos (9-dic-2026): los que más usa Marcos -----
     «Parabolic SAR» de everget (PSAR, Pine v6, licencia GPL-3.0): mismas entradas (Calculation y Visuals), mismo cálculo
     (ta.sar; dirección = PSAR por debajo del cierre), los puntos en dos colores, inicio de cada tramo, etiquetas Buy/Sell
     y el relleno del estado entre el PSAR y ohlc4. Por defecto, como lo tiene Marcos en TradingView: puntos sin color,
     triángulos de inicio debajo/encima de la vela, sin etiquetas ni relleno y sin valores en la línea de estado. */
  def("PSAR", { name: "Parabolic SAR (everget)", short: "PSAR", dlg: "PSAR", cat: "Tendencia", ov: true, prec: "price", tfable: false, shFirst: true,
    desc: "El PSAR de everget: puntos, inicio de cada tramo, compra/venta y estado.", sdef: { lbl: false, stIn: false, stVal: false },
    inputs: [In.g("Calculation"), In.f("start", "Start", 0.02, { step: 0.001 }), In.f("increment", "Increment", 0.02, { step: 0.001 }), In.f("maximum", "Maximum", 0.2, { step: 0.01 }),
      In.g("Visuals"), In.i("width", "Point Width", 2, { min: 1 }), In.b("showLabels", "Show Buy/Sell Labels", true), In.b("highlightStartPoints", "Highlight Start Points", true), In.b("highlightState", "Highlight State", true)],
    plots: [P("psar", "PSAR", "#3388BB", { type: "circles", wKey: "width", cols: [["Color 0", "rgba(51,136,187,0)"], ["Color 1", "rgba(253,204,2,0)"]] })],
    fills: [FI("state", "Trade State Filling", "$mid", "psar", "rgba(76,175,80,0.15)", { off: true, cols: [["Color 0", "rgba(76,175,80,0.15)"], ["Color 1", "rgba(242,54,69,0.15)"]] })],
    shapes: [{ id: "longStart", t: "Long Start", c: "#4CAF50", kind: "triUp", at: "below", size: "tiny" }, { id: "buy", t: "Buy Label", c: "#4CAF50", kind: "labelUp", at: "abs", text: "Buy", size: "tiny", off: true },
      { id: "shortStart", t: "Short Start", c: "#F23645", kind: "triDown", at: "above", size: "tiny" }, { id: "sell", t: "Sell Label", c: "#F23645", kind: "labelDown", at: "abs", text: "Sell", size: "tiny", off: true }],
    calc: (B, I) => {
      const n = B.length, ps = M.sar(B, I.start, I.increment, I.maximum), dir = ps.map((v, i) => ok(v) && v < B[i].close ? 1 : -1);
      const sh = { longStart: [], buy: [], shortStart: [], sell: [] }, fill = NA(n);
      for (let i = 0; i < n; i++) {
        if (!ok(ps[i])) continue;
        const buy = i > 0 && dir[i] === 1 && dir[i - 1] === -1, sell = i > 0 && dir[i] === -1 && dir[i - 1] === 1;
        if (buy && I.highlightStartPoints) sh.longStart.push({ i, v: ps[i] });
        if (buy && I.showLabels) sh.buy.push({ i, v: ps[i] });
        if (sell && I.highlightStartPoints) sh.shortStart.push({ i, v: ps[i] });
        if (sell && I.showLabels) sh.sell.push({ i, v: ps[i] });
        if (I.highlightState) fill[i] = dir[i] === 1 ? 0 : 1;
      }
      return { psar: ps, mid: M.src(B, "ohlc4"), $ci: { psar: dir.map((d, i) => ok(ps[i]) ? (d === 1 ? 0 : 1) : null) }, $fill: { state: fill }, $sh: sh };
    } });
  /* «Moving Average Colored EMA/SMA» de repo32 (Colored EMA /SMA): una EMA (grosor 3) y una SMA (grosor 1) del cierre; verde si
     sube, rojo si baja y azul si no cambia. Por defecto, como lo tiene Marcos: EMA 20 y SMA 8, las dos a la vista. */
  const CEMA_C = [["Color 0", "rgba(0,128,0,0.65)"], ["Color 1", "rgba(255,0,0,0.65)"], ["Color 2", "rgba(0,0,255,0.65)"]];
  def("CEMA", { name: "Moving Average Colored EMA/SMA", short: "Colored EMA /SMA", dlg: "Colored EMA /SMA", cat: "Tendencia", ov: true, prec: "price", tfable: false,
    desc: "EMA y SMA que cambian de color según suben o bajan.",
    inputs: [In.b("emaplot", "Show EMA on chart", true), In.i("len", "Ema Length", 20), In.b("smaplot", "Show SMA on chart", true), In.i("len2", "Sma Length", 8)],
    plots: [P("ema", "EMA", "#008000", { w: 3, cols: CEMA_C }), P("sma", "SMA", "#008000", { w: 1, cols: CEMA_C })],
    calc: (B, I) => {
      const n = B.length, c = M.src(B, "close"), e = I.emaplot ? M.ema(c, I.len) : NA(n), m = I.smaplot ? M.sma(c, I.len2) : NA(n);
      const ci = a => a.map((v, i) => !ok(v) ? null : i > 0 && ok(a[i - 1]) ? (v > a[i - 1] ? 0 : v < a[i - 1] ? 1 : 2) : 2); /* como Pine: sin valor anterior, azul */
      return { ema: e, sma: m, $ci: { ema: ci(e), sma: ci(m) } };
    } });
  def("ALLIGATOR", { name: "Alligator de Williams", short: "Alligator", cat: "Tendencia", ov: true, prec: "price", desc: "Tres medias desplazadas: cuando se abren, hay tendencia.",
    inputs: [In.i("jaw", "Longitud de la mandíbula", 13), In.i("teeth", "Longitud de los dientes", 8), In.i("lips", "Longitud de los labios", 5), In.i("jawOff", "Desplazamiento de la mandíbula", 8, { min: 0 }), In.i("teethOff", "Desplazamiento de los dientes", 5, { min: 0 }), In.i("lipsOff", "Desplazamiento de los labios", 3, { min: 0 })],
    plots: [P("jaw", "Mandíbula", "#2962FF", { offKey: "jawOff" }), P("teeth", "Dientes", "#E91E63", { offKey: "teethOff" }), P("lips", "Labios", "#66BB6A", { offKey: "lipsOff" })],
    calc: (B, I) => { const a = M.src(B, "hl2"); return { jaw: M.rma(a, I.jaw), teeth: M.rma(a, I.teeth), lips: M.rma(a, I.lips) }; } });
  def("CKSTOP", { name: "Chande Kroll Stop", short: "CKS", cat: "Tendencia", ov: true, prec: "price", desc: "Dónde poner el stop según la volatilidad.",
    inputs: [In.i("p", "Longitud del ATR", 10), In.f("x", "Multiplicador del ATR", 1), In.i("q", "Longitud del stop", 9)],
    plots: [P("sl", "Stop largo", "#2962FF"), P("ss", "Stop corto", "#FF6D00")],
    calc: (B, I) => { const atr = M.atr(B, I.p), hs = M.op(M.highest(B.map(b => b.high), I.p), atr, (h, a) => h - I.x * a), ls = M.op(M.lowest(B.map(b => b.low), I.p), atr, (l, a) => l + I.x * a); return { ss: M.highest(hs, I.q), sl: M.lowest(ls, I.q) }; } });
  def("VSTOP", { name: "Stop de volatilidad", short: "VStop", cat: "Tendencia", ov: true, prec: "price", desc: "Stop que sigue al precio a una distancia de ATR.",
    inputs: [In.i("len", "Longitud", 20), In.s("src"), In.f("mult", "Multiplicador", 2, { step: 0.1 })],
    plots: [P("vs", "Stop de volatilidad", null, { type: "cross", cols: [["Tendencia alcista", "#009688"], ["Tendencia bajista", "#F44336"]] })],
    calc: (B, I) => {
      const a = M.src(B, I.src), atr = M.atr(B, I.len), tr = M.tr(B), n = B.length, r = NA(n), ci = NA(n);
      let max = a[0], min = a[0], upT = true, stop = null;
      for (let i = 0; i < n; i++) {
        const atrM = (ok(atr[i]) ? atr[i] : tr[i]) * I.mult; max = Math.max(max, a[i]); min = Math.min(min, a[i]);
        stop = stop == null ? a[i] - atrM : (upT ? Math.max(stop, max - atrM) : Math.min(stop, min + atrM));
        const nu = a[i] - stop >= 0; if (nu !== upT) { max = a[i]; min = a[i]; stop = nu ? max - atrM : min + atrM; }
        upT = nu; r[i] = stop; ci[i] = upT ? 0 : 1;
      }
      return { vs: r, $ci: { vs: ci } };
    } });
  def("AROON", { name: "Aroon", short: "Aroon", cat: "Tendencia", ov: false, prec: 2, desc: "Cuánto hace del último máximo y del último mínimo.",
    inputs: [In.i("len", "Longitud", 14)], plots: [P("up", "Aroon alcista", "#FF6D00"), P("dn", "Aroon bajista", "#2962FF")],
    calc: (B, I) => ({ up: M.map(M.hbars(B.map(b => b.high), I.len + 1), x => 100 * (x + I.len) / I.len), dn: M.map(M.lbars(B.map(b => b.low), I.len + 1), x => 100 * (x + I.len) / I.len) }) });
  const dmi = (B, di, ax) => {
    const n = B.length, pdm = NA(n), mdm = NA(n);
    for (let i = 1; i < n; i++) { const u = B[i].high - B[i - 1].high, d = B[i - 1].low - B[i].low; pdm[i] = u > d && u > 0 ? u : 0; mdm[i] = d > u && d > 0 ? d : 0; }
    const tr = M.rma(M.tr(B).map((x, i) => i ? x : null), di), plus = M.op(M.rma(pdm, di), tr, (x, t) => t ? 100 * x / t : null), minus = M.op(M.rma(mdm, di), tr, (x, t) => t ? 100 * x / t : null);
    const adx = M.map(M.rma(M.op(plus, minus, (p, m) => Math.abs(p - m) / (p + m === 0 ? 1 : p + m)), ax), x => 100 * x);
    return { plus, minus, adx };
  };
  def("ADX", { name: "Índice direccional medio", short: "ADX", cat: "Tendencia", ov: false, prec: 2, desc: "Fuerza de la tendencia, sin su dirección.",
    inputs: [In.i("adxLen", "Suavizado del ADX", 14), In.i("diLen", "Longitud del DI", 14)], plots: [P("adx", "ADX", "#FF5252")],
    calc: (B, I) => ({ adx: dmi(B, I.diLen, I.adxLen).adx }) });
  def("DMI", { name: "Índice de movimiento direccional", short: "DMI", cat: "Tendencia", ov: false, prec: 2, desc: "Fuerza de la tendencia (ADX) y su dirección (+DI y −DI).",
    inputs: [In.i("adxLen", "Suavizado del ADX", 14, { max: 50 }), In.i("diLen", "Longitud del DI", 14)], plots: [P("adx", "ADX", "#F50057"), P("plus", "+DI", "#2962FF"), P("minus", "−DI", "#FF6D00")],
    calc: (B, I) => dmi(B, I.diLen, I.adxLen), mig: p => p && p.length ? [{ diLen: p[0], adxLen: p[1] && p[1] > 1 ? p[1] : 14 }] : null });
  def("VORTEX", { name: "Indicador de vórtice", short: "VI", cat: "Tendencia", ov: false, prec: 4, desc: "Movimiento hacia arriba frente a hacia abajo.",
    inputs: [In.i("len", "Longitud", 14, { min: 2 })], plots: [P("vip", "VI +", "#2962FF"), P("vim", "VI −", "#E91E63")],
    calc: (B, I) => { const vp = B.map((b, i) => i ? Math.abs(b.high - B[i - 1].low) : null), vm = B.map((b, i) => i ? Math.abs(b.low - B[i - 1].high) : null), str = M.sum(M.tr(B).map((x, i) => i ? x : null), I.len);
      return { vip: M.op(M.sum(vp, I.len), str, (x, s) => s ? x / s : null), vim: M.op(M.sum(vm, I.len), str, (x, s) => s ? x / s : null) }; } });

  /* ----- osciladores ----- */
  const zoneFills = (plot, hi, lo) => [FI("ob", "Relleno de degradado de sobrecompra", plot, null, "rgba(76,175,80,1)", { zone: { lv: hi.lv, ext: hi.ext } }),
    FI("os", "Relleno de degradado de sobreventa", plot, null, "rgba(255,82,82,1)", { zone: { lv: lo.lv, ext: lo.ext } })];
  def("RSI", { name: "Índice de fuerza relativa", short: "RSI", cat: "Osciladores", ov: false, prec: 2, desc: "Sobrecompra y sobreventa de 0 a 100.",
    inputs: [In.g("Configuración del RSI"), In.i("len", "Longitud del RSI", 14), In.s("src"), In.b("div", "Calcular la divergencia", false)].concat(smoothIn(14, "SMA")),
    plots: [P("rsi", "RSI", "#7E57C2")].concat(smoothPlots("RSI"), [P("bull", "Alcista regular", null, { w: 2, cols: [["Alcista regular", "#4CAF50"]] }), P("bear", "Bajista regular", null, { w: 2, cols: [["Bajista regular", "#FF5252"]] })]),
    hlines: [H("up", "Banda superior del RSI", 70), H("mid", "Banda media del RSI", 50, MID), H("dn", "Banda inferior del RSI", 30)],
    fills: [FI("bg", "Relleno del fondo del RSI", "h:up", "h:dn", "rgba(126,87,194,0.1)"), smoothFill()].concat(zoneFills("rsi", { lv: 70, ext: 100 }, { lv: 30, ext: 0 })),
    shapes: [{ id: "bullL", t: "Etiqueta alcista regular", c: "#4CAF50", kind: "labelUp", text: "Alcista" }, { id: "bearL", t: "Etiqueta bajista regular", c: "#FF5252", kind: "labelDown", text: "Bajista" }],
    calc: (B, I) => {
      const a = M.src(B, I.src), rsi = M.rsi(a, I.len), R = smoothCalc({ rsi }, rsi, I, B);
      if (I.div) Object.assign(R, divergence(B, rsi));
      return R;
    }, mig: p => p && p.length ? [{ len: p[0] }] : null });
  function divergence(B, osc) { // como el RSI de TradingView: pivotes de 5 y 5 velas, entre 5 y 60 velas
    const L = 5, Rr = 5, lo = 5, hi = 60, n = B.length, pl = M.pivots(osc, L, Rr, false), ph = M.pivots(osc, L, Rr, true);
    const bull = NA(n), bear = NA(n), cb = NA(n), cs = NA(n), sh = { bullL: [], bearL: [] };
    let lastL = null, lastH = null;
    for (let i = 0; i < n; i++) {
      if (pl[i]) { if (lastL != null && i - lastL >= lo && i - lastL <= hi && osc[i] > osc[lastL] && B[i].low < B[lastL].low) { bull[lastL] = osc[lastL]; cb[lastL] = -1; bull[i] = osc[i]; cb[i] = 0; sh.bullL.push({ i, v: osc[i] }); } else { bull[i] = osc[i]; cb[i] = -1; } lastL = i; }
      if (ph[i]) { if (lastH != null && i - lastH >= lo && i - lastH <= hi && osc[i] < osc[lastH] && B[i].high > B[lastH].high) { bear[lastH] = osc[lastH]; cs[lastH] = -1; bear[i] = osc[i]; cs[i] = 0; sh.bearL.push({ i, v: osc[i] }); } else { bear[i] = osc[i]; cs[i] = -1; } lastH = i; }
    }
    return { bull, bear, $ci: { bull: cb, bear: cs }, $sh: sh };
  }
  def("MACD", { name: "MACD", short: "MACD", cat: "Osciladores", ov: false, prec: "price+", desc: "Cruce de medias y su histograma.",
    inputs: [In.i("fast", "Longitud rápida", 12), In.i("slow", "Longitud lenta", 26), In.s("src"), In.i("sig", "Suavizado de la señal", 9, { max: 50 }), In.o("oscT", "Tipo de media del oscilador", "EMA", [["SMA", "SMA"], ["EMA", "EMA"]], { sl: false }), In.o("sigT", "Tipo de media de la señal", "EMA", [["SMA", "SMA"], ["EMA", "EMA"]], { sl: false })],
    plots: [P("hist", "Histograma", null, { type: "cols", cols: [["Crece por encima", "#26A69A"], ["Cae por encima", "#B2DFDB"], ["Crece por debajo", "#FFCDD2"], ["Cae por debajo", "#FF5252"]] }), P("macd", "MACD", "#2962FF"), P("signal", "Señal", "#FF6D00")],
    hlines: [H("zero", "Línea cero", 0, MID)],
    calc: (B, I) => {
      const a = M.src(B, I.src), f = I.oscT === "SMA" ? M.sma(a, I.fast) : M.ema(a, I.fast), s = I.oscT === "SMA" ? M.sma(a, I.slow) : M.ema(a, I.slow), macd = M.op(f, s, (x, y) => x - y);
      const signal = I.sigT === "SMA" ? M.sma(macd, I.sig) : M.ema(macd, I.sig), hist = M.op(macd, signal, (x, y) => x - y);
      return { macd, signal, hist, $ci: { hist: hist.map((h, i) => !ok(h) ? null : h >= 0 ? (ok(hist[i - 1]) && hist[i - 1] < h ? 0 : 1) : (ok(hist[i - 1]) && hist[i - 1] < h ? 2 : 3)) } };
    }, mig: p => p && p.length >= 3 ? [{ fast: p[0], slow: p[1], sig: p[2] }] : null });
  def("STOCH", { name: "Estocástico", short: "Stoch", cat: "Osciladores", ov: false, prec: 2, desc: "Dónde cierra el precio dentro de su rango (%K y %D).",
    inputs: [In.i("k", "Longitud de %K", 14), In.i("sk", "Suavizado de %K", 1), In.i("d", "Suavizado de %D", 3)], plots: [P("k", "%K", "#2962FF"), P("d", "%D", "#FF6D00")], ...bands3(80, 50, 20),
    calc: (B, I) => { const k = M.sma(M.stoch(B.map(b => b.close), B.map(b => b.high), B.map(b => b.low), I.k), I.sk); return { k, d: M.sma(k, I.d) }; } });
  def("STOCHRSI", { name: "RSI estocástico", short: "Stoch RSI", cat: "Osciladores", ov: false, prec: 2, desc: "Estocástico aplicado al RSI.",
    inputs: [In.i("k", "K", 3), In.i("d", "D", 3), In.i("rsiLen", "Longitud del RSI", 14), In.i("stLen", "Longitud del estocástico", 14), In.s("src", "Fuente del RSI")],
    plots: [P("k", "K", "#2962FF"), P("d", "D", "#FF6D00")], ...bands3(80, 50, 20),
    calc: (B, I) => { const r = M.rsi(M.src(B, I.src), I.rsiLen), k = M.sma(M.stoch(r, r, r, I.stLen), I.k); return { k, d: M.sma(k, I.d) }; },
    mig: p => p && p.length >= 4 ? [{ rsiLen: p[0], stLen: p[1], k: p[2], d: p[3] }] : null });
  def("CCI", { name: "Índice de canal de materias primas", short: "CCI", cat: "Osciladores", ov: false, prec: 2, desc: "Distancia del precio a su media.",
    inputs: [In.i("len", "Longitud", 20), In.s("src", "Fuente", "hlc3"), In.g("Suavizado"), In.o("smT", "Tipo", "SMA", MA5, { sl: false }), In.i("smLen", "Longitud", 5, { sl: false })],
    plots: [P("cci", "CCI", "#2962FF"), P("sm", "Línea de suavizado", "#F37F20", { off: true })], hlines: [H("up", "Banda superior", 100), H("mid", "Banda media", 0, MID), H("dn", "Banda inferior", -100)],
    fills: [FI("bg", "Fondo", "h:up", "h:dn", "rgba(33,150,243,0.1)")],
    calc: (B, I) => { const a = M.src(B, I.src), m = M.sma(a, I.len), d = M.dev(a, I.len), cci = a.map((x, i) => ok(m[i]) && d[i] ? (x - m[i]) / (0.015 * d[i]) : null); return { cci, sm: M.ma(I.smT, cci, I.smLen, B) }; },
    mig: p => p && p.length ? [{ len: p[0] }] : null });
  def("WR", { name: "Rango porcentual de Williams", short: "%R", cat: "Osciladores", ov: false, prec: 2, desc: "Sobrecompra y sobreventa de 0 a −100.",
    inputs: [In.i("len", "Longitud", 14), In.s("src")], plots: [P("r", "%R", "#7E57C2")],
    hlines: [H("up", "Banda superior", -20), H("mid", "Banda media", -50, MID), H("dn", "Banda inferior", -80)],
    fills: [FI("bg", "Fondo", "h:up", "h:dn", "rgba(126,87,194,0.1)")].concat(zoneFills("r", { lv: -20, ext: 0 }, { lv: -80, ext: -100 })),
    calc: (B, I) => { const a = M.src(B, I.src), hh = M.highest(B.map(b => b.high), I.len), ll = M.lowest(B.map(b => b.low), I.len); return { r: a.map((x, i) => ok(hh[i]) && hh[i] - ll[i] ? 100 * (x - hh[i]) / (hh[i] - ll[i]) : null) }; },
    mig: p => p && p.length ? [{ len: p[0] }] : null });
  def("AO", { name: "Oscilador asombroso", short: "AO", cat: "Osciladores", ov: false, prec: "price+", desc: "Diferencia entre dos medias del precio medio.",
    plots: [P("ao", "AO", null, { type: "cols", cols: [["Crece", "#009688"], ["Cae", "#F44336"]] })], hlines: [H("zero", "Línea cero", 0, MID)],
    calc: B => { const a = M.src(B, "hl2"), ao = M.op(M.sma(a, 5), M.sma(a, 34), (x, y) => x - y); return { ao, $ci: { ao: ao.map((x, i) => ok(x) ? (ok(ao[i - 1]) && x - ao[i - 1] <= 0 ? 1 : 0) : null) } }; } });
  def("MTM", { name: "Momento", short: "Mom", cat: "Osciladores", ov: false, prec: "price+", desc: "Velocidad del cambio de precio.",
    inputs: [In.i("len", "Longitud", 10), In.s("src")], plots: [P("m", "Momento", "#2962FF")], calc: (B, I) => ({ m: M.change(M.src(B, I.src), I.len) }), mig: p => p && p.length ? [{ len: p[0] }] : null });
  def("ROC", { name: "Tasa de cambio", short: "ROC", cat: "Osciladores", ov: false, prec: 2, desc: "Cambio porcentual frente a hace n velas.",
    inputs: [In.i("len", "Longitud", 9), In.s("src")], plots: [P("roc", "ROC", "#2962FF")], hlines: [H("zero", "Línea cero", 0)],
    calc: (B, I) => { const a = M.src(B, I.src); return { roc: a.map((x, i) => i >= I.len && a[i - I.len] ? 100 * (x - a[i - I.len]) / a[i - I.len] : null) }; }, mig: p => p && p.length ? [{ len: p[0] }] : null });
  def("TRIX", { name: "TRIX", short: "TRIX", cat: "Osciladores", ov: false, prec: 2, desc: "Triple media exponencial suavizada.",
    inputs: [In.i("len", "Longitud", 18)], plots: [P("t", "TRIX", "#F44336")], hlines: [H("zero", "Cero", 0)],
    calc: (B, I) => { const l = B.map(b => Math.log(b.close)), e = M.ema(M.ema(M.ema(l, I.len), I.len), I.len); return { t: M.map(M.change(e), x => x * 10000) }; }, mig: p => p && p.length ? [{ len: p[0] }] : null });
  def("CMO", { name: "Oscilador de momento de Chande", short: "ChandeMO", cat: "Osciladores", ov: false, prec: 2, desc: "Momento de −100 a 100.",
    inputs: [In.i("len", "Longitud", 9), In.s("src")], plots: [P("c", "Chande MO", "#2962FF")], hlines: [H("zero", "Línea cero", 0)],
    calc: (B, I) => { const m = M.change(M.src(B, I.src)), a = M.sum(M.map(m, x => Math.max(x, 0)), I.len), b = M.sum(M.map(m, x => -Math.min(x, 0)), I.len); return { c: M.op(a, b, (x, y) => x + y ? 100 * (x - y) / (x + y) : 0) }; } });
  def("CHOP", { name: "Índice de choppiness", short: "CHOP", cat: "Osciladores", ov: false, prec: 2, desc: "Si el mercado está en rango (alto) o en tendencia (bajo).",
    inputs: [In.i("len", "Longitud", 14), In.off()], plots: [P("c", "CHOP", "#2962FF", { offKey: "off" })],
    hlines: [H("up", "Banda superior", 61.8), H("mid", "Banda media", 50, MID), H("dn", "Banda inferior", 38.2)], fills: [FI("bg", "Fondo", "h:up", "h:dn", "rgba(33,150,243,0.1)")],
    calc: (B, I) => { const s = M.sum(M.tr(B), I.len), hh = M.highest(B.map(b => b.high), I.len), ll = M.lowest(B.map(b => b.low), I.len); return { c: s.map((x, i) => ok(x) && hh[i] - ll[i] ? 100 * Math.log10(x / (hh[i] - ll[i])) / Math.log10(I.len) : null) }; } });
  const rocA = (a, n) => a.map((x, i) => i >= n && a[i - n] ? 100 * (x - a[i - n]) / a[i - n] : null);
  def("COPPOCK", { name: "Curva de Coppock", short: "Coppock", cat: "Osciladores", ov: false, prec: 2, desc: "Momento a largo plazo.",
    inputs: [In.i("wma", "Longitud de la WMA", 10), In.i("lr", "Longitud del ROC largo", 14), In.i("sr", "Longitud del ROC corto", 11)], plots: [P("c", "Curva de Coppock", "#2962FF")], hlines: [H("zero", "Línea cero", 0)],
    calc: (B, I) => { const a = B.map(b => b.close); return { c: M.wma(M.op(rocA(a, I.lr), rocA(a, I.sr), (x, y) => x + y), I.wma) }; } });
  def("DPO", { name: "Oscilador de precio sin tendencia", short: "DPO", cat: "Osciladores", ov: false, prec: "price+", desc: "Quita la tendencia para ver los ciclos.",
    inputs: [In.i("len", "Periodo", 21), In.b("cen", "Centrado", false)], plots: [P("d", "DPO", "#43A047", { offFn: I => I.cen ? -(Math.floor(I.len / 2) + 1) : 0 })], hlines: [H("zero", "Línea cero", 0)],
    calc: (B, I) => { const c = B.map(b => b.close), bb = Math.floor(I.len / 2) + 1, m = M.sma(c, I.len); return { d: I.cen ? c.map((x, i) => i >= bb && ok(m[i]) ? c[i - bb] - m[i] : null) : c.map((x, i) => ok(m[i - bb]) ? x - m[i - bb] : null) }; } });
  def("FISHER", { name: "Transformada de Fisher", short: "Fisher", cat: "Osciladores", ov: false, prec: 2, desc: "Convierte el precio en picos claros para ver los giros.",
    inputs: [In.i("len", "Longitud", 9)], plots: [P("f", "Fisher", "#2962FF"), P("t", "Disparador", "#FF6D00")],
    hlines: [H("h1", "1,5", 1.5, "#E91E63"), H("h2", "0,75", 0.75, "#787B86", "dotted"), H("h3", "0", 0, "#E91E63"), H("h4", "−0,75", -0.75, "#787B86", "dotted"), H("h5", "−1,5", -1.5, "#E91E63")],
    calc: (B, I) => { const a = M.src(B, "hl2"), hh = M.highest(a, I.len), ll = M.lowest(a, I.len), n = a.length, f = NA(n), t = NA(n); let v = 0, f1 = 0;
      for (let i = 0; i < n; i++) { if (!ok(hh[i])) continue; v = .66 * ((a[i] - ll[i]) / (hh[i] - ll[i] || 1) - .5) + .67 * v; v = v > .99 ? .999 : v < -.99 ? -.999 : v; const prev = f1; f1 = .5 * Math.log((1 + v) / (1 - v)) + .5 * f1; f[i] = f1; t[i] = prev; } return { f, t }; } });
  def("KST", { name: "Know Sure Thing", short: "KST", cat: "Osciladores", ov: false, prec: 2, desc: "Momento combinado de cuatro plazos.",
    inputs: [In.i("r1", "Longitud del ROC n.º 1", 10), In.i("r2", "Longitud del ROC n.º 2", 15), In.i("r3", "Longitud del ROC n.º 3", 20), In.i("r4", "Longitud del ROC n.º 4", 30), In.i("s1", "Longitud de la SMA n.º 1", 10), In.i("s2", "Longitud de la SMA n.º 2", 10), In.i("s3", "Longitud de la SMA n.º 3", 10), In.i("s4", "Longitud de la SMA n.º 4", 15), In.i("sig", "Longitud de la señal", 9)],
    plots: [P("k", "KST", "#089981"), P("s", "Señal", "#F23645")], hlines: [H("zero", "Cero", 0)],
    calc: (B, I) => { const c = B.map(b => b.close), sr = (r, s) => M.sma(rocA(c, r), s), a = [sr(I.r1, I.s1), sr(I.r2, I.s2), sr(I.r3, I.s3), sr(I.r4, I.s4)];
      const k = c.map((_, i) => a.every(x => ok(x[i])) ? a[0][i] + 2 * a[1][i] + 3 * a[2][i] + 4 * a[3][i] : null); return { k, s: M.sma(k, I.sig) }; } });
  def("PPO", { name: "Oscilador de precio", short: "PPO", cat: "Osciladores", ov: false, prec: 2, desc: "Diferencia en % entre una media corta y una larga.",
    inputs: [In.i("short", "Longitud corta", 10), In.i("long", "Longitud larga", 21), In.s("src"), In.b("exp", "Exponencial", false)], plots: [P("o", "OSC", "#089981")], hlines: [H("zero", "Línea cero", 0)],
    calc: (B, I) => { const a = M.src(B, I.src), f = I.exp ? M.ema : M.sma; return { o: M.op(f(a, I.short), f(a, I.long), (s, l) => l ? (s - l) / l * 100 : null) }; } });
  def("RVGI", { name: "Índice de vigor relativo", short: "RVGI", cat: "Osciladores", ov: false, prec: 4, desc: "Si las velas cierran con fuerza respecto a su apertura.",
    inputs: [In.i("len", "Longitud", 10)], plots: [P("r", "RVGI", "#008000"), P("s", "Señal", "#FF0000")],
    calc: (B, I) => { const r = M.op(M.sum(M.swma(B.map(b => b.close - b.open)), I.len), M.sum(M.swma(B.map(b => b.high - b.low)), I.len), (x, y) => y ? x / y : null); return { r, s: M.swma(r) }; } });
  def("RVI", { name: "Índice de volatilidad relativa", short: "RVI", cat: "Volatilidad", ov: false, prec: 2, desc: "Hacia dónde va la volatilidad, de 0 a 100.",
    inputs: [In.i("len", "Longitud", 10), In.s("src"), In.off()], plots: [P("r", "RVI", "#7E57C2", { offKey: "off" })], ...bands3(80, 50, 20, "rgba(126,87,194,0.1)"),
    calc: (B, I) => { const a = M.src(B, I.src), sd = M.stdev(a, I.len), ch = M.change(a), u = M.ema(sd.map((x, i) => ok(x) && ok(ch[i]) ? (ch[i] <= 0 ? 0 : x) : null), 14), d = M.ema(sd.map((x, i) => ok(x) && ok(ch[i]) ? (ch[i] > 0 ? 0 : x) : null), 14); return { r: M.op(u, d, (x, y) => x + y ? x / (x + y) * 100 : null) }; } });
  def("SMI", { name: "Índice de momento estocástico", short: "SMI", cat: "Osciladores", ov: false, prec: 2, desc: "Estocástico centrado en cero, más suave.",
    inputs: [In.i("k", "Longitud de %K", 10), In.i("d", "Longitud de %D", 3), In.i("e", "Longitud de la EMA", 3)], plots: [P("s", "SMI", "#2962FF"), P("e", "EMA basada en SMI", "#FF6D00")],
    hlines: [H("up", "Banda superior", 40), H("dn", "Banda inferior", -40)], fills: [FI("bg", "Fondo", "h:up", "h:dn", "rgba(33,150,243,0.1)")],
    calc: (B, I) => { const hh = M.highest(B.map(b => b.high), I.k), ll = M.lowest(B.map(b => b.low), I.k), ee = (a, n) => M.ema(M.ema(a, n), n);
      const s = M.op(ee(B.map((b, i) => ok(hh[i]) ? b.close - (hh[i] + ll[i]) / 2 : null), I.d), ee(M.op(hh, ll, (x, y) => x - y), I.d), (x, y) => y ? 200 * (x / y) : null); return { s, e: M.ema(s, I.e) }; } });
  def("TSI", { name: "Índice de fuerza verdadera", short: "TSI", cat: "Osciladores", ov: false, prec: 4, desc: "Momento doblemente suavizado con su señal.",
    inputs: [In.i("long", "Longitud larga", 25), In.i("short", "Longitud corta", 13), In.i("sig", "Longitud de la señal", 13)], plots: [P("t", "Índice de fuerza verdadera", "#2962FF"), P("s", "Señal", "#E91E63")], hlines: [H("zero", "Cero", 0)],
    calc: (B, I) => { const pc = M.change(B.map(b => b.close)), ds = a => M.ema(M.ema(a, I.long), I.short), t = M.op(ds(pc), ds(M.map(pc, Math.abs)), (x, y) => y ? 100 * x / y : null); return { t, s: M.ema(t, I.sig) }; } });
  def("UO", { name: "Oscilador definitivo", short: "UO", cat: "Osciladores", ov: false, prec: 2, desc: "Momento de tres plazos a la vez.",
    inputs: [In.i("f", "Longitud rápida", 7), In.i("m", "Longitud media", 14), In.i("s", "Longitud lenta", 28)], plots: [P("u", "UO", "#F44336")],
    calc: (B, I) => { const hi = B.map((b, i) => Math.max(b.high, i ? B[i - 1].close : b.high)), lo = B.map((b, i) => Math.min(b.low, i ? B[i - 1].close : b.low)), bp = B.map((b, i) => b.close - lo[i]), tr = hi.map((h, i) => h - lo[i]);
      const av = n => M.op(M.sum(bp, n), M.sum(tr, n), (x, y) => y ? x / y : null), a = av(I.f), b = av(I.m), c = av(I.s); return { u: a.map((x, i) => ok(x) && ok(b[i]) && ok(c[i]) ? 100 * (4 * x + 2 * b[i] + c[i]) / 7 : null) }; } });
  def("CRSI", { name: "Connors RSI", short: "CRSI", cat: "Osciladores", ov: false, prec: 2, desc: "Media de tres medidas: RSI corto, rachas y tamaño del cambio.",
    inputs: [In.i("rsi", "Longitud del RSI", 3), In.i("ud", "Longitud de subidas y bajadas", 2), In.i("roc", "Longitud del ROC", 100)], plots: [P("c", "CRSI", "#2962FF")], ...bands3(70, 50, 30),
    calc: (B, I) => { const c = B.map(b => b.close), n = c.length, st = NA(n); let s = 0; for (let i = 0; i < n; i++) { if (!i) { st[i] = 0; continue; } s = c[i] === c[i - 1] ? 0 : c[i] > c[i - 1] ? (s <= 0 ? 1 : s + 1) : (s >= 0 ? -1 : s - 1); st[i] = s; }
      const r1 = M.rsi(c, I.rsi), r2 = M.rsi(st, I.ud), rc = rocA(c, 1), pr = rc.map((x, i) => { if (!ok(x) || i < I.roc) return null; let k = 0; for (let j = 1; j <= I.roc; j++) if (ok(rc[i - j]) && rc[i - j] < x) k++; return 100 * k / I.roc; });
      return { c: c.map((_, i) => ok(r1[i]) && ok(r2[i]) && ok(pr[i]) ? (r1[i] + r2[i] + pr[i]) / 3 : null) }; } });
  def("BBP", { name: "Bull Bear Power", short: "BBPower", cat: "Osciladores", ov: false, prec: "price+", desc: "Fuerza de compradores y vendedores frente a una EMA.",
    inputs: [In.i("len", "Longitud", 13)], plots: [P("p", "BBPower", null, { type: "cols", cols: [["Positivo", "#089981"], ["Negativo", "#F23645"]] })],
    calc: (B, I) => { const e = M.ema(B.map(b => b.close), I.len), p = B.map((b, i) => ok(e[i]) ? b.high - e[i] + b.low - e[i] : null); return { p, $ci: { p: p.map(x => ok(x) ? (x >= 0 ? 0 : 1) : null) } }; } });
  def("BOP", { name: "Balance de poder", short: "BOP", cat: "Osciladores", ov: false, prec: 2, desc: "Quién domina cada vela: compradores (arriba) o vendedores (abajo).",
    plots: [P("b", "BOP", "#FF5252")], calc: B => ({ b: B.map(b => b.high - b.low ? (b.close - b.open) / (b.high - b.low) : 0) }) });
  def("MASSI", { name: "Índice de masa", short: "Mass Index", cat: "Volatilidad", ov: false, prec: 2, desc: "Avisa de giros cuando el rango se ensancha.",
    inputs: [In.i("len", "Longitud", 10)], plots: [P("m", "Índice de masa", "#2962FF")],
    calc: (B, I) => { const sp = B.map(b => b.high - b.low), e1 = M.ema(sp, 9), e2 = M.ema(e1, 9); return { m: M.sum(M.op(e1, e2, (x, y) => y ? x / y : null), I.len) }; } });

  /* ----- volatilidad ----- */
  def("ATR", { name: "Rango verdadero medio", short: "ATR", cat: "Volatilidad", ov: false, prec: "price", desc: "Cuánto se mueve el precio de media.",
    inputs: [In.i("len", "Longitud", 14), In.o("sm", "Suavizado", "RMA", [["RMA", "RMA"], ["SMA", "SMA"], ["EMA", "EMA"], ["WMA", "WMA"]])], plots: [P("a", "ATR", "#B71C1C")],
    calc: (B, I) => { const tr = M.tr(B); return { a: I.sm === "SMA" ? M.sma(tr, I.len) : I.sm === "EMA" ? M.ema(tr, I.len) : I.sm === "WMA" ? M.wma(tr, I.len) : M.rma(tr, I.len) }; }, mig: p => p && p.length ? [{ len: p[0] }] : null });
  def("ADR", { name: "Rango diario medio", short: "ADR", cat: "Volatilidad", ov: false, prec: "price", desc: "Media del máximo menos el mínimo de cada vela.",
    inputs: [In.i("len", "Longitud", 14)], plots: [P("a", "ADR", "#2962FF")], calc: (B, I) => ({ a: M.sma(B.map(b => b.high - b.low), I.len) }) });
  def("HV", { name: "Volatilidad histórica", short: "HV", cat: "Volatilidad", ov: false, prec: 2, desc: "Volatilidad anualizada de los cierres, en %.",
    inputs: [In.i("len", "Longitud", 10)], plots: [P("h", "HV", "#2962FF")],
    calc: (B, I, C) => { const lr = B.map((b, i) => i && B[i - 1].close ? Math.log(b.close / B[i - 1].close) : null), per = (U.TF_MS[C.tf] || 0) <= 864e5 ? 1 : 7; return { h: M.map(M.stdev(lr, I.len), x => 100 * x * Math.sqrt(365 / per)) }; } });
  def("STDEV", { name: "Desviación estándar", short: "StdDev", cat: "Volatilidad", ov: false, prec: "price", desc: "Cuánto se separan los precios de su media.",
    inputs: [In.i("len", "Longitud", 20), In.s("src")], plots: [P("s", "StDev", "#2962FF")], calc: (B, I) => ({ s: M.stdev(M.src(B, I.src), I.len) }) });

  /* ----- volumen ----- */
  def("VOL", { tfable: false, name: "Volumen", short: "Vol", cat: "Volumen", ov: false, prec: 0, big: true, desc: "Volumen de cada vela (en divisas, el de tu bróker o ticks).",
    inputs: [In.i("maLen", "Longitud de la media", 20), In.b("prev", "Color según el cierre anterior", false)],
    plots: [P("v", "Volumen", null, { type: "cols", cols: [["Bajando", "rgba(247,82,95,0.5)"], ["Subiendo", "rgba(34,171,148,0.5)"]] }), P("ma", "Media del volumen", "#2196F3", { off: true })],
    calc: (B, I) => { const v = B.map(b => +b.volume || 0); return { v, ma: M.sma(v, I.maLen), $ci: { v: B.map((b, i) => (I.prev ? (i && b.close < B[i - 1].close) : b.close < b.open) ? 0 : 1) } }; },
    mig: () => [{}] });
  def("OBV", { name: "Volumen en balance", short: "OBV", cat: "Volumen", ov: false, prec: 0, big: true, desc: "Suma el volumen de las velas alcistas y resta el de las bajistas.",
    inputs: smoothIn(9), plots: [P("o", "OnBalanceVolume", "#2962FF")].concat(smoothPlots("OBV")), fills: [smoothFill()],
    calc: (B, I) => { const v = M.vol(B), o = M.cum(B.map((b, i) => i ? Math.sign(b.close - B[i - 1].close) * v[i] : 0)); return smoothCalc({ o }, o, I, B); }, mig: () => [{}] });
  def("PVT", { name: "Tendencia de precio y volumen", short: "PVT", cat: "Volumen", ov: false, prec: 0, big: true, desc: "Volumen ponderado por el cambio de precio.",
    plots: [P("p", "PVT", "#2962FF")], calc: B => { const v = M.vol(B); return { p: M.cum(B.map((b, i) => i && B[i - 1].close ? (b.close - B[i - 1].close) / B[i - 1].close * v[i] : 0)) }; }, mig: () => [{}] });
  def("MFI", { name: "Índice de flujo de dinero", short: "MFI", cat: "Volumen", ov: false, prec: 2, desc: "Un RSI que tiene en cuenta el volumen.",
    inputs: [In.i("len", "Longitud", 14)], plots: [P("m", "MF", "#7E57C2")], hlines: [H("up", "Sobrecompra", 80), H("mid", "Banda media", 50, MID), H("dn", "Sobreventa", 20)],
    fills: [FI("bg", "Fondo", "h:up", "h:dn", "rgba(126,87,194,0.1)")],
    calc: (B, I) => { const s = M.src(B, "hlc3"), v = M.vol(B), c = M.change(s), up = M.sum(s.map((x, i) => ok(c[i]) ? (c[i] <= 0 ? 0 : x * v[i]) : null), I.len), dn = M.sum(s.map((x, i) => ok(c[i]) ? (c[i] >= 0 ? 0 : x * v[i]) : null), I.len);
      return { m: M.op(up, dn, (u, d) => d === 0 ? 100 : 100 - 100 / (1 + u / d)) }; }, mig: p => p && p.length ? [{ len: p[0] }] : null });
  def("EMV", { name: "Facilidad de movimiento", short: "EOM", cat: "Volumen", ov: false, prec: 4, desc: "Lo que le cuesta al precio moverse.",
    inputs: [In.i("len", "Longitud", 14), In.i("div", "Divisor", 10000)], plots: [P("e", "EOM", "#43A047")],
    calc: (B, I) => { const v = M.vol(B), hl = M.change(M.src(B, "hl2")); return { e: M.sma(B.map((b, i) => ok(hl[i]) && v[i] ? I.div * hl[i] * (b.high - b.low) / v[i] : null), I.len) }; }, mig: p => p && p.length ? [{ len: p[0] }] : null });
  def("CMF", { name: "Flujo de dinero de Chaikin", short: "CMF", cat: "Volumen", ov: false, prec: 2, desc: "Presión compradora o vendedora con el volumen.",
    inputs: [In.i("len", "Longitud", 20)], plots: [P("m", "MF", "#43A047")], hlines: [H("zero", "Cero", 0)],
    calc: (B, I) => ({ m: M.op(M.sum(M.ad(B), I.len), M.sum(M.vol(B), I.len), (x, y) => y ? x / y : null) }) });
  def("CHOSC", { name: "Oscilador de Chaikin", short: "Chaikin Osc", cat: "Volumen", ov: false, prec: 0, big: true, desc: "Momento de la línea de acumulación/distribución.",
    inputs: [In.i("short", "Longitud rápida", 3), In.i("long", "Longitud lenta", 10)], plots: [P("o", "Oscilador de Chaikin", "#EC407A")], hlines: [H("zero", "Cero", 0)],
    calc: (B, I) => { const a = M.cum(M.ad(B)); return { o: M.op(M.ema(a, I.short), M.ema(a, I.long), (x, y) => x - y) }; } });
  def("AD", { name: "Acumulación/distribución", short: "Accum/Dist", cat: "Volumen", ov: false, prec: 0, big: true, desc: "Suma el volumen según dónde cierra cada vela en su rango.",
    plots: [P("a", "Acumulación/distribución", "#999915")], calc: B => ({ a: M.cum(M.ad(B)) }) });
  def("EFI", { name: "Índice de fuerza de Elder", short: "EFI", cat: "Volumen", ov: false, prec: 0, big: true, desc: "Cambio de precio por volumen, suavizado.",
    inputs: [In.i("len", "Longitud", 13)], plots: [P("e", "Índice de fuerza de Elder", "#F44336")], hlines: [H("zero", "Cero", 0)],
    calc: (B, I) => { const v = M.vol(B); return { e: M.ema(B.map((b, i) => i ? (b.close - B[i - 1].close) * v[i] : null), I.len) }; } });
  def("KLINGER", { name: "Oscilador de Klinger", short: "KVO", cat: "Volumen", ov: false, prec: 0, big: true, desc: "Flujo de volumen a largo plazo con su señal.",
    plots: [P("k", "Oscilador de Klinger", "#2962FF"), P("s", "Señal", "#43A047")],
    calc: B => { const v = M.vol(B), c = M.change(M.src(B, "hlc3")), sv = v.map((x, i) => ok(c[i]) ? (c[i] >= 0 ? x : -x) : null), k = M.op(M.ema(sv, 34), M.ema(sv, 55), (x, y) => x - y); return { k, s: M.ema(k, 13) }; } });
  def("NETVOL", { name: "Volumen neto", short: "Net Volume", cat: "Volumen", ov: false, prec: 0, big: true, desc: "Volumen de las velas que suben menos el de las que bajan.",
    inputs: [In.s("src")], plots: [P("n", "Volumen neto", "#2962FF")],
    calc: (B, I) => { const a = M.src(B, I.src), v = M.vol(B); return { n: a.map((x, i) => i ? (x > a[i - 1] ? v[i] : x < a[i - 1] ? -v[i] : 0) : null) }; } });
  def("VOLOSC", { name: "Oscilador de volumen", short: "Volume Osc", cat: "Volumen", ov: false, prec: 2, desc: "Diferencia en % entre dos medias del volumen.",
    inputs: [In.i("short", "Longitud corta", 5), In.i("long", "Longitud larga", 10)], plots: [P("o", "Oscilador de volumen", "#2962FF")], hlines: [H("zero", "Cero", 0)],
    calc: (B, I) => { const v = M.vol(B); return { o: M.op(M.ema(v, I.short), M.ema(v, I.long), (s, l) => l ? 100 * (s - l) / l : null) }; } });
  const ANCH = [["Session", "Sesión"], ["Week", "Semana"], ["Month", "Mes"], ["Quarter", "Trimestre"], ["Year", "Año"], ["Decade", "Década"], ["Century", "Siglo"]];
  const anchorKey = (ts, a) => { const d = new Date(ts), y = d.getUTCFullYear(), m = d.getUTCMonth();
    if (a === "Week") { const t = Date.UTC(y, m, d.getUTCDate()), wd = (d.getUTCDay() + 6) % 7; return "w" + (t - wd * 864e5); }
    return a === "Month" ? y * 12 + m : a === "Quarter" ? y * 4 + Math.floor(m / 3) : a === "Year" ? y : a === "Decade" ? Math.floor(y / 10) : a === "Century" ? Math.floor(y / 100) : y * 1000 + Math.floor(Date.UTC(y, m, d.getUTCDate()) / 864e5) % 1000; };
  def("VWAP", { tfable: false, name: "Precio medio ponderado por volumen", short: "VWAP", cat: "Tendencia", ov: true, prec: "price", desc: "Precio medio de la sesión pesado por el volumen (sin volumen real, cada vela pesa igual).",
    inputs: [In.b("hide", "Ocultar el VWAP en 1D o más", false), In.o("anchor", "Periodo de anclaje", "Session", ANCH), In.s("src", "Fuente", "hlc3"), In.off(),
      In.g("Configuración de las bandas"), In.o("mode", "Modo de cálculo de las bandas", "Standard Deviation", [["Standard Deviation", "Desviación estándar"], ["Percentage", "Porcentaje"]], { sl: false }),
      In.b("b1", "Banda n.º 1", true), In.f("m1", "Multiplicador de la banda n.º 1", 1, { min: 0, step: 0.5, sl: false }), In.b("b2", "Banda n.º 2", false), In.f("m2", "Multiplicador de la banda n.º 2", 2, { min: 0, step: 0.5, sl: false }), In.b("b3", "Banda n.º 3", false), In.f("m3", "Multiplicador de la banda n.º 3", 3, { min: 0, step: 0.5, sl: false })],
    plots: [P("vw", "VWAP", "#2962FF", { offKey: "off" }), P("u1", "Banda superior n.º 1", "#4CAF50", { offKey: "off" }), P("l1", "Banda inferior n.º 1", "#4CAF50", { offKey: "off" }), P("u2", "Banda superior n.º 2", "#808000", { offKey: "off" }), P("l2", "Banda inferior n.º 2", "#808000", { offKey: "off" }), P("u3", "Banda superior n.º 3", "#00897B", { offKey: "off" }), P("l3", "Banda inferior n.º 3", "#00897B", { offKey: "off" })],
    fills: [FI("f1", "Relleno de las bandas n.º 1", "u1", "l1", "rgba(76,175,80,0.05)"), FI("f2", "Relleno de las bandas n.º 2", "u2", "l2", "rgba(128,128,0,0.05)"), FI("f3", "Relleno de las bandas n.º 3", "u3", "l3", "rgba(0,137,123,0.05)")],
    calc: (B, I, C) => {
      const n = B.length, R = { vw: NA(n), u1: NA(n), l1: NA(n), u2: NA(n), l2: NA(n), u3: NA(n), l3: NA(n) };
      if (I.hide && (U.TF_MS[C.tf] || 0) >= 864e5) return R;
      const a = M.src(B, I.src), v = M.vol(B); let key = null, sv = 0, spv = 0, sp2 = 0;
      for (let i = 0; i < n; i++) {
        const k = anchorKey(B[i].timestamp, I.anchor); if (k !== key) { key = k; sv = 0; spv = 0; sp2 = 0; }
        sv += v[i]; spv += a[i] * v[i]; sp2 += v[i] * a[i] * a[i]; if (!sv) continue;
        const vw = spv / sv, sd = Math.sqrt(Math.max(0, sp2 / sv - vw * vw)), bw = I.mode === "Percentage" ? vw * 0.01 : sd; R.vw[i] = vw;
        [1, 2, 3].forEach(j => { if (I["b" + j]) { R["u" + j][i] = vw + bw * I["m" + j]; R["l" + j][i] = vw - bw * I["m" + j]; } });
      }
      return R;
    }, mig: () => [{}] });

  /* ----- niveles ----- */
  def("FRACTALS", { tfable: false, name: "Fractales de Williams", short: "Fractals", cat: "Niveles", ov: true, prec: "price", desc: "Marca los máximos y mínimos con dos velas más bajas (o más altas) a cada lado.",
    inputs: [In.i("n", "Periodos", 2, { min: 2 })], shapes: [{ id: "up", t: "Fractal superior", c: "#009688", kind: "triUp", loc: "above" }, { id: "dn", t: "Fractal inferior", c: "#F44336", kind: "triDown", loc: "below" }],
    calc: (B, I) => { const h = B.map(b => b.high), l = B.map(b => b.low), ph = M.pivots(h, I.n, I.n, true), pl = M.pivots(l, I.n, I.n, false), sh = { up: [], dn: [] };
      ph.forEach((x, i) => { if (x) sh.up.push({ i }); }); pl.forEach((x, i) => { if (x) sh.dn.push({ i }); }); return { $sh: sh }; } });

  /* ----- fase 2: pivotes, Zig Zag, regresión, cruces y más ----- */
  const PER = [["Auto", "Automático"], ["Daily", "Diario"], ["Weekly", "Semanal"], ["Monthly", "Mensual"], ["Quarterly", "Trimestral"], ["Yearly", "Anual"]];
  const LV = ["P", "R1", "S1", "R2", "S2", "R3", "S3", "R4", "S4", "R5", "S5"];
  function pivLevels(t, H, L, C, O) {
    const P = (H + L + C) / 3, r = H - L, o = { P };
    if (t === "Fibonacci") Object.assign(o, { R1: P + .382 * r, S1: P - .382 * r, R2: P + .618 * r, S2: P - .618 * r, R3: P + r, S3: P - r });
    else if (t === "Woodie") { const W = (H + L + 2 * O) / 4; Object.assign(o, { P: W, R1: 2 * W - L, S1: 2 * W - H, R2: W + r, S2: W - r, R3: H + 2 * (W - L), S3: L - 2 * (H - W) }); o.R4 = o.R3 + r; o.S4 = o.S3 - r; }
    else if (t === "Classic") Object.assign(o, { R1: 2 * P - L, S1: 2 * P - H, R2: P + r, S2: P - r, R3: P + 2 * r, S3: P - 2 * r, R4: P + 3 * r, S4: P - 3 * r });
    else if (t === "DM") { const X = C < O ? H + 2 * L + C : C > O ? 2 * H + L + C : H + L + 2 * C; Object.assign(o, { P: X / 4, R1: X / 2 - L, S1: X / 2 - H }); }
    else if (t === "Camarilla") { Object.assign(o, { R1: C + 1.1 * r / 12, S1: C - 1.1 * r / 12, R2: C + 1.1 * r / 6, S2: C - 1.1 * r / 6, R3: C + 1.1 * r / 4, S3: C - 1.1 * r / 4, R4: C + 1.1 * r / 2, S4: C - 1.1 * r / 2 }); o.R5 = o.R4 + 1.168 * (o.R4 - o.R3); o.S5 = o.S4 - 1.168 * (o.S3 - o.S4); }
    else Object.assign(o, { R1: 2 * P - L, S1: 2 * P - H, R2: P + r, S2: P - r, R3: H + 2 * (P - L), S3: L - 2 * (H - P), R4: P * 3 + (H - 3 * L), S4: P * 3 - (3 * H - L), R5: P * 4 + (H - 4 * L), S5: P * 4 - (4 * H - L) });
    return o;
  }
  def("PIVOT", { tfable: false, noScale: true, name: "Puntos pivote estándar", short: "Pivots", cat: "Niveles", ov: true, prec: "price", desc: "Pivote, resistencias y soportes del periodo anterior (tradicional, Fibonacci, Woodie, clásico, DM o Camarilla).",
    inputs: [In.o("type", "Tipo", "Traditional", [["Traditional", "Tradicional"], ["Fibonacci", "Fibonacci"], ["Woodie", "Woodie"], ["Classic", "Clásico"], ["DM", "DM"], ["Camarilla", "Camarilla"]]), In.o("per", "Marco temporal de los pivotes", "Auto", PER),
      In.i("back", "Número de pivotes hacia atrás", 15, { max: 5000 }), In.b("lbl", "Mostrar etiquetas", true), In.b("prc", "Mostrar precios", true), In.o("pos", "Posición de las etiquetas", "Left", [["Left", "Izquierda"], ["Right", "Derecha"]], { sl: false })],
    plots: LV.map(k => P(k, k, "#FB8C00", { type: "linebr" })), shapes: [{ id: "lab", t: "Etiquetas", c: "#FB8C00", kind: "text" }],
    calc: (B, I, C) => {
      const n = B.length, R = { $brk: NA(n), $sh: { lab: [] } }; LV.forEach(k => { R[k] = NA(n); }); if (!n) return R;
      const ms = U.TF_MS[C.tf] || 3e5, per = I.per !== "Auto" ? I.per : ms <= 9e5 ? "Daily" : ms < 864e5 ? "Weekly" : ms < 6048e5 ? "Monthly" : "Yearly";
      const anc = { Daily: "Session", Weekly: "Week", Monthly: "Month", Quarterly: "Quarter", Yearly: "Year" }[per];
      const G = []; B.forEach((b, i) => { const k = anchorKey(b.timestamp, anc), g = G[G.length - 1]; if (!g || g.k !== k) G.push({ k, s: i, e: i, H: b.high, L: b.low, O: b.open, C: b.close }); else { g.e = i; g.H = Math.max(g.H, b.high); g.L = Math.min(g.L, b.low); g.C = b.close; } });
      for (let g = Math.max(1, G.length - I.back); g < G.length; g++) {
        const pr = G[g - 1], cu = G[g], lv = pivLevels(I.type, pr.H, pr.L, pr.C, cu.O); R.$brk[cu.s] = 1;
        Object.keys(lv).forEach(k => { for (let i = cu.s; i <= cu.e; i++) R[k][i] = lv[k]; if (I.lbl || I.prc) R.$sh.lab.push({ i: I.pos === "Right" ? cu.e : cu.s, v: lv[k], p: k, al: I.pos === "Right" ? "right" : "left", text: (I.lbl ? k : "") + (I.prc ? (I.lbl ? " (" : "") + "#PRICE#" + (I.lbl ? ")" : "") : "") }); });
      }
      return R;
    } });
  def("PIVHL", { tfable: false, noScale: true, name: "Puntos pivote altos y bajos", short: "Pivots HL", cat: "Niveles", ov: true, prec: "price", desc: "Marca con su precio los máximos y mínimos que destacan a cada lado.",
    inputs: [In.g("Pivotes altos"), In.i("hL", "Izquierda", 10), In.i("hR", "Derecha", 10), In.g("Pivotes bajos"), In.i("lL", "Izquierda", 10), In.i("lR", "Derecha", 10)],
    shapes: [{ id: "hi", t: "Pivotes altos", c: "#F23645", kind: "text", loc: "above" }, { id: "lo", t: "Pivotes bajos", c: "#089981", kind: "text", loc: "below" }],
    calc: (B, I) => { const ph = M.pivots(B.map(b => b.high), I.hL, I.hR, true), pl = M.pivots(B.map(b => b.low), I.lL, I.lR, false), sh = { hi: [], lo: [] };
      ph.forEach((x, i) => { if (x) sh.hi.push({ i, v: B[i].high, text: "#PRICE#", bl: "bottom", al: "center" }); }); pl.forEach((x, i) => { if (x) sh.lo.push({ i, v: B[i].low, text: "#PRICE#", bl: "top", al: "center" }); }); return { $sh: sh }; } });
  def("ZIGZAG", { tfable: false, noScale: true, name: "Zig Zag", short: "ZZ", cat: "Niveles", ov: true, prec: "price", desc: "Une los giros que superan una desviación mínima y quita el ruido.",
    inputs: [In.f("dev", "Desviación del precio para los giros (%)", 5, { min: 0.00001, step: 0.1 }), In.i("depth", "Profundidad de los pivotes", 10, { min: 2 }), In.b("ext", "Ampliar hasta la última barra", true), In.b("showP", "Mostrar el precio de giro", true), In.b("showV", "Mostrar el volumen acumulado", true), In.o("chg", "Cambio de precio de giro", "Absolute", [["Absolute", "Absoluto"], ["Percent", "Porcentaje"]], { sl: false })],
    plots: [P("zz", "Zig Zag", "#2962FF", { w: 2 })], shapes: [{ id: "lab", t: "Etiquetas", c: "#2962FF", kind: "text" }],
    calc: (B, I) => {
      const n = B.length, zz = NA(n), L = Math.max(1, Math.floor(I.depth / 2)), ph = M.pivots(B.map(b => b.high), L, L, true), pl = M.pivots(B.map(b => b.low), L, L, false), pv = [];
      for (let i = 0; i < n; i++) {
        [[ph[i], 1, B[i].high], [pl[i], -1, B[i].low]].forEach(([is, d, v]) => {
          if (!is) return; const last = pv[pv.length - 1];
          if (!last) { pv.push({ i, v, d }); return; }
          if (last.d === d) { if (d > 0 ? v > last.v : v < last.v) { last.i = i; last.v = v; } return; }
          if (Math.abs(v - last.v) / last.v * 100 >= I.dev) pv.push({ i, v, d });
        });
      }
      const vol = M.vol(B), sh = { lab: [] };
      pv.forEach((p, k) => { zz[p.i] = p.v; const pr = pv[k - 1]; let t = [];
        if (I.showP) t.push("#PRICE#"); if (pr) t.push(I.chg === "Percent" ? ((p.v - pr.v) / pr.v * 100 >= 0 ? "+" : "") + ((p.v - pr.v) / pr.v * 100).toFixed(2).replace(".", ",") + " %" : "(" + (p.v - pr.v >= 0 ? "+" : "−") + "#ABS" + Math.abs(p.v - pr.v) + "#)");
        if (I.showV && pr) { let s = 0; for (let j = pr.i + 1; j <= p.i; j++) s += vol[j]; t.push(s >= 1e6 ? (s / 1e6).toFixed(2).replace(".", ",") + " M" : s >= 1e3 ? (s / 1e3).toFixed(2).replace(".", ",") + " K" : String(Math.round(s))); }
        if (t.length) sh.lab.push({ i: p.i, v: p.v, text: t.join("\n"), bl: p.d > 0 ? "bottom" : "top", al: "center" }); });
      if (I.ext && pv.length && pv[pv.length - 1].i < n - 1) zz[n - 1] = B[n - 1].close;
      return { zz, $sh: sh };
    } });
  def("LRC", { tfable: false, noScale: true, name: "Canal de regresión lineal", short: "LinReg", cat: "Tendencia", ov: true, prec: "price", desc: "Recta de regresión de las últimas velas con su canal de desviación.",
    inputs: [In.i("len", "Longitud", 100, { max: 5000 }), In.s("src"), In.b("upOn", "Desviación superior", true, { sl: true }), In.f("up", "Valor de la desviación superior", 2, { step: 0.1 }), In.b("dnOn", "Desviación inferior", true, { sl: true }), In.f("dn", "Valor de la desviación inferior", 2, { step: 0.1 }),
      In.b("pear", "Mostrar el coeficiente de Pearson", true), In.b("extL", "Ampliar las líneas a la izquierda", false), In.b("extR", "Ampliar las líneas a la derecha", true)],
    plots: [P("up", "Línea superior", "#2962FF"), P("base", "Línea base", "#F23645"), P("dn", "Línea inferior", "#2962FF")],
    fills: [FI("fu", "Relleno superior", "up", "base", "rgba(41,98,255,0.15)"), FI("fd", "Relleno inferior", "base", "dn", "rgba(242,54,69,0.15)")], shapes: [{ id: "pr", t: "Coeficiente de Pearson", c: "#2962FF", kind: "text" }],
    calc: (B, I) => {
      const n = B.length, N = Math.min(I.len, n), F = I.extR ? 600 : 0, R = { up: NA(n + F), base: NA(n + F), dn: NA(n + F), $fut: F, $sh: { pr: [] } }; if (N < 2) return R;
      const a = M.src(B, I.src), s0 = n - N; let sx = 0, sy = 0, sxy = 0, sxx = 0, syy = 0;
      for (let k = 0; k < N; k++) { const x = k, y = a[s0 + k]; sx += x; sy += y; sxy += x * y; sxx += x * x; syy += y * y; }
      const sl = (N * sxy - sx * sy) / (N * sxx - sx * sx), ic = (sy - sl * sx) / N, f = i => ic + sl * (i - s0);
      let sd = 0, upD = 0, dnD = 0; for (let k = 0; k < N; k++) { const r = a[s0 + k] - f(s0 + k); sd += r * r; if (r > upD) upD = r; if (-r > dnD) dnD = -r; } sd = Math.sqrt(sd / N);
      const pr = (N * sxy - sx * sy) / Math.sqrt((N * sxx - sx * sx) * (N * syy - sy * sy) || 1), u = I.upOn ? I.up * sd : upD, d = I.dnOn ? I.dn * sd : dnD;
      for (let i = I.extL ? 0 : s0; i < n + F; i++) { R.base[i] = f(i); R.up[i] = f(i) + u; R.dn[i] = f(i) - d; }
      if (I.pear) R.$sh.pr.push({ i: s0, v: f(s0) - d, text: pr.toFixed(2).replace(".", ","), bl: "top", al: "left" });
      return R;
    } });
  const crossSpec = (id, name, short, fn, sLen, lLen) => def(id, { name, short, cat: "Tendencia", ov: true, prec: "price", desc: "Dos medias y las cruces entre ellas.",
    inputs: [In.i("short", "Longitud de la media corta", sLen), In.i("long", "Longitud de la media larga", lLen)],
    plots: [P("s", "Media corta", "#FF6D00"), P("l", "Media larga", "#43A047"), P("x", "Cruce", "#2962FF", { type: "cross", w: 4 })],
    calc: (B, I) => { const c = B.map(b => b.close), sm = fn(c, I.short), lm = fn(c, I.long); return { s: sm, l: lm, x: sm.map((v, i) => i && ok(v) && ok(lm[i]) && ok(sm[i - 1]) && ok(lm[i - 1]) && (v - lm[i]) * (sm[i - 1] - lm[i - 1]) < 0 ? v : null) }; } });
  crossSpec("MACROSS", "Cruce de medias móviles", "MA Cross", M.sma, 9, 21);
  crossSpec("EMACROSS", "Cruce de medias exponenciales", "EMA Cross", M.ema, 9, 26);
  const rank = (arr, desc) => { const idx = arr.map((v, i) => [v, i]).sort((a, b) => desc ? b[0] - a[0] : a[0] - b[0]), r = new Array(arr.length); let k = 0; while (k < idx.length) { let j = k; while (j + 1 < idx.length && idx[j + 1][0] === idx[k][0]) j++; const av = (k + j) / 2 + 1; for (let q = k; q <= j; q++) r[idx[q][1]] = av; k = j + 1; } return r; };
  def("RCI", { name: "Índice de correlación por rangos", short: "RCI", cat: "Osciladores", ov: false, prec: 2, desc: "Si los precios suben en orden con el tiempo (100) o bajan (−100).",
    inputs: [In.i("len", "Longitud", 10, { min: 2 }), In.s("src")], plots: [P("r", "RCI", "#2962FF")], hlines: [H("up", "Banda superior", 80), H("dn", "Banda inferior", -80)], fills: [FI("bg", "Fondo", "h:up", "h:dn", "rgba(33,150,243,0.1)")],
    calc: (B, I) => { const a = M.src(B, I.src), n = I.len; return { r: M.win(a, n, i => { const w = a.slice(i - n + 1, i + 1), pr = rank(w, true), tr = w.map((_, k) => n - k); let d2 = 0; for (let k = 0; k < n; k++) d2 += (pr[k] - tr[k]) ** 2; return (1 - 6 * d2 / (n * (n * n - 1))) * 100; }) }; } });
  def("CHOPZONE", { name: "Chop Zone", short: "Chop Zone", cat: "Tendencia", ov: false, prec: 0, desc: "Colorea cada vela según la inclinación de la EMA 34: verdes al alza, rojos a la baja, amarillo sin tendencia.",
    plots: [P("z", "Chop Zone", null, { type: "cols", cols: [["Turquesa", "#26C6DA"], ["Verde oscuro", "#43A047"], ["Verde pálido", "#A5D6A7"], ["Lima", "#009688"], ["Rojo oscuro", "#D50000"], ["Rojo", "#E91E63"], ["Naranja", "#FF6D00"], ["Naranja claro", "#FFB74D"], ["Amarillo", "#FDD835"]] })],
    calc: B => { const c = B.map(b => b.close), avg = M.src(B, "hlc3"), hh = M.highest(B.map(b => b.high), 30), ll = M.lowest(B.map(b => b.low), 30), e = M.ema(c, 34), z = NA(c.length), ci = NA(c.length);
      for (let i = 1; i < c.length; i++) { if (!ok(e[i]) || !ok(e[i - 1]) || !ok(hh[i]) || hh[i] === ll[i]) continue; const span = 25 / (hh[i] - ll[i]) * ll[i], y2 = (e[i - 1] - e[i]) / avg[i] * span, cc = Math.sqrt(1 + y2 * y2), a1 = Math.round(180 * Math.acos(1 / cc) / Math.PI), ang = y2 > 0 ? -a1 : a1;
        z[i] = 1; ci[i] = ang >= 5 ? 0 : ang >= 3.57 ? 1 : ang >= 2.14 ? 2 : ang >= .71 ? 3 : ang <= -5 ? 4 : ang <= -3.57 ? 5 : ang <= -2.14 ? 6 : ang <= -.71 ? 7 : 8; }
      return { z, $ci: { z: ci } }; } });
  const tsi = (c, s, l) => { const pc = M.change(c), ds = a => M.ema(M.ema(a, l), s); return M.op(ds(pc), ds(M.map(pc, Math.abs)), (x, y) => y ? x / y : null); };
  def("SMIERG", { name: "Indicador SMI Ergodic", short: "SMII", cat: "Osciladores", ov: false, prec: 4, desc: "TSI con su línea de señal.",
    inputs: [In.i("long", "Longitud larga", 20), In.i("short", "Longitud corta", 5), In.i("sig", "Longitud de la línea de señal", 5)], plots: [P("e", "Indicador", "#2962FF"), P("s", "Señal", "#FF6D00")],
    calc: (B, I) => { const e = tsi(B.map(b => b.close), I.short, I.long); return { e, s: M.ema(e, I.sig) }; } });
  def("SMIERGO", { name: "Oscilador SMI Ergodic", short: "SMIO", cat: "Osciladores", ov: false, prec: 4, desc: "Diferencia entre el SMI Ergodic y su señal.",
    inputs: [In.i("long", "Longitud larga", 20), In.i("short", "Longitud corta", 5), In.i("sig", "Longitud de la línea de señal", 5)], plots: [P("o", "Oscilador SMI Ergodic", "#FF5252", { type: "hist" })],
    calc: (B, I) => { const e = tsi(B.map(b => b.close), I.short, I.long); return { o: M.op(e, M.ema(e, I.sig), (x, y) => x - y) }; } });

  /* ----- fase 3 ----- */
  def("BBTREND", { name: "BBTrend", short: "BBTrend", cat: "Volatilidad", ov: false, prec: 2, desc: "Compara unas bandas de Bollinger cortas y largas: fuerza y dirección de la tendencia.",
    inputs: [In.i("short", "Longitud corta", 20), In.i("long", "Longitud larga", 50), In.f("mult", "Desv. est.", 2, { min: 0.001, max: 50 })],
    plots: [P("b", "BBTrend", null, { type: "cols", cols: [["Positivo y subiendo", "#089981"], ["Positivo y bajando", "#B2DFDB"], ["Negativo y subiendo", "#FFCDD2"], ["Negativo y bajando", "#F23645"]] })], hlines: [H("zero", "Línea cero", 0, MID)],
    calc: (B, I) => { const c = B.map(b => b.close), bb = n => { const m = M.sma(c, n), d = M.stdev(c, n); return { m, u: M.op(m, d, (x, y) => x + I.mult * y), l: M.op(m, d, (x, y) => x - I.mult * y) }; }, s1 = bb(I.short), s2 = bb(I.long);
      const b = c.map((_, i) => [s1.l[i], s2.l[i], s1.u[i], s2.u[i], s1.m[i]].every(ok) && s1.m[i] ? (Math.abs(s1.l[i] - s2.l[i]) - Math.abs(s1.u[i] - s2.u[i])) / s1.m[i] * 100 : null);
      return { b, $ci: { b: b.map((x, i) => !ok(x) ? null : x >= 0 ? (ok(b[i - 1]) && b[i - 1] > x ? 1 : 0) : (ok(b[i - 1]) && b[i - 1] < x ? 2 : 3)) } }; } });
  def("MACHANNEL", { name: "Canal de medias móviles", short: "MAC", cat: "Volatilidad", ov: true, prec: "price", desc: "Una media de los máximos y otra de los mínimos.",
    inputs: [In.i("ul", "Longitud superior", 20), In.i("ll", "Longitud inferior", 20), In.i("uo", "Desplazamiento superior", 0, { min: -500 }), In.i("lo", "Desplazamiento inferior", 0, { min: -500 })],
    plots: [P("u", "Superior", "#2962FF", { offKey: "uo" }), P("l", "Inferior", "#2962FF", { offKey: "lo" })], fills: [FI("bg", "Fondo", "u", "l", "rgba(33,150,243,0.05)")],
    calc: (B, I) => ({ u: M.sma(B.map(b => b.high), I.ul), l: M.sma(B.map(b => b.low), I.ll) }) });
  def("HAMMA", { name: "Media móvil de Hamming", short: "HMA (Hamming)", cat: "Tendencia", ov: true, prec: "price", desc: "Media con pesos en forma de ventana de Hamming.",
    inputs: [In.i("len", "Longitud", 9, { min: 2 }), In.s("src")], plots: [P("ma", "Media móvil de Hamming", "#2962FF")],
    calc: (B, I) => { const n = I.len, w = Array.from({ length: n }, (_, k) => 0.54 - 0.46 * Math.cos(2 * Math.PI * k / (n - 1))), sw = w.reduce((a, b) => a + b, 0), a = M.src(B, I.src); return { ma: M.win(a, n, i => { let t = 0; for (let k = 0; k < n; k++) t += a[i - n + 1 + k] * w[k]; return t / sw; }) }; } });
  const seA = (a, n) => { const lr = M.linreg(a, n, 0); return M.win(a, n, i => { let sx = 0, sy = 0, sxy = 0, sxx = 0; for (let j = 0; j < n; j++) { const y = a[i - n + 1 + j]; sx += j; sy += y; sxy += j * y; sxx += j * j; } const sl = (n * sxy - sx * sy) / (n * sxx - sx * sx || 1), ic = (sy - sl * sx) / n; let q = 0; for (let j = 0; j < n; j++) q += (a[i - n + 1 + j] - (ic + sl * j)) ** 2; return Math.sqrt(q / Math.max(1, n - 2)); }); };
  def("STDERR", { name: "Error estándar", short: "StdErr", cat: "Volatilidad", ov: false, prec: "price", desc: "Cuánto se separan los precios de su recta de regresión.",
    inputs: [In.i("len", "Longitud", 21, { min: 3 }), In.s("src")], plots: [P("e", "Error estándar", "#2962FF")], calc: (B, I) => ({ e: seA(M.src(B, I.src), I.len) }) });
  def("SEB", { name: "Bandas de error estándar", short: "SEB", cat: "Volatilidad", ov: true, prec: "price", desc: "Recta de regresión con bandas de error estándar.",
    inputs: [In.i("len", "Longitud", 21, { min: 3 }), In.s("src"), In.f("mult", "Multiplicador", 2, { step: 0.1 }), In.i("sm", "Suavizado", 3)],
    plots: [P("u", "Superior", "#2962FF"), P("m", "Base", "#FF6D00"), P("l", "Inferior", "#2962FF")], fills: [FI("bg", "Fondo", "u", "l", "rgba(33,150,243,0.05)")],
    calc: (B, I) => { const a = M.src(B, I.src), m = M.linreg(a, I.len, 0), e = seA(a, I.len), sm = x => I.sm > 1 ? M.sma(x, I.sm) : x; return { m: sm(m), u: sm(M.op(m, e, (x, y) => x + I.mult * y)), l: sm(M.op(m, e, (x, y) => x - I.mult * y)) }; } });
  def("TWAP", { tfable: false, name: "Precio medio ponderado por tiempo", short: "TWAP", cat: "Tendencia", ov: true, prec: "price", desc: "Precio medio de la sesión, cada vela pesa igual.",
    inputs: [In.o("anchor", "Periodo de anclaje", "Session", ANCH), In.s("src", "Fuente", "ohlc4")], plots: [P("t", "TWAP", "#FF9800")],
    calc: (B, I) => { const a = M.src(B, I.src), r = NA(B.length); let key = null, s = 0, k = 0; B.forEach((b, i) => { const kk = anchorKey(b.timestamp, I.anchor); if (kk !== key) { key = kk; s = 0; k = 0; } s += a[i]; k++; r[i] = s / k; }); return { t: r }; } });
  def("TRSI", { name: "Índice de fuerza de la tendencia", short: "Trend Strength", cat: "Tendencia", ov: false, prec: 2, desc: "Correlación del precio con el tiempo: cerca de 1 tendencia alcista limpia, de −1 bajista.",
    inputs: [In.i("len", "Longitud", 14, { min: 2 })], plots: [P("t", "Índice de fuerza de la tendencia", "#2962FF")], hlines: [H("up", "Banda superior", 0.7), H("mid", "Banda media", 0, MID), H("dn", "Banda inferior", -0.7)],
    calc: (B, I) => { const c = B.map(b => b.close), n = I.len; return { t: M.win(c, n, i => { let sx = 0, sy = 0, sxy = 0, sxx = 0, syy = 0; for (let j = 0; j < n; j++) { const y = c[i - n + 1 + j]; sx += j; sy += y; sxy += j * y; sxx += j * j; syy += y * y; } const d = Math.sqrt((n * sxx - sx * sx) * (n * syy - sy * sy)); return d ? (n * sxy - sx * sy) / d : 0; }) }; } });
  const FIBL = [[0, "#787B86", 1], [0.236, "#F44336", 1], [0.382, "#81C784", 1], [0.5, "#4CAF50", 1], [0.618, "#009688", 1], [0.786, "#64B5F6", 1], [1, "#787B86", 1], [1.618, "#2962FF", 0], [2.618, "#F44336", 0], [3.618, "#9C27B0", 0], [4.236, "#E91E63", 0]];
  function zzPivots(B, dev, depth) {
    const L = Math.max(1, Math.floor(depth / 2)), ph = M.pivots(B.map(b => b.high), L, L, true), pl = M.pivots(B.map(b => b.low), L, L, false), pv = [];
    for (let i = 0; i < B.length; i++) [[ph[i], 1, B[i].high], [pl[i], -1, B[i].low]].forEach(([is, d, v]) => { if (!is) return; const last = pv[pv.length - 1]; if (!last) { pv.push({ i, v, d }); return; } if (last.d === d) { if (d > 0 ? v > last.v : v < last.v) { last.i = i; last.v = v; } return; } if (Math.abs(v - last.v) / last.v * 100 >= dev) pv.push({ i, v, d }); });
    return pv;
  }
  def("AUTOFIB", { tfable: false, noScale: true, name: "Retroceso de Fibonacci automático", short: "Auto Fib", cat: "Niveles", ov: true, prec: "price", desc: "Traza solo los niveles de Fibonacci del último movimiento importante.",
    inputs: [In.f("dev", "Desviación (%)", 3, { min: 0.00001, step: 0.1 }), In.i("depth", "Profundidad", 10, { min: 2 }), In.b("extL", "Ampliar las líneas a la izquierda", false), In.b("extR", "Ampliar las líneas a la derecha", true), In.b("rev", "Invertir", false),
      In.b("prices", "Precios", true), In.b("levels", "Niveles", true), In.o("lvMode", "Mostrar los niveles en", "Values", [["Values", "Valores"], ["Percent", "Porcentajes"]], { sl: false }), In.o("lblPos", "Posición de las etiquetas", "Left", [["Left", "Izquierda"], ["Right", "Derecha"]], { sl: false })],
    plots: FIBL.map(([v, c, on], k) => P("f" + k, String(v).replace(".", ","), c, { type: "linebr", off: !on })), shapes: [{ id: "lab", t: "Etiquetas", c: "#787B86", kind: "text" }],
    calc: (B, I) => {
      const n = B.length, F = I.extR ? 600 : 0, R = { $fut: F, $sh: { lab: [] } }; FIBL.forEach((_, k) => { R["f" + k] = NA(n + F); });
      const pv = zzPivots(B, I.dev, I.depth); if (pv.length < 2) return R;
      const a = pv[pv.length - 2], b = pv[pv.length - 1], s0 = I.extL ? 0 : a.i, e0 = I.extR ? n + F - 1 : n - 1, top = I.rev ? b.v : a.v, bot = I.rev ? a.v : b.v;
      FIBL.forEach(([lv], k) => { const v = bot + (top - bot) * lv; for (let i = s0; i <= e0; i++) R["f" + k][i] = v;
        const t = (I.levels ? (I.lvMode === "Percent" ? (lv * 100).toFixed(1).replace(".", ",") + " %" : String(lv).replace(".", ",")) : "") + (I.prices ? (I.levels ? " (" : "") + "#PRICE#" + (I.levels ? ")" : "") : "");
        if (t) R.$sh.lab.push({ i: I.lblPos === "Right" ? n - 1 : a.i, v, p: "f" + k, al: I.lblPos === "Right" ? "left" : "right", bl: "middle", text: t }); });
      return R;
    } });

  /* ======================= estado de cada indicador ======================= */
  const DEFS = () => { try { return JSON.parse(localStorage.getItem("tk-inddef") || "{}"); } catch (e) { return {}; } }; // «Guardar como predeterminado»
  const inputsOf = (S, x) => { const I = {}, D = (DEFS()[S.id] || {}).i || {}; S.inputs.forEach(q => { if (q.id) I[q.id] = x && x.i && x.i[q.id] != null ? x.i[q.id] : D[q.id] != null ? D[q.id] : q.d; }); return I; };
  const parseC = c => { if (!c) return { c: "#787B86", op: 100 }; const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(c); if (m) return { c: "#" + [m[1], m[2], m[3]].map(v => (+v).toString(16).padStart(2, "0")).join("").toUpperCase(), op: m[4] == null ? 100 : Math.round(+m[4] * 100) }; return { c: c.toUpperCase(), op: 100 }; };
  const col = (c, op) => { if (op == null || op >= 100) return c; const h = String(c).replace("#", ""); if (h.length !== 6) return c; return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${Math.max(0, op) / 100})`; };
  function styleOf(S, x) {
    const s = (x && x.s) || {}, D = (DEFS()[S.id] || {}).s || {}, pick = (grp, id) => Object.assign({}, (D[grp] || {})[id] || {}, (s[grp] || {})[id] || {});
    const SD = S.sdef || {}, b3 = k => s[k] != null ? s[k] : D[k] != null ? D[k] : SD[k] != null ? SD[k] : true; /* sdef: lo que trae el indicador (los de la comunidad, como los tiene Marcos) */
    const r = { p: {}, h: {}, f: {}, sh: {}, prec: s.prec != null ? s.prec : D.prec != null ? D.prec : "def", lbl: b3("lbl"), stIn: b3("stIn"), stVal: b3("stVal") };
    S.plots.forEach(p => { const u = pick("p", p.id); r.p[p.id] = { on: u.on != null ? u.on : !p.off, w: u.w || p.w, wu: u.w != null, type: u.type || p.type, pl: !!u.pl, cs: (p.cols || [[p.t, p.c]]).map(([, c], k) => u.cs && u.cs[k] ? u.cs[k] : parseC(c)) }; });
    S.hlines.forEach(h => { const u = pick("h", h.id); r.h[h.id] = { on: u.on != null ? u.on : true, v: u.v != null ? u.v : h.v, s: u.s || h.s, w: u.w || h.w, c: u.c || parseC(h.c) }; });
    S.fills.forEach(f => { const u = pick("f", f.id); r.f[f.id] = { on: u.on != null ? u.on : !f.off, cs: (f.cols || [[f.t, f.c]]).map(([, c], k) => u.cs && u.cs[k] ? u.cs[k] : parseC(c)) }; });
    S.shapes.forEach(q => { const u = pick("sh", q.id); r.sh[q.id] = { on: u.on != null ? u.on : !q.off, c: u.c || parseC(q.c), kind: u.kind || q.kind, at: u.at || q.at || null }; });
    return r;
  }
  const offOf = (p, I) => I && I.__tf && I.__htf ? 0 : p.offFn ? p.offFn(I) : p.offKey ? (+I[p.offKey] || 0) : 0;

  /* ----- perfiles (4-dic-2026): volumen por sesión o por periodo y TPO, como los de TradingView ----- */
  const tickOf = B => { let d = 0; for (let i = Math.max(0, B.length - 80); i < B.length; i++) { const t = String(B[i].close), k = t.indexOf("."); if (k >= 0 && !/e/i.test(t)) d = Math.max(d, t.length - k - 1); } return Math.pow(10, -Math.min(8, d)); };
  const PERK = { Session: t => anchorKey(t, "Session"), Week: t => anchorKey(t, "Week"), Month: t => anchorKey(t, "Month"), "4H": t => Math.floor(t / 144e5), "1H": t => Math.floor(t / 36e5) };
  const groupsOf = (B, per) => { const f = PERK[per] || PERK.Session, G = []; B.forEach((b, i) => { const k = f(b.timestamp), g = G[G.length - 1]; if (g && g.k === k) g.i1 = i; else G.push({ k, i0: i, i1: i }); }); return G; };
  /* filas de precio: «número de filas» o «ticks por fila» (paso mínimo sacado de los decimales del precio) */
  function rowsOf(lo, hi, I, tick) {
    if (!(hi > lo)) hi = lo + tick;
    if (I.layout === "Auto" && I.__step) { const step = I.__step, l0 = Math.floor(lo / step + 1e-9) * step; return { lo: l0, step, N: Math.max(1, Math.min(500, Math.ceil((hi - l0) / step - 1e-9))) }; }
    if (I.layout === "Ticks Per Row") { const step = Math.max(tick, I.rows * tick), l0 = Math.floor(lo / step + 1e-9) * step; return { lo: l0, step, N: Math.max(1, Math.min(500, Math.ceil((hi - l0) / step - 1e-9))) }; }
    const N = Math.max(1, Math.min(500, Math.round(I.rows))); return { lo, step: (hi - lo) / N, N };
  }
  /* zona de valor: desde el POC se añade la fila vecina con más volumen hasta llegar al % */
  function valueArea(tot, poc, pct) {
    let a = poc, b = poc, acc = tot[poc] || 0; const all = tot.reduce((x, y) => x + y, 0), N = tot.length;
    while (acc < all * pct / 100 && (a > 0 || b < N - 1)) { const dn = a > 0 ? tot[a - 1] : -1, up = b < N - 1 ? tot[b + 1] : -1; if (up >= dn) acc += tot[++b]; else acc += tot[--a]; }
    return [a, b];
  }
  const VP_IN = () => [In.g("Configuración"), In.o("layout", "Disposición de las filas", "Number Of Rows", [["Number Of Rows", "Número de filas"], ["Ticks Per Row", "Ticks por fila"]]),
    In.i("rows", "Tamaño de las filas", 24, { max: 500 }), In.o("vol", "Volumen", "Up/Down", [["Up/Down", "Alcista/bajista"], ["Total", "Total"], ["Delta", "Delta"]]),
    In.i("va", "Volumen de la zona de valor (%)", 70, { max: 100 }), In.g("Aspecto"), In.i("width", "Ancho (% del periodo)", 70, { max: 100, sl: false }),
    In.o("place", "Colocación", "Left", [["Left", "Izquierda"], ["Right", "Derecha"]], { sl: false }), In.b("extPoc", "Extender el POC a la derecha", false), In.b("vals", "Mostrar los valores del POC y la zona de valor", false)];
  const VP_SH = [{ id: "up", t: "Volumen alcista", c: "rgba(33,150,243,0.3)" }, { id: "dn", t: "Volumen bajista", c: "rgba(251,192,45,0.3)" },
    { id: "vaUp", t: "Zona de valor alcista", c: "rgba(33,150,243,0.7)" }, { id: "vaDn", t: "Zona de valor bajista", c: "rgba(251,192,45,0.7)" },
    { id: "poc", t: "POC", c: "#FF0000" }, { id: "vah", t: "Máximo de la zona de valor (VAH)", c: "#2196F3", off: true }, { id: "val", t: "Mínimo de la zona de valor (VAL)", c: "#2196F3", off: true }];
  function vpCalc(B, I) {
    const tick = tickOf(B), V = M.vol(B), out = [];
    groupsOf(B, I.per || "Session").forEach(g => {
      let hi = -Infinity, lo = Infinity; for (let i = g.i0; i <= g.i1; i++) { hi = Math.max(hi, B[i].high); lo = Math.min(lo, B[i].low); }
      if (!isFinite(hi) || !isFinite(lo)) return; const r = rowsOf(lo, hi, I, tick), up = new Array(r.N).fill(0), dn = new Array(r.N).fill(0);
      for (let i = g.i0; i <= g.i1; i++) { const b = B[i], a = Math.max(0, Math.min(r.N - 1, Math.floor((b.low - r.lo) / r.step + 1e-9))), z = Math.max(0, Math.min(r.N - 1, Math.floor((b.high - r.lo) / r.step - 1e-9))), each = V[i] / (Math.max(a, z) - a + 1), A = b.close >= b.open ? up : dn; for (let k = a; k <= Math.max(a, z); k++) A[k] += each; }
      const tot = up.map((u, k) => u + dn[k]); let poc = 0; tot.forEach((v, k) => { if (v > tot[poc]) poc = k; });
      const [va0, va1] = valueArea(tot, poc, I.va); out.push(Object.assign({}, g, r, { up, dn, tot, poc, va0, va1 }));
    });
    return { $vp: out };
  }
  function vpPaint(ctx, P) {
    const { R, I, st, X, Y, from, to, bs, W } = P, L = R.$vp || [], half = Math.max(1, (bs.bar || 6) / 2);
    const C = id => st.sh[id] && st.sh[id].on ? col(st.sh[id].c.c, st.sh[id].c.op) : null;
    L.forEach((g, gi) => {
      if (g.i1 < from || g.i0 > to) return;
      const xa = X(g.i0) - half, x1 = X(g.i1) + half, w = Math.max(3, (x1 - xa) * Math.max(5, Math.min(100, I.width)) / 100), right = I.place === "Right";
      const x0 = right ? xa : Math.max(xa, Math.min(4, x1 - w)); // la sesión de ahora sigue a la vista aunque empiece fuera de la pantalla
      const del = g.up.map((u, k) => u - g.dn[k]), mx = I.vol === "Delta" ? Math.max(...del.map(Math.abs)) || 1 : Math.max(...g.tot) || 1;
      for (let k = 0; k < g.N; k++) {
        const yt = Y(g.lo + (k + 1) * g.step), yb = Y(g.lo + k * g.step), top = Math.min(yt, yb), hh = Math.abs(yb - yt), h = Math.max(1, hh > 3 ? hh - 1 : hh), inVa = k >= g.va0 && k <= g.va1;
        const parts = I.vol === "Delta" ? [[Math.abs(del[k]), del[k] >= 0 ? (inVa ? "vaUp" : "up") : (inVa ? "vaDn" : "dn")]] : I.vol === "Total" ? [[g.tot[k], inVa ? "vaUp" : "up"]] : [[g.up[k], inVa ? "vaUp" : "up"], [g.dn[k], inVa ? "vaDn" : "dn"]];
        let x = right ? x1 : x0;
        parts.forEach(([v, id]) => { const ww = v / mx * w, c = C(id); if (!c || ww <= 0) { if (!right) x += ww; else x -= ww; return; } ctx.fillStyle = c; if (right) { x -= ww; ctx.fillRect(x, top, ww, h); } else { ctx.fillRect(x, top, ww, h); x += ww; } });
      }
      const line = (id, v, x2, dash) => { const c = C(id); if (!c) return; const y = Math.round(Y(v)) + .5; ctx.strokeStyle = c; ctx.lineWidth = id === "poc" ? 1.5 : 1; ctx.setLineDash(dash ? [4, 3] : []); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x2, y); ctx.stroke(); ctx.setLineDash([]);
        if (I.vals) { ctx.font = "500 10.5px Inter, system-ui, sans-serif"; ctx.fillStyle = c; ctx.textAlign = "right"; ctx.textBaseline = "bottom"; ctx.fillText((id === "poc" ? "POC " : id === "vah" ? "VAH " : "VAL ") + nfmt(v, P.indicator.precision != null ? P.indicator.precision : 2), x1 - 2, y - 2); } };
      const nx = L[gi + 1] ? X(L[gi + 1].i0) - half : W;
      line("poc", g.lo + (g.poc + .5) * g.step, I.extPoc ? nx : x1, false); line("vah", g.lo + (g.va1 + 1) * g.step, x1, true); line("val", g.lo + g.va0 * g.step, x1, true);
    });
  }
  def("SVP", { tfable: false, noScale: true, name: "Perfil de volumen de sesión", short: "SVP", cat: "Volumen", ov: true, prec: "price", desc: "El volumen de cada sesión por niveles de precio, con su POC y su zona de valor.",
    inputs: VP_IN(), shapes: VP_SH, calc: (B, I) => vpCalc(B, Object.assign({}, I, { per: "Session" })), paint: vpPaint });
  def("PVP", { tfable: false, noScale: true, name: "Perfil de volumen periódico", short: "PVP", cat: "Volumen", ov: true, prec: "price", desc: "Un perfil de volumen por cada hora, 4 horas, día, semana o mes.",
    inputs: [In.g("Periodo"), In.o("per", "Periodo", "Session", [["1H", "1 hora"], ["4H", "4 horas"], ["Session", "1 día"], ["Week", "1 semana"], ["Month", "1 mes"]])].concat(VP_IN()), shapes: VP_SH,
    calc: (B, I) => vpCalc(B, I), paint: vpPaint });

  /* ----- sesiones (19-dic-2026): como «Trading Sessions» de TradingView, con los horarios del mercado de divisas (Tokio 9-18 h,
     Londres 8-17 h y Nueva York 8-17 h, cada una en su hora local; Londres y Nueva York se solapan 4 horas, como en la realidad). Tres sesiones (Tokio, Londres y Nueva York) con su horario
     y su zona horaria (con el cambio de hora de cada país), cada una en una caja del máximo al mínimo; solo en marcos de menos de un día ----- */
  const TZS = [["UTC", "UTC"], ["Asia/Tokyo", "Tokio (Asia/Tokyo)"], ["Asia/Hong_Kong", "Hong Kong (Asia/Hong_Kong)"], ["Asia/Singapore", "Singapur (Asia/Singapore)"],
    ["Australia/Sydney", "Sídney (Australia/Sydney)"], ["Europe/London", "Londres (Europe/London)"], ["Europe/Madrid", "Madrid (Europe/Madrid)"], ["Europe/Berlin", "Fráncfort (Europe/Berlin)"],
    ["America/New_York", "Nueva York (America/New_York)"], ["America/Chicago", "Chicago (America/Chicago)"]];
  /* diferencia con UTC en una zona horaria, en ms (una consulta por hora, guardada) */
  const tzOff = (() => { const F = {}; let C = {}, nC = 0; return (tz, ts) => {
    const h = Math.floor(ts / 36e5), k = tz + "|" + h; if (C[k] != null) return C[k]; if (++nC > 60000) { C = {}; nC = 0; }
    if (!(tz in F)) { try { F[tz] = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }); } catch (e) { F[tz] = null; } }
    let o = 0; const f = F[tz]; if (f) { const p = {}; f.formatToParts(h * 36e5).forEach(z => { p[z.type] = z.value; }); o = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute) - h * 36e5; }
    return (C[k] = o); }; })();
  const sessMin = s => { const m = /^(\d{2}):?(\d{2})-(\d{2}):?(\d{2})$/.exec(String(s || "")); return m ? [Math.min(1439, +m[1] * 60 + +m[2]), Math.min(1439, +m[3] * 60 + +m[4])] : null; };
  const SESS = [["Primera sesión", "Tokio", "0900-1800", "Asia/Tokyo", "rgba(41,98,255,0.15)"], ["Segunda sesión", "Londres", "0800-1700", "Europe/London", "rgba(156,39,176,0.15)"],
    ["Tercera sesión", "Nueva York", "0800-1700", "America/New_York", "rgba(0,188,212,0.15)"]];
  function sessCalc(B, I, cx) {
    const out = [], n = B.length, tfMs = cx && cx.tf && U.TF_MS ? U.TF_MS[cx.tf] || 0 : 0;
    let dmin = Infinity; for (let i = 1; i < Math.min(n, 300); i++) { const d = B[i].timestamp - B[i - 1].timestamp; if (d > 0 && d < dmin) dmin = d; }
    if (n < 2 || tfMs >= 864e5 || dmin >= 864e5) return { $ses: out }; // como en TradingView: solo intradía
    SESS.forEach((d, j) => {
      const k = j + 1; if (!I["on" + k]) return; const se = sessMin(I["t" + k]); if (!se) return; const [s, e] = se, tz = I["tz" + k] || "UTC", wrap = s > e;
      let g = null;
      for (let i = 0; i < n; i++) {
        const b = B[i], lm = Math.floor((b.timestamp + tzOff(tz, b.timestamp)) / 6e4), m = ((lm % 1440) + 1440) % 1440;
        const inS = s === e ? true : wrap ? (m >= s || m < e) : (m >= s && m < e);
        if (!inS) { g = null; continue; }
        const day = Math.floor(lm / 1440) - (wrap && m < e ? 1 : 0) - (s === e && m < s ? 1 : 0);
        if (g && g.day === day) { g.i1 = i; g.hi = Math.max(g.hi, b.high); g.lo = Math.min(g.lo, b.low); g.c = b.close; g.sum += b.close; g.cnt++; }
        else { g = { k, day, i0: i, i1: i, hi: b.high, lo: b.low, o: b.open, c: b.close, sum: b.close, cnt: 1 }; out.push(g); }
      }
    });
    return { $ses: out, $tick: tickOf(B) };
  }
  function sessPaint(ctx, P) {
    const { R, I, X, Y, from, to, bs, indicator } = P, L = R.$ses || [], half = Math.max(1, (bs.bar || 6) / 2), dg = indicator.precision != null ? indicator.precision : 2, tick = R.$tick || 0.01;
    ctx.font = "500 11px Inter, system-ui, sans-serif"; ctx.lineWidth = 1;
    L.forEach(g => {
      if (g.i1 < from || g.i0 > to) return;
      const c = parseC(I["c" + g.k]), fill = col(c.c, c.op), line = col(c.c, Math.max(60, Math.min(100, c.op * 4))), txt = col(c.c, 100);
      const x0 = Math.round(X(g.i0) - half) + .5, x1 = Math.round(X(g.i1) + half) - .5, yt = Math.round(Y(g.hi)) + .5, yb = Math.round(Y(g.lo)) + .5;
      const hl = (v, dash) => { const y = Math.round(Y(v)) + .5; ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.setLineDash([]); };
      if (I.look === "lines") { ctx.strokeStyle = txt; ctx.lineWidth = 1.5; hl(g.hi, []); hl(g.lo, []); ctx.lineWidth = 1; } /* solo el máximo y el mínimo, sin caja */
      else { ctx.fillStyle = fill; ctx.fillRect(x0, yt, x1 - x0, yb - yt); ctx.strokeStyle = line; ctx.setLineDash([]); if (I.border !== false) ctx.strokeRect(x0, yt, x1 - x0, yb - yt); }
      ctx.strokeStyle = line;
      if (I.oc) { hl(g.o, [4, 3]); hl(g.c, [4, 3]); }
      const avg = g.sum / g.cnt; if (I.avg) hl(avg, [1, 2]);
      ctx.fillStyle = txt; ctx.textAlign = "left";
      if (I.names) { ctx.textBaseline = "bottom"; ctx.fillText(String(I["n" + g.k] || ""), x0 + 2, yt - 3); }
      const below = []; if (I.range) below.push(Math.round((g.hi - g.lo) / tick).toLocaleString("es-ES") + " ticks"); if (I.avg) below.push("Media " + nfmt(avg, dg));
      ctx.textBaseline = "top"; below.forEach((t, r) => ctx.fillText(t, x0 + 2, yb + 3 + r * 13));
    });
  }
  def("SESSIONS", { tfable: false, noScale: true, name: "Sesiones de trading", short: "Sesiones", cat: "Niveles", ov: true, prec: "price", desc: "Marca en el gráfico las sesiones de Tokio, Londres y Nueva York (horario y zona horaria a tu gusto), con su máximo y su mínimo (en una caja o solo con dos líneas).",
    inputs: [In.o("look", "Dibujo", "box", [["box", "Caja"], ["lines", "Líneas de máximo y mínimo"]], { sl: false }), In.b("names", "Mostrar los nombres de las sesiones", true), In.b("border", "Mostrar el borde de las cajas", true), In.b("oc", "Dibujar las líneas de apertura y cierre de la sesión", false),
      In.b("range", "Mostrar el rango en ticks de cada sesión", false), In.b("avg", "Mostrar el precio medio de cada sesión", false)]
      .concat(...SESS.map(([g, nm, t, tz, c], j) => [In.g(g), In.b("on" + (j + 1), "Mostrar la sesión", true), { id: "n" + (j + 1), l: "Nombre", t: "text", d: nm, sl: false },
        { id: "t" + (j + 1), l: "Horario", t: "sess", d: t, sl: false }, In.o("tz" + (j + 1), "Zona horaria", tz, TZS, { sl: false }), { id: "c" + (j + 1), l: "Color", t: "color", d: c, sl: false }])),
    calc: sessCalc, paint: sessPaint });

  /* TPO (perfil de mercado): cada periodo (30 min) es una letra en los niveles de precio que tocó */
  const TPO_L = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  def("TPO", { tfable: false, noScale: true, name: "Perfil de mercado (TPO)", short: "TPO", cat: "Volumen", ov: true, prec: "price", desc: "Cuánto tiempo pasa el precio en cada nivel: una letra por cada periodo de 30 minutos, con POC, zona de valor y rango inicial.",
    inputs: [In.g("Configuración"), In.o("per", "Sesión", "Session", [["Session", "Diaria"], ["Week", "Semanal"]]), In.i("tpo", "Minutos de cada TPO", 30, { max: 240 }),
      In.o("layout", "Disposición de las filas", "Auto", [["Auto", "Automática"], ["Ticks Per Row", "Ticks por fila"], ["Number Of Rows", "Número de filas"]]), In.i("rows", "Tamaño de las filas", 10, { max: 500, sl: false }),
      In.i("va", "Zona de valor (%)", 70, { max: 100 }), In.i("ib", "Periodos del rango inicial", 2, { max: 10 }), In.g("Aspecto"),
      In.o("show", "Mostrar", "Letters", [["Letters", "Letras"], ["Blocks", "Bloques"]], { sl: false }), In.b("ext", "Extender el POC a la derecha", false)],
    shapes: [{ id: "let", t: "Letras", c: "#787B86" }, { id: "va", t: "Zona de valor", c: "#2962FF" }, { id: "poc", t: "POC", c: "#FF0000" }, { id: "ibr", t: "Rango inicial", c: "#9C27B0" },
      { id: "sp", t: "Prints únicos", c: "rgba(255,235,59,0.35)" }, { id: "op", t: "Apertura y cierre", c: "#2962FF" }],
    calc: (B, I, C) => {
      const ms = U.TF_MS[C.tf] || 0, pm = Math.max(1, I.tpo) * 6e4, R = { $tpo: [] };
      if (!ms || ms > pm) { R.$msg = "El TPO necesita velas de " + I.tpo + " minutos o menos: cambia el marco del gráfico."; return R; }
      const tick = tickOf(B), G = groupsOf(B, I.per), I2 = Object.assign({}, I);
      if (I.layout === "Auto") { // unas 30 filas en una sesión normal (la mediana), redondeado a 1, 2 o 5 ticks por potencia de 10
        const rg = G.map(g => { let h = -Infinity, l = Infinity; for (let i = g.i0; i <= g.i1; i++) { h = Math.max(h, B[i].high); l = Math.min(l, B[i].low); } return h - l; }).filter(v => v > 0).sort((a, b) => a - b);
        const raw = Math.max(tick, (rg[Math.floor(rg.length / 2)] || tick * 30) / 30 / tick), e = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / e;
        I2.__step = tick * (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * e;
      }
      G.forEach(g => {
        let hi = -Infinity, lo = Infinity; for (let i = g.i0; i <= g.i1; i++) { hi = Math.max(hi, B[i].high); lo = Math.min(lo, B[i].low); }
        if (!isFinite(hi)) return; const r = rowsOf(lo, hi, I2, tick), rows = Array.from({ length: r.N }, () => []), t0 = I.per === "Week" ? +String(g.k).slice(1) : Math.floor(B[g.i0].timestamp / 864e5) * 864e5;
        let p0 = null, ibHi = -Infinity, ibLo = Infinity;
        for (let i = g.i0; i <= g.i1; i++) {
          const b = B[i], p = Math.floor((b.timestamp - t0) / pm); if (p0 == null) p0 = p; const q = p - p0;
          const a = Math.max(0, Math.min(r.N - 1, Math.floor((b.low - r.lo) / r.step + 1e-9))), z = Math.max(a, Math.min(r.N - 1, Math.floor((b.high - r.lo) / r.step - 1e-9)));
          for (let k = a; k <= z; k++) { const L = rows[k]; if (L[L.length - 1] !== q) L.push(q); }
          if (q < I.ib) { ibHi = Math.max(ibHi, b.high); ibLo = Math.min(ibLo, b.low); }
        }
        const tot = rows.map(L => L.length); let poc = 0; tot.forEach((v, k) => { if (v > tot[poc] || (v === tot[poc] && Math.abs(k - r.N / 2) < Math.abs(poc - r.N / 2))) poc = k; });
        const [va0, va1] = valueArea(tot, poc, I.va), rowOf = v => Math.max(0, Math.min(r.N - 1, Math.floor((v - r.lo) / r.step + 1e-9)));
        R.$tpo.push(Object.assign({}, g, r, { rows, tot, poc, va0, va1, ibHi, ibLo, op: rowOf(B[g.i0].open), cl: rowOf(B[g.i1].close) }));
      });
      return R;
    },
    paint: (ctx, P) => {
      const { R, I, st, X, Y, from, to, bs, W } = P, half = Math.max(1, (bs.bar || 6) / 2), C = id => st.sh[id] && st.sh[id].on ? col(st.sh[id].c.c, st.sh[id].c.op) : null;
      if (R.$msg) { ctx.font = "500 12px Inter, system-ui, sans-serif"; ctx.fillStyle = C("let") || "#787B86"; ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillText(R.$msg, 12, 54); return; }
      const L = R.$tpo || [];
      L.forEach((g, gi) => {
        if (g.i1 < from || g.i0 > to) return;
        const rh = Math.abs(Y(g.lo) - Y(g.lo + g.step)), letters = I.show !== "Blocks" && rh >= 7, fs = Math.max(7, Math.min(13, Math.floor(rh) - 1));
        ctx.font = `500 ${fs}px "JetBrains Mono", ui-monospace, monospace`; const cw = letters ? ctx.measureText("M").width + 1 : Math.max(2, Math.min(9, rh * .9));
        const xa = X(g.i0) - half + 4, xe = X(g.i1) + half, wid = Math.max(...g.tot) * cw + 12, x0 = Math.max(xa, Math.min(14, xe - wid)); // a la vista aunque la sesión empiece fuera
        const sp = C("sp");
        for (let k = 0; k < g.N; k++) {
          const yc = Y(g.lo + (k + .5) * g.step), list = g.rows[k]; if (!list.length) continue;
          if (sp && list.length === 1 && k > 0 && k < g.N - 1) { ctx.fillStyle = sp; ctx.fillRect(x0 - 3, yc - rh / 2, cw + 3, rh); }
          const c = k === g.poc ? C("poc") : k >= g.va0 && k <= g.va1 ? C("va") : C("let"); if (!c) continue; ctx.fillStyle = c;
          ctx.textAlign = "left"; ctx.textBaseline = "middle";
          list.forEach((q, j) => { const x = x0 + j * cw; if (letters) ctx.fillText(TPO_L[q % 52], x, yc); else ctx.fillRect(x, yc - rh * .4, cw - 1, Math.max(1, rh * .8)); });
        }
        const ib = C("ibr"); if (ib && isFinite(g.ibHi)) { ctx.strokeStyle = ib; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0 - 3, Y(g.ibHi)); ctx.lineTo(x0 - 3, Y(g.ibLo)); ctx.stroke(); }
        const oc = C("op"); if (oc) { ctx.fillStyle = oc; const yo = Y(g.lo + (g.op + .5) * g.step); ctx.beginPath(); ctx.moveTo(x0 - 9, yo - 4); ctx.lineTo(x0 - 4, yo); ctx.lineTo(x0 - 9, yo + 4); ctx.closePath(); ctx.fill();
          const yc = Y(g.lo + (g.cl + .5) * g.step), xc = x0 + g.rows[g.cl].length * cw + 2; ctx.beginPath(); ctx.moveTo(xc + 5, yc - 4); ctx.lineTo(xc, yc); ctx.lineTo(xc + 5, yc + 4); ctx.closePath(); ctx.fill(); }
        const pc = C("poc"); if (pc && I.ext) { const y = Math.round(Y(g.lo + (g.poc + .5) * g.step)) + .5, nx = L[gi + 1] ? X(L[gi + 1].i0) - half : W; ctx.strokeStyle = pc; ctx.lineWidth = 1; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(nx, y); ctx.stroke(); ctx.setLineDash([]); }
      });
    } });

  /* ----- patrones automáticos (4-dic-2026), como «Patrones de gráfico automáticos» de TradingView -----
     Pivotes en zigzag (máximo o mínimo de N velas a cada lado) y, sobre ellos: dobles y triples techos y suelos, hombro-cabeza-
     hombro (normal e invertido), triángulos (ascendente, descendente y simétrico), cuñas, canales, rectángulos, ensanchamientos,
     banderas y banderines, y el impulso de 5 ondas de Elliott (reglas básicas). Se dibuja si ya rompió (línea continua y marca)
     o si aún se está formando (discontinua). */
  const PATN = { dt: ["Doble techo", "bear"], db: ["Doble suelo", "bull"], tt: ["Triple techo", "bear"], tb: ["Triple suelo", "bull"], hs: ["Hombro-cabeza-hombro", "bear"], ihs: ["HCH invertido", "bull"],
    at: ["Triángulo ascendente", "bull"], dtr: ["Triángulo descendente", "bear"], str: ["Triángulo simétrico", "neu"], rw: ["Cuña ascendente", "bear"], fw: ["Cuña descendente", "bull"],
    cu: ["Canal alcista", "neu"], cd: ["Canal bajista", "neu"], rect: ["Rectángulo", "neu"], brd: ["Ensanchamiento", "neu"],
    bf: ["Bandera alcista", "bull"], bef: ["Bandera bajista", "bear"], bp: ["Banderín alcista", "bull"], bep: ["Banderín bajista", "bear"], ewu: ["Impulso alcista (Elliott)", "bull"], ewd: ["Impulso bajista (Elliott)", "bear"] };
  function zigzag(B, L) {
    const hi = M.pivots(B.map(b => b.high), L, L, true), lo = M.pivots(B.map(b => b.low), L, L, false), P = [];
    for (let i = 0; i < B.length; i++) [hi[i] ? { i, v: B[i].high, h: true } : null, lo[i] ? { i, v: B[i].low, h: false } : null].forEach(c => {
      if (!c) return; const p = P[P.length - 1]; if (!p || p.h !== c.h) P.push(c); else if (c.h ? c.v > p.v : c.v < p.v) P[P.length - 1] = c; });
    return P;
  }
  const fitLine = pts => { const n = pts.length, mx = pts.reduce((s, p) => s + p.i, 0) / n, my = pts.reduce((s, p) => s + p.v, 0) / n; let sxy = 0, sxx = 0; pts.forEach(p => { sxy += (p.i - mx) * (p.v - my); sxx += (p.i - mx) ** 2; }); const m = sxx ? sxy / sxx : 0; return { m, at: i => my + m * (i - mx) }; };
  function patterns(B, I) {
    const n = B.length, P = zigzag(B, Math.max(2, Math.round(I.len))), tol = Math.max(1, I.err) / 100, flat = Math.max(1, I.flat) / 100, atr = M.atr(B, 14), out = [];
    const after = (from, test) => { for (let k = from + 1; k < n; k++) if (test(B[k].close, k)) return k; return -1; };
    const add = (t, pts, o) => out.push(Object.assign({ t, pts, end: pts[pts.length - 1].i, beg: pts[0].i }, o));
    const big = (ht, i) => ht >= 1.5 * (atr[i] || 0);
    for (let j = 2; j < P.length; j++) {
      const a = P[j - 2], b = P[j - 1], c = P[j];
      if (I.dbl && !b.h === !!a.h && a.h === c.h) { // dos techos (o suelos) parecidos con un valle (o pico) en medio
        const ht = a.h ? Math.max(a.v, c.v) - b.v : b.v - Math.min(a.v, c.v);
        if (ht > 0 && big(ht, c.i) && Math.abs(a.v - c.v) <= tol * ht) { const br = after(c.i, v => a.h ? v < b.v : v > b.v); add(a.h ? "dt" : "db", [a, b, c], { lines: [[b.i, b.v, br > 0 ? br : Math.min(n - 1, c.i + (c.i - a.i) / 2), b.v, 1]], brk: br }); }
      }
      if (j < 4) continue;
      const q = P.slice(j - 4, j + 1), [p0, p1, p2, p3, p4] = q;
      if (p0.h === p2.h && p2.h === p4.h && p1.h === p3.h && p0.h !== p1.h) {
        const up = p0.h, ext = [p0, p2, p4].map(x => x.v), nk = fitLine([p1, p3]), ht = up ? Math.max(...ext) - Math.max(p1.v, p3.v) : Math.min(p1.v, p3.v) - Math.min(...ext);
        if (ht > 0 && big(ht, p4.i)) {
          const head = up ? p2.v - Math.max(p0.v, p4.v) : Math.min(p0.v, p4.v) - p2.v;
          if (I.hs && head >= tol * ht && Math.abs(p0.v - p4.v) <= 1.5 * tol * ht) { const br = after(p4.i, (v, k) => up ? v < nk.at(k) : v > nk.at(k)), e = br > 0 ? br : Math.min(n - 1, p4.i + Math.round((p4.i - p0.i) / 3)); add(up ? "hs" : "ihs", q, { lines: [[p1.i, nk.at(p1.i), e, nk.at(e), 1]], brk: br, head: p2 }); }
          else if (I.tri3 && Math.max(...ext) - Math.min(...ext) <= tol * ht && Math.abs(p1.v - p3.v) <= tol * ht) { /* los valles (o picos) de en medio, también a la par */ const lv = up ? Math.min(p1.v, p3.v) : Math.max(p1.v, p3.v), br = after(p4.i, v => up ? v < lv : v > lv); add(up ? "tt" : "tb", q, { lines: [[p1.i, lv, br > 0 ? br : Math.min(n - 1, p4.i + 5), lv, 1]], brk: br }); }
        }
      }
      if (j >= 5 && I.ew) { // impulso: 0-1-2-3-4-5 alternos, la 2 no pasa del 0, la 3 no es la más corta, la 4 no entra en la zona de la 1
        const w = P.slice(j - 5, j + 1), up = !w[0].h, s = up ? 1 : -1, L1 = s * (w[1].v - w[0].v), L3 = s * (w[3].v - w[2].v), L5 = s * (w[5].v - w[4].v);
        const pre = P[j - 6], corr = pre && s * (w[0].v - pre.v) < 0 && Math.abs(w[0].v - pre.v) > 1.2 * Math.abs(w[5].v - w[0].v); // tras un movimiento mayor en contra, es una corrección (bandera), no un impulso
        if (!corr && L1 > 0 && L3 > 0 && L5 > 0 && s * (w[2].v - w[0].v) > 0 && s * (w[4].v - w[1].v) > 0 && s * (w[3].v - w[1].v) > 0 && s * (w[5].v - w[3].v) > 0 && L3 >= Math.min(L1, L5) && big(s * (w[5].v - w[0].v), w[5].i)) add(up ? "ewu" : "ewd", w, { ew: true, brk: -1 });
      }
      /* figuras de dos líneas: 5 o 6 pivotes alternos */
      for (const len of [6, 5]) {
        if (j < len - 1) continue; const w = P.slice(j - len + 1, j + 1), H = w.filter(x => x.h), Lo = w.filter(x => !x.h); if (H.length < 2 || Lo.length < 2) continue;
        const u = fitLine(H), d = fitLine(Lo), i0 = w[0].i, i1 = w[w.length - 1].i, W = i1 - i0, h0 = u.at(i0) - d.at(i0), h1 = u.at(i1) - d.at(i1), hm = (h0 + h1) / 2;
        if (!(h0 > 0 && h1 > 0) || !big(hm, i1) || W < 8) continue;
        if (H.some(x => Math.abs(x.v - u.at(x.i)) > tol * hm) || Lo.some(x => Math.abs(x.v - d.at(x.i)) > tol * hm)) continue;
        const su = u.m * W / hm, sd = d.m * W / hm, fu = Math.abs(su) < flat, fd = Math.abs(sd) < flat, conv = h1 < .75 * h0, dv = h1 > 1.33 * h0;
        let t = null;
        if (conv) t = fu && sd > 0 ? (I.tri ? "at" : null) : fd && su < 0 ? (I.tri ? "dtr" : null) : su < 0 && sd > 0 ? (I.tri ? "str" : null) : su > 0 && sd > 0 ? (I.wed ? "rw" : null) : su < 0 && sd < 0 ? (I.wed ? "fw" : null) : null;
        else if (dv) t = I.chn ? "brd" : null;
        else t = !I.chn ? null : fu && fd ? "rect" : su > 0 && sd > 0 ? "cu" : su < 0 && sd < 0 ? "cd" : null;
        /* bandera o banderín: antes, un mástil fuerte en contra de la inclinación (o recto) */
        const pole = P[j - len], pole0 = P[j - len - 1];
        if (I.flag && pole && pole0 && (t === "cu" || t === "cd" || t === "rect" || t === "str" || t === "rw" || t === "fw")) {
          const mv = pole.v - pole0.v, pm = Math.abs(mv);
          if (pm >= 2.5 * hm && pm >= 3 * (atr[pole.i] || 0) && pole.i - pole0.i <= W * 1.5) {
            const bull = mv > 0, cnt = bull ? su <= flat && sd <= flat : su >= -flat && sd >= -flat;
            if (cnt) t = conv ? (bull ? "bp" : "bep") : (bull ? "bf" : "bef");
          }
        }
        if (!t) continue;
        const e = Math.min(n - 1, i1 + Math.max(3, Math.round(W / 4))), br = after(i1, (v, k) => v > u.at(k) || v < d.at(k));
        add(t, w, { lines: [[i0, u.at(i0), br > 0 ? br : e, u.at(br > 0 ? br : e)], [i0, d.at(i0), br > 0 ? br : e, d.at(br > 0 ? br : e)]], brk: br, two: true, pole: t[0] === "b" && t !== "brd" ? [pole0, pole] : null });
        break;
      }
    }
    /* sin repetir: los que comparten pivotes se quedan con el más completo (o el más reciente) */
    const rank = t => ({ hs: 6, ihs: 6, tt: 5, tb: 5, ewu: 5, ewd: 5, bf: 4, bef: 4, bp: 4, bep: 4, at: 3, dtr: 3, str: 3, rw: 3, fw: 3, cu: 2, cd: 2, rect: 2, brd: 2, dt: 1, db: 1 })[t] || 0;
    out.sort((x, y) => rank(y.t) - rank(x.t) || y.end - x.end);
    const keep = [], used = new Set();
    out.forEach(p => { const ids = p.pts.map(x => x.i); if (ids.filter(i => used.has(i)).length > 1) return; keep.push(p); ids.forEach(i => used.add(i)); });
    let res = keep;
    if (I.last) { const seen = new Set(); res = keep.sort((x, y) => y.end - x.end).filter(p => { const k = PATN[p.t][0]; if (seen.has(k)) return false; seen.add(k); return true; }); }
    if (!I.forming) res = res.filter(p => p.brk > 0 || p.ew);
    return res.sort((x, y) => x.beg - y.beg);
  }
  def("AUTOPAT", { tfable: false, noScale: true, name: "Patrones automáticos", short: "Patrones", cat: "Niveles", ov: true, prec: "price",
    desc: "Busca solo dobles y triples techos y suelos, hombro-cabeza-hombro, triángulos, cuñas, canales, banderas y el impulso de Elliott.",
    inputs: [In.g("Búsqueda"), In.i("len", "Longitud de los pivotes", 5, { max: 50 }), In.f("err", "Margen de error (%)", 15, { min: 1, max: 50, step: 1 }), In.f("flat", "Plano si se inclina menos de (%)", 20, { min: 1, max: 60, step: 1, sl: false }),
      In.b("last", "Solo el último de cada tipo", true), In.b("forming", "También los que aún no han roto", true),
      In.g("Patrones"), In.b("dbl", "Dobles techos y suelos", true), In.b("tri3", "Triples techos y suelos", true), In.b("hs", "Hombro-cabeza-hombro", true), In.b("tri", "Triángulos", true),
      In.b("wed", "Cuñas", true), In.b("chn", "Canales, rectángulos y ensanchamientos", true), In.b("flag", "Banderas y banderines", true), In.b("ew", "Ondas de Elliott (impulso de 5)", true)],
    shapes: [{ id: "bull", t: "Alcistas", c: "#089981" }, { id: "bear", t: "Bajistas", c: "#F23645" }, { id: "neu", t: "Neutrales", c: "#2962FF" }, { id: "lab", t: "Nombres", c: "#787B86" }],
    calc: (B, I) => ({ $pat: patterns(B, I) }),
    paint: (ctx, P) => {
      const { R, st, X, Y, from, to } = P, C = id => st.sh[id] && st.sh[id].on ? col(st.sh[id].c.c, st.sh[id].c.op) : null, showLab = st.sh.lab && st.sh.lab.on;
      (R.$pat || []).forEach(p => {
        const e2 = p.lines ? Math.max(p.end, ...p.lines.map(l => l[2])) : p.end; if (e2 < from || p.beg > to) return;
        const dir = PATN[p.t][1], c = C(dir); if (!c) return; const done = p.brk > 0 || p.ew;
        ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 1.6; ctx.setLineDash([]);
        if (p.pole) { ctx.beginPath(); ctx.moveTo(X(p.pole[0].i), Y(p.pole[0].v)); ctx.lineTo(X(p.pole[1].i), Y(p.pole[1].v)); ctx.stroke(); }
        if (!p.two || p.ew) { ctx.beginPath(); p.pts.forEach((q, k) => { const x = X(q.i), y = Y(q.v); if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.stroke(); }
        (p.lines || []).forEach(l => { ctx.setLineDash(done ? [] : [5, 4]); ctx.lineWidth = l[4] ? 1.2 : 1.6; ctx.beginPath(); ctx.moveTo(X(l[0]), Y(l[1])); ctx.lineTo(X(l[2]), Y(l[3])); ctx.stroke(); });
        ctx.setLineDash([]);
        if (p.two && !p.ew) { ctx.globalAlpha = .07; ctx.beginPath(); const [u, d] = p.lines; ctx.moveTo(X(u[0]), Y(u[1])); ctx.lineTo(X(u[2]), Y(u[3])); ctx.lineTo(X(d[2]), Y(d[3])); ctx.lineTo(X(d[0]), Y(d[1])); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; }
        if (p.ew) { ctx.font = "600 11px Inter, system-ui, sans-serif"; ctx.textAlign = "center"; p.pts.forEach((q, k) => { if (!k) return; ctx.textBaseline = q.h ? "bottom" : "top"; ctx.fillText(String(k), X(q.i), Y(q.v) + (q.h ? -4 : 4)); }); }
        if (p.brk > 0) { const b = P.chart.getDataList()[p.brk]; if (b) { const x = X(p.brk), yb = Y(b.close), d = dir === "bear" ? 1 : -1; ctx.beginPath(); ctx.moveTo(x, yb + d * 14); ctx.lineTo(x - 5, yb + d * 22); ctx.lineTo(x + 5, yb + d * 22); ctx.closePath(); ctx.fill(); } }
        if (showLab) {
          const top = dir !== "bull", ref = p.pts.reduce((m, q) => top ? (q.v > m.v ? q : m) : (q.v < m.v ? q : m), p.pts[0]), txt = PATN[p.t][0] + (done ? "" : " (formándose)");
          ctx.font = "600 11px Inter, system-ui, sans-serif"; const tw = ctx.measureText(txt).width + 12, x = X((p.beg + p.end) / 2) - tw / 2, y = Y(ref.v) + (top ? -30 : 12);
          ctx.globalAlpha = .92; ctx.fillStyle = c; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, tw, 18, 4); else ctx.rect(x, y, tw, 18); ctx.fill(); ctx.globalAlpha = 1;
          ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(txt, x + 6, y + 9);
        }
      });
    } });

  /* ======================= cálculo y pintado ======================= */
  const CACHE = new Map(); // id del indicador → { R, I, n }
  const KEY = S => "TV_" + S.id;
  const HTF = new Map(); // velas de otros marcos (1 minuto en caché)
  async function htfBars(e, tf) {
    const k = (e.sym || "") + "|" + tf, c = HTF.get(k); if (c && Date.now() - c.t < 60000) return c.bars;
    let bars = c ? c.bars : []; try { const r = await e.fetch(tf); bars = (r && r.bars) || r || []; } catch (er) { /* sin velas de ese marco */ }
    HTF.set(k, { t: Date.now(), bars }); return bars;
  }
  /* pasa lo calculado en el marco mayor a las velas del gráfico: con «Esperar al cierre», solo en la última vela de cada vela cerrada del marco mayor */
  function mapHTF(S, Rh, HB, list, I, e) {
    const n = list.length, msH = U.TF_MS[I.__tf] || 0, msC = U.TF_MS[e.tf] || 0, J = new Array(n).fill(-1); let j = 0;
    for (let i = 0; i < n; i++) { const t = list[i].timestamp; while (j + 1 < HB.length && HB[j + 1].timestamp <= t) j++; if (HB[j] && HB[j].timestamp <= t) J[i] = j; }
    const pick = i => { const k = J[i]; if (k < 0) return -1; if (!I.__wait) return k; const lastIn = i + 1 >= n || J[i + 1] !== k, closed = list[i].timestamp + msC >= HB[k].timestamp + msH; return lastIn && closed ? k : -1; };
    const K = list.map((_, i) => pick(i)), R = {};
    S.plots.forEach(p => { const a = Rh[p.id]; if (a) R[p.id] = K.map(k => k >= 0 && ok(a[k]) ? a[k] : null); });
    if (Rh.$ci) { R.$ci = {}; Object.keys(Rh.$ci).forEach(id => { R.$ci[id] = K.map(k => k >= 0 ? Rh.$ci[id][k] : null); }); }
    if (Rh.$fill) { R.$fill = {}; Object.keys(Rh.$fill).forEach(id => { R.$fill[id] = J.map(k => k >= 0 ? Rh.$fill[id][k] : 0); }); }
    if (Rh.$sh) { R.$sh = {}; Object.keys(Rh.$sh).forEach(id => { R.$sh[id] = Rh.$sh[id].map(z => { const i = J.indexOf(z.i); return i >= 0 ? Object.assign({}, z, { i }) : null; }).filter(Boolean); }); }
    return R;
  }
  /* indicador sobre indicador: la «Fuente» puede ser «ind:<id>:<línea>» (la línea de otro indicador del gráfico, con sus entradas) */
  const isRef = v => typeof v === "string" && v.startsWith("ind:");
  const refOf = (S, I) => { for (const q of S.inputs) if (q.t === "src" && isRef(I[q.id])) return I[q.id]; return null; };
  function srcSeries(ref, list, e, depth) {
    const [, id, plot] = ref.split(":"), all = e.list ? e.list() : [], sx = all.find(y => y.id === id); if (!sx || depth > 4) return null;
    const SS = SPECS[sx.n]; if (!SS) return null;
    const I2 = resolveSrc(SS, inputsOf(SS, sx), list, e, depth + 1); let R = {};
    try { R = SS.calc(list, I2, { tf: e.tf, sym: e.sym, digits: e.digits }) || {}; } catch (er) { return null; }
    const a = R[plot]; if (!Array.isArray(a)) return null; const P = SS.plots.find(p => p.id === plot), o = P ? offOf(P, I2) : 0;
    return list.map((_, i) => { const j = i - o; return j >= 0 && j < a.length && ok(a[j]) ? a[j] : null; });
  }
  function resolveSrc(S, I, list, e, depth) {
    let out = I; S.inputs.forEach(q => { if (q.t === "src" && isRef(I[q.id])) out = Object.assign({}, out, { [q.id]: srcSeries(I[q.id], list, e, depth || 0) || "close" }); });
    return out;
  }
  function calcFor(S, list, ind) {
    const e = ind.extendData || {}, I0 = inputsOf(S, e.x), I = refOf(S, I0) ? resolveSrc(S, I0, list, e) : I0;
    if (I.__tf && e.fetch && !refOf(S, I0) && (U.TF_MS[I.__tf] || 0) > (U.TF_MS[e.tf] || 0)) return (async () => {
      let HB = await htfBars(e, I.__tf); const lastT = list.length ? list[list.length - 1].timestamp : Infinity; HB = HB.filter(b => b.timestamp <= lastT); // en la repetición, nada del futuro
      let Rh = {}; try { Rh = S.calc(HB, I, { tf: I.__tf }) || {}; } catch (er) { console.error("indicador", S.id, er); }
      return finish(S, list, ind, I, mapHTF(S, Rh, HB, list, I, e), true);
    })();
    let R = {}; try { R = S.calc(list, I, { tf: e.tf, sym: e.sym, digits: e.digits }) || {}; } catch (er) { console.error("indicador", S.id, er); R = {}; }
    return finish(S, list, ind, I, R, false);
  }
  /* un nivel que depende de una entrada del código (hline(nivel)): vale lo calculado, salvo que se haya cambiado en Aspecto */
  const hvals = (S, st, R) => { if (R.$h) S.hlines.forEach(h => { if (ok(R.$h[h.id]) && st.h[h.id].v === h.v) st.h[h.id].v = R.$h[h.id]; }); return st; };
  function finish(S, list, ind, I, R, htf) {
    const st = hvals(S, styleOf(S, (ind.extendData || {}).x), R), n = list.length;
    if (htf) I = Object.assign({}, I, { __htf: 1 });
    CACHE.set(ind.id, { S, R, I, n, st, htf }); // S: con código, el indicador puede cambiar y lo calculado antes ya no vale
    const out = list.map(() => ({}));
    if (S.noScale) return out; // como las líneas de Pine (pivotes, Zig Zag, regresión): no cambian la escala ni llevan etiqueta
    S.plots.forEach(p => { const a = R[p.id]; if (!a || !st.p[p.id].on) return; const o = offOf(p, I); for (let i = 0; i < n; i++) { const j = i - o; if (j >= 0 && j < n && ok(a[j])) out[i][p.id] = a[j]; } });
    if (!st.lbl && n) S.plots.forEach(p => { delete out[n - 1][p.id]; });
    S.hlines.forEach(h => { if (!st.h[h.id].on) return; for (let i = 0; i < n - 1; i++) out[i]["h_" + h.id] = st.h[h.id].v; }); // los niveles cuentan para la escala (sin etiqueta)
    return out;
  }
  const dashOf = (s, w) => s === "dashed" ? [Math.max(4, w * 3), Math.max(3, w * 2)] : s === "dotted" ? [Math.max(1, w), Math.max(2, w * 2)] : [];
  /* formas de plotshape (tamaños tiny…huge de TradingView). side: -1 hacia arriba del punto, 1 hacia abajo, 0 centrada */
  const SHSZ = { tiny: 4, small: 6, normal: 8, large: 11, huge: 15 };
  function shape(ctx, kind, x, y, side, s, c, text) {
    ctx.fillStyle = c; ctx.strokeStyle = c;
    if (kind === "labelUp" || kind === "labelDown") {
      const up = kind === "labelUp", t = text || "", hh = 17;
      ctx.font = "500 11px Inter, system-ui, sans-serif"; const tw = Math.max(14, ctx.measureText(t).width + 10);
      const tip = up ? (side === -1 ? y - hh - 6 : y) : (side === 1 ? y + hh + 6 : y), y0 = up ? tip + 6 : tip - 6 - hh;
      ctx.beginPath(); ctx.moveTo(x, tip); ctx.lineTo(x - 5, up ? y0 : y0 + hh); ctx.lineTo(x + 5, up ? y0 : y0 + hh); ctx.closePath(); ctx.fill();
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x - tw / 2, y0, tw, hh, 3); else ctx.rect(x - tw / 2, y0, tw, hh); ctx.fill();
      if (t) { ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(t, x, y0 + hh / 2); }
      return;
    }
    const cy = side === -1 ? y - s : side === 1 ? y + s : y;
    ctx.beginPath(); ctx.lineWidth = Math.max(1.5, s / 3);
    if (kind === "triUp") { ctx.moveTo(x, cy - s); ctx.lineTo(x - s, cy + s * .8); ctx.lineTo(x + s, cy + s * .8); ctx.closePath(); ctx.fill(); }
    else if (kind === "triDown") { ctx.moveTo(x, cy + s); ctx.lineTo(x - s, cy - s * .8); ctx.lineTo(x + s, cy - s * .8); ctx.closePath(); ctx.fill(); }
    else if (kind === "circle") { ctx.arc(x, cy, s * .8, 0, Math.PI * 2); ctx.fill(); }
    else if (kind === "square") { ctx.rect(x - s * .8, cy - s * .8, s * 1.6, s * 1.6); ctx.fill(); }
    else if (kind === "diamond") { ctx.moveTo(x, cy - s); ctx.lineTo(x + s * .8, cy); ctx.lineTo(x, cy + s); ctx.lineTo(x - s * .8, cy); ctx.closePath(); ctx.fill(); }
    else if (kind === "cross") { ctx.moveTo(x - s, cy); ctx.lineTo(x + s, cy); ctx.moveTo(x, cy - s); ctx.lineTo(x, cy + s); ctx.stroke(); }
    else if (kind === "xcross") { const d = s * .75; ctx.moveTo(x - d, cy - d); ctx.lineTo(x + d, cy + d); ctx.moveTo(x + d, cy - d); ctx.lineTo(x - d, cy + d); ctx.stroke(); }
    else if (kind === "arrowUp" || kind === "arrowDown") { const d = kind === "arrowUp" ? -1 : 1, tip = cy + d * s * 1.2, base = cy - d * s * 1.2; ctx.moveTo(x, tip); ctx.lineTo(x - s * .8, tip - d * s * .9); ctx.lineTo(x - s * .3, tip - d * s * .9); ctx.lineTo(x - s * .3, base); ctx.lineTo(x + s * .3, base); ctx.lineTo(x + s * .3, tip - d * s * .9); ctx.lineTo(x + s * .8, tip - d * s * .9); ctx.closePath(); ctx.fill(); }
    else if (kind === "flag") { ctx.lineWidth = 1.5; ctx.moveTo(x - s * .6, cy + s); ctx.lineTo(x - s * .6, cy - s); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - s * .6, cy - s); ctx.lineTo(x + s * .8, cy - s * .5); ctx.lineTo(x - s * .6, cy); ctx.closePath(); ctx.fill(); }
    if (text) { ctx.font = "500 11px Inter, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = side === 1 ? "top" : "bottom"; ctx.fillText(text, x, side === 1 ? cy + s + 3 : cy - s - 3); }
  }
  function draw(S, { ctx, chart, indicator, bounding, xAxis, yAxis }) {
    const C = CACHE.get(indicator.id); if (!C || C.S !== S) return true;
    const { R, I, n } = C, st = hvals(S, styleOf(S, (indicator.extendData || {}).x), R), W = bounding.width, Hh = bounding.height;
    let vr; try { vr = chart.getVisibleRange(); } catch (e) { return true; }
    const bs = chart.getBarSpace() || { bar: 6, gapBar: 4 }, maxOff = Math.max(0, R.$fut || 0, ...S.plots.map(p => offOf(p, I)));
    const from = Math.max(0, Math.floor(vr.from) - 2), to = Math.min(n - 1 + maxOff, Math.ceil(vr.realTo != null ? vr.realTo : vr.to) + 2);
    const X = i => xAxis.convertToPixel(i), Y = v => yAxis.convertToPixel(v);
    const ser = id => { if (id.startsWith("$")) { const a = R[id.slice(1)]; return Array.isArray(a) ? { a, o: 0 } : null; } if (id.startsWith("h:")) { const h = st.h[id.slice(2)]; return h && h.on ? { lv: h.v } : null; } const p = S.plots.find(q => q.id === id), a = R[id]; if (!p || !a) return null; return { a, o: offOf(p, I) }; };
    const valAt = (s, i) => s.lv != null ? s.lv : (s.a[i - s.o] != null && ok(s.a[i - s.o]) ? s.a[i - s.o] : null);
    ctx.save(); ctx.lineJoin = "round"; ctx.lineCap = "butt";
    if (S.under) { try { S.under(ctx, { R, st, X, from, to, bs, W, Hh }); } catch (e) { console.error("indicador", S.id, e); } }
    /* fondos */
    S.fills.forEach(f => {
      const fs = st.f[f.id]; if (!fs || !fs.on) return;
      if (f.zone) { // degradado de sobrecompra / sobreventa (como el RSI de TradingView)
        const s = ser(f.a); if (!s) return; const yL = Y(f.zone.lv), yE = Y(f.zone.ext), up = f.zone.ext > f.zone.lv;
        ctx.save(); ctx.beginPath(); if (up) ctx.rect(0, Math.min(yE, yL) - 2000, W, yL - Math.min(yE, yL) + 2000); else ctx.rect(0, yL, W, Hh + 2000); ctx.clip();
        const g = ctx.createLinearGradient(0, yL, 0, yE); g.addColorStop(0, col(fs.cs[0].c, 0)); g.addColorStop(1, col(fs.cs[0].c, fs.cs[0].op)); ctx.fillStyle = g;
        let open = false; ctx.beginPath(); let lastX = null;
        for (let i = from; i <= to; i++) { const v = valAt(s, i); if (v == null) { if (open) { ctx.lineTo(lastX, yL); ctx.closePath(); open = false; } continue; } const x = X(i), y = Y(v); if (!open) { ctx.moveTo(x, yL); ctx.lineTo(x, y); open = true; } else ctx.lineTo(x, y); lastX = x; }
        if (open) { ctx.lineTo(lastX, yL); ctx.closePath(); } ctx.fill(); ctx.restore(); return;
      }
      const a = ser(f.a), b = ser(f.b); if (!a || !b) return;
      if (a.lv != null && b.lv != null) { ctx.fillStyle = col(fs.cs[0].c, fs.cs[0].op); const y1 = Y(a.lv), y2 = Y(b.lv); ctx.fillRect(0, Math.min(y1, y2), W, Math.abs(y2 - y1)); return; }
      const ci = R.$fill && R.$fill[f.id];
      for (let i = from; i < to; i++) {
        const a0 = valAt(a, i), a1 = valAt(a, i + 1), b0 = valAt(b, i), b1 = valAt(b, i + 1); if (a0 == null || a1 == null || b0 == null || b1 == null) continue;
        const kk = ci ? ci[i - (a.o || 0)] : 0; if (ci && (kk == null || kk < 0)) continue; /* na: sin relleno */
        const k = kk || 0, c = fs.cs[k] || fs.cs[0]; ctx.fillStyle = typeof kk === "string" ? kk : col(c.c, c.op);
        const x0 = X(i), x1 = X(i + 1); ctx.beginPath(); ctx.moveTo(x0, Y(a0)); ctx.lineTo(x1, Y(a1)); ctx.lineTo(x1, Y(b1)); ctx.lineTo(x0, Y(b0)); ctx.closePath(); ctx.fill();
      }
    });
    /* niveles */
    S.hlines.forEach(h => { const hs = st.h[h.id]; if (!hs.on) return; const y = Math.round(Y(hs.v)) + .5; ctx.strokeStyle = col(hs.c.c, hs.c.op); ctx.lineWidth = hs.w; ctx.setLineDash(dashOf(hs.s, hs.w)); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); });
    ctx.setLineDash([]);
    /* líneas */
    S.plots.forEach(p => {
      const ps = st.p[p.id], a = R[p.id]; if (!ps.on || !a) return; const o = offOf(p, I), ci = R.$ci && R.$ci[p.id];
      const cAt = j => { const k = ci ? ci[j] : 0; if (typeof k === "string") return k; /* color puesto por el código del usuario */ if (k == null || k < 0) return null; const c = ps.cs[k] || ps.cs[0]; return col(c.c, c.op); };
      const t = ps.type, w = p.wKey && !ps.wu ? Math.max(1, +I[p.wKey] || 1) : ps.w, base = Y(0), bw = Math.max(1, (bs.gapBar || bs.bar * .7)); /* wKey: el grosor sale de una entrada */
      ctx.lineWidth = w;
      if (t === "cols" || t === "hist") {
        for (let i = from; i <= to; i++) { const j = i - o, v = a[j]; if (!ok(v)) continue; const c = cAt(j); if (!c) continue; const x = X(i), y = Y(v);
          if (t === "cols") { ctx.fillStyle = c; ctx.fillRect(x - bw / 2, Math.min(y, base), bw, Math.max(1, Math.abs(base - y))); } else { ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x, y); ctx.stroke(); } }
        return;
      }
      if (t === "circles" || t === "cross") {
        for (let i = from; i <= to; i++) { const j = i - o, v = a[j]; if (!ok(v)) continue; const c = cAt(j); if (!c) continue; const x = X(i), y = Y(v), r = t === "circles" ? 1 + w * .75 : 1.5 + w;
          if (t === "circles") { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); } else { ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke(); } }
        return;
      }
      const brk = t === "linebr" || t === "areabr" || t === "stepbr", step = t === "step" || t === "stepbr" || t === "stepd", area = t === "area" || t === "areabr";
      let prev = null; // { x, y, j }
      const seg = (p0, p1, c) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(p0.x, p0.y); if (step) { ctx.lineTo(p1.x, p0.y); ctx.lineTo(p1.x, p1.y); } else ctx.lineTo(p1.x, p1.y); ctx.stroke();
        if (area) { ctx.fillStyle = c.startsWith("rgba") ? c.replace(/[\d.]+\)$/, m => (parseFloat(m) * .25) + ")") : col(c, 25); ctx.beginPath(); ctx.moveTo(p0.x, base); ctx.lineTo(p0.x, p0.y); if (step) ctx.lineTo(p1.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p1.x, base); ctx.closePath(); ctx.fill(); } };
      for (let i = Math.max(0, from - 300); i <= to; i++) { // un poco antes de lo que se ve, para unir con el último valor
        const j = i - o, v = j >= 0 && j < a.length ? a[j] : null;
        if (R.$brk && R.$brk[j]) prev = null; // otro periodo (puntos pivote): la línea empieza de nuevo
        if (!ok(v)) { if (brk) prev = null; continue; }
        const pt = { x: X(i), y: Y(v), j };
        if (prev && i >= from) { const c = cAt(j); if (c) seg(prev, pt, c); }
        if (t === "stepd" && prev && prev.y !== pt.y && i >= from) { const c = cAt(j); if (c) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(pt.x, pt.y - 3 - w); ctx.lineTo(pt.x + 3 + w, pt.y); ctx.lineTo(pt.x, pt.y + 3 + w); ctx.lineTo(pt.x - 3 - w, pt.y); ctx.closePath(); ctx.fill(); } }
        prev = pt;
      }
      if (ps.pl) { let j = a.length - 1; while (j >= 0 && !ok(a[j])) j--; if (j >= 0) { const c = cAt(j) || col(ps.cs[0].c, ps.cs[0].op), y = Math.round(Y(a[j])) + .5; ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 1; ctx.setLineDash([1, 2]); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); ctx.restore(); } }
    });
    /* formas y etiquetas */
    if (R.$sh) S.shapes.forEach(q => {
      const qs = st.sh[q.id], L = R.$sh[q.id]; if (!qs || !qs.on || !L) return; const c = col(qs.c.c, qs.c.op);
      L.forEach(e => {
        if (e.i < from || e.i > to) return; const x = X(e.i), b = indicator.paneId === "candle_pane" ? (chart.getDataList() || [])[e.i] : null;
        if (q.kind === "text") { // textos: precio de los pivotes, Zig Zag, Pearson…
          const pc = e.p && st.p[e.p] ? col(st.p[e.p].cs[0].c, Math.max(st.p[e.p].cs[0].op, 70)) : c; if (e.p && st.p[e.p] && !st.p[e.p].on) return;
          const dg = indicator.precision != null ? indicator.precision : 2, txt = String(e.text || "").replace("#PRICE#", nfmt(e.v, dg)).replace(/#ABS([\d.e+-]+)#/, (m0, v0) => nfmt(+v0, dg));
          ctx.font = "500 11px Inter, system-ui, sans-serif"; ctx.fillStyle = pc; ctx.textAlign = e.al || "left"; ctx.textBaseline = e.bl || "bottom";
          const ls = txt.split("\n"), yy = Y(e.v) + (e.bl === "top" ? 4 : e.bl === "middle" ? 0 : -4), xx = X(e.i) + (e.al === "left" ? 2 : e.al === "right" ? -2 : 0);
          ls.forEach((t2, k2) => ctx.fillText(t2, xx, e.bl === "top" ? yy + k2 * 13 : yy - (ls.length - 1 - k2) * 13)); return;
        }
        /* como plotshape: sitio (encima o debajo de la vela, arriba, abajo o en el valor), forma y tamaño */
        const at = qs.at || (e.v != null ? "abs" : q.loc === "below" ? "below" : "above"), sz = SHSZ[q.size] || 5, gap = 4;
        let y, side; /* punto de anclaje y hacia dónde crece la forma */
        if (at === "abs" && e.v != null) { y = Y(e.v); side = 0; }
        else if (at === "below" && b) { y = Y(b.low) + gap; side = 1; } else if (at === "above" && b) { y = Y(b.high) - gap; side = -1; }
        else if (at === "bottom" || at === "below") { y = Hh - gap; side = -1; } else { y = gap; side = 1; }
        shape(ctx, qs.kind || q.kind, x, y, side, sz, e.c || c, q.text);
      });
    });
    if (S.paint) { try { S.paint(ctx, { R, I, st, X, Y, from, to, bs, W, Hh, chart, indicator, n }); } catch (e) { console.error("indicador", S.id, e); } } // perfiles y TPO: pintado propio
    ctx.restore();
    return true;
  }
  function register(S) {
    const keys = S.plots.map(p => p.id).concat(S.hlines.map(h => "h_" + h.id));
    KC.registerIndicator({
      name: KEY(S), shortName: S.short, calcParams: [], series: S.ov ? "price" : "normal", precision: 2, shouldFormatBigNumber: !!S.big,
      figures: keys.map(k => ({ key: k, title: "", type: "line", styles: ({ indicator, data }) => {
        if (k.startsWith("h_")) return { color: "rgba(0,0,0,0)" };
        const C = CACHE.get(indicator.id), p = S.plots.find(q => q.id === k); if (!C || C.S !== S || !p) return { color: "#787B86" };
        const ps = C.st.p[k], ci = C.R.$ci && C.R.$ci[k], j = C.n - 1 - offOf(p, C.I), x = ci ? ci[j] : 0, c = typeof x === "string" ? parseC(x) : ps.cs[x != null && x >= 0 ? x : 0] || ps.cs[0];
        return { color: col(c.c, Math.max(c.op, 60)) };
      } })),
      calc: (list, ind) => calcFor(S, list, ind),
      draw: p => { try { return draw(S, p); } catch (e) { console.error("indicador", S.id, e); return true; } }
    });
  }
  Object.values(SPECS).forEach(register);

  /* ======================= catálogo, copias y paso de los indicadores de antes ======================= */
  const listed = S => {
    const meta = [S.id, S.short, S.name, S.cat, !!S.ov, [], S.desc || ""], k = U.IND.findIndex(m => m[0] === S.id);
    if (k >= 0) U.IND[k] = meta; else U.IND.push(meta); U.IND_BY[S.id] = meta;
  };
  Object.values(SPECS).forEach(listed);
  /* los indicadores con código de cada usuario (codigo.js) entran y salen por aquí, con la misma forma que los demás */
  const addSpec = (id, s) => { def(id, s); register(SPECS[id]); listed(SPECS[id]); };
  const dropSpec = id => { delete SPECS[id]; const k = U.IND.findIndex(m => m[0] === id); if (k >= 0) U.IND.splice(k, 1); delete U.IND_BY[id]; };
  const has = n => !!SPECS[n];
  const REG = new Map(); // id → indicador (para el nombre de la fuente en la leyenda)
  /* las líneas que se ven y tienen valores (sin el suavizado apagado ni las divergencias) */
  function livePlots(S, x) { const sty = styleOf(S, x), I = inputsOf(S, x), sm = I.maType && I.maType !== "None";
    return S.plots.filter(p => sty.p[p.id] && sty.p[p.id].on && !(p.c == null && p.cols && p.cols.length === 1) && (p.id === "sm" ? sm : p.id === "bbu" || p.id === "bbl" ? I.maType === "SMA + Bollinger Bands" : true)); }
  /* las líneas de los demás indicadores del gráfico que pueden ser fuente (sin crear un círculo) */
  const dependsOn = (all, y, id, d) => { if (d > 6) return true; const SY = SPECS[y.n]; if (!SY) return false; const r = refOf(SY, inputsOf(SY, y)); if (!r) return false; const sid = r.split(":")[1]; if (sid === id) return true; const z = all.find(w => w.id === sid); return z ? dependsOn(all, z, id, d + 1) : false; };
  function srcOpts(X, x) {
    const all = X.activeInd(), out = [];
    all.forEach(y => { if (!y.id || y.id === x.id || !has(y.n) || dependsOn(all, y, x.id, 0)) return; const SY = SPECS[y.n]; if (SY.noScale) return; const lab = label(y) || SY.short;
      livePlots(SY, y).forEach(p => out.push(["ind:" + y.id + ":" + p.id, lab + ": " + p.t])); });
    return out;
  }
  const newId = () => "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  /* deja cada indicador en el formato nuevo: id propio, entradas y estilo (los de antes se pasan solos; una EMA 20, 50, 200 pasa a tres EMA) */
  function migrate(a) {
    let changed = false; const out = [];
    (a || []).forEach(x => {
      if (!x || !has(x.n) || x.id) { out.push(x); return; }
      changed = true; const S = SPECS[x.n], base = { n: x.n, id: newId(), i: {}, s: {} };
      ["h", "tfs", "ov"].forEach(k => { if (x[k] != null) base[k] = x[k]; });
      const isNew = !x.p || !x.p.length || (U.IND_BY[x.n] && JSON.stringify(x.p) === "[]");
      const ins = !isNew && S.mig ? (S.mig(x.p) || [{}]) : [{}];
      ins.forEach((inp, k) => {
        const y = JSON.parse(JSON.stringify(base)); if (k) y.id = newId(); y.i = Object.assign({}, inp || {}, x.i || {}); if (x.s) y.s = JSON.parse(JSON.stringify(x.s));
        if (x.c && S.plots[0]) { y.s.p = { [S.plots[0].id]: { cs: [parseC(x.c)] } }; }
        if (x.w && S.plots[0]) { y.s.p = y.s.p || {}; y.s.p[S.plots[0].id] = Object.assign(y.s.p[S.plots[0].id] || {}, { w: x.w }); }
        out.push(y);
      });
    });
    return { list: out, changed };
  }
  function digitsFor(S, d) { return S.prec === "price" ? d : S.prec === "price+" ? Math.min(8, d + 1) : S.prec; }
  function create(ch, x, o) {
    const S = SPECS[x.n]; if (!S) return false; const st = styleOf(S, x);
    const v = { id: "tvi_" + x.id, name: KEY(S), extendData: { x, tf: o.tf, sym: o.sym, digits: o.digits, fetch: o.fetch, list: o.list }, calcParams: [o.tf, o.sym], precision: st.prec !== "def" ? +st.prec : digitsFor(S, o.digits) };
    if (x.h || (x.tfs && x.tfs.length && !x.tfs.includes(o.tf))) v.visible = false;
    REG.set(x.id, x);
    const ref = refOf(S, inputsOf(S, x)), si = ref ? ch.getIndicators({ id: "tvi_" + ref.split(":")[1] })[0] : null;
    if (si && si.paneId && si.paneId !== "candle_pane") { v.paneId = si.paneId; ch.createIndicator(v, true); } // sobre un oscilador: en su panel, como TradingView
    else if (S.ov || x.ov) { v.paneId = "candle_pane"; ch.createIndicator(v, true); } else if (x.pane) { v.paneId = x.pane; ch.createIndicator(v, true); } else ch.createIndicator(v, false);
    return true;
  }
  /* lo que sale en la línea de estado y en la ventana de datos */
  const nfmt = (v, d, big) => { if (!ok(v)) return "∅"; if (big && Math.abs(v) >= 1e3) { const u = Math.abs(v) >= 1e9 ? [1e9, " B"] : Math.abs(v) >= 1e6 ? [1e6, " M"] : [1e3, " K"]; return (v / u[0]).toLocaleString("es-ES", { maximumFractionDigits: 2 }) + u[1]; } return v.toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d }); };
  const srcName = v => { const sx = REG.get(v.split(":")[1]), SY = sx && SPECS[sx.n]; if (!SY) return "?"; const P = SY.plots.find(p => p.id === v.split(":")[2]); return SY.short + (P && P.t !== SY.short && SY.plots.length > 1 && P !== SY.plots[0] ? " · " + P.t : ""); };
  function label(x) {
    const S = SPECS[x.n]; if (!S) return null; if (S.$err) return S.short + " · no se puede calcular"; const st = styleOf(S, x); if (!st.stIn) return S.short;
    const I = inputsOf(S, x), parts = S.inputs.filter(q => q.id && q.sl !== false && q.t !== "bool" && !(q.t === "tf" && !I[q.id])).map(q => { const v = I[q.id]; return q.t === "float" ? String(v).replace(".", ",") : q.t === "tf" ? ((U.TF_SHORT || {})[v] || v) : q.t === "sel" ? ((q.opts.find(o => o[0] === v) || [v, v])[1]) : q.t === "src" && isRef(v) ? srcName(v) : v; });
    return S.short + (parts.length ? " " + parts.join(" ") : "");
  }
  function values(ch, x, i) { // [{ t, v (texto), c }]
    const S = SPECS[x.n]; if (!S) return null; const ind = ch.getIndicators({ id: "tvi_" + x.id })[0], C = ind && CACHE.get(ind.id); if (!C || C.S !== S) return [];
    const st = C.st; if (!st.stVal) return []; const d = ind.precision;
    return S.plots.filter(p => st.p[p.id].on && C.R[p.id]).map(p => { const o = offOf(p, C.I), j = i - o, a = C.R[p.id], v = j >= 0 && j < a.length ? a[j] : null, ci = C.R.$ci && C.R.$ci[p.id], k = ci ? ci[j] : 0, c = typeof k === "string" ? parseC(k) : st.p[p.id].cs[k != null && k >= 0 ? k : 0] || st.p[p.id].cs[0];
      return { t: p.t, v: nfmt(v, d, S.big), c: c.c, ok: ok(v) }; }).filter(z => z.ok || S.plots.length <= 3);
  }

  /* ======================= ventana de ajustes (Entradas, Estilo, Visibilidad) ======================= */
  const hsl = (h, s, l) => { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return "#" + [f(0), f(8), f(4)].map(x => Math.round(x * 255).toString(16).padStart(2, "0")).join("").toUpperCase(); };
  const GRID = (() => { const rows = [[100, 88, 74, 60, 46, 34, 22, 12, 6, 0].map(l => hsl(0, 0, l))]; [92, 80, 68, 56, 44, 32].forEach(l => rows.push([0, 25, 45, 140, 170, 195, 220, 265, 330].map(h => hsl(h, l > 70 ? 70 : 72, l)).concat([hsl(215, 14, l)]))); return rows; })();
  const PTYPES = [["line", "Línea"], ["linebr", "Línea con interrupciones"], ["step", "Línea escalonada"], ["stepd", "Escalones con rombos"], ["hist", "Histograma"], ["cross", "Cruces"], ["area", "Área"], ["areabr", "Área con interrupciones"], ["cols", "Columnas"], ["circles", "Círculos"]];
  const lnPrev = (w, d) => `<svg width="64" height="14" viewBox="0 0 64 14" aria-hidden="true"><path d="M2 7h60" stroke="currentColor" stroke-width="${w}" ${d === "dashed" ? 'stroke-dasharray="6 4"' : d === "dotted" ? 'stroke-dasharray="1.5 3" stroke-linecap="round"' : ""}/></svg>`;
  const unitOf = k => { const m = /^(\d+)([smhdwM])$/.exec(k) || []; return m[2] || "m"; };
  /* tipos de trazo y formas de plotshape, con su dibujo pequeño (como los botones de TradingView) */
  const ico = d => `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const TYI = { line: '<path d="M2 13l4.5-5 3.5 3.5L16 5"/>', linebr: '<path d="M2 13l3-3.5M8 9.5l2 2M12 9l4-4"/>', step: '<path d="M2 14h4v-4h5V6h5"/>', stepd: '<path d="M2 14h4v-4h5V6h5"/><path d="M6 8.6l1.4 1.4L6 11.4 4.6 10z" fill="currentColor"/>',
    hist: '<path d="M4 15V9M8 15V5M12 15v-7M16 15v-4"/>', cross: '<path d="M3 9h4M5 7v4M11 5h4M13 3v4"/>', area: '<path d="M2 15V11l4.5-5 3.5 3.5L16 5v10z" fill="currentColor" fill-opacity=".25"/><path d="M2 11l4.5-5 3.5 3.5L16 5"/>',
    areabr: '<path d="M2 15v-4l3-3.5v7.5zM9 15V9.5l2 2L16 5v10z" fill="currentColor" fill-opacity=".25"/>', cols: '<path d="M3 15V9h3v6zM7.5 15V5h3v10zM12 15V7h3v8z" fill="currentColor" fill-opacity=".35"/>',
    circles: '<circle cx="4.5" cy="12" r="1.6"/><circle cx="9" cy="8" r="1.6"/><circle cx="13.5" cy="5" r="1.6"/>' };
  const TYICO = t => ico(TYI[t] || TYI.line);
  const SHAPES = [["xcross", "Aspa"], ["cross", "Cruz"], ["circle", "Círculo"], ["triUp", "Triángulo hacia arriba"], ["triDown", "Triángulo hacia abajo"], ["flag", "Bandera"], ["arrowUp", "Flecha hacia arriba"], ["arrowDown", "Flecha hacia abajo"],
    ["labelUp", "Etiqueta hacia arriba"], ["labelDown", "Etiqueta hacia abajo"], ["square", "Cuadrado"], ["diamond", "Diamante"]];
  const SHI = { xcross: '<path d="M5 5l8 8M13 5l-8 8"/>', cross: '<path d="M9 3.5v11M3.5 9h11"/>', circle: '<circle cx="9" cy="9" r="4.5" fill="currentColor"/>', triUp: '<path d="M9 4l5 9H4z" fill="currentColor"/>', triDown: '<path d="M9 14L4 5h10z" fill="currentColor"/>',
    flag: '<path d="M5 15V3.5"/><path d="M5 4h8l-2 3 2 3H5z" fill="currentColor"/>', arrowUp: '<path d="M9 3l4.5 5H11v6.5H7V8H4.5z" fill="currentColor"/>', arrowDown: '<path d="M9 15l-4.5-5H7V3.5h4V10h2.5z" fill="currentColor"/>',
    labelUp: '<path d="M9 2.5l2.5 3H15v9H3v-9h3.5z" fill="currentColor"/>', labelDown: '<path d="M9 15.5l-2.5-3H3v-9h12v9h-3.5z" fill="currentColor"/>', square: '<path d="M4.5 4.5h9v9h-9z" fill="currentColor"/>', diamond: '<path d="M9 3l5 6-5 6-5-6z" fill="currentColor"/>' };
  const SHICO = k => ico(SHI[k] || SHI.circle);
  const LOCS = [["above", "Encima de la barra"], ["below", "Debajo de la barra"], ["top", "Arriba"], ["bottom", "Abajo"], ["abs", "Absoluto"]];
  const UNITS = [["s", "Segundos"], ["m", "Minutos"], ["h", "Horas"], ["d", "Días"], ["w", "Semanas"], ["M", "Meses"]];
  function dialog(X, k, done) {
    const a = X.activeInd(), x = a[k]; if (!x || !has(x.n)) return false; const S = SPECS[x.n];
    const snap = JSON.stringify(x); let tab = "in";
    const DLG = X.DLG, set = () => { X.saveInd(a); done && done(); };
    const sty = () => { x.s = x.s || {}; return x.s; }, grp = g => { const s = sty(); s[g] = s[g] || {}; return s[g]; };
    const ROW = (l, c, cls) => `<div class="tvd-row${cls ? " " + cls : ""}"><span class="tvd-l">${l}</span><span class="tvd-c">${c}</span></div>`;
    const CHK = (attrs, on, l) => `<label class="tvd-chk"><input type="checkbox" ${attrs} ${on ? "checked" : ""}><span>${l}</span></label>`;
    const SEL = (attrs, v, opts, w) => `<select class="xsel tvd-sel" ${attrs}${w ? ` style="min-width:${w}px"` : ""}>${opts.map(([o, l]) => `<option value="${esc(o)}" ${String(o) === String(v) ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
    const bgOf = c => c.op >= 100 ? col(c.c, c.op) : `linear-gradient(${col(c.c, c.op)},${col(c.c, c.op)}),repeating-conic-gradient(rgba(128,128,128,.5) 0 25%,transparent 0 50%) 0 0/8px 8px`; /* con transparencia: cuadrícula debajo, como TradingView */
    const sw = (attrs, c, label) => `<button type="button" class="tvd-csw" ${attrs} style="background:${esc(bgOf(c))}" aria-label="${esc(label)}"></button>`;
    const lineB = (attrs, c, w, d, label) => `<button type="button" class="tvd-lb" ${attrs} aria-label="${esc(label)}"><i style="background:${esc(bgOf(c))}"></i>${d === "none" ? "" : `<svg width="44" height="10" viewBox="0 0 44 10" aria-hidden="true"><path d="M2 5h40" stroke="${esc(col(c.c, c.op))}" stroke-width="${Math.min(4, w)}" ${d === "dashed" ? 'stroke-dasharray="5 3"' : d === "dotted" ? 'stroke-dasharray="1.5 2.5" stroke-linecap="round"' : ""}/></svg>`}</button>`;
    function paint() {
      const I = inputsOf(S, x), st = styleOf(S, x), B = DLG.querySelector("[data-body]"); if (!B) return;
      DLG.querySelectorAll("[data-tab]").forEach(b => b.setAttribute("aria-selected", String(b.dataset.tab === tab)));
      B.classList.toggle("tvi-stl", tab === "st"); /* Estilo: columna de nombres como TradingView */
      let h = "";
      /* el SAR integrado de TradingView no es el PSAR de la comunidad (everget): un toque lo cambia, en el mismo sitio y con sus valores */
      if (x.n === "SAR" && SPECS.PSAR) h += `<div class="tvi-swap"><span>Este es el SAR parabólico integrado. El <b>PSAR</b> (el «Parabolic SAR» de everget) tiene además Long Start, Short Start, etiquetas Buy/Sell y relleno, con sus colores, formas y sitios.</span><button type="button" class="tvd-ok" data-swap>Cambiar por el PSAR</button></div>`;
      if (tab === "in") {
        if (!S.inputs.length) h += `<div class="tvd-note">Este indicador no tiene entradas.</div>`;
        S.inputs.forEach(q => {
          if (q.g) { h += `<div class="tvd-sub">${esc(q.g)}</div>`; return; }
          const v = I[q.id];
          if (q.t === "bool") h += ROW(CHK(`data-in="${q.id}"`, !!v, esc(q.l)), "");
          else if (q.t === "src") h += ROW(esc(q.l), SEL(`data-in="${q.id}"`, v, SRC.concat(srcOpts(X, x)), 170));
          else if (q.t === "sel") h += ROW(esc(q.l), SEL(`data-in="${q.id}"`, v, q.opts, 170));
          else if (q.t === "text") h += ROW(esc(q.l), `<input type="text" class="tvd-num" style="width:170px" maxlength="40" data-in="${q.id}" value="${esc(v)}">`);
          else if (q.t === "sess") { const [a0, b0] = String(v || "").replace(/:/g, "").split("-"), HH = []; for (let m = 0; m < 1440; m += 15) { const z = String(Math.floor(m / 60)).padStart(2, "0") + String(m % 60).padStart(2, "0"); HH.push([z, z.slice(0, 2) + ":" + z.slice(2)]); }
            const opt = z => HH.some(o => o[0] === z) ? HH : HH.concat([[z, String(z).slice(0, 2) + ":" + String(z).slice(2)]]); /* cada 15 minutos, como TradingView */
            h += ROW(esc(q.l), SEL(`data-ss="${q.id}" data-j="0" aria-label="${esc(q.l)}: inicio"`, a0, opt(a0), 84) + ` – ` + SEL(`data-ss="${q.id}" data-j="1" aria-label="${esc(q.l)}: fin"`, b0, opt(b0), 84)); }
          else if (q.t === "color") h += ROW(esc(q.l), sw(`data-ic="${q.id}"`, parseC(v), q.l + ": color"));
          else if (q.t === "tf") h += ROW(esc(q.l), SEL(`data-in="${q.id}"`, v, [["", "Gráfico"]].concat((U.TFS || []).filter(t => !U.tfKind || U.tfKind(t[0]) === "time").map(t => [t[0], t[1]])), 170));
          else h += ROW(esc(q.l), `<input type="number" class="tvd-num" style="width:110px" data-in="${q.id}" value="${esc(v)}" step="${q.step || (q.t === "int" ? 1 : "any")}"${q.min != null ? ` min="${q.min}"` : ""}${q.max != null ? ` max="${q.max}"` : ""}>`);
        });
      } else if (tab === "st") {
        /* como TradingView: cada línea con su casilla; si tiene varios colores, «Color 0», «Color 1»… debajo; el tipo de trazo en el botón
           de al lado (con «Línea de precio»); las formas con color, forma y sitio; al final, «Valores de salida» y «Valores de entrada» */
        const wOf = (p, ps) => p.wKey && !ps.wu ? Math.max(1, +I[p.wKey] || 1) : ps.w;
        const dOf = ps => ["circles", "cross", "cols", "hist"].includes(ps.type) ? "none" : "solid"; /* puntos, cruces y columnas: solo el color */
        const typeB = (id, ps) => `<button type="button" class="tvd-tb" data-ptb="${id}" aria-label="Tipo de trazo: ${esc((PTYPES.find(z => z[0] === ps.type) || PTYPES[0])[1])}" title="${esc((PTYPES.find(z => z[0] === ps.type) || PTYPES[0])[1])}">${TYICO(ps.type)}</button>`;
        S.plots.forEach(p => {
          const ps = st.p[p.id], w = wOf(p, ps);
          if (ps.cs.length === 1) { h += ROW(CHK(`data-pon="${p.id}"`, ps.on, esc(p.t)), lineB(`data-pcw="${p.id}"`, ps.cs[0], w, dOf(ps), p.t + ": color y grosor") + typeB(p.id, ps)); return; }
          h += ROW(CHK(`data-pon="${p.id}"`, ps.on, esc(p.t)), "");
          ps.cs.forEach((c, j) => { h += ROW(`<span class="tvi-cn">${esc(p.cols[j][0])}</span>`, lineB(`data-pc="${p.id}" data-j="${j}"`, c, w, dOf(ps), p.t + " · " + p.cols[j][0] + ": color y grosor") + (j === 0 ? typeB(p.id, ps) : ""), "tvi-crow"); });
        });
        S.hlines.forEach(l => { const hs = st.h[l.id]; h += ROW(CHK(`data-hon="${l.id}"`, hs.on, esc(l.t)), lineB(`data-hl="${l.id}"`, hs.c, hs.w, hs.s, l.t) + `<input type="number" class="tvd-num" style="width:84px" step="any" data-hv="${l.id}" value="${hs.v}" aria-label="Valor de ${esc(l.t)}">`); });
        const fillRows = () => S.fills.forEach(f => { const fs = st.f[f.id]; if (fs.cs.length === 1) { h += ROW(CHK(`data-fon="${f.id}"`, fs.on, esc(f.t)), sw(`data-fc="${f.id}" data-j="0"`, fs.cs[0], f.t + ": color")); return; }
          h += ROW(CHK(`data-fon="${f.id}"`, fs.on, esc(f.t)), ""); fs.cs.forEach((c, j) => { h += ROW(`<span class="tvi-cn">${esc(f.cols[j][0])}</span>`, sw(`data-fc="${f.id}" data-j="${j}"`, c, f.t + " · " + f.cols[j][0] + ": color"), "tvi-crow"); }); });
        const shapeRows = () => S.shapes.forEach(q => { const qs = st.sh[q.id], ed = q.kind && q.kind !== "text";
          h += ROW(CHK(`data-son="${q.id}"`, qs.on, esc(q.t)), sw(`data-sc="${q.id}"`, qs.c, q.t + ": color") + (ed ? `<button type="button" class="tvd-tb" data-shb="${q.id}" aria-label="Forma: ${esc((SHAPES.find(z => z[0] === qs.kind) || [0, qs.kind])[1])}" title="${esc((SHAPES.find(z => z[0] === qs.kind) || [0, qs.kind])[1])}">${SHICO(qs.kind)}</button>` + SEL(`data-sat="${q.id}" aria-label="Sitio de ${esc(q.t)}"`, qs.at || (q.loc === "below" ? "below" : q.loc === "above" ? "above" : "abs"), LOCS, 150) : "")); });
        if (S.shFirst) { shapeRows(); fillRows(); } else { fillRows(); shapeRows(); }
        h += `<div class="tvd-sub">Valores de salida</div>`;
        h += ROW("Precisión", SEL(`data-prec`, st.prec, [["def", "Por defecto"]].concat([0, 1, 2, 3, 4, 5, 6, 7, 8].map(z => [z, String(z)])), 150));
        h += ROW(CHK("data-lbl", st.lbl, "Etiquetas en la escala de precios"), "");
        h += ROW(CHK("data-stval", st.stVal, "Valores en la línea de estado"), "");
        h += `<div class="tvd-sub">Valores de entrada</div>`;
        h += ROW(CHK("data-stin", st.stIn, "Entradas en línea de estado"), "");
      } else {
        const tfs = (U.TFS || []).map(t => t[0]), on = x.tfs && x.tfs.length ? x.tfs : tfs;
        h += `<div class="tvd-note">En qué marcos de tiempo se ve este indicador.</div>`;
        UNITS.forEach(([u, l]) => {
          const ks = tfs.filter(t => unitOf(t) === u); if (!ks.length) return; const sel = ks.filter(t => on.includes(t)), nums = ks.map(t => parseInt(t, 10));
          const lo = sel.length ? Math.min(...sel.map(t => parseInt(t, 10))) : nums[0], hi = sel.length ? Math.max(...sel.map(t => parseInt(t, 10))) : nums[nums.length - 1], opt = v => nums.map(z => `<option value="${z}" ${z === v ? "selected" : ""}>${z}</option>`).join("");
          h += `<div class="tvd-row tvd-vis"><label class="tvd-chk"><input type="checkbox" data-vg="${u}" ${sel.length ? "checked" : ""}><span>${l}</span></label><span class="tvd-c">${nums.length > 1 ? `<select class="xsel tvd-sel" data-vlo="${u}">${opt(lo)}</select><span class="tvd-dash">—</span><select class="xsel tvd-sel" data-vhi="${u}">${opt(hi)}</select>` : ""}</span></div>`;
        });
      }
      B.innerHTML = h;
    }
    const readVis = () => { const tfs = (U.TFS || []).map(t => t[0]), keep = [];
      UNITS.forEach(([u]) => { const c = DLG.querySelector(`[data-vg="${u}"]`); if (!c || !c.checked) return; const lo = DLG.querySelector(`[data-vlo="${u}"]`), hi = DLG.querySelector(`[data-vhi="${u}"]`); const a1 = lo ? +lo.value : -Infinity, a2 = hi ? +hi.value : Infinity;
        tfs.filter(t => unitOf(t) === u && parseInt(t, 10) >= Math.min(a1, a2) && parseInt(t, 10) <= Math.max(a1, a2)).forEach(t => keep.push(t)); });
      x.tfs = keep.length === tfs.length ? [] : keep; if (!keep.length) x.tfs = ["__ninguno"]; };
    const pop = (anchor, html, onClick, onInput) => {
      const Pp = DLG.querySelector(".tvd-pop"); if (!Pp) return; Pp.innerHTML = html; Pp.hidden = false;
      const r1 = anchor.getBoundingClientRect(), r = DLG.querySelector(".tvd").getBoundingClientRect();
      Pp.style.left = Math.max(8, Math.min(r.width - 268, r1.left - r.left)) + "px"; Pp.style.top = (r1.bottom - r.top + 6) + "px"; Pp.onclick = onClick; Pp.oninput = onInput;
    };
    const closePop = () => { const Pp = DLG.querySelector(".tvd-pop"); if (Pp) { Pp.hidden = true; Pp.innerHTML = ""; } };
    const colorPop = (anchor, c, apply, extra) => pop(anchor, `<div class="tvc"><div class="tvc-g">${GRID.map(r => r.map(z => `<button type="button" class="tvc-s" data-c="${z}" style="background:${z}" aria-label="Color ${z}" aria-pressed="${c.c.toUpperCase() === z}"></button>`).join("")).join("")}</div>
        <div class="tvc-r"><label class="tvc-plus" title="Otro color">+<input type="color" data-cc value="${/^#[0-9a-f]{6}$/i.test(c.c) ? c.c : "#2962ff"}" aria-label="Otro color"></label><span class="tvc-op"><span>Opacidad</span><input type="range" min="0" max="100" value="${c.op}" data-op aria-label="Opacidad"><b>${c.op} %</b></span></div>${extra || ""}</div>`,
      e => { const b = e.target.closest("[data-c],[data-w],[data-d]"); if (!b) return; if (b.dataset.c) apply({ c: b.dataset.c }); if (b.dataset.w) apply({ w: +b.dataset.w }); if (b.dataset.d) apply({ d: b.dataset.d }); },
      e => { if (e.target.matches("[data-cc]")) apply({ c: e.target.value.toUpperCase() }); if (e.target.matches("[data-op]")) { apply({ op: +e.target.value }); e.target.nextElementSibling.textContent = e.target.value + " %"; } });
    X.openModal(`<div class="tvd tvi">
      <div class="tvd-h"><h3 class="tvd-t"><span>${esc(S.dlg || S.name)}</span></h3><button type="button" class="tvd-x" data-x aria-label="Cerrar">×</button></div>
      <div class="tvd-tabs" role="tablist">${[["in", "Cálculo"], ["st", "Aspecto"], ["vi", "Dónde se ve"]].map(([q, l]) => `<button type="button" role="tab" data-tab="${q}" aria-selected="${q === tab}">${l}</button>`).join("")}</div>
      <div class="tvd-b" data-body></div>
      <div class="tvd-f"><button type="button" class="tvd-tplb" data-defs>Predeterminados ⌄</button>${S.code ? `<button type="button" class="tvd-tplb" data-code>Ver código</button>` : ""}<span class="tvd-sp"></span><button type="button" class="tvd-cn" data-x>Cancelar</button><button type="button" class="tvd-ok" data-ok>Aceptar</button></div>
      <div class="tvd-pop" hidden></div></div>`, () => {
      DLG.classList.add("tvdlg");
      DLG.onclick = e => {
        const b = e.target.closest("button"); if (!b) { if (!e.target.closest(".tvd-pop")) closePop(); return; }
        if (b.closest(".tvd-pop")) return;
        if (b.dataset.tab) { tab = b.dataset.tab; closePop(); paint(); return; }
        if (b.hasAttribute("data-x")) { const y = JSON.parse(snap); a[k] = y; X.saveInd(a); DLG.classList.remove("tvdlg"); X.closeModal(); done && done(); return; }
        if (b.hasAttribute("data-code")) { DLG.classList.remove("tvdlg"); X.closeModal(); window.TkCode && TkCode.edit(X, S.id); return; }
        if (b.hasAttribute("data-ok")) { if (tab === "vi") readVis(); X.saveInd(a); DLG.classList.remove("tvdlg"); X.closeModal(); done && done(); return; }
        if (b.hasAttribute("data-defs")) {
          pop(b, `<div class="tvl"><button type="button" class="tvl-i" data-dreset>Restablecer la configuración</button><button type="button" class="tvl-i" data-dsave>Guardar como predeterminado</button></div>`, e2 => {
            const z = e2.target.closest("button"); if (!z) return; closePop();
            if (z.hasAttribute("data-dreset")) { x.i = {}; x.s = {}; const D = DEFS(); delete D[S.id]; localStorage.setItem("tk-inddef", JSON.stringify(D)); if (window.tkTplMirror) window.tkTplMirror("tk-inddef"); set(); paint(); }
            if (z.hasAttribute("data-dsave")) { const D = DEFS(); D[S.id] = { i: JSON.parse(JSON.stringify(x.i || {})), s: JSON.parse(JSON.stringify(x.s || {})) }; localStorage.setItem("tk-inddef", JSON.stringify(D)); if (window.tkTplMirror) window.tkTplMirror("tk-inddef"); }
          }); return;
        }
        const st = styleOf(S, x);
        if (b.dataset.pc) { const id = b.dataset.pc, j = +b.dataset.j, c = st.p[id].cs[j], pp = S.plots.find(z => z.id === id), w0 = pp && pp.wKey && !st.p[id].wu ? Math.max(1, +inputsOf(S, x)[pp.wKey] || 1) : st.p[id].w;
          colorPop(b, c, ch => { const P2 = grp("p"); P2[id] = P2[id] || {}; if (ch.c || ch.op != null) { const cs = (P2[id].cs || st.p[id].cs).slice(); cs[j] = Object.assign({}, cs[j] || c, ch.c ? { c: ch.c } : {}, ch.op != null ? { op: ch.op } : {}); P2[id].cs = cs; } if (ch.w) P2[id].w = ch.w; set(); paint(); },
            `<div class="tvc-sub">Grosor</div><div class="tvc-ws">${[1, 2, 3, 4].map(w => `<button type="button" data-w="${w}" aria-pressed="${w0 === w}" aria-label="${w} px">${lnPrev(w, "solid")}</button>`).join("")}</div>`); return; }
        if (b.dataset.ic) { const id = b.dataset.ic, c = parseC(inputsOf(S, x)[id]); colorPop(b, c, ch => { const n2 = Object.assign({}, c, ch.c ? { c: ch.c } : {}, ch.op != null ? { op: ch.op } : {}); x.i = x.i || {}; x.i[id] = col(n2.c, n2.op); set(); paint(); }); return; }
        if (b.hasAttribute("data-swap")) {
          const I0 = inputsOf(S, x), ni = {}; if (I0.start !== 0.02) ni.start = I0.start; if (I0.inc !== 0.02) ni.increment = I0.inc; if (I0.max !== 0.2) ni.maximum = I0.max;
          x.n = "PSAR"; x.i = ni; delete x.s; delete x.p; delete x.c; x.ov = true; set(); dialog(X, k, done); const t2 = DLG.querySelector('[data-tab="st"]'); if (t2) t2.click(); return;
        }
        if (b.dataset.ptb) { const id = b.dataset.ptb, ps = st.p[id];
          pop(b, `<div class="tvl tvl-ty">${PTYPES.map(([t, l]) => `<button type="button" class="tvl-i" data-ty="${t}" aria-pressed="${ps.type === t}">${TYICO(t)}<span>${esc(l)}</span></button>`).join("")}${["cols", "hist", "circles", "cross"].includes(ps.type) ? "" : `<label class="tvd-chk tvl-pl"><input type="checkbox" data-ppl2 ${ps.pl ? "checked" : ""}><span>Línea de precio</span></label>`}</div>`,
            e2 => { const z = e2.target.closest("[data-ty]"); if (!z) return; const P2 = grp("p"); P2[id] = Object.assign(P2[id] || {}, { type: z.dataset.ty }); set(); closePop(); paint(); const nb = DLG.querySelector(`[data-ptb="${id}"]`); if (nb) nb.focus(); },
            e2 => { if (e2.target.matches("[data-ppl2]")) { const P2 = grp("p"); P2[id] = Object.assign(P2[id] || {}, { pl: e2.target.checked }); set(); } }); return; }
        if (b.dataset.shb) { const id = b.dataset.shb, qs = st.sh[id];
          pop(b, `<div class="tvl tvl-sh" role="group" aria-label="Forma">${SHAPES.map(([k2, l]) => `<button type="button" class="tvl-s" data-shk="${k2}" aria-pressed="${qs.kind === k2}" aria-label="${esc(l)}" title="${esc(l)}">${SHICO(k2)}</button>`).join("")}</div>`,
            e2 => { const z = e2.target.closest("[data-shk]"); if (!z) return; const S2 = grp("sh"); S2[id] = Object.assign(S2[id] || {}, { kind: z.dataset.shk }); set(); closePop(); paint(); const nb = DLG.querySelector(`[data-shb="${id}"]`); if (nb) nb.focus(); }); return; }
        if (b.dataset.pcw) { const id = b.dataset.pcw, c = st.p[id].cs[0], w0 = st.p[id].w; colorPop(b, c, ch => { const P2 = grp("p"); P2[id] = P2[id] || {}; if (ch.c || ch.op != null) { const cs = (P2[id].cs || st.p[id].cs).slice(); cs[0] = Object.assign({}, cs[0] || c, ch.c ? { c: ch.c } : {}, ch.op != null ? { op: ch.op } : {}); P2[id].cs = cs; } if (ch.w) P2[id].w = ch.w; set(); paint(); },
          `<div class="tvc-sub">Grosor</div><div class="tvc-ws">${[1, 2, 3, 4].map(w => `<button type="button" data-w="${w}" aria-pressed="${w0 === w}" aria-label="${w} px">${lnPrev(w, "solid")}</button>`).join("")}</div>`); return; }
        if (b.dataset.pw) { const id = b.dataset.pw; pop(b, `<div class="tvc"><div class="tvc-sub">Grosor</div><div class="tvc-ws">${[1, 2, 3, 4].map(w => `<button type="button" data-w="${w}" aria-pressed="${st.p[id].w === w}" aria-label="${w} px">${lnPrev(w, "solid")}</button>`).join("")}</div></div>`,
          e2 => { const z = e2.target.closest("[data-w]"); if (!z) return; const P2 = grp("p"); P2[id] = Object.assign(P2[id] || {}, { w: +z.dataset.w }); set(); paint(); closePop(); }); return; }
        if (b.dataset.hl) { const id = b.dataset.hl, hs = st.h[id]; colorPop(b, hs.c, ch => { const H2 = grp("h"); H2[id] = H2[id] || {}; if (ch.c || ch.op != null) H2[id].c = Object.assign({}, H2[id].c || hs.c, ch.c ? { c: ch.c } : {}, ch.op != null ? { op: ch.op } : {}); if (ch.w) H2[id].w = ch.w; if (ch.d) H2[id].s = ch.d; set(); paint(); },
          `<div class="tvc-sub">Grosor</div><div class="tvc-ws">${[1, 2, 3, 4].map(w => `<button type="button" data-w="${w}" aria-pressed="${hs.w === w}" aria-label="${w} px">${lnPrev(w, "solid")}</button>`).join("")}</div><div class="tvc-sub">Tipo de línea</div><div class="tvc-ws">${["solid", "dashed", "dotted"].map(d => `<button type="button" data-d="${d}" aria-pressed="${hs.s === d}" aria-label="${d === "solid" ? "Continua" : d === "dashed" ? "Discontinua" : "Punteada"}">${lnPrev(2, d)}</button>`).join("")}</div>`); return; }
        if (b.dataset.fc) { const id = b.dataset.fc, j = +b.dataset.j, c = st.f[id].cs[j]; colorPop(b, c, ch => { const F2 = grp("f"); F2[id] = F2[id] || {}; const cs = (F2[id].cs || st.f[id].cs).slice(); cs[j] = Object.assign({}, cs[j] || c, ch.c ? { c: ch.c } : {}, ch.op != null ? { op: ch.op } : {}); F2[id].cs = cs; set(); paint(); }); return; }
        if (b.dataset.sc) { const id = b.dataset.sc; colorPop(b, st.sh[id].c, ch => { const S2 = grp("sh"); S2[id] = S2[id] || {}; S2[id].c = Object.assign({}, S2[id].c || st.sh[id].c, ch.c ? { c: ch.c } : {}, ch.op != null ? { op: ch.op } : {}); set(); paint(); }); return; }
      };
      DLG.onchange = e => {
        const t = e.target;
        if (t.dataset.in) { const q = S.inputs.find(z => z.id === t.dataset.in); x.i = x.i || {}; let v = q.t === "bool" ? t.checked : q.t === "int" ? Math.round(+t.value) : q.t === "float" ? +t.value : t.value;
          if ((q.t === "int" || q.t === "float") && !isFinite(v)) return; if (q.min != null && v < q.min) v = q.min; if (q.max != null && v > q.max) v = q.max; x.i[q.id] = v; set(); return; }
        if (t.dataset.ss) { const id = t.dataset.ss, cur = String(inputsOf(S, x)[id] || "0000-0000").replace(/:/g, "").split("-"), v = String(t.value || "00:00").replace(":", "").slice(0, 4);
          if (!/^\d{4}$/.test(v)) return; cur[+t.dataset.j] = v; x.i = x.i || {}; x.i[id] = (cur[0] || "0000") + "-" + (cur[1] || "0000"); set(); return; }
        if (t.dataset.pon) { const P2 = grp("p"); P2[t.dataset.pon] = Object.assign(P2[t.dataset.pon] || {}, { on: t.checked }); set(); return; }
        if (t.dataset.ppl) { const P2 = grp("p"); P2[t.dataset.ppl] = Object.assign(P2[t.dataset.ppl] || {}, { pl: t.checked }); set(); return; }
        if (t.dataset.pt) { const P2 = grp("p"); P2[t.dataset.pt] = Object.assign(P2[t.dataset.pt] || {}, { type: t.value }); set(); paint(); return; }
        if (t.dataset.hon) { const H2 = grp("h"); H2[t.dataset.hon] = Object.assign(H2[t.dataset.hon] || {}, { on: t.checked }); set(); return; }
        if (t.dataset.hv) { const v = parseFloat(String(t.value).replace(",", ".")); if (!isFinite(v)) return; const H2 = grp("h"); H2[t.dataset.hv] = Object.assign(H2[t.dataset.hv] || {}, { v }); set(); return; }
        if (t.dataset.fon) { const F2 = grp("f"); F2[t.dataset.fon] = Object.assign(F2[t.dataset.fon] || {}, { on: t.checked }); set(); return; }
        if (t.dataset.son) { const S2 = grp("sh"); S2[t.dataset.son] = Object.assign(S2[t.dataset.son] || {}, { on: t.checked }); set(); return; }
        if (t.dataset.sat) { const S2 = grp("sh"); S2[t.dataset.sat] = Object.assign(S2[t.dataset.sat] || {}, { at: t.value }); set(); return; }
        if (t.hasAttribute("data-prec")) { sty().prec = t.value === "def" ? "def" : +t.value; set(); return; }
        if (t.hasAttribute("data-lbl")) { sty().lbl = t.checked; set(); return; }
        if (t.hasAttribute("data-stin")) { sty().stIn = t.checked; set(); return; }
        if (t.hasAttribute("data-stval")) { sty().stVal = t.checked; set(); return; }
        if (t.dataset.vg || t.dataset.vlo || t.dataset.vhi) { readVis(); set(); }
      };
      paint();
    });
    return true;
  }

  /* las líneas de un indicador vela a vela, con su desplazamiento (para exportar a CSV) */
  function series(ch, x) {
    const S = SPECS[x.n]; if (!S) return []; const ind = ch.getIndicators({ id: "tvi_" + x.id })[0], C = ind && CACHE.get(ind.id); if (!C || C.S !== S) return [];
    return S.plots.filter(p => C.st.p[p.id] && C.st.p[p.id].on && Array.isArray(C.R[p.id])).map(p => { const o = offOf(p, C.I), a = C.R[p.id], out = new Array(C.n).fill(null); for (let i = 0; i < C.n; i++) { const j = i - o; if (j >= 0 && j < a.length && ok(a[j])) out[i] = a[j]; } return { t: p.t, a: out }; });
  }
  window.TkInd = { SPECS, M, has, migrate, create, label, values, series, dialog, styleOf, inputsOf, livePlots, addSpec, dropSpec, In, P, H, FI, parseC, col };
})();
