/* Tickora · el cerebro de los profesores (22-dic-2026)
   Decide si un profesor tiene algo que decirle a una persona, qué le dice y qué contesta después. Solo cuentas y frases escritas
   por nosotros (profesores-voz.js): sin pantalla, sin red y sin IA. No envía nada: devuelve el mensaje, y quien lo llame decide qué hacer con él.
   Los fallos y sus números salen de mejorar-motor.js y el plan de reglas.js, así que dicen lo mismo que la página «Mejorar».
   Necesita globalThis.TkMejorar, TkRules y TkProfesVoz. Deja todo en globalThis.TkProfes. Tests: tests/profesores.test.js.

   ctx (lo prepara supabase/functions/profesores/servidor.mjs):
     user · trades (todas las de verdad, cerradas y abiertas) · complete (false si faltó alguna por cargar) · now · tz
     planOf(t) · accts · tired (días que llegó mal) · gap (minutos de «prisa») · mejorar: { cur, done, hist }
     channel: "tickora" | "whatsapp" · cfg: { on, from, to, aparte: { fallo: hasta } } · log: [{ key, k, kind, ts, answered, answer }] de lo ya enviado */
(function (G) {
  "use strict";
  const M = G.TkMejorar, R = G.TkRules, Z = G.TkProfesVoz, DAY = 864e5, MIN = 6e4, MAX = 1024;
  const CFG = { on: false, from: "09:00", to: "21:00" };
  const PROFES = { analisis: "Análisis", entrada: "Entrada", riesgo: "Riesgo", salida: "Salida", mente: "Mente" };

  /* ---------- cómo se escriben las cosas ---------- */
  const rr = v => { const x = R.nf(Math.abs(v), 1); return (x === "0" ? "" : v > 0 ? "+" : "−") + x + " R"; };
  const pc = v => R.nf(+v, 2) + " %", pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const oneLine = (s, n) => String(s || "").replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").replace(/\s+/g, " ").trim().slice(0, n).replace(/[\s.]+$/, "");
  const sym = t => String(t.symbol || "").replace(/[^\w.#&-]/g, "").slice(0, 20) || "una operación";
  const hm = (ts, tz) => { const m = R.parts(ts, tz).min; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
  const sum = L => L.reduce((s, x) => s + (x.r || 0), 0);
  const ended = x => x.r > 0 ? `Esa vez salió bien (${rr(x.r)}), y por eso engaña.` : `Acabó en ${rr(x.r)}.`;

  /* ---------- lo que dice cada profesor ----------
     hecho: qué pasó hoy · oc: las ocasiones · q/ans: la pregunta y sus tres respuestas, con lo primero que contesta a cada una
     si + rules: las mismas reglas que «Mejorar» (un test comprueba que no cambien por separado), con el nombre corto del botón
     salud: habla de descanso o ánimo, así que nunca sale por WhatsApp */
  const T = {
    prisa: { oc: "veces que perdiste", ok: "Ya no entras con prisa después de perder",
      hecho: (e, c) => `${c.d} perdiste ${R.nf(-e.loss.r, 1)} R en ${sym(e.loss.t)} a las ${c.h(e.loss.ct)}, y a las ${c.h(e.x.ot)} ya estabas dentro otra vez${e.x.t.symbol === e.loss.t.symbol ? "" : ", en " + sym(e.x.t)}. ${ended(e.x)}`,
      q: (e, c) => `¿Qué pensabas a las ${c.h(e.x.ot)}?`,
      ans: [["Quería recuperarla", "Gracias por decirlo tal cual."], ["La vi muy clara", "Puede ser. Por eso conviene mirarlo con números y no con el recuerdo."], ["No lo sé", "Es normal no saberlo en ese momento."]],
      si: "Si pierdo una,", rules: [["me levanto 10 minutos", "Levantarme 10 min", 10], ["escribo por qué la perdí antes de buscar otra", "Escribir por qué", 10], ["dejo de mirar el gráfico media hora", "Parar media hora", 30], ["cierro el gráfico hasta el día siguiente", "Cerrar hasta mañana", 720]] },
    demas: { oc: "días que llegaste a tu máximo", ok: "Ya paras en tu máximo de operaciones",
      hecho: (e, c) => `${c.d} hiciste ${e.max + e.bads.length} operaciones y tu máximo es ${e.max}. ${e.bads.length === 1 ? `La que sobra (${sym(e.x.t)}, ${c.h(e.x.ot)}) acabó en ${rr(e.x.r)}.` : `Las ${e.bads.length} que sobran suman ${rr(sum(e.bads))}.`}`,
      q: () => "¿Qué te llevó a seguir?",
      ans: [["Quería recuperar", "Gracias por decirlo tal cual."], ["Iba en racha", "Tu máximo también está para los días buenos."], ["Me aburría", "Es una de las razones más fáciles de arreglar, porque se ve venir."]],
      si: "Si llego a mi máximo,", rules: [["cierro la plataforma y escribo mi cierre", "Cerrar y escribir"], ["apago la pantalla y salgo de la habitación", "Apagar la pantalla"], ["apunto las ideas que vea, sin entrar", "Apuntar sin entrar"]] },
    limite: { oc: "días que llegaste a tu límite", ok: "Ya paras en tu límite del día",
      hecho: (e, c) => `${c.d} llegaste a tu límite del día a las ${c.h(e.at)} (−${R.nf(e.lim, 1)} R) y después abriste ${pl(e.bads.length, "operación más, que acabó en", "operaciones más, que suman")} ${rr(sum(e.bads))}.`,
      q: () => "¿Qué te llevó a seguir?",
      ans: [["Quería recuperar", "Gracias por decirlo tal cual."], ["Vi otra buena", "Puede ser. Pero tu límite lo pusiste con calma, antes de tener pérdidas encima."], ["No me di cuenta", "Entonces falta verlo a tiempo, y eso se arregla."]],
      si: "Si llego a mi límite del día,", rules: [["cierro la plataforma y no la abro hasta mañana", "Cerrar hasta mañana"], ["escribo qué ha pasado y salgo a andar", "Escribir y salir"], ["se lo cuento a alguien antes de tocar nada", "Contárselo a alguien"]] },
    cansado: { salud: true, oc: "días que llegaste mal", ok: "Ya te cuidas los días malos",
      hecho: (e, c) => `${c.d} apuntaste que llegabas mal. Hiciste ${pl(e.n, "operación", "operaciones")} sin bajar el ritmo.`,
      q: () => "¿Qué te habría ayudado a bajar el ritmo?",
      ans: [["Un aviso antes", "Tu regla puede ser ese aviso."], ["Menos riesgo", "Es lo más sencillo: el mismo error pesa menos."], ["No operar", "También vale. Un día sin operar no te cuesta nada."]],
      si: "Si llego mal al día,", rules: [["opero con la mitad de riesgo y como mucho una vez", "Mitad y solo una"], ["hoy solo miro y apunto", "Solo mirar"], ["practico en backtesting en vez de operar", "Practicar"]] },
    horario: { oc: "operaciones", ok: "Ya operas solo en tu horario",
      hecho: (e, c) => `${c.d} entraste en ${sym(e.x.t)} a las ${c.h(e.x.ot)}, y tu horario es ${R.winsLbl(e.x.plan)}. ${ended(e.x)}`,
      q: () => "¿Por qué a esa hora?",
      ans: [["Vi una buena", "Puede ser. Por eso conviene mirar todas las de fuera de hora juntas."], ["Me aburría", "Es una de las razones más fáciles de arreglar, porque se ve venir."], ["No pude antes", "Entonces quizá lo que hay que cambiar es tu horario, y no a ti. Se cambia en Plan."]],
      si: "Si es fuera de mi horario,", rules: [["cierro el gráfico", "Cerrar el gráfico"], ["apunto la idea y no entro", "Apuntar sin entrar"], ["pongo una alarma y vuelvo a mi hora", "Poner una alarma"]] },
    pasas: { oc: "operaciones", ok: "Ya arriesgas siempre lo tuyo",
      hecho: (e, c) => `${c.d}, a las ${c.h(e.x.ot)}, arriesgaste ${pc(e.x.t.risk_pct)} en ${sym(e.x.t)}. Tu riesgo es ${pc(e.x.plan.riskPct)}. ${ended(e.x)}`,
      q: () => "¿Qué pasó con el tamaño?",
      ans: [["Lo puse a ojo", "Entonces no falla tu cabeza, falta un paso antes de entrar."], ["La vi muy clara", "Justo ahí es donde más daño hace: si falla, se lleva varias buenas."], ["No me di cuenta", "Entonces falta verlo a tiempo, y eso se arregla."]],
      si: "Antes de cada entrada,", rules: [["calculo el tamaño con el stop puesto", "Calcular con stop"], ["uso la calculadora y no lo pongo a ojo", "Usar la calculadora"], ["digo en voz alta cuánto pierdo si sale mal", "Decirlo en voz alta"]] },
    subes: { oc: "operaciones después de perder", ok: "Ya no subes el tamaño después de perder",
      hecho: (e, c) => `${c.d}, a las ${c.h(e.x.ot)}, venías de perder ${R.nf(-e.x.prev.r, 1)} R y entraste en ${sym(e.x.t)} con ${R.nf(e.times, 1)} veces el tamaño anterior. ${ended(e.x)}`,
      q: () => "¿Por qué más grande?",
      ans: [["Quería recuperarla", "Gracias por decirlo tal cual."], ["La vi muy clara", "Puede ser. Pero la anterior no debería decidir el tamaño de la siguiente."], ["No me di cuenta", "Entonces falta verlo a tiempo, y eso se arregla."]],
      si: "Si pierdo una,", rules: [["la siguiente va con el mismo riesgo", "El mismo riesgo"], ["la siguiente va con la mitad de riesgo", "La mitad de riesgo"], ["calculo el tamaño otra vez desde cero", "Calcular de cero"]] },
    sinstop: { oc: "operaciones", ok: "Ya entras siempre con stop",
      hecho: (e, c) => `${c.d}, a las ${c.h(e.x.ot)}, entraste en ${sym(e.x.t)} sin stop. ${ended(e.x)}`,
      q: () => "¿Qué pasó con el stop?",
      ans: [["Se me olvidó", "Entonces falta un paso fijo antes de entrar."], ["Lo llevo en mente", "En mente se puede mover sin que quede escrito. Puesto en la orden, no."], ["No sabía dónde", "Es una buena pista: si no sabes dónde te equivocas, aún no hay entrada."]],
      si: "Antes de cada entrada,", rules: [["decido dónde me equivoco y pongo ahí el stop", "Decidir el stop"], ["si no sé dónde va el stop, no entro", "Sin stop, no entro"], ["pongo el stop en la misma orden, no después", "En la misma orden"]] },
    mueves: { oc: "operaciones con stop", ok: "Ya dejas el stop en su sitio",
      hecho: (e, c) => `${c.d} alejaste el stop en ${sym(e.x.t)}, en la operación de las ${c.h(e.x.ot)}. ${ended(e.x)}`,
      q: () => "¿Qué buscabas al moverlo?",
      ans: [["Darle más aire", "Ese aire se decide antes de entrar, con un tamaño más pequeño."], ["No quería perder", "Gracias por decirlo tal cual."], ["Estaba mal puesto", "Puede ser. Entonces hay que trabajar dónde lo pones, antes de entrar."]],
      si: "Si el precio se acerca a mi stop,", rules: [["no lo toco: ya decidí esa pérdida", "No tocarlo"], ["quito las manos del ratón hasta que cierre", "Soltar el ratón"], ["solo puedo moverlo a favor", "Solo a favor"]] }
  };
  const ruleTxt = (k, txt) => `${T[k].si} ${oneLine(txt, 140)}.`;

  /* ---------- los datos, igual que en la página «Mejorar» ---------- */
  const optOf = c => ({ now: c.now, tz: c.tz, gap: c.gap, tired: c.tired || [], planOf: c.planOf, inHours: t => { const p = c.planOf(t); return R.winsOf(p).length ? R.inPlanW(R.parts(Date.parse(t.open_time), c.tz).min, p) : null; } });
  /* w.acct: "" son todas; si no, el id de la cuenta o «n:número». null: es de práctica o ya no existe */
  function scope(c, acct) {
    if (!acct) return c.trades; if (/^p:/.test(acct)) return null;
    const a = (c.accts || []).find(x => x.id === acct), n = a ? String(a.number || "") : /^n:/.test(acct) ? acct.slice(2) : "";
    return n ? c.trades.filter(t => String(t.account || "") === n) : null;
  }
  function look(c) {
    const D = c.mejorar || {}, cur = D.cur && T[D.cur.k] ? D.cur : null, S = cur && scope(c, cur.acct), w = S ? cur : null, since = {};
    (D.done || []).forEach(d => { since[d.k] = Math.max(since[d.k] || 0, d.ts); });
    const trades = w ? S : c.trades, a = M.analyze(trades, Object.assign(optOf(c), { since }));
    return { w, trades, a, prac: !!cur && !w, ck: w && w.rule && w.start ? M.check(w, trades, optOf(c)) : null };
  }

  /* ---------- pistas: lo que se ve al mirar sus operaciones una a una ---------- */
  const DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
  function clues(k, L, c) {
    const f = L.a.by[k], out = [], E = f.events, B = E.filter(e => e.bad); if (!B.length) return out;
    if (k === "prisa") { // ¿las prisas cumplían el plan menos que las demás?
      const byDay = new Map(), dk = t => (t.account || "") + "|" + M.dayOf(Date.parse(t.open_time), c.tz); L.trades.forEach(t => { const d = dk(t); if (!byDay.has(d)) byDay.set(d, []); byDay.get(d).push(t); });
      const good = t => R.checkTrade(t, c.planOf(t), byDay.get(dk(t)), c.tz).good, bad = new Set(f.trades.map(t => t.id)), O = L.trades.filter(t => t.status === "closed" && t.r != null && !bad.has(t.id) && (L.a.all || Date.parse(t.open_time) >= c.now - 90 * DAY));
      const gb = f.trades.filter(good).length, go = O.filter(good).length;
      if (O.length >= 5 && gb / f.trades.length < go / O.length - .15) out.push(`De esas ${f.trades.length}, ${gb === 0 ? "ninguna cumplía" : gb === 1 ? "solo 1 cumplía" : `${gb} cumplían`} tu plan. De las otras ${O.length}, ${go}.`);
    }
    /* un día, una hora o un mercado donde se junta más de lo normal */
    let best = null; const dims = [e => "en " + DIAS[R.parts(e.at, c.tz).wd], e => { const h = M.hourOf(e.at, c.tz); return `entre las ${String(h).padStart(2, "0")}:00 y las ${String((h + 1) % 24).padStart(2, "0")}:00`; }, e => e.x ? "en " + sym(e.x.t) : null];
    dims.forEach(d => { const g = new Map(); E.forEach(e => { const v = d(e); if (v == null) return; const x = g.get(v) || { n: 0, b: 0 }; x.n++; if (e.bad) x.b++; g.set(v, x); });
      g.forEach((x, v) => { const on = E.length - x.n, ob = B.length - x.b; if (x.b < 3 || x.b / B.length < .5 || on < 5 || x.b / x.n < 1.5 * (ob / on)) return; const lift = x.b / x.n - ob / on; if (!best || lift > best.lift) best = { v, x, lift }; }); });
    if (best) out.push(`Una pista: ${best.x.b === B.length ? `las ${B.length}` : `${best.x.b} de las ${B.length}`} fueron ${best.v}.`);
    const won = f.trades.filter(t => +t.r > 0).length, n = f.trades.length;
    if (n >= 3 && won && won < n && f.cost < 0) out.push(`De esas ${n}, ${won === 1 ? "1 salió" : won + " salieron"} bien. Por eso engaña: a veces funciona, pero en total suman ${rr(f.cost)}.`);
    else if (n >= 3 && !won) out.push(`De esas ${n}, ninguna acabó en ganancia.`);
    return out;
  }

  /* ---------- ¿se puede escribir ahora? Devuelve el motivo para callar, o null ---------- */
  function gate(c) {
    const cfg = Object.assign({}, CFG, c.cfg), log = c.log || [];
    if (!cfg.on) return "sin permiso";
    if (c.complete === false) return "datos incompletos";
    if (!c.user || c.trades.some(t => t.user_id !== c.user)) return "operaciones de otra persona";
    if (c.trades.some(t => t.status !== "closed")) return "operación abierta";
    const P = R.parts(c.now, c.tz), a = R.minOf(cfg.from), b = R.minOf(cfg.to);
    if (a != null && b != null && !(a <= b ? P.min >= a && P.min < b : P.min >= a || P.min < b)) return "fuera de sus horas";
    const last = c.trades.reduce((m, t) => Math.max(m, Date.parse(t.open_time) || 0, t.close_time ? Date.parse(t.close_time) || 0 : 0), 0), idle = c.now - last;
    if (idle < 15 * MIN) return "acaba de operar";
    const plans = [c.planOf({ account: null })].concat([...new Set(c.trades.filter(t => c.now - Date.parse(t.open_time) < 30 * DAY).map(t => t.account))].map(n => c.planOf({ account: n })));
    if (idle < 60 * MIN && plans.some(p => R.winsOf(p).length && R.inPlanW(P.min, p))) return "en su horario de operar";
    if (log.some(x => R.parts(x.ts, c.tz).day === P.day)) return "ya le ha escrito hoy";
    /* si no contesta, se escribe cada vez menos */
    const S = log.slice().sort((x, y) => y.ts - x.ts); let u = 0; while (u < S.length && !S[u].answered) u++;
    const wait = [0, 0, 3, 7][Math.min(u, 3)];
    if (wait && S[0] && c.now - S[0].ts < wait * DAY) return "no ha contestado a los últimos";
    return null;
  }

  /* ---------- qué decir ---------- */
  const build = (k, kind, key, lines, buttons, more) => {
    let L = lines.filter(Boolean); const join = () => L.map(x => x.t || x).join("\n\n");
    while (join().length > MAX && L.some(x => x.opt)) L = L.filter((x, i) => i !== L.findIndex(y => y.opt)); // si no cabe, se quita lo que sobra
    return Object.assign({ key, k, kind, a: M.F[k].a, profe: PROFES[M.F[k].a], nombre: Z.NOMBRE[M.F[k].a], tono: Z.tono(k), text: join(), buttons: buttons || [] }, more);
  };
  /* ---------- la voz: con quién habla, qué se ha hablado ya y en qué tono toca ---------- */
  const FALTA = l => !l.kind || l.kind === "fallo" || l.kind === "tropiezo", turno = (L, c) => L[(c.log || []).length % L.length];
  /* cuántas veces se le ha hablado de esto en 60 días (vuelve a cero cuando lo hace bien) y cómo va desde la última */
  function trato(k, E, c) {
    const S = (c.log || []).filter(l => l.k === k && c.now - l.ts < 60 * DAY).sort((a, b) => a.ts - b.ts), ok = S.map(l => !FALTA(l) && l.kind !== "cambio").lastIndexOf(true), H = S.slice(ok + 1).filter(FALTA);
    const last = H[H.length - 1], N = last ? E.filter(e => !e.wait && Math.max(e.at, ...(e.bads || []).map(x => x.ct || x.ot)) > last.ts) : [], O = last ? E.filter(e => !e.wait && !N.includes(e)) : [];
    const n = N.length, bad = N.filter(e => e.bad).length, was = O.length ? O.filter(e => e.bad).length / O.length : 0, mejor = n >= 4 && bad / n <= was - .2;
    const una = n >= 2 && bad === 1; // solo ha pasado esta vez desde que se habló: no toca ponerse serio
    return { una, nivel: mejor || una ? Math.min(1, H.length) : Math.min(3, H.length), veces: H.length, n, bad, mejor };
  }
  const coste = f => f.cost < -.05 ? `Esas operaciones te han costado ${R.nf(-f.cost, 1)} R` + (f.rest.r > .05 && f.rest.n > 1 ? `, y el resto suma ${rr(f.rest.r)}.` : ".") : "Hasta ahora no te ha costado dinero, y eso es lo peligroso: así se queda la costumbre.";
  /* el mensaje cuando algo se repite. Con cada nivel cambian el tono, lo que se cuenta y la pregunta */
  function charla(k, e, E, f, L, c, w) {
    const h = hcOf(e, c), v = trato(k, E, c), to = Z.tono(k), z = Z.F[k], t = T[k], N = v.nivel, suave = v.mejor || v.una; // si va a mejor no se le vuelve a sacar toda la cuenta
    const txt = ["Mira: ", "Y no es solo esta vez: ", ""][N] + (L.a.all ? "" : N === 2 ? "En estos tres meses, " : "en estos tres meses, ") + z.cuenta(f.bad, f.n, w ? w.gap || c.gap : c.gap) + "."; const cuenta = txt.charAt(0).toUpperCase() + txt.slice(1), regla = w && `Habíamos quedado en esto: «${ruleTxt(k, w.rule.txt)}»`;
    const desde = v.mejor ? `Desde que lo hablamos, lo has hecho bien ${v.n - v.bad} de ${v.n} veces.` : v.veces && v.bad > 1 ? `Desde la última vez que hablamos de esto ha pasado ${v.bad} veces, contando esta.` : v.una ? "Desde que lo hablamos es la primera vez que pasa, y eso también cuenta." : "";
    const ab = v.mejor ? Z.MEJOR[to] : turno(Z.ABRE[to][N], c), o = left(k, c), fr = Z.FRENO[w ? "con" : "sin"];
    const lines = N === 0 ? [ab, t.hecho(e, h), { opt: 1, t: z.por }, regla || cuenta, t.q(e, h)]
      : N === 1 ? [ab, t.hecho(e, h), desde, regla, w || suave ? null : `${cuenta} ${coste(f)}`, t.q(e, h)]
      : N === 2 ? [ab, t.hecho(e, h), `${z.corto} ${cuenta} ${coste(f)}`, regla, Z.VERDAD[to]]
      : [ab, t.hecho(e, h), desde, regla, fr[0]];
    return { lines, btns: N === 3 ? (w && !o.length ? fr[1].slice(1) : fr[1]) : t.ans.map(x => x[0]), more: { nivel: N, suave, veces: v.veces, trades: tradeIds(e), facts: { bad: f.bad, n: f.n, cost: f.cost, ops: f.trades.length, restN: f.rest.n, restR: f.rest.r } } };
  }
  const left = (k, c) => { const D = c.mejorar || {}, used = new Set((D.hist || []).filter(h => h.k === k).map(h => h.txt)); if (D.cur && D.cur.k === k) { (D.cur.tries || []).forEach(t => used.add(t.txt)); if (D.cur.rule) used.add(D.cur.rule.txt); } return T[k].rules.filter(r => !used.has(r[0])); };
  const whenDay = (ts, c) => { const d = R.parts(ts, c.tz).day; return d === R.parts(c.now, c.tz).day ? "Hoy" : d === R.parts(c.now - DAY, c.tz).day ? "Ayer" : null; };
  const recentEv = (E, c) => E.filter(e => { const L = e.bads && e.bads.length ? e.bads : e.x ? [e.x] : [], end = Math.max(e.at, ...L.map(x => x.ct || x.ot)); return whenDay(e.at, c) && c.now - end < DAY && c.now >= end; }).pop();
  const hcOf = (e, c) => ({ d: whenDay(e.at, c), h: ts => hm(ts, c.tz) });
  const tradeIds = e => [...new Set([e.loss, e.x].concat(e.bads || []).filter(Boolean).map(x => x.t.id))];

  function pick(c) {
    const L = look(c), w = L.w, ck = L.ck, wa = c.channel === "whatsapp", seen = new Set((c.log || []).map(x => x.key));
    const no = why => ({ msg: null, why });
    const off = x => ((c.cfg || {}).aparte || {})[x] > c.now, nx = L.a.top.find(f => !off(f.k) && !(wa && T[f.k] && T[f.k].salud)), k = w ? w.k : nx && nx.k; if (!k && !L.a.ready) return no("faltan datos");
    if (w && off(k)) return no("ha pedido dejarlo por ahora"); if (!k || !T[k]) return no("nada que se repita"); const t = T[k], to = Z.tono(k); if (wa && t.salud) return no("es de salud: solo dentro de Tickora");
    const give = m => seen.has(m.key) ? no("eso ya se lo ha dicho") : { msg: Object.assign(m, { ts: c.now }), why: null };
    if (ck && ck.st === "ok") return give(build(k, "superada", `superada:${k}:${w.start}`, [`${Z.OK[to]} ${t.ok}.`, `Antes te pasaba ${w.base.bad} de ${w.base.n} veces. Desde que tienes tu regla, ${ck.bad} de ${ck.n}.`, `«${ruleTxt(k, w.rule.txt)}» Guárdala, porque a ti te funciona. Y el mérito es tuyo, no de la regla.`, "¿Lo damos por superado?"], ["Sí, superado", "Todavía no"], { facts: { bad: ck.bad, n: ck.n } }));
    if (ck && ck.st === "no") {
      const o = left(k, c).slice(0, 3), late = k === "prisa" ? M.lateHour(ck.bads, ck.goods, c.tz) : null;
      return give(build(k, "cambio", `cambio:${k}:${w.start}`, [Z.NO[to][Math.min(1, (w.tries || []).length)], `Con «${ruleTxt(k, w.rule.txt)}» te ha pasado ${ck.bad} de ${ck.n} veces. Antes, ${w.base.bad} de ${w.base.n}.`, late != null && { opt: 1, t: `Casi todas fueron a partir de las ${late}:00.` }, o.length ? "¿Cuál te ves cumpliendo un mal día?" : "Ya has probado todas las mías. Escribe la tuya en Tickora, en Mejorar: nadie te conoce mejor."], o.map(r => r[1]), { facts: { bad: ck.bad, n: ck.n } }));
    }
    if (ck) {
      const e = recentEv(ck.bads, c);
      if (e) { const m = charla(k, e, L.a.by[k].events, L.a.by[k], L, c, w); m.lines.splice(-1, 0, `Desde que tienes tu regla la has cumplido ${ck.good} de ${ck.n} veces.`); return give(build(k, "tropiezo", `tropiezo:${k}:${tradeIds(e).join("+")}`, m.lines, m.btns, Object.assign(m.more, { facts: { bad: ck.bad, n: ck.n } }))); }
      /* cuando lo hace bien: la primera vez y a mitad de camino, no cada día */
      const g = recentEv(ck.goods, c), done = ck.seg ? ck.run : ck.good, half = Math.ceil((ck.seg ? ck.need : ck.pass) / 2);
      if (g && ((!ck.seg && ck.n === 1) || done === half) && ck.dots[ck.dots.length - 1]) return give(build(k, "bien", `bien:${k}:${w.start}:${done}`, [turno(Z.BIEN[to], c), `Tu regla era: «${ruleTxt(k, w.rule.txt)}»`, ck.n === 1 ? `${whenDay(g.at, c)} tocaba cumplirla por primera vez, y la cumpliste.` : ck.seg ? `Llevas ${ck.run} ${t.oc} seguidas haciéndolo bien. Con ${ck.need}, lo damos por superado.` : `La has cumplido ${ck.good} de ${ck.n} veces. Con ${ck.pass} de ${ck.need}, lo damos por superado.`], [], { facts: { bad: ck.bad, n: ck.n } }));
      return no("nada nuevo");
    }
    const f = L.a.by[k]; if (!L.a.ready) return no("faltan datos"); if (f.st !== "fallo") return no("nada que se repita");
    const e = recentEv(f.events.filter(x => x.bad), c); if (!e) return no("nada nuevo");
    const m = charla(k, e, f.events, f, L, c, null);
    return give(build(k, "fallo", `fallo:${k}:${tradeIds(e).join("+")}`, m.lines, m.btns, m.more));
  }
  function decide(c) { const why = gate(c); return why ? { msg: null, why } : pick(c); }
  /* justo antes de enviar: se vuelve a calcular con los datos de ese momento. Si algo cambió, no sale */
  function still(msg, c) { const d = decide(c); return !!d.msg && d.msg.key === msg.key && d.msg.text === msg.text; }

  /* ---------- lo que escribe la persona ---------- */
  const flat = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ñ? ]+/g, " ").replace(/\s+/g, " ").trim();
  function classify(txt, buttons) {
    const s = flat(txt), i = (buttons || []).findIndex((b, j) => flat(b) === s || s === String(j + 1)), bare = s.replace(/\?/g, "").trim();
    if (/suicid|quitarme la vida|matarme|me (voy a matar|mato)\b|(quiero|quisiera|gustaria|ganas de) morir(me)?\b|no quiero (seguir )?vivi|hacerme dano|autolesi|acabar con mi vida|acabar con todo/.test(s)) return { t: "ayuda" };
    if (/^(baja|stop|parar|para|cancelar|unsubscribe|baja por favor|quiero la baja)$/.test(bare) || /\b(dar(me|nos)?|dame|quiero|causar) (de |la )?baja\b/.test(s) || /\bno me (escribas|escribais|escriban|mandes|mandeis|envies) mas\b|\bdeja(d)? de escribirme\b/.test(s)) return { t: "baja" };
    if (i >= 0) return { t: "boton", i };
    if (/\b(una|con|alguna) persona\b|\bhumano\b|\bhablar con (alguien|vosotros|el equipo)\b|^persona$|\bsoporte\b/.test(s)) return { t: "persona" };
    if (/\b(compro|vendo|compraria|venderias?|comprarias?|entro (ya|ahora|en|largo|corto)|me pongo (largo|corto)|que (compro|vendo|opero|par|accion)|senal(es)?|subira|bajara|va a (subir|bajar)|donde (pongo|entro)|objetivo de precio|recomiendas)\b/.test(s)) return { t: "consejo" };
    if (/\b(eres|sois|hablo con) (un |una )?(bot|robot|maquina|ia|persona real|real)\b/.test(s)) return { t: "bot" };
    const p = Z.PISTAS.find(([re, b]) => re.test(s) && (buttons || []).some(x => b.test(flat(x)))); if (p) return { t: "boton", i: buttons.findIndex(x => p[1].test(flat(x))) };
    if (/^(muchas )?gracias\b|^(ok|vale|perfecto|genial|hola|buenas)\b/.test(s)) return { t: "saludo" };
    return { t: "otra" };
  }
  const FIJAS = {
    ayuda: "Siento que estés pasando por esto. Soy un programa y no puedo ayudarte como mereces, pero hay personas que sí, ahora mismo.\n\nEn España llama al 024: es gratis, confidencial y atiende todo el día. Si hay peligro inmediato, llama al 112. En otro país, al teléfono de emergencias.\n\nNo te quedes a solas con ello: avisa también a alguien de confianza.",
    baja: "Hecho. No te escribiremos más. Tus datos siguen en Tickora y puedes volver a activarlo allí.",
    persona: "Claro. Se lo paso al equipo de Tickora para que te conteste una persona.",
    consejo: "Ahí no entro: ni qué comprar o vender, ni cuándo. Esa decisión es tuya. Lo mío es que la tomes bien, siguiendo tu plan.",
    bot: "Soy un programa de Tickora. Leo tus operaciones y te hablo de lo que se repite. Si prefieres hablar con una persona, escribe PERSONA.",
    saludo: "Aquí estoy. Cuando vea algo tuyo que merezca la pena, te escribo.",
    otra: "Eso no lo sé contestar. Puedes tocar una de las respuestas, escribir PERSONA para hablar con el equipo o BAJA para que no te escriba más."
  };

  /* Una respuesta. conv: { msg, step } (step: "porque" → "regla" → "otra" → "fin"). Devuelve lo que contesta, cómo queda la
     conversación y, si toca, la acción que tendrá que hacer quien lo llame (aquí no se guarda nada). */
  function reply(conv, txt, c) {
    const m = conv && conv.msg, step = (conv && conv.step) || (m && (m.nivel === 3 && FALTA(m) ? "freno" : 0)) || (m && { fallo: "porque", tropiezo: "porque", cambio: "otra", superada: "superada" }[m.kind]) || "fin", btns = (conv && conv.buttons) || (step === "fin" ? [] : (m && m.buttons) || []);
    const x = classify(txt, btns), out = (text, buttons, st, action, more) => Object.assign({ text, buttons: buttons || [], conv: { msg: m, step: st, buttons: buttons || [] }, action: action || null, t: x.t }, more);
    if (x.t === "baja") return out(FIJAS.baja, [], "fin", { do: "baja" });
    if (x.t === "ayuda") return out(FIJAS.ayuda, [], "fin", { do: "silencio" }); // no se sigue hablando de trading
    if (x.t === "persona") return out(FIJAS.persona, [], "fin", { do: "persona" });
    if (x.t !== "boton") return out(FIJAS[x.t], btns, step);
    const k = m.k, t = T[k], regla = r => out(`Trato hecho.\n\n${ruleTxt(k, r[0])}\n\n${M.F[k].seg ? `Cuando lleves ${M.F[k].need} ${t.oc} seguidas haciéndolo bien, te lo digo.` : `${Z.F[k].luego}, te digo con números si a ti te sirve.`}`, [], "fin", { do: "regla", k, txt: r[0], min: k === "prisa" ? r[2] || 10 : null });
    const aparte = () => out("Vale, lo respeto. No te hablaré de esto en un mes. Si quieres retomarlo antes, lo tienes en Mejorar.", [], "fin", { do: "aparte", k, until: c.now + 30 * DAY });
    if (step === "superada") return x.i === 0 ? out("Hecho. Disfrútalo. Yo sigo mirando y, si vuelve, te lo digo.", [], "fin", { do: "superada", k }) : out("Vale. Seguimos con tu regla.", [], "fin");
    const L = look(c), f = L.a.by[k];
    if (step === "freno") { // ya se ha hablado tres veces: no más charla, se cambia la manera
      const b = flat(btns[x.i]), o = left(k, c), lista = t => out(t, o.slice(0, 3).map(r => r[1]), "otra", null, { answer: btns[x.i] });
      if (/regla/.test(b)) return o.length ? lista(m.kind === "tropiezo" ? "Me parece bien. Una regla que no se cumple no sirve, por buena que suene. ¿Con cuál te ves de verdad?" : "Bien. Elige la que cumplirías incluso un mal día.") : out("Ya has probado todas las mías. Escribe la tuya en Tickora, en Mejorar: nadie te conoce mejor.", [], "fin");
      if (/olvida/.test(b)) return out("Eso tiene arreglo, y no es fuerza de voluntad. Escríbela en un papel y ponlo pegado a la pantalla, donde la veas antes de entrar.\n\n" + ruleTxt(k, L.w && L.w.rule ? L.w.rule.txt : t.rules[0][0]), [], "fin", null, { answer: btns[x.i] });
      if (/grave/.test(b)) return out(`Puede ser, y la decisión es tuya. Solo te pido que lo mires con números: ${f && f.bad ? Z.F[k].cuenta(f.bad, f.n, L.w ? L.w.gap || c.gap : c.gap) + ". " + coste(f) : "los tienes en Mejorar."}\n\n¿Lo trabajamos o lo dejo estar?`, ["Lo trabajamos", "Déjalo estar"], "decide", null, { answer: btns[x.i] });
      return aparte();
    }
    if (step === "decide") { const o = left(k, c); if (x.i === 1) return aparte(); return o.length ? out("Me alegro. ¿Con cuál empezamos?", o.slice(0, 3).map(r => r[1]), "otra") : out("Me alegro. Escribe tu regla en Tickora, en Mejorar, y empiezo a contar.", [], "fin"); }
    if (step === "porque") {
      const a = t.ans[x.i], prev = (c.log || []).filter(l => l.k === k && l.answer === a[0] && l.key !== m.key).length, again = prev >= 2 ? ` Es la ${prev + 1}.ª vez que me lo dices, así que la clave está justo ahí.` : "";
      const N = m.nivel || 0;
      const C = f && f.bad ? clues(k, L, c) : [], cl = C.length ? C[(x.i + N) % C.length] : "", cola = f && N < 2 && f.rest.n + f.trades.length < 100 ? " Son pocas operaciones todavía: tómalo como una pista, no como una sentencia." : "";
      if (m.kind === "tropiezo") return out([a[1] + again, cl && cl + cola, `Tu regla sigue siendo: «${ruleTxt(k, L.w && L.w.k === k && L.w.rule ? L.w.rule.txt : t.rules[0][0])}» La próxima es otra oportunidad de cumplirla.`].filter(Boolean).join("\n\n"), [], "fin", null, { answer: a[0] });
      const r = left(k, c)[0]; if (!r) return out([a[1] + again, cl && cl + cola, "Ya has probado todas mis reglas para esto. Escribe la tuya en Tickora, en Mejorar."].filter(Boolean).join("\n\n"), [], "fin", null, { answer: a[0] });
      return out([a[1] + again, cl && cl + cola, `${N >= 2 ? "Vamos a ponerle una regla. Tú la sigues y yo llevo la cuenta." : "Te propongo una cosa. ¿Te animas a probarla?"}\n\n${ruleTxt(k, r[0])}`].filter(Boolean).join("\n\n"), left(k, c).length > 1 ? ["La pruebo", "Prefiero otra"] : ["La pruebo"], "regla", null, { answer: a[0] });
    }
    const o = left(k, c);
    if (step === "regla") { if (!o.length) return out("Tus reglas han cambiado mientras hablábamos. Míralas en Tickora, en Mejorar.", [], "fin"); return x.i === 0 ? regla(o[0]) : out("Elige la que veas más fácil de cumplir.", o.slice(1, 4).map(r => r[1]), "otra"); }
    const r = t.rules.find(z => z[1] === btns[x.i]); return r ? regla(r) : out(FIJAS.otra, btns, step);
  }

  G.TkProfes = { T, CFG, PROFES, MAX, decide, still, reply, classify, look, clues, gate, trato, FIJAS };
})(typeof globalThis !== "undefined" ? globalThis : this);
