/* Tickora · gráfico, parte 5: los dibujos se usan como en TradingView (la función y el orden; el aspecto y los iconos son de Tickora).
   - Barra flotante del dibujo elegido, que se puede arrastrar: plantillas, color de la línea, color del texto, color de fondo,
     grosor («— 2px»), tipo de línea, configuración, alerta, bloquear, borrar y «más».
   - Ventana de configuración de cada dibujo con pestañas Estilo, Texto, Coordenadas y Visibilidad; abajo Plantilla, Cancelar y Aceptar.
     Se abre con la rueda de la barra, con doble clic en el dibujo o desde su menú (botón derecho). El nombre se puede cambiar.
   - Línea de tendencia (y rayo y línea extendida): extremos con flecha, ampliar a izquierda/derecha, punto medio, etiquetas de precio
     y estadísticas (cambio, porcentaje, barras, tiempo y ángulo), con su posición y «mostrar siempre».
   - Retroceso de Fibonacci: 24 niveles, cada uno con su casilla, su valor y su color; un solo color; fondo con opacidad; revertir;
     precios; niveles en valores o porcentajes; posición de las etiquetas; tamaño de letra; ampliar; escala logarítmica; línea de tendencia.
   Se engancha a cada gráfico con window.TkChartExt2 (lo llama grafico2.js). Los dibujos de antes siguen igual: lo nuevo son claves
   opcionales en extendData. */
