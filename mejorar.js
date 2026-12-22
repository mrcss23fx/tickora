/* Tickora · Mejorar (22-dic-2026): un entrenador dentro de Progreso que trabaja una sola cosa cada vez.
   Las cuentas las hace mejorar-motor.js (con tests). Aquí están los textos, la página, los ejercicios y las tarjetas de Hoy.
   Camino: Entiéndelo → Entrénalo (con tus operaciones) → Protégete (tu regla) → Compruébalo (las veces siguientes).
   Es el único sitio que dice en qué centrarte: Disciplina y Hoy enseñan lo mismo.
   Se guarda en docs (col «mejorar», id «ahora»): { cur, done, apart, hist }. Sin IA: los textos los escribe Tickora. */
(function () {
  "use strict";
  const A = window.TKAPP, V = window.TK_VIEWS, M = window.TkMejorar, R = window.TkRules, X2 = window.TK_X2, X3 = window.TK_X3;
  if (!A || !V || !M || !R || !X2 || !X3) return;
  const { S, sb, esc, num, isPrac, toast } = A, $$ = (q, r) => (r || document).querySelectorAll(q);
  const re = () => { S.lastView = null; A.render(); };
  const I = (d, s) => `<svg viewBox="0 0 24 24" width="${s || 18}" height="${s || 18}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const CHECK = '<path d="M5 12.5l4.5 4.5L19 7.5"/>', CROSS = '<path d="M7 7l10 10M17 7L7 17"/>';
  const pl = (n, a, b) => `${n} ${n === 1 ? a : b}`, rr = v => (v > 0.04 ? "+" : v < -0.04 ? "−" : "") + num(Math.abs(v), 1) + " R", pc = v => num(v, 2).replace(/,?0+$/, "") + " %";
  const hhmm = ts => new Date(ts).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }), low = s => s.charAt(0).toLowerCase() + s.slice(1), cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const clean = s => String(s || "").trim().replace(/[\s.]+$/, "");

  /* ---------- los textos de cada fallo ----------
     t: qué pasa · why: por qué importa · ok: superado · bar: los fallos, en corto · oc: las ocasiones · q/ans: el ejercicio
     si + rules: la regla («Si…, …»), con los minutos de pausa si los tiene */
  const T = {
    prisa: { t: "Vuelves a entrar demasiado pronto después de perder", s: "Entras con prisa después de perder", why: g => `En los ${g} minutos después de una pérdida es fácil entrar para recuperar, y no porque toque según tu plan.`, ok: "Ya no entras con prisa después de perder", bar: (n, g) => pl(n, "entrada", "entradas") + ` antes de ${g} minutos`, oc: "veces que perdiste",
      q: "¿Entras o esperas?", ans: ["Entro", "Espero"], si: "Si pierdo una,", rules: [["me levanto 10 minutos", 10], ["escribo por qué la perdí antes de buscar otra", 10], ["dejo de mirar el gráfico media hora", 30], ["cierro el gráfico hasta el día siguiente", 720]], good: "esperaste", bad: "volviste a entrar enseguida" },
    demas: { t: "Haces más operaciones de las que dice tu plan", s: "Haces operaciones de más", why: () => "Las que van después de tu máximo no estaban en tu plan: suelen salir del aburrimiento o de las ganas de recuperar.", ok: "Ya paras en tu máximo de operaciones", bar: n => pl(n, "operación de más", "operaciones de más"), oc: "días que llegaste a tu máximo",
      q: "¿Entras o paras?", ans: ["Entro", "Paro por hoy"], si: "Si llego a mi máximo,", rules: [["cierro la plataforma y escribo mi cierre"], ["apago la pantalla y salgo de la habitación"], ["apunto las ideas que vea, sin entrar"]], good: "paraste", bad: "seguiste operando" },
    limite: { t: "Sigues operando después de llegar a tu límite del día", s: "Sigues después de tu límite", why: () => "Tu límite del día está para que un mal día no se convierta en una mala semana. Pasado ese punto decide el enfado, no el plan.", ok: "Ya paras en tu límite del día", bar: n => pl(n, "operación después del límite", "operaciones después del límite"), oc: "días que llegaste a tu límite",
      q: "¿Entras o paras?", ans: ["Entro", "Paro por hoy"], si: "Si llego a mi límite del día,", rules: [["cierro la plataforma y no la abro hasta mañana"], ["escribo qué ha pasado y salgo a andar"], ["se lo cuento a alguien antes de tocar nada"]], good: "paraste", bad: "seguiste operando" },
    cansado: { t: "Operas igual aunque llegues mal", s: "Operas igual los días malos", why: () => "Los días que duermes poco o llegas mal se decide peor. No hace falta dejar de operar: basta con arriesgar menos.", ok: "Ya te cuidas los días malos", bar: n => pl(n, "operación sin bajar el ritmo", "operaciones sin bajar el ritmo"), oc: "días que llegaste mal",
      q: "¿Cómo operas hoy?", ans: ["Como siempre", "Con cuidado"], si: "Si llego mal al día,", rules: [["opero con la mitad de riesgo y como mucho una vez"], ["hoy solo miro y apunto"], ["practico en backtesting en vez de operar"]], good: "bajaste el ritmo", bad: "operaste como siempre" },
    horario: { t: "Operas fuera de tu horario", s: "Operas fuera de tu horario", why: () => "Elegiste tus horas con calma, cuando mejor operas. Fuera de ellas se suele entrar por aburrimiento o para recuperar.", ok: "Ya operas solo en tu horario", bar: n => pl(n, "operación fuera de hora", "operaciones fuera de hora"), oc: "operaciones",
      q: "¿Entras o lo dejas?", ans: ["Entro", "Lo dejo"], si: "Si es fuera de mi horario,", rules: [["cierro el gráfico"], ["apunto la idea y no entro"], ["pongo una alarma y vuelvo a mi hora"]], good: "operaste en tu horario", bad: "operaste fuera de tu horario" },
    pasas: { t: "Arriesgas más de lo que dice tu plan", s: "Arriesgas más de la cuenta", why: () => "Con un riesgo distinto cada vez, una sola pérdida grande borra varias ganancias buenas.", ok: "Ya arriesgas siempre lo tuyo", bar: n => pl(n, "operación con más riesgo", "operaciones con más riesgo"), oc: "operaciones",
      q: "¿Cuántos lotes?", si: "Antes de cada entrada,", rules: [["calculo el tamaño con el stop puesto"], ["uso la calculadora y no lo pongo a ojo"], ["digo en voz alta cuánto pierdo si sale mal"]], good: "arriesgaste lo tuyo", bad: "arriesgaste de más" },
    subes: { t: "Subes el tamaño justo después de perder", s: "Subes el tamaño tras perder", why: () => "Es la forma más rápida de convertir una pérdida normal en una grande: quieres recuperarla de una vez.", ok: "Ya no subes el tamaño después de perder", bar: n => pl(n, "vez subiendo el tamaño", "veces subiendo el tamaño"), oc: "operaciones después de perder",
      q: "Acabas de perder. ¿Cuántos lotes?", si: "Si pierdo una,", rules: [["la siguiente va con el mismo riesgo"], ["la siguiente va con la mitad de riesgo"], ["calculo el tamaño otra vez desde cero"]], good: "no subiste el tamaño", bad: "subiste el tamaño" },
    sinstop: { t: "Entras sin stop", s: "Entras sin stop", why: () => "Sin stop no sabes cuánto puedes perder, así que tampoco puedes calcular el tamaño.", ok: "Ya entras siempre con stop", bar: n => pl(n, "operación sin stop", "operaciones sin stop"), oc: "operaciones",
      q: "¿Cuántos lotes?", si: "Antes de cada entrada,", rules: [["decido dónde me equivoco y pongo ahí el stop"], ["si no sé dónde va el stop, no entro"], ["pongo el stop en la misma orden, no después"]], good: "entraste con stop", bad: "entraste sin stop" },
    mueves: { t: "Alejas el stop cuando va en tu contra", s: "Alejas el stop", why: () => "Al alejarlo cambias la pérdida que habías aceptado por otra más grande que no habías decidido.", ok: "Ya dejas el stop en su sitio", bar: n => pl(n, "vez alejando el stop", "veces alejando el stop"), oc: "operaciones con stop",
      q: "Si lo alejas, ¿cuánto arriesgas?", si: "Si el precio se acerca a mi stop,", rules: [["no lo toco: ya decidí esa pérdida"], ["quito las manos del ratón hasta que cierre"], ["solo puedo moverlo a favor"]], good: "dejaste el stop en su sitio", bad: "alejaste el stop" },
    cortas: { t: "Cierras las ganadoras antes de tu objetivo", s: "Cierras las ganadoras pronto", why: () => "El objetivo lo pusiste con calma. Si las cortas a medias pero las perdedoras llegan enteras, puedes acertar mucho y aun así perder.", ok: "Ya dejas correr tus ganadoras", bar: n => pl(n, "ganadora cortada", "ganadoras cortadas"), oc: "ganadoras",
      q: "¿La cierras o la dejas?", ans: ["La cierro", "La dejo"], si: "Si va ganando y quiero cerrarla,", rules: [["la dejo hasta mi objetivo o mi stop"], ["me alejo de la pantalla hasta que toque uno de los dos"], ["cierro solo la mitad y dejo el resto"]], good: "la dejaste llegar", bad: "cerraste antes de tu objetivo" },
    miedo: { t: "Cierras las perdedoras antes de que lleguen a tu stop", s: "Cierras por miedo antes del stop", why: () => "El stop ya dice dónde te equivocas. Si cierras antes, sales de operaciones que todavía podían darse la vuelta.", ok: "Ya dejas trabajar a tu stop", bar: n => pl(n, "cerrada antes del stop", "cerradas antes del stop"), oc: "perdedoras",
      q: "¿La cierras o la dejas?", ans: ["La cierro", "La dejo"], si: "Si va en contra y quiero cerrarla,", rules: [["la dejo: mi stop decide"], ["me levanto y vuelvo cuando toque el stop o el objetivo"], ["escribo qué ha cambiado y, si no sé decirlo, no la toco"]], good: "dejaste decidir al stop", bad: "cerraste antes de tu stop" },
    aguantas: { t: "Dejas crecer las que pierden más allá de tu stop", s: "Aguantas las que pierden", why: () => "Pierdes más de 1 R cuando el stop no estaba puesto en el mercado o esperaste a que volviera.", ok: "Ya no pierdes más de lo previsto", bar: n => pl(n, "pérdida de más de 1 R", "pérdidas de más de 1 R"), oc: "perdedoras",
      q: "¿La cierras o la dejas?", ans: ["La dejo", "La cierro"], si: "Si llega a mi stop,", rules: [["se acaba, sin esperar a que vuelva"], ["el stop está puesto en MetaTrader desde el principio"], ["cierro y me levanto de la silla"]], good: "cortaste en tu stop", bad: "aguantaste más allá de tu stop" },
    persigues: { t: "Entras tarde, cuando el precio ya se ha ido", s: "Persigues el precio", why: () => "Cuando entras después de un tirón, muchos ya están saliendo y tu stop queda en mal sitio.", ok: "Ya no persigues el precio", bar: n => pl(n, "entrada tarde", "entradas tarde"), oc: "entradas",
      q: "¿Entras o la dejas pasar?", ans: ["Entro", "La dejo pasar"], si: "Si el precio ya se ha ido,", rules: [["la dejo pasar"], ["espero a que vuelva a mi zona"], ["apunto la idea y busco la siguiente"]], good: "no perseguiste el precio", bad: "entraste cuando el precio ya se había ido" },
    sinestr: { t: "Entras en operaciones que no son de tu estrategia", s: "Entras sin tu estrategia", why: () => "Cada entrada que no es tuya suele salir cara y además no te deja saber si tu estrategia funciona.", ok: "Ya entras solo con tu estrategia", bar: n => pl(n, "entrada sin estrategia", "entradas sin estrategia"), oc: "entradas anotadas",
      q: "¿Es de las tuyas?", ans: ["Entro", "No es de las mías"], si: "Si no cumple mi estrategia,", rules: [["no entro y lo apunto"], ["digo en voz alta qué punto falta"], ["cierro ese gráfico y miro otro"]], good: "entraste con tu estrategia", bad: "entraste sin tu estrategia" },
    contra: { t: "Entras en contra de la dirección que llevaba el precio", s: "Entras a contracorriente", why: () => "Ir contra el movimiento de las últimas horas puede ser tu estrategia, pero en tus operaciones sale peor.", ok: "Ya no vas a contracorriente", bar: n => pl(n, "entrada a contracorriente", "entradas a contracorriente"), oc: "entradas",
      q: "¿Entras o esperas?", ans: ["Entro", "Espero"], si: "Si voy contra el movimiento,", rules: [["espero a que gire de verdad"], ["miro antes el gráfico de 1 hora"], ["no entro, salvo que mi estrategia lo diga por escrito"]], good: "fuiste a favor", bad: "entraste a contracorriente" },
    noconf: { t: "Entras antes de tener confirmación", s: "Entras sin confirmación", why: () => "Entrar antes de tiempo es adivinar. Perderte una operación no cuesta nada; entrar mal, sí.", ok: "Ya esperas la confirmación", bar: n => pl(n, "entrada sin confirmación", "entradas sin confirmación"), oc: "operaciones",
      q: "¿Entras o esperas?", ans: ["Entro", "Espero"], si: "Si falta la confirmación,", rules: [["no entro, aunque la pierda"], ["espero a que cierre la vela"], ["pongo una alerta y suelto el ratón"]], good: "esperaste la confirmación", bad: "entraste sin confirmación" },
    news: { t: "Entras justo después de una noticia fuerte", s: "Entras tras una noticia", why: () => "Tras una noticia el precio salta sin dirección clara y los stops se ejecutan peor.", ok: "Ya esperas después de las noticias", bar: n => pl(n, "entrada tras una noticia", "entradas tras una noticia"), oc: "operaciones",
      q: "¿Entras o esperas?", ans: ["Entro", "Espero"], si: "Si acaba de salir una noticia fuerte,", rules: [["espero 15 minutos"], ["ese rato solo miro"], ["no opero hasta la siguiente hora"]], good: "esperaste", bad: "entraste tras la noticia" },
    fakesig: { t: "Ves señales que no eran", s: "Ves señales que no eran", why: () => "Con ganas de operar, el ojo encuentra señales en todas partes. Decide tu lista de condiciones, no tus ganas.", ok: "Ya distingues tus señales", bar: n => pl(n, "señal que no era", "señales que no eran"), oc: "operaciones",
      q: "¿Es tu señal?", ans: ["Sí, entro", "No es mi señal"], si: "Si creo ver mi señal,", rules: [["compruebo todos los puntos antes de entrar"], ["si falta un punto, no es mi señal"], ["la comparo con un ejemplo bueno mío"]], good: "era tu señal", bad: "viste una señal que no era" },
    htf: { t: "No miras el gráfico grande antes de entrar", s: "No miras el gráfico grande", why: () => "Lo que en 5 minutos parece una subida puede ser un rebote dentro de una caída en 1 hora.", ok: "Ya miras el gráfico grande", bar: n => pl(n, "entrada sin mirarlo", "entradas sin mirarlo"), oc: "operaciones",
      q: "¿Entras o miras antes?", ans: ["Entro", "Miro el grande"], si: "Antes de entrar,", rules: [["miro el gráfico de 1 hora"], ["digo hacia dónde va el gráfico grande"], ["dibujo la zona en el gráfico grande"]], good: "lo miraste", bad: "entraste sin mirar el gráfico grande" }
  };
  const AREAS = [["analisis", "Análisis", '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>'], ["entrada", "Entrada", '<path d="M4 12h15M13 6l6 6-6 6"/>'], ["riesgo", "Riesgo", '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>'], ["salida", "Salida", '<path d="M20 12H5M11 6l-6 6 6 6"/>'], ["mente", "Mente", '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c2 2 5 2 7 0M9 9.5v.01M15 9.5v.01"/>']];
  const ruleTxt = w => w && w.rule ? `${T[w.k].si} ${clean(w.rule.txt)}` : "";

  /* ---------- lo guardado ---------- */
  let D = null, loading = null, failed = false;
  const watching = () => ["mejorar", "progreso", "hoy", "inicio"].includes(window.tkRoute().view);
  function load() {
    if (D || loading || !S.user) return loading;
    return loading = (async () => {
      try {
        const { data, error } = await sb.from("docs").select("data").eq("col", "mejorar").eq("id", "ahora").maybeSingle(); if (error) throw error;
        const d = (data && data.data) || {}; D = { cur: d.cur && T[d.cur.k] ? d.cur : null, done: (d.done || []).filter(x => T[x.k]), apart: d.apart || {}, hist: (d.hist || []).filter(x => T[x.k]) }; failed = false; foco();
      } catch (e) { failed = true; } // sin los datos no se guarda nada: podría borrar lo que ya había
      loading = null; if (watching() && !typing()) re();
    })();
  }
  const typing = () => { const a = document.activeElement; return !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); };
  async function save() { foco(); return X3.saveDoc("mejorar", "ahora", D); }
  /* el guardián avisa con la regla que entrenas (con las cuentas de verdad: la práctica no lanza avisos) */
  function foco() { const w = D && D.cur; if (window.tkGuardianFoco) window.tkGuardianFoco(w && w.rule && !isPrac(w.acct) && check(w).st === "en" ? { k: w.k, min: w.rule.min || null, txt: ruleTxt(w) } : null); }

  /* ---------- datos ---------- */
  const allReal = () => S.allTrades || S.trades || [];
  const scope = acct => { if (acct === (S.acctSel || "")) return S.trades || []; if (isPrac(acct)) return (S.btTrades && A.pracTrades ? A.pracTrades() : []).filter(t => t.account === acct); const a = acct && A.acctList().find(x => (x.a.id || "n:" + x.a.number) === acct); return a ? allReal().filter(t => String(t.account || "") === String(a.a.number || "")) : allReal(); };
  const gap = () => { const G = window.TkGuardian, c = G && G.cfg && G.cfg.cfg; return +(c && c.revengeMin) || R.DEF.revengeMin; };
  const tired = () => Object.entries(S.mente || {}).filter(([k, m]) => /^\d{4}-\d\d-\d\d$/.test(k) && X2.mDone(m) && (m.r <= 2 || X2.mScore(m) < 45)).map(([k]) => k);
  const opt = () => ({ gap: gap(), tired: tired(), planOf: t => A.planFor(t.account || null) || S.plan || {}, inPlan: t => A.evaluate(t).good, facts: t => VF[t.id] || null, strats: X3.strats().length, inHours: t => { const p = A.planFor(t.account || null) || S.plan || {}; return R.winsOf(p).length ? R.inPlanW(A.minOfDate(t.open_time), p) : null; } });
  const analyze = () => { const since = {}; ((D && D.done) || []).forEach(d => { since[d.k] = Math.max(since[d.k] || 0, d.ts); }); return M.analyze(S.trades, Object.assign(opt(), { since })); };
  const check = w => M.check(w, scope(w.acct), opt());

  /* ---------- las velas de tus operaciones ----------
     Para saber qué hizo el precio antes de entrar y después de salir. Se piden una vez por operación, las 60 últimas, y se
     guardan en este dispositivo. Si la fuente falla varias veces seguidas se deja para otro rato */
  const VF = (() => { try { return JSON.parse(localStorage.getItem("tk-mjv") || "{}") || {}; } catch (e) { return {}; } })();
  let vQ = null, vOff = 0;
  const vNeed = t => +t.sl && +t.open_price && t.close_time && (!VF[t.id] || (VF[t.id].open && Date.now() - VF[t.id].at > 6 * 36e5));
  const srcOf = sym => { const C = window.TkChart; if (!C) throw new Error("sin gráfico"); return C.U && C.U.binSym && C.U.binSym(sym) ? C.sources.binance() : C.sources.publico((n, b) => sb.functions.invoke(n, { body: b }), C.digits(sym)); };
  const vTxt = () => `Mirando qué hizo el precio en tus operaciones: ${vQ.i} de ${vQ.n}…`;
  function velas() {
    if (vQ || Date.now() < vOff || !window.TkChart) return;
    const L = (S.trades || []).filter(t => t.status === "closed" && t.open_time).sort((a, b) => Date.parse(b.open_time) - Date.parse(a.open_time)).slice(0, 60).filter(vNeed); if (!L.length) return;
    vQ = { n: L.length, i: 0 }; let bad = 0;
    const work = async () => {
      while (L.length && bad < 4) {
        const t = L.shift(), now = Date.now();
        try { const r = await srcOf(t.symbol).bars(t.symbol, "5m", Math.min(now, Date.parse(t.close_time) + 60 * 36e5)); VF[t.id] = Object.assign(M.barFacts(t, r.bars, now), { at: now }); bad = 0; } catch (e) { bad++; }
        vQ.i++; const p = document.getElementById("mjVel"); if (p) p.textContent = vTxt();
      }
    };
    Promise.all([work(), work(), work()]).then(() => {
      vOff = Date.now() + 10 * 6e4; vQ = null; // lo que haya fallado se vuelve a pedir pasados unos minutos
      const k = Object.keys(VF); if (k.length > 400) k.sort((a, b) => VF[a].at - VF[b].at).slice(0, k.length - 400).forEach(x => delete VF[x]);
      try { localStorage.setItem("tk-mjv", JSON.stringify(VF)); } catch (e) { /* sin sitio: se vuelven a pedir */ }
      if (window.tkOn("mejorar") && !X && !typing()) re(); else { const p = document.getElementById("mjVel"); if (p) p.remove(); }
    });
  }

  /* ---------- acciones ---------- */
  let panel = null, X = null, other = false; // panel abierto (ver / regla / comprobar), ejercicio en marcha y lista de otras cosas
  /* poner k como lo que se trabaja, con las cuentas de acct («» son todas las de verdad). f: lo que dice el análisis de ese fallo */
  function begin(k, acct, f) {
    if (D.cur) D.apart[D.cur.k] = D.cur; // lo que dejas a medias se guarda por si vuelves
    const old = D.apart[k]; delete D.apart[k];
    D.cur = old && old.acct === acct ? old : { k, acct, ts: Date.now(), gap: gap(), base: { n: f.n, bad: f.bad, cost: +f.cost.toFixed(2), ops: f.trades.length, tot: f.rest.n + f.trades.length, restN: f.rest.n, restR: +f.rest.r.toFixed(2), got: +f.got.toFixed(2), known: f.known }, ids: f.trades.slice(-30).map(t => t.id), ex: [], tries: [] };
  }
  async function start(k) {
    if (!D) return; const f = analyze().by[k]; if (D.cur && D.cur.k === k) return;
    begin(k, S.acctSel || "", f); panel = null; other = false; re(); window.scrollTo({ top: 0 }); await save();
  }
  /* cada regla probada, con lo que pasó: no se pisa nunca (la lee «Tu manual») */
  const entry = (w, st) => { const c = check(w); return { k: w.k, st, rule: ruleTxt(w), txt: w.rule.txt, acct: w.acct, start: w.start, end: st === "prueba" || st === "aparte" ? null : Date.now(), before: { n: w.base.n, bad: w.base.bad, cost: w.base.cost }, after: { n: c.n, bad: c.bad, cost: +c.cost.toFixed(2) } }; };
  async function setRule(txt, min, callado) {
    const w = D && D.cur; txt = clean(txt).slice(0, 140); if (!w || !txt) return;
    if (w.rule) { const c = check(w); D.hist.push(entry(w, c.st === "no" ? "no" : "cambiada")); w.tries = (w.tries || []).concat([{ txt: w.rule.txt, start: w.start, end: Date.now(), n: c.n, bad: c.bad }]).slice(-10); }
    w.rule = { txt, min: w.k === "prisa" ? min || 10 : null }; w.start = Date.now(); panel = null; re(); const ok = await save(); if (ok && !callado) toast("Regla guardada. Empiezo a contar desde ahora"); return ok;
  }
  async function finish(solo) { const w = D.cur, c = check(w); D.hist.push(entry(w, "superada")); D.done = D.done.filter(d => d.k !== w.k).concat([{ k: w.k, ts: c.last ? Math.max(w.start, c.last.seen + 1) : Date.now(), base: w.base, n: c.n, bad: c.bad, rule: w.rule.txt }]); D.cur = null; const ok = await save(); if (solo === true) { re(); return ok; } const a = analyze(); if (a.top[0]) await start(a.top[0].k); else re(); }

  /* ---------- la página ---------- */
  /* mismas piezas que Disciplina y Números: rótulo pequeño (.tr-k), tarjeta principal con luz morada (.tr-ms) y filas con línea fina (.tr-lvl) */
  const kick = (t, hl) => `<span class="tr-k${hl ? " hl" : ""}">${t}</span>`;
  const tag = (t, on) => `<span class="mj-tag${on ? " on" : ""}">${t}</span>`, btn = (t, d, pri) => `<button type="button" class="mj-b${pri ? " pri" : ""}" ${d}>${t}</button>`;
  const areaName = k => AREAS.find(a => a[0] === M.F[k].a)[1];
  const bar = (l, v, w, c) => `<div class="mj-bar"><div><span>${l}</span><b>${v}</b></div><i><u class="${c || ""}" style="width:${Math.max(2, Math.min(100, w)).toFixed(1)}%"></u></i></div>`;
  function costBars(k, b, g) {
    if (M.F[k].alt) { // lo que sacaste, frente a lo que habría pasado
      const left = b.got - b.cost, m = Math.max(Math.abs(b.got), Math.abs(left), .1);
      return bar("Lo que sacaste al cerrarlas", rr(b.got), Math.abs(b.got) / m * 100, "was") + bar("Si las hubieras dejado", rr(left), Math.abs(left) / m * 100) + `<p class="mj-sm">Mirado con las velas en ${b.known} de las ${b.ops}: qué tocó antes el precio, tu objetivo o tu stop.${b.known < 30 ? " Es una pista, todavía no una certeza." : ""}</p>`;
    }
    if (k === "aguantas") return bar("Lo que perdiste de más", rr(b.cost), 100, "neg") + `<p class="mj-sm">Es lo que pasó de 1 R en ${pl(b.ops, "operación", "operaciones")}. Una parte puede ser por saltos del precio, que no dependen de ti.</p>`;
    const mx = Math.max(Math.abs(b.cost), Math.abs(b.restR), .1), sgn = v => v < 0 ? "neg" : "pos";
    return bar(T[k].bar(b.ops, g), rr(b.cost), Math.abs(b.cost) / mx * 100, sgn(b.cost)) + (b.restN ? bar(b.restN === 1 ? "La otra" : `Las otras ${b.restN}`, rr(b.restR), Math.abs(b.restR) / mx * 100, sgn(b.restR)) : "") +
      `<p class="mj-sm">${b.cost < 0 ? "" : "De momento no te ha costado dinero, pero depende de la suerte y no de tu plan. "}${b.tot < 100 ? `Con ${b.tot} operaciones es una pista clara, todavía no una certeza.` : `Mirado en ${b.tot} operaciones.`}</p>`;
  }
  function rulePick(w) {
    const used = (w.tries || []).map(t => t.txt).concat(w.rule ? [w.rule.txt] : []), L = T[w.k].rules.filter(r => !used.includes(r[0]));
    return `<div class="mj-pan"><h3>${w.rule ? "Elige otra regla" : "Elige tu regla"}</h3><p class="mj-p">${T[w.k].si}</p>
      <div class="mj-rules">${L.map(([t, m]) => `<button type="button" class="mj-rule" data-mjrule="${esc(t)}" data-min="${m || ""}">${cap(esc(t))}</button>`).join("")}</div>
      <div class="mj-own"><input class="input" id="mjOwn" maxlength="140" value="${esc(own)}" placeholder="O escribe la tuya" aria-label="Tu regla">${btn("Usar la mía", "data-mjown")}</div>
      <p class="mj-sm">Decidirlo ahora, con calma, ayuda a cumplirlo luego. ${isPrac(w.acct) ? "En práctica solo se cuenta; los avisos son para tus cuentas de verdad." : w.k === "prisa" ? "Con Tickora abierta, al perder una te sale la cuenta atrás." : ["pasas", "subes"].includes(w.k) ? "Con Tickora abierta, te avisa cuando toque." : "Te la recuerdo cada día antes de operar."}</p></div>`;
  }
  let own = "";
  function trRow(t, extra) { return `<a class="mj-tr" href="#op/${encodeURIComponent(t.id)}"><span>${esc(t.symbol || "")}</span><small>${new Date(t.open_time).toLocaleDateString("es-ES", { day: "numeric", month: "short" })} · ${hhmm(t.open_time)}${extra || ""}</small><b>${rr(+t.r || 0)}</b></a>`; }
  function steps(w, c) {
    const nEx = (w.ex || []).length, S4 = [["ver", "Entiéndelo", `Tus ${pl(w.base.ops, "operación", "operaciones")}`, true], ["entrenar", "Entrénalo", nEx ? `${Math.min(nEx, 3)} de 3 veces` : "3 minutos", nEx >= 3], ["regla", "Protégete", w.rule ? "Tu regla, puesta" : "Elige tu regla", !!w.rule], ["comprobar", "Compruébalo", !w.rule ? "Al elegir tu regla" : c.seg ? `${c.run} de ${c.need} seguidas` : `${c.n} de ${c.need} veces`, c.st === "ok"]];
    const next = !nEx ? 1 : !w.rule ? 2 : nEx < 3 ? 1 : 3;
    return `<div class="mj-steps">${S4.map(([k, t, s, ok], i) => `<button type="button" class="mj-st${i === next ? " now" : ""}${ok ? " ok" : ""}" data-mjstep="${k}" ${k === "entrenar" ? "" : `aria-expanded="${panel === k}"`}><i>${ok ? I(CHECK, 14) : i + 1}</i><span><b>${t}</b><small>${s}</small></span></button>`).join("")}</div>`;
  }
  function dots(c) { return `<div class="mj-dots" role="img" aria-label="${c.good} bien y ${c.bad} mal">${c.dots.slice(-20).map(d => `<i class="${d ? "ok" : "no"}">${I(d ? CHECK : CROSS, 12)}</i>`).join("")}${!c.seg ? "<i></i>".repeat(Math.max(0, c.need - c.dots.length)) : ""}</div>`; }
  const scopeNote = w => w.acct === (S.acctSel || "") ? "" : `<p class="mj-sm">Esto se mide en ${isPrac(w.acct) ? "tu práctica" : w.acct ? "otra de tus cuentas" : "todas tus cuentas"}, aunque arriba tengas elegida otra.</p>`;
  function heroWork(w) {
    const c = check(w), t = T[w.k];
    if (c.st === "ok") { const a = analyze(), nx = a.top.find(f => f.k !== w.k);
      return `<section class="mj-hero tr-ms">${kick(`Superado · ${areaName(w.k)}`, 1)}<h2>${t.ok}</h2><div class="mj-two"><div>${bar("Antes de entrenarlo", `${w.base.bad} de ${w.base.n}`, w.base.bad / Math.max(1, w.base.n) * 100, "was")}${bar("Desde que tienes tu regla", `${c.bad} de ${c.n}`, c.bad / Math.max(1, c.n) * 100)}</div><div><p class="mj-p">Tu regla ha funcionado: «${esc(ruleTxt(w))}». Sigue con ella. Yo lo sigo vigilando y, si vuelve, lo verás aquí.</p></div></div>
        <div class="mj-acts">${btn(nx ? `Empezar lo siguiente: ${low(T[nx.k].s)}` : "Darlo por superado", "data-mjfin", 1)}</div></section>`; }
    if (c.st === "no") { const late = w.k === "prisa" ? M.lateHour(c.bads, c.goods) : null;
      return `<section class="mj-hero tr-ms">${kick(`Aún no · ${areaName(w.k)}`, 1)}<h2>Esta regla no te está funcionando. Cambiemos.</h2><div class="mj-two"><div>${bar("Antes de entrenarlo", `${w.base.bad} de ${w.base.n}`, w.base.bad / Math.max(1, w.base.n) * 100, "was")}${bar("Con tu regla", `${c.bad} de ${c.n}`, c.bad / Math.max(1, c.n) * 100)}</div><div><p class="mj-p">Probaste: «${esc(ruleTxt(w))}». No pasa nada: lo que falla es la regla, no tú.${late != null ? ` Casi todas fueron a partir de las ${late}:00.` : ""}</p></div></div>
        ${late != null ? `<div class="mj-rules"><button type="button" class="mj-rule" data-mjrule="y son más de las ${late}:00, cierro el día" data-min="720">Y son más de las ${late}:00, cierro el día</button></div>` : ""}${rulePick(w)}<div class="mj-acts">${btn("Entrenar 3 minutos", "data-mjgo")}${btn("Trabajar otra cosa", "data-mjother")}</div></section>`; }
    const p = panel === "ver" ? `<div class="mj-pan"><h3>Las operaciones que lo enseñan</h3><div class="mj-trs">${scope(w.acct).filter(x => (w.ids || []).includes(x.id)).slice(0, 12).map(x => trRow(x)).join("") || `<p class="mj-p">Ya no están en tu historial.</p>`}</div></div>`
      : panel === "regla" || (!w.rule && (w.ex || []).length) ? (w.rule ? `<div class="mj-pan"><h3>Tu regla</h3><p class="mj-big">${esc(ruleTxt(w))}</p></div>` : "") + rulePick(w)
      : panel === "comprobar" ? `<div class="mj-pan"><h3>${w.rule ? "Cómo vas" : "Falta tu regla"}</h3>${w.rule ? `${dots(c)}<p class="mj-p">${c.n ? `Llevas ${c.good} de ${c.n} bien.` : "Aún no ha vuelto a pasar desde que elegiste tu regla."} ${c.seg ? `Lo das por superado con ${c.need} operaciones seguidas haciéndolo bien.` : `Lo das por superado con ${c.pass} de ${c.need} ${t.oc}.`} Con ${c.seg ? 3 : c.need - c.pass + 1} fallos, buscamos otra regla.</p>` : `<p class="mj-p">Cuando elijas tu regla, empiezo a contar las veces siguientes.</p>`}</div>` : "";
    return `<section class="mj-hero tr-ms"><div class="mj-two"><div>${kick(`Ahora trabajas esto · ${areaName(w.k)}`, 1)}<h2>${t.t}</h2><p class="mj-p">${t.why(w.gap)}</p>${w.rule ? `<p class="mj-big">${esc(ruleTxt(w))}</p>` : ""}${scopeNote(w)}</div><div>${costBars(w.k, w.base, w.gap)}</div></div>
      ${steps(w, c)}${p}<div class="mj-acts">${btn("Entrenar 3 minutos", "data-mjgo", 1)}${btn("Trabajar otra cosa", "data-mjother")}</div></section>`;
  }
  const fb = f => ({ cost: f.cost, ops: f.trades.length, restN: f.rest.n, restR: f.rest.r, tot: f.rest.n + f.trades.length, got: f.got, known: f.known });
  function heroNew(a) {
    const f = a.top[0], back = f && D.done.find(d => d.k === f.k);
    if (!a.ready) return `<section class="mj-hero tr-ms free">${kick("Faltan datos")}<h2>Aún te estoy conociendo</h2><p class="mj-p">Con ${a.min} operaciones cerradas te digo cuál es el fallo que más te cuesta. Llevas ${a.n}. Con menos, te diría algo al azar.</p>${bar("Operaciones", `${a.n} de ${a.min}`, a.n / a.min * 100)}
      <div class="mj-acts">${btn("Practicar el tamaño mientras tanto", 'data-mjgo="pasas"', 1)}<a class="mj-b" href="#bienvenida">Subir mi historial</a></div></section>`;
    if (!f) return `<section class="mj-hero tr-ms free">${kick("Todo en orden")}<h2>No se te repite ningún fallo que te cueste</h2><p class="mj-p">He mirado ${a.n} operaciones${a.all ? "" : " de los últimos 90 días"}. No te invento un problema: sigue igual y, si algo empieza a repetirse, saldrá aquí.</p><div class="mj-acts">${btn("Practicar el tamaño", 'data-mjgo="pasas"', 1)}</div></section>`;
    return `<section class="mj-hero tr-ms"><div class="mj-two"><div>${kick(`${back ? "Ha vuelto" : f.cost < 0 ? "Lo que más te cuesta" : "Lo que más se repite"} · ${areaName(f.k)}`, 1)}<h2>${T[f.k].t}</h2><p class="mj-p">${T[f.k].why(gap())}</p><p class="mj-p">Pasó en <b>${f.bad} de ${f.n}</b> ${T[f.k].oc}.</p></div><div>${costBars(f.k, fb(f), gap())}</div></div>
      <div class="mj-acts">${btn("Trabajar esto", `data-mjstart="${f.k}"`, 1)}${btn("Prefiero otra cosa", "data-mjother")}</div></section>`;
  }
  const ST = { faltan: "Faltan datos", bien: "Bien", ojo: "Pasa poco", fallo: "Se repite", gratis: "No te cuesta", mirando: "Mirando velas" };
  function areas(a) {
    const cur = D.cur && D.cur.k;
    return `<section class="mj-c" id="mjAreas"><h2 class="tr-k">Las cinco partes de tu trading</h2><p class="mj-sm">Tickora te pide trabajar solo una cosa cada vez.</p>${AREAS.map(([k, n, ic]) => {
      const L = a.list.filter(f => f.a === k), bad = L.filter(f => f.st === "fallo"), on = L.some(f => f.k === cur), top = a.top.find(f => f.a === k), sabe = L.some(f => f.bad || (f.n >= 5 && !M.F[f.k].dicho)), free = L.find(f => f.st === "gratis"), st = on ? "Ahora" : !a.ready ? "Faltan datos" : bad.length ? pl(bad.length, "cosa que mejorar", "cosas que mejorar") : sabe ? "Bien" : "Aún no lo sé";
      return `<details class="mj-ard"${other && (bad.length || on) ? " open" : ""}><summary class="mj-ar"><span class="mj-ic">${I(ic)}</span><span><b>${n}</b><small>${on ? T[cur].s : !a.ready ? `Llevas ${a.n} de ${a.min} operaciones.` : top ? T[top.k].s : free ? `${T[free.k].s}, pero no te cuesta.` : sabe ? "Nada que se repita." : "Ábrelo para ver qué me falta."}</small></span><em class="tr-lv${on || bad.length ? "" : " no"}">${st}</em></summary>
        <div class="mj-fs">${L.map(f => `<div class="mj-f"><span><b>${T[f.k].s}</b><small>${M.F[f.k].dicho && !f.bad ? "Lo sé cuando lo marcas en «Buscar el fallo»." : f.k === "sinestr" && !f.n ? "Marca qué estrategia usaste en tus operaciones y lo miro." : M.F[f.k].velas && !f.n ? "Necesito las velas de tus operaciones." : f.k === "cansado" && !f.n ? "Rellena «Cómo llegas hoy» unos días y lo miro." : f.n ? `${f.bad} de ${f.n} ${T[f.k].oc}${f.st === "gratis" ? (M.F[f.k].alt ? " · dejándolas no te habría ido mejor" : " · no te sale peor") : f.st === "mirando" || !f.bad ? "" : ` · ${rr(f.cost)}`}` : `Aún sin ${T[f.k].oc}.`}</small></span>${f.k === cur ? `<em class="tr-lv">Ahora</em>` : f.st === "fallo" && a.ready ? btn(D.apart[f.k] ? "Retomar" : "Trabajar", `data-mjstart="${f.k}"`) : `<em class="tr-lv no">${ST[f.st === "fallo" ? "faltan" : f.st]}</em>`}</div>`).join("")}</div></details>`; }).join("")}</section>`;
  }
  function side(a) {
    const nx = D.cur && a.top.find(f => f.k !== D.cur.k), days = d => Math.max(0, Math.floor((Date.now() - d.ts) / 864e5));
    return `<aside class="mj-side">${nx ? `<section class="mj-c"><h2 class="tr-k">Después de esto</h2><p class="mj-p">${T[nx.k].t}: ${nx.bad} de ${nx.n} ${T[nx.k].oc}${nx.cost < 0 ? `, ${rr(nx.cost)}` : ""}.</p></section>` : ""}
      <section class="mj-c"><h2 class="tr-k">Ya superado</h2>${D.done.length ? D.done.slice().reverse().map(d => { const n = a.by[d.k].bad; return `<div class="mj-dn"><i>${I(CHECK, 14)}</i><span><b>${T[d.k].ok}</b><small>${n ? `Desde entonces te ha pasado ${pl(n, "vez", "veces")}.` : `Hace ${pl(days(d), "día", "días")} y no ha vuelto.`} Antes, ${d.base.bad} de ${d.base.n}.</small></span></div>`; }).join("") : `<p class="mj-p">Aquí se quedará cada cosa que mejores, para que veas cuánto has cambiado.</p>`}</section></aside>`;
  }
  function view(r) {
    load(); if (!S.d3Loaded && !d3) { d3 = true; X3.loadAllD().then(() => { if (window.tkOn("mejorar") && !typing()) re(); }).catch(() => 0); }
    X2.loadMente && !S.menteLoaded && Promise.resolve(X2.loadMente()).then(() => { if (S.menteLoaded && !mt) { mt = true; if (window.tkOn("mejorar") && !typing()) re(); } }).catch(() => 0);
    if (r && r.sec === "entrenar") return exView();
    const head = `<div class="xhead"><div><h1>Mejorar</h1><div class="small muted">Una cosa cada vez, entrenada con tus propias operaciones.</div></div></div>`;
    if (isPrac(S.acctSel) && !S.btLoaded) return `<div class="mj">${head}<div class="muted">Cargando tu práctica…</div></div>`;
    if (!D) return `<div class="mj">${head}${failed ? `<div class="mj-c"><p class="mj-p">No he podido cargar lo que estabas trabajando.</p><div class="mj-acts">${btn("Volver a intentarlo", "data-mjretry", 1)}</div></div>` : `<div class="muted">Cargando…</div>`}</div>`;
    velas(); const a = analyze();
    return `<div class="mj">${head}${vQ ? `<p class="mj-sm" id="mjVel" role="status">${vTxt()}</p>` : ""}${D.cur ? heroWork(D.cur) : heroNew(a)}<div class="mj-g">${areas(a)}${side(a)}</div></div>`;
  }
  let mt = false, d3 = false;

  /* ---------- los ejercicios ---------- */
  const balOf = () => { const b = A.planRiskBal && A.planRiskBal(); return b && +b.bal > 0 ? { bal: +b.bal, cur: b.cur } : { bal: 10000, cur: "USD" }; };
  function newEx(k, only) {
    const kind = M.F[k].ej, w = D && D.cur && D.cur.k === k ? D.cur : null, Tr = w ? scope(w.acct) : S.trades || [], B = balOf(), o = opt(); if (w) o.gap = w.gap; let list;
    if (kind === "decide") { list = only ? [only] : M.moments(k, Tr, o); }
    else if (kind === "alejar") list = M.moveCases({ riskPct: (S.plan || {}).riskPct });
    else list = M.sizeCases(Tr, { lots: A.posLots, bal: B.bal, cur: B.cur, planOf: o.planOf, riskPct: (S.plan || {}).riskPct });
    X = { k, kind, list, i: 0, ans: [], end: false, only: !!only, gap: o.gap };
  }
  const good = (x, a) => X.kind === "decide" ? (a === 1) === x.stop : X.kind === "alejar" ? x.opts[a] === x.good : x.opts[a] === x.lots;
  function chips(x) {
    const t = x.x.t, L = [`${t.symbol} · ${hhmm(t.open_time)}`], p = x.x.plan, f = M.F[X.k], lado = t.side === "sell" ? "Venta" : "Compra";
    if (f.exit) return [`${t.symbol} · ${hhmm(t.close_time)}`, lado, `Objetivo: ${num(M.rrOf(t) || 0, 1).replace(/,0$/, "")} R`, x.fin === "tp" ? "El precio llega a tu objetivo" : x.fin === "sl" ? "El precio llega a tu stop" : `Ahora: ${rr(+t.r)}`];
    if (f.a === "entrada" || f.a === "analisis") return L.concat([lado]);
    if (X.k === "prisa") L.push(`Perdiste hace ${x.mins >= 90 ? pl(Math.round(x.mins / 60), "hora", "horas") : pl(Math.round(x.mins), "minuto", "minutos")}`);
    else if (X.k === "cansado") L.push(x.stop ? "Hoy has llegado mal" : "Hoy has llegado bien");
    else if (X.k === "horario") L.push(`Tu horario: ${R.winsLbl(p)}`);
    else L.push(`Llevas ${x.x.i}${p.maxTrades ? ` de ${p.maxTrades}` : ""} ${x.x.i === 1 && !p.maxTrades ? "operación" : "operaciones"}`, `Hoy: ${rr(x.x.before)}${p.dayLimitR ? ` (límite −${num(p.dayLimitR, 1).replace(/,0$/, "")} R)` : ""}`);
    return L;
  }
  function explain(x, a) {
    if (X.kind === "alejar") return `Con el stop a ${x.a} puntos arriesgabas ${pc(x.rp)}. A ${x.b} puntos la distancia es ${num(x.x, 1).replace(/,0$/, "")} veces mayor, así que la pérdida también: <b>${pc(x.good)}</b>.`;
    if (X.kind === "lotes") { const m = v => `${num(v, 0)} ${esc(x.cur || "")}`; return `Tu riesgo es ${pc(x.rp)} de ${m(x.bal)}: <b>${m(x.money)}</b>. Con ese stop, cada lote pierde ${m(x.per)}. ${num(x.money, 0)} ÷ ${num(x.per, 0)} = <b>${num(x.lots, 2)} ${esc(x.u)}</b>.${x.did && x.did > x.lots * 1.15 ? ` Ese día pusiste ${num(x.did, 2)}: arriesgaste ${num(x.did / x.lots, 1)} veces más.` : x.opts[a] > x.lots ? ` Con ${num(x.opts[a], 2)} habrías arriesgado ${m(x.opts[a] * x.per)}.` : ""}`; }
    const t = x.x.t, res = +t.r > 0 ? `ganaste ${rr(+t.r)}` : +t.r < 0 ? `perdiste ${num(-t.r, 1)} R` : "quedaste en cero";
    if (X.k === "prisa") return x.stop ? `Ese día entraste a los ${pl(Math.round(x.mins), "minuto", "minutos")} de perder y ${res}.${+t.r > 0 ? " Esa vez salió bien, pero fue suerte: juzga la decisión, no el resultado." : ""}` : `Habías esperado y la entrada estaba dentro de tu plan. Ese día ${res}.${+t.r < 0 ? " Perder así también es hacerlo bien." : ""}`;
    const F1 = M.F[X.k], v = VF[t.id];
    if (F1.exit) {
      if (x.fin === "tp") return `El precio estaba en tu objetivo: el plan ya había decidido. Ese día ${res}.`;
      if (x.fin === "sl") return `El precio estaba en tu stop: la idea ya no valía. ${x.stop ? `Ese día aguantaste y ${res}.` : `Ese día ${res}. Perder así es hacerlo bien.`}`;
      const des = v && v.alt != null ? (v.alt > 0 ? `Después el precio llegó a tu objetivo: habrían sido ${rr(v.alt)}.` : "Después el precio fue a tu stop. Esa vez cerrar salió mejor, pero juzga la decisión, no el resultado.") : "";
      return `No había llegado ni a tu objetivo ni a tu stop, así que tocaba dejarla. Ese día la cerraste y ${res}. ${des}`;
    }
    if (X.k === "persigues") return x.stop ? `${v && v.run >= 1.5 ? `En la media hora anterior el precio ya había corrido ${num(v.run, 1)} veces la distancia a tu stop.` : "Marcaste que entraste tarde."} Ese día entraste y ${res}.${+t.r > 0 ? " Salió bien, pero en conjunto te cuesta." : ""}` : `El precio no se había ido todavía. Ese día entraste y ${res}.`;
    if (X.k === "contra") return x.stop ? `${v && v.trend <= -2 ? `En las 3 horas anteriores el precio había ido en contra ${num(-v.trend, 1)} veces la distancia a tu stop.` : "Marcaste que ibas contra la tendencia."} Ese día entraste y ${res}.` : `No ibas contra el movimiento de las últimas horas. Ese día entraste y ${res}.`;
    if (X.k === "sinestr" || F1.dicho) return x.stop ? `${X.k === "sinestr" ? "No la marcaste con ninguna de tus estrategias." : `En tu diario la marcaste así: «${low(T[X.k].s)}».`} Ese día ${res}.` : `${X.k === "sinestr" ? `Era de las tuyas: «${esc(X3.stratName((t.review || {}).strat) || "tu estrategia")}».` : "Estaba dentro de tu plan y no le marcaste ese fallo."} Ese día ${res}.`;
    if (X.k === "cansado") return x.stop ? `Ese día llegaste mal, operaste como siempre y ${res}. Con la mitad de riesgo, el resultado pesa la mitad.` : `Ese día no había motivo para bajar el ritmo. ${cap(res)}.`;
    if (X.k === "horario") return x.stop ? `Eran las ${hhmm(t.open_time)}, fuera de tu horario. Ese día entraste igual y ${res}.${+t.r > 0 ? " Salió bien, pero estaba fuera de tu plan." : ""}` : `Estabas en tu horario y dentro de tu plan. Ese día ${res}.`;
    return x.stop ? `Ya habías llegado a tu ${X.k === "demas" ? "máximo" : "límite"}. Ese día entraste igual y ${res}.${+t.r > 0 ? " Salió bien, pero estaba fuera de tu plan." : ""}` : `Te quedaba sitio en tu plan. Ese día entraste y ${res}.`;
  }
  function exView() {
    if (!D && !failed) return `<div class="muted">Cargando…</div>`;
    if (!X) { const a = analyze(); newEx((D && D.cur && D.cur.k) || (a.top[0] && a.top[0].k) || "pasas"); }
    const t = T[X.k], n = X.list.length, back = `<a class="mj-back" href="#mejorar" aria-label="Volver a Mejorar">${I('<path d="M15 5l-7 7 7 7"/>', 18)}</a>`;
    if (n < (X.only ? 1 : 3)) return `<div class="mj mj-ex"><div class="mj-eh">${back}<div><h1>${t.q}</h1></div></div><div class="mj-c"><p class="mj-p">Todavía no tengo suficientes momentos tuyos para este ejercicio. Mientras tanto puedes practicar el tamaño.</p><div class="mj-acts">${btn("Practicar el tamaño", 'data-mjgo="pasas"', 1)}</div></div></div>`;
    if (X.end) return exEnd(back);
    const x = X.list[X.i], a = X.ans[X.i], done = a != null, ok = done && good(x, a), own1 = X.kind === "decide" || (X.kind === "lotes" && x.t);
    const opts = X.kind === "decide" ? t.ans : X.kind === "alejar" ? x.opts.map(pc) : x.opts.map(v => `${num(v, 2)} ${esc(x.u)}`);
    const main = X.kind === "decide" ? `<div class="mj-chips">${chips(x).map(c => tag(esc(c))).join("")}</div><div class="mj-chart" id="mjChart"></div>`
      : X.kind === "alejar" ? `<div class="mj-case"><p>Entraste con el stop a <b>${x.a} puntos</b> y un riesgo del <b>${pc(x.rp)}</b>.</p><p>El precio va en tu contra y lo alejas a <b>${x.b} puntos</b>.</p><div class="mj-dist"><span>Antes</span><i style="width:${x.a / x.b * 100}%"></i><span>Ahora</span><i class="now" style="width:100%"></i></div></div>`
      : `<div class="mj-case"><div class="mj-kv"><span>Mercado</span><b>${esc(x.sym)}</b></div><div class="mj-kv"><span>Entrada</span><b>${fp(x.sym, x.e)}</b></div><div class="mj-kv"><span>Stop</span><b>${fp(x.sym, x.s)}</b></div><div class="mj-kv"><span>Cuenta</span><b>${num(x.bal, 0)} ${esc(x.cur || "")}</b></div><div class="mj-kv"><span>Tu riesgo</span><b>${pc(x.rp)}</b></div></div>`;
    return `<div class="mj mj-ex"><div class="mj-eh">${back}<div><h1>${t.q}</h1><div class="small muted">${X.only ? "Ese momento, otra vez" : `${X.i + 1} de ${n}`} · ${own1 ? "un momento tuyo de verdad" : "ejemplo para practicar"}</div></div></div>
      ${X.only ? "" : `<div class="mj-prog" aria-hidden="true">${X.list.map((_, i) => `<i class="${i <= X.i ? "on" : ""}"></i>`).join("")}</div>`}
      <div class="mj-eg"><div class="mj-em">${main}</div><div class="mj-c mj-ea" aria-live="polite">${done ? `<div class="mj-res"><i class="${ok ? "ok" : "no"}">${I(ok ? CHECK : CROSS, 16)}</i><h2>${X.kind === "decide" ? (ok ? "Bien: " : "No: ") + (M.F[X.k].exit ? ((X.k === "aguantas") === x.stop ? "tocaba cerrarla" : "tocaba dejarla") : x.stop && VERD[X.k] ? VERD[X.k] : x.stop ? (X.k === "prisa" ? "tocaba esperar" : X.k === "cansado" ? "tocaba ir con cuidado" : X.k === "horario" ? "tocaba dejarlo" : "tocaba parar") : X.k === "cansado" ? "podías operar normal" : "podías entrar") : ok ? "Exacto" : `Era ${X.kind === "alejar" ? pc(x.good) : num(x.lots, 2) + " " + esc(x.u)}`}</h2></div><p class="mj-p">${explain(x, a)}</p>${btn(X.i + 1 < n ? "Siguiente" : X.only ? "Terminar" : "Ver cómo ha ido", "data-mjnext", 1)}`
        : `<h2>${X.kind === "decide" ? "¿Qué harías?" : X.kind === "alejar" ? "¿Cuánto arriesgas ahora?" : "¿Cuántos lotes pones?"}</h2><p class="mj-sm">${X.kind === "decide" ? "Lo que pasó después está tapado. Decide con lo que dice tu plan." : "Elige una. Luego te enseño la cuenta."}</p><div class="mj-opts">${opts.map((o, i) => btn(o, `data-mjans="${i}"`)).join("")}</div>`}</div></div></div>`;
  }
  const fp = (s, v) => { const d = window.TkChart && TkChart.digits ? TkChart.digits(s) : 5; return Number(v).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d }); };
  const VERD = { persigues: "tocaba dejarla pasar", sinestr: "tocaba dejarla pasar", fakesig: "tocaba dejarla pasar", htf: "tocaba mirar antes", contra: "tocaba esperar", noconf: "tocaba esperar", news: "tocaba esperar" };
  function exEnd(back) {
    const n = X.list.length, k = X.ans.filter((a, i) => good(X.list[i], a)).length, w = D && D.cur && D.cur.k === X.k ? D.cur : null, rp = +(S.plan || {}).riskPct || .5;
    let more = "";
    if (M.F[X.k].a === "riesgo") { const worst = Math.max(0, ...(w ? scope(w.acct) : S.trades || []).filter(t => t.status === "closed" && +t.risk_pct > rp * 1.15).map(t => +t.risk_pct)), big = Math.min(worst || rp * 3, 100);
      more = `<div class="mj-pan"><h3>Si pierdes 6 seguidas</h3>${bar(`Con tu riesgo, ${pc(rp)}`, `−${num(-M.afterLosses(rp, 6), 1)} %`, M.afterLosses(rp, 6) / M.afterLosses(big, 6) * 100)}${bar(worst ? `Con el máximo que has puesto, ${pc(big)}` : `Con el triple, ${pc(big)}`, `−${num(-M.afterLosses(big, 6), 1)} %`, 100, "was")}<p class="mj-sm">Es lo que perdería la cuenta. Perder 6 seguidas es normal si operas lo suficiente.</p></div>`; }
    return `<div class="mj mj-ex"><div class="mj-eh">${back}<div><h1>${k} de ${n} ${X.kind === "decide" ? "como dice tu plan" : "bien calculadas"}</h1><div class="small muted">${k === n ? "Perfecto. Ahora, a hacerlo igual con el mercado abierto." : "Repetirlo ayuda a que te salga solo cuando estás operando."}</div></div></div>${more}${w && !w.rule ? rulePick(w) : ""}<div class="mj-acts"><a class="mj-b${w && !w.rule ? "" : " pri"}" href="#mejorar">Volver a Mejorar</a>${btn("Repetir", "data-mjagain")}</div></div>`;
  }

  /* velas del momento: lo de después se tapa hasta que contestas */
  const BC = {}, TF = 3e5, BEFORE = 36, AFTER = 18;
  const keyOf = x => x.x.t.symbol + "|" + x.x.t.id + "|" + (M.F[X.k].exit ? "s" + (x.fin || "") : "e");
  async function barsFor(x) {
    const t = x.x.t, exit = M.F[X.k].exit, key = keyOf(x); if (BC[key]) return BC[key];
    let at = Date.parse(exit ? t.close_time : t.open_time);
    const r = await srcOf(t.symbol).bars(t.symbol, "5m", at + (AFTER + 1) * TF);
    if (exit && x.stop && x.fin === "sl") { // el momento de decidir es cuando tocó el stop, no cuando por fin la cerraste
      const sell = t.side === "sell", b = r.bars.find(b => b.timestamp >= Date.parse(t.open_time) && b.timestamp <= at && (sell ? b.high >= +t.sl : b.low <= +t.sl)); if (b) at = b.timestamp + TF; }
    const c0 = Math.floor(at / TF) * TF, L = r.bars.filter(b => b.timestamp >= c0 - 5 * 864e5 && b.timestamp <= c0 + AFTER * TF), i = L.findIndex(b => b.timestamp >= c0);
    /* la vela de ese momento aún se estaba formando: va con lo tapado, para no enseñar cómo acabó */
    if (i < 8) throw new Error("sin velas"); return BC[key] = { b: L.slice(Math.max(0, i - BEFORE), i), a: L.slice(i, i + AFTER) };
  }
  function drawChart() {
    const el = document.getElementById("mjChart"); if (!el || !X || X.kind !== "decide" || X.end) return; const x = X.list[X.i], t = x.x.t, i = X.i, done = X.ans[i] != null;
    const paint = d => {
      const W = 800, H = 320, n = BEFORE + AFTER, cw = W / n, vis = done ? d.b.concat(d.a) : d.b, sh = (VF[t.id] || {}).sh || 0,
        /* al salir se enseñan entrada, stop y objetivo; al entrar no hacen falta */
        LV = M.F[X.k].exit ? [["Objetivo", t.tp], ["Entrada", t.open_price], ["Stop", t.sl]].filter(l => +l[1]).map(l => [l[0], l[1] - sh]) : [],
        hi = Math.max(...vis.map(b => b.high), ...LV.map(l => l[1])), lo = Math.min(...vis.map(b => b.low), ...LV.map(l => l[1])), y = v => 16 + (hi - v) / ((hi - lo) || 1) * (H - 32), off = BEFORE - d.b.length, cut = BEFORE * cw;
      const c = (b, j) => { const cx = (j + .5) * cw, up = b.close >= b.open, y1 = y(Math.max(b.open, b.close)), h = Math.max(1.2, Math.abs(y(b.open) - y(b.close))); return `<g class="${up ? "u" : "d"}"><path d="M${cx.toFixed(1)} ${y(b.high).toFixed(1)}V${y(b.low).toFixed(1)}"/><rect x="${(cx - cw * .32).toFixed(1)}" y="${y1.toFixed(1)}" width="${(cw * .64).toFixed(1)}" height="${h.toFixed(1)}"/></g>`; };
      el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Velas de 5 minutos de ${esc(t.symbol)} ${done ? "antes y después" : "hasta el momento de decidir"}"><rect class="fut" x="${cut}" y="0" width="${W - cut}" height="${H}"/>${d.b.map((b, j) => c(b, off + j)).join("")}${done ? d.a.map((b, j) => c(b, BEFORE + j)).join("") : ""}${LV.map(l => `<path class="lv" d="M0 ${y(l[1]).toFixed(1)}H${W}"/>`).join("")}<path class="cut" d="M${cut} 0V${H}"/></svg>${LV.map(l => `<span class="mj-lv" style="top:${(y(l[1]) / H * 100).toFixed(1)}%">${l[0]}</span>`).join("")}${done ? "" : `<span class="mj-hid">Tapado</span>`}`;
    };
    const key = keyOf(x); if (BC[key]) return paint(BC[key]);
    el.innerHTML = `<span class="mj-msg">Cargando las velas…</span>`;
    barsFor(x).then(d => { if (el.isConnected && X && X.i === i) paint(d); }).catch(() => { if (el.isConnected) el.innerHTML = `<span class="mj-msg">No hay velas guardadas de ese momento. Decide con los datos de arriba.</span>`; });
  }
  function go(k, only) { newEx(k, only); if (location.hash === "#mejorar/entrenar") re(); else location.hash = "#mejorar/entrenar"; }
  async function next() {
    if (X.i + 1 < X.list.length) { X.i++; re(); return; }
    if (X.only) { X = null; location.hash = "#mejorar"; return; }
    X.end = true; const w = D && D.cur; const k = X.ans.filter((a, i) => good(X.list[i], a)).length;
    if (w && w.k === X.k) { w.ex = (w.ex || []).concat([{ ts: Date.now(), ok: k, n: X.list.length }]).slice(-50); save(); } re(); window.scrollTo({ top: 0 });
  }

  function bindAll(root) {
    const on = (q, f) => $$(q, root).forEach(b => { b.onclick = () => f(b); });
    on("[data-mjstart]", b => start(b.dataset.mjstart)); on("[data-mjfin]", finish); on("[data-mjretry]", () => { failed = false; load(); re(); });
    on("[data-mjgo]", b => go(b.dataset.mjgo || (D.cur && D.cur.k) || "pasas"));
    on("[data-mjother]", () => { other = true; re(); const e = document.getElementById("mjAreas"); if (e) e.scrollIntoView({ block: "start" }); });
    on("[data-mjstep]", b => { const k = b.dataset.mjstep; if (k === "entrenar") return go(D.cur.k); panel = panel === k ? null : k; re(); });
    on("[data-mjrule]", b => { if (location.hash !== "#mejorar") location.hash = "#mejorar"; setRule(b.dataset.mjrule, +b.dataset.min || null); });
    on("[data-mjown]", () => { const v = clean(own); if (!v) return toast("Escribe primero tu regla"); const m = v.match(/(\d+)\s*min/i); own = ""; if (location.hash !== "#mejorar") location.hash = "#mejorar"; setRule(low(v), m ? Math.max(1, Math.min(720, +m[1])) : null); });
    $$("#mjOwn", root).forEach(i => { i.oninput = () => { own = i.value; }; i.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); const b = document.querySelector("[data-mjown]"); if (b) b.click(); } }; });
    on("[data-mjans]", b => { if (!X || X.ans[X.i] != null) return; X.ans[X.i] = +b.dataset.mjans; re(); const n = document.querySelector("[data-mjnext]"); if (n) n.focus({ preventScroll: true }); });
    on("[data-mjnext]", next); on("[data-mjagain]", () => go(X.k)); on("[data-mjrep]", b => { const e = todayBad(); if (e) go(D.cur.k, { stop: true, x: e.x, e, mins: e.mins, fin: D.cur.k === "aguantas" ? "sl" : null }); });
  }
  window.addEventListener("hashchange", () => { if (location.hash !== "#mejorar/entrenar") X = null; });
  V.mejorar = { view, bind() { bindAll(document); drawChart(); } };

  /* ---------- lo mismo, en las demás páginas ---------- */
  /* tarjeta corta, en Disciplina */
  window.tkMejorarCard = () => {
    load(); if (!D) return "";
    const w = D.cur;
    if (w) { const c = check(w); return `<div class="mj-c mj-mini">${kick(`Lo que trabajas ahora · ${areaName(w.k)}`, 1)}<h2>${T[w.k].t}</h2><p class="mj-p">${w.rule ? `${esc(ruleTxt(w))}.${c.n ? ` Desde que la tienes, ${c.good} de ${c.n} bien.` : ""}` : "Te falta elegir tu regla."}</p><div class="mj-acts"><a class="mj-b pri" href="#mejorar">${c.st === "ok" ? "Ver que lo has superado" : c.st === "no" ? "Cambiar de regla" : "Seguir en Mejorar"}</a></div></div>`; }
    const a = analyze(), f = a.top[0];
    return `<div class="mj-c mj-mini">${kick("Mejorar", f)}<h2>${f ? T[f.k].t : a.ready ? "Nada que se repita" : "Aún te estoy conociendo"}</h2><p class="mj-p">${f ? `Es lo primero que te propongo mejorar: ${f.bad} de ${f.n} ${T[f.k].oc}.` : a.ready ? "Sigue así. Si algo empieza a repetirse, te lo digo." : `Con ${a.min} operaciones cerradas te digo en qué centrarte. Llevas ${a.n}.`}</p><div class="mj-acts"><a class="mj-b pri" href="#mejorar">Ir a Mejorar</a></div></div>`;
  };
  /* todo lo trabajado, de lo más nuevo a lo más antiguo; null si aún no ha cargado.
     { k, area, title, rule, txt, st, acct, start, end, before: { n, bad, cost }, after: { n, bad, cost } }
     st: «prueba» (en marcha), «aparte» (a medias), «cambiada» (la cambió antes de saberlo), «no» (no funcionó) o «superada».
     n = veces que podía pasar; bad = veces que pasó; cost = R de esas operaciones */
  window.tkMejorarHist = () => { load(); if (!D) return null; const L = D.hist.slice(); Object.values(D.apart).forEach(w => { if (w.rule && T[w.k]) L.push(entry(w, "aparte")); }); if (D.cur && D.cur.rule) L.push(entry(D.cur, "prueba"));
    return L.map(x => Object.assign({}, x, { area: M.F[x.k].a, title: T[x.k].t })).sort((a, b) => (b.end || 9e15) - (a.end || 9e15) || b.start - a.start); };
  /* el foco que lee el asistente */
  window.tkMejorarFoco = () => D && D.cur ? { k: D.cur.k, label: D.cur.rule ? ruleTxt(D.cur) : T[D.cur.k].s } : null;

  /* huecos de la página Hoy: antes de operar, mientras y al cerrar. Solo con las cuentas de verdad */
  const todayEv = () => { const w = D.cur, P = Object.assign(opt(), { gap: w.gap }), day = M.dayOf(Date.now()); return M.check({ k: w.k, gap: w.gap, start: new Date(day + "T00:00:00").getTime() }, scope(w.acct), P); };
  const todayBad = () => { if (!D || !D.cur) return null; const c = todayEv(); return c.bads.length ? c.bads[c.bads.length - 1] : null; };
  window.tkMejorarHoy = ph => {
    load(); if (!D) return ""; const w = D.cur, card = h => `<section class="mj-c mj-hoy hw-c">${h}</section>`;
    if (!w) { if (ph !== "antes") return ""; const f = analyze().top[0]; return f ? card(`${kick(f.cost < 0 ? "Lo que más te cuesta" : "Lo que más se repite", 1)}<h2>${T[f.k].t}</h2><p class="mj-p">${f.bad} de ${f.n} ${T[f.k].oc}${f.cost < 0 ? `, ${rr(f.cost)}` : ""}.</p><div class="mj-acts"><a class="mj-b pri" href="#mejorar">Trabajarlo</a></div>`) : ""; }
    if (isPrac(w.acct)) return ""; const c = check(w), t = T[w.k];
    if (ph === "antes") {
      if (!w.rule) return card(`${kick("Lo que entrenas ahora", 1)}<h2>${t.t}</h2><p class="mj-p">Te falta elegir qué harás cuando pase.</p><div class="mj-acts"><a class="mj-b pri" href="#mejorar">Elegir mi regla</a></div>`);
      if (c.st !== "en") return card(`${kick(c.st === "ok" ? "Superado" : "Aún no", 1)}<h2>${c.st === "ok" ? t.ok : "Tu regla no te está funcionando"}</h2><div class="mj-acts"><a class="mj-b pri" href="#mejorar">${c.st === "ok" ? "Ver lo siguiente" : "Probar otra"}</a></div>`);
      return card(`${kick("Lo que entrenas ahora", 1)}<h2>${esc(ruleTxt(w))}</h2><p class="mj-p">${c.n ? `La última vez ${c.dots[c.dots.length - 1] ? t.good : t.bad}. Van ${c.good} de ${c.n} bien.` : "Hoy empieza a contar."}</p><div class="mj-acts"><a class="mj-b pri" href="#mejorar/entrenar">Entrenar 3 minutos antes de empezar</a></div>`);
    }
    if (!w.rule || c.st !== "en") return "";
    if (ph === "mientras") {
      const day = M.dayOf(Date.now()), L = scope(w.acct).filter(x => M.dayOf(Date.parse(x.open_time)) === day), last = L.filter(x => x.status === "closed" && x.close_time).sort((a, b) => Date.parse(b.close_time) - Date.parse(a.close_time))[0], ct = last && Date.parse(last.close_time), until = ct + (w.rule.min || 10) * 6e4;
      if (w.k === "prisa" && last && +last.r < 0 && Date.now() < until && !L.some(x => Date.parse(x.open_time) > ct)) return card(`<p class="mj-sm">Has perdido la de las ${hhmm(last.open_time)}</p><h2>${w.rule.min >= 720 ? "Por hoy se acabó" : `Tu siguiente entrada, desde las ${hhmm(until)}`}</h2>${w.rule.min >= 720 ? "" : `<div class="mj-cd" data-mjcd="${until}">${mmss(until - Date.now())}</div>`}<p class="mj-p">${esc(ruleTxt(w))}.</p><div class="mj-acts"><button type="button" class="mj-b pri" data-dt="${esc(last.id)}">Mientras, mirar qué pasó en esa</button></div>`);
      return card(`${kick("Lo que entrenas ahora", 1)}<h2>${esc(ruleTxt(w))}</h2>`);
    }
    if (ph === "cierre") {
      const d = todayEv(), b = d.bads[d.bads.length - 1]; if (!d.n) return "";
      if (!b) return card(`${kick("Una cosa de hoy", 1)}<h2>Hoy lo has hecho bien</h2><p class="mj-p">${d.n === 1 ? `Hoy se dio el caso y ${t.good}.` : `Hoy se dio ${d.n} veces y siempre ${t.good}.`} Con tu regla llevas ${c.good} de ${c.n}.</p>`);
      const x = b.x && b.x.t, sal = M.F[w.k].exit, res = sal && x ? ` y acabó en ${rr(+x.r)}` : x && x.r != null ? (+x.r < 0 ? ` y perdiste ${num(-x.r, 1)} R` : ` y salió bien, pero fuera de tu plan`) : "";
      return card(`${kick("Una cosa de hoy", 1)}<h2>${x ? `A las ${hhmm(sal ? x.close_time : x.open_time)} ` : "Hoy "}${w.k === "prisa" ? `entraste ${pl(Math.round(b.mins), "minuto", "minutos")} después de perder` : t.bad}</h2><p class="mj-p">${sal ? "Era" : "Entraste en"} ${esc(x ? x.symbol : "")}${res}. Mañana, otra vez: ${esc(low(ruleTxt(w)))}.</p><div class="mj-acts">${M.F[w.k].ej === "decide" && x ? btn("Repetir ese momento", "data-mjrep", 1) : `<a class="mj-b pri" href="#mejorar/entrenar">Entrenarlo 3 minutos</a>`}<button type="button" class="mj-b" data-hyuse="${esc(ruleTxt(w))}">Apuntarlo para mañana</button></div><p class="mj-sm">Con tu regla llevas ${c.good} de ${c.n}. ${c.seg ? `El objetivo son ${c.need} seguidas.` : `El objetivo son ${c.pass} de ${c.need}.`}</p>`);
    }
    return "";
  };
  const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  window.tkMejorarBind = root => bindAll(root || document);
  setInterval(() => { $$("[data-mjcd]").forEach(e => { const l = +e.dataset.mjcd - Date.now(); e.textContent = l > 0 ? mmss(l) : "Ya puedes volver"; }); }, 1000);
  const t0 = setInterval(() => { if (S.user && S.loaded) { clearInterval(t0); load(); } }, 700);
  /* lo que usan los profesores (profesores.js): las mismas cuentas y la misma regla que aquí, siempre con las cuentas de verdad */
  const oNada = async f => { const antes = JSON.stringify(D), ok = await f(); if (!ok) { D = JSON.parse(antes); foco(); re(); } return !!ok; }; // si no se guarda, se queda como estaba
  window.tkMejorarApi = {
    areas: AREAS, load: async () => { await load(); return D; }, data: () => D, opt,
    regla: async (k, txt, min) => !D ? false : oNada(() => { if (!D.cur || D.cur.k !== k || isPrac(D.cur.acct)) { const since = {}; D.done.forEach(d => { since[d.k] = Math.max(since[d.k] || 0, d.ts); }); begin(k, "", M.analyze(allReal(), Object.assign(opt(), { since })).by[k]); } return setRule(txt, min, true); }),
    superada: async k => D && D.cur && D.cur.k === k && check(D.cur).st === "ok" ? oNada(() => finish(true)) : false
  };
  if (S.loaded && window.tkRoute().view === "mejorar") re();
})();
