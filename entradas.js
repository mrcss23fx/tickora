/* Tickora · Abrir y cerrar entradas sobre el gráfico (31-dic-2026).
   - Comprar y Vender preparan la entrada: tres líneas (entrada, stop y objetivo) que se arrastran; el lote sale solo
     de lo que arriesgas. No entra nada hasta confirmar. Mover la línea de entrada la convierte en orden límite o stop.
   - Una entrada abierta lleva en su línea el resultado y los botones: cerrar la mitad, stop a la entrada, dar la vuelta y cerrar.
   - En el móvil, los botones van abajo, a mano; en el ordenador, en la propia línea.
   Sirve para la práctica, el backtesting y tu MT5. Aquí solo están los carteles y los botones: las líneas son la figura
   «tkPosLn» (grafico.js) y lo que hace cada botón viene en su extendData.acts (grafico2.js y grafico4.js). */
(function () {
  "use strict";
  if (!window.TkChart) return;
  const U = TkChart.U;
  const nf = (v, d) => (v == null || !isFinite(v)) ? "—" : Number(v).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const SV = d => `<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = { x: SV('<path d="M5 5l10 10M15 5L5 15"/>'), rev: SV('<path d="M6 16V4M3 7l3-3 3 3M14 4v12M11 13l3 3 3-3"/>'), dn: SV('<path d="M6 8l4 4 4-4"/>'), more: SV('<path d="M5 10h.01M10 10h.01M15 10h.01" stroke-width="2.4"/>') };
  const fR = r => (r >= .05 ? "+" : r <= -.05 ? "−" : "") + nf(Math.abs(r), Math.abs(r - Math.round(r)) < .05 ? 0 : 1) + " R";
  const cash = (v, cur, sign) => { const u = TkOperar.unit(cur); v = v / u.k; cur = u.cur; let t; const a = Math.abs(v); try { t = a.toLocaleString("es-ES", { style: "currency", currency: cur || "USD", currencyDisplay: "narrowSymbol", minimumFractionDigits: 0, maximumFractionDigits: a >= 100 || a % 1 < .005 ? 0 : 2 }); } catch (e) { t = nf(a, 2) + " " + (cur || ""); } return (sign ? (v > 0 ? "+" : v < 0 ? "−" : "") : "") + t; };
  const tone = r => r >= .05 ? "u" : r <= -.05 ? "d" : "n"; // a favor, en contra o casi igual
  const KIND = { mkt: "A mercado", lim: "Límite", stp: "Stop" };

  const ext = (me, X, HK) => {
    if (me.key !== "main") return;
    const { st, ch, R } = X, canvas = X.$(".gx-canvas"), dom = X.$(".gx-chart"), PANE = { paneId: "candle_pane", absolute: true };
    HK.pills = true;
    const lay = document.createElement("div"); lay.className = "en-lay"; canvas.appendChild(lay);
    const card = document.createElement("div"); card.className = "en-card"; card.hidden = true; canvas.appendChild(card);
    let D = null, sel = null, drag = null, alive = true, raf = 0, photo = false, pop = null;
    let quiet = 0; // recién confirmada: un doble clic en «Comprar» no puede caer en «Dar la vuelta» o «Cerrar»
    const say = (t, ms) => { X.hint(t); clearTimeout(say.t); say.t = setTimeout(() => X.hint(""), ms || 3500); };
    const small = () => canvas.clientWidth < 700;
    const real = () => !!(HK.qoReal && HK.qoReal.on() && HK.mt5);

    /* ===== de dónde salen el precio, el saldo y el lote: la práctica o tu MT5 ===== */
    function src() {
      if (real()) {
        const M = HK.mt5, s = M.state(), a = s.acct || {}, max = +a.max || 0, raw = (e, sl, m) => M.lots(s, e, sl, m);
        return { mt5: true, why: !s.ok ? s.why || "Tu MT5 no está listo." : a.lock ? "Tu plan lo bloquea ahora: " + a.lock : "", px: buy => { const q = M.quote(s); return q ? (buy ? q.a : q.b) : null; },
          rd: v => +(+v).toFixed(s.d != null ? s.d : X.digits()), dg: s.d != null ? s.d : X.digits(), bal: +a.bal || 0, cur: a.cur, risk: M.riskPct(), lots: (e, sl, m) => { const l = raw(e, sl, m); return l && max ? Math.min(l, max) : l; }, need: true, name: M.full ? M.full(s) : M.label(s), s,
          loss: (e, sl, l) => (M.loss ? M.loss(s, e, sl, l) : null), cap: (e, sl, m) => max && raw(e, sl, m) > max ? max : 0, check: c => (M.check ? M.check(c) : "") };
      }
      const a = HK.acct(), S = HK.sim;
      return { why: U.isExpr && U.isExpr(st.sym) ? "En un spread no se opera." : a.ch && a.ch.blocked || (a.bal > 0 ? "" : HK.noBal), px: buy => { const p = S.nowPrice(); return p == null ? null : p + (buy ? 1 : -1) * S.slipPx(); },
        rd: S.rd, dg: X.digits(), bal: a.bal, cur: a.cur, risk: a.riskPct, lots: S.lotsFor, name: a.ch ? "Reto" : "Práctica" };
    }

    /* ===== la entrada que se está preparando ===== */
    function prepare(side, price) {
      const s = src(), px = s.px(side === "buy"); if (s.why) { say(s.why, 5000); return; } if (px == null) { say("Aún no hay precio."); return; }
      if (D) cancel();
      sel = null; D = { side, kind: "mkt", e: px, risk: s.risk, sym: st.sym, d: ((HK.atr && HK.atr()) || px * 0.002) * 1.5, sT: false, tT: false, noTp: false };
      if (price != null) { D.e = s.rd(price); D.kind = kindOf(D.e, px); }
      place(); draw(); loop();
    }
    const kindOf = (e, px) => (D.side === "buy" ? e < px : e > px) ? "lim" : "stp";
    /* lo que no has movido acompaña a la entrada: stop a 1,5 ATR y objetivo a 2 R */
    function place() {
      const s = src(), k = D.side === "buy" ? 1 : -1; if (D.kind === "mkt") { const p = s.px(k > 0); if (p != null) D.e = p; }
      D.e = s.rd(D.e); if (!D.sT) D.s = s.rd(D.e - k * D.d); if (!D.tT) D.t = s.rd(D.e + 2 * k * Math.abs(D.e - D.s) || D.e);
    }
    const dpts = () => { const l = ch.getDataList(), t = l.length ? l[l.length - 1].timestamp : Date.now(); return [{ timestamp: t, value: D.e }, { timestamp: t, value: D.s }, { timestamp: t, value: D.noTp ? D.e : D.t }]; };
    const exD = () => ({ side: D.side, draft: true, pill: !photo, pend: D.kind === "mkt" ? null : D.kind, noTp: D.noTp, id: "draft", hold: on => { D && (D.hold = on); }, drop, moving });
    function draw() {
      if (!D) return; if (D.id && ch.getOverlays({ id: D.id })[0]) { ch.overrideOverlay({ id: D.id, extendData: exD(), points: dpts() }); return; }
      const evs = U.posLnEvents({ movable: () => true, onEnd: drop, onMoving: moving }), a = evs.onPressedMoveStart, b = evs.onPressedMoveEnd;
      evs.onPressedMoveStart = ev => { if (D) D.hold = true; a(ev); }; evs.onPressedMoveEnd = ev => { if (D) D.hold = false; b(ev); };
      D.id = ch.createOverlay(Object.assign({ name: "tkPosLn", groupId: "draft", extendData: exD(), points: dpts() }, evs));
    }
    /* mientras se arrastra la entrada, el stop y el objetivo que no has tocado van con ella */
    function moving(P, i) {
      if (!D || i !== 0) return; const k = D.side === "buy" ? 1 : -1, e = P[0].value;
      if (!D.sT) P[1].value = e - k * D.d; if (D.noTp) P[2].value = e; else if (!D.tT) P[2].value = e + 2 * Math.abs(e - P[1].value) * k;
    }
    function drop(P) {
      if (!D) return; const s = src(), v = P.map(q => s.rd(q.value));
      if (v[1] !== D.s && Math.abs(v[0] - D.e) < 1e-12) { D.s = v[1]; D.sT = D.tT = true; } else if (!D.noTp && v[2] !== D.t && Math.abs(v[0] - D.e) < 1e-12) { D.t = v[2]; D.tT = true; }
      else if (v[0] !== D.e) { const px = s.px(D.side === "buy"); D.e = v[0]; D.kind = kindOf(D.e, px); }
      place(); draw(); paint();
    }
    function cancel() { closePop(); if (D && D.id) { try { ch.removeOverlay({ id: D.id }); } catch (e) { /* ya no está */ } } D = null; paint(); }
    const riskMoney = s => s.bal * D.risk / 100;
    /* lo que pierdes de verdad si salta el stop: con el lote redondeado o limitado es menos que el riesgo pedido */
    const inPlay = (s, v) => { const m = riskMoney(s), [e, sl] = v || [D.e, D.s], l = s.lots(e, sl, m); return l && s.loss ? s.loss(e, sl, l) || m : m; };
    const order = (s, v) => ({ op: "open", sym: s.s.msym, side: D.side, kind: D.kind, lots: s.lots(v[0], v[1], riskMoney(s)), price: D.kind === "mkt" ? 0 : v[0], sl: v[1], tp: D.noTp ? 0 : v[2], e: v[0] });
    function problem(s, v) {
      const k = D.side === "buy" ? 1 : -1, px = s.px(k > 0), [e, sl, tp] = v || [D.e, D.s, D.t], b = k > 0;
      if (s.why) return s.why;
      if ((e - sl) * k <= 0) return "El stop tiene que ir " + (b ? "por debajo" : "por encima") + " de la entrada.";
      if (!D.noTp && (tp - e) * k <= 0) return "El objetivo tiene que ir " + (b ? "por encima" : "por debajo") + " de la entrada.";
      if (D.kind === "lim" && (px - e) * k <= 0 || D.kind === "stp" && (e - px) * k <= 0) return "El precio ya ha pasado por tu entrada. Muévela o entra a mercado.";
      if (s.need && !s.lots(e, sl, riskMoney(s))) return s.lots(e, sl, riskMoney(s)) === 0 ? "Con este stop y este riesgo no llegas al lote mínimo: acerca el stop o arriesga un poco más." : "No puedo calcular el lote: tu MT5 aún no ha mandado los datos de este mercado.";
      if (s.check) { const no = s.check(order(s, [e, sl, tp])); if (no) return no.charAt(0).toUpperCase() + no.slice(1); } // tu plan y los límites de la cuenta, antes de pulsar
      return "";
    }
    async function confirm() {
      if (!D || D.sending) return; const s = src(); place(); const no = problem(s); if (no) { say(no, 4500); return; }
      const d = D, buy = d.side === "buy";
      if (!s.mt5) { const p = HK.place({ side: d.side, kind: d.kind, price: d.e, stop: d.s, tp: d.noTp ? null : d.t, riskPct: d.risk }); if (p) { quiet = Date.now() + 800; cancel(); } return; }
      d.sending = true; const lots = s.lots(d.e, d.s, riskMoney(s)), f = v => nf(v, s.dg);
      const r = await HK.mt5.send(order(s, [d.e, d.s, d.t]),
        () => `MT5: ${d.kind === "mkt" ? (buy ? "compra" : "venta") : "orden " + KIND[d.kind].toLowerCase() + " de " + (buy ? "compra" : "venta") + " a " + f(d.e)} · ${nf(lots, 2)} lotes · stop ${f(d.s)}`);
      d.sending = false; if (r && r.ok && D === d) { quiet = Date.now() + 800; cancel(); }
    }
    function flip() { D.side = D.side === "buy" ? "sell" : "buy"; D.sT = D.tT = false; const px = src().px(D.side === "buy"); if (D.kind !== "mkt") D.kind = kindOf(D.e, px); place(); draw(); paint(); }
    function setKind(k) { const px = src().px(D.side === "buy"), up = (D.side === "buy") === (k === "stp") ? 1 : -1; D.kind = k; if (k !== "mkt") D.e = px + up * D.d / 2; D.sT = D.tT = false; place(); draw(); paint(); }
    function kindMenu(b) {
      const r = b.getBoundingClientRect(), up = D.side === "buy" ? ["por debajo", "por encima"] : ["por encima", "por debajo"];
      HK.menu && HK.menu.open([{ t: "A mercado: entra ya", radio: D.kind === "mkt", f: () => setKind("mkt") }, { t: "Límite: espera un precio mejor, " + up[0], radio: D.kind === "lim", f: () => setKind("lim") }, { t: "Stop: entra si rompe, " + up[1], radio: D.kind === "stp", f: () => setKind("stp") }], r.left, r.bottom + 6, { label: "Tipo de orden", above: small() });
    }

    /* cuánto arriesgas: en % de la cuenta o en lotes; una cosa calcula la otra */
    function closePop() { if (pop) { pop.remove(); pop = null; document.removeEventListener("pointerdown", popOut, true); } }
    function popOut(e) { if (pop && !pop.contains(e.target)) closePop(); }
    function riskPop(b) {
      if (pop) { closePop(); return; } const s = src(), has = !!s.lots(D.e, D.s, s.bal / 100), t = v => String(+(+v).toFixed(2)).replace(".", ",");
      pop = document.createElement("div"); pop.className = "en-pop"; pop.dataset.dark = U.CDARK ? 1 : 0; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Cuánto arriesgas");
      pop.innerHTML = `<div class="en-chips">${[0.25, 0.5, 1, 2].map(v => `<button type="button" data-rk="${v}">${t(v)} %</button>`).join("")}</div><div class="en-f"><label>Riesgo %<input inputmode="decimal" data-ri="risk"></label>${has ? `<label>Lotes<input inputmode="decimal" data-ri="lots"></label>` : ""}</div><p></p>`;
      const fill = no => { const m = riskMoney(s), l = has ? s.lots(D.e, D.s, m) : null; pop.querySelectorAll("[data-ri]").forEach(i => { if (i !== no) i.value = i.dataset.ri === "risk" ? t(D.risk) : l ? nf(l, 2) : "0"; }); pop.querySelectorAll("[data-rk]").forEach(q => q.setAttribute("aria-pressed", String(+q.dataset.rk === D.risk))); const top = s.cap && s.cap(D.e, D.s, m); pop.querySelector("p").textContent = `Si salta el stop pierdes ${cash(inPlay(s), s.cur)}.${top ? ` El programa de MT5 tiene un máximo de ${nf(top, 2)} lotes.` : ""}`; paint(); };
      pop.addEventListener("click", e => { const q = e.target.closest("[data-rk]"); if (q) { D.risk = +q.dataset.rk; fill(); } });
      pop.addEventListener("input", e => { const i = e.target, v = U.numIn(i.value, 0); if (!(v > 0)) return;
        if (i.dataset.ri === "risk") D.risk = Math.min(5, v); else { const one = s.lots(D.e, D.s, s.bal); if (one) D.risk = Math.min(5, Math.max(.01, v / one * 100 + 1e-6)); } fill(i); });
      pop.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closePop(); } });
      canvas.appendChild(pop); fill();
      const r = b.getBoundingClientRect(), c = canvas.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight, below = r.bottom - c.top + 6;
      pop.style.left = Math.max(8, Math.min(r.left - c.left, c.width - w - 8)) + "px"; pop.style.top = (below + h > c.height - 8 ? Math.max(8, r.top - c.top - h - 6) : below) + "px";
      document.addEventListener("pointerdown", popOut, true);
    }

    /* ===== los carteles ===== */
    /* de cada entrada (figura tkPosLn), qué dicen y qué botones llevan sus carteles */
    function parts(o, s) {
      const x = o.extendData, v = o.points.map(p => p.value), k = x.side === "buy" ? 1 : -1, dr = !!x.draft, wide = !small(), open = !dr && !x.pend, A = x.acts || {}, on = sel === o.id;
      const f = x.frac || 1, prot = (v[1] - v[0]) * k >= 0, risk = x.risk || (prot ? 0 : Math.abs(v[0] - v[1])), rOf = y => (y - v[0]) * k / risk;
      const lots = dr ? s.lots(v[0], v[1], riskMoney(s)) : x.lots ? x.lots * f : null, m = dr ? inPlay(s, v) : x.money ? x.money * f : null, cur = dr ? s.cur : x.cur;
      const val = y => risk ? fR(rOf(y)) + (m ? " · " + cash(rOf(y) * m, cur, true) : "") : "", side = x.side === "buy" ? "Compra" : "Venta", L = lots ? nf(lots, 2) : "";
      const out = [];
      if (!x.noSl) out.push({ k: "sl", i: 1, v: v[1], b: [["t", "Stop"], ["s", Math.abs(v[1] - v[0]) < 1e-9 ? "en la entrada" : val(v[1])]] });
      if (!x.noTp) out.push({ k: "tp", i: 2, v: v[2], b: [["t", "Objetivo"], ["s", val(v[2])], ["b", IC.x, "rmTp", "Quitar el objetivo"]] });
      let b;
      if (dr) b = wide ? [["b", `${side} ${IC.rev}`, "flip", "Cambiar entre compra y venta"], ["b", `${KIND[D.kind]} ${IC.dn}`, "kind", "Tipo de orden"], ["b", `<span data-t="q">${L ? L + " lotes" : String(D.risk).replace(".", ",") + " %"}</span> ${IC.dn}`, "risk", "Cuánto arriesgas"], ["s", "Arriesgas 1 R · " + cash(m, cur)]].concat(x.noTp ? [["b", "+ Objetivo", "addTp"]] : [], [["go", x.side === "buy" ? "Comprar" : "Vender", "ok"], ["b", IC.x, "no", "Cancelar"]])
        : [["t", side], ["s", [D.kind === "mkt" ? "" : KIND[D.kind].toLowerCase(), L ? L + " lotes" : ""].filter(Boolean).join(" ") || "a mercado"]];
      else {
        b = [["t", side + (x.pend ? (x.pend === "lim" ? " límite" : " stop") : "")]]; if (L) b.push(["s", L]); else if (f < 1) b.push(["s", Math.round(f * 100) + " %"]);
        if (open) { if (x.plTxt != null) b.push([x.plUp ? "u" : "d", x.plTxt]); else { const r = x.live || 0; b.push([tone(r), fR(r) + (wide && m ? " · " + cash(r * m, cur, true) : "")]); } }
        if (wide) {
          if (on) { if (open && A.half) b.push(["b", "Cerrar ½", "half", "Cerrar la mitad"]); if (open && !x.noSl && Math.abs(v[1] - v[0]) > 1e-9) b.push(["b", "Stop a entrada", "be", "Mover el stop a la entrada"]); if (x.noSl && A.addSl) b.push(["b", "+ Stop", "addSl"]); if (x.noTp && A.addTp) b.push(["b", "+ Objetivo", "addTp"]); if (open) b.push(["b", IC.rev + " Dar la vuelta", "rev"]); }
          else b.push(["b", IC.more, "more", "Más opciones"]);
        }
        b.push(["b", IC.x + (wide && on ? (open ? " Cerrar" : " Anular") : ""), "close", open ? "Cerrar la entrada" : "Anular la orden"]);
      }
      out.push({ k: "en", i: 0, v: v[0], b, main: true, move: dr || !!x.pend });
      return { o, x, out, side, L, m, cur, risk, open, v };
    }
    /* El botón no se rehace en cada tick: solo cambia el texto. Si se rehiciera a mitad de un toque, el toque se perdería. */
    const put = (el, sig, html, texts) => { if (el.dataset.sig !== sig) { el.dataset.sig = sig; el.innerHTML = html(); } texts.forEach((t, i) => { const z = el.querySelector(`[data-i="${i}"]`); if (z && z.__t !== t) { z.__t = t; z.innerHTML = t; } }); };
    const seg = ([c, , a, tip], i) => a ? `<button type="button" class="en-b${c === "go" ? " en-go" : ""}" data-en="${a}" data-i="${i}"${tip ? ` title="${tip}" aria-label="${tip}"` : ""}></button>` : `<span class="en-${c}" data-i="${i}"></span>`;
    const txt = ([c, t, a]) => a || c === "raw" ? t : esc(t);
    const NODES = {};
    function paint() {
      const show = !photo && (U.CFG || {}).showPos !== false, s = D ? src() : null;
      const L = show ? ch.getOverlays({ name: "tkPosLn" }).filter(o => o.extendData && o.extendData.pill && o.points.length > 2).map(o => parts(o, s)) : [];
      if (sel && !L.some(q => q.o.id === sel)) sel = null;
      paintCard(L, s); if (D) boleto(L, s);
      const main = ch.getSize("candle_pane", "main"), ax = ch.getSize("candle_pane", "yAxis"), seen = {}; lay.dataset.dark = U.CDARK ? 1 : 0; lay.classList.toggle("sm", small());
      if (main && ax && L.length) {
        const qo = X.$(".gx-qo"), h = small() ? 34 : 30, top = small() && qo && qo.offsetHeight ? qo.offsetTop + qo.offsetHeight + h / 2 + 6 : h / 2 + 4, bot = Math.min(main.height, card.hidden ? 1e9 : card.offsetTop) - h / 2 - 4, P = [];
        L.forEach(q => q.out.forEach(p => { let y = null; try { const c = ch.convertToPixel({ value: p.v }, PANE); y = c && c.y; } catch (e) { /* aún sin velas */ } if (y == null || !isFinite(y)) return; P.push(Object.assign(p, { q, y0: y, y: Math.max(top, Math.min(bot, y)) })); }));
        // que no se tapen: se separan lo justo
        P.sort((a, b) => a.y - b.y || a.y0 - b.y0); for (let i = 1; i < P.length; i++) P[i].y = Math.max(P[i].y, P[i - 1].y + h + 3);
        for (let i = P.length - 1, lim = bot; i >= 0; i--) { P[i].y = Math.min(P[i].y, lim); lim = P[i].y - h - 3; }
        const left = (U.CFG || {}).pos === "left", dg = s ? s.dg : X.digits();
        P.forEach(p => {
          const id = p.q.o.id + p.k; seen[id] = 1; let n = NODES[id];
          if (!n) { n = NODES[id] = document.createElement("div"); lay.appendChild(n); n.__ax = document.createElement("div"); lay.appendChild(n.__ax); }
          const cls = `en-p en-${p.k}${p.move || p.i ? " mv" : ""}${sel === p.q.o.id ? " on" : ""}`; if (n.className !== cls) n.className = cls; n.__p = p;
          const off = p.y0 < -2 ? "↑ " : p.y0 > main.height + 2 ? "↓ " : "", b = p.b.map((z, i) => i ? z : [z[0], off + z[1]].concat(z.slice(2)));
          put(n, b.map(z => z[0] + (z[2] || "")).join("|"), () => b.map(seg).join(""), b.map(txt));
          const right = canvas.clientWidth - (main.left + main.width) + 10; n.style.right = right + "px"; n.style.transform = `translateY(${Math.round(p.y - h / 2)}px)`;
          const a = n.__ax, vis = !off; a.hidden = !vis; if (vis) { a.className = "en-ax en-a" + p.k; const t = nf(p.v, dg); if (a.textContent !== t) a.textContent = t; a.style.left = (left ? ax.left : ax.left) + "px"; a.style.width = ax.width + "px"; a.style.transform = `translateY(${Math.round(p.y0 - 9)}px)`; }
        });
      }
      Object.keys(NODES).forEach(id => { if (!seen[id]) { NODES[id].__ax.remove(); NODES[id].remove(); delete NODES[id]; } });
    }
    /* «Boleto y normas» revisa la entrada que estás preparando: su stop, su objetivo y tu horario */
    let bol = "", bolT = 0;
    function boleto(L, s) {
      const q = L.find(z => z.x.draft); if (!q || !X.opts.onPosition || Date.now() - bolT < 200) return;
      const v = q.v, k = [D.side, D.noTp].concat(v.map(z => s.rd(z))).join("|"); if (k === bol) return; bol = k; bolT = Date.now();
      try { X.opts.onPosition({ side: D.side, entry: v[0], stop: v[1], tp: D.noTp ? NaN : v[2], digits: s.dg }); } catch (e) { /* sin panel */ }
    }
    /* la tarjeta de abajo del móvil: la entrada que preparas o la que has tocado */
    function paintCard(L, s) {
      const q = small() ? (D ? L.find(z => z.x.draft) : L.find(z => z.o.id === sel)) : null; card.hidden = !q; if (!q) return; card.dataset.dark = U.CDARK ? 1 : 0;
      let rows;
      if (q.x.draft) rows = [[["b", `${q.side} ${IC.rev}`, "flip", "Cambiar entre compra y venta"], ["b", `${KIND[D.kind]} ${IC.dn}`, "kind", "Tipo de orden"], ["b", `1 R · ${cash(q.m, q.cur)} ${IC.dn}`, "risk", "Cuánto arriesgas"]],
        [["s", problem(s, q.v) || (s.mt5 ? "Va a tu " + s.name + "." : q.x.noTp ? "Sin objetivo: la cierras tú." : "Mueve las líneas con el dedo. El lote se calcula solo.")]], [["b", "Cancelar", "no"]].concat(q.x.noTp ? [["b", "+ Objetivo", "addTp"]] : [], [["go", (q.x.side === "buy" ? "Comprar" : "Vender") + (q.L ? " " + q.L : ""), "ok"]])];
      else {
        const A = q.x.acts || {}, r = q.x.live || 0, mid = [], hs = Math.abs(q.v[1] - q.v[0]) > 1e-9;
        if (q.open && A.half) mid.push(["b", "Cerrar ½", "half"]); if (q.open && !q.x.noSl && hs) mid.push(["b", "Stop a entrada", "be"]); if (q.x.noSl && A.addSl) mid.push(["b", "+ Stop", "addSl"]); if (q.x.noTp && A.addTp) mid.push(["b", "+ Objetivo", "addTp"]); if (q.open) mid.push(["b", "Dar la vuelta", "rev"]);
        rows = [[["t", q.side + (q.L ? " " + q.L : "")]].concat(q.open ? [[q.x.plTxt != null ? q.x.plUp ? "u" : "d" : tone(r), q.x.plTxt != null ? q.x.plTxt : fR(r) + (q.m ? " · " + cash(r * q.m, q.cur, true) : "")]] : [["s", "Orden pendiente"]], [["b", IC.dn, "hide", "Esconder"]]), mid, [["go", q.open ? "Cerrar toda" : "Anular la orden", "close"]]].filter(z => z.length);
      }
      const flat = rows.flat(); let n = 0; card.__q = q;
      put(card, rows.map(r => r.map(z => z[0] + (z[2] || "")).join("|")).join("/"), () => rows.map((r, i) => `<div class="en-r en-r${i}">${r.map(z => seg(z, n++)).join("")}</div>`).join(""), flat.map(txt));
    }

    /* ===== toques ===== */
    function act(a, q, b) {
      if (!q.x.draft && Date.now() < quiet) return;
      const A = q.x.acts || {};
      if (q.x.draft) {
        if (!D) return; if (a === "ok") confirm(); if (a === "no") cancel(); if (a === "flip") flip(); if (a === "kind") kindMenu(b); if (a === "risk") riskPop(b);
        if (a === "rmTp") { D.noTp = true; draw(); } if (a === "addTp") { D.noTp = false; D.tT = false; place(); draw(); }
      } else if (a === "more") sel = q.o.id; else if (a === "hide") sel = null; else if (A[a]) A[a]();
      paint();
    }
    card.addEventListener("click", e => { const b = e.target.closest("[data-en]"); if (b && card.__q) act(b.dataset.en, card.__q, b); });
    lay.addEventListener("click", e => { const b = e.target.closest("[data-en]"), n = e.target.closest(".en-p"); if (b && n) act(b.dataset.en, n.__p.q, b); });
    /* con el ratón encima, los botones salen solos; con el dedo, al tocar el cartel */
    let pin = false;
    lay.addEventListener("pointerover", e => { const n = e.target.closest(".en-en"); if (e.pointerType !== "mouse" || !n || n.__p.q.x.draft || drag || pin || Date.now() < quiet) return; sel = n.__p.q.o.id; paint(); });
    lay.addEventListener("pointerout", e => { if (e.pointerType !== "mouse" || pin || drag || !sel || small()) return; const n = e.target.closest(".en-en"), to = e.relatedTarget; if (n && !(to && n.contains(to))) { sel = null; paint(); } });
    /* arrastrar el cartel mueve su línea; si solo se toca, se elige la entrada */
    lay.addEventListener("pointerdown", e => {
      const n = e.target.closest(".en-p"); if (!n || e.target.closest("[data-en]") || e.button) return; e.preventDefault();
      const p = n.__p, o = p.q.o; drag = { n, i: p.i, o, x: p.q.x, y: e.clientY, off: e.clientY - (canvas.getBoundingClientRect().top + p.y), can: p.move || p.i > 0, pts: o.points.map(z => Object.assign({}, z)), on: false }; try { n.setPointerCapture(e.pointerId); } catch (x) { /* nada */ }
    });
    lay.addEventListener("pointermove", e => {
      if (!drag || !drag.can) return; if (!drag.on) { if (Math.abs(e.clientY - drag.y) < 4) return; drag.on = true; drag.x.hold && drag.x.hold(true); }
      const y = e.clientY - drag.off - dom.getBoundingClientRect().top; let v = null; try { let r = ch.convertFromPixel([{ x: 10, y }], PANE); r = Array.isArray(r) ? r[0] : r; v = r && r.value; } catch (x) { /* fuera */ }
      if (!(v > 0)) return; const P = drag.pts.map(z => Object.assign({}, z)); P[drag.i].value = v; if (drag.x.moving) drag.x.moving(P, drag.i); drag.last = P; ch.overrideOverlay({ id: drag.o.id, points: P }); paint();
    });
    const up = ok => () => {
      if (!drag) return; const d = drag; drag = null;
      if (d.on) { d.x.hold && d.x.hold(false); if (ok && d.last && d.x.drop) d.x.drop(d.last); else ch.overrideOverlay({ id: d.o.id, points: d.pts }); }
      else if (ok && !d.x.draft) { const was = pin && sel === d.o.id; sel = was || (small() && sel === d.o.id) ? null : d.o.id; pin = !was && !small(); d.x.sel && d.x.sel(); }
      paint();
    };
    lay.addEventListener("pointerup", up(true)); lay.addEventListener("pointercancel", up(false));
    dom.addEventListener("pointerdown", () => { if (sel) { sel = null; pin = false; paint(); } }, true);
    const onKey = e => {
      if (e.key !== "Escape" || !D || !document.body.contains(me.el) || (HK.menu && HK.menu.isOpen) || (X.MOD && !X.MOD.hidden)) return;
      if (e.target.matches && e.target.matches("input,textarea,select")) return; e.preventDefault(); e.stopPropagation(); if (pop) closePop(); else cancel();
    };
    document.addEventListener("keydown", onKey, true);
    { const prev = HK.delSel; HK.delSel = () => { if (D) { cancel(); return true; } return prev ? prev() : false; }; }

    /* ===== al ritmo del gráfico: mientras hay algo que enseñar, los carteles siguen a sus líneas ===== */
    function step() {
      raf = 0; if (!alive) return; if (!document.body.contains(me.el)) return;
      if (D && D.sym !== st.sym) cancel();
      if (D && !D.hold && !(drag && drag.on)) { const k = D.e + "|" + D.s + "|" + D.t; place(); if (D.kind === "mkt" && k !== D.e + "|" + D.s + "|" + D.t || !ch.getOverlays({ id: D.id })[0]) draw(); }
      paint(); if (D || Object.keys(NODES).length) loop();
    }
    function loop() { if (!raf && alive) raf = requestAnimationFrame(step); }
    const slow = setInterval(() => { if (alive && !raf && document.body.contains(me.el)) step(); }, 300);
    { const pr = HK.onReset; HK.onReset = w => { if (w !== "tf") cancel(); pr && pr(w); }; }
    { const pr = HK.destroy; HK.destroy = () => { pr && pr(); alive = false; clearInterval(slow); cancelAnimationFrame(raf); document.removeEventListener("keydown", onKey, true); closePop(); }; }
    /* para la foto del gráfico, los carteles se pintan un momento dentro de él */
    HK.photo = async on => {
      photo = on; ch.getOverlays({ name: "tkPosLn" }).forEach(o => { if (!o.extendData.draft) ch.overrideOverlay({ id: o.id, extendData: Object.assign({}, o.extendData, { pill: !on }) }); }); if (D) draw(); paint();
      if (on) await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    };

    HK.prepare = prepare; HK.draft = () => D; HK.dropDraft = cancel;
    /* menú del gráfico y botón «+» del precio: comprar o vender a ese precio */
    HK.orderItems = (v, pt) => {
      const s = src(), px = s.px(true); if (s.why || px == null) return []; const low = v < px;
      return ["-", { t: `Comprar a ${pt} · ${low ? "límite" : "stop"}`, ic: "up", f: () => prepare("buy", v) }, { t: `Vender a ${pt} · ${low ? "stop" : "límite"}`, ic: "down", f: () => prepare("sell", v) }];
    };
  };
  window.TkChartExt2 = (window.TkChartExt2 || []).concat([ext]);
})();