(function () {
  "use strict";
  if (!window.TkChart || !window.klinecharts) return;
  const KC = window.klinecharts, U = TkChart.U, D = U.D;
  if (!D) return;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nf = (v, d) => (v == null || !isFinite(v)) ? "—" : Number(v).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });
  const ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* lleno */ } }
  };
  const SV = (d, s, w) => `<svg width="${s || 18}" height="${s || 18}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="${w || 1.4}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    pen: '<path d="M13.6 3.6l2.8 2.8-8.9 8.9-3.6.8.8-3.6z"/><path d="M11.9 5.3l2.8 2.8"/>',
    text: '<path d="M4.5 5h11M10 5v11"/>',
    fill: '<path d="M4 10.5l5.5-5.5 6 6-5.5 5.5z"/><path d="M8 3.5l2 2"/><path d="M16.5 13.5c.6 1 .9 1.6.9 2a1 1 0 0 1-2 0c0-.4.4-1 1.1-2z"/>',
    gear: '<circle cx="10" cy="10" r="2.6"/><path d="M10 2.8l1.2 1.9 2.2-.5.5 2.2 1.9 1.2-1 2 1 2-1.9 1.2-.5 2.2-2.2-.5L10 17.2l-1.2-1.9-2.2.5-.5-2.2-1.9-1.2 1-2-1-2 1.9-1.2.5-2.2 2.2.5z"/>',
    bell: '<path d="M6 13.5V9a4 4 0 0 1 8 0v4.5l1.3 1.5H4.7z"/><path d="M8.6 16.6a1.6 1.6 0 0 0 2.8 0"/><path d="M15.5 3.5l1.5 1.5"/>',
    lock: '<rect x="5" y="9" width="10" height="7.5" rx="1.6"/><path d="M7.2 9V6.8a2.8 2.8 0 0 1 5.6 0V9"/>',
    unlock: '<rect x="5" y="9" width="10" height="7.5" rx="1.6"/><path d="M7.2 9V6.8a2.8 2.8 0 0 1 5.4-1"/>',
    trash: '<path d="M4.5 6h11M8 6V4.4h4V6M6 6l.7 10h6.6L14 6"/>',
    dots: '<circle cx="5" cy="10" r=".9" fill="currentColor"/><circle cx="10" cy="10" r=".9" fill="currentColor"/><circle cx="15" cy="10" r=".9" fill="currentColor"/>',
    tpl: '<rect x="3.5" y="3.5" width="5" height="5" rx="1.2"/><rect x="11.5" y="3.5" width="5" height="5" rx="1.2"/><rect x="3.5" y="11.5" width="5" height="5" rx="1.2"/><path d="M14 11.5v5M11.5 14h5"/>',
    lvls: '<path d="M4 5.5h12M4 10h12M4 14.5h12"/>',
    x: '<path d="M5 5l10 10M15 5L5 15"/>',
    chev: '<path d="M6 8l4 4 4-4"/>',
    edit: '<path d="M12.8 4.2l3 3-8.6 8.6-3.6.6.6-3.6z"/>'
  };
  const ic = (k, s) => SV(IC[k], s);
  const GRIP = `<svg width="8" height="16" viewBox="0 0 8 16" aria-hidden="true"><g fill="currentColor"><circle cx="2" cy="3" r="1.1"/><circle cx="6" cy="3" r="1.1"/><circle cx="2" cy="8" r="1.1"/><circle cx="6" cy="8" r="1.1"/><circle cx="2" cy="13" r="1.1"/><circle cx="6" cy="13" r="1.1"/></g></svg>`;

  /* ---------- colores: tabla de tonos (gris y 9 tonos, de claro a oscuro) ---------- */
  const hsl = (h, s, l) => { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return "#" + [f(0), f(8), f(4)].map(x => Math.round(x * 255).toString(16).padStart(2, "0")).join(""); };
  const GRID = (() => {
    const rows = [], L = [92, 80, 68, 56, 44, 32], H = [0, 25, 45, 140, 170, 195, 220, 265, 330];
    rows.push([100, 88, 74, 60, 46, 34, 22, 12, 6, 0].map(l => hsl(0, 0, l)));
    L.forEach(l => rows.push(H.map(h => hsl(h, l > 70 ? 70 : 72, l)).concat([hsl(215, 14, l)])));
    return rows;
  })();
  const isHex = c => /^#[0-9a-f]{6}$/i.test(c || "");
  const rgbHex = c => { if (isHex(c)) return c; const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c || ""); return m ? "#" + [m[1], m[2], m[3]].map(x => (+x).toString(16).padStart(2, "0")).join("") : c; };

  /* ---------- Fibonacci: los niveles de siempre (los 7 clásicos encendidos) ---------- */
  const FIB_COL = ["#8a93a8", "#d6336c", "#d9822b", "#2f8f67", "#0e9aa7", "#4c6ef5", "#8a93a8", "#4c6ef5", "#d6336c", "#7b4fd6", "#c2412f",
    "#e0a33a", "#2f8f67", "#0e9aa7", "#d9822b", "#4c6ef5", "#7b4fd6", "#8a93a8", "#d6336c", "#2f8f67", "#e0a33a", "#0e9aa7", "#c2412f", "#7b4fd6"];
  const FIB_V = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618, 3.618, 4.236, 1.272, 1.414, 2, 2.272, 2.414, 3, 3.272, 3.414, 4, 4.272, 4.414, 4.618, 4.764];
  const fibDef = () => FIB_V.map((v, i) => [v, i < 7 ? 1 : 0, FIB_COL[i]]);
  const fibLv = ed => Array.isArray(ed.lv) && ed.lv.length ? ed.lv : fibDef();

  /* ---------- quién está elegido (para «mostrar estadísticas» solo al elegir) ---------- */
  const SEL = { id: null };

  /* ---------- dibujo: línea de tendencia, rayo y línea extendida ---------- */
  const TREND = { segment: "none", rayLine: "ray", straightLine: "both", tkInfoLine: "none", tkAngle: "none" };
  const arrowHead = (tip, from, col, w) => {
    const a = Math.atan2(tip.y - from.y, tip.x - from.x), L = 9 + w * 2;
    return { type: "polygon", ignoreEvent: true, attrs: { coordinates: [tip, { x: tip.x - L * Math.cos(a - .42), y: tip.y - L * Math.sin(a - .42) }, { x: tip.x - L * Math.cos(a + .42), y: tip.y - L * Math.sin(a + .42) }] }, styles: { style: "fill", color: col } };
  };
  const cardBg = () => { try { return U.pal().card; } catch (e) { return "#111214"; } };
  const inkCol = () => { try { return U.pal().tinta; } catch (e) { return "#e8e8ea"; } };
  function barsBetween(chart, t0, t1) {
    try {
      const L = chart.getDataList(); if (!L || !L.length) return null;
      const idx = t => { let lo = 0, hi = L.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (L[m].timestamp < t) lo = m + 1; else hi = m; } return lo; };
      const ms = U.TF_MS[D.tf] || 3e5, last = L[L.length - 1].timestamp;
      const i = t => t > last ? L.length - 1 + Math.round((t - last) / ms) : idx(t);
      return Math.abs(i(t1) - i(t0));
    } catch (e) { return null; }
  }
  function trendFigs(name) {
    return ({ chart, coordinates: c, overlay: o, bounding: b }) => {
      if (c.length < 2) return [];
      const ed = o.extendData || {}, s = D.sty(o), lst = D.lineSt(s), col = lst.color;
      const a = c[0], z = c[1], K = (b.width + b.height) * 3;
      const len = Math.hypot(z.x - a.x, z.y - a.y) || 1, ux = (z.x - a.x) / len, uy = (z.y - a.y) / len;
      let ext = ed.ext || TREND[name] || "none";
      let p0 = { x: a.x, y: a.y }, p1 = { x: z.x, y: z.y };
      if (ext === "ray") p1 = { x: z.x + ux * K, y: z.y + uy * K };
      else if (ext !== "none") {
        // izquierda y derecha según la posición en pantalla, como en TradingView
        const aLeft = a.x <= z.x;
        const extA = ext === "both" || (ext === "left" ? aLeft : !aLeft), extZ = ext === "both" || (ext === "left" ? !aLeft : aLeft);
        if (extA) p0 = { x: a.x - ux * K, y: a.y - uy * K };
        if (extZ) p1 = { x: z.x + ux * K, y: z.y + uy * K };
      }
      const f = [{ type: "line", attrs: { coordinates: [p0, p1] }, styles: lst }];
      const w = s.width || 1.5;
      if (ed.endL === "a") f.push(arrowHead(a, z, col, w));
      if (ed.endR === "a") f.push(arrowHead(z, a, col, w));
      if (ed.mid) f.push({ type: "circle", ignoreEvent: true, attrs: { x: (a.x + z.x) / 2, y: (a.y + z.y) / 2, r: 3.5 }, styles: { style: "stroke_fill", color: cardBg(), borderColor: col, borderSize: 1.5 } });
      const pts = o.points || [];
      if (ed.plab && pts[0] && pts[1] && pts[0].value != null) {
        [[a, pts[0].value, a.x <= z.x], [z, pts[1].value, z.x < a.x]].forEach(([q, v, left]) => f.push({ type: "text", ignoreEvent: true, attrs: { x: q.x + (left ? -8 : 8), y: q.y, text: D.fmtP(v), align: left ? "right" : "left", baseline: "middle" }, styles: { color: "#ffffff", backgroundColor: col, size: 11, family: "Inter, system-ui, sans-serif", weight: 600, paddingLeft: 5, paddingRight: 5, paddingTop: 3, paddingBottom: 3, borderRadius: 3, borderSize: 0, borderColor: "transparent" } }));
      }
      if (name === "tkAngle" && ed.angOn !== false) { const ang = Math.atan2(a.y - z.y, z.x - a.x), r = 34; f.push({ type: "line", ignoreEvent: true, attrs: { coordinates: [a, { x: a.x + (z.x >= a.x ? 70 : -70), y: a.y }] }, styles: { color: col, size: 1, style: "dashed", dashedValue: [4, 4] } }); const s0 = z.x >= a.x ? -ang : Math.PI - ang; f.push({ type: "arc", ignoreEvent: true, attrs: { x: a.x, y: a.y, r, startAngle: Math.min(z.x >= a.x ? 0 : Math.PI, s0), endAngle: Math.max(z.x >= a.x ? 0 : Math.PI, s0) }, styles: { color: col, size: 1 } }); f.push({ type: "text", ignoreEvent: true, attrs: { x: a.x + (z.x >= a.x ? r + 6 : -r - 6), y: a.y + (ang > 0 ? -9 : 9), text: nf(Math.abs(ang * 180 / Math.PI), 1) + "°", align: z.x >= a.x ? "left" : "right", baseline: "middle" }, styles: { color: col, size: 12, family: "Inter, system-ui, sans-serif", weight: 700, backgroundColor: "transparent", borderSize: 0, borderColor: "transparent", paddingLeft: 0, paddingRight: 0, paddingTop: 0, paddingBottom: 0 } }); }
      const st = ed.stats || (name === "tkInfoLine" ? "values" : "hidden");
      if (st !== "hidden" && pts[0] && pts[1] && pts[0].value != null && (ed.statsAlw || (name === "tkInfoLine" && ed.statsAlw == null) || SEL.id === o.id)) {
        const dv = pts[1].value - pts[0].value, pc = pts[0].value ? dv / pts[0].value * 100 : 0, sg = dv > 0 ? "+" : dv < 0 ? "−" : "";
        const nb = barsBetween(chart, pts[0].timestamp, pts[1].timestamp), dt = Math.abs(pts[1].timestamp - pts[0].timestamp);
        const ang = Math.atan2(-(z.y - a.y), z.x - a.x) * 180 / Math.PI;
        const l1 = `${sg}${D.fmtP(Math.abs(dv))} (${sg}${nf(Math.abs(pc), 2)} %)`, l2 = `${nb == null ? "" : nb + (nb === 1 ? " barra, " : " barras, ")}${D.dur(dt)}`, l3 = `Ángulo ${nf(ang, 1)}°`;
        const lines = st === "compact" ? [l1 + " · " + l2] : [l1, l2, l3];
        const pos = ed.statsPos || "right", L0 = a.x <= z.x ? a : z, R0 = a.x <= z.x ? z : a;
        const at = pos === "left" ? { x: L0.x - 12, y: L0.y, al: "right" } : pos === "center" ? { x: (a.x + z.x) / 2, y: (a.y + z.y) / 2 + 18, al: "center" } : { x: R0.x + 12, y: R0.y, al: "left" };
        const lh = 17, y0 = at.y - (lines.length - 1) * lh / 2;
        lines.forEach((t, i) => f.push({ type: "text", ignoreEvent: true, attrs: { x: at.x, y: y0 + i * lh, text: t, align: at.al, baseline: "middle" }, styles: { color: inkCol(), backgroundColor: D.alpha(cardBg(), .92), size: 11.5, family: "Inter, system-ui, sans-serif", weight: 500, paddingLeft: 6, paddingRight: 6, paddingTop: 2, paddingBottom: 2, borderRadius: 3, borderSize: 1, borderColor: D.alpha(col.indexOf("rgba") === 0 ? "#8a93a8" : col, .5) } }));
      }
      return f.concat(D.lineTextFigs(a, z, s, f));
    };
  }
  Object.keys(TREND).forEach(n => {
    try {
      const C = KC.getOverlayClass && KC.getOverlayClass(n); if (!C) return; const b = new C();
      KC.registerOverlay({ name: n, totalStep: b.totalStep, needDefaultPointFigure: b.needDefaultPointFigure, needDefaultXAxisFigure: b.needDefaultXAxisFigure, needDefaultYAxisFigure: b.needDefaultYAxisFigure,
        createXAxisFigures: b.createXAxisFigures, createYAxisFigures: b.createYAxisFigures, performEventPressedMove: b.performEventPressedMove, performEventMoveForDrawing: b.performEventMoveForDrawing,
        createPointFigures: trendFigs(n) });
    } catch (e) { /* se queda la línea de la librería */ }
  });

  /* ---------- dibujo: retroceso de Fibonacci ---------- */
  function fibFigs({ coordinates: c, overlay: o, bounding: b, yAxis }) {
    if (c.length < 2) return [];
    const ed = o.extendData || {}, s = D.sty(o), pts = o.points || [];
    if (!pts[0] || !pts[1] || pts[0].value == null || pts[1].value == null) return [];
    let A = pts[0].value, B = pts[1].value, yA = c[0].y, yB = c[1].y;
    if (ed.rev) { const t = A; A = B; B = t; const u = yA; yA = yB; yB = u; }
    const lg = !!ed.log && A > 0 && B > 0;
    const price = v => lg ? Math.exp(Math.log(B) + (Math.log(A) - Math.log(B)) * v) : B + (A - B) * v;
    const ypx = (v, p) => { try { if (yAxis && yAxis.convertToPixel) { const y = yAxis.convertToPixel(p); if (isFinite(y)) return y; } } catch (e) { /* sin eje */ } return yB + (yA - yB) * v; };
    const ext = ed.ext || "none";
    let x0 = Math.min(c[0].x, c[1].x), x1 = Math.max(c[0].x, c[1].x);
    if (ext === "left" || ext === "both") x0 = 0;
    if (ext === "right" || ext === "both") x1 = b.width;
    const lv = fibLv(ed).filter(x => x[1]).map(x => ({ v: +x[0], col: ed.one ? (ed.oneC || s.color) : x[2] })).filter(x => isFinite(x.v)).sort((p, q) => p.v - q.v);
    const L = lv.map(x => { const p = price(x.v); return Object.assign(x, { p, y: ypx(x.v, p) }); });
    const f = [], lw = ed.lvW || 1, ld = ed.lvD || "solid";
    const lsty = colr => ({ color: colr, size: lw, style: ld === "solid" ? "solid" : "dashed", dashedValue: ld === "dotted" ? [2, 3] : [6, 4] });
    if (ed.bgOn !== false) {
      const op = (ed.bgOp == null ? 15 : ed.bgOp) / 100;
      for (let i = 0; i < L.length - 1; i++) { const y = Math.min(L[i].y, L[i + 1].y), h = Math.abs(L[i + 1].y - L[i].y); f.push({ type: "rect", ignoreEvent: true, attrs: { x: x0, y, width: x1 - x0, height: h }, styles: { style: "fill", color: D.alpha(L[i + 1].col, op) } }); }
    }
    if (ed.trOn !== false) {
      const td = ed.trD || "dashed";
      f.push({ type: "line", attrs: { coordinates: [c[0], c[1]] }, styles: { color: ed.trC || D.alpha("#8a93a8", .9), size: ed.trW || 1, style: td === "solid" ? "solid" : "dashed", dashedValue: td === "dotted" ? [2, 3] : [5, 4] } });
    }
    const fs = ed.fs || 12, H = ed.labH || "left", V = ed.labV || "middle", showLv = ed.lvOn !== false, showP = ed.prc !== false;
    L.forEach(x => {
      f.push({ type: "line", attrs: { coordinates: [{ x: x0, y: x.y }, { x: x1, y: x.y }] }, styles: lsty(x.col) });
      const t = (showLv ? (ed.lvMode === "p" ? nf(x.v * 100, 1) + " %" : String(x.v).replace(".", ",")) : "") + (showP ? (showLv ? " (" + D.fmtP(x.p) + ")" : D.fmtP(x.p)) : "");
      if (!t) return;
      const tx = H === "left" ? x0 - 6 : H === "right" ? x1 + 6 : (x0 + x1) / 2, al = H === "left" ? "right" : H === "right" ? "left" : "center";
      const bl = V === "top" ? "bottom" : V === "bottom" ? "top" : "middle", dy = V === "top" ? -2 : V === "bottom" ? 2 : 0;
      f.push({ type: "text", ignoreEvent: true, attrs: { x: tx, y: x.y + dy, text: t, align: al, baseline: bl }, styles: { color: x.col, size: fs, family: "Inter, system-ui, sans-serif", weight: 500, backgroundColor: V === "middle" && H === "center" ? cardBg() : "transparent", borderSize: 0, borderColor: "transparent", paddingLeft: 3, paddingRight: 3, paddingTop: 1, paddingBottom: 1 } });
    });
    return f;
  }
  try {
    const C = KC.getOverlayClass && KC.getOverlayClass("fibonacciLine");
    if (C) { const b = new C(); KC.registerOverlay({ name: "fibonacciLine", totalStep: b.totalStep || 3, needDefaultPointFigure: true, needDefaultXAxisFigure: true, needDefaultYAxisFigure: true, createPointFigures: fibFigs }); }
  } catch (e) { /* se queda el de la librería */ }

  /* ===================== barra flotante y ventana de configuración ===================== */
  const ext = (me, X, HK) => {
    const { st, ch } = X, F = X.F, POP = X.POP, MOD = X.MOD, DLG = X.DLG || X.MOD.querySelector(".gx-dlg");
    if (!F || !X.patchSel) return;
    const el = me.el;
    const say = (t, ms) => { X.hint(t); clearTimeout(say.t); say.t = setTimeout(() => X.hint(""), ms || 2200); };
    /* resumen de la posición en Entradas: lotes, lo que pierdes y lo que ganas */
    const posSum = id => { const o = X.getOv(id); if (!o || o.name !== "tkPos") return ""; const P = o.points, I = X.posInfo(o.extendData || {}, ch, P[0].value, P[1].value, P[2] ? P[2].value : null), L = I.L;
      const UN = (L && L.u) || "lotes", U1 = UN.charAt(0).toUpperCase() + UN.slice(1), dg = L && L.min >= 1 ? 0 : 2;
      const lotTxt = I.lots ? `<b>${I.lots.toFixed(dg).replace(".", ",")}</b>` : L && L.small ? `menos de ${String(L.min).replace(".", ",")} (con este stop, ${String(L.min).replace(".", ",")} ${L.min >= 1 && L.min < 2 ? UN.replace(/s$/, "") : UN} ya arriesga más de lo que quieres)` : L && L.noFx ? "falta el cambio de " + L.q + " (se carga al tener conexión)" : "no se puede calcular";
      const src = !L ? "" : L.src === "mt5" ? "Con los datos de tu bróker en MT5." : L.src === "manual" ? "Con las unidades por lote que has puesto." : L.k === "futuro" ? "Con el valor oficial del contrato de futuros." : L.k === "acción" ? "Una acción por unidad." : `Estimado con el contrato habitual (${L.k}): compruébalo en tu bróker y, si es distinto, cambia «Unidades por lote».`;
      return `<div class="tvd-sub">Lo que vas a poner</div><div class="tvd-prow"><span>${U1}</span><span>${lotTxt}</span></div><div class="tvd-prow"><span>Si toca el stop</span><span class="dn">−${I.money(I.loss)}</span></div>${I.gain != null ? `<div class="tvd-prow"><span>Si toca el objetivo</span><span class="up">+${I.money(I.gain)}</span></div>` : ""}<div class="tvd-note">${src}</div>`; };
    const NAME = o => (o.extendData && o.extendData.title) || (o.name === "tkPos" ? ((o.extendData || {}).side === "sell" ? "Posición corta" : "Posición larga") : X.TOOL_NAME[o.name] || "Dibujo");
    const isTrend = n => n in TREND, isFib = n => n === "fibonacciLine";
    const LD = () => window.TkDraw6 || { LDEF: {}, LDEF2: {} };
    const isLvT = n => !!LD().LDEF[n], isLvl = n => isFib(n) || isLvT(n);
    const lvRaw = (ed, n, key) => { key = key || "lv"; if (isFib(n) && key === "lv") return fibLv(ed); const d = (key === "lv2" ? LD().LDEF2 : LD().LDEF)[n]; return Array.isArray(ed[key]) && ed[key].length ? ed[key] : (d ? d() : []); };
    const FORKS = { tkPitchfork: "std", tkSchiff: "schiff", tkSchiffMod: "mschiff", tkInsidePf: "inside" };
    const hasText = n => X.TEXTABLE.includes(n) || X.LINE_TEXT.includes(n) || isTrend(n);
    const noLine = n => ["tkText", "tkPriceLabel", "tkEmoji", "tkImage", "tkPos"].includes(n);
    const lineLike = n => /^(segment|rayLine|straightLine|horizontalStraightLine|horizontalRayLine|horizontalSegment|priceLine)$/.test(n);
    const sel = () => st.sel && X.getOv(st.sel);
    function patch(obj, id) {
      const o = id ? X.getOv(id) : sel(); if (!o) return;
      if (!id || id === st.sel) X.patchSel(obj); // guarda y aplica (también a las líneas de la librería)
      else { ch.overrideOverlay({ id: o.id, extendData: Object.assign({}, o.extendData || {}, obj) }); X.save(); }
    }
    /* vista previa sin guardar (en la ventana de configuración) */
    function preview(id, obj) { const o = X.getOv(id); if (!o) return; pvSoon(); ch.overrideOverlay({ id, extendData: Object.assign({}, o.extendData || {}, obj) }); }

    /* ---------- la barra ---------- */
    F.classList.add("tvon");
    const BAR = document.createElement("div"); BAR.className = "tvb"; BAR.setAttribute("role", "group"); F.appendChild(BAR);
    const btn = (k, title, inner, extra) => `<button type="button" class="tvb-b" data-menu="tvb" data-tv="${k}" title="${esc(title)}" aria-label="${esc(title)}"${extra || ""}>${inner}</button>`;
    const sw = c => `<i class="tvb-sw" style="background:${esc(c)}"></i>`;
    X.tvbRender = () => render(); // tras poner una plantilla desde el menú, la barra enseña los colores nuevos
    function render() {
      const o = sel(); if (!o) return;
      SEL.id = o.id; TkChart.__sel = o.id;
      const n = o.name, ed = o.extendData || {}, s = D.sty(o), fib = isLvl(n);
      const multi = fib && !ed.one ? `linear-gradient(90deg,${lvRaw(ed, n).filter(x => x[1]).map(x => x[2]).slice(0, 7).join(",") || "#8a93a8,#8a93a8"})` : null;
      const w = fib ? (ed.lvW || 1) : s.width, dsh = fib ? (ed.lvD || "solid") : s.dash;
      const dashSvg = `<svg width="22" height="18" viewBox="0 0 22 18" aria-hidden="true"><path d="M2 9h18" stroke="currentColor" stroke-width="1.6" ${dsh === "dashed" ? 'stroke-dasharray="4 3"' : dsh === "dotted" ? 'stroke-dasharray="1.4 2.6" stroke-linecap="round"' : ""}/></svg>`;
      BAR.innerHTML = `<span class="tvb-grip" data-tv="grip" title="Mover la barra" aria-hidden="true">${GRIP}</span>`
        + (n === "tkPos" ? "" : btn("tpl", "Plantillas de estilo", ic("tpl")))
        + (noLine(n) ? "" : btn("lc", fib ? "Color de los niveles" : "Color de la línea", ic("pen") + `<i class="tvb-sw" style="background:${multi || esc(s.color)}"></i>`))
        + (hasText(n) && n !== "tkEmoji" ? btn("tc", "Color del texto", ic("text") + sw(s.tcolor || (["tkRect", "tkCircle"].includes(n) ? inkCol() : s.color))) : "")
        + (X.FILLABLE.includes(n) ? btn("fc", "Color de fondo", ic("fill") + sw(s.fc || s.color)) : "")
        + (noLine(n) ? "" : btn("lw", fib ? "Grosor de los niveles" : "Grosor de la línea", `<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 9h14" stroke="currentColor" stroke-width="${Math.min(4, w)}"/></svg><span class="tvb-px">${String(w).replace(".", ",")}px</span>`))
        + (noLine(n) ? "" : btn("ld", fib ? "Tipo de línea de los niveles" : "Tipo de línea", dashSvg))
        + btn("set", "Configuración", ic("gear"))
        + (lineLike(n) && HK.alertDialog ? btn("alert", "Crear una alerta en este dibujo", ic("bell")) : "")
        + btn("lock", o.lock ? "Desbloquear" : "Bloquear", ic(o.lock ? "lock" : "unlock"), ` aria-pressed="${!!o.lock}"`)
        + btn("del", "Borrar", ic("trash"))
        + btn("more", "Más", ic("dots"));
      placeBar();
    }
    /* posición guardada de la barra (se arrastra desde los puntitos) */
    function placeBar() {
      const p = ls.get("tk-tvbpos", null), box = F.parentElement; if (!box) return;
      if (!p) { F.style.left = ""; F.style.top = ""; F.style.transform = ""; return; }
      const W = box.clientWidth, Hh = box.clientHeight, fw = F.offsetWidth || 300, fh = F.offsetHeight || 40;
      F.style.transform = "none"; F.style.left = Math.max(4, Math.min(W - fw - 4, p.x * W)) + "px"; F.style.top = Math.max(4, Math.min(Hh - fh - 4, p.y * Hh)) + "px";
    }
    let drag = null;
    BAR.addEventListener("pointerdown", e => {
      if (!e.target.closest(".tvb-grip")) return;
      e.preventDefault(); const box = F.parentElement.getBoundingClientRect(), r = F.getBoundingClientRect();
      drag = { dx: e.clientX - r.left, dy: e.clientY - r.top, box }; F.style.transform = "none"; try { BAR.setPointerCapture(e.pointerId); } catch (x) { /* sin captura */ }
    });
    BAR.addEventListener("pointermove", e => {
      if (!drag) return; const b = drag.box, x = e.clientX - b.left - drag.dx, y = e.clientY - b.top - drag.dy;
      F.style.left = Math.max(4, Math.min(b.width - F.offsetWidth - 4, x)) + "px"; F.style.top = Math.max(4, Math.min(b.height - F.offsetHeight - 4, y)) + "px";
    });
    const endDrag = () => { if (!drag) return; const b = drag.box; ls.set("tk-tvbpos", { x: parseFloat(F.style.left) / b.width, y: parseFloat(F.style.top) / b.height }); drag = null; };
    BAR.addEventListener("pointerup", endDrag); BAR.addEventListener("pointercancel", endDrag);
    BAR.addEventListener("dblclick", e => { if (e.target.closest(".tvb-grip")) { ls.set("tk-tvbpos", null); placeBar(); } });

    /* cuando grafico.js enseña u oculta la barra, se pinta la nuestra */
    let lastSel = null;
    new MutationObserver(() => {
      if (F.hidden) { if (lastSel) { lastSel = null; SEL.id = null; TkChart.__sel = null; } return; }
      if (st.sel !== lastSel) { lastSel = st.sel; render(); }
    }).observe(F, { attributes: true, subtree: true, attributeFilter: ["hidden", "aria-pressed"] });

    /* ---------- menús de la barra ---------- */
    function colorPop(anchor, cur, op, onPick, onOp, extraTop) {
      POP.oninput = null; POP.onchange = null;
      X.openPop(anchor, `<div class="tvc">${extraTop || ""}<div class="tvc-g">${GRID.map(r => r.map(c => `<button type="button" class="tvc-s" data-c="${c}" style="background:${c}" aria-label="Color ${c}" aria-pressed="${String(cur).toLowerCase() === c}"></button>`).join("")).join("")}</div>
        <div class="tvc-r"><label class="tvc-plus" title="Otro color">+<input type="color" data-cc value="${isHex(cur) ? cur : "#4c6ef5"}" aria-label="Otro color"></label>
        ${onOp ? `<span class="tvc-op"><span>Opacidad</span><input type="range" min="0" max="100" step="1" value="${op}" data-op aria-label="Opacidad"><b>${op} %</b></span>` : ""}</div></div>`);
      POP.dataset.kind = "sel";
      POP.onclick = e => { const b = e.target.closest("[data-c]"); if (b) { onPick(b.dataset.c); POP.querySelectorAll("[data-c]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); } };
      POP.oninput = e => { if (e.target.matches("[data-cc]")) onPick(e.target.value); if (e.target.matches("[data-op]")) { onOp(+e.target.value); e.target.nextElementSibling.textContent = e.target.value + " %"; } };
    }
    function listPop(anchor, items, cur, onPick) {
      POP.oninput = null; POP.onchange = null;
      X.openPop(anchor, `<div class="tvl">${items.map(([k, inner]) => `<button type="button" class="tvl-i" data-k="${esc(k)}" aria-pressed="${String(k) === String(cur)}">${inner}</button>`).join("")}</div>`);
      POP.dataset.kind = "sel";
      POP.onclick = e => { const b = e.target.closest("[data-k]"); if (!b) return; onPick(b.dataset.k); X.closePop(); render(); };
    }
    const WIDTHS = [1, 2, 3, 4];
    const lnPrev = (w, d) => `<svg width="64" height="14" viewBox="0 0 64 14" aria-hidden="true"><path d="M2 7h60" stroke="currentColor" stroke-width="${w}" ${d === "dashed" ? 'stroke-dasharray="6 4"' : d === "dotted" ? 'stroke-dasharray="1.5 3" stroke-linecap="round"' : ""}/></svg>`;
    BAR.addEventListener("click", e => {
      const b = e.target.closest("[data-tv]"); if (!b || b.dataset.tv === "grip") return;
      const o = sel(); if (!o) return; const k = b.dataset.tv, ed = o.extendData || {}, s = D.sty(o), fib = isLvl(o.name);
      if (!POP.hidden && POP.dataset.tvk === k) { X.closePop(); return; }
      if (k === "lc") {
        if (fib) {
          colorPop(b, ed.oneC || s.color, s.op, c => { patch({ one: true, oneC: c }); render(); }, null,
            `<label class="tvc-one"><input type="checkbox" data-one ${ed.one ? "checked" : ""}> Utilizar un color</label>`);
          POP.onchange = e2 => { if (e2.target.matches("[data-one]")) { patch({ one: e2.target.checked, oneC: (sel().extendData || {}).oneC || s.color }); render(); } };
        } else colorPop(b, s.color, s.op, c => { patch({ color: c }); render(); }, v => patch({ op: v }));
      }
      else if (k === "tc") colorPop(b, s.tcolor || s.color, 100, c => { patch({ tcolor: c }); render(); }, null);
      else if (k === "fc") colorPop(b, s.fc || s.color, s.fop, c => { patch({ fc: c, fill: true }); render(); }, v => patch({ fop: v, fill: true }));
      else if (k === "lw") listPop(b, WIDTHS.map(w => [w, lnPrev(w, "solid") + `<span>${w}px</span>`]), fib ? (ed.lvW || 1) : s.width, v => patch(fib ? { lvW: +v } : { width: +v }));
      else if (k === "ld") listPop(b, [["solid", lnPrev(2, "solid") + "<span>Continua</span>"], ["dashed", lnPrev(2, "dashed") + "<span>Discontinua</span>"], ["dotted", lnPrev(2, "dotted") + "<span>Punteada</span>"]], fib ? (ed.lvD || "solid") : s.dash, v => patch(fib ? { lvD: v } : { dash: v }));
      else if (k === "tpl") { X.menuTpl(b); }
      else if (k === "set") { X.closePop(); openSettings(o.id); return; }
      else if (k === "alert") { X.closePop(); HK.alertDialog && HK.alertDialog({ fromSel: true }); return; }
      else if (k === "lock") { ch.overrideOverlay({ id: o.id, lock: !o.lock }); X.save(); render(); return; }
      else if (k === "del") { X.closePop(); X.removeSel(); return; }
      else if (k === "more") { X.closePop(); const r = b.getBoundingClientRect(); if (HK.ovMenu) HK.ovMenu(o, { pageX: r.left + window.scrollX, pageY: r.bottom + 4 + window.scrollY }); return; }
      if (!POP.hidden) POP.dataset.tvk = k;
    });

    /* ===================== ventana de configuración ===================== */
    let cur = null; // { id, snap }
    new MutationObserver(() => { if (MOD.hidden && DLG.classList.contains("tvdlg")) { DLG.classList.remove("tvdlg"); if (cur) cancel(true); } }).observe(MOD, { attributes: true, attributeFilter: ["hidden"] });
    const TF_GROUPS = [["T", "Ticks", 0, 0], ["s", "Segundos", 1e3, 6e4], ["m", "Minutos", 6e4, 36e5], ["h", "Horas", 36e5, 864e5], ["d", "Días", 864e5, 6048e5], ["w", "Semanas", 6048e5, 2.4e9], ["M", "Meses", 2.4e9, Infinity], ["R", "Rangos", 0, 0]];
    function tfGroups() { // como TradingView: ticks y rangos van aparte (no tienen hora fija)
      const kind = t => U.tfKind ? U.tfKind(t) : "time";
      return TF_GROUPS.map(([k, l, lo, hi]) => ({ k, l, tfs: U.TFS.map(t => t[0]).filter(t => k === "T" ? kind(t) === "tick" : k === "R" ? kind(t) === "range" : kind(t) === "time" && U.TF_MS[t] >= lo && U.TF_MS[t] < hi) })).filter(g => g.tfs.length);
    }
    const tfNum = t => { if (U.tfKind && U.tfKind(t) !== "time") return (U.tfParts(t) || { n: 1 }).n; const ms = U.TF_MS[t]; return ms < 6e4 ? ms / 1e3 : ms < 36e5 ? ms / 6e4 : ms < 864e5 ? ms / 36e5 : ms < 6048e5 ? ms / 864e5 : ms < 2.4e9 ? ms / 6048e5 : Math.round(ms / 2.592e9); };
    const dtLocal = ts => { const d = new Date(ts), p = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
    function snapTs(ts) {
      try { const L = ch.getDataList(); if (!L.length) return ts; let best = L[0].timestamp; for (let i = 0; i < L.length; i++) { if (L[i].timestamp <= ts) best = L[i].timestamp; else break; } if (ts > L[L.length - 1].timestamp) { const ms = U.TF_MS[st.tf] || 3e5; return L[L.length - 1].timestamp + Math.round((ts - L[L.length - 1].timestamp) / ms) * ms; } return best; } catch (e) { return ts; }
    }
    const SEL_ = (k, val, opts, attrs) => `<select class="xsel tvd-sel" data-k="${k}"${attrs || ""}>${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(val) ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
    const CHK = (k, on, label, attrs) => `<label class="tvd-chk"><input type="checkbox" data-k="${k}" ${on ? "checked" : ""}${attrs || ""}><span>${label}</span></label>`;
    const ROW = (label, ctl) => `<div class="tvd-row"><span class="tvd-l">${label}</span><span class="tvd-c">${ctl}</span></div>`;
    const lineBtn = (grp, col, w, d, label) => `<button type="button" class="tvd-lb" data-lb="${grp}" aria-label="${esc(label)}"><i style="background:${esc(col)}"></i><svg width="44" height="10" viewBox="0 0 44 10" aria-hidden="true"><path d="M2 5h40" stroke="${esc(col)}" stroke-width="${Math.min(4, w)}" ${d === "dashed" ? 'stroke-dasharray="6 4"' : d === "dotted" ? 'stroke-dasharray="1.5 3" stroke-linecap="round"' : ""}/></svg></button>`;
    const endSel = (k, v, left) => `<button type="button" class="tvd-end" data-end="${k}" aria-pressed="${v === "a"}" title="${left ? "Inicio" : "Final"}: ${v === "a" ? "flecha" : "normal"}"><svg width="30" height="14" viewBox="0 0 30 14" aria-hidden="true">${left ? (v === "a" ? '<path d="M3 7h24M3 7l6-4M3 7l6 4"/>' : '<circle cx="5" cy="7" r="2.5"/><path d="M7.5 7H27"/>') : (v === "a" ? '<path d="M3 7h24M27 7l-6-4M27 7l-6 4"/>' : '<path d="M3 7h19.5"/><circle cx="25" cy="7" r="2.5"/>')}</svg></button>`;

    function openSettings(id, tab) {
      const o = X.getOv(id); if (!o) return;
      if (cur && cur.id !== id) cancel(true);
      if (!cur) cur = { id, snap: { ed: JSON.parse(JSON.stringify(o.extendData || {})), pts: o.points.map(p => ({ timestamp: p.timestamp, value: p.value })), tfs: ((st.tfsById || {})[id] || []).slice(), vis: o.visible !== false } };
      const n = o.name, onlyTx = noLine(n) && X.TEXTABLE.includes(n) && n !== "tkEmoji", tx = (X.allText || (hasText(n) && !isFib(n))) && n !== "tkEmoji";
      const tabs = (n === "tkPos" ? [["in", "Entrada"], ["st", "Aspecto"], ["lb", "Carteles"], ["vi", "Dónde se ve"]] : (onlyTx ? [] : [["st", "Aspecto"]]).concat(tx ? [["tx", "Texto"]] : [], [["co", "Precio y hora"], ["vi", "Dónde se ve"]])).filter(t => !X.skipTabs || !X.skipTabs().includes(t[0])); // en la hoja en blanco no hay marcos de tiempo
      cur.tab = tab && tabs.some(t => t[0] === tab) ? tab : (cur.tab && tabs.some(t => t[0] === cur.tab) ? cur.tab : tabs[0][0]);
      X.openModal(`<div class="tvd">
        <div class="tvd-h"><h3 class="tvd-t"><span data-tvname>${esc(NAME(o))}</span><button type="button" class="tvd-ren" data-tvren title="Cambiar el nombre" aria-label="Cambiar el nombre">${ic("edit", 17)}</button></h3><button type="button" class="tvd-x" data-tvx aria-label="Cerrar">${ic("x", 20)}</button></div>
        <div class="tvd-pv" data-pv hidden aria-hidden="true"></div>
        <div class="tvd-tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${k === cur.tab}">${l}</button>`).join("")}</div>
        <div class="tvd-b" data-body></div>
        <div class="tvd-f"><button type="button" class="tvd-tplb" data-tvtpl>Plantilla ${ic("chev", 15)}</button><span class="tvd-sp"></span><button type="button" class="tvd-cn" data-tvcancel>Cancelar</button><button type="button" class="tvd-ok" data-tvok>Aceptar</button></div>
        <div class="tvd-pop" hidden></div></div>`, bind);
      DLG.classList.add("tvdlg");
      paintBody(); paintPv();
    }
    /* la muestra de arriba: el mismo dibujo con lo que vas cambiando */
    function paintPv() {
      const P = DLG.querySelector("[data-pv]"), o = cur && X.getOv(cur.id); if (!P || !o || !window.TK_DIB) return;
      let h = ""; try { h = X.sample ? X.sample() : window.TK_DIB.sample(o, { digits: D.digits, tf: st.tf, sym: st.sym, dark: document.documentElement.dataset.theme !== "light", bars: ch.getDataList() }); } catch (e) { h = ""; }
      P.hidden = !h; P.innerHTML = h || "";
    }
    const pvSoon = () => { cancelAnimationFrame(pvSoon.f); pvSoon.f = requestAnimationFrame(paintPv); };
    /* una tarjeta con su título; si no tiene nada dentro, no sale */
    const CARD = (t, h, note) => h ? `<section class="tvd-card">${t ? `<h4>${t}</h4>` : ""}${note ? `<div class="tvd-note">${note}</div>` : ""}${h}</section>` : "";
    function body() { return DLG.querySelector("[data-body]"); }
    function paintBody() {
      const o = cur && X.getOv(cur.id); if (!o) return;
      const n = o.name, ed = o.extendData || {}, s = D.sty(o), B = body(); if (!B) return;
      DLG.querySelectorAll("[data-tab]").forEach(b => b.setAttribute("aria-selected", String(b.dataset.tab === cur.tab)));
      let h = "";
      const posTick = () => Math.pow(10, -Math.max(0, Math.min(8, D.digits)));
      if (cur.tab === "in" && n === "tkPos") {
        const P = o.points, e = P[0].value, dg = Math.max(0, Math.min(8, D.digits)), step = posTick(), buy = ed.side !== "sell";
        const tk = v => Math.round(Math.abs(v - e) / step), num = (attr, v, w2, st2) => `<input type="number" class="tvd-num" style="width:${w2 || 130}px" step="${st2 || "any"}" ${attr} value="${v}">`;
        const PI = X.posInfo(ed, ch, e, P[1].value, P[2] ? P[2].value : null), B = PI.B, TA = window.TKAPP, C = TA && TA.posContract && PI.sym ? TA.posContract(PI.sym) : null;
        const CURS = ["USD", "EUR", "GBP", "CHF", "JPY", "CAD", "AUD", "NZD"]; if (!CURS.includes(PI.cur)) CURS.unshift(PI.cur);
        h += CARD("Precios", ROW("Entrada", num('data-pp="0"', (+e).toFixed(dg), 130, step))
          + ROW("Objetivo", `<label class="tvd-tk">${num('data-tk="2" aria-label="Ticks hasta el objetivo"', P[2] ? tk(P[2].value) : "", 84, 1)}<span>ticks</span></label>` + num('data-pp="2" aria-label="Precio del objetivo"', P[2] ? (+P[2].value).toFixed(dg) : "", 130, step))
          + ROW("Stop", `<label class="tvd-tk">${num('data-tk="1" aria-label="Ticks hasta el stop"', tk(P[1].value), 84, 1)}<span>ticks</span></label>` + num('data-pp="1" aria-label="Precio del stop"', (+P[1].value).toFixed(dg), 130, step)));
        h += CARD("Cuenta y riesgo", ROW("Riesgo", num('data-k="risk"', ed.risk == null ? (B.riskPct != null ? B.riskPct : 1) : ed.risk, 90) + SEL_("riskU", ed.riskU || "%", [["%", "%"], ["$", "Importe"]], ' style="min-width:96px"'))
          + ROW("Tamaño de la cuenta", num('data-k="acc"', ed.acc || B.bal || 10000, 116) + SEL_("accCur", PI.cur, CURS.map(c => [c, c]), ' style="min-width:80px" aria-label="Divisa de la cuenta"'))
          + ROW(C && C.k === "futuro" ? "Dinero por punto y contrato (USD)" : C && C.k === "acción" ? "Unidades por acción" : "Unidades por lote", `<input type="number" class="tvd-num" style="width:130px" step="any" min="0" data-k="lot" value="${ed.lot || ""}" placeholder="${C ? C.c : 1}">`)
          + `<div class="tvd-psum" aria-live="polite">${posSum(cur.id)}</div>`, `Se toma de ${B.src === "cuenta" ? "tu cuenta (saldo, divisa y riesgo de tu plan)" : B.src === "reto" ? "tu reto de práctica" : "tu cuenta de práctica"}. Si cambias algo aquí, vale solo para esta posición.`);
      } else if (cur.tab === "st" && n === "tkPos") {
        const cb = (attr, col, label) => `<button type="button" class="tvd-csw" ${attr} style="background:${esc(col)}" aria-label="${label}"></button>`, rng = (k, v, l) => `<span class="tvd-rng"><input type="range" min="0" max="100" data-k="${k}" value="${v}" aria-label="${l}"><b>${v} %</b></span>`;
        h += CARD("Colores", ROW("Objetivo", cb('data-pcol="tpC"', ed.tpC || "#2f9e6e", "Color del objetivo") + rng("tpOp", ed.tpOp == null ? 20 : ed.tpOp, "Intensidad del objetivo"))
          + ROW("Stop", cb('data-pcol="slC"', ed.slC || "#e5484d", "Color del stop") + rng("slOp", ed.slOp == null ? 20 : ed.slOp, "Intensidad del stop"))
          + ROW("Línea de entrada", cb('data-pcol="lnC"', ed.lnC || "#8a93a8", "Color de la línea de entrada")));
        h += CARD("Recorrido del precio", ROW(CHK("shade", ed.shade !== false, "Oscurecerlo"), SEL_("shadeZ", ed.shadeZ || "front", [["front", "Delante de las velas"], ["back", "Detrás de las velas"]])));
      } else if (cur.tab === "lb") {
        /* los tres carteles, de uno en uno: qué pone y sus colores */
        const buy0 = ed.side !== "sell", k = cur.lb || (cur.lb = "tp"), K = { tp: ["Objetivo", "labTp", "nmTp"], sl: ["Stop", "labSl", "nmSl"], c: ["Centro", "labC", buy0 ? "nmBuy" : "nmSell"] }[k], on2 = q => ed[q] !== false;
        const cb = (q, col, label) => `<button type="button" class="tvd-csw" data-pcol="${q}" style="background:${esc(col)}" aria-label="${label}"></button>`;
        const CH = L => `<div class="tvd-chips">${L.map(([q, l]) => `<label class="tvd-chip"><input type="checkbox" data-k="${q}" ${on2(q) ? "checked" : ""}><span>${l}</span></label>`).join("")}</div>`;
        const TX = (q, ph, lab, max) => `<label class="tvd-fld"><span>${lab}</span><input type="text" class="tvd-num" data-k="${q}" maxlength="${max || 30}" placeholder="${esc(ph)}" value="${esc(ed[q] == null ? "" : ed[q])}"></label>`;
        const cBg = (getComputedStyle(document.documentElement).getPropertyValue("--card") || "").trim() || "#1b2130", df = { tp: [ed.tpC || "#2f9e6e", "#ffffff", "#ffffff", false], sl: [ed.slC || "#e5484d", "#ffffff", "#ffffff", false], c: [cBg, ed.lnC || "#8a93a8", ed.tcolor || inkCol(), true] }[k];
        h += CARD("Los tres a la vez", ROW(CHK("lab", ed.lab !== false, "Mostrar los carteles"), "") + ROW(CHK("statsAlw", ed.statsAlw !== false, "Siempre (si no, solo al elegir la posición)"), "") + ROW(CHK("compact", !!ed.compact, "Más cortos"), "") + ROW(CHK("onlyMoney", !!ed.onlyMoney, "Solo el dinero"), "")
          + ROW("Letra", cb("tcolor", ed.tcolor || inkCol(), "Color de la letra") + SEL_("fs", ed.fs || 11, [10, 11, 12, 13, 14, 16].map(z => [z, z]))));
        h += `<div class="tvd-seg" role="group" aria-label="Qué cartel cambias">${[["tp", "Objetivo"], ["sl", "Stop"], ["c", "Centro"]].map(([q, l]) => `<button type="button" data-lbk="${q}" aria-pressed="${q === k}">${l}</button>`).join("")}</div>`;
        h += CARD("Qué pone", ROW(CHK(K[1], on2(K[1]), "Mostrar este cartel"), "") + CH(k === "c" ? [["lbSide", "Compra o venta"], ["lbEntry", "Entrada"], ["lbQty", "Lotes"], ["lbRR", "Riesgo/beneficio"], ["lbPnl", "Resultado"]] : [["lbDist", "Distancia"], ["lbPct", "Porcentaje"], ["lbR", "R"], ["lbAmt", "Dinero"]])
          + (k === "c" ? "" : `<div class="tvd-note">Lo que marques vale para el del objetivo y el del stop.</div>`)
          + TX(K[2], k === "c" ? (buy0 ? "COMPRA" : "VENTA") : K[0], `Tu nombre en vez de «${k === "c" ? (buy0 ? "COMPRA" : "VENTA") : K[0]}»`) + (k === "c" ? TX("text", "Por ejemplo: ruptura de Londres", "Tu nota", 80) : ""));
        h += CARD("Colores de este cartel", ROW("Fondo", cb(k + "Bg", ed[k + "Bg"] || df[0], "Fondo")) + ROW(CHK(k + "BdOn", ed[k + "BdOn"] == null ? df[3] : ed[k + "BdOn"], "Borde"), cb(k + "Bd", ed[k + "Bd"] || df[1], "Color del borde")) + ROW("Letra", cb(k + "Tx", ed[k + "Tx"] || df[2], "Color de la letra")));
      } else if (cur.tab === "st") {
        const lvGrid = (key, title, more) => { const lv = lvRaw(ed, n, key); const off = lv.filter(x => !x[1]).length, all = lv.length <= 8 || !off || cur.allLv; return CARD(title || "Niveles", `<div class="tvd-lv" data-lk="${key}">${lv.map((x, i) => !all && !x[1] ? "" : `<div class="tvd-lvr"><input type="checkbox" data-lvon="${i}" ${x[1] ? "checked" : ""} aria-label="Ver el nivel ${esc(x[0])}"><input type="${typeof x[0] === "string" ? "text" : "number"}" step="0.001" class="tvd-num" data-lvv="${i}" value="${esc(x[0])}" aria-label="Valor del nivel"><button type="button" class="tvd-csw" data-lvc="${i}" style="background:${esc(x[2])}" aria-label="Color del nivel ${esc(x[0])}"></button></div>`).join("")}</div>` + (lv.length > 8 && off ? `<button type="button" class="tvd-more" data-alllv>${all ? "Ver solo los que uso" : `Ver los otros ${off} niveles`}</button>` : "") + (more || "")); };
        const EXT = (def) => ROW("Alargar", SEL_("ext", ed.ext || def || "none", [["none", "No"], ["left", "A la izquierda"], ["right", "A la derecha"], ["both", "A los dos lados"]]));
        const EXT2 = () => ROW(CHK("extL", !!ed.extL, "Alargar a la izquierda"), "") + ROW(CHK("extR", !!ed.extR, "Alargar a la derecha"), "");
        const L2 = (p, label, defC, defW, defD, onKey, onDef) => ROW(onKey ? CHK(onKey, ed[onKey] == null ? onDef : !!ed[onKey], label) : label, lineBtn(p, ed[p + "C"] || defC, ed[p + "W"] || defW, ed[p + "D"] || defD, label));
        const ONE = () => ROW(CHK("one", !!ed.one, "Todos del mismo color"), `<button type="button" class="tvd-csw" data-oc style="background:${esc(ed.oneC || s.color)}" aria-label="Color único"></button>`);
        const BG = (def) => ROW(CHK("bgOn", ed.bgOn == null ? def !== false : ed.bgOn !== false, "Mostrar"), `<span class="tvd-rng"><input type="range" min="0" max="100" data-k="bgOp" value="${ed.bgOp == null ? 15 : ed.bgOp}" aria-label="Opacidad del fondo"><b>${ed.bgOp == null ? 15 : ed.bgOp} %</b></span>`);
        const FILL = () => ROW(CHK("fill", s.fill, "Fondo"), `<button type="button" class="tvd-csw" data-fcsw style="background:${esc(s.fc || s.color)}" aria-label="Color de fondo"></button><span class="tvd-rng"><input type="range" min="0" max="100" data-k="fop" value="${s.fop}" aria-label="Opacidad del fondo"><b>${s.fop} %</b></span>`);
        const LBLS = (prcDef) => ROW(CHK("lvOn", ed.lvOn !== false, "Niveles"), SEL_("lvMode", ed.lvMode || "v", [["v", "Valores"], ["p", "Porcentajes"]])) + ROW(CHK("prc", ed.prc == null ? !!prcDef : !!ed.prc, "Precios"), "");
        const FS = () => ROW("Tamaño", SEL_("fs", ed.fs || (isFib(n) ? 12 : 11), [10, 11, 12, 14, 16, 20, 24].map(z => [z, z])));
        const MAIN = (lab) => ROW(lab || "Línea", lineBtn("ln", s.color, s.width, s.dash, "Estilo de la línea"));
        const LABP = (v) => ROW("Posición", SEL_("labH", ed.labH || "left", [["left", "Izquierda"], ["center", "Centro"], ["right", "Derecha"]], ' style="min-width:104px"') + SEL_("labV", ed.labV || "middle", [["top", "Arriba"], ["middle", "En el medio"], ["bottom", "Abajo"]], ' style="min-width:104px"')), one = (k, l, on) => ROW(CHK(k, on, l), "");
        const TR = () => ROW(CHK("trOn", ed.trOn !== false, "Línea de tendencia"), lineBtn("tr", ed.trC || "#8a93a8", ed.trW || 1, ed.trD || "dashed", "Estilo de la línea de tendencia")), LV = l => ROW(l, lineBtn("lv", ed.one ? (ed.oneC || s.color) : "#8a93a8", ed.lvW || 1, ed.lvD || "solid", "Estilo de los niveles"));
        /* siempre en este orden: líneas o borde · niveles · relleno · forma · etiquetas · medidas */
        if (isFib(n)) {
          h += CARD("Líneas", LV("Niveles") + TR());
          h += lvGrid("lv", "Niveles", ONE() + one("rev", "Darles la vuelta", !!ed.rev) + one("log", "En escala logarítmica", !!ed.log));
          h += CARD("Relleno", BG()) + CARD("Forma", EXT());
          h += CARD("Etiquetas", LBLS(true) + LABP() + FS());
        } else if (isLvT(n)) {
          const fork = n in FORKS, gbox = n === "tkGannBox", gfan = n === "tkGannFan", ffan = n === "tkFibFan", fib = /^tkFib/.test(n);
          h += CARD("Líneas", (fork || n === "tkPitchfan" ? L2("md", "Mediana", s.color, s.width, "solid") : "") + (n === "tkFibWedge" || gbox ? MAIN(gbox ? "Borde" : "Línea") : "") + LV(gfan ? "Ángulos" : "Niveles")
            + (/^tkFib(Ext|Time|TrendTime|Circles|Arcs)$/.test(n) ? TR() : "") + (ffan ? one("grid", "Cuadrícula", ed.grid !== false) : "") + (gbox ? one("ang", "Ángulos", ed.ang !== false) : ""));
          h += lvGrid("lv", ffan || gbox ? "Niveles de precio" : gfan ? "Ángulos" : "", ffan || gbox ? "" : ONE());
          if (ffan || gbox) h += lvGrid("lv2", "Niveles de tiempo", ONE());
          h += CARD("Relleno", BG(!/^tkFibTime$/.test(n)));
          h += CARD("Forma", (fork ? ROW("Tipo", SEL_("kind", ed.kind || FORKS[n], [["std", "Original"], ["schiff", "Schiff"], ["mschiff", "Schiff modificado"], ["inside", "Interior"]])) + one("extB", "Alargar las líneas hacia atrás", !!ed.extB) : "") + (n === "tkFibExt" ? EXT() : "") + (n === "tkFibChannel" ? EXT2() : "") + (ffan || gbox ? one("rev", "Darle la vuelta", !!ed.rev) : "") + (n === "tkFibArcs" ? one("full", "Círculo completo", !!ed.full) : ""));
          h += CARD("Etiquetas", (gbox ? `<div class="tvd-chips">${[["labL", "Izquierda", ed.labL !== false], ["labR", "Derecha", !!ed.labR], ["labT", "Arriba", ed.labT !== false], ["labB", "Abajo", !!ed.labB]].map(([k, l, on]) => `<label class="tvd-chip"><input type="checkbox" data-k="${k}" ${on ? "checked" : ""}><span>${l}</span></label>`).join("")}</div>` : "")
            + (gfan ? one("lvOn", "Mostrar", ed.lvOn !== false) : "") + (fib && !ffan ? LBLS(n === "tkFibExt") : "") + (ffan ? ROW(CHK("lvOn", ed.lvOn !== false, "Niveles"), SEL_("lvMode", ed.lvMode || "v", [["v", "Valores"], ["p", "Porcentajes"]])) : "") + (n === "tkFibExt" ? LABP() : "")
            + (/^tkFib(Time|TrendTime)$/.test(n) ? ROW("Posición", SEL_("labV", ed.labV || "bottom", [["top", "Arriba"], ["bottom", "Abajo"]])) : "") + (!fork && n !== "tkPitchfan" ? FS() : ""));
        } else {
          const bord = X.FILLABLE.includes(n) || n === "tkRect", num5 = (k, v, l, min) => `<input type="number" class="tvd-num" style="width:90px" step="0.1"${min ? ` min="${min}"` : ""} data-k="${k}" value="${v}" aria-label="${l}">`;
          const chan = /^(parallelStraightLine|tkFlatTB|tkDisjoint)$/.test(n), pat = /^tk(XABCD|Cypher|ABCD|HS|TriPat|ThreeDrives|Ew5|EwABC|EwTri|EwWXY|EwWXYXZ)$/.test(n);
          if (n === "tkRegression") {
            h += CARD("Líneas", L2("ul", "Superior", s.color, s.width, "solid") + L2("bl", "Base", s.color, s.width, "dashed") + L2("dl", "Inferior", s.color, s.width, "solid")) + CARD("Relleno", FILL());
            h += CARD("Forma", ROW(CHK("useU", ed.useU !== false, "Desviación hacia arriba"), num5("udev", ed.udev == null ? 2 : ed.udev, "Desviación superior")) + ROW(CHK("useL", ed.useL !== false, "Desviación hacia abajo"), num5("ldev", ed.ldev == null ? 2 : ed.ldev, "Desviación inferior")) + one("extR", "Alargar las líneas", !!ed.extR)) + CARD("Etiquetas", one("pear", "Coeficiente de Pearson", ed.pear !== false));
          } else {
            h += CARD(bord ? "Borde" : "Línea", (noLine(n) ? ROW("Color", `<button type="button" class="tvd-csw" data-mainc style="background:${esc(s.color)}" aria-label="Color"></button>`) : ROW(bord ? CHK("bd", ed.bd !== false, "Mostrar") : "Color y grosor", lineBtn("ln", s.color, s.width, s.dash, "Color, grosor y tipo de línea")))
              + (isTrend(n) ? ROW("Puntas", endSel("endL", ed.endL || "n", true) + endSel("endR", ed.endR || "n", false)) : ""));
            if (n === "tkAvwap") h += CARD("Cálculo", ROW("Precio que usa", SEL_("src", ed.src || "hlc3", [["hlc3", "(máximo + mínimo + cierre) / 3"], ["close", "Cierre"], ["hl2", "(máximo + mínimo) / 2"], ["ohlc4", "(apertura + máximo + mínimo + cierre) / 4"]])))
              + CARD("Bandas", [1, 2, 3].map(k => ROW(CHK("b" + k, !!ed["b" + k], "Banda " + k), num5(`b${k}m`, ed["b" + k + "m"] || k, "Multiplicador de la banda " + k, .1))).join("") + one("bfill", "Relleno", ed.bfill !== false));
            if (bord || chan || pat || /^tk(PriceRange|DateRange|Measure|TimeCycles|Arc)$/.test(n)) h += CARD("Relleno", FILL().replace("<span>Fondo</span>", "<span>Mostrar</span>"));
            const def = n === "rayLine" ? ((o.points[1] && o.points[0] && o.points[1].timestamp >= o.points[0].timestamp) ? "right" : "left") : n === "straightLine" ? "both" : "none";
            h += CARD("Forma", (isTrend(n) ? ROW("Alargar", SEL_("ext", ed.ext && ed.ext !== "ray" ? ed.ext : def, [["none", "No"], ["left", "A la izquierda"], ["right", "A la derecha"], ["both", "A los dos lados"]])) + one("mid", "Punto en el medio", !!ed.mid) : "")
              + (chan || n === "tkRect" ? EXT2() : "") + (n === "parallelStraightLine" || n === "tkRect" ? L2("ml", "Línea en el medio", s.color, 1, "dashed", "mlOn", n !== "tkRect") : ""));
            h += CARD("Etiquetas", (isTrend(n) ? one("plab", "Precio en las puntas", !!ed.plab) : "") + (/^(horizontalStraightLine|horizontalRayLine|tkCross)$/.test(n) ? one("plab", "Precio", ed.plab !== false) : "") + (/^(verticalStraightLine|tkCross)$/.test(n) ? one("tlab", "Hora", ed.tlab !== false) : "")
              + (n === "tkAngle" ? one("angOn", "Ángulo", ed.angOn !== false) : "") + (n === "tkAvwap" ? one("lab", "Mostrar", ed.lab !== false) : "") + (pat ? ROW("Tamaño", SEL_("size", ed.size || 12, [10, 11, 12, 14, 16, 20].map(z => [z, z]))) : ""));
            if (isTrend(n)) h += CARD("Medidas", ROW("Mostrar", SEL_("stats", ed.stats || (n === "tkInfoLine" ? "values" : "hidden"), [["hidden", "Nada"], ["compact", "En una línea"], ["values", "Completas"]])) + ROW("Posición", SEL_("statsPos", ed.statsPos || "right", [["left", "Izquierda"], ["center", "Centro"], ["right", "Derecha"]])) + one("statsAlw", "Siempre (si no, solo al elegir la línea)", ed.statsAlw == null ? n === "tkInfoLine" : !!ed.statsAlw), "Cuánto ha subido o bajado, en cuántas velas y con qué ángulo.");
          }
        }
        if (X.canFix && X.canFix(o)) h += CARD("Al ampliar o cambiar de temporalidad", ROW(CHK("fix", X.isFix(o), "Mantener el tamaño"), ""), X.isFix(o) ? "No crece ni encoge con el gráfico, pero solo su primer punto sigue en su precio y su hora. Si lo desmarcas, vuelve entero a donde lo pusiste." : "Ahora está pegado a sus precios y horas, y crece o encoge con el gráfico.");
      } else if (cur.tab === "tx") {
        const sizes = [10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 40]; if (!sizes.includes(s.size)) sizes.push(s.size); sizes.sort((p, q) => p - q);
        const line = X.LINE_TEXT.includes(n) || isTrend(n), over = X.allText && !hasText(n) && !X.closedShape(n);
        const w0 = `<div class="tvd-trow"><button type="button" class="tvd-csw" data-tcsw style="background:${esc(s.tcolor || s.color)}" aria-label="Color del texto"></button>${SEL_("size", s.size, sizes.map(z => [z, z]))}<button type="button" class="tvd-tb" data-bi="bold" aria-pressed="${s.bold}" aria-label="Negrita"><b>N</b></button><button type="button" class="tvd-tb" data-bi="italic" aria-pressed="${s.italic}" aria-label="Cursiva"><i>K</i></button></div>`;
        h += CARD("Texto", `<textarea class="tvd-ta" data-k="text" rows="4" maxlength="500" placeholder="Escribe aquí">${esc(s.text)}</textarea>` + w0);
        const sws = (k, l, on, col) => ROW(CHK(k + "On", on, l), `<button type="button" class="tvd-csw" data-${k} style="background:${esc(col)}" aria-label="${l} del texto"></button>`), st0 = X.TEXTABLE.includes(n) && n !== "tkImage";
        if (st0) h += CARD("Fondo y borde", (n === "tkPriceLabel" ? ROW("Color de la etiqueta", `<button type="button" class="tvd-csw" data-mainc style="background:${esc(s.color)}" aria-label="Color"></button>`) : "") + sws("tbg", "Fondo", !!ed.tbg && ed.tbg !== "none", ed.tbg && ed.tbg !== "none" ? ed.tbg : s.color) + sws("tbd", "Borde", !!ed.tbd && ed.tbd !== "none", ed.tbd && ed.tbd !== "none" ? ed.tbd : s.color));
        h += CARD("Posición", ROW("Dónde va", SEL_("tv", s.tv || (line || over ? "t" : "m"), line ? [["t", "Encima de la línea"], ["m", "En la línea"], ["b", "Debajo de la línea"]] : n === "tkRect" ? [["to", "Encima, por fuera"], ["t", "Arriba, por dentro"], ["m", "En el medio"], ["b", "Abajo, por dentro"], ["bo", "Debajo, por fuera"]] : [["t", "Arriba"], ["m", "Centro"], ["b", "Abajo"]]) + SEL_("th", s.th || "c", [["l", "Izquierda"], ["c", "Centro"], ["r", "Derecha"]])));
      } else if (cur.tab === "co") {
        const dg = Math.max(0, Math.min(8, D.digits)), step = dg ? "0." + "0".repeat(dg - 1) + "1" : "1";
        const PN = n === "tkPos" ? ["Entrada", "Stop", "Objetivo"] : null;
        h += (o.points || []).map((p, i) => CARD(PN && PN[i] ? PN[i] : (o.points.length > 1 ? "Punto " + (i + 1) : "Punto"), `${ROW("Precio", `<input type="number" class="tvd-num tvd-w" step="${step}" data-pv="${i}" value="${p.value == null ? "" : (+p.value).toFixed(dg)}" aria-label="Precio del punto ${i + 1}">`)}${ROW("Fecha y hora", `<input type="datetime-local" class="tvd-num tvd-w" data-pt="${i}" value="${dtLocal(p.timestamp)}" aria-label="Fecha del punto ${i + 1}">`)}`)).join("");
      } else if (cur.tab === "vi") {
        const on = (st.tfsById || {})[cur.id] || [], all = !on.length;
        h += CARD("Capa", ROW(CHK("zb", !!ed.zb, "Detrás de las velas"), ""));
        h += CARD("En qué marcos se ve", tfGroups().map(g => {
          const sel2 = all ? g.tfs : g.tfs.filter(t => on.includes(t)), nums = g.tfs.map(tfNum);
          const lo = sel2.length ? Math.min(...sel2.map(tfNum)) : nums[0], hi = sel2.length ? Math.max(...sel2.map(tfNum)) : nums[nums.length - 1];
          const opt = v => nums.map(x => `<option value="${x}" ${x === v ? "selected" : ""}>${x}</option>`).join("");
          return `<div class="tvd-row tvd-vis"><label class="tvd-chk"><input type="checkbox" data-vg="${g.k}" ${sel2.length ? "checked" : ""}><span>${g.l}</span></label><span class="tvd-c">${nums.length > 1 ? `<select class="xsel tvd-sel tvd-s2" data-vlo="${g.k}" aria-label="Desde">${opt(lo)}</select><span class="tvd-dash">—</span><select class="xsel tvd-sel tvd-s2" data-vhi="${g.k}" aria-label="Hasta">${opt(hi)}</select>` : ""}</span></div>`;
        }).join(""));
      }
      B.innerHTML = h;
    }
    function readVis() {
      const out = [];
      tfGroups().forEach(g => {
        const on = DLG.querySelector(`[data-vg="${g.k}"]`); if (!on || !on.checked) return;
        const lo = DLG.querySelector(`[data-vlo="${g.k}"]`), hi = DLG.querySelector(`[data-vhi="${g.k}"]`);
        const a = lo ? +lo.value : -Infinity, b = hi ? +hi.value : Infinity;
        g.tfs.forEach(t => { const v = tfNum(t); if (v >= Math.min(a, b) && v <= Math.max(a, b)) out.push(t); });
      });
      return out;
    }
    function applyVis(list) {
      const id = cur.id, total = U.TFS.length;
      st.tfsById = st.tfsById || {};
      if (!list.length || list.length >= total) delete st.tfsById[id]; else st.tfsById[id] = list;
      const ok = !st.tfsById[id] || st.tfsById[id].includes(st.tf);
      ch.overrideOverlay({ id, visible: !st.hidden && ok });
    }
    /* mini menú dentro de la ventana: color, grosor y tipo de línea */
    function dlgPop(anchor, html, onClick, onInput) {
      const P = DLG.querySelector(".tvd-pop"); if (!P) return;
      P.innerHTML = html; P.hidden = false;
      const a = anchor.getBoundingClientRect(), r = DLG.querySelector(".tvd").getBoundingClientRect();
      P.style.left = Math.max(8, Math.min(r.width - 268, a.left - r.left)) + "px"; P.style.top = (a.bottom - r.top + 6) + "px";
      P.onclick = onClick; P.oninput = onInput;
    }
    const closeDlgPop = () => { const P = DLG.querySelector(".tvd-pop"); if (P) { P.hidden = true; P.innerHTML = ""; } };
    function lineEditor(anchor, col, w, d, op, set) {
      dlgPop(anchor, `<div class="tvc"><div class="tvc-g">${GRID.map(r => r.map(c => `<button type="button" class="tvc-s" data-c="${c}" style="background:${c}" aria-pressed="${String(col).toLowerCase() === c}" aria-label="Color ${c}"></button>`).join("")).join("")}</div>
        <div class="tvc-r"><label class="tvc-plus" title="Otro color">+<input type="color" data-cc value="${isHex(col) ? col : "#4c6ef5"}" aria-label="Otro color"></label>${op != null ? `<span class="tvc-op"><span>Opacidad</span><input type="range" min="0" max="100" value="${op}" data-op aria-label="Opacidad"><b>${op} %</b></span>` : ""}</div>
        ${w != null ? `<div class="tvc-sub">Grosor</div><div class="tvc-ws">${WIDTHS.map(x => `<button type="button" data-w="${x}" aria-pressed="${+w === x}" aria-label="${x} px">${lnPrev(x, "solid")}</button>`).join("")}</div>
        <div class="tvc-sub">Tipo de línea</div><div class="tvc-ws">${["solid", "dashed", "dotted"].map(x => `<button type="button" data-d="${x}" aria-pressed="${d === x}" aria-label="${x === "solid" ? "Continua" : x === "dashed" ? "Discontinua" : "Punteada"}">${lnPrev(2, x)}</button>`).join("")}</div>` : ""}</div>`,
        e => { const b = e.target.closest("[data-c],[data-w],[data-d]"); if (!b) return; if (b.dataset.c) set({ c: b.dataset.c }); if (b.dataset.w) set({ w: +b.dataset.w }); if (b.dataset.d) set({ d: b.dataset.d }); b.parentNode.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); },
        e => { if (e.target.matches("[data-cc]")) set({ c: e.target.value }); if (e.target.matches("[data-op]")) { set({ op: +e.target.value }); e.target.nextElementSibling.textContent = e.target.value + " %"; } });
    }
    function bind() {
      DLG.onclick = e => {
        const t = e.target;
        if (!t.closest(".tvd-pop") && !t.closest("[data-lb],[data-lvc],[data-oc],[data-tcsw],[data-fcsw],[data-mainc],[data-tbg],[data-tbd],[data-pcol]")) closeDlgPop();
        const o = cur && X.getOv(cur.id); if (!o) return;
        const ed = o.extendData || {}, s = D.sty(o);
        const b = t.closest("button"); if (!b) return;
        if (b.dataset.tab) { cur.tab = b.dataset.tab; paintBody(); body().scrollTop = 0; return; }
        if (b.dataset.lbk) { cur.lb = b.dataset.lbk; const t0 = body().scrollTop; paintBody(); body().scrollTop = t0; const f = DLG.querySelector(`[data-lbk="${cur.lb}"]`); if (f) f.focus({ preventScroll: true }); return; }
        if (b.hasAttribute("data-alllv")) { cur.allLv = !cur.allLv; const t0 = body().scrollTop; paintBody(); body().scrollTop = t0; return; }
        if (b.hasAttribute("data-tvx") || b.hasAttribute("data-tvcancel")) { cancel(); return; }
        if (b.hasAttribute("data-tvok")) { ok(); return; }
        if (b.hasAttribute("data-tvren")) {
          const sp = DLG.querySelector("[data-tvname]"); if (!sp || sp.querySelector("input")) return;
          sp.innerHTML = `<input type="text" class="tvd-name" maxlength="60" value="${esc(NAME(o))}" aria-label="Nombre del dibujo">`;
          const i = sp.querySelector("input"); i.focus(); i.select();
          const done = keep => { const v = i.value.trim(); if (keep) preview(cur.id, { title: v && v !== (X.TOOL_NAME[o.name] || "") ? v : "" }); sp.textContent = NAME(X.getOv(cur.id) || o); };
          i.addEventListener("keydown", ev => { if (ev.key === "Enter") { ev.preventDefault(); done(true); } if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); done(false); } });
          i.addEventListener("blur", () => done(true));
          return;
        }
        if (b.hasAttribute("data-tvtpl")) { tplMenu(b); return; }
        if (b.dataset.lb === "ln") { lineEditor(b, s.color, s.width, s.dash, s.op, v => { preview(cur.id, Object.assign({}, v.c ? { color: v.c } : {}, v.w ? { width: v.w } : {}, v.d ? { dash: v.d } : {}, v.op != null ? { op: v.op } : {})); repaintLb(); }); return; }
        if (b.dataset.lb === "tr") { lineEditor(b, ed.trC || "#8a93a8", ed.trW || 1, ed.trD || "dashed", null, v => { preview(cur.id, Object.assign({}, v.c ? { trC: v.c } : {}, v.w ? { trW: v.w } : {}, v.d ? { trD: v.d } : {})); repaintLb(); }); return; }
        if (b.dataset.lb === "lv") { lineEditor(b, ed.oneC || s.color, ed.lvW || 1, ed.lvD || "solid", null, v => { preview(cur.id, Object.assign({}, v.c ? { one: true, oneC: v.c } : {}, v.w ? { lvW: v.w } : {}, v.d ? { lvD: v.d } : {})); repaintLb(); }); return; }
        if (b.dataset.lvc != null) { const i = +b.dataset.lvc, key = (b.closest("[data-lk]") || { dataset: {} }).dataset.lk || "lv"; lineEditor(b, lvRaw(ed, o.name, key)[i][2], null, null, null, v => { if (!v.c) return; const lv = lvRaw((X.getOv(cur.id) || o).extendData || {}, o.name, key).map(x => x.slice()); lv[i][2] = v.c; preview(cur.id, { [key]: lv }); b.style.background = v.c; }); return; }
        if (b.dataset.lb && !/^(ln|tr|lv)$/.test(b.dataset.lb)) { const pf = b.dataset.lb, defs = { md: [s.color, s.width, "solid"], ml: [s.color, 1, "dashed"], bl: [s.color, s.width, "dashed"], ul: [s.color, s.width, "solid"], dl: [s.color, s.width, "solid"] }[pf] || [s.color, 1, "solid"]; lineEditor(b, ed[pf + "C"] || defs[0], ed[pf + "W"] || defs[1], ed[pf + "D"] || defs[2], null, v => { const ob = {}; if (v.c) ob[pf + "C"] = v.c; if (v.w) ob[pf + "W"] = v.w; if (v.d) ob[pf + "D"] = v.d; preview(cur.id, ob); const e2 = (X.getOv(cur.id) || o).extendData || {}; const bb = DLG.querySelector(`[data-lb="${pf}"]`); if (bb) bb.outerHTML = lineBtn(pf, e2[pf + "C"] || defs[0], e2[pf + "W"] || defs[1], e2[pf + "D"] || defs[2], ""); }); return; }
        if (b.dataset.pcol) { const k = b.dataset.pcol; lineEditor(b, ed[k] || rgbHex(b.style.background) || (k === "tpC" ? "#2f9e6e" : k === "slC" ? "#e5484d" : "#8a93a8"), null, null, null, v => { if (!v.c) return; const up = { [k]: v.c }; if (/Bd$/.test(k)) { up[k + "On"] = true; const c1 = DLG.querySelector(`[data-k="${k}On"]`); if (c1) c1.checked = true; } preview(cur.id, up); b.style.background = v.c; }); return; }
        if (b.hasAttribute("data-tbg") || b.hasAttribute("data-tbd")) { const k = b.hasAttribute("data-tbg") ? "tbg" : "tbd"; lineEditor(b, ed[k] && ed[k] !== "none" ? ed[k] : s.color, null, null, null, v => { if (!v.c) return; preview(cur.id, { [k]: v.c }); b.style.background = v.c; const c1 = DLG.querySelector(`[data-k="${k}On"]`); if (c1) c1.checked = true; }); return; }
        if (b.hasAttribute("data-oc")) { lineEditor(b, ed.oneC || s.color, null, null, null, v => { if (!v.c) return; preview(cur.id, { one: true, oneC: v.c }); b.style.background = v.c; const c1 = DLG.querySelector('[data-k="one"]'); if (c1) c1.checked = true; }); return; }
        if (b.hasAttribute("data-tcsw")) { lineEditor(b, s.tcolor || s.color, null, null, o.name === "tkText" ? s.op : null, v => { if (v.op != null) preview(cur.id, { op: v.op }); if (!v.c) return; preview(cur.id, { tcolor: v.c }); b.style.background = v.c; }); return; }
        if (b.hasAttribute("data-fcsw")) { lineEditor(b, s.fc || s.color, null, null, null, v => { if (!v.c) return; preview(cur.id, { fc: v.c, fill: true }); b.style.background = v.c; const c1 = DLG.querySelector('[data-k="fill"]'); if (c1) c1.checked = true; }); return; }
        if (b.hasAttribute("data-mainc")) { lineEditor(b, s.color, null, null, s.op, v => { if (v.c) { preview(cur.id, { color: v.c }); b.style.background = v.c; } if (v.op != null) preview(cur.id, { op: v.op }); }); return; }
        if (b.dataset.end) { const k = b.dataset.end, v = (ed[k] || "n") === "a" ? "n" : "a"; preview(cur.id, { [k]: v }); b.outerHTML = endSel(k, v, k === "endL"); return; }
        if (b.dataset.bi) { const k = b.dataset.bi, v = b.getAttribute("aria-pressed") !== "true"; preview(cur.id, { [k]: v }); b.setAttribute("aria-pressed", String(v)); return; }
      };
      const onVal = e => {
        const t = e.target, o = cur && X.getOv(cur.id); if (!o) return;
        if (t.dataset.k) {
          const k = t.dataset.k; let v = t.type === "checkbox" ? t.checked : t.type === "range" || t.type === "number" ? +t.value : t.value;
          if (k === "fs" || k === "size") v = +v;
          if (k === "tbgOn" || k === "tbdOn") { const kk = k.slice(0, 3), sw = DLG.querySelector(`[data-${kk}]`); preview(cur.id, { [kk]: v ? (sw && sw.style.background ? rgbHex(sw.style.background) : D.sty(o).color) : "none" }); return; }
          preview(cur.id, { [k]: v });
          { const ps = DLG.querySelector(".tvd-psum"); if (ps) ps.innerHTML = posSum(cur.id); }
          if (t.type === "range" && t.nextElementSibling) t.nextElementSibling.textContent = t.value + " %";
          if (k === "one") repaintLb();
          if (k === "fix") { X.fixSync && X.fixSync(); const t0 = body().scrollTop; paintBody(); body().scrollTop = t0; const f = DLG.querySelector('[data-k="fix"]'); if (f) f.focus({ preventScroll: true }); }
          return;
        }
        if (t.dataset.lvon != null || t.dataset.lvv != null) {
          const key = (t.closest("[data-lk]") || { dataset: {} }).dataset.lk || "lv";
          const i = +(t.dataset.lvon != null ? t.dataset.lvon : t.dataset.lvv), lv = lvRaw(o.extendData || {}, o.name, key).map(x => x.slice());
          if (t.dataset.lvon != null) lv[i][1] = t.checked ? 1 : 0;
          else if (/[/x×:]/.test(t.value)) lv[i][0] = t.value.trim();
          else { const v = parseFloat(String(t.value).replace(",", ".")); if (!isFinite(v)) return; lv[i][0] = v; }
          preview(cur.id, { [key]: lv }); return;
        }
        if (t.dataset.pp != null || t.dataset.tk != null) {
          const P = o.points.map(q => ({ timestamp: q.timestamp, value: q.value })), dg = Math.max(0, Math.min(8, D.digits)), step = Math.pow(10, -dg), buy = (o.extendData || {}).side !== "sell";
          if (t.dataset.pp != null) { const i = +t.dataset.pp, v = parseFloat(t.value); if (!isFinite(v) || !P[i]) return; P[i].value = v; if (i === 0 && P[3]) P[3].value = v; }
          else { const i = +t.dataset.tk, n2 = parseFloat(t.value); if (!isFinite(n2) || !P[i]) return; const up = i === 2 ? buy : !buy; P[i].value = +(P[0].value + (up ? 1 : -1) * n2 * step).toFixed(dg); }
          ch.overrideOverlay({ id: cur.id, points: P }); pvSoon();
          { const ps = DLG.querySelector(".tvd-psum"); if (ps) setTimeout(() => { ps.innerHTML = posSum(cur.id); }, 0); }
          const e = P[0].value;
          [1, 2].forEach(i => { if (!P[i]) return; const a = DLG.querySelector(`[data-pp="${i}"]`), b2 = DLG.querySelector(`[data-tk="${i}"]`); if (a && a !== t) a.value = (+P[i].value).toFixed(dg); if (b2 && b2 !== t) b2.value = Math.round(Math.abs(P[i].value - e) / step); });
          return;
        }
        if (t.dataset.pv != null || t.dataset.pt != null) {
          const pts = o.points.map(p => ({ timestamp: p.timestamp, value: p.value }));
          if (t.dataset.pv != null) { const v = parseFloat(t.value); if (!isFinite(v)) return; pts[+t.dataset.pv].value = v; }
          else { const ts = new Date(t.value).getTime(); if (!isFinite(ts)) return; pts[+t.dataset.pt].timestamp = snapTs(ts); }
          ch.overrideOverlay({ id: cur.id, points: pts }); return;
        }
        if (t.dataset.vg || t.dataset.vlo || t.dataset.vhi) { applyVis(readVis()); return; }
      };
      DLG.oninput = onVal; DLG.onchange = onVal;
      DLG.onkeydown = e => { if (e.key === "Escape") { e.stopPropagation(); const P = DLG.querySelector(".tvd-pop"); if (P && !P.hidden) { closeDlgPop(); return; } cancel(); } if (e.key === "Enter" && e.target.tagName !== "TEXTAREA" && !e.target.matches(".tvd-name")) { e.preventDefault(); ok(); } };
    }
    function repaintLb() {
      const o = cur && X.getOv(cur.id); if (!o) return; const ed = o.extendData || {}, s = D.sty(o);
      const swap = (grp, col, w, d, label) => { const b = DLG.querySelector(`[data-lb="${grp}"]`); if (b) b.outerHTML = lineBtn(grp, col, w, d, label); };
      swap("ln", s.color, s.width, s.dash, "Estilo de la línea"); swap("tr", ed.trC || "#8a93a8", ed.trW || 1, ed.trD || "dashed", "Estilo de la línea de tendencia"); swap("lv", ed.one ? (ed.oneC || s.color) : "#8a93a8", ed.lvW || 1, ed.lvD || "solid", "Estilo de los niveles");
    }
    function tplMenu(anchor) {
      const o = X.getOv(cur.id); if (!o) return;
      const A = X.tplAll(), T = A[o.name] || (A[o.name] = { list: [], def: null }), L = X.tplSorted(T);
      dlgPop(anchor, `<div class="tvl">
        <button type="button" class="tvl-i" data-tps><span>Guardar como…</span></button>
        <button type="button" class="tvl-i" data-tpd><span>Aplicar valores predeterminados</span></button>
        ${L.length ? `<div class="tvl-sep"></div>` + L.map(([x, i]) => `<div class="tvl-row"><button type="button" class="tvl-i" data-tpa="${i}"><span>${esc(x.n)}</span></button><button type="button" class="tvl-x" data-tpdel="${i}" aria-label="Eliminar la plantilla ${esc(x.n)}" title="Eliminar">${ic("trash", 14)}</button></div>`).join("") : ""}</div>`,
        async e => {
          const b = e.target.closest("button"); if (!b || !cur) return; const id = cur.id;
          if (b.hasAttribute("data-tps")) { closeDlgPop(); const nm = await X.tplSaveAs(id); if (nm) say(`Plantilla «${nm}» guardada.`); return; }
          if (b.hasAttribute("data-tpd")) { X.tplFactory(id, false); cur.tplUsed = false; closeDlgPop(); paintBody(); pvSoon(); return; }
          if (b.dataset.tpa) { X.tplApply(id, T.list[+b.dataset.tpa], false); cur.tplUsed = true; closeDlgPop(); paintBody(); pvSoon(); return; }
          if (b.dataset.tpdel) { const x = T.list[+b.dataset.tpdel]; closeDlgPop(); if (!x || !(await tkConfirm(`¿Eliminar la plantilla de dibujo «${x.n}»?`, { ok: "Eliminar", danger: true }))) return; const i = T.list.indexOf(x); if (i >= 0) T.list.splice(i, 1); X.tplPush(); }
        });
    }
    function ok() {
      if (!cur) return; const id = cur.id, tplUsed = !!cur.tplUsed; cur = null;
      const op = X.getOv(id); if (op && op.name === "tkPos" && op.groupId === "draw" && !(op.extendData || {}).sim && op.points.length >= 3 && X.opts && X.opts.onPosition) { try { X.opts.onPosition({ side: (op.extendData || {}).side, entry: op.points[0].value, stop: op.points[1].value, tp: op.points[2].value, digits: X.digits() }); } catch (e) { /* sin boleto */ } }
      DLG.classList.remove("tvdlg"); X.closeModal(); X.save(); X.tplRemember(id, tplUsed); // como TradingView: el próximo dibujo de esta herramienta sale así (con el texto si pusiste una plantilla)
      if (st.sel === id) { X.showFloat(id, false); render(); }
    }
    function cancel(silent) {
      if (!cur) return; const c = cur; cur = null;
      try { ch.overrideOverlay({ id: c.id, extendData: c.snap.ed, points: c.snap.pts, __replace: true }); st.tfsById = st.tfsById || {}; if (c.snap.tfs.length) st.tfsById[c.id] = c.snap.tfs; else delete st.tfsById[c.id]; ch.overrideOverlay({ id: c.id, visible: c.snap.vis && !st.hidden }); } catch (e) { /* ya no existe */ }
      if (!silent) { DLG.classList.remove("tvdlg"); X.closeModal(); }
      if (st.sel === c.id) render();
    }
    HK.drawSettings = (id, tab) => openSettings(id || st.sel, tab);

    /* doble clic en el dibujo elegido: su configuración */
    const chartBox = el.querySelector(".gx-chart");
    /* ---------- «+ Añadir texto», como TradingView ----------
       Solo con el dibujo elegido (una línea o una caja sin texto): al pasar el ratón por la zona donde iría el texto
       (encima de la mitad de la línea o en el centro de la caja) sale, discreto, «+ Añadir texto» con el color del dibujo.
       Al pulsarlo se escribe ahí mismo, girado con la línea; Intro o clic fuera lo guarda y Esc lo deja como estaba. */
    const AT_LINES = Object.keys(TREND).concat(X.LINE_TEXT), AT_BOX = ["tkRect", "tkCircle"];
    const canHover = !!(window.matchMedia && matchMedia("(hover: hover)").matches);
    const atHost = (F && F.parentNode) || chartBox;
    const HINT = document.createElement("button"); HINT.type = "button"; HINT.className = "tvat"; HINT.hidden = true; HINT.dataset.menu = "tvb";
    HINT.textContent = "+ Añadir texto";
    if (atHost && chartBox) atHost.appendChild(HINT);
    let atA = null, atEd = null;
    const atOff = () => { const a = chartBox.getBoundingClientRect(), b = atHost.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top }; };
    const atAnchor = (o, m) => {
      const pts = ch.convertToPixel(o.points.map(q => ({ timestamp: q.timestamp, value: q.value })), { paneId: "candle_pane" }), n = o.name;
      if (!pts || !pts[0]) return null;
      if (AT_BOX.includes(n)) return n === "tkCircle" || !pts[1] ? { x: pts[0].x, y: pts[0].y, ang: 0, box: true } : { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2, ang: 0, box: true };
      if (/^horizontal|^priceLine$/.test(n)) return { x: m ? m.x : pts[0].x, y: pts[0].y, ang: 0 };
      if (n === "verticalStraightLine") return { x: pts[0].x, y: m ? m.y : pts[0].y, ang: -Math.PI / 2 };
      if (!pts[1]) return { x: pts[0].x, y: pts[0].y, ang: 0 };
      let ang = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x); if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
      return { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2, ang };
    };
    const atHide = () => { if (!HINT.hidden) HINT.hidden = true; atA = null; };
    const atCand = () => {
      if (atEd || !st.sel || st.dragging) return null;
      if (st.tool && st.tool !== st.baseCur && !/^cursor/.test(st.tool)) return null;
      const o = X.getOv(st.sel);
      return o && o.groupId === "draw" && !o.lock && !(o.extendData && o.extendData.text) && (AT_LINES.includes(o.name) || AT_BOX.includes(o.name)) && bigEnough(o) ? o : null;
    };
    /* como en TradingView: en un dibujo pequeño no sale «+ Añadir texto» (taparía el dibujo y no dejaría moverlo ni estirarlo);
       el texto se le pone con doble clic (su configuración) o desde la barra */
    const bigEnough = o => {
      if (/^horizontal|^priceLine$|^verticalStraightLine$/.test(o.name)) return true;
      const px = ch.convertToPixel(o.points.slice(0, 2).map(q => ({ timestamp: q.timestamp, value: q.value })), { paneId: "candle_pane" });
      if (!px || !px[0] || !px[1]) return o.name === "tkCircle";
      const w = Math.abs(px[1].x - px[0].x), h = Math.abs(px[1].y - px[0].y);
      if (o.name === "tkCircle") return Math.hypot(w, h) >= 45;
      return AT_BOX.includes(o.name) ? w >= 110 && h >= 46 : Math.hypot(w, h) >= 130;
    };
    const place = (el2, a) => { const d = atOff(); el2.style.left = (d.x + a.x) + "px"; el2.style.top = (d.y + a.y) + "px"; el2.style.transform = a.box ? "translate(-50%, -50%)" : `rotate(${a.ang}rad) translate(-50%, calc(-100% - 3px))`; };
    if (canHover && atHost && chartBox) atHost.addEventListener("mousemove", e => {
      if (e.buttons) { atHide(); return; }
      const o = atCand(); if (!o) { atHide(); return; }
      const cr = chartBox.getBoundingClientRect(), m = { x: e.clientX - cr.left, y: e.clientY - cr.top };
      const a = atAnchor(o, m); if (!a) { atHide(); return; }
      const dx = m.x - a.x, dy = m.y - a.y, u = dx * Math.cos(a.ang) + dy * Math.sin(a.ang), w = -dx * Math.sin(a.ang) + dy * Math.cos(a.ang);
      const inZone = a.box ? Math.abs(dx) <= 75 && Math.abs(dy) <= 22 : Math.abs(u) <= 75 && w >= -30 && w <= 10; // donde iría el texto
      if (!inZone) { atHide(); return; }
      const s = D.sty(o); atA = { id: o.id, a };
      HINT.style.color = s.tcolor || s.color; HINT.style.fontSize = Math.max(11, Math.min(16, s.size || 13)) + "px"; HINT.classList.toggle("box", !!a.box); place(HINT, a); HINT.hidden = false;
    });
    if (atHost) atHost.addEventListener("mouseleave", atHide);
    /* «+ Añadir texto» no se queda con el ratón: pulsar y arrastrar encima mueve el dibujo como siempre;
       solo un clic quieto encima de él abre la escritura */
    const inHint = e => { if (HINT.hidden) return false; const r = HINT.getBoundingClientRect(); return e.clientX >= r.left - 3 && e.clientX <= r.right + 3 && e.clientY >= r.top - 3 && e.clientY <= r.bottom + 3; };
    let atHit = null;
    if (chartBox) {
      chartBox.addEventListener("pointerdown", e => { let hi = null; try { hi = ch.getChartStore().getHoverOverlayInfo(); } catch (x) { /* nada */ } atHit = e.button === 0 && atA && inHint(e) && !onHandle(hi) ? { id: atA.id, a: atA.a, x: e.clientX, y: e.clientY, t: performance.now() } : null; atHide(); }, true);
      chartBox.addEventListener("pointerup", e => { const h = atHit; atHit = null; if (!h || atEd) return; if (Math.hypot(e.clientX - h.x, e.clientY - h.y) > 5 || performance.now() - h.t > 700) return; setTimeout(() => { if (X.getOv(h.id) && !atEd) txEdit(h.id, { at: h.a }); }, 0); }, true);
    }
    /* ---------- el cursor dice qué vas a hacer, como en TradingView ----------
       Encima de un asa: flechas de estirar (a lo ancho, a lo alto o en diagonal; o en cruz si el punto va libre).
       Encima del dibujo: la mano; al arrastrarlo, la mano cerrada. Encima de «+ Añadir texto», el de escribir.
       Se pinta con un atributo en .gx-chart (y !important en el CSS) porque la librería pone el suyo en cada movimiento. */
    const BOXY = ["tkRect", "tkEllipse", "tkCircle", "tkGannBox", "tkGannSquare", "tkGannSq", "tkVPFixed", "tkTable", "tkPriceRange", "tkDateRange", "tkMeasure"];
    const curFor = info => {
      const o = info && info.overlay; if (!o || o.groupId !== "draw" || o.lock || o.visible === false || (o.isDrawing && o.isDrawing())) return "";
      const n = o.name, k = (info.figure && info.figure.key) || "", sm = /^side([TB]?)([LR]?)$/.exec(k);
      if (sm) return sm[1] && sm[2] ? ((sm[1] === "T") === (sm[2] === "L") ? "nwse-resize" : "nesw-resize") : sm[1] ? "ns-resize" : "ew-resize";
      if (info.figureType === "point") {
        const i = info.figureIndex;
        if (/^horizontal|^priceLine$/.test(n)) return "ns-resize";
        if (n === "verticalStraightLine") return "ew-resize";
        if (n === "tkPos") return i === 0 ? "move" : i === 3 ? "ew-resize" : "ns-resize";
        if (BOXY.includes(n) && o.points.length >= 2 && i < 2) { const px = ch.convertToPixel(o.points.slice(0, 2).map(q => ({ timestamp: q.timestamp, value: q.value })), { paneId: "candle_pane" }); const a = px && px[i], b = px && px[1 - i]; if (a && b) return (a.x - b.x) * (a.y - b.y) >= 0 ? "nwse-resize" : "nesw-resize"; }
        return "move";
      }
      return "pointer";
    };
    const onHandle = info => !!(info && info.overlay && (info.figureType === "point" || /^side/.test((info.figure && info.figure.key) || "")));
    const drawingTool = () => st.tool && st.tool !== st.baseCur && !/^cursor/.test(st.tool);
    const setCur = c => { if (!chartBox) return; if (c) { if (chartBox.dataset.tkcur !== c) { chartBox.dataset.tkcur = c; chartBox.style.setProperty("--tkcur", c); } } else if (chartBox.dataset.tkcur) { delete chartBox.dataset.tkcur; chartBox.style.removeProperty("--tkcur"); } };
    let curDown = null;
    if (chartBox) {
      chartBox.addEventListener("mousemove", e => {
        if (curDown) return; // mientras arrastras, se queda el que había al pulsar
        if (drawingTool() || st.tool === "eraser") { setCur(""); return; }
        let info = null; try { info = ch.getChartStore().getHoverOverlayInfo(); } catch (x) { /* nada */ }
        if (!onHandle(info) && inHint(e)) { setCur("text"); return; } // las asas mandan sobre «+ Añadir texto»
        setCur(curFor(info));
      });
      chartBox.addEventListener("pointerdown", e => { if (e.button !== 0 || drawingTool()) return; const c = chartBox.dataset.tkcur || ""; curDown = c || "none"; if (c === "pointer") setCur("grabbing"); });
      const up = () => { if (!document.body.contains(chartBox)) { window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); return; } if (!curDown) return; curDown = null; setTimeout(() => { let info = null; try { info = ch.getChartStore().getHoverOverlayInfo(); } catch (x) { /* nada */ } setCur(drawingTool() ? "" : curFor(info)); }, 0); };
      window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
      chartBox.addEventListener("mouseleave", () => { if (!curDown) setCur(""); });
    }
    /* ---------- escribir el texto de un dibujo ahí mismo, como en TradingView ----------
       Sale un cuadro de escritura justo donde va el texto, con su letra, tamaño, color y giro:
       - al pulsar «+ Añadir texto»;
       - al pulsar encima del texto de un dibujo que ya está elegido;
       - al colocar un texto, una nota, una leyenda, un comentario o una señal.
       Intro hace una línea nueva; clic fuera, Esc o Ctrl+Intro lo terminan. El dibujo se va actualizando mientras se
       escribe (su fondo y su tamaño), y su texto lo enseña el cuadro (grafico.js no lo pinta: D.TXE). */
    const TX_EDIT = AT_LINES.concat(AT_BOX, ["tkText", "tkCallout", "tkPriceLabel", "tkNote", "tkPriceNote", "tkSignpost", "tkComment", "tkFlag", "tkArrowUp", "tkArrowDown", "tkPin"]);
    const TX_NEED = ["tkText", "tkNote", "tkCallout", "tkComment", "tkSignpost"]; // sin texto no tienen sentido: si se borra todo, se queda el de antes
    let MC2 = null;
    const twd = (t, font) => { MC2 = MC2 || document.createElement("canvas").getContext("2d"); MC2.font = font; return MC2.measureText(t).width; };
    const inRec = (r, x, y) => {
      const pad = 4;
      if (r.kind === "box") return x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
      const dx = x - r.x, dy = y - r.y, c = Math.cos(r.ang), sn = Math.sin(r.ang), u = dx * c + dy * sn, v = -dx * sn + dy * c;
      const u0 = r.align === "left" ? 0 : r.align === "right" ? -r.w : -r.w / 2, H = r.size + (r.n - 1) * r.lh, v0 = r.bl === "bottom" ? r.dy - H : r.bl === "top" ? r.dy : r.dy - H / 2;
      return u >= u0 - pad && u <= u0 + r.w + pad && v >= v0 - pad && v <= v0 + H + pad;
    };
    function txEdit(id, opt) {
      opt = opt || {}; const o = X.getOv(id); if (!o || atEd) return; atHide();
      const orig = (o.extendData || {}).text || "", s = D.sty(o), a = opt.at || null;
      const ta = document.createElement("textarea");
      ta.className = "tvat-in"; ta.maxLength = 500; ta.rows = 1; ta.spellcheck = false; ta.wrap = "off"; ta.placeholder = "Escribe…"; ta.setAttribute("aria-label", "Texto del dibujo"); ta.dataset.menu = "tvb";
      ta.value = orig; ta.style.opacity = "0";
      let last = "";
      /* mientras se escribe, un texto vacío es un espacio sin ancho: así el dibujo ya sabe dónde va el texto */
      const ZW = "\u200b", setText = t => { const o2 = X.getOv(id); if (o2) ch.overrideOverlay({ id, extendData: Object.assign({}, o2.extendData || {}, { text: t }) }); };
      const layout = () => {
        const r = D.TXR.get(id) || null, isLine = !!(r ? r.kind === "rot" : a && !a.box);
        const size = r ? r.size : (s.size || (isLine ? 13 : 14)), weight = r ? String(r.weight) : s.bold ? "700" : "500", fam = r ? r.family : "Inter, system-ui, sans-serif", lh = r ? r.lh : D.lineH(size);
        const font = `${s.italic && !/italic/.test(weight) ? "italic " : ""}${weight} ${size}px ${fam}`;
        const lines = (ta.value || ta.placeholder).split("\n"), W = Math.ceil(Math.max(8, ...lines.map(l => twd(l, font)))) + 3, H = lines.length * lh, half = (lh - size) / 2;
        let x, y, ang = 0, tx, ty, al;
        if (r && r.kind === "box") {
          const inner = r.w - r.pl - r.pr; al = r.al === "center" ? "center" : r.al === "right" || r.al === "end" ? "right" : "left";
          x = r.x + r.pl + (al === "center" ? inner / 2 : al === "right" ? inner : 0); y = r.y + r.pt; tx = al === "center" ? -W / 2 : al === "right" ? -W : 0; ty = -half;
        } else if (r) {
          al = r.align; x = r.x; y = r.y; ang = r.ang; tx = al === "left" ? 0 : al === "right" ? -W : -W / 2;
          ty = r.bl === "bottom" ? r.dy + half - H : r.bl === "top" ? r.dy - half : r.dy - H / 2;
        } else if (a) {
          al = "center"; x = a.x; y = a.y; ang = a.ang || 0; tx = -W / 2; ty = a.box ? -H / 2 : -4 + half - H;
        } else return;
        const off = atOff(), tf = `rotate(${ang}rad) translate(${tx}px, ${ty}px)`, sig = [x, y, tf, W, H, font, al].join("|");
        if (sig === last) return; last = sig;
        ta.style.font = font; ta.style.lineHeight = lh + "px"; ta.style.textAlign = al; ta.style.width = W + "px"; ta.style.height = H + "px";
        ta.style.left = (off.x + x) + "px"; ta.style.top = (off.y + y) + "px"; ta.style.transform = tf;
        const col = (r && r.color) || s.tcolor || s.color; ta.style.color = col; ta.style.caretColor = col; ta.style.opacity = "";
      };
      let done = false;
      const fin = () => {
        if (done) return; done = true; D.TXE.id = null;
        let t = ta.value.replace(/\u200b/g, "").replace(/[ \t]+$/gm, "").replace(/^\n+|\n+$/g, "");
        if (!t.trim()) t = TX_NEED.includes(o.name) ? orig : "";
        ta.remove(); atEd = null; setText(t);
        if (t !== orig) X.save();
        el.querySelectorAll('[data-f="text"]').forEach(x => { if (x !== ta) x.value = t; });
      };
      ta.addEventListener("input", () => { setText(ta.value || ZW); layout(); });
      ta.addEventListener("keydown", e => {
        e.stopPropagation();
        if (e.key === "Escape" || (e.key === "Enter" && (e.ctrlKey || e.metaKey))) { e.preventDefault(); ta.blur(); }
      });
      ta.addEventListener("keyup", e => e.stopPropagation());
      ta.addEventListener("pointerdown", e => e.stopPropagation());
      ta.addEventListener("wheel", e => e.stopPropagation(), { passive: true });
      ta.addEventListener("blur", fin);
      D.TXR.delete(id); D.TXE.id = id; setText(orig || ZW); // se repinta sin su texto: lo enseña el cuadro
      atHost.appendChild(ta); atEd = ta; layout();
      const follow = () => { if (atEd !== ta) return; layout(); requestAnimationFrame(follow); }; requestAnimationFrame(follow);
      setTimeout(() => { if (atEd !== ta) return; ta.focus(); if (opt.all) ta.select(); else ta.setSelectionRange(ta.value.length, ta.value.length); }, 0);
    }
    HK.textEdit = (id, opt) => txEdit(id, opt);
    /* pulsar encima del texto del dibujo elegido: se escribe ahí mismo (con doble clic se abre su configuración) */
    let pdn = null, txT = 0;
    if (chartBox) {
      chartBox.addEventListener("pointerdown", e => { pdn = e.button === 0 && !atEd ? { x: e.clientX, y: e.clientY, t: performance.now(), sel: st.sel } : null; }, true);
      chartBox.addEventListener("pointerup", e => {
        const p = pdn; pdn = null; if (!p || atEd || !p.sel) return;
        if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > (e.pointerType === "touch" ? 12 : 5) || performance.now() - p.t > 700) return;
        if (st.tool && st.tool !== st.baseCur && !/^cursor/.test(st.tool)) return;
        const o = X.getOv(p.sel); if (!o || o.lock || o.groupId !== "draw" || o.visible === false || !TX_EDIT.includes(o.name)) return;
        const r = D.TXR.get(o.id), cr = chartBox.getBoundingClientRect(); if (!r || !inRec(r, e.clientX - cr.left, e.clientY - cr.top)) return;
        clearTimeout(txT); txT = setTimeout(() => { if (X.getOv(o.id) && !atEd) txEdit(o.id); }, 260);
      }, true);
      chartBox.addEventListener("dblclick", () => clearTimeout(txT), true);
    }

    if (chartBox) chartBox.addEventListener("dblclick", () => { if (st.sel && !st.dragging && X.getOv(st.sel) && !(st.tool && st.tool !== st.baseCur && !/^cursor/.test(st.tool))) setTimeout(() => { if (st.sel) openSettings(st.sel); }, 0); });
  };
  window.TkChartExt2 = (window.TkChartExt2 || []).concat([ext]);
  window.TkDrawSettings = ext; // la usa también la hoja en blanco (hoja-dib.js)
})();
