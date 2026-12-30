/* Tickora · gráfico, parte 6: cómo se dibujan las herramientas, con los ajustes de TradingView (función; aspecto de Tickora).
   - Niveles configurables (casilla, valor y color) en Fibonacci, tridentes, Gann y abanicos, con fondo entre niveles,
     un solo color, etiquetas y ampliar.
   - Canales (paralelo, plano superior/inferior, desconectado y regresión) con línea media, fondo y ampliar.
   - Líneas horizontal, vertical y cruz con su etiqueta de precio o de tiempo. Rectángulo con ampliar y línea media.
   Las opciones viven en extendData; los dibujos antiguos se ven con los valores por defecto.
   window.TkDraw6 = { LDEF, LDEF2, LV } lo usa grafico5.js para la ventana de configuración. */
(function () {
  "use strict";
  if (!window.TkChart || !window.klinecharts) return;
  const KC = window.klinecharts, U = TkChart.U, D = U.D;
  if (!D) return;
  const nf = (v, d) => (v == null || !isFinite(v)) ? "—" : Number(v).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });
  const fv = v => String(+(+v).toFixed(3)).replace(".", ",");
  const C10 = ["#8a93a8", "#d6336c", "#d9822b", "#2f8f67", "#0e9aa7", "#4c6ef5", "#7b4fd6", "#e0a33a", "#c2412f", "#0e9aa7", "#2f8f67", "#4c6ef5", "#d6336c", "#7b4fd6", "#8a93a8", "#e0a33a"];
  const mk = (vals, onN) => () => vals.map((v, i) => [v, (Array.isArray(onN) ? onN.includes(v) : i < onN) ? 1 : 0, C10[i % C10.length]]);
  const FIBV = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618, 3.618, 4.236, 1.272, 1.414, 2, 2.272, 2.414, 3, 3.272, 3.414, 4, 4.272, 4.414, 4.618, 4.764];
  /* niveles por defecto de cada herramienta (como TradingView) */
  const LDEF = {
    tkFibExt: mk(FIBV, 11),
    tkFibChannel: mk(FIBV, 11),
    tkFibTime: mk([0, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377], 11),
    tkFibTrendTime: mk([0, 0.382, 0.5, 0.618, 1, 1.382, 1.618, 2, 2.382, 2.618, 3, 3.618, 4.236], 9),
    tkFibFan: mk([0, 0.25, 0.382, 0.5, 0.618, 0.75, 1], 7),
    tkFibCircles: mk([0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618, 3.618, 4.236], 6),
    tkFibArcs: mk([0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618, 2.618, 3.618, 4.236], 6),
    tkFibWedge: mk([0.236, 0.382, 0.5, 0.618, 0.786, 1], 6),
    tkPitchfan: mk([0.25, 0.382, 0.5, 0.618, 0.75, 1, 1.5, 1.75, 2], [0.5, 1]),
    tkPitchfork: mk([0.25, 0.382, 0.5, 0.618, 0.75, 1, 1.5, 1.75, 2], [0.5, 1]),
    tkGannBox: mk([0, 0.25, 0.382, 0.5, 0.618, 0.75, 1], 7),
    tkGannFan: () => [["1/8", 1, "#8a93a8"], ["1/4", 1, "#d9822b"], ["1/3", 1, "#2f8f67"], ["1/2", 1, "#0e9aa7"], ["1/1", 1, "#4c6ef5"], ["2/1", 1, "#0e9aa7"], ["3/1", 1, "#2f8f67"], ["4/1", 1, "#d9822b"], ["8/1", 1, "#8a93a8"]]
  };
  ["tkSchiff", "tkSchiffMod", "tkInsidePf"].forEach(k => { LDEF[k] = LDEF.tkPitchfork; });
  /* segunda lista (tiempo) en el abanico de Fibonacci y la cuadrícula de Gann */
  const LDEF2 = { tkFibFan: LDEF.tkFibFan, tkGannBox: LDEF.tkGannBox };
  const ratioOf = v => { if (typeof v === "number") return v; const m = /^(\d+(?:[.,]\d+)?)\s*[/x×:]\s*(\d+(?:[.,]\d+)?)$/.exec(String(v)); return m ? +m[1].replace(",", ".") / +m[2].replace(",", ".") : parseFloat(String(v).replace(",", ".")); };
  function LV(ed, name, key) {
    key = key || "lv"; const def = (key === "lv2" ? LDEF2 : LDEF)[name] || (() => []);
    const lv = Array.isArray(ed[key]) && ed[key].length ? ed[key] : def();
    const s = D.sty({ extendData: ed });
    return lv.filter(x => x[1]).map(x => ({ raw: x[0], v: ratioOf(x[0]), col: ed.one ? (ed.oneC || s.color) : x[2] })).filter(x => isFinite(x.v)).sort((a, b) => a.v - b.v);
  }
  /* piezas */
  const LS = (col, w, d) => ({ color: col, size: w || 1, style: (d || "solid") === "solid" ? "solid" : "dashed", dashedValue: d === "dotted" ? [2, 3] : [6, 4] });
  const LINE = (pts, st, ig) => ({ type: "line", ignoreEvent: !!ig, attrs: { coordinates: pts }, styles: st });
  const POLYF = (pts, col) => ({ type: "polygon", ignoreEvent: true, attrs: { coordinates: pts }, styles: { style: "fill", color: col } });
  const TXT = (x, y, t, col, fs, al, bl, bg) => ({ type: "text", ignoreEvent: true, attrs: { x, y, text: t, align: al || "left", baseline: bl || "middle" }, styles: { color: col, size: fs || 11, family: "Inter, system-ui, sans-serif", weight: 500, backgroundColor: bg || "transparent", borderSize: 0, borderColor: "transparent", paddingLeft: 3, paddingRight: 3, paddingTop: 1, paddingBottom: 1, borderRadius: 3 } });
  const far = (a, b, bd) => { const dx = b.x - a.x, dy = b.y - a.y; if (!dx && !dy) return b; const k = (bd.width + bd.height) * 3 / Math.hypot(dx, dy); return { x: a.x + dx * k, y: a.y + dy * k }; };
  const bgA = ed => (ed.bgOp == null ? 15 : ed.bgOp) / 100;
  const lvSt = (ed, col) => LS(col, ed.lvW || 1, ed.lvD || "solid");
  const trSt = ed => LS(ed.trC || D.alpha("#8a93a8", .9), ed.trW || 1, ed.trD || "dashed");
  const fs = ed => ed.fs || 11;
  const lvLabel = (ed, x, p) => { const a = ed.lvOn !== false ? (ed.lvMode === "p" ? nf(x.v * 100, 1) + " %" : (typeof x.raw === "string" ? x.raw.replace("/", "×") : fv(x.v))) : ""; const b = ed.prc && p != null ? D.fmtP(p) : ""; return a && b ? `${a} (${b})` : a || b; };
  const cardBg = () => { try { return U.pal().card; } catch (e) { return "#111214"; } };
  const ext2 = (a, b, ed, bd) => { // ampliar un segmento según extL / extR (izquierda y derecha en pantalla)
    let p = a, q = b; const L = a.x <= b.x;
    if (ed.extL) { if (L) p = far(b, a, bd); else q = far(a, b, bd); }
    if (ed.extR) { if (L) q = far(a, b, bd); else p = far(b, a, bd); }
    return [p, q];
  };
  function reg(name, totalStep, fn, extra) {
    try { KC.registerOverlay(Object.assign({ name, totalStep, needDefaultPointFigure: true, needDefaultXAxisFigure: true, needDefaultYAxisFigure: true, createPointFigures: p0 => { try { const p = D.fixC ? D.fixC(p0) : p0, f = fn(p) || []; return D.postFig ? D.postFig(p, f) : f; } catch (e) { return []; } } }, extra || {})); } catch (e) { /* se queda el de antes */ }
  }
  const E = o => o.extendData || {};

  /* ---------- Fibonacci ---------- */
  reg("tkFibExt", 4, ({ coordinates: c, overlay: o, bounding: b, yAxis }) => {
    const ed = E(o), p = o.points || [], f = []; if (c.length < 2) return [];
    if (ed.trOn !== false) f.push(LINE(c.slice(0, 3), trSt(ed)));
    if (c.length < 3 || !p[2] || p[2].value == null) return f;
    const A = p[0].value, B = p[1].value, C = p[2].value, price = v => C + (B - A) * v;
    const y = v => { try { const q = yAxis.convertToPixel(price(v)); if (isFinite(q)) return q; } catch (e) { /* sin eje */ } return c[2].y + (c[1].y - c[0].y) * v; };
    let x0 = Math.min(c[1].x, c[2].x), x1 = Math.max(c[1].x, c[2].x); if (x1 - x0 < 60) x1 = x0 + 60;
    if (ed.ext === "left" || ed.ext === "both") x0 = 0; if (ed.ext === "right" || ed.ext === "both") x1 = b.width;
    const L = LV(ed, "tkFibExt").map(x => Object.assign(x, { y: y(x.v), p: price(x.v) }));
    if (ed.bgOn !== false) for (let i = 0; i < L.length - 1; i++) f.push(POLYF([{ x: x0, y: L[i].y }, { x: x1, y: L[i].y }, { x: x1, y: L[i + 1].y }, { x: x0, y: L[i + 1].y }], D.alpha(L[i + 1].col, bgA(ed))));
    const H = ed.labH || "left", V = ed.labV || "middle";
    L.forEach(x => { f.push(LINE([{ x: x0, y: x.y }, { x: x1, y: x.y }], lvSt(ed, x.col))); const t = lvLabel(Object.assign({ prc: ed.prc !== false }, ed), x, x.p); if (t) f.push(TXT(H === "left" ? x0 - 5 : H === "right" ? x1 + 5 : (x0 + x1) / 2, x.y, t, x.col, fs(ed), H === "left" ? "right" : H === "right" ? "left" : "center", V === "top" ? "bottom" : V === "bottom" ? "top" : "middle")); });
    return f;
  });
  reg("tkFibChannel", 4, ({ coordinates: c, overlay: o, bounding: b }) => {
    const ed = E(o), f = []; if (c.length < 2) return [];
    if (c.length < 3) return [LINE([c[0], c[1]], lvSt(ed, D.sty(o).color))];
    const dx = c[1].x - c[0].x, dy = c[1].y - c[0].y, off = c[2].y - (c[0].y + (dx ? dy * (c[2].x - c[0].x) / dx : 0));
    const L = LV(ed, "tkFibChannel").map(x => { const a = { x: c[0].x, y: c[0].y + off * x.v }, z = { x: c[1].x, y: c[1].y + off * x.v }, e = ext2(a, z, ed, b); return Object.assign(x, { a, z, e }); });
    if (ed.bgOn !== false) for (let i = 0; i < L.length - 1; i++) f.push(POLYF([L[i].e[0], L[i].e[1], L[i + 1].e[1], L[i + 1].e[0]], D.alpha(L[i + 1].col, bgA(ed))));
    L.forEach(x => { f.push(LINE(x.e, lvSt(ed, x.col), x.v !== 0)); const t = lvLabel(ed, x); if (t) f.push(TXT(Math.min(x.a.x, x.z.x) - 5, x.a.x <= x.z.x ? x.a.y : x.z.y, t, x.col, fs(ed), "right")); });
    return f;
  });
  const vLines = (L, ed, bd, xOf, f) => {
    const xs = L.map(x => Object.assign(x, { x: xOf(x.v) }));
    if (ed.bgOn) for (let i = 0; i < xs.length - 1; i++) f.push(POLYF([{ x: xs[i].x, y: 0 }, { x: xs[i + 1].x, y: 0 }, { x: xs[i + 1].x, y: bd.height }, { x: xs[i].x, y: bd.height }], D.alpha(xs[i + 1].col, bgA(ed))));
    xs.forEach(x => { if (x.x < -5 || x.x > bd.width + 5) return; f.push(LINE([{ x: x.x, y: 0 }, { x: x.x, y: bd.height }], lvSt(ed, x.col), true)); const t = lvLabel(ed, x); if (t) f.push(TXT(x.x + 3, ed.labV === "top" ? 10 : bd.height - 10, t, x.col, fs(ed))); });
  };
  reg("tkFibTime", 3, ({ coordinates: c, overlay: o, bounding: bd }) => {
    const ed = E(o), f = []; if (c.length < 2) return [];
    if (ed.trOn !== false) f.push(LINE([c[0], c[1]], trSt(ed)));
    const dx = c[1].x - c[0].x; if (Math.abs(dx) < 2) return f;
    vLines(LV(ed, "tkFibTime"), ed, bd, v => c[0].x + dx * v, f); return f;
  });
  reg("tkFibTrendTime", 4, ({ coordinates: c, overlay: o, bounding: bd }) => {
    const ed = E(o), f = []; if (c.length < 2) return [];
    if (ed.trOn !== false) f.push(LINE(c.slice(0, 3), trSt(ed)));
    if (c.length < 3) return f; const dx = c[1].x - c[0].x;
    vLines(LV(ed, "tkFibTrendTime"), Object.assign({ bgOn: ed.bgOn !== false }, ed, { bgOn: ed.bgOn !== false }), bd, v => c[2].x + dx * v, f); return f;
  });
  reg("tkFibFan", 3, ({ coordinates: c, overlay: o, bounding: bd }) => {
    const ed = E(o), f = []; if (c.length < 2) return [];
    const dx = c[1].x - c[0].x, dy = c[1].y - c[0].y, rev = !!ed.rev;
    const P = LV(ed, "tkFibFan").map(x => Object.assign(x, { q: rev ? { x: c[0].x + dx * x.v, y: c[1].y } : { x: c[1].x, y: c[0].y + dy * x.v } }));
    const T = LV(ed, "tkFibFan", "lv2").map(x => Object.assign(x, { q: rev ? { x: c[1].x, y: c[0].y + dy * x.v } : { x: c[0].x + dx * x.v, y: c[1].y } }));
    if (ed.bgOn !== false) for (let i = 0; i < P.length - 1; i++) f.push(POLYF([c[0], far(c[0], P[i].q, bd), far(c[0], P[i + 1].q, bd)], D.alpha(P[i + 1].col, bgA(ed))));
    if (ed.grid !== false) { P.forEach(x => f.push(LINE([{ x: c[0].x, y: c[0].y + dy * x.v }, { x: c[1].x, y: c[0].y + dy * x.v }], LS(D.alpha(x.col, .45), 1, "solid"), true))); T.forEach(x => f.push(LINE([{ x: c[0].x + dx * x.v, y: c[0].y }, { x: c[0].x + dx * x.v, y: c[1].y }], LS(D.alpha(x.col, .45), 1, "solid"), true))); }
    P.forEach(x => { if (x.q.x === c[0].x && x.q.y === c[0].y) return; f.push(LINE([c[0], far(c[0], x.q, bd)], lvSt(ed, x.col))); const t = lvLabel(ed, x); if (t) f.push(TXT(c[1].x + (dx >= 0 ? 4 : -4), c[0].y + dy * x.v, t, x.col, fs(ed), dx >= 0 ? "left" : "right")); });
    T.forEach(x => { if (x.v === 0 || x.v === 1) return; f.push(LINE([c[0], far(c[0], x.q, bd)], lvSt(ed, D.alpha(x.col, .8)), true)); const t = lvLabel(ed, x); if (t) f.push(TXT(c[0].x + dx * x.v, c[1].y + (dy >= 0 ? 10 : -10), t, x.col, fs(ed), "center")); });
    return f;
  });
  const ring = (cx, cy, r1, r2, col, a0, a1) => { const pts = [], n = 48, s = a0 == null ? 0 : a0, e = a1 == null ? Math.PI * 2 : a1; for (let i = 0; i <= n; i++) { const t = s + (e - s) * i / n; pts.push({ x: cx + r2 * Math.cos(t), y: cy + r2 * Math.sin(t) }); } for (let i = n; i >= 0; i--) { const t = s + (e - s) * i / n; pts.push({ x: cx + r1 * Math.cos(t), y: cy + r1 * Math.sin(t) }); } return POLYF(pts, col); };
  reg("tkFibCircles", 3, ({ coordinates: c, overlay: o }) => {
    const ed = E(o), f = []; if (c.length < 2) return [];
    const cx = (c[0].x + c[1].x) / 2, cy = (c[0].y + c[1].y) / 2, r = Math.hypot(c[1].x - c[0].x, c[1].y - c[0].y) / 2;
    if (ed.trOn !== false) f.push(LINE([c[0], c[1]], trSt(ed)));
    const L = LV(ed, "tkFibCircles");
    if (ed.bgOn !== false) L.forEach((x, i) => f.push(ring(cx, cy, i ? r * L[i - 1].v : 0, r * x.v, D.alpha(x.col, bgA(ed)))));
    L.forEach(x => { f.push({ type: "circle", ignoreEvent: true, attrs: { x: cx, y: cy, r: r * x.v }, styles: { style: "stroke", borderColor: x.col, borderSize: ed.lvW || 1, borderStyle: (ed.lvD || "solid") === "solid" ? "solid" : "dashed", borderDashedValue: [5, 4] } }); const t = lvLabel(ed, x); if (t) f.push(TXT(cx, cy - r * x.v - 2, t, x.col, fs(ed), "center", "bottom")); });
    return f;
  });
  reg("tkFibArcs", 3, ({ coordinates: c, overlay: o }) => {
    const ed = E(o), f = []; if (c.length < 2) return [];
    const r = Math.hypot(c[1].x - c[0].x, c[1].y - c[0].y), up = c[0].y > c[1].y;
    const a0 = ed.full ? 0 : (up ? 0 : Math.PI), a1 = ed.full ? Math.PI * 2 : (up ? Math.PI : Math.PI * 2);
    if (ed.trOn !== false) f.push(LINE([c[0], c[1]], trSt(ed)));
    const L = LV(ed, "tkFibArcs");
    if (ed.bgOn !== false) L.forEach((x, i) => f.push(ring(c[1].x, c[1].y, i ? r * L[i - 1].v : 0, r * x.v, D.alpha(x.col, bgA(ed)), a0, a1)));
    L.forEach(x => { f.push({ type: "arc", ignoreEvent: true, attrs: { x: c[1].x, y: c[1].y, r: r * x.v, startAngle: a0, endAngle: a1 }, styles: { color: x.col, size: ed.lvW || 1 } }); const t = lvLabel(ed, x); if (t) f.push(TXT(c[1].x + 3, c[1].y + (up ? r * x.v : -r * x.v), t, x.col, fs(ed))); });
    return f;
  });
  reg("tkFibWedge", 4, ({ coordinates: c, overlay: o }) => {
    const ed = E(o), f = []; if (c.length < 2) return [];
    const st = D.lineSt(D.sty(o)); f.push(LINE([c[0], c[1]], st)); if (c.length < 3) return f; f.push(LINE([c[0], c[2]], st));
    const r = Math.hypot(c[1].x - c[0].x, c[1].y - c[0].y); let a1 = Math.atan2(c[1].y - c[0].y, c[1].x - c[0].x), a2 = Math.atan2(c[2].y - c[0].y, c[2].x - c[0].x);
    if (a2 < a1) { const t = a1; a1 = a2; a2 = t; } if (a2 - a1 > Math.PI) { const t = a1; a1 = a2; a2 = t + Math.PI * 2; }
    const L = LV(ed, "tkFibWedge");
    if (ed.bgOn !== false) L.forEach((x, i) => f.push(ring(c[0].x, c[0].y, i ? r * L[i - 1].v : 0, r * x.v, D.alpha(x.col, bgA(ed)), a1, a2)));
    L.forEach(x => { f.push({ type: "arc", ignoreEvent: true, attrs: { x: c[0].x, y: c[0].y, r: r * x.v, startAngle: a1, endAngle: a2 }, styles: { color: x.col, size: ed.lvW || 1 } }); const t = lvLabel(ed, x); if (t) f.push(TXT(c[0].x + r * x.v * Math.cos(a1), c[0].y + r * x.v * Math.sin(a1), t, x.col, fs(ed), "left", "bottom")); });
    return f;
  });

  /* ---------- tridentes y abanico ---------- */
  function forkFig(name, kind0) {
    return ({ coordinates: c, overlay: o, bounding: bd }) => {
      const ed = E(o), s = D.sty(o), f = []; if (c.length < 2) return [];
      f.push(LINE([c[0], c[1]], LS(s.color, 1, "dashed"), true)); if (c.length < 3) return f;
      const kind = ed.kind || kind0, m = { x: (c[1].x + c[2].x) / 2, y: (c[1].y + c[2].y) / 2 };
      let origin = c[0];
      if (kind === "schiff") origin = { x: c[0].x, y: (c[0].y + c[1].y) / 2 };
      if (kind === "mschiff") origin = { x: (c[0].x + c[1].x) / 2, y: (c[0].y + c[1].y) / 2 };
      const dir = { x: m.x - origin.x, y: m.y - origin.y };
      const at = (k, side) => { const h = side > 0 ? c[2] : c[1]; return { x: m.x + (h.x - m.x) * k, y: m.y + (h.y - m.y) * k }; };
      const ray = p => { const back = ed.extB ? far(p, { x: p.x - dir.x, y: p.y - dir.y }, bd) : p; return [back, far(p, { x: p.x + dir.x, y: p.y + dir.y }, bd)]; };
      const L = LV(ed, name).filter(x => x.v > 0);
      [1, -1].forEach(side => {
        const lines = [{ v: 0, r: ray(m), col: ed.mdC || s.color }].concat(L.map(x => Object.assign({}, x, { r: ray(at(x.v, side)) })));
        if (ed.bgOn !== false) for (let i = 0; i < lines.length - 1; i++) f.push(POLYF([lines[i].r[0], lines[i].r[1], lines[i + 1].r[1], lines[i + 1].r[0]], D.alpha(lines[i + 1].col, bgA(ed))));
        L.forEach(x => f.push(LINE(ray(at(x.v, side)), lvSt(ed, x.col), true)));
      });
      f.push(LINE([c[1], c[2]], lvSt(ed, D.alpha(s.color, .8)), true));
      f.push(LINE([origin, ray(m)[1]], LS(ed.mdC || s.color, ed.mdW || s.width, ed.mdD || "solid")));
      return f;
    };
  }
  reg("tkPitchfork", 4, forkFig("tkPitchfork", "std")); reg("tkSchiff", 4, forkFig("tkSchiff", "schiff")); reg("tkSchiffMod", 4, forkFig("tkSchiffMod", "mschiff")); reg("tkInsidePf", 4, forkFig("tkInsidePf", "inside"));
  reg("tkPitchfan", 4, ({ coordinates: c, overlay: o, bounding: bd }) => {
    const ed = E(o), s = D.sty(o), f = []; if (c.length < 2) return [];
    f.push(LINE([c[0], c[1]], LS(s.color, 1, "dashed"), true)); if (c.length < 3) return f;
    const m = { x: (c[1].x + c[2].x) / 2, y: (c[1].y + c[2].y) / 2 }, L = LV(ed, "tkPitchfan").filter(x => x.v > 0);
    [1, -1].forEach(side => {
      const h = side > 0 ? c[2] : c[1], pts = [{ v: 0, q: m, col: ed.mdC || s.color }].concat(L.map(x => Object.assign({}, x, { q: { x: m.x + (h.x - m.x) * x.v, y: m.y + (h.y - m.y) * x.v } })));
      if (ed.bgOn !== false) for (let i = 0; i < pts.length - 1; i++) f.push(POLYF([c[0], far(c[0], pts[i].q, bd), far(c[0], pts[i + 1].q, bd)], D.alpha(pts[i + 1].col, bgA(ed))));
      L.forEach(x => f.push(LINE([c[0], far(c[0], { x: m.x + (h.x - m.x) * x.v, y: m.y + (h.y - m.y) * x.v }, bd)], lvSt(ed, x.col), true)));
    });
    f.push(LINE([c[1], c[2]], LS(D.alpha(s.color, .8), 1, "dashed"), true), LINE([c[0], far(c[0], m, bd)], LS(ed.mdC || s.color, ed.mdW || s.width, ed.mdD || "solid")));
    return f;
  });

  /* ---------- Gann ---------- */
  reg("tkGannBox", 3, ({ coordinates: c, overlay: o }) => {
    const ed = E(o), s = D.sty(o), f = []; if (c.length < 2) return [];
    let x0 = c[0].x, x1 = c[1].x, y0 = c[0].y, y1 = c[1].y; if (ed.rev) { const t = y0; y0 = y1; y1 = t; }
    const P = LV(ed, "tkGannBox"), T = LV(ed, "tkGannBox", "lv2"), X = v => x0 + (x1 - x0) * v, Y = v => y0 + (y1 - y0) * v;
    if (ed.bgOn !== false) for (let i = 0; i < P.length - 1; i++) f.push(POLYF([{ x: x0, y: Y(P[i].v) }, { x: x1, y: Y(P[i].v) }, { x: x1, y: Y(P[i + 1].v) }, { x: x0, y: Y(P[i + 1].v) }], D.alpha(P[i + 1].col, bgA(ed))));
    P.forEach(x => { f.push(LINE([{ x: x0, y: Y(x.v) }, { x: x1, y: Y(x.v) }], lvSt(ed, x.col), true)); if (ed.labL !== false) f.push(TXT(Math.min(x0, x1) - 4, Y(x.v), fv(x.v), x.col, fs(ed), "right")); if (ed.labR) f.push(TXT(Math.max(x0, x1) + 4, Y(x.v), fv(x.v), x.col, fs(ed))); });
    T.forEach(x => { f.push(LINE([{ x: X(x.v), y: y0 }, { x: X(x.v), y: y1 }], lvSt(ed, x.col), true)); if (ed.labT !== false) f.push(TXT(X(x.v), Math.min(y0, y1) - 4, fv(x.v), x.col, fs(ed), "center", "bottom")); if (ed.labB) f.push(TXT(X(x.v), Math.max(y0, y1) + 4, fv(x.v), x.col, fs(ed), "center", "top")); });
    if (ed.ang !== false) f.push(LINE([{ x: x0, y: y0 }, { x: x1, y: y1 }], LS(D.alpha(s.color, .8), 1, "dashed"), true), LINE([{ x: x0, y: y1 }, { x: x1, y: y0 }], LS(D.alpha(s.color, .8), 1, "dashed"), true));
    f.push({ type: "rect", attrs: { x: Math.min(x0, x1), y: Math.min(y0, y1), width: Math.abs(x1 - x0), height: Math.abs(y1 - y0) }, styles: { style: "stroke", borderColor: s.color, borderSize: 1, color: "transparent" } });
    return f;
  });
  reg("tkGannFan", 3, ({ coordinates: c, overlay: o, bounding: bd }) => {
    const ed = E(o), f = []; if (c.length < 2) return [];
    const dx = c[1].x - c[0].x, dy = c[1].y - c[0].y;
    const L = LV(ed, "tkGannFan").map(x => { const r = x.v; return Object.assign(x, { q: r >= 1 ? { x: c[0].x + dx / r, y: c[1].y } : { x: c[1].x, y: c[0].y + dy * r } }); }).sort((a, b) => Math.atan2(a.q.y - c[0].y, a.q.x - c[0].x) - Math.atan2(b.q.y - c[0].y, b.q.x - c[0].x));
    if (ed.bgOn !== false) for (let i = 0; i < L.length - 1; i++) f.push(POLYF([c[0], far(c[0], L[i].q, bd), far(c[0], L[i + 1].q, bd)], D.alpha(L[i + 1].col, bgA(ed))));
    L.forEach(x => { f.push(LINE([c[0], far(c[0], x.q, bd)], lvSt(ed, x.col), x.v !== 1)); if (ed.lvOn !== false) f.push(TXT(x.q.x + (dx >= 0 ? 4 : -4), x.q.y, String(x.raw).replace("/", "×"), x.col, fs(ed), dx >= 0 ? "left" : "right")); });
    return f;
  });

  /* ---------- canales ---------- */
  const chanFig = ({ coordinates: c, overlay: o, bounding: bd }, mk2) => {
    const ed = E(o), s = D.sty(o), st = D.lineSt(s), f = []; if (c.length < 2) return [];
    const a = ext2(c[0], c[1], ed, bd); if (c.length < 3) return [LINE(a, st)];
    const q = mk2(c); const b2 = ext2(q[0], q[1], ed, bd);
    if (s.fill !== false) f.push(POLYF([a[0], a[1], b2[1], b2[0]], D.alpha(s.fc || s.color, s.fopSet ? s.fop / 100 : .12)));
    f.push(LINE(a, st), LINE(b2, st, true));
    if (ed.mlOn !== false && mk2.mid) { const m0 = { x: (a[0].x + b2[0].x) / 2, y: (a[0].y + b2[0].y) / 2 }, m1 = { x: (a[1].x + b2[1].x) / 2, y: (a[1].y + b2[1].y) / 2 }; f.push(LINE([m0, m1], LS(ed.mlC || D.alpha(s.color, .8), ed.mlW || 1, ed.mlD || "dashed"), true)); }
    return f;
  };
  const parMk = c => { const dx = c[1].x - c[0].x, dy = c[1].y - c[0].y, off = c[2].y - (c[0].y + (dx ? dy * (c[2].x - c[0].x) / dx : 0)); return [{ x: c[0].x, y: c[0].y + off }, { x: c[1].x, y: c[1].y + off }]; }; parMk.mid = true;
  try { const C0 = KC.getOverlayClass("parallelStraightLine"), b0 = C0 && new C0(); reg("parallelStraightLine", (b0 && b0.totalStep) || 4, p => chanFig(p, parMk)); } catch (e) { /* librería */ }
  reg("tkFlatTB", 4, p => chanFig(p, c => [{ x: c[0].x, y: c[2].y }, { x: c[1].x, y: c[2].y }]));
  reg("tkDisjoint", 4, p => chanFig(p, c => [c[2], { x: c[2].x + (c[1].x - c[0].x), y: c[2].y - (c[1].y - c[0].y) }]));
  reg("tkRegression", 3, ({ coordinates: c, overlay: o, chart, xAxis, yAxis, bounding: bd }) => {
    const ed = E(o), s = D.sty(o); if (c.length < 2 || !chart || !xAxis || !yAxis) return c.length > 1 ? [LINE([c[0], c[1]], D.lineSt(s))] : [];
    const L = chart.getDataList(), t0 = Math.min(o.points[0].timestamp, o.points[1].timestamp), t1 = Math.max(o.points[0].timestamp, o.points[1].timestamp);
    const seg = L.filter(k => k.timestamp >= t0 && k.timestamp <= t1); if (seg.length < 2) return [LINE([c[0], c[1]], D.lineSt(s))];
    const n = seg.length; let sx = 0, sy = 0, sxy = 0, sxx = 0, syy = 0; seg.forEach((k, i) => { sx += i; sy += k.close; sxy += i * k.close; sxx += i * i; syy += k.close * k.close; });
    const m = (n * sxy - sx * sy) / (n * sxx - sx * sx || 1), q = (sy - m * sx) / n;
    let mx = 0, ss = 0; seg.forEach((k, i) => { const r = k.close - (m * i + q); mx = Math.max(mx, Math.abs(r)); ss += r * r; });
    const sd = Math.sqrt(ss / n), up = ed.useU === false ? mx : (ed.udev == null ? 2 : ed.udev) * sd, dn = ed.useL === false ? mx : (ed.ldev == null ? 2 : Math.abs(ed.ldev)) * sd;
    const X0 = xAxis.convertTimestampToPixel(seg[0].timestamp), X1 = xAxis.convertTimestampToPixel(seg[n - 1].timestamp), Y = v => yAxis.convertToPixel(v);
    const ln = k => ext2({ x: X0, y: Y(q + k) }, { x: X1, y: Y(m * (n - 1) + q + k) }, { extL: false, extR: !!ed.extR }, bd);
    const base = ln(0), u = ln(up), d = ln(-dn), f = [];
    if (s.fill !== false) { f.push(POLYF([u[0], u[1], base[1], base[0]], D.alpha(ed.ulC || s.color, s.fopSet ? s.fop / 100 : .08)), POLYF([base[0], base[1], d[1], d[0]], D.alpha(ed.dlC || s.color, s.fopSet ? s.fop / 100 : .08))); }
    f.push(LINE(base, LS(ed.blC || s.color, ed.blW || s.width, ed.blD || "dashed")), LINE(u, LS(ed.ulC || s.color, ed.ulW || s.width, ed.ulD || "solid"), true), LINE(d, LS(ed.dlC || s.color, ed.dlW || s.width, ed.dlD || "solid"), true));
    if (ed.pear !== false) { const r = (n * sxy - sx * sy) / Math.sqrt(Math.max(1e-12, (n * sxx - sx * sx) * (n * syy - sy * sy))); f.push(TXT(d[0].x, d[0].y + 12, nf(r, 4), ed.dlC || s.color, 11, "left", "top")); }
    return f;
  });

  /* ---------- líneas horizontales, verticales y cruz: etiqueta de precio o de tiempo ---------- */
  const tag = (x, y, t, col, al) => ({ type: "text", ignoreEvent: true, attrs: { x, y, text: t, align: al || "right", baseline: "middle" }, styles: { color: "#ffffff", backgroundColor: col, size: 11, family: "Inter, system-ui, sans-serif", weight: 600, paddingLeft: 5, paddingRight: 5, paddingTop: 3, paddingBottom: 3, borderRadius: 3, borderSize: 0, borderColor: "transparent" } });
  const tStr = ts => { const d = new Date(ts), p = n => String(n).padStart(2, "0"); return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`; };
  ["horizontalStraightLine", "horizontalRayLine", "verticalStraightLine", "priceLine"].forEach(n => {
    try {
      const C = KC.getOverlayClass(n); if (!C) return; const b = new C(), orig = b.createPointFigures;
      KC.registerOverlay({ name: n, totalStep: b.totalStep, needDefaultPointFigure: b.needDefaultPointFigure, needDefaultXAxisFigure: b.needDefaultXAxisFigure, needDefaultYAxisFigure: b.needDefaultYAxisFigure,
        createXAxisFigures: b.createXAxisFigures, createYAxisFigures: b.createYAxisFigures, performEventPressedMove: b.performEventPressedMove, performEventMoveForDrawing: b.performEventMoveForDrawing,
        createPointFigures: p => {
          let f = orig ? orig(p) : []; f = f ? (Array.isArray(f) ? f : [f]) : [];
          const c = p.coordinates, o = p.overlay, ed = E(o), s = D.sty(o), col = D.lineSt(s).color, pt = (o.points || [])[0]; if (!c.length || !pt) return f;
          if (n !== "verticalStraightLine" && ed.plab !== false && pt.value != null && n !== "priceLine") f.push(tag(p.bounding.width - 4, c[0].y, D.fmtP(pt.value), col));
          if (n === "verticalStraightLine" && ed.tlab !== false && pt.timestamp) f.push(tag(c[0].x, p.bounding.height - 12, tStr(pt.timestamp), col, "center"));
          return f;
        } });
    } catch (e) { /* se queda como estaba */ }
  });
  reg("tkCross", 2, ({ coordinates: c, overlay: o, bounding: b }) => {
    const ed = E(o), s = D.sty(o), st = D.lineSt(s), pt = (o.points || [])[0], f = [LINE([{ x: 0, y: c[0].y }, { x: b.width, y: c[0].y }], st), LINE([{ x: c[0].x, y: 0 }, { x: c[0].x, y: b.height }], st)];
    if (pt && ed.plab !== false && pt.value != null) f.push(tag(b.width - 4, c[0].y, D.fmtP(pt.value), st.color));
    if (pt && ed.tlab !== false && pt.timestamp) f.push(tag(c[0].x, b.height - 12, tStr(pt.timestamp), st.color, "center"));
    return f;
  });

  /* ---------- rectángulo: borde, fondo, ampliar y línea media ---------- */
  reg("tkRect", 3, ({ coordinates: c, overlay: o, bounding: bd }) => {
    if (c.length < 2) return [];
    const ed = E(o), s = D.sty(o), y = Math.min(c[0].y, c[1].y), h = Math.abs(c[1].y - c[0].y);
    let x = Math.min(c[0].x, c[1].x), x2 = Math.max(c[0].x, c[1].x); const bx = x, bw = x2 - x;
    if (ed.extL) x = 0; if (ed.extR) x2 = bd.width;
    const f = [{ type: "rect", attrs: { x, y, width: x2 - x, height: h }, styles: { style: s.fill ? "stroke_fill" : "stroke", color: D.fillCol(s), borderColor: D.lineSt(s).color, borderSize: s.width, borderStyle: s.dash === "solid" ? "solid" : "dashed", borderDashedValue: s.dash === "dotted" ? [2, 3] : [6, 4] } }];
    if (ed.mlOn) f.push(LINE([{ x, y: y + h / 2 }, { x: x2, y: y + h / 2 }], LS(ed.mlC || D.lineSt(s).color, ed.mlW || 1, ed.mlD || "dashed"), true));
    if (s.text) f.push(D.boxText(bx, y, bw, h, s));
    return f;
  });

  /* ---------- ciclos de tiempo y arco con fondo ---------- */
  const halfDisc = (cx, cy, r) => { const pts = []; for (let i = 0; i <= 36; i++) { const t = Math.PI + Math.PI * i / 36; pts.push({ x: cx + r * Math.cos(t), y: cy + r * Math.sin(t) }); } return pts; };
  reg("tkTimeCycles", 3, ({ coordinates: c, overlay: o, bounding: bd }) => {
    const s = D.sty(o), st = D.lineSt(s); if (c.length < 2) return [];
    const d = Math.abs(c[1].x - c[0].x), f = []; if (d < 3) return [LINE([c[0], c[1]], st)];
    const fillOn = s.fill !== false, fc = D.alpha(s.fc || s.color, s.fopSet ? s.fop / 100 : .1);
    for (let x = Math.min(c[0].x, c[1].x) - d * Math.floor(Math.min(c[0].x, c[1].x) / d); x < bd.width + d; x += d) {
      if (fillOn) f.push(POLYF(halfDisc(x + d / 2, c[0].y, d / 2), fc));
      f.push({ type: "arc", attrs: { x: x + d / 2, y: c[0].y, r: d / 2, startAngle: Math.PI, endAngle: 2 * Math.PI }, styles: { color: st.color, size: s.width } });
    }
    return f;
  });
  const bezPts = (a, ctl, b) => { const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40, u = 1 - t; pts.push({ x: u * u * a.x + 2 * u * t * ctl.x + t * t * b.x, y: u * u * a.y + 2 * u * t * ctl.y + t * t * b.y }); } return pts; };
  reg("tkArc", 4, ({ coordinates: c, overlay: o }) => {
    const s = D.sty(o), st = D.lineSt(s); if (c.length < 3) return c.length > 1 ? [LINE(c, st)] : [];
    const m2 = { x: (c[0].x + c[1].x) / 2, y: (c[0].y + c[1].y) / 2 }, ctl = { x: 2 * c[2].x - m2.x, y: 2 * c[2].y - m2.y }, pts = bezPts(c[0], ctl, c[1]), f = [];
    if (s.fill !== false) f.push(POLYF(pts, D.alpha(s.fc || s.color, s.fopSet ? s.fop / 100 : .12)));
    f.push(LINE(pts, st)); return f;
  });

  /* ---------- VWAP anclado: fuente y bandas de desviación ---------- */
  const SRC = { hlc3: k => (k.high + k.low + k.close) / 3, close: k => k.close, hl2: k => (k.high + k.low) / 2, ohlc4: k => (k.open + k.high + k.low + k.close) / 4 };
  reg("tkAvwap", 2, ({ coordinates: c, overlay: o, chart, xAxis, yAxis }) => {
    const ed = E(o), s = D.sty(o), st = D.lineSt(s); if (!c.length || !chart || !xAxis || !yAxis) return [];
    const L = chart.getDataList(), i0 = L.findIndex(k => k.timestamp >= o.points[0].timestamp); if (i0 < 0) return [];
    const src = SRC[ed.src] || SRC.hlc3, B = [1, 2, 3].filter(n => ed["b" + n]).map(n => ({ n, m: ed["b" + n + "m"] || n }));
    let pv = 0, vv = 0, pv2 = 0; const mid = [], up = B.map(() => []), dn = B.map(() => []);
    for (let i = i0; i < L.length; i++) {
      const k = L[i], v = k.volume || 1, tp = src(k); pv += tp * v; vv += v; pv2 += tp * tp * v;
      const vw = pv / vv, sd = Math.sqrt(Math.max(0, pv2 / vv - vw * vw)), x = xAxis.convertTimestampToPixel(k.timestamp);
      mid.push({ x, y: yAxis.convertToPixel(vw) }); B.forEach((b, j) => { up[j].push({ x, y: yAxis.convertToPixel(vw + sd * b.m) }); dn[j].push({ x, y: yAxis.convertToPixel(vw - sd * b.m) }); });
    }
    const f = [];
    if (B.length && ed.bfill !== false) { const j = B.length - 1; f.push(POLYF(up[j].concat(dn[j].slice().reverse()), D.alpha(s.color, .07))); }
    B.forEach((b, j) => { const bs = LS(D.alpha(s.color, .75), 1, "solid"); f.push(LINE(up[j], bs, true), LINE(dn[j], bs, true)); });
    f.push(LINE(mid, Object.assign({}, st, { size: Math.max(1.5, s.width) })), { type: "circle", ignoreEvent: true, attrs: { x: c[0].x, y: c[0].y, r: 3.5 }, styles: { style: "fill", color: st.color } });
    const last = mid[mid.length - 1]; if (last && ed.lab !== false) f.push(TXT(last.x + 6, last.y, "VWAP anclado", st.color, 11));
    return f;
  });

  window.TkDraw6 = { LDEF, LDEF2, LV };
})();
