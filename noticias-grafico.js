/* Tickora · desplegable «Noticias» del gráfico: las noticias del día que elijas, de hoy o de años atrás (para backtesting).
   Junta el calendario de la semana (S.news) con las fechas oficiales de noticias-datos.js. Desde cada noticia se va a su vela
   o se empieza la reproducción 15 minutos antes. Engancha con TkChartExt2, como alertas.js. Estilos: .nwd- en extra2.css. Prueba: pruebas/t-noticias.js. */
(function () {
  "use strict";
  if (!window.TkChart || !window.TK_NDAT) return;
  const U = TkChart.U, N = window.TK_NDAT, APP = () => window.TKAPP, IMP = { High: "alto", Medium: "medio", Low: "bajo" }, BEF = 15;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const SV = (p, s) => `<svg width="${s || 16}" height="${s || 16}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const CAL = '<rect x="3" y="4" width="14" height="13" rx="2"/><path d="M3 8h14M7 2v4M13 2v4"/>', L = '<path d="M12 5l-5 5 5 5"/>', R = '<path d="M8 5l5 5-5 5"/>', X0 = '<path d="M5 5l10 10M15 5L5 15"/>';
  const tzOf = () => { const z = (U.CFG || {}).tz; if (z && z !== "auto") return z; try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return "UTC"; } };
  const add = (k, n) => { const d = new Date(k + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const wknd = k => [0, 6].includes(new Date(k + "T12:00:00Z").getUTCDay());
  const feed = () => { const A = APP(); return (A && A.S && A.S.news && A.S.news.events) || []; };
  let P = null; // solo uno abierto a la vez
  const close = () => { if (P) { const q = P; P = null; q.end(); } };

  const b0 = new Map(); window.TK_NWVIS = () => { const l = Array.from(b0.values()); return l.length ? l[l.length - 1]() : null; }; // qué fechas se ven (lo usan las pruebas)

  window.TkChartExt2 = (window.TkChartExt2 || []).concat([(me, X, HK) => {
    b0.set(me, () => { try { const L = X.ch.getDataList(), v = X.ch.getVisibleRange(); return [L[Math.max(0, v.from)].timestamp, L[Math.min(L.length - 1, v.to - 1)].timestamp]; } catch (e) { return null; } });
    const { st, $ } = X, top = $(".gx-top"), rp = top && top.querySelector(".gx-rpbtn"); if (!rp) return;
    const b = document.createElement("button"); b.type = "button"; b.className = "gx-tb gx-nwbtn"; b.title = "Noticias del día que elijas"; b.setAttribute("aria-label", "Noticias"); b.setAttribute("aria-haspopup", "dialog"); b.setAttribute("aria-expanded", "false");
    b.innerHTML = SV(CAL) + "<span>Noticias</span>"; (top.querySelector(".gx-layslot") || rp).before(b);
    const o = { day: null, mine: true, sel: null };
    const now = () => X.R.on ? (X.R.picking || !X.bar() ? null : X.bar().timestamp) : Date.now();
    const cur = e => e.country === "ALL" || !window.TkG2 || TkG2.curOf(st.sym).includes(e.country);
    const list = tz => N.merge(feed(), tz).filter(e => IMP[e.impact] && (!o.mine || cur(e)));
    const strong = (tz, from, dir) => { const A = list(tz).filter(e => e.impact === "High").map(e => N.dayOf(e.ts, tz)); return dir > 0 ? A.find(d => d > from) : A.filter(d => d < from).pop(); };
    /* en mitad de un backtesting no se cambia de fecha sin querer: se perdería lo que llevas */
    const free = () => { const A = APP(), R0 = X.R; return !R0.on || !((A && A.S.btRun) || R0.pos || (R0.trades || []).length || HK.openSim); };

    /* al ir muy atrás se cambia de marco y se cargan velas por partes: se comprueba que la noticia ha quedado a la vista */
    function goTo(ts) {
      if (!HK.goDate) return; HK.goDate(ts); let moved = false; const mv = () => { moved = true; }; X.$(".gx-canvas").addEventListener("pointerdown", mv, { once: true, capture: true });
      [900, 1800, 3000].forEach(t => setTimeout(() => { try { const L = X.ch.getDataList(), v = X.ch.getVisibleRange(); if (moved || X.R.on || !b.isConnected || !L.length || L[0].timestamp > ts) return; const a = L[Math.max(0, v.from)].timestamp, z = L[Math.min(L.length - 1, Math.max(0, v.to - 1))].timestamp; if (ts < a || ts > z + (U.TF_MS[st.tf] || 0)) X.goAnchor({ ts }); } catch (e) { /* el gráfico ya no está */ } }, t));
    }

    function html() {
      const tz = tzOf(), k = o.day, E = list(tz).filter(e => N.dayOf(e.ts, tz) === k), t = now(), hm = ts => new Date(ts).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: tz });
      const d = new Date(k + "T12:00:00Z"), nm = d.toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }), G = U.CFG || {};
      const col = e => ({ High: G.nwColH || "#e5484d", Medium: G.nwColM || "#f2994a", Low: G.nwColL || "#30a46c" })[e.impact];
      const old = E.length ? E.every(e => e.of) : !feed().some(e => N.dayOf(e.ts, tz) === k), nx = strong(tz, k, 1), pv = strong(tz, k, -1), can = free();
      const short = z => new Date(z + "T12:00:00Z").toLocaleDateString("es-ES", { day: "numeric", month: "short", year: z.slice(0, 4) === k.slice(0, 4) ? undefined : "numeric", timeZone: "UTC" });
      const row = (e, i) => { const op = o.sel === i, x = e.x || (window.tkNewsExplain ? window.tkNewsExplain(e) : null), past = t == null || e.ts <= t;
        const dat = !X.R.on || past ? [["Real", e.actual], ["Previsión", e.forecast], ["Anterior", e.previous]].filter(z => z[1]) : [["Previsión", e.forecast], ["Anterior", e.previous]].filter(z => z[1]);
        return `<div class="nwd-r${op ? " on" : ""}"><button type="button" class="nwd-t" data-nw="${i}" aria-expanded="${op}"><time>${hm(e.ts)}</time><i style="background:${esc(col(e))}"></i><span><b>${esc(e.title)}</b><small>${esc(e.country)} · impacto ${IMP[e.impact]}</small></span></button>
          ${op ? `<div class="nwd-m">${x ? `<p>${esc(x[0])} ${esc(x[1])}</p>` : ""}${dat.length ? `<div class="nwd-d">${dat.map(z => `<span><em>${z[0]}</em>${esc(z[1])}</span>`).join("")}</div>` : ""}
            <div class="nwd-a">${!X.R.on && e.ts <= Date.now() ? `<button type="button" class="nwd-b pri" data-go="${e.ts}">Ir a esa vela</button>` : ""}${can && e.ts <= Date.now() ? `<button type="button" class="nwd-b" data-rp="${e.ts}" title="Empieza ${BEF} minutos antes de la noticia">Reproducir desde ahí</button>` : ""}</div></div>` : ""}</div>`; };
      return `<div class="nwd-h"><button type="button" class="nwd-b ic" data-d="-1" aria-label="Día anterior">${SV(L)}</button><label class="nwd-dt">${SV(CAL, 15)}<b>${esc(nm.charAt(0).toUpperCase() + nm.slice(1))}</b><input type="date" value="${k}" min="${N.from}" max="${N.to}" aria-label="Elegir día"></label><button type="button" class="nwd-b ic" data-d="1" aria-label="Día siguiente">${SV(R)}</button><button type="button" class="nwd-b ic x" data-x aria-label="Cerrar">${SV(X0, 14)}</button></div>
        <div class="nwd-f"><button type="button" data-mine="1" aria-pressed="${o.mine}">De este mercado</button><button type="button" data-mine="0" aria-pressed="${!o.mine}">Todas</button><button type="button" data-hoy>${X.R.on ? "Día de la vela" : "Hoy"}</button></div>
        <div class="nwd-l">${E.map(row).join("") || `<p class="nwd-e">${wknd(k) ? "Es fin de semana: no hay noticias." : o.mine ? `No hay noticias que muevan ${esc(st.sym)} ese día.` : "No hay noticias ese día."}</p>`}</div>
        <div class="nwd-n">${pv ? `<button type="button" data-to="${pv}">${SV(L, 13)} Fuerte anterior: ${short(pv)}</button>` : "<span></span>"}${nx ? `<button type="button" data-to="${nx}">Siguiente: ${short(nx)} ${SV(R, 13)}</button>` : ""}</div>
        ${old ? `<p class="nwd-s">Fuera de esta semana salen las más importantes de EE. UU., la zona euro y Reino Unido, con su hora y sin el resultado. Fechas de sus webs oficiales.</p>` : ""}`;
    }
    function open() {
      close(); const tz = tzOf(), t = now(); o.day = N.dayOf(t == null ? Date.now() : t, tz); o.sel = null;
      const p = document.createElement("div"); p.className = "nwd"; p.setAttribute("role", "dialog"); p.setAttribute("aria-label", "Noticias del día");
      const place = () => { if (matchMedia("(max-width:760px)").matches) { p.style.left = p.style.top = ""; return; } const r = b.getBoundingClientRect(); p.style.left = Math.max(8, Math.min(innerWidth - p.offsetWidth - 8, r.left)) + "px"; p.style.top = r.bottom + 6 + "px"; };
      const paint = () => { const E = list(tzOf()).filter(e => N.dayOf(e.ts, tzOf()) === o.day); if (o.sel == null) { const i = E.findIndex(e => e.impact === "High"); o.sel = i >= 0 ? i : null; } p.innerHTML = html(); };
      const to = k => { if (k && k >= N.from && k <= N.to) { o.day = k; o.sel = null; paint(); } };
      p.addEventListener("click", e => {
        const q = e.target.closest("button"); if (!q) { const l = e.target.closest(".nwd-dt"); if (l) { const i = l.querySelector("input"); try { i.showPicker && i.showPicker(); } catch (er) { /* el navegador lo abre solo */ } } return; }
        const s = q.dataset;
        if (s.x != null) return close();
        if (s.d) { let k = add(o.day, +s.d); while (wknd(k) && !list(tzOf()).some(z => N.dayOf(z.ts, tzOf()) === k)) k = add(k, +s.d); return to(k); }
        if (s.to) return to(s.to);
        if (s.mine) { o.mine = s.mine === "1"; o.sel = null; return paint(); }
        if (s.hoy != null) { const n = now(); return to(N.dayOf(n == null ? Date.now() : n, tzOf())); }
        if (s.nw) { o.sel = o.sel === +s.nw ? -1 : +s.nw; return paint(); }
        if (s.go) { close(); goTo(+s.go); return; }
        if (s.rp) { if (!free()) return; close(); const t = +s.rp - BEF * 6e4; if (!X.R.on && U.TF_MS[st.tf] > 9e5) X.setTf("5m", t); /* en velas de horas no se vería la reacción */ me.startBacktest(t); }
      });
      p.addEventListener("change", e => { if (e.target.type === "date") to(e.target.value); });
      const out = e => { if (!p.contains(e.target) && !b.contains(e.target)) close(); }, key = e => { if (e.key === "Escape") { e.stopPropagation(); close(); b.focus(); } else if (p.contains(e.target)) e.stopPropagation(); };
      const mine = { btn: b, end() { p.remove(); b.setAttribute("aria-expanded", "false"); document.removeEventListener("pointerdown", out, true); document.removeEventListener("keydown", key, true); window.removeEventListener("resize", place); } };
      P = mine; paint(); (document.fullscreenElement || document.body).appendChild(p); place(); b.setAttribute("aria-expanded", "true");
      setTimeout(() => { if (P === mine) { document.addEventListener("pointerdown", out, true); document.addEventListener("keydown", key, true); window.addEventListener("resize", place); } }, 0);
      const A = APP(); if (A && A.S && !A.S.news && window.tkLoadNews) window.tkLoadNews().then(() => { if (P === mine) paint(); }, () => { /* sin el calendario de la semana quedan las oficiales */ });
    }
    b.addEventListener("click", e => { e.stopPropagation(); if (P && P.btn === b) close(); else open(); });
    /* desde la página Noticias, «ver en el gráfico» abre aquí esa vela */
    { const G = window.TK_NWGO; if (G && Date.now() - G.at < 2e4 && !X.R.on) { window.TK_NWGO = null; const go = n => { if (!X.ch.getDataList().length && n < 40) return setTimeout(go, 200, n + 1); setTimeout(() => { if (b.isConnected) goTo(G.ts); }, 500); }; go(0); } }
    { const pd = HK.destroy; HK.destroy = () => { b0.delete(me); if (P && P.btn === b) close(); pd && pd(); }; }
  }]);
})();
