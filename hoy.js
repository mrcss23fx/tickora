/* Tickora · «Hoy» en una sola página (22-dic-2026): Inicio, Mi día y el Informe diario, según el momento del día.
   Antes de operar (3 pasos) · Mientras operas · Al cerrar (tu cierre y el informe). Se abre en el momento que toca por tu horario.
   Las piezas las calculan los archivos de siempre: hoyParts() e infParts() en extra2.js, y los cuadros en extra15.js.
   Las direcciones antiguas valen: #inicio y #hoy abren hoy; #informe/2026-12-18 abre ese día por «Al cerrar». */
(function () {
  "use strict";
  const A = window.TKAPP, V = window.TK_VIEWS, X2 = window.TK_X2, X3 = window.TK_X3, X = window.TK_X;
  if (!A || !V || !X2 || !X3 || !X || !A.NAV_SIMPLE) return;
  const { S, sb, esc, num, toast, lsGet, lsSet, dayKey, todayKey, evaluate, tradeStats, fmtLim, fmtVabs } = A;
  const { I, IC, healthOk, closed } = X;

  /* ===================== LOS TEXTOS =====================
     Todo lo que Tickora aconseja en esta página sale de aquí, para poder cambiarlo sin tocar el resto.
     Norma de estos textos: decir qué pasó, con tus datos; por qué importa; y qué hacer la próxima vez. Nunca una frase suelta. */
  const r1 = v => (v > 0.04 ? "+" : v < -0.04 ? "−" : "") + num(Math.abs(v), 1) + " R";
  const veces = n => n === 1 ? "1 vez" : n + " veces";
  const TXT = window.tkHoyTxt = {
    /* qué hacer la próxima vez, según la norma que se rompió (c: máximo, límite, horario y riesgo de tu plan) */
    haz: {
      stop: () => "Antes de pulsar Comprar o Vender, comprueba que el stop está puesto. Si luego quieres alejarlo, cierra la operación en vez de moverlo.",
      risk: c => `Antes de entrar, mira que el tamaño arriesga un ${c.risk} % de tu cuenta y no más. Si no lo sabes, no entres todavía.`,
      hora: c => `Pon una alarma a las ${c.fin}. Cuando suene, no abras nada nuevo.`,
      max: c => `Al cerrar la operación número ${c.max}, cierra el gráfico y escribe tu cierre.`,
      lim: c => `Si llegas a ${c.lim}, para ese día: pulsa Pausa y cierra el gráfico.`
    },
    /* al cerrar: { que, porque, haz, op } */
    cierre(c) {
      if (!c.n) return { que: c.abiertas ? "Todavía tienes una operación abierta." : c.hoy ? "Hoy no has operado." : "Ese día no operaste.", porque: c.abiertas ? "Hasta que no se cierre no se puede valorar el día." : "Si no salió una entrada de tu plan, esperar fue seguirlo.", haz: c.abiertas ? "" : "Mira si hubo una entrada clara de las tuyas y apunta por qué no la tomaste: así sabrás si fue paciencia o duda." };
      if (c.mala) {
        const m = c.mala, hist = m.veces > 1 ? `Te ha pasado ${veces(m.veces)} en 90 días y, en total, esas operaciones suman ${r1(m.suma)}.` : "Es la primera vez en 90 días: es más fácil corregirlo ahora que cuando sea costumbre.";
        const dentro = c.media != null ? ` Cuando sigues el plan, tu media es ${r1(c.media)} por operación.` : "";
        return { que: `Tu operación de las ${m.hora} en ${m.sym} se salió del plan: ${m.bad}. ${m.r < 0 ? `Terminó en ${r1(m.r)}.` : `Terminó en ${r1(m.r)}, pero ganar así te enseña a repetirlo.`}`, porque: hist + dentro, haz: m.haz, op: m.id };
      }
      if (c.tot < 0) return { que: `${c.n === 1 ? "Tu operación siguió" : `Tus ${c.n} operaciones siguieron`} el plan y el día terminó en ${r1(c.tot)}.`, porque: (c.media != null ? `En 90 días, tus operaciones dentro del plan dan ${r1(c.media)} de media. ` : "") + "Un día así entra en lo normal y no es motivo para cambiar nada.", haz: `Abre la que más perdió (${c.peor.hora}, ${c.peor.sym}) y mira si volverías a entrar igual. Si la respuesta es sí, no toques nada.`, op: c.peor.id };
      return { que: `${c.n === 1 ? "Tu operación siguió" : `Tus ${c.n} operaciones siguieron`} el plan y el día terminó en ${r1(c.tot)}.`, porque: "Para repetirlo necesitas saber qué viste antes de entrar, no solo que salió bien.", haz: `Abre la mejor (${c.mejor.hora}, ${c.mejor.sym}) y apunta qué viste justo antes de entrar.`, op: c.mejor.id };
    },
    /* mientras operas: lo que toca ahora mismo [título, texto] */
    ahora(c) {
      if (c.pausa) return [`Estás en pausa hasta las ${c.pausa}`, "Aléjate de la pantalla. Al volver, mira primero si la entrada que buscabas sigue siendo de tu plan."];
      if (c.dr <= -c.limN) return ["Has llegado a tu límite del día", `Llevas ${r1(c.dr)} y tu límite es ${c.lim}. No abras más: pasa a «Al cerrar» y mira qué ocurrió con calma.`];
      if (c.n >= c.max) return [c.n > c.max ? "Has pasado tu máximo de operaciones" : `Has hecho tus ${c.max} operaciones`, "Por hoy no abras más. Deja que termine lo que tengas abierto y pasa a «Al cerrar»."];
      if (c.dos) return ["Llevas dos pérdidas seguidas", c.regla ? `Tu regla para esto: si ${c.regla[0]}, ${c.regla[1]}.` : "Para diez minutos antes de mirar otra entrada: la siguiente tiene que salir de tu plan, no de querer recuperar."];
      if (c.noticia) return [`Noticia fuerte a las ${c.noticia.h}`, `${c.noticia.t}. De ${c.noticia.a} a ${c.noticia.b} el precio puede saltarse tu stop: espera a que pase.`];
      if (c.mala) return ["Antes de la siguiente", `En la de las ${c.mala.hora}: ${c.mala.bad}. ${c.mala.haz}`];
      const q = c.max - c.n;
      return [c.n ? `Te ${q === 1 ? "queda 1 operación" : `quedan ${q} operaciones`}` : "Aún no has entrado", c.n ? "Resérvala para una entrada que cumpla todo tu plan. No hace falta usarla." : `Tienes hasta ${c.max}. Antes de entrar, di en voz alta dónde va el stop y por qué entras ahí.`];
    }
  };

  /* ===================== DATOS ===================== */
  const hhmm = t => new Date(t).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  const hm = m => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const dur = m => m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? " " + (m % 60) + " min" : ""}` : `${Math.max(1, m)} min`;
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1), low = s => s.charAt(0).toLowerCase() + s.slice(1);
  const NEWS = 15; // minutos antes y después de una noticia fuerte
  const typing = () => { const a = document.activeElement; return !!(a && a.closest && a.closest("#main") && a.matches("input,textarea,select")); };
  const re = () => { S.lastView = null; A.render(); };
  let rq = 0; const rep = () => { cancelAnimationFrame(rq); rq = requestAnimationFrame(() => { if (window.tkOn("inicio") && !typing()) re(); }); };

  /* el día que se mira: hoy, o el de #informe/AAAA-MM-DD */
  function dayOf() {
    const h = location.hash.replace(/^#/, "").split("/"), t = todayKey();
    if (h[0] !== "informe") return t;
    const k = /^\d{4}-\d\d-\d\d$/.test(h[1] || "") ? h[1] : S.repDay || t; return k > t ? t : k;
  }
  function dataOf(k) {
    const D = X2.hData(); if (k === todayKey()) return D;
    const T = S.trades.filter(t => t.open_time && dayKey(t.open_time) === k), W = A.planWins(D.p);
    const mi = s => { const [h, m] = String(s || "0:0").split(":").map(Number); return h * 60 + (m || 0); };
    const b = W && W.length ? W[W.length - 1][1] : mi(D.p.end), a = W && W.length ? W[0][0] : mi(D.p.start);
    return Object.assign({}, D, { day: k, today: T, st: tradeStats(T), todayEv: ((S.news || {}).events || []).filter(e => dayKey(e.ts) === k && (!A.newsMine || A.newsMine(e))), phase: "despues", now: 1440, a, b, wi: 0 });
  }
  const haz = (f, D) => { const p = D.p, k = X2.NK(f.fix || ""), t = TXT.haz[k]; return t ? t({ max: p.maxTrades || 3, lim: "−" + fmtLim(p.dayLimitR || 2, 1).replace(/<[^>]+>/g, " ").trim(), risk: num(p.riskPct, 2).replace(/,?0+$/, ""), fin: hm(D.b) }) : f.fix; };
  const opTxt = t => ({ id: t.id, hora: hhmm(t.open_time), sym: t.symbol || "", r: +t.r || 0 });
  function malaOf(L, D) {
    const B = L.filter(t => !evaluate(t).good).sort((a, b) => (+a.r || 0) - (+b.r || 0))[0]; if (!B) return null;
    const f = evaluate(B).fail[0], k = X2.NK(f.fix || ""), same = D.C90.filter(t => evaluate(t).fail.some(x => X2.NK(x.fix || "") === k));
    return Object.assign(opTxt(B), { bad: low(f.bad), haz: haz(f, D), veces: same.length, suma: same.reduce((s, t) => s + (+t.r || 0), 0) });
  }
  function cierreOf(D, hoy) {
    const L = closed(D.today), ok = D.C90.filter(t => evaluate(t).good), by = L.slice().sort((a, b) => b.r - a.r);
    return TXT.cierre({ hoy, n: L.length, abiertas: D.today.length - L.length, tot: L.reduce((s, t) => s + (+t.r || 0), 0), mala: malaOf(L, D), media: ok.length >= 10 ? ok.reduce((s, t) => s + (+t.r || 0), 0) / ok.length : null, mejor: by.length ? opTxt(by[0]) : null, peor: by.length ? opTxt(by[by.length - 1]) : null });
  }
  const highs = D => (D.todayEv || []).filter(e => e.impact === "High").map(e => ({ e, m: A.minOfDate(e.ts) })).sort((a, b) => a.m - b.m);
  const inWin = (D, m) => A.inPlanWin ? A.inPlanWin(D.p, m, NEWS) : m >= D.a - NEWS && m <= D.b + NEWS;
  const reglaOf = M => { const clean = s => low(String(s || "").trim().replace(/[\s,.;:]+$/, "")), b = (S.basePlan && S.basePlan.rules || [])[0]; return M && M.sit ? [clean(M.sit), clean(M.then)] : b && b.si ? [clean(b.si), clean(b.entonces)] : null; };
  const dlog = k => X3.dlogOf(k).close || {};
  const seen = () => lsGet("tk-nv2", "") === todayKey() || (() => { try { return localStorage.getItem("tk-nv") === todayKey(); } catch (e) { return false; } })();

  /* ===================== PIEZAS ===================== */
  const card = (t, body, link, cls) => `<section class="hw-c ${cls || ""}"><div class="hw-h"><h2>${t}</h2>${link || ""}</div>${body}</section>`;
  const link = (h, t, x) => `<a class="hw-l" href="${h}"${x || ""}>${t}</a>`;
  const stat = (l, v, s, dot) => `<div class="hw-s"><small>${l}</small><b>${dot ? `<i class="hw-dot s-${dot}"></i>` : ""}${v}</b><span>${s}</span></div>`;
  const step = (n, ok, t, body) => `<section class="hw-c hw-st${ok ? " ok" : ""}"><div class="hw-h"><h2><i aria-hidden="true">${ok ? I(IC.check, 14, 2.6) : n}</i>${t}</h2>${ok ? '<span class="hw-ok">Hecho</span>' : ""}</div>${body}</section>`;
  const linea = (D, P, k) => card(`Tu sesión${k === todayKey() ? "" : " de ese día"}, ${esc(A.winsTxt ? A.winsTxt(D.p, " · ") : D.p.start + "–" + D.p.end)}`, P.tl, D.today.length ? '<span class="hw-m">Cada punto es una operación</span>' : "", "hw-tl");

  /* tus normas, con su estado; y las noticias fuertes, que avisan pero no cuentan como norma rota */
  function normas(D, P, hoy) {
    const H = highs(D).filter(x => inWin(D, x.m)); let row = "";
    if (H.length || (hoy && S.news)) {
      const hit = H.length && D.today.find(t => H.some(x => Math.abs(A.minOfDate(t.open_time) - x.m) <= NEWS));
      row = `<div class="hc-r ${hit ? "warn" : D.today.length ? "ok" : "idle"}"><i>${hit ? "!" : D.today.length ? I(IC.check, 12, 2.8) : ""}</i><span><b>Lejos de noticias fuertes</b><small>${hit ? `entraste a las ${hhmm(hit.open_time)}` : H.length ? H.slice(0, 2).map(x => `${hm(x.m - NEWS)}–${hm(x.m + NEWS)}`).join(" y ") : "hoy no hay"}</small></span></div>`;
    }
    return card(hoy ? "Tus normas de hoy" : "Tus normas ese día", P.rules.replace(/<\/div>$/, row + "</div>"), link("#plan", "Cambiar en Plan"));
  }
  const noticias = P => `<div class="hc-nx">${P.nx.map(e => `<a href="#noticias" data-hynv><time>${hhmm(e.ts)}</time><i class="${e.impact === "High" ? "hi" : ""}"></i><span>${esc(e.country || e.cur || "")} · ${esc(e.title || "")}</span><small>${e.impact === "High" ? "Fuerte" : "Media"}</small></a>`).join("")}</div>`;
  const recd = (P, D) => { const rc = window.tkRecFor ? window.tkRecFor(P.hl >= 1 ? "calenton" : D.st.n && P.dr < 0 ? "perdida" : "antes") : null; return rc ? `<p class="hw-m">Tu recordatorio: «${esc(rc)}»</p>` : ""; };

  /* huecos para «Mejorar»: tkMejorarHoy("antes" | "mientras" | "cierre") devuelve el HTML de una tarjeta o "".
     En «cierre», si devuelve algo, sustituye a «Lo que te enseña el día». tkMejorarBind(raíz) activa sus botones. */
  const prof = () => { try { return window.tkProfesHoy && window.tkProfesHoy() || ""; } catch (e) { return ""; } }; // un profesor te ha escrito
  const mej = m => { try { return window.tkMejorarHoy && window.tkMejorarHoy(m) || ""; } catch (e) { return ""; } };

  /* ---------- antes de operar ---------- */
  const pasos = (D, P) => { const H = highs(D).filter(x => inWin(D, x.m)); return [!healthOk() || X2.mDone(P.M), !H.length || seen(), !!P.com]; };
  function antes(D, P) {
    const [a, b, c] = pasos(D, P), H = highs(D), inS = H.filter(x => inWin(D, x.m)), R = reglaOf(P.M);
    const prev = Object.keys(S.dlog || {}).filter(k => /^d\d/.test(k) && k.slice(1) < todayKey() && ((S.dlog[k] || {}).close || {}).manana).sort().pop(), ayer = prev && S.dlog[prev].close.manana;
    const nt = !S.news ? "Mirando las noticias de hoy…" : inS.length ? `Hay <b>${inS.length === 1 ? "una noticia fuerte" : inS.length + " noticias fuertes"}</b> en tu horario: ${inS.slice(0, 2).map(x => `${esc(x.e.title)} a las ${hm(x.m)}`).join(" y ")}. De ${hm(inS[0].m - NEWS)} a ${hm(inS[0].m + NEWS)}, mejor no abrir nada.` : H.length ? "Las noticias fuertes de hoy caen fuera de tu horario." : "Hoy no hay noticias fuertes.";
    const sv = window.tkSaveStrip ? window.tkSaveStrip() : "";
    return `<div class="hw-3">
      ${step(1, a, "¿Cómo llegas hoy?", `<div class="hx hw-q"><div class="hx-q" id="hxq" aria-live="polite">${X2.heroQ(D)}</div></div>`)}
      ${step(2, b, "Lo que hay hoy", `<p class="hw-p">${nt}</p>${window.tkCoachLines ? window.tkCoachLines() : ""}${ayer ? `<p class="hw-m">Lo último que te dijiste al cerrar: «${esc(ayer)}»</p>` : ""}${P.nx.length ? noticias(P) : ""}<div class="hw-r">${b ? "" : '<button type="button" class="btn2" data-hyseen>Lo he visto</button>'}${link("#noticias", "Ver todas las noticias", " data-hynv")}</div>`)}
      ${step(3, c, "Tu regla y tu compromiso", `${R ? `<p class="hw-p"><b>Si</b> ${esc(R[0])}, <b>${esc(R[1])}</b>.</p>` : `<p class="hw-p">Aún no tienes una regla para los momentos difíciles. ${link("#plan", "Crear una en Plan")}</p>`}${recd(P, D)}${c ? `<p class="hw-m">Te comprometiste con tu plan a las ${hhmm(S.planOk.ts)}.</p>` : '<button type="button" class="btn hw-full" data-pcommit>Me comprometo hoy</button>'}`)}</div>
      ${prof()}${mej("antes")}
      ${linea(D, P, todayKey())}
      <div class="hw-sr${sv ? " sv" : ""}">${stat("Semáforo", esc(P.lt), esc(P.why || "con lo que sé ahora"), P.lv)}${stat("Hoy puedes perder", P.margin > 0 ? fmtVabs(P.margin) : "0", "como máximo")}${sv}</div>
      ${normas(D, P, true)}`;
  }

  /* ---------- mientras operas ---------- */
  function mientras(D, P) {
    const L = closed(D.today).sort((a, b) => new Date(a.close_time || a.open_time) - new Date(b.close_time || b.open_time)), l2 = L.slice(-2), nx = highs(D).find(x => D.now >= x.m - NEWS && D.now <= x.m + NEWS), p = D.p, limN = p.dayLimitR || 2;
    const [t, x] = TXT.ahora({ pausa: P.pu ? hhmm(P.pu) : "", dr: P.dr, limN, lim: "−" + num(limN, 1).replace(",0", "") + " R", n: P.used, max: P.mx, dos: l2.length === 2 && l2.every(o => +o.r < 0), regla: reglaOf(P.M), noticia: nx ? { h: hm(nx.m), a: hm(nx.m - NEWS), b: hm(nx.m + NEWS), t: nx.e.title || "Noticia" } : null, mala: malaOf(L, D) });
    return `${P.ins}
      <section class="hw-c hw-now"><div><small>Ahora</small><h2>${esc(t)}</h2><p class="hw-p">${esc(x)}</p></div><div class="hw-r"><button type="button" class="btn" data-hypause>${I(P.pu ? '<path d="M7 5l8 5-8 5z"/>' : '<path d="M7 5v10M13 5v10"/>', 16, 2)} ${P.pu ? "Terminar pausa" : esc(window.tkPauseLabel ? window.tkPauseLabel() : "Pausa 10 min")}</button><button type="button" class="btn2" data-act="emo">Registrar emoción</button><a class="btn2" href="#analizar">Abrir el gráfico</a></div></section>
      ${prof()}${mej("mientras")}
      ${linea(D, P, todayKey())}${normas(D, P, true)}
      <div class="hw-3 w">${card("Operaciones de hoy", `<div>${P.ops}</div>`)}${card("Tu regla de hoy", P.reglaIn)}${card("Próximas noticias", P.nx.length ? noticias(P) : '<p class="hw-m">No quedan noticias importantes hoy.</p>', link("#noticias", "Ver todas", " data-hynv"))}</div>`;
  }

  /* ---------- al cerrar (hoy u otro día): lo aprendido, el cierre y el informe ---------- */
  function cerrar(D, P, k) {
    const hoy = k === todayKey(), N = X2.infParts(k), c = cierreOf(D, hoy), cl = Object.assign({}, dlog(k), (S.hyC || {})[k]), sv = dlog(k).ts;
    const f = (id, l, ph) => `<label class="hw-f"><span>${l}</span><textarea data-hyc="${id}" rows="2" placeholder="${ph}">${esc(cl[id] || "")}</textarea></label>`;
    return `<div class="hw-cl"><div class="hw-col">
        ${hoy && mej("cierre") || `<section class="hw-c hw-les"><small>${hoy ? "Lo que te enseña el día" : "Lo que te enseñó ese día"}</small><h2>${esc(c.que)}</h2><p class="hw-p">${esc(c.porque)}</p>${c.haz ? `<div class="hw-haz"><small>La próxima vez</small><p>${esc(c.haz)}</p></div>` : ""}<div class="hw-r">${c.haz && hoy ? `<button type="button" class="btn2" data-hyuse="${esc(c.haz)}">Usarlo para mañana</button>` : ""}${c.op ? link("#op/" + encodeURIComponent(c.op), "Abrir la operación") : ""}</div></section>`}
        <div class="hw-k">${N.kpis}</div></div>
        ${card(hoy ? "Tu cierre · 2 minutos" : "Tu cierre de ese día", `${f("bien", "Lo que hiciste bien", "Escribe o dicta…")}${f("mejor", "Lo que mejorarías", "Escribe o dicta…")}${f("manana", "Una cosa para " + (hoy ? "mañana" : "el día siguiente"), "La verás aquí al empezar")}<button type="button" class="btn hw-full" data-hysave>${sv ? "Guardar cambios" : "Guardar mi cierre"}</button>`, sv ? '<span class="hw-ok">Guardado</span>' : "")}</div>
      ${card(hoy ? "Operaciones de hoy" : "Operaciones de ese día", `<div>${N.D.length || hoy ? P.ops : '<p class="hw-m">No operaste este día.</p>'}</div>`, link("#historial", "Ver en Diario"))}
      ${linea(D, P, k)}${normas(D, P, hoy)}
      <div class="hw-3">${N.emoC}${N.symC}${N.notC}</div>`;
  }

  /* ===================== LA PÁGINA ===================== */
  const MOM = [["antes", "Antes de operar", "Antes"], ["mientras", "Mientras operas", "Mientras"], ["cerrar", "Al cerrar", "Al cerrar"]], AUTO = { antes: "antes", en: "mientras", despues: "cerrar" };
  function momOf(D) {
    if (S.hyM && S.hyM.ph === D.phase && S.hyM.k === todayKey()) return S.hyM.m; // lo que elegiste vale hasta que cambia el momento
    return location.hash.startsWith("#informe") ? "cerrar" : AUTO[D.phase];
  }
  function view() {
    const k = dayOf(), hoy = k === todayKey(), D = dataOf(k), P = X2.hoyParts(D), m = hoy ? momOf(D) : "cerrar", ph = D.phase;
    /* de la tarjeta «Tu regla de hoy» solo lo de dentro: el título ya lo pone la sección */
    P.reglaIn = P.regla.replace(/^<div[^>]*><span class="hc-k">Tu regla de hoy<\/span>/, "").replace(/<\/div>$/, "");
    /* sin chequeo también hay regla: la de tu plan */
    const R0 = P.M && P.M.sit ? null : reglaOf(null); if (R0) P.reglaIn = P.reglaIn.replace(/<p class="hc-si m">[^<]*<\/p>/, `<p class="hc-si"><b>Si</b> ${esc(R0[0])} <b>→</b> ${esc(R0[1])}</p>`);
    const h = new Date().getHours(), hi = (h < 6 || h >= 21 ? "Buenas noches" : h < 14 ? "Buenos días" : "Buenas tardes"), nm = esc((S.name || "").split(" ")[0]);
    const dt = new Date(k + "T12:00"), dl = o => cap(dt.toLocaleDateString("es-ES", o)), C = closed(D.today), ok = C.filter(t => evaluate(t).good).length, st = pasos(D, P), nOk = st.filter(Boolean).length;
    const res = C.length ? `${ok} de ${C.length} dentro del plan` : D.today.length ? "con operaciones abiertas" : "sin operaciones";
    const h1 = !hoy ? dl({ weekday: "long", day: "numeric", month: "long" }) : ph === "antes" ? `${D.wi ? "Tu siguiente horario" : "Tu sesión"} empieza a las ${hm(D.a)}` : ph === "en" ? `Te ${D.b - D.now === 1 ? "queda" : "quedan"} ${dur(D.b - D.now)} de sesión` : `Sesión terminada: ${res}`;
    const sub = !hoy ? cap(res) : ph === "antes" ? `Faltan ${dur(D.a - D.now)}. ${nOk === 3 ? "Ya lo tienes todo listo." : `${nOk ? "Te queda" + (nOk === 2 ? "" : "n") : "Son"} ${3 - nOk} ${nOk === 2 ? "paso" : "pasos"} antes de operar.`}` : ph === "en" ? cap(res) + "." : dlog(k).ts ? "Tu cierre está guardado." : "Queda tu cierre: dos minutos.";
    const un = S.user && S.user.user_metadata && S.user.user_metadata.name, ask = hoy && !(un && !/\d/.test(un)) ? ' <button type="button" class="hw-name" data-hyname>¿Cómo te llamas?</button>' : "";
    const info = { antes: `${nOk} de 3 listo${nOk === 1 ? "" : "s"}`, mientras: ph === "antes" && !P.used ? `a las ${hm(D.a)}` : `${P.used} de ${P.mx} hechas`, cerrar: ph !== "despues" ? `a las ${hm(D.b)}` : dlog(k).ts ? "cierre guardado" : "falta tu cierre" };
    const body = m === "antes" ? antes(D, P) : m === "mientras" ? mientras(D, P) : cerrar(D, P, k);
    return `${window.tkCrumb ? window.tkCrumb("inicio") : ""}<div class="hc hw" data-m="${m}" data-day="${k}">
      <header class="hw-top"><div><h1>${h1}</h1><p>${hoy ? `${hi}${nm ? ", " + nm : ""}. ` : ""}${sub}${ask}</p></div>
        <div class="hw-days"><button type="button" class="xpb" data-hyday="-1" aria-label="Día anterior">${I(IC.left, 16, 2)}</button><label class="hw-date"><span>${dl({ weekday: "short", day: "numeric", month: "short" })}</span><input type="date" id="hyD" value="${k}" max="${todayKey()}" aria-label="Elegir día"></label><button type="button" class="xpb" data-hyday="1" aria-label="Día siguiente"${hoy ? " disabled" : ""}>${I(IC.right, 16, 2)}</button>${hoy ? "" : '<a class="btn2" href="#inicio">Volver a hoy</a>'}<button type="button" class="btn hw-add" data-act="addop">${I(IC.plus, 15, 2.2)} Operación</button></div></header>
      ${hoy ? `<div class="hw-tabs" role="group" aria-label="Momento del día">${MOM.map(([x, l, s]) => `<button type="button" data-hym="${x}" aria-pressed="${x === m}"><b><span class="l">${l}</span><span class="s">${s}</span></b><small>${info[x]}</small></button>`).join("")}</div>` : ""}
      ${body}
      ${hoy ? `<section class="hb hb-full hw-blq" aria-label="Tus bloques"><div class="hb-l"><div class="hb-mrow"><h2>Tus bloques</h2><div class="hx-sw" role="group" aria-label="Tus diseños"${window.tkBloques && window.tkBloques.many() ? "" : " hidden"}><button type="button" data-home="grid" aria-pressed="true" title="Tus bloques" aria-label="Tus bloques">${I('<rect x="3" y="3" width="6" height="6" rx="1.5"/><rect x="11" y="3" width="6" height="6" rx="1.5"/><rect x="3" y="11" width="6" height="6" rx="1.5"/><rect x="11" y="11" width="6" height="6" rx="1.5"/>', 15)}</button></div></div>${X2.homeGrid(D)}</div></section>` : ""}</div>`;
  }

  /* lo que falta por cargar se pide una vez; al llegar se vuelve a pintar */
  const asked = {};
  function load() {
    const go = (id, done, fn) => { if (done || asked[id]) return; asked[id] = 1; Promise.resolve().then(fn).then(rep, () => 0).then(() => { setTimeout(() => { delete asked[id]; }, 20000); }); };
    X2.loadAll();
    go("mente", S.menteLoaded || !healthOk(), () => X2.loadMente()); go("plan", S.planOk, () => X2.loadPlanOk());
    go("dlog", S.d3Loaded, () => X3.loadAllD()); go("news", S.news || !window.tkLoadNews, () => window.tkLoadNews());
  }
  const goDay = k => { const t = todayKey(); if (k > t) k = t; S.repDay = k; S.hyM = null; const h = k === t ? "#inicio" : "#informe/" + k; if (document.activeElement) document.activeElement.blur(); if (location.hash === h) re(); else location.hash = h; };
  function bind() {
    const root = document.querySelector(".hw"); if (!root) return;
    const k = root.dataset.day, q = s => root.querySelectorAll(s), on = (s, f) => q(s).forEach(b => { b.onclick = e => f(b, e); });
    load(); X2.bindHero(); X2.bindTiles(); X2.infBind(k);
    if (window.tkMejorarBind) window.tkMejorarBind(root);
    if (window.tkBloques) { window.tkBloques.load(); if (root.querySelector(".hw-blq")) window.tkBloques.bind(); }
    on("[data-hym]", b => { setM(b.dataset.hym); const x = document.querySelector(`[data-hym="${b.dataset.hym}"]`); if (x) x.focus({ preventScroll: true }); });
    on("[data-hyday]", b => { const d = new Date(k + "T12:00"); d.setDate(d.getDate() + +b.dataset.hyday); goDay(dayKey(d)); });
    const di = root.querySelector("#hyD"); if (di) { di.onchange = () => { if (di.value) goDay(di.value); }; di.parentNode.onclick = e => { if (di.showPicker && e.target !== di) { try { di.showPicker(); } catch (x) { di.focus(); } } }; }
    const setM = m => { S.hyM = { m, ph: X2.hData().phase, k: todayKey() }; re(); };
    q('.hw-c a[href="#inicio"]').forEach(x => { x.onclick = e => { e.preventDefault(); setM("antes"); window.scrollTo(0, 0); }; }); // «Hacer el chequeo» está en Antes
    on("[data-hypause]", () => { if (S.pauseUntil && S.pauseUntil > Date.now()) S.pauseUntil = 0; else if (window.tkPause) window.tkPause(); else S.pauseUntil = Date.now() + 6e5; re(); });
    on("[data-hyseen]", () => { lsSet("tk-nv2", todayKey()); re(); });
    q("[data-hynv]").forEach(a => a.addEventListener("click", () => lsSet("tk-nv2", todayKey())));
    q("[data-pcommit]").forEach(b => b.addEventListener("click", () => setTimeout(rep, 30))); // el compromiso lo guarda bindWidgets
    const hq = root.querySelector("#hxq"), was = X2.mDone((S.mente || {})[todayKey()]); if (hq) hq.addEventListener("click", () => setTimeout(() => { if (X2.mDone((S.mente || {})[todayKey()]) !== was) rep(); }, 260));
    on("[data-hyname]", async () => { const n = await tkAsk({ title: "Tu nombre", label: "¿Cómo quieres que te llame Tickora?", value: S.name || "", okTxt: "Guardar" }); if (!n) return; S.name = n; S.user.user_metadata = Object.assign({}, S.user.user_metadata, { name: n }); re(); await sb.auth.updateUser({ data: { name: n } }); });
    /* tu cierre: lo que escribes no se pierde aunque la página se repinte antes de guardar */
    const draft = (id, v) => { S.hyC = S.hyC || {}; S.hyC[k] = Object.assign({}, S.hyC[k], { [id]: v }); };
    q("[data-hyc]").forEach(t => { t.oninput = () => draft(t.dataset.hyc, t.value); });
    on("[data-hyuse]", b => { const t = root.querySelector('[data-hyc="manana"]'); t.value = b.dataset.hyuse; draft("manana", t.value); t.focus(); });
    on("[data-hysave]", async b => {
      const v = {}; q("[data-hyc]").forEach(t => { v[t.dataset.hyc] = t.value.trim(); });
      if (!v.bien && !v.mejor && !v.manana) { toast("Escribe al menos una cosa"); return; }
      b.disabled = true;
      try { /* se parte de lo último guardado: un campo vacío que no has tocado no borra lo que hubiera */
        const { data, error } = await sb.from("docs").select("data").eq("col", "dlog").eq("id", "d" + k).maybeSingle(); if (error) throw error;
        const old = (data && data.data) || {}, mine = (S.hyC || {})[k] || {}; Object.keys(v).forEach(f => { if (!v[f] && !(f in mine)) delete v[f]; });
        if (!(await X3.setDlog(k, Object.assign({}, old, { close: Object.assign({}, old.close || {}, v, { ts: Date.now() }) })))) throw 0; if (S.hyC) delete S.hyC[k]; toast(k === todayKey() ? "Cierre guardado. Mañana verás tu frase al empezar" : "Cierre guardado"); re(); }
      catch (e) { b.disabled = false; toast("No se pudo guardar. Lo que has escrito sigue aquí: prueba otra vez"); }
    });
  }
  V.inicio = { view, bind };
  if (S.loaded && window.tkOn("inicio")) re();
})();
