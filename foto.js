/* Tickora · La foto de cada operación, en tu gráfico (2-ene-2027).
   Antes salía la captura de MetaTrader. Ahora se pinta con las velas de ese momento y el aspecto que cada uno tiene en su
   gráfico: colores, fondo, tipo de vela, cuadrícula, indicadores y sus dibujos (TkChart.still, en grafico.js).
   - No se guarda: se hace al abrir la operación, así que si cambias los colores cambian todas.
   - Sirve igual para MetaTrader, la práctica, el backtesting y las apuntadas a mano.
   - Si no hay velas de ese mercado, o su precio no se parece al de la operación, sale la captura de MetaTrader, si la hay.
   Cuentas sin página: pick, view, level y spread (tests/foto.test.js). */
(function (G) {
  "use strict";
  const MS = { "1m": 6e4, "3m": 18e4, "5m": 3e5, "15m": 9e5, "30m": 18e5, "45m": 27e5, "1h": 36e5, "2h": 72e5, "4h": 144e5, "1d": 864e5, "1w": 6048e5 };
  /* el marco: el tuyo si la operación se entiende en él (de 2 a 70 velas); si no, el más pequeño en el que cabe */
  function pick(dur, mine) {
    const n = k => dur / MS[k]; if (MS[mine] && n(mine) >= 2 && n(mine) <= 70) return mine;
    return ["1m", "5m", "15m", "30m", "1h", "4h", "1d"].find(k => n(k) <= 45) || "1w";
  }
  /* qué velas se ven: más de antes (por qué entraste) que de después */
  function view(L, a, z, max) {
    const at = ts => { let lo = 0, hi = L.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (L[m].timestamp <= ts) lo = m; else hi = m - 1; } return lo; };
    if (!L.length || L[0].timestamp > a) return null;
    const i = at(a), j = Math.max(i, at(z)), n = j - i + 1, room = Math.max(12, max - n), aft = Math.min(L.length - 1 - j, Math.max(4, Math.min(Math.round(room * .3), Math.round(n * .6) + 8)));
    return { i, j, end: j + aft, span: n + aft + Math.min(i, Math.max(8, Math.min(room - aft, Math.round(n * 1.5) + 24))) };
  }
  /* El precio de tu bróker y el público no son idénticos. Si entrada y salida quedan fuera de sus velas por lo mismo, las velas
     se mueven esa distancia. null: no se parecen (otro mercado, otro contrato) y no se pinta */
  function level(L, i, j, en, ex) {
    const off = (b, p) => p == null ? null : p > b.high ? p - b.high : p < b.low ? p - b.low : 0, d = [off(L[i], en), off(L[j], ex)].filter(v => v != null), px = en != null ? en : ex;
    if (!d.length) return 0; if (d.some(v => Math.abs(v) > Math.abs(px) * .03)) return null;
    const W = L.slice(Math.max(0, i - 30), i + 1), rg = W.reduce((s, b) => s + b.high - b.low, 0) / W.length || Math.abs(px) * 1e-4;
    if (d.every(v => Math.abs(v) <= rg * .5)) return 0;
    const mid = (b, p) => p - (b.high + b.low) / 2, q = [en != null && mid(L[i], en), ex != null && mid(L[j], ex)].filter(v => v !== false), m = q.reduce((s, v) => s + v, 0) / q.length;
    return q.every(v => Math.abs(v - m) <= Math.max(rg, Math.abs(m) * .25)) ? m : null;
  }
  /* carteles que no se pisan: cada uno en su precio y, si chocan, se separan lo justo */
  function spread(ys, gap, lo, hi) {
    const o = ys.map((y, i) => ({ y: Math.max(lo, Math.min(hi, y)), i })).sort((a, b) => a.y - b.y || a.i - b.i);
    for (let k = 1; k < o.length; k++) o[k].y = Math.max(o[k].y, o[k - 1].y + gap);
    for (let k = o.length - 1, top = hi; k >= 0; k--) { o[k].y = Math.min(o[k].y, top); top = o[k].y - gap; }
    const r = []; o.forEach(q => { r[q.i] = q.y; }); return r;
  }
  const API = { pick, view, level, spread }; if (typeof module !== "undefined") module.exports = API;
  const A = G.TKAPP, C = G.TkChart; if (!A || !C || !C.still || !G.klinecharts) return;

  const { S, sb, esc, SVG, lsGet, lsSet } = A, U = C.U, CFG = U.CFG, RED = "#e5484d", GREEN = "#2f9e6e", FONT = "Inter, system-ui, sans-serif";
  const CACHE = new Map(), BARS = new Map(); let seq = 0;
  const invoke = (n, body) => sb.functions.invoke(n, { body });
  const loadDraw = async id => { const { data, error } = await sb.from("docs").select("data").eq("col", "draw").eq("id", id).maybeSingle(); if (error) throw error; return data && data.data && data.data.list ? { list: data.data.list, t: data.data.t || 0 } : null; };
  const num = v => v != null && v !== "" && isFinite(v) && +v ? +v : null;
  const nf = (v, d) => Number(v).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });
  const FX = "(USD|EUR|GBP|JPY|CHF|AUD|NZD|CAD|MXN|SEK|NOK|DKK|PLN|HUF|CZK|TRY|ZAR|SGD|HKD|CNH|XAU|XAG)", KN = new RegExp(`^(${FX}${FX}|(M?(NQ|ES|YM|GC|CL)|RTY|M2K|SI|SIL|NG|HG|ZB|ZN|6E|6B|6J|6A|6C)1!)$`);
  const known = s => KN.test(s) || A.MARKETS.some(g => g[1].includes(s)) || !!(G.TkMarkets && TkMarkets.ready && TkMarkets.info(s).c !== "otro" && TkMarkets.info(s).g);
  const mkt = t => (G.TkOperar ? TkOperar.mktOf(t.symbol, known) : t.symbol);
  const opt = () => Object.assign({ ind: true, draw: true }, lsGet("tk-foto", {}));

  /* ---------- la operación sobre el gráfico: riesgo y objetivo entre la entrada y la salida, y carteles a la derecha ---------- */
  klinecharts.registerOverlay({
    name: "tkFoto", totalStep: 5, needDefaultPointFigure: false, needDefaultXAxisFigure: false, needDefaultYAxisFigure: false,
    createPointFigures: ({ coordinates: c, overlay: o, bounding: b }) => {
      if (c.length < 2) return [];
      const d = o.extendData, p = U.pal(), vio = U.CDARK ? "#c49dff" : "#7b4fd6", bar = d.bar, xa = c[0].x, xz = Math.max(c[1].x, xa + 2), x0 = xa - bar / 2, x1 = Math.max(xz + bar / 2, x0 + 10), F = [];
      const Y = i => (c[i] ? c[i].y : null), ye = Y(0), yx = d.closed ? Y(1) : null, ys = d.sl ? Y(2) : null, yt = d.tp ? Y(3) : null;
      const al = (h, a) => U.D.alpha(h, a), box = (y, col, op) => F.push({ type: "rect", attrs: { x: x0, y: Math.min(ye, y), width: x1 - x0, height: Math.abs(y - ye) }, styles: { style: "fill", color: al(col, op) } });
      const line = (q, col, size, dash) => F.push({ type: "line", attrs: { coordinates: q }, styles: { color: col, size, style: dash ? "dashed" : "solid", dashedValue: dash || [4, 4] } });
      const W = b.width, tags = [];
      if (ys != null && d.slOk) box(ys, d.slC, d.slOp); if (yt != null && d.tpOk) box(yt, d.tpC, d.tpOp);
      const tag = (y, text, bg, fg, full) => { if (y != null) tags.push({ y, text, bg, fg, full }); };
      tag(yt, "Objetivo", d.tpC, "#fff"); tag(ye, d.side, vio, U.CDARK ? "#17171b" : "#fff", 1); tag(ys, "Stop", d.slC, "#fff"); tag(yx, d.out, p.tinta, U.CDARK ? "#17171b" : "#fff", 1);
      const ly = spread(tags.map(t => t.y), 23, 13, b.height - 13);
      tags.forEach((t, i) => { const w = U.D.textW(t.text, { size: 11, weight: 600, family: FONT }), x = W - 8, far = t.y < 0 || t.y > b.height;
        if (!far) line([{ x: t.full ? x0 : x0, y: t.y }, { x: Math.max(x1, x - w - 20), y: t.y }].concat(Math.abs(ly[i] - t.y) > 3 ? [{ x: x - w - 14, y: ly[i] }] : []), t.bg, t.full ? 1.3 : 1, t.full ? null : [5, 4]);
        t.ly = ly[i]; t.txt = t.text + (far ? (t.y < 0 ? " ↑" : " ↓") : ""); });
      if (yx != null) line([{ x: xa, y: ye }, { x: xz, y: yx }], p.tinta, 1.4, [3, 3]);
      const dot = (x, y, col, up) => { const s = 6, v = up ? y + 11 : y - 11, k = up ? 1 : -1; F.push({ type: "polygon", attrs: { coordinates: [{ x, y: v - s * k }, { x: x - s, y: v + s * .7 * k }, { x: x + s, y: v + s * .7 * k }] }, styles: { style: "stroke_fill", color: col, borderColor: p.card, borderSize: 1.5 } }); F.push({ type: "circle", attrs: { x, y, r: 3 }, styles: { style: "stroke_fill", color: col, borderColor: p.card, borderSize: 1.5 } }); };
      dot(xa, ye, vio, d.buy); if (yx != null) dot(xz, yx, p.tinta, !d.buy);
      tags.forEach(t => F.push({ type: "text", attrs: { x: W - 8, y: t.ly, text: t.txt, align: "right", baseline: "middle" }, styles: { style: "stroke_fill", color: t.fg, size: 11, family: FONT, weight: 600, backgroundColor: t.bg, borderColor: t.bg, borderSize: 1, borderRadius: 4, paddingLeft: 7, paddingRight: 7, paddingTop: 4, paddingBottom: 4 } }));
      return F.map(f => Object.assign({ ignoreEvent: true }, f));
    }
  });

  /* ---------- velas ---------- */
  function src(sym) { const p = U.withDerived(U.binSym(sym) ? C.sources.binance() : C.sources.publico(invoke, C.digits(sym))); return (tf, to) => { const k = sym + "|" + tf + "|" + (to || Math.floor(Date.now() / 6e4)); if (!BARS.has(k)) { if (BARS.size > 30) BARS.delete(BARS.keys().next().value); const q = p.bars(sym, tf, to || null); BARS.set(k, q); q.catch(() => BARS.delete(k)); } return BARS.get(k); }; }
  async function trade(t, max) {
    const sym = mkt(t), get = src(sym), now = Date.now(), a = Date.parse(t.open_time), closed = t.status === "closed", z = closed && t.close_time ? Date.parse(t.close_time) : now; if (!isFinite(a) || !isFinite(z)) throw new Error("sin horas");
    const mine = t.tf || (() => { try { return lsGet("tk-tf", "5m"); } catch (e) { return "5m"; } })(), list = Object.keys(MS); let tf = pick(Math.max(0, z - a), mine);
    for (let g = 0; g < 4 && tf; g++, tf = list[list.indexOf(tf) + 2]) {
      const to = z + MS[tf] * Math.max(30, max * .5), r = await get(tf, to < now ? Math.ceil(to / MS[tf]) * MS[tf] : 0), L = (r.bars || []).filter(b => b.close > 0), v = view(L, a, z, max);
      if (v) return { sym, tf, L, v, closed, get };
    }
    throw new Error("sin velas");
  }

  /* ---------- la foto ---------- */
  async function make(t, w, h, o) {
    await C.cfgPull(loadDraw);
    const small = w < 520, right = small ? 92 : 128, q = await trade(t, Math.round((w - right - 60) / (small ? 3.6 : 6.5))), { v, tf, sym } = q, buy = t.side === "buy", dg = C.digits(sym);
    const en = num(t.open_price), ex = q.closed ? num(t.close_price) : null, k = level(q.L, v.i, v.j, en, ex); if (k == null) throw new Error("el precio no se parece");
    const sh = k ? b => Object.assign({}, b, { open: b.open + k, high: b.high + k, low: b.low + k, close: b.close + k }) : b => b, L = q.L.slice(0, v.end + 1).map(sh), e = en != null ? en : L[v.i].close, x = ex != null ? ex : L[v.j].close;
    const sl = num(t.sl), tp = num(t.tp), pend = [], el = document.createElement("div"); el.style.cssText = `position:fixed;left:-9999px;top:0;width:${w}px;height:${h}px;pointer-events:none`; el.setAttribute("aria-hidden", "true"); document.body.appendChild(el);
    const draws = [], inds = C.indList().length; let c = null;
    try {
      for (const id of new Set([sym, t.symbol])) { let l = null, lt = 0; const loc = lsGet("tk-draw-" + id, null); if (loc) { l = Array.isArray(loc) ? loc : loc.list; lt = loc.t || 0; } try { const r = await loadDraw(id); if (r && (!l || r.t > lt)) l = r.list; } catch (er) { /* los de este navegador */ }
        (l || []).forEach(d => { // los que ya estaban al cerrar; las posiciones dibujadas no, que taparían la de verdad
          if (!d || !d.name || !Array.isArray(d.points) || /^tk(Long|Short|Pos)/.test(d.name) || (d.tfs && d.tfs.length && !d.tfs.includes(tf))) return;
          const T = d.points.map(p => p && p.timestamp).filter(Boolean); if (T.length && T.every(s => s <= L[v.j].timestamp + MS[tf])) draws.push(d); }); }
      if (!el.isConnected) throw new Error("cerrado");
      const base = getComputedStyle(document.documentElement).getPropertyValue("--card").trim();
      c = C.still(el, { sym, tf, bars: L, digits: dg, dark: A.isDark(), bg: base, ind: o.ind && (small ? "price" : true), right, span: v.span,
        fetch: f => { const r = q.get(f, q.closed ? L[L.length - 1].timestamp + MS[tf] : 0).then(z => ({ bars: z.bars.map(sh) })); pend.push(r.catch(() => 0)); return r; },
        range: (lo, hi) => { const g = hi - lo; [e, x, sl, tp].forEach(p => { if (p != null && p > lo - g * .9 && p < hi + g * .9) { lo = Math.min(lo, p); hi = Math.max(hi, p); } }); return [lo, hi]; } });
      if (o.draw) draws.forEach(d => { try { c.ch.createOverlay({ name: d.name, points: d.points, extendData: d.extendData, styles: d.styles, lock: true, zLevel: Math.min(0, +d.z || 0) }); } catch (er) { /* un dibujo raro no estropea la foto */ } });
      const own = ((lsGet("tk-tpl", {}) || {}).data || {})[buy ? "tkLong" : "tkShort"], st = (own && own.def) || {}, at = i => L[i].timestamp, pt = (i, val) => ({ timestamp: at(i), value: val });
      const R = q.closed && t.r != null ? A.fmtR(t.r) : "";
      c.ch.createOverlay({ name: "tkFoto", lock: true, zLevel: 10, points: [pt(v.i, e), pt(v.j, x), pt(v.i, sl != null ? sl : e), pt(v.i, tp != null ? tp : e)], extendData: { buy, side: (buy ? "Compra" : "Venta") + (!small && t.volume ? " " + nf(t.volume, 2) : ""), closed: q.closed, out: "Cierre" + (R ? " " + R : ""),
        sl: sl != null, tp: tp != null, slOk: sl != null && (buy ? sl < e : sl > e), tpOk: tp != null && (buy ? tp > e : tp < e), slC: st.slC || RED, tpC: st.tpC || GREEN, slOp: (st.slOp == null ? 16 : st.slOp) / 100, tpOp: (st.tpOp == null ? 16 : st.tpOp) / 100, bar: c.ch.getBarSpace().bar } });
      const wait = ms => new Promise(r => setTimeout(r, ms)), frames = async n => { while (n--) await new Promise(requestAnimationFrame); }; await wait(40); await frames(3); // el gráfico se pinta con la pantalla: en una pestaña de fondo, espera a que se vea if (pend.length) { await Promise.race([Promise.all(pend), wait(5000)]); await wait(80); await frames(3); }
      try { await document.fonts.ready; } catch (er) { /* letra del sistema */ }
      const cv = document.createElement("canvas"); await c.paint(cv); const blob = await new Promise(r => cv.toBlob(r, "image/png"));
      return { url: URL.createObjectURL(blob), w, h, tf, sym, shift: k, dg, draws: draws.length, inds, at: Date.now() };
    } finally { if (c) c.close(); el.remove(); }
  }
  const keyOf = (t, w, h, o) => [t.id, t.status, t.close_price, t.sl, t.tp, t.r, w, h, A.isDark(), o.ind, o.draw, CFG.t || 0, JSON.stringify(CFG), localStorage.getItem("tk-ind2"), localStorage.getItem("tk-tf"), (localStorage.getItem("tk-draw-" + mkt(t)) || "").length].join("|");

  /* ---------- la tarjeta de la operación ---------- */
  const IC = { ch: '<path d="M4 16V9M4 6V4M10 16v-3M10 9V4M16 16v-2M16 10V4"/>', dn: '<path d="M10 3v10M6 9.5l4 4 4-4M4 17h12"/>' };
  function card(t) {
    return `<section class="card stack fo" data-foto="${esc(t.id)}"><div class="between"><h2>Así estaba el gráfico</h2><span class="small muted" data-fo="tf"></span></div>
      <div class="fo-im" data-fo="im" role="status" aria-label="Preparando el gráfico"><span class="fo-w">Trayendo las velas…</span></div>
      <div class="fo-b" data-fo="b" hidden></div><p class="small muted" data-fo="n" hidden style="margin:0"></p></section>`;
  }
  function bind(t, fallback) {
    const root = document.querySelector("[data-foto]"); if (!root) return; const $ = k => root.querySelector(`[data-fo="${k}"]`), im = $("im"), my = ++seq, here = () => my === seq && root.isConnected;
    const size = () => { const w = Math.round(im.clientWidth); return [w, Math.round(w < 520 ? w * .92 : w * .56)]; };
    async function go() {
      const o = opt(), [w, h] = size(); if (w < 120) return; const k = keyOf(t, w, h, o); let f = CACHE.get(k); im.style.height = h + "px";
      if (!f || (t.status !== "closed" && Date.now() - f.at > 6e4)) {
        try { f = await make(t, w, h, o); CACHE.set(k, f); if (CACHE.size > 24) { const [k0, v0] = CACHE.entries().next().value; CACHE.delete(k0); URL.revokeObjectURL(v0.url); } } catch (e) { f = null; }
      }
      if (!here()) return; if (!f) { im.removeAttribute("style"); im.className = "fo-no"; im.removeAttribute("role"); im.innerHTML = fallback || `<p class="small muted" style="margin:0">No hay velas de ${esc(t.symbol)} de ese momento, así que no se puede pintar esta operación.</p>`; return; }
      im.removeAttribute("role"); im.innerHTML = `<img src="${f.url}" width="${f.w}" height="${f.h}" alt="Gráfico de ${esc(t.symbol)} con la entrada${t.status === "closed" ? " y la salida" : ""} de esta operación">`;
      $("tf").textContent = f.sym + " · " + (U.TF_SHORT[f.tf] || f.tf);
      const chip = (id, l) => `<button type="button" class="chip" data-foc="${id}" aria-pressed="${!!o[id]}">${l}</button>`, b = $("b");
      b.innerHTML = `${f.inds ? chip("ind", "Indicadores") : ""}${f.draws ? chip("draw", "Mis dibujos") : ""}${f.inds || f.draws ? `<span class="fo-sp"></span>` : ""}<a class="link small" download="tickstride-${esc(f.sym.replace(/[^\w-]/g, ""))}-${esc(String(t.open_time).slice(0, 10))}.png" href="${f.url}">${SVG(IC.dn, 16)}Descargar</a><button type="button" class="link small" data-fogo>${SVG(IC.ch, 16)}Ver en el gráfico</button>`; b.hidden = false;
      b.querySelectorAll("[data-foc]").forEach(x => { x.onclick = () => { const n = opt(); n[x.dataset.foc] = !n[x.dataset.foc]; lsSet("tk-foto", n); x.setAttribute("aria-pressed", String(n[x.dataset.foc])); go(); }; });
      b.querySelector("[data-fogo]").onclick = () => { Object.assign(S.an || (S.an = {}), { sym: f.sym, entry: "", stop: "", tp: "" }); lsSet("tk-ansym", f.sym); G.TK_NWGO = { ts: Date.parse(t.open_time), at: Date.now() }; location.hash = "#analizar"; };
      const n = $("n"); n.hidden = !f.shift; if (f.shift) n.textContent = `Las velas son de un precio público y las hemos movido ${nf(Math.abs(f.shift), f.dg)} puntos para que cuadren con el precio de tu cuenta.`;
    }
    go(); let W = im.clientWidth, tm = 0; new ResizeObserver((_, ob) => { if (!here()) { ob.disconnect(); return; } if (Math.abs(im.clientWidth - W) < 24) return; W = im.clientWidth; clearTimeout(tm); tm = setTimeout(go, 300); }).observe(im);
  }
  G.TkFoto = Object.assign(API, { card, bind });
  /* si la ficha se pintó antes de que llegara este archivo, se pinta otra vez con su foto */
  if (S.loaded && S.user && G.tkRoute().view === "op" && !document.querySelector("[data-foto]")) { S.lastView = null; A.render(); }
})(typeof window !== "undefined" ? window : globalThis);
