/* Tickora · Alertas (4-dic-2026), como las de TradingView Ultimate y algo más.
   - Condición: [origen] [operador] [destino], con los operadores de TradingView (cruza, cruza al alza, cruza a la baja,
     mayor que, menor que, entra en el canal, sale del canal, dentro del canal, fuera del canal, sube, baja, sube % y
     baja %). Origen y destino: el precio (cierre, apertura, máximo, mínimo, medios), el volumen, una línea dibujada o
     cualquier línea de los indicadores del gráfico, con sus mismas entradas.
   - Hasta 5 condiciones («todas» o «cualquiera»), cada una en su marco.
   - Para este mercado o para toda la lista de seguimiento (hasta 50 mercados; la alerta sigue a la lista).
   - Disparador: solo una vez, una vez por vela, una vez al cierre de la vela o una vez por minuto. Caducidad opcional.
   - Avisos: ventana y sonido en Tickora, notificación en tus dispositivos, correo y webhook (con mensaje propio y los
     marcadores de TradingView: {{ticker}}, {{close}}, {{plot_0}}…).
   Se comprueban en el servidor (función «alertas») cada minuto, aunque cierres Tickora. «Comprobar ahora» pregunta al
   servidor si se cumpliría en este momento, con sus mismos datos. */
(function () {
  "use strict";
  const KC = window.klinecharts, TK = window.TkChart;
  if (!KC || !TK || !TK.U) return;
  const U = TK.U;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nf = (v, d) => (v == null || !isFinite(v)) ? "—" : Number(v).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });
  const nIn = (v, d) => (v == null || v === "" || !isFinite(v)) ? "" : Number(v).toLocaleString("es-ES", { useGrouping: false, minimumFractionDigits: 0, maximumFractionDigits: Math.max(0, Math.min(8, d)) });
  const parseN = s => { let t = String(s == null ? "" : s).trim().replace(/\s/g, ""); if (t.includes(",") && t.includes(".")) t = t.replace(/\./g, ""); t = t.replace(",", "."); return t === "" ? NaN : Number(t); };
  const APP = () => window.TKAPP || null;
  const I = (d, s) => `<svg width="${s || 16}" height="${s || 16}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    bell: '<path d="M6 8a4 4 0 0 1 8 0c0 4 1.5 5.5 1.5 5.5h-11S6 12 6 8z"/><path d="M8.5 16a1.6 1.6 0 0 0 3 0"/>',
    x: '<path d="M5 5l10 10M15 5L5 15"/>', plus: '<path d="M10 4.5v11M4.5 10h11"/>'
  };
  const symOk = s => typeof s === "string" && /^[A-Za-z0-9._!\/-]{1,24}$/.test(s);

  /* ---------- lo mismo que el servidor ---------- */
  const OPS = [["cross", "Cruza"], ["up", "Cruza al alza"], ["down", "Cruza a la baja"], ["above", "Mayor que"], ["below", "Menor que"], ["enter", "Entra en el canal"], ["exit", "Sale del canal"],
    ["inside", "Dentro del canal"], ["outside", "Fuera del canal"], ["mup", "Sube"], ["mdn", "Baja"], ["mupp", "Sube %"], ["mdnp", "Baja %"]];
  const CHAN = new Set(["enter", "exit", "inside", "outside"]), MOVE = new Set(["mup", "mdn", "mupp", "mdnp"]), PCT = new Set(["mupp", "mdnp"]);
  const OP_TXT = { cross: "cruza", up: "cruza al alza", down: "cruza a la baja", above: "es mayor que", below: "es menor que", enter: "entra en el canal", exit: "sale del canal",
    inside: "está dentro del canal", outside: "está fuera del canal", mup: "sube", mdn: "baja", mupp: "sube", mdnp: "baja" };
  const FREQ = [["once", "Solo una vez", "Salta la primera vez que se cumpla y se para."],
    ["bar", "Una vez por vela", "Mientras se cumpla, como mucho una vez en cada vela."],
    ["close", "Una vez al cierre de la vela", "Solo mira velas cerradas: no salta por un momento que luego se deshace."],
    ["min", "Una vez por minuto", "Cada minuto mientras se cumpla."]];
  const PRICE = [["close", "Precio"], ["open", "Apertura"], ["high", "Máximo"], ["low", "Mínimo"], ["hl2", "(Máx + mín) / 2"], ["hlc3", "(Máx + mín + cierre) / 3"], ["ohlc4", "(A + M + m + C) / 4"], ["volume", "Volumen"]];
  const P_TXT = Object.fromEntries(PRICE);
  const TFS = ["1m", "3m", "5m", "15m", "30m", "45m", "1h", "2h", "3h", "4h", "1d", "1w"];
  const tfMs = tf => { const m = /^(\d{1,3})(m|h|d|w)$/.exec(String(tf || "")); if (!m) return 0; const n = +m[1];
    return m[2] === "m" ? (n >= 1 && n <= 720 ? n * 6e4 : 0) : m[2] === "h" ? (n >= 1 && n <= 24 ? n * 36e5 : 0) : n === 1 ? (m[2] === "d" ? 864e5 : 6048e5) : 0; };
  const tfTxt = tf => (U.TF_SHORT && U.TF_SHORT[tf]) || tf;
  /* los 7 indicadores que calcula KLineChart (el servidor hace las mismas cuentas) */
  const LEG = {
    BBI: { p: [3, 6, 12, 24], ov: true, keys: () => [["bbi", "BBI"]] }, KDJ: { p: [9, 3, 3], keys: () => [["k", "K"], ["d", "D"], ["j", "J"]] },
    BIAS: { p: [6, 12, 24], keys: p => p.map((n, j) => ["bias" + (j + 1), "BIAS" + n]) }, PSY: { p: [12, 6], keys: () => [["psy", "PSY"], ["maPsy", "MAPSY"]] },
    BRAR: { p: [26], keys: () => [["br", "BR"], ["ar", "AR"]] }, CR: { p: [26, 10, 20, 40, 60], keys: () => [["cr", "CR"], ["ma1", "MA1"], ["ma2", "MA2"], ["ma3", "MA3"], ["ma4", "MA4"]] },
    VR: { p: [26, 6], keys: () => [["vr", "VR"], ["maVr", "MAVR"]] }
  };
  const isPr = o => !!o && (o.k === "price" ? o.f !== "volume" : o.k === "line" || (o.k === "ind" && !!o.pr));
  function oTxt(o, d, pl) {
    if (!o) return ""; if (o.l) return o.l;
    if (o.k === "price") return P_TXT[o.f || "close"] || "Precio";
    if (o.k === "num") return nf(+o.v, pl ? d : (Number.isInteger(+o.v) ? 0 : 2));
    if (o.k === "line") return "tu línea";
    return o.n + " · " + o.p;
  }
  function describe(c, d) {
    const pa = isPr(c.a), pl = pa || isPr(c.b), A = oTxt(c.a, d, pa), B = oTxt(c.b, d, pl), tf = c.tf ? " (" + tfTxt(c.tf) + ")" : "";
    if (CHAN.has(c.op)) return `${A}${tf} ${OP_TXT[c.op]} ${B} – ${oTxt(c.b2, d, pl)}`;
    if (MOVE.has(c.op)) { const n = Math.max(1, Math.round(+(c.n || 1))); return `${A}${tf} ${OP_TXT[c.op]} ${PCT.has(c.op) ? nf(+(c.b || {}).v, 2) + " %" : oTxt(c.b, d, pa)} en ${n} ${n === 1 ? "vela" : "velas"}`; }
    return `${A}${tf} ${OP_TXT[c.op] || c.op} ${B}`;
  }
  /* las alertas de antes (precio, línea y RSI) como condiciones */
  function condsOf(a) {
    if (a.kind === "pro" && Array.isArray(a.conds)) return a.conds;
    const pr = { k: "price", f: "close" }, op = a.cond || "cross";
    if (a.kind === "ind") return [{ tf: a.tf || "15m", a: { k: "ind", n: "RSI", i: { len: +((a.p1 || {}).len || 14) }, p: "rsi", l: "RSI " + ((a.p1 || {}).len || 14) }, op, b: { k: "num", v: +a.value } }];
    if (a.kind === "line" && a.p1 && a.p1.t1) return [{ a: pr, op, b: { k: "line", t1: a.p1.t1, v1: a.p1.v1, t2: a.p1.t2, v2: a.p1.v2 } }];
    return [{ a: pr, op, b: { k: "num", v: +a.value } }];
  }
  const alertText = (a, d) => condsOf(a).map(c => describe(c, d)).join(a.logic === "any" ? " o " : " y ");
  const lineAt = (o, t) => +o.t1 === +o.t2 ? +o.v1 : +o.v1 + (+o.v2 - +o.v1) * (t - +o.t1) / (+o.t2 - +o.t1);

  /* ---------- la línea de cada alerta en el gráfico ---------- */
  KC.registerOverlay({
    name: "tkAlertLine", totalStep: 1, lock: true, needDefaultPointFigure: false, needDefaultXAxisFigure: false, needDefaultYAxisFigure: false,
    createPointFigures: ({ coordinates: c, bounding: b, overlay: o }) => {
      if (!c.length) return []; const y = c[0].y, dark = U.CDARK, off = o.extendData && o.extendData.off, col = off ? (dark ? "#6b7280" : "#9aa1ad") : ((U.CFG || {}).alertCol || (dark ? "#5fd4c0" : "#0e8f7e")), t = (o.extendData && o.extendData.t) || "Alerta";
      return [{ type: "line", ignoreEvent: true, attrs: { coordinates: [{ x: 0, y }, { x: b.width, y }] }, styles: { color: col, size: 1, style: "dashed", dashedValue: [2, 4] } },
        { type: "text", ignoreEvent: true, attrs: { x: b.width - 8, y, text: t, align: "right", baseline: "middle" }, styles: { color: col, size: 10.5, family: "Inter, sans-serif", backgroundColor: dark ? "#16161d" : "#ffffff", borderColor: col, borderSize: 1, borderRadius: 4, paddingLeft: 6, paddingRight: 6, paddingTop: 3, paddingBottom: 3 } }];
    }
  });

  /* ---------- datos ---------- */
  const ALR = { list: null, ev: [], loading: false, subs: new Set(), caps: null };
  async function loadAlerts(force) {
    const A = APP(); if (!A || !A.S.user || (ALR.loading && !force)) return; ALR.loading = true;
    try {
      const [a, e] = await Promise.all([A.sb.from("alerts").select("*").order("created_at", { ascending: false }).limit(1000), A.sb.from("alert_events").select("*").order("created_at", { ascending: false }).limit(40)]);
      if (!a.error) ALR.list = a.data || []; if (!e.error) ALR.ev = e.data || [];
    } catch (er) { /* sin conexión */ }
    ALR.loading = false; ALR.subs.forEach(f => { try { f(); } catch (er) { /* gráfico cerrado */ } });
  }
  window.tkAlertsChanged = () => loadAlerts(true);
  async function caps() {
    if (ALR.caps) return ALR.caps; const A = APP();
    try { const { data, error } = await A.sb.rpc("alert_caps"); ALR.caps = !error && data ? data : { email: false }; } catch (e) { ALR.caps = { email: false }; }
    return ALR.caps;
  }
  const watchList = () => { try { return (window.tkWatchList ? window.tkWatchList() : []).filter(symOk).slice(0, 50); } catch (e) { return []; } };
  /* las alertas de la lista de seguimiento siguen a la lista */
  window.tkAlertsWatch = async () => {
    const A = APP(); if (!A || !A.S.user) return; const syms = watchList(); if (!syms.length) return;
    if (ALR.list === null) await loadAlerts(true);
    const mine = (ALR.list || []).filter(a => a.list_id === "watch" && JSON.stringify(a.syms || []) !== JSON.stringify(syms));
    for (const a of mine) await A.sb.from("alerts").update({ syms }).eq("id", a.id);
    if (mine.length) loadAlerts(true);
  };
  const call = async body => { const A = APP(); const { data, error } = await A.sb.functions.invoke("alertas", { body });
    if (error) { let m = error.message || "No respondió"; try { const j = await error.context.json(); if (j && j.error) m = j.error; } catch (e) { /* sin detalle */ } throw new Error(m); }
    return data; };

  const LINES = ["segment", "rayLine", "straightLine", "horizontalStraightLine", "horizontalRayLine", "priceLine", "tkInfoLine", "tkArrow"];
  window.TkChartExt2 = (window.TkChartExt2 || []).concat([(me, X, HK) => {
    const { st, ch, $ } = X, A = APP(); if (!A) return;
    const top = $(".gx-top"), sp = top && top.querySelector(".gx-sp");
    if (sp) { const b = document.createElement("button"); b.type = "button"; b.className = "gx-tb"; b.dataset.alr = "1"; b.title = "Crear una alerta (Alt + A)"; b.innerHTML = I(IC.bell, 17) + "<span>Alerta</span>"; top.insertBefore(b, top.querySelector(".gx-alslot") || sp); b.addEventListener("click", e => { e.stopPropagation(); dialog(); }); }
    const F = $(".gx-float"); if (F) { const b = document.createElement("button"); b.type = "button"; b.className = "gx-tb gx-ic"; b.title = "Alerta en este dibujo"; b.setAttribute("aria-label", "Alerta en este dibujo"); b.innerHTML = I(IC.bell, 17); const del = F.querySelector('[data-fa="del"]'); F.insertBefore(b, del); b.addEventListener("click", e => { e.stopPropagation(); dialog({ fromSel: true }); }); }
    const dg = () => X.digits(), fmtP = v => nf(v, dg());

    function paintLines() {
      try { ch.removeOverlay({ groupId: "alerts" }); } catch (e) { /* nada */ }
      if ((U.CFG || {}).showAlerts === false) return;
      const allA = (U.CFG || {}).alertActive === false, l = ch.getDataList(); if (!l.length) return;
      (ALR.list || []).filter(a => (a.active || allA) && !(a.syms && a.syms.length) && a.sym === st.sym).forEach(a => {
        condsOf(a).forEach(c => {
          if (!c.a || c.a.k !== "price" || c.a.f === "volume" || MOVE.has(c.op)) return;
          [c.b, CHAN.has(c.op) ? c.b2 : null].forEach(o => {
            if (!o) return; const v = o.k === "num" ? +o.v : o.k === "line" ? lineAt(o, Date.now()) : null; if (v == null || !isFinite(v)) return;
            try { ch.createOverlay({ name: "tkAlertLine", groupId: "alerts", lock: true, points: [{ timestamp: l[l.length - 1].timestamp, value: v }], extendData: { t: (a.name ? a.name + " · " : a.active ? "Alerta " : "Saltó ") + fmtP(v) + (o.k === "line" ? " · línea" : ""), off: !a.active } }); } catch (e) { /* fuera */ }
          });
        });
      });
    }
    const paintAll = () => { paintLines(); HK.repaint && HK.repaint(); };
    { const pr = HK.onRestyle; HK.onRestyle = () => { pr && pr(); paintLines(); }; }
    ALR.subs.add(paintAll);
    { const pd = HK.destroy; HK.destroy = () => { ALR.subs.delete(paintAll); pd && pd(); }; }
    { const pd = HK.onData; HK.onData = () => { pd && pd(); setTimeout(paintLines, 200); }; }
    if (ALR.list === null) loadAlerts(); else setTimeout(paintLines, 500);
    const selLine = () => { if (!st.sel) return null; const o = ch.getOverlays({ id: st.sel })[0]; return o && LINES.includes(o.name) && o.points.length ? o : null; };

    /* ===== lo que se puede vigilar en este gráfico ===== */
    /* indicador sobre indicador: la fuente «ind:<id>:<línea>» viaja al servidor con lo que necesita para calcularla */
    const deref = (I, S, depth) => { const o = Object.assign({}, I); (S.inputs || []).forEach(q => { const v = o[q.id]; if (q.t !== "src" || typeof v !== "string" || !v.startsWith("ind:")) return;
      const [, id, plot] = v.split(":"), y = (X.activeInd() || []).find(z => z.id === id); if (!y || !window.TkInd || !TkInd.has(y.n) || depth > 3) { o[q.id] = "close"; return; }
      const SY = TkInd.SPECS[y.n]; o[q.id] = { n: y.n, i: deref(TkInd.inputsOf(SY, y), SY, depth + 1), p: plot }; }); return o; };
    function sources(extra) {
      const src = new Map(), groups = [];
      const add = (g, key, label, op, more) => { src.set(key, Object.assign({ label, op }, more || {})); g.items.push(key); };
      const gp = { name: "Precio", items: [], levels: [] }; groups.push(gp);
      PRICE.forEach(([f, l]) => add(gp, "p:" + f, l, { k: "price", f }, { pr: f !== "volume" }));
      const objs = (() => { try { return ch.getIndicators() || []; } catch (e) { return []; } })();
      (X.activeInd() || []).forEach((x, k) => {
        if (window.TkInd && TkInd.has(x.n)) {
          const S = TkInd.SPECS[x.n]; if (!S || S.noScale) return;
          const sty = TkInd.styleOf(S, x), inp = deref(TkInd.inputsOf(S, x), S, 0), lab = TkInd.label(x) || S.short, pr = !!(S.ov || x.ov) || S.prec === "price" || S.prec === "price+";
          const smooth = inp.maType && inp.maType !== "None", plots = S.plots.filter(p => sty.p[p.id] && sty.p[p.id].on && !(p.c == null && p.cols && p.cols.length === 1) && (p.id === "sm" ? smooth : p.id === "bbu" || p.id === "bbl" ? inp.maType === "SMA + Bollinger Bands" : true)); if (!plots.length) return;
          const g = { name: lab, items: [], k, levels: S.hlines.filter(h => sty.h[h.id] && sty.h[h.id].on).map(h => [h.t, +sty.h[h.id].v]) }; groups.push(g);
          plots.forEach((p, j) => { const t = plots.length === 1 || p.t === S.short || (j === 0 && !plots.some(q => q.t === S.short)) ? lab : lab + " · " + p.t; add(g, "i:" + x.id + ":" + p.id, t, { k: "ind", n: x.n, i: inp, p: p.id, l: t, pr }, { pr, k }); });
        } else if (LEG[x.n]) {
          const o = objs.find(y => y.name === x.n), lp = ((o && o.calcParams && o.calcParams.length) ? o.calcParams : (x.p && x.p.length ? x.p : LEG[x.n].p)).map(Number);
          const keys = LEG[x.n].keys(lp), lab = x.n + " " + lp.join(" "), pr = !!LEG[x.n].ov, g = { name: lab, items: [], k, levels: [] }; groups.push(g);
          keys.forEach(([id, t]) => { const tt = keys.length > 1 ? lab + " · " + t : lab; add(g, "l:" + k + ":" + id, tt, { k: "ind", n: x.n, lp, p: id, l: tt, pr }, { pr, k }); });
        }
      });
      const gd = { name: "Dibujo", items: [], levels: [] }, gx = { name: "De esta alerta", items: [], levels: [] };
      (extra || []).forEach(([key, label, op]) => { if (!src.has(key)) add(key === "line" ? gd : gx, key, label, op, { pr: isPr(op) }); });
      if (gd.items.length) groups.push(gd); if (gx.items.length) groups.push(gx);
      return { src, groups };
    }
    const defTf = (tf => tfMs(tf) ? tf : /M$/.test(tf) ? "1w" : /^\d+d$/.test(tf) ? "1d" : /^\d+w$/.test(tf) ? "1w" : "1m")(st.tf);

    /* ===== la ventana ===== */
    function dialog(o) {
      o = o || {}; const edit = o.edit || null, px = st.price || (st.lastBar && st.lastBar.close) || 0;
      if (!edit && U.isExpr && U.isExpr(st.sym)) { X.hint("Las alertas no funcionan con spreads: ponla en uno de sus mercados."); setTimeout(() => X.hint(""), 3500); return; }
      let ln = o.fromSel ? selLine() : null;
      if (o.fromSel && !ln) { X.hint("Elige antes una línea (tendencia, horizontal o rayo) para ponerle una alerta."); setTimeout(() => X.hint(""), 3000); return; }
      const extra = [];
      if (ln) { const a0 = ln.points[0], a1 = ln.points[1] || a0, flat = /^horizontal|priceLine/.test(ln.name) || a0.value === a1.value || ln.points.length < 2;
        if (!flat) extra.push(["line", "Tu línea", { k: "line", t1: a0.timestamp, v1: a0.value, t2: a1.timestamp, v2: a1.value, l: "tu línea" }]); }
      /* al editar: lo que ya no esté en el gráfico se queda como «De esta alerta» */
      const conds0 = edit ? condsOf(edit) : null;
      let { src, groups } = sources(extra);
      const keyOf = (op, tag) => {
        if (!op) return "v";
        if (op.k === "num") return "v";
        if (op.k === "price") return "p:" + (op.f || "close");
        for (const [key, s] of src) if (s.op.k === op.k && op.k === "ind" && s.op.n === op.n && s.op.p === op.p && JSON.stringify(s.op.i || null) === JSON.stringify(op.i || null) && JSON.stringify(s.op.lp || null) === JSON.stringify(op.lp || null)) return key;
        const key = "s:" + tag; extra.push([key, op.l || (op.k === "line" ? "Tu línea" : op.n + " · " + op.p), op]); return key;
      };
      if (conds0) { conds0.forEach((c, k) => { keyOf(c.a, k + "a"); keyOf(c.b, k + "b"); keyOf(c.b2, k + "c"); }); ({ src, groups } = sources(extra)); }
      const blank = () => ({ tf: defTf, a: "p:close", op: "cross", b: "v", v: px, b2: "v", v2: px, n: 1 });
      const f = { tab: "set", scope: edit ? (edit.list_id === "watch" || (edit.syms && edit.syms.length) ? "watch" : "sym") : "sym", logic: edit ? edit.logic || "all" : "all", freq: edit ? edit.freq : "once",
        exp: edit && edit.expires ? new Date(new Date(edit.expires).getTime() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : "", expk: edit && edit.expires ? "d" : "",
        name: edit ? edit.name || "" : "", msg: edit ? ((edit.notify || {}).msg || "") : "",
        nt: Object.assign({ toast: true, sound: false, push: true, email: false, hook: false, webhook: "" }, edit ? edit.notify || {} : {}), conds: [], probe: "", busy: false };
      if (edit && f.nt.webhook) f.nt.hook = true;
      if (conds0) f.conds = conds0.map((c, k) => ({ tf: c.tf || edit.tf || defTf, a: keyOf(c.a, k + "a"), op: c.op, b: keyOf(c.b, k + "b"), v: c.b && c.b.k === "num" ? +c.b.v : px, b2: keyOf(c.b2, k + "c"), v2: c.b2 && c.b2.k === "num" ? +c.b2.v : px, n: c.n || 1 }));
      else {
        const c = blank();
        if (o.value != null && isFinite(o.value)) c.v = c.v2 = +o.value;
        if (ln) { if (src.has("line")) c.b = "line"; else c.v = c.v2 = +ln.points[0].value; }
        if (o.ind != null) { const g = groups.find(x => x.k === o.ind); if (g && g.items.length) { c.a = g.items[0]; c.v = g.levels.length ? g.levels[0][1] : 0; c.v2 = g.levels.length > 1 ? g.levels[g.levels.length - 1][1] : 0; } }
        f.conds = [c];
      }
      const wl = watchList();
      const prOf = key => key === "v" ? null : (src.get(key) || {}).pr;
      const dOf = c => (prOf(c.a) || (c.b !== "v" && prOf(c.b))) ? dg() : 2;
      const sel = (attr, val, opts, cls) => `<select class="gx-in ${cls || ""}" ${attr}>${opts.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(val) ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
      const srcSel = (attr, val, withV) => `<select class="gx-in gal-s" ${attr}>${withV ? `<option value="v"${val === "v" ? " selected" : ""}>Valor</option>` : ""}${groups.map(g => `<optgroup label="${esc(g.name)}">${g.items.map(key => `<option value="${esc(key)}"${key === val ? " selected" : ""}>${esc(src.get(key).label)}</option>`).join("")}</optgroup>`).join("")}</select>`;
      const tfOpts = () => { const l = TFS.slice(); f.conds.forEach(c => { if (!l.includes(c.tf)) l.push(c.tf); }); if (!l.includes(defTf)) l.push(defTf); return l.map(t => [t, tfTxt(t)]); };
      const levelsOf = key => { const s = src.get(key); if (!s || s.k == null) return []; const g = groups.find(x => x.k === s.k); return g ? g.levels : []; };
      const target = (c, k, which) => { const bk = which === 2 ? "b2" : "b", vk = which === 2 ? "v2" : "v", lv = levelsOf(c.a);
        return `<div class="gal-t">${srcSel(`data-c="${bk}" data-k="${k}" aria-label="${which === 2 ? "Límite inferior" : CHAN.has(c.op) ? "Límite superior" : "Destino"}"`, c[bk], true)}${c[bk] === "v" ? `<input class="tvd-num gal-v" data-c="${vk}" data-k="${k}" inputmode="decimal" aria-label="Valor" value="${esc(nIn(c[vk], dOf(c) + 1))}">` : ""}</div>
          ${c[bk] === "v" && lv.length ? `<div class="gal-lv">${lv.map(([t, v]) => `<button type="button" data-lv="${esc(v)}" data-lvt="${vk}" data-k="${k}" title="${esc(t)}">${esc(nIn(v, 4))}</button>`).join("")}</div>` : ""}`; };
      const condHtml = (c, k) => `<div class="gal-c" data-k="${k}">
          <div class="gal-ch"><b>${f.conds.length > 1 ? "Condición " + (k + 1) : "Condición"}</b><span class="tvd-sp"></span><label class="gal-tfl">Marco ${sel(`data-c="tf" data-k="${k}" aria-label="Marco de la condición"`, c.tf, tfOpts(), "gal-tf")}</label>${f.conds.length > 1 ? `<button type="button" class="tvd-x gal-del" data-cdel="${k}" title="Quitar esta condición" aria-label="Quitar la condición ${k + 1}">${I(IC.x, 15)}</button>` : ""}</div>
          ${srcSel(`data-c="a" data-k="${k}" aria-label="Origen"`, c.a, false)}
          ${sel(`data-c="op" data-k="${k}" aria-label="Operador"`, c.op, OPS, "gal-s")}
          ${MOVE.has(c.op) ? `<div class="gal-t gal-mv"><input class="tvd-num gal-v" data-c="v" data-k="${k}" inputmode="decimal" aria-label="${PCT.has(c.op) ? "Porcentaje" : "Cantidad"}" value="${esc(nIn(c.v, PCT.has(c.op) ? 2 : dOf(c) + 1))}"><span>${PCT.has(c.op) ? "% en" : "en"}</span><input class="tvd-num gal-n" data-c="n" data-k="${k}" inputmode="numeric" aria-label="Velas" value="${esc(c.n)}"><span>${+c.n === 1 ? "vela" : "velas"}</span></div>`
            : CHAN.has(c.op) ? `<div class="gal-cl">Límite superior</div>${target(c, k, 1)}<div class="gal-cl">Límite inferior</div>${target(c, k, 2)}` : target(c, k, 1)}
        </div>`;
      const pushNote = () => window.tkPushState ? window.tkPushState() : "";
      const body = () => {
        if (f.tab === "not") {
          const cp = ALR.caps || { email: false };
          return `<label class="tvd-chk"><input type="checkbox" data-n="toast"${f.nt.toast ? " checked" : ""}><span>Ventana en Tickora</span></label>
            <label class="tvd-chk"><input type="checkbox" data-n="sound"${f.nt.sound ? " checked" : ""}><span>Sonido</span></label>
            <label class="tvd-chk"><input type="checkbox" data-n="push"${f.nt.push ? " checked" : ""}><span>Notificación en tus dispositivos</span></label>
            <div class="tvd-note gal-in">${pushNote() || "Llega aunque tengas Tickora cerrado, en los dispositivos donde actives los avisos."}</div>
            <label class="tvd-chk"><input type="checkbox" data-n="email"${f.nt.email && cp.email ? " checked" : ""}${cp.email ? "" : " disabled"}><span>Correo a tu cuenta</span></label>
            <div class="tvd-note gal-in">${cp.email ? `Como mucho 100 al día. <button type="button" class="gal-lnk" data-tmail>Mandar un correo de prueba</button> <span data-tmailr></span>` : "El correo aún no está activado en Tickora. Las demás formas de aviso funcionan."}</div>
            <label class="tvd-chk"><input type="checkbox" data-n="hook"${f.nt.hook ? " checked" : ""}><span>Webhook</span></label>
            ${f.nt.hook ? `<div class="gal-hook"><input class="tvd-num" data-n="webhook" inputmode="url" maxlength="500" placeholder="https://…" aria-label="Dirección del webhook" value="${esc(f.nt.webhook)}"><button type="button" class="gx-btn" data-thook>Probar</button></div><div class="tvd-note gal-in" data-thookr></div>` : ""}
            <div class="tvd-note">El webhook recibe un POST con el mensaje de la alerta; si el mensaje es JSON, va como JSON. Solo direcciones públicas, con los puertos 80 o 443, como en TradingView.</div>
            <div class="tvd-note">Cada vez que salta queda en «Últimos avisos» del panel de alertas.</div>`;
        }
        const multi = f.conds.length > 1;
        return `<div class="tvd-row"><span class="tvd-l">Mercado</span><span class="tvd-c">${sel('data-f="scope" aria-label="Mercado"', f.scope, [["sym", st.sym]].concat(wl.length ? [["watch", "Lista de seguimiento (" + wl.length + ")"]] : []), "tvd-sel")}</span></div>
          ${f.scope === "watch" ? `<div class="tvd-note">Salta por cada mercado de tu lista, una vez por mercado. Si añades o quitas mercados de la lista, la alerta los sigue (hasta 50).</div>` : ""}
          ${f.conds.map(condHtml).join("")}
          ${f.conds.length < 5 ? `<button type="button" class="gal-add" data-cadd>${I(IC.plus, 15)} Añadir condición</button>` : ""}
          ${multi ? `<div class="tvd-row"><span class="tvd-l">Salta cuando se cumplan</span><span class="tvd-c"><span class="gx-seg gal-seg"><button type="button" data-logic="all" aria-pressed="${f.logic === "all"}">Todas</button><button type="button" data-logic="any" aria-pressed="${f.logic === "any"}">Cualquiera</button></span></span></div>` : ""}
          <div class="tvd-sub">Disparador</div>
          <div class="gal-fr" role="radiogroup" aria-label="Disparador">${FREQ.map(([k, l, d]) => `<button type="button" role="radio" data-fr="${k}" aria-checked="${f.freq === k}"><b>${esc(l)}</b><span>${esc(d)}</span></button>`).join("")}</div>
          <div class="tvd-row"><span class="tvd-l">Caducidad</span><span class="tvd-c">${sel('data-f="expk" aria-label="Caducidad"', f.expk, [["", "Sin caducidad"], ["d", "Hasta una fecha"]], "tvd-sel")}${f.expk ? `<input type="datetime-local" class="tvd-num" data-f="exp" aria-label="Fecha de caducidad" value="${esc(f.exp)}">` : ""}</span></div>
          <div class="tvd-sub">Mensaje</div>
          <input class="tvd-num gal-w" data-f="name" maxlength="80" aria-label="Nombre de la alerta" placeholder="Nombre de la alerta (opcional)" value="${esc(f.name)}">
          <textarea class="tvd-ta" data-f="msg" maxlength="2000" rows="3" aria-label="Mensaje" placeholder="${esc(autoTxt())}">${esc(f.msg)}</textarea>
          <div class="tvd-note">Si lo dejas vacío, el aviso dice el mercado, la condición y el precio. Marcadores como en TradingView: {{ticker}}, {{close}}, {{open}}, {{high}}, {{low}}, {{volume}}, {{interval}}, {{time}}, {{timenow}} y {{plot_0}}, {{plot_1}}… (las líneas del primer indicador).</div>
          ${/publico/.test((st.prov || {}).id || "") || /mt5/i.test((st.prov || {}).id || "") ? `<div class="tvd-note">Se comprueba con el precio público de contado${/mt5/i.test((st.prov || {}).id || "") ? ", que puede ser algo distinto del de tu bróker" : " (el mismo que ves en el gráfico)"}.</div>` : ""}`;
      };
      const built = () => {
        const opOf = key => { const s = src.get(key); return s ? JSON.parse(JSON.stringify(s.op)) : null; };
        const num = v => ({ k: "num", v: +v });
        return f.conds.map(c => {
          const out = { tf: c.tf, a: opOf(c.a), op: c.op };
          if (MOVE.has(c.op)) { out.b = num(c.v); out.n = Math.max(1, Math.min(500, Math.round(+c.n || 1))); }
          else { out.b = c.b === "v" ? num(c.v) : opOf(c.b); if (CHAN.has(c.op)) out.b2 = c.b2 === "v" ? num(c.v2) : opOf(c.b2); }
          return out;
        });
      };
      const autoTxt = () => { try { return (f.scope === "watch" ? "{{ticker}}" : st.sym) + ": " + built().map(c => describe(c, dg())).join(f.logic === "any" ? " o " : " y ") + " · ahora …"; } catch (e) { return ""; } };
      const problem = () => {
        for (const [k, c] of f.conds.entries()) {
          const n = f.conds.length > 1 ? " de la condición " + (k + 1) : "";
          if (!src.get(c.a)) return "Elige el origen" + n + ".";
          const vals = MOVE.has(c.op) ? [c.v] : [c.b === "v" ? c.v : 0].concat(CHAN.has(c.op) && c.b2 === "v" ? [c.v2] : []);
          if (vals.some(v => v === "" || !isFinite(v))) return "Falta el valor" + n + ".";
          if (MOVE.has(c.op) && !(+c.v > 0)) return "La cantidad" + n + " tiene que ser mayor que cero.";
          if (!MOVE.has(c.op) && c.b !== "v" && !src.get(c.b)) return "Elige el destino" + n + ".";
        }
        if (f.expk && !(f.exp && new Date(f.exp).getTime() > Date.now())) return "La fecha de caducidad tiene que ser futura.";
        if (f.nt.hook && !/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(f.nt.webhook.trim())) return "Escribe la dirección del webhook (https://…).";
        if (f.scope === "watch" && !wl.length) return "Tu lista de seguimiento está vacía.";
        return "";
      };
      const paint = () => {
        X.openModal(`<div class="tvd" role="dialog" aria-label="${edit ? "Editar alerta" : "Crear alerta"}">
          <div class="tvd-h"><h3 class="tvd-t"><span>${edit ? "Editar alerta" : "Crear alerta en " + esc(f.scope === "watch" ? "tu lista" : st.sym)}</span></h3><button type="button" class="tvd-x" data-x aria-label="Cerrar">${I(IC.x, 18)}</button></div>
          <div class="tvd-tabs" role="tablist"><button type="button" role="tab" data-tab="set" aria-selected="${f.tab === "set"}">Ajustes</button><button type="button" role="tab" data-tab="not" aria-selected="${f.tab === "not"}">Avisos</button></div>
          <div class="tvd-b">${body()}<div class="gal-probe" role="status" aria-live="polite">${f.tab === "set" ? f.probe : ""}</div></div>
          <div class="tvd-f"><button type="button" class="tvd-tplb" data-probe${f.busy ? " disabled" : ""}><span>Comprobar<span class="gal-lg"> ahora</span></span></button><span class="tvd-sp"></span><button type="button" class="tvd-cn" data-x>Cancelar</button><button type="button" class="tvd-ok" data-go>${edit ? "Guardar" : "Crear"}</button></div>
        </div>`, () => { const D = $(".gx-dlg"); D.classList.add("tvdlg", "gal-dlg"); D.onclick = onClick; D.onchange = onChange; D.oninput = onInput; });
      };
      const keep = fn => {
        const b = $(".tvd-b"), y = b ? b.scrollTop : 0, ae = document.activeElement, D = $(".gx-dlg");
        const sel = ae && D && D.contains(ae) ? ["c", "k", "f", "n", "tab", "fr", "logic", "cadd", "probe", "tmail", "thook", "lv", "go"].filter(k => ae.dataset[k] != null).map(k => `[data-${k.replace(/[A-Z]/g, m => "-" + m.toLowerCase())}="${String(ae.dataset[k]).replace(/"/g, '\\"')}"]`).join("") : "";
        fn(); const b2 = $(".tvd-b"); if (b2) b2.scrollTop = y;
        if (sel) { const el = $(".gx-dlg " + sel); if (el && el.focus) el.focus({ preventScroll: true }); }
      };
      const onInput = e => { const t = e.target;
        if (t.dataset.f === "name" || t.dataset.f === "msg") f[t.dataset.f] = t.value;
        else if (t.dataset.n === "webhook") f.nt.webhook = t.value;
        else if (t.dataset.c && t.dataset.k != null && ["v", "v2", "n"].includes(t.dataset.c)) { const c = f.conds[+t.dataset.k]; if (c) c[t.dataset.c] = t.dataset.c === "n" ? Math.round(parseN(t.value)) : parseN(t.value); } };
      const onChange = e => { const t = e.target;
        if (["v", "v2", "n"].includes(t.dataset.c) || ["name", "msg"].includes(t.dataset.f) || t.dataset.n === "webhook") return; // ya lo guarda onInput: sin repintar, para no perder el campo siguiente
        if (t.dataset.f === "scope") { f.scope = t.value; keep(paint); return; }
        if (t.dataset.f === "expk") { f.expk = t.value; if (f.expk && !f.exp) f.exp = new Date(Date.now() + 7 * 864e5 - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16); keep(paint); return; }
        if (t.dataset.f === "exp") { f.exp = t.value; return; }
        if (t.dataset.n && t.type === "checkbox") { f.nt[t.dataset.n] = t.checked; if (t.dataset.n === "hook") keep(paint); return; }
        const k = t.dataset.k != null ? +t.dataset.k : -1, c = f.conds[k]; if (!c || !t.dataset.c) return;
        const was = c.a;
        if (["tf", "a", "op", "b", "b2"].includes(t.dataset.c)) c[t.dataset.c] = t.value;
        if (t.dataset.c === "a" && was !== c.a) { const lv = levelsOf(c.a), s = src.get(c.a); if (lv.length) { c.v = lv[0][1]; c.v2 = lv[lv.length - 1][1]; } else if (s && s.pr && !prOf(was)) { c.v = c.v2 = px; } else if (s && !s.pr && prOf(was)) { c.v = c.v2 = 0; } }
        if (t.dataset.c === "op" && MOVE.has(c.op)) { c.v = PCT.has(c.op) ? 1 : +(px * 0.002).toPrecision(2); c.n = c.n || 1; }
        if (t.dataset.c === "op" && CHAN.has(c.op) && c.b === "v" && c.b2 === "v" && +c.v === +c.v2) { const lv = levelsOf(c.a); // un canal con los dos límites iguales no sirve: arriba y abajo del valor
          if (lv.length > 1) { c.v = Math.max(...lv.map(z => z[1])); c.v2 = Math.min(...lv.map(z => z[1])); } else { const w = Math.abs(+c.v || px) * 0.002 || 1, d = dOf(c); c.v = +(+c.v + w).toFixed(d); c.v2 = +(+c.v2 - w).toFixed(d); } }
        f.probe = ""; keep(paint); };
      const onClick = async e => {
        const b = e.target.closest("button"); if (!b) return;
        if (b.dataset.x != null) { X.closeModal(); return; }
        if (b.dataset.tab) { f.tab = b.dataset.tab; if (f.tab === "not" && !ALR.caps) caps().then(() => { if (f.tab === "not") keep(paint); }); paint(); return; }
        if (b.dataset.cadd != null) { if (f.conds.length < 5) { const c = blank(); c.tf = f.conds[f.conds.length - 1].tf; f.conds.push(c); } f.probe = ""; keep(paint); return; }
        if (b.dataset.cdel != null) { f.conds.splice(+b.dataset.cdel, 1); f.probe = ""; keep(paint); return; }
        if (b.dataset.logic) { f.logic = b.dataset.logic; keep(paint); return; }
        if (b.dataset.fr) { f.freq = b.dataset.fr; keep(paint); return; }
        if (b.dataset.lv != null) { const c = f.conds[+b.dataset.k]; if (c) c[b.dataset.lvt] = +b.dataset.lv; f.probe = ""; keep(paint); return; }
        if (b.hasAttribute("data-push")) { window.tkPushOn && window.tkPushOn().then(() => keep(paint)); return; }
        if (b.hasAttribute("data-tmail")) { const r = $("[data-tmailr]"); if (r) r.textContent = "Mandando…";
          try { const d = await call({ test: "email" }); if (r) r.textContent = d.status === "ok" ? "Enviado: mira tu correo." : "No se pudo: " + d.status; } catch (er) { if (r) r.textContent = er.message; } return; }
        if (b.hasAttribute("data-thook")) { const r = $("[data-thookr]"), url = f.nt.webhook.trim(); if (!url) { if (r) r.textContent = "Escribe antes la dirección."; return; } if (r) r.textContent = "Mandando…";
          try { const d = await call({ test: "webhook", url, msg: f.msg || "", sym: f.scope === "watch" ? (wl[0] || st.sym) : st.sym, tf: f.conds[0].tf, d: dg() });
            if (r) r.textContent = /^2\d\d$/.test(d.status) ? "Respondió " + d.status + ": llegó bien." : /^\d{3}$/.test(d.status) ? "Respondió " + d.status + ": la dirección existe pero no lo aceptó." : "No se pudo: " + d.status; }
          catch (er) { if (r) r.textContent = er.message; } return; }
        if (b.hasAttribute("data-probe")) {
          const why = problem(); if (why) { f.probe = `<p>${esc(why)}</p>`; keep(paint); return; }
          f.busy = true; f.probe = "<p>Comprobando con los datos del servidor…</p>"; keep(paint);
          try {
            const conds = built(), syms = f.scope === "watch" ? wl.slice(0, 10) : [st.sym];
            const d = await call({ probe: { syms, conds, logic: f.logic, tf: conds[0].tf, freq: f.freq } });
            f.probe = (d.res || []).map(r => {
              const items = (r.items || []).map((it, k) => { const c = conds[k], da = isPr(c.a) ? dg() : 2, db = isPr(c.b) || isPr(c.a) ? dg() : 2;
                return `<li>${conds.length > 1 ? `<b>${k + 1}.</b> ` : ""}${esc(oTxt(c.a, dg(), isPr(c.a)))}: ${esc(nf(it.a, da))}${c.b && c.b.k !== "num" && !MOVE.has(c.op) ? ` · ${esc(oTxt(c.b, dg(), true))}: ${esc(nf(it.b, db))}` : ""}${CHAN.has(c.op) && c.b2 && c.b2.k !== "num" ? ` · ${esc(oTxt(c.b2, dg(), true))}: ${esc(nf(it.b2, db))}` : ""} — ${it.ok ? "se cumple" : "no se cumple"}</li>`; }).join("");
              return `<div class="gal-pr"><b>${esc(r.sym)}: ${r.ok ? "se cumpliría ahora" : r.bars ? "ahora no se cumple" : "sin datos de este mercado"}</b>${r.bars ? `<ul>${items}</ul>` : ""}</div>`;
            }).join("") + `<p class="tvd-note">Con ${esc(((d.res || [])[0] || {}).src || "el precio público")}${f.freq === "close" ? ", en la última vela cerrada" : ", con la vela de ahora"}.</p>`;
          } catch (er) { f.probe = `<p>No se pudo comprobar: ${esc(er.message)}</p>`; }
          f.busy = false; keep(paint); const pe = $(".gal-probe"); if (pe && pe.scrollIntoView) pe.scrollIntoView({ block: "nearest" }); return;
        }
        if (b.dataset.go != null) {
          const why = problem(); if (why) { f.probe = `<p>${esc(why)}</p>`; if (f.tab !== "set" && !/webhook/.test(why)) f.tab = "set"; keep(paint); return; }
          b.disabled = true;
          const conds = built(), list = f.scope === "watch", firstNum = conds.map(c => c.b).find(x => x && x.k === "num");
          const notify = { toast: !!f.nt.toast, sound: !!f.nt.sound, push: !!f.nt.push, email: !!(f.nt.email && (ALR.caps || {}).email) };
          if (f.nt.hook && f.nt.webhook.trim()) notify.webhook = f.nt.webhook.trim(); if (f.msg.trim()) notify.msg = f.msg.trim();
          const row = { sym: list ? "Lista" : st.sym, syms: list ? wl : null, list_id: list ? "watch" : null, kind: "pro", cond: conds[0].op, tf: conds[0].tf, freq: f.freq, logic: conds.length > 1 ? f.logic : "all",
            name: f.name.trim() || null, conds, notify, expires: f.expk && f.exp ? new Date(f.exp).toISOString() : null, p1: { d: dg() }, value: firstNum ? firstNum.v : null, note: null,
            active: true, state: list || !px || /mt5/i.test((st.prov || {}).id || "") ? {} : { [st.sym]: { p: px } }, last_check: null, last_price: list ? null : px || null }; // con MT5 el precio de tu bróker no es el del servidor
          const q = edit ? A.sb.from("alerts").update(row).eq("id", edit.id) : A.sb.from("alerts").insert(row);
          const { error } = await q;
          if (error) { f.probe = `<p>No se pudo guardar: ${esc(error.message)}</p>`; b.disabled = false; keep(paint); return; }
          X.closeModal(); X.hint(edit ? "Alerta guardada." : "Alerta creada. Se comprueba cada minuto en el servidor, aunque cierres Tickora."); setTimeout(() => X.hint(""), 3500);
          if (ln && !edit && ln.points.length > 1 && conds.some(c => [c.a, c.b, c.b2].some(z => z && z.k === "line")) && X.anchor) X.anchor(ln.id, extra[0][2]); // la línea se queda pegada a los precios de su alerta
          loadAlerts(true); if (notify.push) window.tkPushOffer && window.tkPushOffer();
        }
      };
      if (!ALR.caps) caps();
      paint();
    }
    HK.alertDialog = dialog;
    document.addEventListener("keydown", e => { if (!document.body.contains(me.el) || TK.current !== me) return; if (e.altKey && (e.key === "a" || e.key === "A" || e.code === "KeyA") && !e.target.matches("input,textarea,select")) { e.preventDefault(); dialog(); } });

    /* ===== panel de alertas (solo en el gráfico principal) ===== */
    if (me.key !== "main") return;
    const when = t => new Date(t).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    const FR_TXT = { once: "Una vez", bar: "Una vez por vela", close: "Al cierre de la vela", min: "Una vez por minuto" };
    HK.alertTab = () => { const n = (ALR.list || []).filter(a => a.active).length; return "Alertas" + (n ? " (" + n + ")" : ""); };
    HK.alertBody = () => {
      const L = ALR.list || [], ev = ALR.ev || [], push = window.tkPushState ? window.tkPushState() : "";
      const rows = L.map(a => {
        const d = a.p1 && a.p1.d != null ? a.p1.d : dg(), N = a.notify || {}, list = a.syms && a.syms.length;
        const via = ["Tickora", N.push !== false ? "notificación" : "", N.email ? "correo" : "", N.webhook ? "webhook" : ""].filter(Boolean).join(", ");
        const exp = a.expires && Date.parse(a.expires) <= Date.now();
        const state = a.active ? "Activa" + (a.fired ? " · saltó " + a.fired + (a.fired === 1 ? " vez" : " veces") : "") : exp ? "Caducada" : a.fired && a.freq === "once" ? "Saltó " + when(a.last_fired) : "Parada";
        return `<tr><td><b>${esc(list ? "Lista (" + a.syms.length + ")" : a.sym)}</b></td><td class="gal-cd">${a.name ? `<b>${esc(a.name)}</b> · ` : ""}${esc(alertText(a, d))}${a.expires && !exp ? `<small class="gx-muted"> · hasta ${esc(when(a.expires))}</small>` : ""}</td><td>${esc(FR_TXT[a.freq] || "")}</td><td>${esc(via)}</td><td>${esc(state)}</td>
          <td class="gx-pa"><button type="button" data-ale="${a.id}">Editar</button><button type="button" data-alt="${a.id}">${a.active ? "Parar" : "Activar"}</button><button type="button" data-ald="${a.id}">Borrar</button></td></tr>`;
      }).join("");
      const evs = ev.slice(0, 10).map(x => { const inf = x.info || {}, extra = [inf.webhook ? "webhook: " + (/^2\d\d$/.test(String(inf.webhook)) ? "llegó" : inf.webhook) : "", inf.email ? "correo: " + (inf.email === "ok" ? "enviado" : inf.email) : ""].filter(Boolean).join(" · ");
        return `<div class="gx-alre"><span>${esc(when(x.created_at))}</span><span>${esc(x.msg)}${extra ? `<small class="gx-muted"> · ${esc(extra)}</small>` : ""}</span></div>`; }).join("");
      return `<div class="gx-alr"><div class="gx-alrh"><button type="button" class="gx-btn gx-pri" data-pa="newalert">${I(IC.bell, 14)} Nueva alerta</button>${push}</div>
        ${L.length ? `<table><tr><th>Mercado</th><th>Condición</th><th>Disparador</th><th>Avisos</th><th>Estado</th><th></th></tr>${rows}</table>` : `<p class="gx-bpe">Aún no tienes alertas. Pulsa «Nueva alerta», la campana de arriba, Alt + A, la campana de un indicador en la leyenda o la de la barra de una línea dibujada.</p>`}
        ${evs ? `<div class="gx-mh" style="padding:10px 12px 4px">Últimos avisos</div>${evs}` : ""}</div>`;
    };
    { const prev = HK.afterPanel; HK.afterPanel = (bp, tab) => { prev && prev(bp, tab);
      bp.querySelectorAll("[data-alt]").forEach(b => b.onclick = async e => { e.stopPropagation(); const a = (ALR.list || []).find(x => x.id === b.dataset.alt); if (!a) return;
        const on = !a.active, upd = { active: on }; if (on) { upd.state = {}; upd.last_check = null; if (a.expires && Date.parse(a.expires) <= Date.now()) upd.expires = null; }
        const { error } = await A.sb.from("alerts").update(upd).eq("id", a.id); if (error) { X.hint("No se pudo: " + error.message); setTimeout(() => X.hint(""), 3000); } loadAlerts(true); });
      bp.querySelectorAll("[data-ald]").forEach(b => b.onclick = async e => { e.stopPropagation(); await A.sb.from("alerts").delete().eq("id", b.dataset.ald); loadAlerts(true); });
      bp.querySelectorAll("[data-ale]").forEach(b => b.onclick = e => { e.stopPropagation(); const a = (ALR.list || []).find(x => x.id === b.dataset.ale); if (a) dialog({ edit: a }); });
      const n = bp.querySelector('[data-pa="newalert"]'); if (n) n.onclick = e => { e.stopPropagation(); dialog(); };
      bp.querySelectorAll("[data-push]").forEach(b => b.onclick = e => { e.stopPropagation(); window.tkPushOn && window.tkPushOn().then(() => HK.repaint && HK.repaint()); });
    }; }
  }]);
})();
