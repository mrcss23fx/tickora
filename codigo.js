/* Tickora · «Con código»: cada persona crea sus propios indicadores del gráfico (31-dic-2026)
   Se escriben (o se pegan) en Pine Script, el lenguaje de TradingView. Los lee y calcula codigo-motor.js, que no puede tocar nada de fuera:
   aquí solo se convierte lo que devuelve en un indicador normal de Tickora (indicadores.js), con sus ajustes, colores y leyenda.
   Se guardan en tu cuenta (docs: col «indcode», data { t: título, code, ts }) y una copia en el navegador (tk-indcod) para que el
   gráfico los tenga nada más abrir. Son privados: no hay forma de verlos desde otra cuenta. */
(() => {
  "use strict";
  if (!window.TkInd || !window.TkPine) return;
  const TI = TkInd, PN = TkPine, U = TkChart.U, { In, P, H, FI, parseC, col } = TI, CAT = "Con código", LSK = "tk-indcod", MAXN = 60;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])), icon = U.icon;
  const say = t => { const f = (window.TKAPP || {}).toast || window.toast; if (typeof f === "function") f(t); };
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin sitio: queda en la cuenta */ } };
  let DB = get(LSK, null); if (!DB || !Array.isArray(DB.l)) DB = { u: null, l: [] }; // { u: de quién es, l: [{ id, t, code, ts, d: sin subir }], x: [borrados sin subir] }
  const CH = new Set(); // gráficos abiertos
  const SID = id => "COD_" + id, bySid = s => DB.l.find(x => SID(x.id) === s);

  /* ======================= del código a un indicador de Tickora ======================= */
  const PT = { "plot.style_line": "line", "plot.style_linebr": "linebr", "plot.style_stepline": "step", "plot.style_steplinebr": "stepbr", "plot.style_stepline_diamond": "stepd", "plot.style_histogram": "hist", "plot.style_cross": "cross", "plot.style_area": "area", "plot.style_areabr": "areabr", "plot.style_columns": "cols", "plot.style_circles": "circles", line: "line", linebr: "linebr", stepline: "step", histogram: "hist", columns: "cols", circles: "circles", cross: "cross", area: "area" };
  const SK = { xcross: "xcross", cross: "cross", circle: "circle", triangleup: "triUp", triangledown: "triDown", flag: "flag", arrowup: "arrowUp", arrowdown: "arrowDown", labelup: "labelUp", labeldown: "labelDown", square: "square", diamond: "diamond" };
  const LOC = { abovebar: "above", belowbar: "below", top: "top", bottom: "bottom", absolute: "abs" }, last = v => String(v == null ? "" : v).split(".").pop(), num = (v, d) => typeof v === "number" && isFinite(v) ? v : d;
  const NOSHOW = st => st && /display\.none|display\.data_window|display\.status_line|display\.price_scale/.test(String(st.display || ""));
  const AUTO = ["#2962FF", "#FF6D00", "#26A69A", "#AB47BC", "#787B86"];
  function palette(o, d) { const L = []; for (const c of o.c) if (c && !L.includes(c)) { L.push(c); if (L.length > 6) return [L[0]]; } return L.length ? L : [d]; } // más de 6 colores es un degradado: lo pinta el código
  const colsOf = (o, d) => { const L = palette(o, d); return { c: L[0], cols: L.length > 1 ? L.map((c, i) => ["Color " + (i + 1), c]) : undefined }; };
  const mapC = (o, L, n) => { const a = new Array(n); for (let i = 0; i < n; i++) { const c = o.c[i]; if (!c) { a[i] = -1; continue; } const k = L.indexOf(c); a[i] = k >= 0 ? k : c; } return a; };
  const tfMs = tf => U.TF_MS[tf] || 3e5;
  function specOf(it) { // { err } o el indicador
    const r = PN.check(it.code); if (!r.ok) return { err: r.err };
    const h = r.head, title = String(h.title || "Mi indicador").slice(0, 60), O = r.out, plots = [], hlines = [], fills = [], shapes = [], pal = {}; let na = 0;
    const inputs = []; let g = null; r.inputs.forEach(q => { if (q.group && q.group !== g) inputs.push(In.g(q.group)); g = q.group || g; const z = { id: q.id, l: q.l, t: q.t, d: q.d, sl: q.sl }; ["min", "max", "step", "opts"].forEach(k => { if (q[k] != null) z[k] = q[k]; }); inputs.push(z); });
    let np = 0, nh = 0;
    O.forEach(o => {
      const st = o.st || {};
      if (o.kind === "plot") { np++; const cc = colsOf(o, AUTO[na++ % AUTO.length]); pal[o.id] = o.c.length ? palette(o, cc.c) : null; plots.push(P(o.id, o.t || "Línea " + np, cc.c, { cols: cc.cols, w: Math.max(1, Math.min(4, num(st.linewidth, 1))), type: PT[st.style] || PT["plot." + last(st.style)] || "line", off: NOSHOW(st), offFn: I => (I.$off && I.$off[o.id]) || 0 })); }
      if (o.kind === "hline") { nh++; hlines.push(H(o.id, o.t || "Nivel " + nh, num(o.v, 0), palette(o, "#787B86")[0], { solid: "solid", dotted: "dotted" }[last(st.linestyle).replace("style_", "")] || "dashed")); }
      if (o.kind === "fill" && o.x && o.y) { const ref = z => (z.kind === "hline" ? "h:" : "") + z.id, cc = colsOf(o, "rgba(41,98,255,0.1)"); pal[o.id] = o.c.length ? palette(o, cc.c) : null; fills.push(FI(o.id, o.t || "Relleno", ref(o.x), ref(o.y), cc.c, { cols: cc.cols })); }
      if (o.kind === "plotshape") shapes.push({ id: o.id, t: o.t || st.text || "Señal", c: palette(o, "#2962FF")[0], kind: SK[last(st.style)] || "xcross", at: LOC[last(st.location)] || "above", size: last(st.size) in { tiny: 1, small: 1, normal: 1, large: 1, huge: 1 } ? last(st.size) : "small", text: String(st.text || "").slice(0, 40), off: NOSHOW(st) });
      if (o.kind === "plotchar" || o.kind === "bgcolor" || o.kind === "barcolor") shapes.push({ id: o.id, t: o.t || (o.kind === "bgcolor" ? "Color de fondo" : o.kind === "barcolor" ? "Color de las velas" : "Signo"), c: palette(o, "#2962FF")[0], kind: null, off: NOSHOW(st) });
    });
    if (Object.keys(TI.SPECS).length && plots.some(p => p.id === "")) return { err: { m: "No se ha podido leer el código.", line: 0 } };
    const fm = last(h.format), S = { tfable: false, code: true, name: title, short: String(h.short || title).slice(0, 24), cat: CAT, ov: h.overlay, big: fm === "volume", desc: resumen(r), inputs, plots, hlines, fills, shapes, prec: h.precision != null && h.precision === h.precision ? Math.max(0, Math.min(8, Math.trunc(h.precision))) : fm === "volume" ? 0 : fm === "percent" ? 2 : "price" };
    const ast = r.ast, runs = new Map();
    S.calc = (B, I, cx) => {
      const own = {}, ar = []; r.inputs.forEach(q => { const v = I[q.id]; if (Array.isArray(v)) ar.push(v); own[q.id] = v; });
      const env = { sym: String(cx.sym || ""), ms: tfMs(cx.tf), digits: Math.max(0, Math.min(10, num(cx.digits, 2))) }, k = env.sym + "|" + cx.tf + "|" + env.digits + "|" + JSON.stringify(ar.length ? { ref: ar.length } : own);
      let z = runs.get(k); if (!z || ar.length) { z = { run: null, err: null, n: 0 }; } else runs.delete(k); runs.set(k, z); if (runs.size > 6) runs.delete(runs.keys().next().value);
      if (z.err && z.n === B.length && z.t0 === (B[0] || {}).timestamp) { S.$err = z.err; return {}; } // ya se sabe que falla con estas velas
      try { if (!z.run) z.run = new PN.Run(ast, own, env); z.run.update(B); z.err = null; S.$err = null; }
      catch (e) { z.err = { m: e.message, line: e.line || 0 }; z.n = B.length; z.t0 = (B[0] || {}).timestamp; z.run = null; S.$err = z.err; return {}; }
      return result(z.run, B.length, I, pal);
    };
    S.under = (ctx, p) => paintBg(ctx, p, S); S.paint = (ctx, p) => paintTop(ctx, p, S);
    return S;
  }
  function resumen(r) { const n = r.out.filter(o => o.kind === "plot").length, a = []; if (n) a.push(n === 1 ? "1 línea" : n + " líneas"); const s = r.out.filter(o => o.kind === "plotshape" || o.kind === "plotchar").length; if (s) a.push(s === 1 ? "1 señal" : s + " señales"); if (r.inputs.length) a.push(r.inputs.length === 1 ? "1 ajuste" : r.inputs.length + " ajustes"); return "Tuyo" + (a.length ? " · " + a.join(", ") : ""); }
  function result(run, n, I, pal) {
    const R = { $h: {}, $sh: {}, $ci: {}, $fill: {}, $o: {}, $dr: run.rt.draws, $ms: run.env.ms, $T: run.T }; I.$off = {};
    run.rt.out.forEach(o => {
      const st = o.st || {}, off = Math.max(-500, Math.min(500, Math.trunc(num(st.offset, 0))));
      if (o.kind === "plot") { R[o.id] = o.a; I.$off[o.id] = off; if (pal[o.id]) R.$ci[o.id] = mapC(o, pal[o.id], n); }
      else if (o.kind === "hline") R.$h[o.id] = o.v; else if (o.kind === "fill") { if (pal[o.id]) R.$fill[o.id] = mapC(o, pal[o.id], n); }
      else if (o.kind === "plotshape") { const L = []; for (let i = 0; i < n; i++) if (o.a[i] != null && !(o.c.length && !o.c[i])) L.push({ i: i + off, v: typeof o.a[i] === "number" ? o.a[i] : null, col: o.c[i] || null }); R.$sh[o.id] = L; }
      else R.$o[o.id] = { o, off, st };
    });
    return R;
  }
  /* las señales llevan el color del código, salvo que se haya cambiado en «Aspecto» */
  const same = (S, st, id) => { const q = S.shapes.find(z => z.id === id), a = parseC(q.c), b = st.sh[id].c; return a.c === b.c && a.op === b.op; };

  /* ======================= pintar: fondo, velas, signos, líneas, etiquetas y cajas ======================= */
  function paintBg(ctx, { R, st, X, from, to, bs, Hh }, S) {
    S.shapes.forEach(q => { if (R.$sh && R.$sh[q.id]) { const keep = same(S, st, q.id); R.$sh[q.id].forEach(e => { e.c = keep ? e.col : null; }); } });
    const w = bs.bar || 6; Object.keys(R.$o || {}).forEach(id => { const { o, off } = R.$o[id]; if (o.kind !== "bgcolor" || !st.sh[id] || !st.sh[id].on) return; const c0 = same(S, st, id) ? null : col(st.sh[id].c.c, st.sh[id].c.op);
      for (let i = from; i <= to; i++) { const c = o.c[i - off]; if (!c) continue; let j = i; while (j < to && o.c[j + 1 - off] === c) j++; const x = X(i) - w / 2; ctx.fillStyle = c0 || c; ctx.fillRect(x, 0, X(j) + w / 2 - x, Hh); i = j; } });
  }
  const SZ = { auto: 12, tiny: 9, small: 10.5, normal: 12, large: 16, huge: 22 }, szOf = v => typeof v === "number" ? Math.max(6, Math.min(40, v)) : SZ[last(v)] || 12, dash = (s, w) => /dashed/.test(s) ? [5, 4] : /dotted/.test(s) ? [1.5, 3] : [], clr = c => typeof c === "string" ? PN.normCol(c) : null;
  function idxOf(R, t, n) { const T = R.$T || []; if (!T.length) return NaN; if (t >= T[T.length - 1]) return T.length - 1 + (t - T[T.length - 1]) / R.$ms; if (t <= T[0]) return (t - T[0]) / R.$ms; let a = 0, b = T.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= t) a = m; else b = m; } return a; }
  function paintTop(ctx, { R, st, X, Y, from, to, bs, W, Hh, chart, indicator, n }, S) {
    const main = indicator.paneId === "candle_pane", F = "Inter, system-ui, sans-serif", L = main || Object.keys(R.$o || {}).length ? chart.getDataList() || [] : [];
    Object.keys(R.$o || {}).forEach(id => {
      const { o, off, st: z } = R.$o[id]; if (!st.sh[id] || !st.sh[id].on) return; const c0 = same(S, st, id) ? null : col(st.sh[id].c.c, st.sh[id].c.op);
      if (o.kind === "barcolor" && main && /^candle|^ha$/.test((U.CFG || {}).type || "candle_solid")) for (let i = from; i <= Math.min(to, n - 1); i++) { const c = o.c[i - off], b = L[i]; if (!c || !b) continue; ctx.fillStyle = c0 || c; const x = X(i), w = Math.max(1, Math.round(bs.gapBar || bs.bar * .7)), a = Y(Math.max(b.open, b.close)), d = Y(Math.min(b.open, b.close)); ctx.fillRect(Math.round(x) - .5, Y(b.high), 1, Y(b.low) - Y(b.high)); ctx.fillRect(Math.round(x - w / 2), a, w, Math.max(1, d - a)); }
      if (o.kind === "plotchar") { const at = LOC[last(z.location)] || "above", ch = String(z.char == null ? "•" : z.char).slice(0, 4), tx = String(z.text || "").slice(0, 40), px = szOf(z.size || "size.small") + 2; ctx.textAlign = "center";
        for (let i = from; i <= to; i++) { const v = o.a[i - off]; if (v == null || o.c.length && !o.c[i - off]) continue; const b = L[i], up = at === "above" || at === "abs" || at === "bottom", y = at === "abs" ? (typeof v === "number" ? Y(v) + px / 2 : null) : at === "above" && main && b ? Y(b.high) - 4 : at === "below" && main && b ? Y(b.low) + 4 : at === "bottom" || at === "below" ? Hh - 4 : 4; if (y == null) continue;
          ctx.fillStyle = c0 || o.c[i - off] || "#2962FF"; ctx.textBaseline = up || at === "below" && !main ? "bottom" : "top"; ctx.font = `600 ${px}px ${F}`; ctx.fillText(ch, X(i), y); if (tx) { ctx.font = `500 11px ${F}`; ctx.fillText(tx, X(i), up ? y - px : y + px); } } }
    });
    const xs = (v, loc) => typeof v !== "number" || !isFinite(v) ? NaN : X(/bar_time/.test(loc) ? idxOf(R, v, n) : v), fine = (...a) => a.every(v => typeof v === "number" && isFinite(v)), wd = v => Math.max(1, Math.min(10, num(v, 1)));
    const D = (R.$dr || []).filter(d => !d.del);
    D.forEach(({ t, o }) => { if (t !== "box") return; let a = xs(o.left, o.xloc), b = xs(o.right, o.xloc); const y1 = Y(o.top), y2 = Y(o.bottom); if (!fine(a, b, y1, y2)) return; if (a > b) [a, b] = [b, a]; if (/left|both/.test(o.extend)) a = -20; if (/right|both/.test(o.extend)) b = W + 20; if (b < 0 || a > W) return;
      const y = Math.min(y1, y2), h = Math.abs(y2 - y1), bg = clr(o.bgcolor), bd = clr(o.border_color); if (bg) { ctx.fillStyle = bg; ctx.fillRect(a, y, b - a, h); } if (bd && o.border_width > 0) { ctx.strokeStyle = bd; ctx.lineWidth = wd(o.border_width); ctx.setLineDash(dash(o.border_style)); ctx.strokeRect(a, y, b - a, h); ctx.setLineDash([]); }
      if (o.text && typeof o.text === "string") { const px = /auto/.test(o.text_size) ? Math.max(8, Math.min(12, h * .6)) : szOf(o.text_size), hz = last(o.text_halign).replace("align_", ""), vt = last(o.text_valign).replace("align_", ""); ctx.font = `500 ${px}px ${F}`; ctx.fillStyle = clr(o.text_color) || "#787B86"; ctx.textAlign = hz === "left" || hz === "right" ? hz : "center"; ctx.textBaseline = "middle"; const ls = o.text.split("\n").slice(0, 20), x = hz === "left" ? a + 4 : hz === "right" ? b - 4 : (a + b) / 2, lh = px * 1.25, y0 = vt === "top" ? y + lh / 2 + 2 : vt === "bottom" ? y + h - lh * (ls.length - .5) - 2 : y + h / 2 - lh * (ls.length - 1) / 2; ls.forEach((s, k) => ctx.fillText(s, x, y0 + k * lh)); } });
    D.forEach(({ t, o }) => { if (t !== "line") return; let a = xs(o.x1, o.xloc), b = xs(o.x2, o.xloc), y1 = Y(o.y1), y2 = Y(o.y2); const c = clr(o.color); if (!c || !fine(a, b, y1, y2)) return; const arrow = /arrow/.test(o.style); if (a > b && !arrow) { [a, b] = [b, a]; [y1, y2] = [y2, y1]; }
      const m = b === a ? 0 : (y2 - y1) / (b - a); if (b === a && /left|right|both/.test(o.extend)) { y1 = 0; y2 = Hh; } else { if (/left|both/.test(o.extend) && a > -20) { y1 += m * (-20 - a); a = -20; } if (/right|both/.test(o.extend) && b < W + 20) { y2 += m * (W + 20 - b); b = W + 20; } } if (Math.max(a, b) < 0 || Math.min(a, b) > W) return;
      ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = wd(o.width); ctx.setLineDash(dash(o.style)); ctx.beginPath(); ctx.moveTo(a, y1); ctx.lineTo(b, y2); ctx.stroke(); ctx.setLineDash([]);
      if (arrow) { const g = Math.atan2(y2 - y1, b - a), s = 7 + ctx.lineWidth, hd = (x, y, q) => { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - s * Math.cos(q - .45), y - s * Math.sin(q - .45)); ctx.lineTo(x - s * Math.cos(q + .45), y - s * Math.sin(q + .45)); ctx.closePath(); ctx.fill(); }; if (!/arrow_left/.test(o.style)) hd(b, y2, g); if (/arrow_left|arrow_both/.test(o.style)) hd(a, y1, g + Math.PI); } });
    D.forEach(({ t, o }) => { if (t !== "label") return; const x = xs(o.x, o.xloc), i = /bar_time/.test(o.xloc) ? idxOf(R, o.x, n) : o.x, b = L[i]; if (!fine(x) || x < -300 || x > W + 300) return; const ab = /abovebar/.test(o.yloc), be = /belowbar/.test(o.yloc); let y = ab || be ? (main && b ? (ab ? Y(b.high) - 3 : Y(b.low) + 3) : ab ? 20 : Hh - 20) : Y(o.y); if (!fine(y)) return;
      const k = last(o.style).replace("style_", "").replace("label_", "l_"), px = szOf(o.size), ls = String(typeof o.text === "string" ? o.text : "").split("\n").slice(0, 30), bg = clr(o.color), lh = px * 1.3; ctx.font = `500 ${px}px ${F}`; const tw = Math.max(0, ...ls.map(s => ctx.measureText(s).width)), w = tw + 12, h = lh * ls.length + 6;
      const txt = (cx, cy) => { const tc = clr(o.textcolor); if (!tc || !ls.join("")) return; ctx.fillStyle = tc; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ls.forEach((s, j) => ctx.fillText(s, cx, cy + (j - (ls.length - 1) / 2) * lh)); };
      if (/^l_/.test(k)) { const dn = /down|lower/.test(k) ? 0 : 1; let bx = x - w / 2, by = /^l_(down|lower)/.test(k) ? y - h - 6 : /^l_(up|upper)/.test(k) ? y + 6 : y - h / 2; if (k === "l_left" || /_left$/.test(k)) bx = k === "l_left" ? x + 6 : x; if (k === "l_right" || /_right$/.test(k)) bx = k === "l_right" ? x - w - 6 : x - w;
        if (bg) { ctx.fillStyle = bg; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx, by, w, h, 4); else ctx.rect(bx, by, w, h); ctx.fill(); ctx.beginPath(); if (k === "l_down" || k === "l_up") { const e = dn ? by : by + h; ctx.moveTo(x - 5, e); ctx.lineTo(x + 5, e); ctx.lineTo(x, y); } if (k === "l_left") { ctx.moveTo(bx, y - 5); ctx.lineTo(bx, y + 5); ctx.lineTo(x, y); } if (k === "l_right") { ctx.moveTo(bx + w, y - 5); ctx.lineTo(bx + w, y + 5); ctx.lineTo(x, y); } ctx.closePath(); ctx.fill(); } txt(bx + w / 2, by + h / 2); return; }
      if (k === "none" || k === "text_outline") { txt(x, ab ? y - h / 2 : be ? y + h / 2 : y); return; }
      const s = px * .5, up = ab ? -1 : be ? 1 : 0, cy = y + up * s; if (bg) { ctx.fillStyle = ctx.strokeStyle = bg; ctx.lineWidth = 2; ctx.beginPath(); if (/circle/.test(k)) ctx.arc(x, cy, s, 0, 7); else if (/triangleup|arrowup/.test(k)) { ctx.moveTo(x, cy - s); ctx.lineTo(x + s, cy + s); ctx.lineTo(x - s, cy + s); } else if (/triangledown|arrowdown/.test(k)) { ctx.moveTo(x, cy + s); ctx.lineTo(x + s, cy - s); ctx.lineTo(x - s, cy - s); } else if (/diamond/.test(k)) { ctx.moveTo(x, cy - s); ctx.lineTo(x + s, cy); ctx.lineTo(x, cy + s); ctx.lineTo(x - s, cy); } else if (/xcross|cross/.test(k)) { const q = /xcross/.test(k) ? s * .7 : 0; if (q) { ctx.moveTo(x - q, cy - q); ctx.lineTo(x + q, cy + q); ctx.moveTo(x + q, cy - q); ctx.lineTo(x - q, cy + q); } else { ctx.moveTo(x - s, cy); ctx.lineTo(x + s, cy); ctx.moveTo(x, cy - s); ctx.lineTo(x, cy + s); } ctx.stroke(); ctx.beginPath(); } else ctx.rect(x - s * .8, cy - s * .8, s * 1.6, s * 1.6); ctx.closePath(); ctx.fill(); }
      txt(x, up > 0 || !up && /down/.test(k) ? cy - up * -(s + h / 2) : cy - s - h / 2 + (up > 0 ? s * 2 + h : 0)); });
  }

  /* ======================= tus indicadores: alta, baja y copia en la cuenta ======================= */
  const refresh = () => CH.forEach(X => { try { X.applyInd(); const r = X.HK.repaint; if (r) { r(); setTimeout(() => { if (CH.has(X)) r(); }, 180); } } catch (e) { console.error("indicador", e); } });
  function load(it) { let S; try { S = specOf(it); } catch (e) { S = { err: { m: "No se ha podido leer el código.", line: 0 } }; } if (S.err) { TI.dropSpec(SID(it.id)); return S.err; } it.t = S.name; TI.addSpec(SID(it.id), S); return null; }
  const keep = () => put(LSK, DB), clean = r => ({ id: String(r.id), t: String((r.data || {}).t || ""), code: String((r.data || {}).code || ""), ts: +(r.data || {}).ts || 0 });
  DB.l = DB.l.filter(x => x && x.id && typeof x.code === "string"); DB.l.forEach(load);
  let busy = false, who = null, next = 0;
  async function sync() { // sube lo que falte y trae lo de la cuenta (una vez al entrar)
    const A = window.TKAPP; if (busy || !A || !A.S || !A.S.user || !A.S.loaded || Date.now() < next) return; const uid = A.S.user.id;
    if (DB.u && DB.u !== uid) { DB.l.forEach(x => TI.dropSpec(SID(x.id))); DB = { u: uid, l: [] }; keep(); refresh(); } // otra persona en este navegador: nada de lo anterior se queda
    const dirty = DB.l.some(x => x.d) || (DB.x || []).length; if (who === uid && !dirty) return; busy = true; const up = new Set(); // recién subidos
    try {
      if (DB.u !== uid) { DB.u = uid; keep(); }
      for (const id of (DB.x || []).slice()) { const { error } = await A.sb.from("docs").delete().eq("user_id", uid).eq("col", "indcode").eq("id", id); if (error) throw error; DB.x = DB.x.filter(z => z !== id); keep(); }
      for (const x of DB.l.filter(z => z.d)) { const ts = x.ts, { error } = await A.sb.from("docs").upsert({ user_id: uid, col: "indcode", id: x.id, data: { t: x.t, code: x.code, ts }, updated_at: new Date().toISOString() }); if (error) throw error; if (x.ts === ts) delete x.d; up.add(x.id); keep(); }
      if (who !== uid) {
        const { data, error } = await A.sb.from("docs").select("id,data").eq("user_id", uid).eq("col", "indcode"); if (error) throw error; if (!A.S.user || A.S.user.id !== uid) return; let ch = false; const C = (data || []).map(clean).filter(c => !(DB.x || []).includes(c.id));
        DB.l.slice().forEach(x => { if (!x.d && !up.has(x.id) && !C.some(c => c.id === x.id)) { DB.l = DB.l.filter(z => z !== x); TI.dropSpec(SID(x.id)); ch = true; } });
        C.forEach(c => { const x = DB.l.find(z => z.id === c.id); if (x && (x.d || x.ts >= c.ts)) return; if (x) Object.assign(x, c); else DB.l.push(c); load(x || c); ch = true; });
        who = uid; if (ch) { keep(); refresh(); }
      }
    } catch (e) { next = Date.now() + 3e4; } finally { busy = false; }
  }
  setInterval(sync, 2500);

  /* ======================= ejemplos ======================= */
  const EX = [
    ["Media que cambia de color", "Una media que se ve de un color cuando sube y de otro cuando baja.", `//@version=6
indicator("Media con color", overlay = true)

velas = input.int(20, "Velas", minval = 1)
subida = input.color(#2962ff, "Color cuando sube")
bajada = input.color(#787b86, "Color cuando baja")

media = ta.ema(close, velas)
sube = media > media[1]

plot(media, "Media", color = sube ? subida : bajada, linewidth = 2)
`],
    ["Cruce de dos medias", "Dos medias, el espacio entre ellas y una flecha en cada cruce.", `//@version=6
indicator("Cruce de medias", overlay = true)

rapida = ta.ema(close, input.int(9, "Media rápida", minval = 1))
lenta = ta.ema(close, input.int(21, "Media lenta", minval = 1))
encima = rapida > lenta

p1 = plot(rapida, "Rápida", color = #2962ff, linewidth = 2)
p2 = plot(lenta, "Lenta", color = #787b86, linewidth = 2)
fill(p1, p2, color = color.new(encima ? #2962ff : #787b86, 85), title = "Entre las dos")

plotshape(ta.crossover(rapida, lenta), "Cruce hacia arriba", shape.triangleup, location.belowbar, #2962ff, size = size.small)
plotshape(ta.crossunder(rapida, lenta), "Cruce hacia abajo", shape.triangledown, location.abovebar, #787b86, size = size.small)
`],
    ["RSI con zonas", "El RSI en su propio panel, con sus niveles y el fondo marcado en los extremos.", `//@version=6
indicator("RSI con zonas", precision = 2)

velas = input.int(14, "Velas", minval = 1)
alto = input.int(70, "Nivel alto")
bajo = input.int(30, "Nivel bajo")

valor = ta.rsi(close, velas)

arriba = hline(alto, "Alto")
abajo = hline(bajo, "Bajo")
fill(arriba, abajo, color = color.new(#c49dff, 92))
plot(valor, "RSI", color = #c49dff, linewidth = 2)

bgcolor(valor > alto or valor < bajo ? color.new(#c49dff, 88) : na, title = "Extremos")
`],
    ["Máximo y mínimo de ayer", "Dos líneas con el máximo y el mínimo del día anterior.", `//@version=6
indicator("Máximo y mínimo de ayer", overlay = true)

nuevoDia = timeframe.change("D")
var float maxHoy = na
var float minHoy = na
var float maxAyer = na
var float minAyer = na

if nuevoDia
    maxAyer := maxHoy
    minAyer := minHoy
    maxHoy := high
    minHoy := low
else
    maxHoy := math.max(nz(maxHoy, high), high)
    minHoy := math.min(nz(minHoy, low), low)

plot(maxAyer, "Máximo de ayer", color = #2962ff, style = plot.style_linebr)
plot(minAyer, "Mínimo de ayer", color = #787b86, style = plot.style_linebr)
`],
    ["Zonas en los giros", "Una caja en cada máximo y mínimo importante, hasta que el precio la cruza.", `//@version=6
indicator("Zonas en los giros", overlay = true, max_boxes_count = 60)

lado = input.int(8, "Velas a cada lado", minval = 2)
ancho = ta.atr(14) * 0.5
tono = input.color(color.new(#c49dff, 82), "Color")

var array<box> zonas = array.new<box>()

alto = ta.pivothigh(high, lado, lado)
bajo = ta.pivotlow(low, lado, lado)

if not na(alto)
    zonas.push(box.new(bar_index - lado, alto, bar_index, alto - ancho, border_color = na, bgcolor = tono))
if not na(bajo)
    zonas.push(box.new(bar_index - lado, bajo + ancho, bar_index, bajo, border_color = na, bgcolor = tono))

if zonas.size() > 0
    for i = zonas.size() - 1 to 0
        z = zonas.get(i)
        z.set_right(bar_index)
        if close > z.get_top() and close[1] < z.get_top() or close < z.get_bottom() and close[1] > z.get_bottom()
            zonas.remove(i)
`]
  ];
  const PROMPT = `Escríbeme un indicador en Pine Script versión 6 para el gráfico de Tickstride.

Normas para que funcione:
- Tiene que empezar por indicator("Nombre", overlay = true) si va sobre las velas, o sin overlay si va en un panel aparte.
- Puedes usar: input.*, plot, plotshape, plotchar, hline, fill, bgcolor, barcolor, ta.*, math.*, str.*, array.*, color.*, line.new, label.new, box.new, if, for, while, switch y funciones propias.
- NO uses: strategy, import, type, enum, map, matrix, plotcandle, plotbar, plotarrow, ni datos de otros mercados. Las tablas no se dibujan.
- request.security solo con el mismo mercado y un marco mayor.
- Pon en español los nombres de los ajustes y de las líneas, y no uses rojo ni verde.
- Devuélveme solo el código, sin explicaciones.

Lo que quiero que haga el indicador:
`;

  /* ======================= la ventana del código ======================= */
  const KWS = /^(if|else|for|to|by|in|while|switch|and|or|not|var|varip|true|false|na|break|continue|int|float|bool|string|color|series|simple|const|array|line|label|box|method)$/;
  const paintCode = s => s.replace(/(\/\/[^\n]*)|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(#[0-9a-fA-F]{6,8}\b|\b\d+\.?\d*\b)|([A-Za-z_][\w.]*)(\s*\()?|([&<>])/g, (m, c, t, n, w, p, h) => c ? `<i class="c">${esc(c)}</i>` : t ? `<i class="t">${esc(t)}</i>` : n ? `<i class="n">${n}</i>` : w ? (KWS.test(w) ? `<i class="k">${w}</i>` : p ? `<i class="f">${w}</i>` : w) + (p || "") : esc(h));
  const DKEY = "tk-indcod-draft", drafts = () => { const d = get(DKEY, null); return d && d.u === DB.u && d.d ? d.d : {}; }, draft = (id, v) => { const d = drafts(); if (v == null) delete d[id]; else d[id] = v; put(DKEY, { u: DB.u, d }); };
  function edit(X, sid) {
    const it = sid ? bySid(sid) : null, key = it ? it.id : "nuevo", DLG = X.DLG, d0 = drafts()[key], base = it ? it.code : EX[0][2]; let code = d0 != null ? d0 : base, tab = "code", tm = 0, bad = null, shut = false;
    if (!it && DB.l.length >= MAXN) { say(`Puedes tener hasta ${MAXN} indicadores con código. Borra alguno para crear otro.`); return; }
    X.openModal(`<div class="cod"><div class="tvd-h"><h3 class="tvd-t"><span>${it ? esc(it.t) : "Nuevo indicador con código"}</span></h3><button type="button" class="tvd-x" data-close aria-label="Cerrar">×</button></div>
      <div class="tvd-tabs" role="tablist">${[["code", "Código"], ["ej", "Ejemplos"], ["ay", "Ayuda"]].map(([k, l]) => `<button type="button" role="tab" data-ct="${k}" aria-selected="${k === tab}">${l}</button>`).join("")}</div>
      <div class="cod-b" data-p="code"><div class="cod-ed"><div class="cod-in"><pre class="cod-ln" aria-hidden="true"></pre><div class="cod-tx"><pre class="cod-hl" aria-hidden="true"></pre><textarea class="cod-ta" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" maxlength="100000" aria-label="Código del indicador"></textarea></div></div></div>
        <div class="cod-st" role="status" aria-live="polite"></div></div>
      <div class="cod-b cod-sc" data-p="ej" hidden>${EX.map((e, i) => `<button type="button" class="cod-ex" data-ex="${i}"><b>${esc(e[0])}</b><small>${esc(e[1])}</small></button>`).join("")}</div>
      <div class="cod-b cod-sc" data-p="ay" hidden>
        <section class="tvd-card"><h4>¿No sabes programar?</h4><ol class="cod-ol"><li>Copia estas instrucciones y pégalas en la inteligencia artificial que uses (Claude, ChatGPT…).</li><li>Al final, escribe con tus palabras qué quieres ver.</li><li>Trae aquí el código que te dé y pégalo en «Código».</li></ol><button type="button" class="tvd-tplb cod-cp" data-cprompt>Copiar las instrucciones</button></section>
        <section class="tvd-card"><h4>Si ya tienes uno de TradingView</h4><p>Copia su código y pégalo entero en «Código». Funcionan la mayoría de los que pintan líneas, señales, niveles, fondos, cajas y etiquetas. Usa solo código tuyo o que su autor deje usar.</p></section>
        <section class="tvd-card"><h4>Lo que todavía no funciona</h4><p>Las estrategias (strategy), los datos de otros mercados, las tablas, las bibliotecas (import), los tipos propios (type) y las alertas del código. Si algo no vale, te decimos en qué línea está.</p></section>
        <section class="tvd-card"><h4>Tu código es tuyo</h4><p>Se guarda en tu cuenta y nadie más lo ve. Solo puede hacer cuentas con las velas: no puede abrir operaciones, ni leer tu diario, ni salir a internet.</p><p>Un indicador no dice qué va a hacer el precio. Tickstride no revisa los tuyos ni los recomienda. Pine Script y TradingView son marcas de TradingView, que no tiene relación con Tickstride.</p></section></div>
      <div class="tvd-f">${it ? `<button type="button" class="tvd-tplb" data-cdel aria-label="Borrar indicador">Borrar</button>` : ""}<span class="tvd-sp"></span><button type="button" class="tvd-cn" data-ccan>${it ? "Descartar" : "Cancelar"}</button><button type="button" class="tvd-ok" data-csave>${it ? "Guardar" : "Poner en el gráfico"}</button></div></div>`, () => {
      DLG.classList.add("cod-dlg"); const q = s => DLG.querySelector(s), ta = q(".cod-ta"), hl = q(".cod-hl"), ln = q(".cod-ln"), box = q(".cod-ed"), stt = q(".cod-st"), save = q("[data-csave]");
      const draw = () => { hl.innerHTML = paintCode(code) + "\n"; const n = code.split("\n").length; ln.innerHTML = Array.from({ length: n }, (_, i) => bad && bad.line === i + 1 ? `<b>${i + 1}</b>` : i + 1).join("\n"); };
      const test = () => { if (shut || !DLG.contains(ta)) return null; const B = (() => { try { return X.ch.getDataList() || []; } catch (e) { return []; } })(), env = { sym: X.st.sym, ms: tfMs(X.st.tf), digits: X.digits() }; let r = PN.check(code); if (r.ok && B.length > 30) r = PN.check(code, B.slice(-1500).map(b => ({ timestamp: b.timestamp, open: b.open, high: b.high, low: b.low, close: b.close, volume: b.volume })), null, env); bad = r.ok ? null : r.err; draw();
        stt.className = "cod-st" + (bad ? " bad" : ""); stt.innerHTML = bad ? `${icon("tkInfo", 16)}<span>${bad.line ? `<button type="button" data-goto="${bad.line}">Línea ${bad.line}</button> ` : ""}${esc(bad.m)}</span>` : `${icon("check", 16)}<span>Funciona. <em>${esc(resumen(r).replace(/^Tuyo( · )?/, ""))}</em>${r.warn.length ? " " + esc(r.warn.join(" ")) : ""}</span>`; return r; };
      const later = ms => { clearTimeout(tm); tm = setTimeout(test, ms); }, grow = () => { draw(); };
      const show = k => { tab = k; DLG.querySelectorAll("[data-ct]").forEach(b => b.setAttribute("aria-selected", String(b.dataset.ct === k))); DLG.querySelectorAll("[data-p]").forEach(b => { b.hidden = b.dataset.p !== k; }); };
      const setCode = v => { code = v; ta.value = v; bad = null; draft(key, v === base ? null : v); grow(); later(60); };
      const ins = (a, b, t) => { ta.focus(); ta.setSelectionRange(a, b); let ok = false; try { ok = document.execCommand("insertText", false, t); } catch (e) { /* sin él, a mano */ } if (!ok) { ta.setRangeText(t, a, b, "end"); ta.dispatchEvent(new Event("input", { bubbles: true })); } };
      ta.value = code; grow(); later(60); if (matchMedia("(hover:hover)").matches) setTimeout(() => { if (DLG.contains(ta)) { ta.focus({ preventScroll: true }); ta.setSelectionRange(0, 0); box.scrollTop = 0; } }, 20); else ta.blur();
      ta.oninput = () => { code = ta.value; draft(key, code === base ? null : code); draw(); later(450); };
      ta.onkeydown = e => {
        e.stopPropagation(); const a = ta.selectionStart, b = ta.selectionEnd, v = ta.value, s0 = v.lastIndexOf("\n", a - 1) + 1;
        if ((e.metaKey || e.ctrlKey) && (e.key === "Enter" || e.key === "s")) { e.preventDefault(); go(); return; }
        if (e.key === "Escape") { e.preventDefault(); ta.blur(); return; } // un toque más de Escape cierra; lo escrito se guarda solo
        if (e.key === "Tab") { e.preventDefault(); if (a === b && !e.shiftKey) { ins(a, b, " ".repeat(4 - (a - s0) % 4)); return; } const z = v.slice(s0, b).split("\n").map(l => e.shiftKey ? l.replace(/^ {1,4}/, "") : l ? "    " + l : l).join("\n"); ins(s0, b, z); ta.setSelectionRange(s0, s0 + z.length); return; }
        if (e.key === "Enter" && !e.isComposing) { const l = v.slice(s0, a), i = /^ */.exec(l)[0], op = /=>\s*$/.test(l) || /^\s*(if|else|for|while)\b/.test(l) || /=\s*(if|for|while|switch)\b/.test(l) || /^\s*switch\b/.test(l); e.preventDefault(); ins(a, b, "\n" + i + (op ? "    " : "")); }
      };
      const out = () => { shut = true; clearTimeout(tm); DLG.classList.remove("cod-dlg"); X.closeModal(); };
      const go = () => {
        const r = test(); if (!r || !r.ok) { show("code"); stt.classList.remove("shake"); void stt.offsetWidth; stt.classList.add("shake"); return; }
        const x = it || { id: "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) }, was = x.code; x.code = code; const er = load(x); if (er) { x.code = was; if (it) load(it); bad = er; draw(); return; }
        x.ts = Date.now(); x.d = 1; if (!it) DB.l.push(x); keep(); draft(key, null); next = 0; sync(); out();
        const a = X.activeInd(), n = SID(x.id); if (!a.some(y => y.n === n)) { a.push({ n, p: [], c: null }); X.saveInd(a); } refresh(); say(it ? "Guardado: el gráfico ya usa el código nuevo." : `«${x.t}» está en el gráfico y en Indicadores › Con código.`);
      };
      DLG.onclick = async e => {
        const b = e.target.closest("button"); if (!b) return;
        if (b.dataset.ct) { show(b.dataset.ct); return; } if (b.hasAttribute("data-close")) { out(); return; }
        if (b.hasAttribute("data-ccan")) { draft(key, null); out(); return; } if (b.hasAttribute("data-csave")) { go(); return; }
        if (b.dataset.goto) { const L = code.split("\n"), k = +b.dataset.goto - 1, p0 = L.slice(0, k).join("\n").length + (k ? 1 : 0); ta.focus({ preventScroll: true }); ta.setSelectionRange(p0, p0 + (L[k] || "").length); box.scrollTop = Math.max(0, k * (parseFloat(getComputedStyle(ta).lineHeight) || 21) - 80); box.scrollLeft = 0; return; }
        if (b.dataset.ex) { const v = EX[+b.dataset.ex][2]; if (code.trim() && !EX.some(z => z[2] === code) && window.tkConfirm && !(await tkConfirm("¿Cambiar lo que tienes escrito por este ejemplo?", { ok: "Cambiar" }))) return; if (shut || !DLG.contains(ta)) return; setCode(v); show("code"); box.scrollTop = 0; return; }
        if (b.hasAttribute("data-cprompt")) { let ok = true; try { await navigator.clipboard.writeText(PROMPT); } catch (er) { ok = false; } if (!ok) { const z = document.createElement("textarea"); z.value = PROMPT; DLG.appendChild(z); z.select(); try { ok = document.execCommand("copy"); } catch (er) { ok = false; } z.remove(); } b.textContent = ok ? "Copiado" : "No se ha podido copiar"; setTimeout(() => { b.textContent = "Copiar las instrucciones"; }, 2000); return; }
        if (b.hasAttribute("data-cdel")) { if (!(await tkConfirm(`¿Borrar «${it.t}»? Se quita del gráfico y de tu cuenta.`, { ok: "Borrar", danger: true }))) return; TI.dropSpec(sid); DB.l = DB.l.filter(x => x !== it); (DB.x = DB.x || []).push(it.id); keep(); draft(key, null); CH.forEach(Y => { try { Y.saveInd(Y.activeInd()); } catch (er) { /* cerrado */ } }); next = 0; sync(); out(); refresh(); say("Indicador borrado."); }
      };
    });
  }
  (window.TkChartExt = window.TkChartExt || []).push((me, X, HK) => { CH.add(X); const pd = HK.destroy; HK.destroy = () => { CH.delete(X); pd && pd(); }; });
  window.TkCode = { edit, list: () => DB.l.slice(), EX, PROMPT, sync };
})();
