/* Tickora · hoja en blanco: las herramientas de dibujo del gráfico, dentro de la hoja (dic 2026).
   No hay una copia de cada herramienta: se usa la misma función que las pinta en el gráfico (la que registran grafico.js,
   grafico5.js y grafico6.js) y aquí se pasa a SVG. Así una herramienta nueva o un ajuste nuevo del gráfico vale también aquí.
   Un dibujo es { t: "dib", n: herramienta, p: [x, y, x, y…], c: color de la hoja, e: ajustes (los «extendData» del gráfico) }.
   - Encima de un gráfico de verdad sabe el precio, la hora y las velas; fuera, no enseña precios.
   - La ventana de ajustes es la del gráfico (window.TkDrawSettings, en grafico5.js). */
(function () {
  "use strict";
  const H = window.TkHoja, KC = window.klinecharts, C = window.TkChart, D = C && C.U && C.U.D;
  if (!H || !KC || !KC.getOverlayClass || !D || !D.use) return; // sin la librería del gráfico, la hoja sigue y los dibujos salen como líneas
  const { TOOL_NAME, TEXTABLE, FILLABLE, LINE_TEXT, posInfo } = D.T, esc = H.esc, r1 = v => Math.round(v * 10) / 10;
  const FREE = { tkPath: 1, tkPolyline: 1, tkGhost: 1 }; // se acaban cuando quieras
  const BARS = { tkRegression: 1, tkBarPattern: 1, tkAvwap: 1, tkVPFixed: 1, tkVPAnchor: 1 }, VOL = { tkAvwap: 1, tkVPFixed: 1, tkVPAnchor: 1 };
  const CLOSED = { tkRect: 1, tkCircle: 1, tkEllipse: 1, tkTriangle: 1, tkRotRect: 1, tkPolyline: 1, tkSector: 1, tkGannBox: 1, tkGannSq: 1, tkGannSquare: 1 };
  const ONLYPX = /^(tkPriceRange|tkDateRange|tkMeasure)$/;
  const own = n => TEXTABLE.includes(n) || LINE_TEXT.includes(n) || /^(rayLine|straightLine|segment|tkInfoLine|tkAngle|tkPos)$/.test(n); // las que ya ponen su texto
  const leveled = n => n === "fibonacciLine" || !!(window.TkDraw6 && TkDraw6.LDEF[n]);
  const TPL = {};
  function tool(n) { if (!TPL[n]) { let b = null; try { const K = KC.getOverlayClass(n); b = K && new K(); } catch (e) { /* no existe */ } TPL[n] = { fn: b && b.createPointFigures, steps: n === "tkPos" ? 4 : FREE[n] ? (n === "tkGhost" ? 6 : 60) : b ? Math.max(1, b.totalStep - 1) : 2 }; } return TPL[n]; }

  /* ---------- el gráfico de debajo ---------- */
  function under(it, L) { if (!L) return null; const c = H.chartAt(L, it.p[0], it.p[1]); if (!c) return null; const q = H.plot(c); for (let i = 0; i < it.p.length; i += 2) if (it.p[i] < q.x - 1 || it.p[i] > q.x + q.w + 1 || it.p[i + 1] < q.y - 1 || it.p[i + 1] > q.y + q.h + 1) return null; return c; }
  const times = c => c.ti && c.ti.length === c.b.length ? c.ti : c.b.map((_, i) => c.t0 + (c.t1 - c.t0) * i / Math.max(1, c.b.length - 1));
  /* cuentas de precio, hora y velas de un gráfico, con el origen en la esquina de su dibujo */
  function axes(c) {
    const q = H.plot(c), [lo, hi] = H.range(c), T = times(c), n = T.length, st = q.w / n, ms = (T[n - 1] - T[0]) / Math.max(1, n - 1) || 6e4, X = i => (i + .5) * st, Y = v => (hi - v) / (hi - lo) * q.h;
    const idx = t => { if (t <= T[0]) return (t - T[0]) / ms; if (t >= T[n - 1]) return n - 1 + (t - T[n - 1]) / ms; let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= t) a = m; else b = m; } return a + (t - T[a]) / Math.max(1, T[b] - T[a]); };
    const tAt = x => { const i = x / st - .5, k = Math.round(i); return Math.abs(i - k) < .5 && k >= 0 && k < n ? T[k] : T[0] + i * ms; };
    return { q, st, X, Y, idx, tAt, vAt: y => hi - y / q.h * (hi - lo), list: c.b.map((b, i) => ({ timestamp: T[i], open: b[0], high: b[1], low: b[2], close: b[3], volume: c.vo ? c.vo[i] : 0 })) };
  }

  /* ---------- pedir las figuras a la herramienta ---------- */
  const px = (th, o) => Object.assign({ dark: th.dark, pal: { tinta: th.col("tinta"), suave: th.col("gris"), card: th.card, cob: th.col("morado"), linea: th.col("gris"), borde: th.col("gris") } }, o);
  function style(it, th, chart) {
    const e = Object.assign({}, it.e); if (!e.color) e.color = th.col(it.c); if (e.stats && e.stats !== "hidden") e.statsAlw = true; e.shadeZ = "front";
    if (it.n === "tkPos" && !chart) ["lbDist", "lbPct", "lbEntry", "lbQty", "lbAmt", "lbPnl"].forEach(k => { e[k] = false; });
    return e;
  }
  /* sin gráfico debajo no hay precios ni horas: se quitan de los carteles */
  function tidy(n, t) {
    if (ONLYPX.test(n)) return "";
    if (n === "tkForecast") return "Previsión";
    t = String(t).replace(/\s*\([^()]*—[^()]*\)/g, "").replace(/[+−]?—\s*\([^()]*\)/g, "—"); if (n === "tkInfoLine") t = t.split("\n").filter(l => /°/.test(l)).join("\n");
    return t.split(/\s+·\s+/).filter(p => !/—|NaN|^0 min$/.test(p)).join(" · ").trim();
  }
  function figures(it, L, th) {
    const T = tool(it.n), chart = under(it, L), n = it.p.length / 2; let B;
    if (chart) B = H.plot(chart); else { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (let i = 0; i < n; i++) { a = Math.min(a, it.p[i * 2]); c = Math.max(c, it.p[i * 2]); b = Math.min(b, it.p[i * 2 + 1]); d = Math.max(d, it.p[i * 2 + 1]); } B = { x: a - 240, y: b - 240, w: c - a + 480, h: d - b + 480 }; }
    const c = []; for (let i = 0; i < n; i++) c.push({ x: it.p[i * 2] - B.x, y: it.p[i * 2 + 1] - B.y });
    const A = chart ? axes(chart) : null, ed = style(it, th, chart), free = it.n === "tkPath" || it.n === "tkPolyline";
    let points = c.map(q => A ? { timestamp: A.tAt(q.x), value: A.vAt(q.y) } : { value: -q.y });
    if (free) { points = [{ timestamp: 0, value: 0 }]; ed.pts = c.map(q => [q.x, q.y]); }
    const id = v => ({ format: () => v }), fake = {
      getDataList: () => A ? A.list : [], getBarSpace: () => ({ bar: A ? A.st : 10, halfBar: (A ? A.st : 10) / 2 }), getSymbol: () => A ? { ticker: chart.sym, pricePrecision: chart.d } : null, getStyles: () => ({ overlay: {} }), getChartStore: () => ({ getClickOverlayInfo: () => null }), getIndicators: () => [],
      getDecimalFold: () => ({ format: v => v }), getThousandsSeparator: () => ({ format: v => A ? D.fmtP(+v) : "" }), convertToPixel: L2 => L2.map(q => ({ x: q.timestamp, y: q.value })), updatePane() { }
    };
    const xAxis = { convertTimestampToPixel: t => A ? A.X(A.idx(t)) : NaN, convertToPixel: i => A ? A.X(i) : NaN }, yAxis = { isInCandle: () => true, convertToPixel: v => A ? A.Y(v) : -v, convertFromPixel: y => A ? A.vAt(y) : -y };
    let f = []; try { f = D.use(px(th, { digits: chart ? chart.d : 0, tf: chart ? chart.tf : "5m", nop: !chart }), () => { const ov = { id: "hoja", name: it.n, points, extendData: ed, currentStep: -1 }, r = T.fn ? T.fn({ chart: fake, coordinates: free ? c.slice(0, 1) : c, bounding: { width: B.w, height: B.h, left: 0, right: B.w, top: 0, bottom: B.h }, overlay: ov, xAxis, yAxis }) : []; let R = r ? [].concat(r) : []; if (!R.length && c.length > 1) R = [{ type: "line", attrs: { coordinates: c }, styles: D.lineSt(D.sty(ov)) }]; if (!R.length) R = [{ type: "circle", attrs: { x: c[0].x, y: c[0].y, r: 4 }, styles: { style: "fill", color: ed.color } }]; if (ed.text && !own(it.n)) R.push(label(it, c, ed, th)); return R; }); } catch (e) { if (window.TK_DIB) TK_DIB.fail = it.n + ": " + e.message; f = [{ type: "line", attrs: { coordinates: c }, styles: { color: ed.color, size: 1.5 } }]; }
    return { f, B, chart, ed };
  }
  /* las herramientas que en el gráfico no llevan texto, aquí sí: dentro si es una forma cerrada; si no, encima o debajo */
  function label(it, c, ed, th) {
    const s = D.sty({ extendData: ed }); if (!s.tcolor) s.tcolor = CLOSED[it.n] ? th.col("tinta") : ed.color; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    if (it.n === "tkEllipse" && c[1]) { const rx = Math.abs(c[1].x - c[0].x), ry = Math.abs(c[1].y - c[0].y); x0 = c[0].x - rx; x1 = c[0].x + rx; y0 = c[0].y - ry; y1 = c[0].y + ry; }
    else c.forEach(q => { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); });
    if (!CLOSED[it.n]) s.tv = { b: "bo", m: "m" }[s.tv] || "to"; return D.boxText(x0, y0, x1 - x0, y1 - y0, s);
  }

  /* ---------- pasar a SVG, y guardar por dónde pasa para saber si se toca ---------- */
  const memo = new WeakMap(), fin = L => L.every(q => q && isFinite(q.x) && isFinite(q.y)), P = L => L.map((q, i) => (i ? "L" : "M") + r1(q.x) + " " + r1(q.y)).join("");
  const arc = (a, s, e) => { const N = Math.max(6, Math.ceil(Math.abs(e - s) / Math.PI * 24)), o = []; for (let i = 0; i <= N; i++) { const t = s + (e - s) * i / N; o.push({ x: a.x + a.r * Math.cos(t), y: a.y + a.r * Math.sin(t) }); } return o; };
  function build(it, L, th) {
    const { f, B, chart, ed } = figures(it, L, th), S = [], K = [], dash = (st, dv) => st === "dashed" ? ` stroke-dasharray="${(Array.isArray(dv) ? dv : [6, 4]).map(Number).filter(isFinite).join(" ")}"` : "", base = D.lineSt(D.sty({ extendData: ed }));
    const stroke = (pts, s, ig) => { if (pts.length < 2 || !fin(pts)) return; const w = +s.size || 1; S.push(`<path d="${P(pts)}" fill="none" stroke="${esc(s.color)}" stroke-width="${w}" stroke-linecap="${s.style === "dashed" ? "butt" : "round"}" stroke-linejoin="round"${dash(s.style, s.dashedValue)}/>`); K.push({ k: "l", p: pts, w }); };
    const shape = (pts, d, s, ig) => { if (!fin(pts)) return; const how = s.style || "fill", fl = how !== "stroke", bd = how !== "fill", w = s.borderSize == null ? 1 : +s.borderSize || 0; S.push(`<${d} fill="${fl ? esc(s.color || "none") : "none"}"${bd && w ? ` stroke="${esc(s.borderColor || s.color)}" stroke-width="${w}" stroke-linejoin="round"${dash(s.borderStyle, s.borderDashedValue)}` : ""}/>`); K.push({ k: "p", p: pts, w, in: fl && !ig, ig }); };
    const text = (a, s) => {
      let t = String(a.text == null ? "" : a.text); if (!chart && !(it.e && it.e.text && t === it.e.text)) t = tidy(it.n, t); if (!t.trim() || !isFinite(a.x) || !isFinite(a.y)) return;
      const z = +s.size || 12, N = t.split("\n"), wt = String(s.weight || 500), bold = /[6-9]00|bold/.test(wt), W = N.map(l => H.measure(l, z, bold)), tw = Math.max(...W), lh = Math.round(z * 1.25), rot = a.angle != null && a.dy != null, pl = rot ? 0 : +s.paddingLeft || 0, pr = rot ? 0 : +s.paddingRight || 0, pt = rot ? 0 : +s.paddingTop || 0, pb = rot ? 0 : +s.paddingBottom || 0, w = pl + tw + pr, h = pt + z + (N.length - 1) * lh + pb, al = a.align || (rot ? "center" : "left"), bl = a.baseline || (rot ? "middle" : "top");
      const ox = rot ? 0 : a.x, oy = rot ? a.dy : a.y, x0 = al === "right" || al === "end" ? ox - w : al === "center" ? ox - w / 2 : ox, x = rot || !chart || w > B.w || ox < 0 || ox > B.w ? x0 : Math.max(2, x0) /* que el cartel no se salga del gráfico */, y = bl === "top" || bl === "hanging" ? oy : bl === "middle" ? oy - h / 2 : oy - h, vis = v => v && v !== "transparent" && v !== "none"; let o = "";
      if (!rot && (vis(s.backgroundColor) || (vis(s.borderColor) && +s.borderSize))) o += `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${Math.min(h / 2, +s.borderRadius || 0)}" fill="${vis(s.backgroundColor) ? esc(s.backgroundColor) : "none"}"${vis(s.borderColor) && +s.borderSize ? ` stroke="${esc(s.borderColor)}" stroke-width="${+s.borderSize}"` : ""}/>`;
      o += `<text font-family="${esc(H.FONT)}" font-size="${z}" font-weight="${bold ? 650 : 500}"${/italic/.test(wt) ? ' font-style="italic"' : ""} fill="${esc(s.color)}" xml:space="preserve">` + N.map((l, i) => `<tspan x="${r1(x + pl + (al === "center" ? (tw - W[i]) / 2 : al === "right" || al === "end" ? tw - W[i] : 0))}" y="${r1(y + pt + i * lh + z * .88)}">${esc(l) || " "}</tspan>`).join("") + "</text>";
      S.push(rot ? `<g transform="translate(${r1(a.x)} ${r1(a.y)}) rotate(${r1(a.angle * 180 / Math.PI)})">${o}</g>` : o);
      const R = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([u, v]) => rot ? { x: a.x + u * Math.cos(a.angle) - v * Math.sin(a.angle), y: a.y + u * Math.sin(a.angle) + v * Math.cos(a.angle) } : { x: u, y: v }); K.push({ k: "p", p: R, w: 0, in: true, tx: 1 });
    };
    f.forEach(g => { if (!g || !g.attrs) return; [].concat(g.attrs).forEach(a => {
      const s = Object.assign({}, g.type === "line" || g.type === "arc" ? base : g.type === "text" || g.type === "tkRotText" ? { color: base.color, size: 12 } : {}, g.styles);
      if (g.type === "line") stroke(a.coordinates || [], s, g.ignoreEvent);
      else if (g.type === "polygon") shape(a.coordinates || [], `path d="${P(a.coordinates || [])}Z"`, s, g.ignoreEvent);
      else if (g.type === "rect") { let { x, y, width: w, height: h } = a; if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; } shape([{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }], `rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}"`, s, g.ignoreEvent); }
      else if (g.type === "circle") shape(arc(a, 0, Math.PI * 2), `circle cx="${r1(a.x)}" cy="${r1(a.y)}" r="${r1(Math.max(0, a.r))}"`, s, g.ignoreEvent);
      else if (g.type === "arc") stroke(arc(a, a.startAngle, a.endAngle), s, g.ignoreEvent);
      else if (g.type === "text" || g.type === "tkRotText") text(a, s);
    }); });
    /* lo que cabe se ve entero; lo que se alarga sin fin (rayos, tridentes, abanicos) se corta en el borde del gráfico */
    let far = false; const bb = [Infinity, Infinity, -Infinity, -Infinity]; K.forEach(q => q.p.forEach(z => { if (!q.tx && (z.x < -1 || z.y < -1 || z.x > B.w + 1 || z.y > B.h + 1)) far = true; bb[0] = Math.min(bb[0], z.x); bb[1] = Math.min(bb[1], z.y); bb[2] = Math.max(bb[2], z.x); bb[3] = Math.max(bb[3], z.y); }));
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (let i = 0; i < it.p.length; i += 2) { a = Math.min(a, it.p[i]); c = Math.max(c, it.p[i]); b = Math.min(b, it.p[i + 1]); d = Math.max(d, it.p[i + 1]); }
    const pts = { x: a, y: b, w: c - a, h: d - b }, all = K.length ? { x: bb[0] + B.x, y: bb[1] + B.y, w: bb[2] - bb[0], h: bb[3] - bb[1] } : pts;
    const s = far ? `<svg x="${r1(B.x)}" y="${r1(B.y)}" width="${r1(B.w)}" height="${r1(B.h)}" overflow="hidden">${S.join("")}</svg>` : `<g transform="translate(${r1(B.x)} ${r1(B.y)})">${S.join("")}</g>`;
    /* el recuadro para elegir y alinear es la forma, sin sus carteles */
    let core = null; if (!far) { K.forEach(q => { if (q.tx && !ANN(it.n)) return; q.p.forEach(z => { core = core || [z.x, z.y, z.x, z.y]; core[0] = Math.min(core[0], z.x); core[1] = Math.min(core[1], z.y); core[2] = Math.max(core[2], z.x); core[3] = Math.max(core[3], z.y); }); }); }
    return { s, K, B, far, chart, th, box: core ? { x: core[0] + B.x, y: core[1] + B.y, w: core[2] - core[0], h: core[3] - core[1] } : pts, all: far ? { x: B.x, y: B.y, w: B.w, h: B.h } : all };
  }
  const ANN = n => /^tk(Note|PriceNote|Pin|Table|Callout|Comment|PriceLabel|Signpost|Flag|ArrowUp|ArrowDown)$/.test(n);
  const th0 = H.theme(true);
  const get = (it, L, th) => { let m = memo.get(it); if (!m || (L && (m.chart !== under(it, L) || m.th !== th))) { m = build(it, L, th || th0); memo.set(it, m); } return m; };
  const seg = (x, y, a, b) => { const vx = b.x - a.x, vy = b.y - a.y, l = vx * vx + vy * vy, t = l ? Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / l)) : 0; return Math.hypot(x - a.x - t * vx, y - a.y - t * vy); };
  const inside = (p, x, y) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i].y > y) !== (p[j].y > y) && x < (p[j].x - p[i].x) * (y - p[i].y) / (p[j].y - p[i].y) + p[i].x) r = !r; return r; };
  function touches(it, X, Y, tol) {
    const m = get(it), x = X - m.B.x, y = Y - m.B.y; if (m.far && (x < -tol || y < -tol || x > m.B.w + tol || y > m.B.h + tol)) return false;
    return m.K.some(q => { if (q.ig && q.k === "p") return false; const n = q.p.length; for (let i = q.k === "p" ? 0 : 1; i < n; i++) if (seg(x, y, q.p[(i + n - 1) % n], q.p[i]) <= tol + q.w / 2) return true; return q.k === "p" && q.in && inside(q.p, x, y); });
  }
  H.setDib({ draw: (it, th, L) => get(it, L || [], th).s, box: it => get(it).box, all: it => get(it).all, touches, chart: it => (memo.get(it) || {}).chart || null, under });

  /* ---------- lo que ya se dibujaba en la hoja, con las herramientas del gráfico ---------- */
  function from(it, L, th) {
    const M = (n, p, e, c) => { const o = H.cleanItem({ t: "dib", n, p, e, c: c || it.c }); if (o && it.lk) o.lk = 1; return o || it; }, W = Math.max(1, it.w || 2), v = it.v ? { text: it.v } : {};
    switch (it.t) {
      case "line": case "arrow": return M(it.t === "line" ? "segment" : "tkArrow", [it.x1, it.y1, it.x2, it.y2], Object.assign({ width: W, dash: it.d ? "dashed" : "solid" }, v));
      case "rect": return M("tkRect", [it.x, it.y, it.x + it.w, it.y + it.h], { width: it.k, dash: it.d ? "dashed" : "solid", fill: false });
      case "oval": return M("tkEllipse", [it.x + it.w / 2, it.y + it.h / 2, it.x + it.w, it.y + it.h], { width: it.k, fill: false });
      case "zone": return M("tkRect", [it.x, it.y, it.x + it.w, it.y + it.h], Object.assign({ width: 1, fop: 16, th: "l", tv: "t", size: 13 }, v));
      case "chan": return M("parallelStraightLine", [it.x1, it.y1, it.x2, it.y2, it.x1, it.y1 + it.o], { width: 2, fop: 10 });
      case "fib": return M("fibonacciLine", [it.x1, it.y1, it.x2, it.y2], { one: true, labH: "right" });
      case "lvl": { const g = H.chartAt(L, it.x + it.w / 2, it.y), full = g && it.w > H.plot(g).w * .95, e = Object.assign({ width: 2, dash: it.d ? "dashed" : "solid", th: "l", size: 13 }, v); return full ? M("horizontalStraightLine", [it.x + it.w / 2, it.y], e) : M("segment", [it.x, it.y, it.x + it.w, it.y], Object.assign(e, g ? { plab: true } : {})); }
      case "pos": return M("tkPos", [it.x, it.e, it.x, it.s, it.x, it.g, it.x + it.w, it.e], { side: it.g < it.e ? "buy" : "sell", tpC: th.col("morado"), slC: th.col("gris"), lbQty: false, lbAmt: false, lbPnl: false, compact: (under({ t: "dib", n: "tkPos", p: [it.x, it.e] }, L) || { w: 999 }).w < 520 });
    }
    return it;
  }

  /* ---------- la ventana de ajustes del gráfico, para un dibujo de la hoja ---------- */
  const TK = "tk-hoja-tpl"; let TP = null;
  const tplAll = () => { if (!TP) try { TP = JSON.parse(localStorage.getItem(TK)) || {}; } catch (e) { TP = {}; } return TP; }, tplPush = () => { try { localStorage.setItem(TK, JSON.stringify(TP)); } catch (e) { /* lleno */ } };
  let WIN = null;
  function win() {
    if (WIN) return WIN;
    const MOD = document.createElement("div"); MOD.className = "gx-modal hj-set"; MOD.hidden = true; MOD.innerHTML = '<div class="gx-dlg" role="dialog" aria-modal="true" aria-label="Ajustes del dibujo"></div>'; document.body.appendChild(MOD);
    const DLG = MOD.firstChild, box = document.createElement("div"), F = document.createElement("div"), POP = document.createElement("div"), HK = {}; F.hidden = POP.hidden = true; box.append(F, POP);
    const W = WIN = { MOD, DLG, HK, ov: null, o: null }, ov = () => W.ov, no = () => { };
    const push = () => W.o && W.o.live(item());
    /* de la ventana al dibujo: solo se guarda lo que has cambiado, y el color de la hoja sigue siendo el de la hoja */
    const item = W.item = () => { const it = W.o.it, e = Object.assign({}, W.ov.extendData); if (e.color === W.col) delete e.color; let p = it.p; if (W.moved && W.A) { p = []; W.ov.points.forEach(q => p.push(W.A.q.x + W.A.X(W.A.idx(q.timestamp)), W.A.q.y + W.A.Y(q.value))); } return H.cleanItem(Object.assign({}, it, { e, p })) || it; };
    const ch = { overrideOverlay: u => { if (!W.ov) return; if (u.extendData) W.ov.extendData = u.extendData; if (u.points) { W.moved = JSON.stringify(u.points) !== W.p0; W.ov.points = u.points; } push(); }, getDataList: () => W.A ? W.A.list : [], getSymbol: () => W.o && W.o.chart ? { ticker: W.o.chart.sym } : null, getChartStore: () => ({ getClickOverlayInfo: () => null, getHoverOverlayInfo: () => null }), convertToPixel: () => [], getOverlays: () => [] };
    const slot = n => { const A = tplAll(); return A[n] || (A[n] = { list: [], def: null }); }, clean = e => { e = Object.assign({}, e); ["text", "title", "side"].forEach(k => delete e[k]); return e; };
    const X = {
      st: { sel: null, tfsById: {}, hidden: false }, ch, F, POP, MOD, DLG, HK, opts: {}, allText: true, closedShape: n => !!CLOSED[n], skipTabs: () => W.A ? ["vi"] : ["vi", "co", "in"], TOOL_NAME, TEXTABLE, FILLABLE, LINE_TEXT, posInfo, digits: () => W.o && W.o.chart ? W.o.chart.d : 0,
      sample: () => { const it = item(), b = H.box(it), w = Math.max(b.w + 40, 180), h = Math.max(b.h + 30, 60), k = w / h < PW / PH ? h * PW / PH : w; return crop(H.draw(it, W.o.th, W.o.L.map(i => i === W.o.it ? it : i)), b.x + b.w / 2 - k / 2, b.y + b.h / 2 - k * PH / PW / 2, k, k * PH / PW); },
      getOv: ov, patchSel: no, hint: no, closePop: no, openPop: no, showFloat: no, removeSel: no, menuTpl: no, save: () => { W.saved = true; },
      openModal: (html, bind) => { DLG.innerHTML = html; MOD.hidden = false; bind && bind(); const x = DLG.querySelector("[data-tab]"); if (x) x.focus(); },
      closeModal: () => { MOD.hidden = true; setTimeout(done, 0); },
      tplAll, tplPush, tplSorted: T => T.list.map((x, i) => [x, i]).sort((a, b) => String(a[0].n).localeCompare(String(b[0].n), "es")), tplRemember: no,
      tplFactory: () => { const e = W.ov.extendData, n = { color: W.col, width: 1.5 }; ["text", "side", "title"].forEach(k => { if (e[k] != null) n[k] = e[k]; }); ch.overrideOverlay({ extendData: n }); },
      tplApply: (id, x) => { const e = W.ov.extendData, n = Object.assign({ color: W.col }, x.ed); ["text", "side", "title"].forEach(k => { if (e[k] != null) n[k] = e[k]; }); ch.overrideOverlay({ extendData: n }); },
      tplSaveAs: async () => { const T = slot(W.ov.name), same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase(), n = window.tkAsk ? await window.tkAsk({ title: "Guardar plantilla de dibujo como", label: "Nombre de la plantilla", value: "", exists: v => T.list.some(x => same(x.n, v)), okTxt: "Guardar", existsMsg: v => `Ya tienes una plantilla «${v}». ¿Quieres sustituirla?` }) : null; if (!n || !W.ov) return null; const x = { n, ed: clean(W.ov.extendData) }, i = T.list.findIndex(y => same(y.n, n)); if (i >= 0) T.list[i] = x; else T.list.push(x); tplPush(); return n; }
    };
    function done() { const o = W.o; if (!o || !MOD.hidden) return; const r = W.saved ? item() : null; W.o = W.ov = null; if (W.rel) W.rel(); W.rel = null; DLG.innerHTML = ""; o.end(r); }
    MOD.addEventListener("pointerdown", e => { if (e.target === MOD) { const b = DLG.querySelector("[data-tvcancel]"); if (b) b.click(); } });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !MOD.hidden && !DLG.contains(e.target)) { const b = DLG.querySelector("[data-tvcancel]"); if (b) { e.stopPropagation(); b.click(); } } }, true);
    window.TkDrawSettings({ el: box }, X, HK); return W;
  }
  /* o = { it, L, th, live(dibujo): enseñarlo sin guardar, end(dibujo o null): se ha aceptado o cancelado } */
  function settings(o, tab) {
    if (!window.TkDrawSettings) return false; const W = win(), c = under(o.it, o.L), A = c ? axes(c) : null, e = Object.assign({}, o.it.e); W.col = o.th.col(o.it.c); if (!e.color) e.color = W.col; if (e.width == null) e.width = 1.5;
    const points = []; for (let i = 0; i < o.it.p.length; i += 2) points.push(A ? { timestamp: A.tAt(o.it.p[i] - A.q.x), value: A.vAt(o.it.p[i + 1] - A.q.y) } : { timestamp: 0, value: -o.it.p[i + 1] });
    Object.assign(W, { o: Object.assign({}, o, { chart: c }), A, saved: false, moved: false, ov: { id: "hoja", name: o.it.n, groupId: "hoja", points, extendData: e, visible: true, lock: false } }); W.p0 = JSON.stringify(points);
    W.rel = D.hold(px(o.th, { digits: c ? c.d : 0, tf: c ? c.tf : "5m", nop: !c })); W.HK.drawSettings("hoja", tab); return true;
  }
  /* la muestra de la ventana de ajustes. En el gráfico: los puntos del dibujo, encajados en un hueco pequeño con sus precios de verdad */
  const PW = 430, PH = 128, crop = (s, x, y, w, h) => `<svg viewBox="${r1(x)} ${r1(y)} ${r1(w)} ${r1(h)}" preserveAspectRatio="xMidYMid meet">${s}</svg>`;
  function sample(o, q) {
    if (BARS[o.name] || !tool(o.name).fn) return ""; const V = (o.points || []).map(p => p.value), T = o.points.map(p => p.timestamp || 0), ed = o.extendData || {}, pos = o.name === "tkPos", one = V.length === 1; if (!V.length || V.some(v => v == null || !isFinite(v))) return "";
    const a = Math.min(...V), b = Math.max(...V), pad = Math.max((b - a) * (pos ? .42 : .3), one ? Math.abs(a) * .001 : 0) || Math.abs(a) * .001 || 1, t0 = Math.min(...T), t1 = Math.max(...T), n = 40, i0 = pos ? 6 : one ? 20 : 11, i1 = n - 1 - i0, ms = t1 > t0 ? (t1 - t0) / (i1 - i0) : 3e5;
    const c = { t: "velas", x: 0, y: 0, w: 600, h: 250, sym: q.sym || "—", tf: q.tf || "5m", d: q.digits || 0, lo: a - pad, hi: b + pad, t0: t0 - i0 * ms, t1: t0 + (n - 1 - i0) * ms, b: Array.from({ length: n }, () => pos ? [V[0], V[0], V[0], V[0]] : [a, a, a, a]) }; c.ti = c.b.map((_, i) => c.t0 + i * ms);
    if (pos && q.bars) { let v = null; const G = c.b.map(() => null); q.bars.forEach(z => { const i = Math.floor((z.timestamp - c.t0) / ms + 1e-6); if (i < 0 || i >= n) return; G[i] = G[i] ? [G[i][0], Math.max(G[i][1], z.high), Math.min(G[i][2], z.low), z.close] : [z.open, z.high, z.low, z.close]; }); G.forEach((g, i) => { v = g || (v ? [v[3], v[3], v[3], v[3]] : null); if (v) c.b[i] = v; }); } // el resultado de la posición sale de las velas de verdad
    const A = axes(c), p = []; o.points.forEach((k, i) => p.push(A.q.x + A.X(A.idx(T[i])), A.q.y + A.Y(V[i])));
    const it = H.cleanItem({ t: "dib", n: o.name, p, c: "morado", e: Object.assign({}, ed, { color: D.sty(o).color }, pos ? { statsAlw: ed.statsAlw, shade: false } : {}) }); if (!it) return "";
    const s = H.draw(it, H.theme(q.dark), [c, it]), z = get(it, [c, it]).all, w = pos ? Math.max(A.q.w, z.w + 16) : A.q.w; // que quepa el cartel del centro
    return crop(s, w > A.q.w ? z.x - 8 : A.q.x, A.q.y - (w - A.q.w) * A.q.h / A.q.w / 2, w, A.q.h * w / A.q.w);
  }
  window.TK_DIB = { sample, tool, FREE, BARS, VOL, ANN, CLOSED, leveled, own, under, from, settings, name: n => TOOL_NAME[n] || (n === "tkPos" ? "Posición" : "Dibujo"), noLine: n => ["tkPriceLabel", "tkPos"].includes(n), GROUPS: D.T.GROUPS, icon: C.U.icon };
})();
