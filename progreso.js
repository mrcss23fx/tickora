/* Tickora · Progreso en 3 páginas (22-dic-2026): Disciplina, Tu mente y Números.
   Antes eran 7 (más el análisis del backtesting). Aquí solo se colocan: cada sección la sigue calculando su archivo.
   Un solo periodo para las tres, las secciones arriba (fijas al bajar) y las direcciones antiguas, que abren su sección. */
(function () {
  "use strict";
  const A = window.TKAPP, V = window.TK_VIEWS, X2 = window.TK_X2;
  if (!A || !V || !X2) return;
  const { S, esc, num, PERS, progPer, setProgPer, perTxt, isPrac, disciplina } = A;
  const re = () => { S.lastView = null; A.render(); };
  const $$ = q => document.querySelectorAll(q);

  /* vistas que ahora son secciones; dejan de ser páginas sueltas */
  const PART = {}; ["aprender", "errores", "ahorro", "comofuncionas", "emociones", "conocete"].forEach(k => { PART[k] = V[k]; delete V[k]; });
  /* el título grande de cada una pasa a ser el de la sección */
  const part = (k, title) => PART[k].view().replace(/<h1>[\s\S]*?<\/h1>/, `<h2 class="pr-h">${title}</h2>`);
  const head = (title, sub) => `<div class="xhead"><div><h2 class="pr-h">${title}</h2>${sub ? `<div class="small muted">${sub}</div>` : ""}</div></div>`;
  /* con datos pasados no hay «esta semana»: la práctica no es tu semana de verdad */
  const oldData = () => { if (!isPrac(S.acctSel) || S.acctSel === "p:live") return false; const x = (S.bts || []).find(b => "p:" + b.id === S.acctSel); return !(x && x.when === "live"); };

  /* ---------- páginas: título, frase y secciones [id, nombre, html] ---------- */
  const PAGES = {
    progreso: { t: "Disciplina", sub: () => "¿Has seguido tu plan? Aquí se juzga cómo operas, no lo que ganas.", secs: secsDisc },
    mente: { t: "Tu mente", sub: () => "Cómo estás y cómo reaccionas cuando operas.", secs: secsMente },
    rendimiento: { t: "Números", sub: () => "Tus resultados, en R y en dinero.", secs: secsNum }
  };
  const NAMES = {
    progreso: [["resumen", "Resumen"], ["normas", "Normas"], ["decisiones", "Tus decisiones"], ["errores", "Tus errores"], ["trazo", "Tu trazo"], ["ahorro", "Lo que te ahorras"]],
    mente: [["como", "Cómo funcionas tú"], ["emociones", "Emociones"], ["situaciones", "¿Qué harías tú?"]],
    rendimiento: [["resumen", "Resumen"], ["estudio", "Estudio"], ["curva", "Curva y caída"], ["sesion", "Por sesión"], ["mes", "Por mes"], ["dia", "Por día y hora"], ["mercado", "Por mercado"], ["fiable", "¿Te puedes fiar?"], ["operaciones", "Operaciones"]]
  };
  window.TK_SECS = () => Object.entries(NAMES).flatMap(([p, L]) => L.filter(([k]) => k !== "resumen" && (p !== "rendimiento" || !["estudio", "sesion", "fiable", "operaciones"].includes(k) || isPrac(S.acctSel))).map(([k, l]) => [`#${p}/${k}`, l, PAGES[p].t]));

  const card = (l, v, s) => `<div class="pr-k"><small>${l}</small><b>${v}</b><span>${s}</span></div>`;
  function secsDisc() {
    const D = disciplina(), old = oldData(), sv = !old && window.tkSaveTotal ? window.tkSaveTotal() : null, R = n => num(Math.abs(n), 1) + " R";
    const kpis = `<div class="pr-ks">
      ${card("Días en plan", D.days ? `${D.okDays} de ${D.days}` : "—", D.best ? `racha de ${D.streak} · la mejor, ${D.best}` : "sin días operados")}
      ${card("Operaciones bien hechas", D.pc == null ? "—" : D.pc + " %", D.n ? `${D.good} de ${D.n}, ganando o perdiendo` : "sin operaciones")}
      ${card("Normas rotas", D.nFail, D.bad ? `en ${D.bad} ${D.bad === 1 ? "operación" : "operaciones"}${D.badR ? " · te costaron " + R(D.badR) : ""}` : "ninguna, sigue así")}
      ${card(sv && sv.v < 0 ? "Te han costado de más" : "Te has ahorrado", sv ? sv.txt : "—", sv ? "desde que empezaste" : old ? "solo con tus semanas reales" : "aún te estoy conociendo")}</div>`;
    const old1 = !D.n && S.trades.filter(t => t.status === "closed").length;
    return {
      resumen: (old1 ? none(old1) : "") + kpis + (window.tkMejorarCard ? window.tkMejorarCard() : "") + X2.training(),
      normas: head("Normas", `Qué cumples y qué se te escapa en ${perTxt()}`) + `<div class="pr-2">${D.radar}${D.rotas}</div><div class="${D.dias ? "pr-2" : ""}">${D.dias}${D.ops}</div><details class="card pr-more"><summary>Repaso de tus últimas operaciones</summary>${D.repaso}</details>`,
      decisiones: part("aprender", "Tus decisiones"),
      errores: part("errores", "Tus errores"),
      trazo: window.tkTrazoSec ? window.tkTrazoSec() : "",
      ahorro: old ? head("Lo que te ahorras") + `<div class="card small muted">Esto compara tus semanas reales. Con datos pasados no se puede calcular: elige arriba una cuenta de verdad o la práctica en directo.</div>` : part("ahorro", "Lo que te ahorras")
    };
  }
  function secsMente() { return { como: part("comofuncionas", "Cómo funcionas tú"), emociones: part("emociones", "Emociones"), situaciones: part("conocete", "¿Qué harías tú?") }; }

  const none = n => `<div class="card pr-none"><span>No hay operaciones cerradas en ${perTxt()}, pero tienes ${n} de antes.</span><button type="button" class="btn2" data-prper="all">Ver todo</button></div>`;

  function secsNum() {
    const prac = isPrac(S.acctSel), bt = S.acctSel === "p:bt", sess = (S.bts || []).filter(x => x.mode !== "fondeo"), loose = bt && S.trades.some(t => !t.session_id);
    if (!bt || (S.btaF && S.btaF !== "__none" && !sess.some(x => x.id === S.btaF))) S.btaF = "";
    const f = S.btaF, T = !f ? S.trades : S.trades.filter(t => f === "__none" ? !t.session_id : t.session_id === f), N = X2.numeros(T), I = prac && window.tkInforme ? window.tkInforme(T.filter(A.inPer)) : null, ch = prac && !bt && (S.bts || []).find(x => "p:" + x.id === S.acctSel && x.when !== "live"), E = bt ? X2.estudio(f) : ch ? X2.estudio(ch.id) : null;
    const pick = bt ? `<label class="pr-ses"><span class="small muted">Sesión</span><select class="xsel" id="prSes"><option value="">Todas las sesiones</option>${loose ? `<option value="__none"${f === "__none" ? " selected" : ""}>Práctica sin sesión</option>` : ""}${sess.map(x => `<option value="${esc(x.id)}"${f === x.id ? " selected" : ""}>${esc(x.name || "Sesión")}</option>`).join("")}</select></label>`
      : !prac && A.pracList().some(x => x.a.id === "p:bt") ? `<button type="button" class="link pr-tobt" data-prbt>Ver los números de mi backtesting</button>` : "";
    /* sin nada en el periodo no se enseñan gráficos vacíos: si hay operaciones de antes, se ofrece verlas */
    const O = { resumen: `<div class="pr-line"><span class="small muted">${N.sub}</span>${pick}</div>${N.n || !T.length ? N.resumen : none(T.length)}` };
    if (E) O.estudio = head("Estudio", "El tiempo que has practicado con datos pasados") + E.estudio;
    if (!N.n) return O;
    O.curva = head("Curva y caída", "Cómo se ha movido tu resultado, operación a operación") + N.curva + (I ? I.curva : "");
    if (bt && !f) O.sesion = head("Por sesión", "Qué sesión te ha dado mejor resultado") + E.sesiones;
    O.mes = head("Por mes") + (I ? I.mes : N.mes);
    O.dia = head("Por día y hora", "Cuándo operas mejor") + N.dia;
    O.mercado = head("Por mercado") + N.mercado;
    if (I) { O.fiable = head("¿Te puedes fiar?", "Si tu resultado es por tu forma de operar o puede ser suerte") + I.fiable; O.operaciones = head("Operaciones", "Todas, para mirarlas o descargarlas") + I.operaciones; }
    return O;
  }

  /* ---------- la página ---------- */
  function view(k) {
    if (isPrac(S.acctSel) && !S.btLoaded) return `<div class="muted">Cargando tu práctica…</div>`;
    const P = PAGES[k], H = P.secs(), per = progPer(), L = NAMES[k].filter(x => H[x[0]]);
    return `<div class="pr"><div class="xhead"><div><h1>${P.t}</h1><div class="small muted">${P.sub()}</div></div></div>
      <div class="pr-bar"><select class="xsel pr-sel" data-prsel aria-label="Periodo">${PERS.map(([p, l]) => `<option value="${p}"${p === per ? " selected" : ""}>${l}</option>`).join("")}</select>
        <nav class="pr-tabs" aria-label="Secciones de ${P.t}">${L.map(([s, l], i) => `<a href="#${k}/${s}" data-prs="${s}"${i ? "" : ' aria-current="true"'}>${l}</a>`).join("")}</nav>
        <div class="pseg pr-per" role="group" aria-label="Periodo">${PERS.map(([p, l]) => `<button type="button" data-prper="${p}" aria-pressed="${p === per}">${l}</button>`).join("")}</div></div>
      ${L.map(([s, l]) => `<section class="pr-sec" id="ps-${s}" aria-label="${l}">${H[s]}</section>`).join("")}</div>`;
  }
  function bind(k) {
    const setP = p => { setProgPer(p); re(); };
    $$("[data-prper]").forEach(b => b.onclick = () => setP(b.dataset.prper));
    $$("[data-prsel]").forEach(s => s.onchange = () => { s.blur(); setP(s.value); });
    /* tocar la misma sección dos veces también lleva a ella (la dirección no cambia y no habría aviso) */
    $$("[data-prs]").forEach(a => a.onclick = e => { if (location.hash === a.getAttribute("href")) { e.preventDefault(); go(a.dataset.prs, true); } });
    const bs = document.querySelector("[data-prbt]"); if (bs) bs.onclick = () => A.setAcct("p:bt");
    const ss = document.getElementById("prSes"); if (ss) ss.onchange = () => { S.btaF = ss.value; ss.blur(); re(); };
    const used = k === "progreso" ? ["aprender", "ahorro"] : k === "mente" ? ["comofuncionas", "emociones", "conocete"] : []; // «errores» comparte los botones de «aprender»
    used.forEach(p => { if (PART[p].bind) PART[p].bind(); });
    if (k === "progreso" && window.tkTrazoBind) window.tkTrazoBind();
    if (k === "rendimiento" && window.tkInformeBind) window.tkInformeBind();
    const top = document.querySelector(".hbtop"); document.documentElement.style.setProperty("--pr-top", (top ? top.offsetHeight : 0) + "px");
    if (first) { first = false; const r = window.tkRoute(); if (r.sec) go(r.sec); }
    if (aim) align(); mark();
  }
  let first = true;

  /* ---------- ir a una sección y marcar en la que estás ---------- */
  let aim = null, aimT = 0;
  const barEnd = () => { const b = document.querySelector(".pr-bar"); return b ? b.offsetHeight + (parseFloat(getComputedStyle(b).top) || 0) : 0; };
  function align(smooth) {
    const el = document.getElementById("ps-" + aim); if (!el) return;
    const y = el.previousElementSibling && el.previousElementSibling.classList.contains("pr-bar") ? 0 : el.getBoundingClientRect().top + scrollY - barEnd() - 14;
    window.scrollTo({ top: Math.max(0, y), behavior: smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto" });
  }
  /* mientras llegan datos la página crece: la sección pedida se mantiene a la vista hasta que tocas algo */
  function go(sec, smooth) {
    if (!document.getElementById("ps-" + sec)) return false;
    aim = sec; clearTimeout(aimT); aimT = setTimeout(free, 4000); align(smooth); mark(); return true;
  }
  const free = () => { aim = null; clearTimeout(aimT); };
  ["wheel", "touchstart", "keydown", "pointerdown"].forEach(ev => window.addEventListener(ev, free, { passive: true }));
  function mark() {
    const T = $$("[data-prs]"); if (!T.length) return;
    const B = document.querySelector(".pr-bar"); B.classList.toggle("stuck", B.getBoundingClientRect().top <= parseFloat(getComputedStyle(B).top) + 1);
    let cur = aim;
    if (!cur) { const y = barEnd() + 40; $$(".pr-sec").forEach(s => { if (!cur || s.getBoundingClientRect().top <= y) cur = s.id.slice(3); }); }
    T.forEach(a => { const on = a.dataset.prs === cur; if (on === a.hasAttribute("aria-current")) return; on ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"); if (on) a.parentNode.scrollTo({ left: a.offsetLeft - a.parentNode.offsetLeft - 24, behavior: "auto" }); });
  }
  let rq = 0; window.addEventListener("scroll", () => { if (!rq) rq = requestAnimationFrame(() => { rq = 0; mark(); }); }, { passive: true });
  window.tkSec = { go };

  Object.keys(PAGES).forEach(k => { V[k] = { view: () => view(k), bind: () => bind(k) }; });
  if (S.loaded && PAGES[window.tkRoute().view]) re();
})();
