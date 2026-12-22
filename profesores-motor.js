/* Tickora · el cerebro de los profesores (22-dic-2026)
   Decide si un profesor tiene algo que decirle a una persona, qué le dice y qué contesta después. Solo cuentas y frases escritas
   por nosotros (profesores-voz.js): sin pantalla, sin red y sin IA. No envía nada: devuelve el mensaje, y quien lo llame decide qué hacer con él.
   Los fallos y sus números salen de mejorar-motor.js y el plan de reglas.js, así que dicen lo mismo que la página «Mejorar».
   Necesita globalThis.TkMejorar, TkRules y TkProfesVoz. Deja todo en globalThis.TkProfes. Tests: tests/profesores.test.js.

   ctx (lo prepara supabase/functions/profesores/servidor.mjs):
     user · trades (todas las de verdad, cerradas y abiertas) · complete (false si faltó alguna por cargar) · now · tz
     planOf(t) · accts · facts(t) (velas; si no se tienen, null) · strats (cuántas estrategias tiene) · tired (días que llegó mal) · gap (minutos de «prisa») · mejorar: { cur, done, hist }
     channel: "tickora" | "whatsapp" · cfg: { on, from, to, aparte: { fallo: hasta }, pausa } · log: [{ key, k, kind, ts, answered, answer }] de lo ya enviado */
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
      si: "Si el precio se acerca a mi stop,", rules: [["no lo toco: ya decidí esa pérdida", "No tocarlo"], ["quito las manos del ratón hasta que cierre", "Soltar el ratón"], ["solo puedo moverlo a favor", "Solo a favor"]] },
    cortas: { oc: "ganadoras", ok: "Ya dejas correr tus ganadoras",
      hecho: (e, c) => `${c.d} cerraste ${sym(e.x.t)} a las ${c.h(e.x.ct)} con ${rr(e.x.r)}, y tu objetivo estaba en ${rr(M.rrOf(e.x.t))}.${e.alt == null ? "" : e.alt > 0 ? " Después el precio llegó hasta allí." : " Esta vez cerrar salió mejor, porque después fue a tu stop. Pero te hablo de la costumbre, no de un día."}`,
      q: () => "¿Qué te hizo cerrarla?",
      ans: [["Miedo a devolverlo", "Es de lo más normal. Pero ese miedo no mira el gráfico."], ["Vi que se giraba", "Puede ser. Por eso conviene mirar qué hizo el precio después todas las veces, no solo esta."], ["Ya me bastaba", "Te entiendo. El problema es que las que pierden no se conforman con la mitad."]],
      si: "Si va ganando y quiero cerrarla,", rules: [["la dejo hasta mi objetivo o mi stop", "Dejarla llegar"], ["me alejo de la pantalla hasta que toque uno de los dos", "Alejarme"], ["cierro solo la mitad y dejo el resto", "Cerrar la mitad"]] },
    miedo: { oc: "perdedoras", ok: "Ya dejas trabajar a tu stop",
      hecho: (e, c) => `${c.d} cerraste ${sym(e.x.t)} a las ${c.h(e.x.ct)} perdiendo ${R.nf(-e.x.r, 1)} R, sin que el precio llegara a tu stop.${e.alt == null ? "" : e.alt > 0 ? " Después se dio la vuelta y llegó a tu objetivo." : " Esta vez acabó yendo al stop, así que te ahorraste un poco. Pero te hablo de la costumbre, no de un día."}`,
      q: () => "¿Qué viste para salir antes?",
      ans: [["Miedo a perder más", "El stop ya le ponía límite a esa pérdida. Para eso está."], ["La idea ya no valía", "Puede ser. Si viste algo concreto, escríbelo: así sabrás si es criterio o son nervios."], ["No lo sé", "Es normal no saberlo en ese momento."]],
      si: "Si va en contra y quiero cerrarla,", rules: [["la dejo: mi stop decide", "Mi stop decide"], ["me levanto y vuelvo cuando toque el stop o el objetivo", "Levantarme"], ["escribo qué ha cambiado y, si no sé decirlo, no la toco", "Escribir qué cambió"]] },
    aguantas: { oc: "perdedoras", ok: "Ya no pierdes más de lo previsto",
      hecho: (e, c) => `${c.d}, en ${sym(e.x.t)}, habías aceptado perder 1 R y la cerraste a las ${c.h(e.x.ct)} perdiendo ${R.nf(-e.x.r, 1)} R.`,
      q: () => "¿Qué esperabas?",
      ans: [["Que volviera", "Gracias por decirlo tal cual. Así es como una pérdida normal se convierte en una grande."], ["No tenía el stop", "Entonces falta ponerlo en la orden desde el principio."], ["Fue un salto", "Puede pasar, y no siempre depende de ti. Si es así casi siempre, mira a qué horas operas."]],
      si: "Si llega a mi stop,", rules: [["se acaba, sin esperar a que vuelva", "Se acaba ahí"], ["el stop está puesto en MetaTrader desde el principio", "Stop puesto siempre"], ["cierro y me levanto de la silla", "Cerrar y levantarme"]] },
    persigues: { oc: "entradas", ok: "Ya no persigues el precio",
      hecho: (e, c) => `${c.d} entraste en ${sym(e.x.t)} a las ${c.h(e.x.ot)}. ${e.f && e.f.run >= 1.5 ? `En la media hora de antes, el precio ya había corrido ${R.nf(e.f.run, 1)} veces la distancia a tu stop.` : "Tú marcaste que entraste tarde."} ${ended(e.x)}`,
      q: () => "¿Qué te hizo entrar ahí?",
      ans: [["Se me escapaba", "Gracias por decirlo tal cual. Esa sensación es justo la que hace entrar tarde."], ["La vi muy clara", "Cuando ya ha corrido se ve claro para todos. Por eso llega tarde."], ["No me di cuenta", "Entonces falta verlo a tiempo, y eso se arregla."]],
      si: "Si el precio ya se ha ido,", rules: [["la dejo pasar", "Dejarla pasar"], ["espero a que vuelva a mi zona", "Esperar a mi zona"], ["apunto la idea y busco la siguiente", "Apuntar y seguir"]] },
    sinestr: { oc: "entradas anotadas", ok: "Ya entras solo con tu estrategia",
      hecho: (e, c) => `${c.d} entraste en ${sym(e.x.t)} a las ${c.h(e.x.ot)} y no la marcaste con ninguna de tus estrategias. ${ended(e.x)}`,
      q: () => "¿Por qué entraste?",
      ans: [["Vi una buena", "Puede ser. Si se repite y funciona, escríbela como estrategia y deja de ser una excepción."], ["Me aburría", "Es una de las razones más fáciles de arreglar, porque se ve venir."], ["Se me olvidó anotar", "Entonces márcala en tu diario y deja de contar como fallo."]],
      si: "Si no cumple mi estrategia,", rules: [["no entro y lo apunto", "No entrar y apuntar"], ["digo en voz alta qué punto falta", "Decir qué falta"], ["cierro ese gráfico y miro otro", "Cambiar de gráfico"]] },
    contra: { oc: "entradas", ok: "Ya no vas a contracorriente",
      hecho: (e, c) => `${c.d} entraste en ${sym(e.x.t)} a las ${c.h(e.x.ot)}. ${e.f && e.f.trend <= -2 ? `En las 3 horas de antes, el precio había ido en contra ${R.nf(-e.f.trend, 1)} veces la distancia a tu stop.` : "Tú marcaste que ibas contra la tendencia."} ${ended(e.x)}`,
      q: () => "¿Qué viste para ir en contra?",
      ans: [["Que iba a girar", "Puede girar, claro. Lo caro es entrar antes de que gire."], ["No miré el grande", "Entonces falta un paso antes de entrar, y eso se arregla."], ["Es mi estrategia", "Puede ser. Entonces mira estos números: son los tuyos cuando vas en contra."]],
      si: "Si voy contra el movimiento,", rules: [["espero a que gire de verdad", "Esperar al giro"], ["miro antes el gráfico de 1 hora", "Mirar 1 hora"], ["no entro, salvo que mi estrategia lo diga por escrito", "Solo si está escrito"]] },
    noconf: { oc: "operaciones", ok: "Ya esperas la confirmación",
      hecho: (e, c) => `${c.d} marcaste que entraste sin confirmación en ${sym(e.x.t)}, a las ${c.h(e.x.ot)}. ${ended(e.x)}`,
      q: () => "¿Qué te hizo adelantarte?",
      ans: [["Se me escapaba", "Gracias por decirlo tal cual. Casi siempre hay otra; el dinero perdido, en cambio, no vuelve solo."], ["La vi muy clara", "Si está tan clara, seguirá clara cuando confirme."], ["No me di cuenta", "Entonces falta verlo a tiempo, y eso se arregla."]],
      si: "Si falta la confirmación,", rules: [["no entro, aunque la pierda", "No entrar"], ["espero a que cierre la vela", "Esperar la vela"], ["pongo una alerta y suelto el ratón", "Poner una alerta"]] },
    news: { oc: "operaciones", ok: "Ya esperas después de las noticias",
      hecho: (e, c) => `${c.d} marcaste que entraste justo después de una noticia en ${sym(e.x.t)}, a las ${c.h(e.x.ot)}. ${ended(e.x)}`,
      q: () => "¿Sabías que salía?",
      ans: [["Sí, y entré igual", "Gracias por decirlo tal cual. Entonces no falta información, falta una regla."], ["No lo sabía", "Eso se arregla antes de empezar: en Tickora tienes las noticias del día."], ["Buscaba el tirón", "El tirón existe, pero va en las dos direcciones y no avisa."]],
      si: "Si acaba de salir una noticia fuerte,", rules: [["espero 15 minutos", "Esperar 15 minutos"], ["ese rato solo miro", "Solo mirar"], ["no opero hasta la siguiente hora", "Hasta la otra hora"]] },
    fakesig: { oc: "operaciones", ok: "Ya distingues tus señales",
      hecho: (e, c) => `${c.d} marcaste que la señal de ${sym(e.x.t)}, a las ${c.h(e.x.ot)}, no era buena. ${ended(e.x)}`,
      q: () => "¿Qué viste en ese momento?",
      ans: [["Lo que quería ver", "Darte cuenta de eso ya es la mitad del trabajo."], ["Casi se cumplía", "Ese «casi» es lo que hay que quitar: o están todos los puntos o no es tu señal."], ["No lo sé", "Es normal no saberlo en ese momento."]],
      si: "Si creo ver mi señal,", rules: [["compruebo todos los puntos antes de entrar", "Comprobar todo"], ["si falta un punto, no es mi señal", "Si falta algo, no"], ["la comparo con un ejemplo bueno mío", "Comparar con una"]] },
    htf: { oc: "operaciones", ok: "Ya miras el gráfico grande",
      hecho: (e, c) => `${c.d} marcaste que entraste en ${sym(e.x.t)}, a las ${c.h(e.x.ot)}, sin mirar el gráfico grande. ${ended(e.x)}`,
      q: () => "¿Qué pasó con el gráfico grande?",
      ans: [["Se me olvidó", "Entonces falta un paso fijo antes de entrar."], ["Tenía prisa", "Mirarlo lleva diez segundos. Si no los hay, tampoco hay entrada."], ["No lo veo necesario", "Puede ser. Pero lo marcaste tú como fallo, así que algo te dice que sí."]],
      si: "Antes de entrar,", rules: [["miro el gráfico de 1 hora", "Mirar 1 hora"], ["digo hacia dónde va el gráfico grande", "Decir hacia dónde va"], ["dibujo la zona en el gráfico grande", "Dibujar la zona"]] }
  };
  const ruleTxt = (k, txt) => `${T[k].si} ${oneLine(txt, 140)}.`;

  /* ---------- los datos, igual que en la página «Mejorar» ---------- */
  const optOf = c => ({ now: c.now, tz: c.tz, gap: c.gap, tired: c.tired || [], planOf: c.planOf, facts: c.facts, strats: c.strats, inHours: t => { const p = c.planOf(t); return R.winsOf(p).length ? R.inPlanW(R.parts(Date.parse(t.open_time), c.tz).min, p) : null; } });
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
    if (alt(k)) { const K = B.filter(e => e.alt != null), up = K.filter(e => e.alt > 0).length; if (K.length >= 3 && up) out.push(`He mirado qué hizo el precio después en ${K.length} de ellas: en ${up} llegó a tu objetivo.`); }
    const won = M.F[k].exit ? null : f.trades.filter(t => +t.r > 0).length, n = f.trades.length;
    if (won == null) return out;
    if (n >= 3 && won && won < n && f.cost < 0) out.push(`De esas ${n}, ${won === 1 ? "1 salió" : won + " salieron"} bien. Por eso engaña: a veces funciona, pero en total suman ${rr(f.cost)}.`);
    else if (n >= 3 && !won) out.push(`De esas ${n}, ninguna acabó en ganancia.`);
    return out;
  }

  /* ---------- ¿se puede escribir ahora? Devuelve el motivo para callar, o null ---------- */
  function gate(c) {
    const cfg = Object.assign({}, CFG, c.cfg), log = (c.log || []).filter(x => x.kind !== "hola" || c.channel === "whatsapp"); // en Tickora presentarse no gasta el mensaje del día
    if (!cfg.on) return "sin permiso"; if (cfg.pausa > c.now) return "en pausa";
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
    const S = log.filter(x => x.kind !== "hola").sort((x, y) => y.ts - x.ts); let u = 0; while (u < S.length && !S[u].answered) u++;
    const wait = [0, 0, 3, 7][Math.min(u, 3)];
    if (wait && S[0] && c.now - S[0].ts < wait * DAY) return "no ha contestado a los últimos";
    return null;
  }

  /* ---------- presentarse ----------
     Cada profesor se presenta una sola vez. Al empezar, con hola(); si uno escribe sin haberse presentado, lo hace al principio de su mensaje */
  const areaOf = l => l.a || (l.k && M.F[l.k] ? M.F[l.k].a : null);
  const conoce = (a, c) => (c.log || []).some(l => areaOf(l) === a);
  function hola(a, c, primero) {
    const h = Z.HOLA[a], L = look(c), wa = c.channel === "whatsapp", l = L.a.list.filter(f => f.a === a && T[f.k] && !(wa && T[f.k].salud)), f = l.filter(x => x.st === "fallo").sort((x, y) => x.cost - y.cost)[0], sabe = l.some(x => x.n >= 5 && !M.F[x.k].dicho);
    const visto = c.complete === false || !L.a.ready ? `Todavía te estoy conociendo. Con ${L.a.min} operaciones cerradas podré decirte algo de verdad${c.complete === false ? "" : `, y llevas ${L.a.n}`}.`
      : f ? `Ya he mirado tus operaciones y sé por dónde empezar: ${Z.F[f.k].cuenta(f.bad, f.n, c.gap)}. Lo iremos trabajando.`
      : sabe ? `Ya he mirado ${L.a.n} operaciones tuyas y, en lo mío, no veo nada que se repita. Buena señal.` : "De lo mío todavía sé poco de ti. En cuanto tenga con qué, te lo digo.";
    const text = [`Hola, soy ${Z.NOMBRE[a]}, ${h.de} en Tickora. ${h.hago}`, visto, (primero ? "Somos cinco, cada uno con su tema. Los demás se presentarán cuando les toque.\n\n" : "") + Z.HOLA_FIN + (wa ? " Para que no te escriba más, basta con BAJA." : "")].join("\n\n");
    return { key: "hola:" + a, k: null, kind: "hola", a, profe: PROFES[a], nombre: Z.NOMBRE[a], tono: "cercano", text, buttons: [], ts: c.now };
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
  const alt = k => M.F[k].alt; // salida: el coste es lo que dejaste de ganar, no lo que suman
  const coste = f => alt(f.k) ? (f.known && f.cost < -.05 ? `He mirado con las velas ${f.known === f.bad ? "todas" : `${f.known} de esas`}: dejándolas hasta tu objetivo o tu stop, habrías sacado ${R.nf(-f.cost, 1)} R más.` : "")
    : f.k === "aguantas" ? `Solo por lo que pasó de lo aceptado has perdido ${R.nf(-f.cost, 1)} R de más.`
    : f.cost < -.05 ? `Esas operaciones te han costado ${R.nf(-f.cost, 1)} R` + (f.rest.r > .05 && f.rest.n > 1 ? `, y el resto suma ${rr(f.rest.r)}.` : ".") : "Hasta ahora no te ha costado dinero, y eso es lo peligroso: así se queda la costumbre.";
  /* el mensaje cuando algo se repite. Con cada nivel cambian el tono, lo que se cuenta y la pregunta */
  function charla(k, e, E, f, L, c, w) {
    const h = hcOf(e, c), v = trato(k, E, c), z = Z.F[k], t = T[k], N = v.nivel, suave = v.mejor || v.una; // si va a mejor no se le vuelve a sacar toda la cuenta
    const txt = ["Mira: ", "Y no es solo esta vez: ", ""][N] + (L.a.all ? "" : N === 2 ? "En estos tres meses, " : "en estos tres meses, ") + z.cuenta(f.bad, f.n, w ? w.gap || c.gap : c.gap) + "."; const cuenta = txt.charAt(0).toUpperCase() + txt.slice(1), regla = w && `Habíamos quedado en esto: «${ruleTxt(k, w.rule.txt)}»`;
    const desde = v.mejor ? `Desde que lo hablamos, lo has hecho bien ${v.n - v.bad} de ${v.n} veces.` : v.veces && v.bad > 1 ? `Desde la última vez que hablamos de esto ha pasado ${v.bad} veces, contando esta.` : v.una ? "Desde que lo hablamos es la primera vez que pasa, y eso también cuenta." : "";
    const ab = v.mejor ? Z.voz(k).mejor : turno(Z.voz(k).abre[N], c), o = left(k, c), fr = Z.FRENO[w ? "con" : "sin"];
    const lines = N === 0 ? [ab, t.hecho(e, h), regla || cuenta, t.q(e, h)]
      : N === 1 ? [ab, t.hecho(e, h), desde, regla, w || suave ? null : `${cuenta} ${coste(f)}`, t.q(e, h)]
      : N === 2 ? [ab, t.hecho(e, h), `${z.corto} ${cuenta} ${coste(f)}`, regla, Z.voz(k).verdad]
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
    const no = why => ({ msg: null, why }), bd = (k, kind, key, lines, btns, more) => build(k, kind, key, [conoce(M.F[k].a, c) ? null : `Hola, soy ${Z.NOMBRE[M.F[k].a]}, ${Z.HOLA[M.F[k].a].de} en Tickora. Aún no habíamos hablado.`].concat(lines), btns, more);
    const off = x => ((c.cfg || {}).aparte || {})[x] > c.now, nx = L.a.top.find(f => !off(f.k) && !(wa && T[f.k] && T[f.k].salud)), k = w ? w.k : nx && nx.k; if (!k && !L.a.ready) return no("faltan datos");
    if (w && off(k)) return no("ha pedido dejarlo por ahora"); if (!k || !T[k]) return no("nada que se repita"); const t = T[k]; if (wa && t.salud) return no("es de salud: solo dentro de Tickora");
    const give = m => seen.has(m.key) ? no("eso ya se lo ha dicho") : { msg: Object.assign(m, { ts: c.now }), why: null };
    if (ck && ck.st === "ok") return give(bd(k, "superada", `superada:${k}:${w.start}`, [`${Z.voz(k).ok} ${t.ok}.`, `Antes te pasaba ${w.base.bad} de ${w.base.n} veces. Desde que tienes tu regla, ${ck.bad} de ${ck.n}.`, `«${ruleTxt(k, w.rule.txt)}» Guárdala, porque a ti te funciona. Y el mérito es tuyo, no de la regla.`, "¿Lo damos por superado?"], ["Sí, superado", "Todavía no"], { facts: { bad: ck.bad, n: ck.n } }));
    if (ck && ck.st === "no") {
      const o = left(k, c).slice(0, 3), late = k === "prisa" ? M.lateHour(ck.bads, ck.goods, c.tz) : null;
      return give(bd(k, "cambio", `cambio:${k}:${w.start}`, [Z.voz(k).no[Math.min(1, (w.tries || []).length)], `Con «${ruleTxt(k, w.rule.txt)}» te ha pasado ${ck.bad} de ${ck.n} veces. Antes, ${w.base.bad} de ${w.base.n}.`, late != null && { opt: 1, t: `Casi todas fueron a partir de las ${late}:00.` }, o.length ? "¿Cuál te ves cumpliendo un mal día?" : "Ya has probado todas las mías. Escribe la tuya en Tickora, en Mejorar: nadie te conoce mejor."], o.map(r => r[1]), { facts: { bad: ck.bad, n: ck.n } }));
    }
    if (ck) {
      const e = recentEv(ck.bads, c);
      if (e) { const m = charla(k, e, L.a.by[k].events, L.a.by[k], L, c, w); m.lines.splice(-1, 0, `Desde que tienes tu regla la has cumplido ${ck.good} de ${ck.n} veces.`); return give(bd(k, "tropiezo", `tropiezo:${k}:${tradeIds(e).join("+")}`, m.lines, m.btns, Object.assign(m.more, { facts: { bad: ck.bad, n: ck.n } }))); }
      /* cuando lo hace bien: la primera vez y a mitad de camino, no cada día */
      const g = recentEv(ck.goods, c), done = ck.seg ? ck.run : ck.good, half = Math.ceil((ck.seg ? ck.need : ck.pass) / 2);
      if (g && ((!ck.seg && ck.n === 1) || done === half) && ck.dots[ck.dots.length - 1]) return give(bd(k, "bien", `bien:${k}:${w.start}:${done}`, [turno(Z.voz(k).bien, c), `Tu regla era: «${ruleTxt(k, w.rule.txt)}»`, ck.n === 1 ? `${whenDay(g.at, c)} tocaba cumplirla por primera vez, y la cumpliste.` : ck.seg ? `Llevas ${ck.run} ${t.oc} seguidas haciéndolo bien. Con ${ck.need}, lo damos por superado.` : `La has cumplido ${ck.good} de ${ck.n} veces. Con ${ck.pass} de ${ck.need}, lo damos por superado.`], [], { facts: { bad: ck.bad, n: ck.n } }));
      return no("nada nuevo");
    }
    const f = L.a.by[k]; if (!L.a.ready) return no("faltan datos"); if (f.st !== "fallo") return no("nada que se repita");
    const e = recentEv(f.events.filter(x => x.bad), c); if (!e) return no("nada nuevo");
    const m = charla(k, e, f.events, f, L, c, null);
    return give(bd(k, "fallo", `fallo:${k}:${tradeIds(e).join("+")}`, m.lines, m.btns, m.more));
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
    if (/\b(como|que tal) (voy|lo llevo|lo estoy haciendo)\b|\bmi progreso\b/.test(s)) return { t: "pregunta", q: "voy" };
    if (/\b(que|cual) (es )?(mi|tengo de) regla\b|^mi regla$/.test(s)) return { t: "pregunta", q: "regla" };
    if (/\b(que|en que|donde) (mejoro|puedo mejorar|debo mejorar|tengo que mejorar|fallo|estoy fallando|hago mal)\b|\bpor donde empiezo\b|^ayudame$|\bcomo mejoro\b/.test(s)) return { t: "pregunta", q: "mejoro" };
    if (/\b(compro|vendo|compraria|venderias?|comprarias?|entro (ya|ahora|en|largo|corto)|me pongo (largo|corto)|que (compro|vendo|opero|par|accion)|senal(es)?|subira|bajara|va a (subir|bajar)|donde (pongo|entro)|objetivo de precio|recomiendas)\b/.test(s)) return { t: "consejo" };
    if (/\b(eres|sois|hablo con) (un |una )?(bot|robot|maquina|ia|persona real|real)\b/.test(s)) return { t: "bot" };
    const p = Z.PISTAS.find(([re, b]) => re.test(s) && (buttons || []).some(x => b.test(flat(x)))); if (p) return { t: "boton", i: buttons.findIndex(x => p[1].test(flat(x))) };
    const id = idea(s); if (id) return { t: "idea", id };
    if (/^(muchas )?gracias\b|^(ok|vale|perfecto|genial|hola|buen[oa]s|hey|ey|(ja|je)+)\b/.test(s)) return { t: "saludo" };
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

  /* en la app se contesta desde la propia app: aquí no hay equipo al otro lado ni palabras clave que aprender */
  const FIJAS_APP = {
    baja: "Hecho. No te escribiremos más. Si un día quieres que volvamos, se activa aquí mismo.",
    persona: "Aquí dentro solo estamos nosotros, que somos un programa. Todavía no puedo pasarte con una persona, y prefiero decírtelo a hacerte esperar.",
    bot: "Soy un programa de Tickora. Leo tus operaciones y te hablo de lo que se repite.",
    otra: "Ahí no llego: solo sé de tus operaciones. Prueba con cómo vas, qué mejorar, cómo fue tu semana o a qué hora te va mejor."
  };

  /* ---------- lo que se le puede preguntar en cualquier momento ---------- */
  const PREGUNTAS = ["¿Cómo voy?", "¿Qué mejoro?", "¿Cuál es mi regla?"];
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  function contesta(q, a, c) {
    const L = look(c), w = L.w, ck = L.ck, wa = c.channel === "whatsapp", mia = w && M.F[w.k].a === a, otro = w && !mia ? `${Z.NOMBRE[M.F[w.k].a]} (${PROFES[M.F[w.k].a]})` : "";
    const l = L.a.list.filter(f => f.a === a && T[f.k] && !(wa && T[f.k].salud)), cu = f => Z.F[f.k].cuenta(f.bad, f.n, w && w.k === f.k ? w.gap || c.gap : c.gap), tres = L.a.all ? "" : " de los últimos tres meses";
    if (c.complete === false) return { text: "Ahora mismo no tengo todas tus operaciones cargadas, y prefiero no decirte un número a medias. Pregúntame dentro de un rato." };
    if (q === "regla") {
      if (mia && w.rule) return { text: `«${ruleTxt(w.k, w.rule.txt)}»\n\n${!ck.n ? "Todavía no te ha tocado cumplirla. En cuanto pase, empiezo a contar." : `La has cumplido ${ck.good} de ${ck.n} ${ck.n === 1 ? "vez" : "veces"}. ${ck.st !== "en" ? "Tengo algo que decirte sobre ella: te escribo pronto." : ck.seg ? `Llevas ${ck.run} seguidas; con ${ck.need} lo damos por superado.` : `Con ${ck.pass} de ${ck.need}, lo damos por superado.`}`}` };
      if (w && w.rule) return { text: `Ahora trabajas una de ${otro}: «${ruleTxt(w.k, w.rule.txt)}» Una cosa cada vez, así que yo espero mi turno.` };
      return { text: "Todavía no tienes ninguna regla puesta. Pregúntame qué mejorar y elegimos una." };
    }
    if (!L.a.ready) return { text: `Todavía es pronto. Llevas ${L.a.n} de las ${L.a.min} operaciones que necesito para decirte algo que valga la pena.` };
    if (q === "voy") {
      const S = l.filter(f => f.n >= 5 && !(M.F[f.k].dicho && !f.bad)), mal = S.filter(f => f.st === "fallo").sort((x, y) => x.cost - y.cost), bien = S.filter(f => f.st === "bien" || f.st === "ojo");
      if (!S.length) return { text: "De lo mío todavía no tengo bastantes datos tuyos. No me lo voy a inventar." };
      return { text: [mal.length ? `Esto es lo que se te repite, con tus operaciones${tres}:\n${mal.slice(0, 3).map(f => "· " + cap(cu(f)) + ".").join("\n")}` : `En lo mío vas bien: no veo nada que se te repita y te cueste${tres ? " en los últimos tres meses" : ""}.`,
        bien.length && mal.length ? `Y lo que llevas bien:\n${bien.slice(0, 3).map(f => `· ${cap(BIENDE[f.k])}${f.bad ? ` (${f.n - f.bad} de ${f.n})` : ""}.`).join("\n")}` : "", mia && ck && ck.n ? `Con tu regla llevas ${ck.good} de ${ck.n}.` : ""].filter(Boolean).join("\n\n") };
    }
    if (mia && w.rule) return { text: `Seguimos con lo mismo hasta que salga solo: «${ruleTxt(w.k, w.rule.txt)}»\n\n${Z.F[w.k].corto} Cuando lo superes, vamos a por lo siguiente.` };
    const off = x => ((c.cfg || {}).aparte || {})[x] > c.now, f = mia ? L.a.by[w.k] : l.filter(x => x.st === "fallo" && !off(x.k)).sort((x, y) => x.cost - y.cost)[0];
    if (!f && l.some(x => x.st === "fallo")) return { text: "De lo que se te repite en lo mío, me pediste dejarlo por ahora, y lo respeto. Si quieres retomarlo ya, lo tienes en Mejorar." };
    if (!f || !f.bad) return { text: "En lo mío, ahora mismo, nada: no veo ningún fallo que se te repita. No te voy a inventar uno." };
    const base = `${cap(cu(f))}. ${coste(f)}\n\n${Z.F[f.k].por}`.replace(/ \n/g, "\n");
    if (w && !mia) return { text: `${base}\n\nPero ahora estás con ${otro}, y es mejor una cosa cada vez. Cuando la superes, vamos con esta.` };
    const o = left(f.k, c).slice(0, 3); return o.length ? { text: `${base}\n\n¿Le ponemos una regla? Elige la que cumplirías incluso un mal día.`, buttons: o.map(r => r[1]), k: f.k } : { text: `${base}\n\nYa has probado todas mis reglas para esto. Escribe la tuya en Tickora, en Mejorar.` };
  }
  /* ---------- lo que entiende escrito de cualquier manera ----------
     idea(texto) → qué quiere, o null. charlar() contesta con sus datos; si no hay bastantes, lo dice. Nada de consejos de compra o venta */
  const IDEAS = [
    ["quien", /\b(quien eres|quienes sois|como te llamas|que haces|que sabes( hacer)?|que puedo preguntar(te)?|para que sirves|en que me ayudas|que me puedes decir)\b/],
    ["luego", /\b(ahora no( puedo)?|luego|mas tarde|en otro momento|estoy (ocupad|trabajand|operand)\w*)\b/],
    ["pesado", /\b(pesad[oa]|no me ayudas|no sirves|no me entiendes|no me sirve|siempre (dices )?lo mismo|que rollo)\b/],
    ["otraregla", /\b(cambi\w+|quitar|otra) (de |la |mi )*regla\b/],
    ["nopuedo", /\b(no (puedo|consigo|logro|se) (cumplir\w*|evitar\w*|parar|dejar\w*|controlar\w*|esperar)|siempre (me pasa|caigo|fallo)|otra vez igual|me cuesta (mucho )?(parar|cumplir\w*|esperar))\b/],
    ["mal", /\b(he perdido (mucho|todo|bastante)|he quemado|quemado la cuenta|estoy (fatal|mal|triste|hundid\w|harto|harta|enfadad\w|frustrad\w|agobiad\w|desanimad\w|nervios\w|cansad\w)|lo dejo todo|no valgo|soy un desastre|que desastre|que rabia|me siento (fatal|mal))\b/],
    ["contento", /\b(he ganado|estoy (content\w|feliz|motivad\w)|dia redondo|lo he (hecho bien|conseguido|cumplido)|he cumplido)\b/],
    ["mejorop", /\b(mejor|peor) (operacion|trade|entrada)\b/],
    ["cuantas", /\bcuant[ao]s (operaciones|trades|entradas)( llevo| he hecho| tengo)?( en total)?$/],
    ["consejo", /\b(dame (un )?consejos?|que (hago|tengo que hacer|debo hacer|deberia hacer|me aconsejas)|quiero (mejorar|ser rentable|ganar)|como (puedo )?(gano|ganar|ser rentable|mejorar))\b/],
    ["bien", /\b(voy|lo hago|lo estoy haciendo) (bien|mal)\b/],
    ["periodo", /\bcuant\w+\b.*\b(hoy|ayer|semana|mes)\b|\b(hoy|ayer|semana|mes)\b.*\?|^(que tal |como )?(fue |ha ido |va |me ha ido )?(hoy|ayer|(mi|la|esta) semana|(mi|el|este) mes)$|\b(como|que tal) (fue|ha ido|me fue|me ha ido|va|estuvo)\b|\bresumen\b/],
    ["cuando", /\b(a )?que (hora|horas|dia|dias)\b|\b(mejor|peor) (hora|dia|momento)\b|\bcuando (opero|me va|rindo|fallo)\b/],
    ["mercado", /\b(que|cual|en que) (es mi )?(mejor |peor )?(mercado|par|activo|simbolo|indice)s?\b/],
    ["plan", /\b(cual es |recuerdame |dime )?(mi|el) (plan|horario|maximo|limite|riesgo)\b/],
    ["cuales", /\b(cuales|ensename\w*|que operaciones|ver(las)?|ejemplos?|cuando fue)\b/],
    ["coste", /\b(cuanto (me )?(cuesta|ha costado|he perdido|pierdo)|me cuesta (esto|dinero))\b/],
    ["porque", /^(y )?(por que|porque)\b|\bpor que (me )?(dices|importa|pasa|es malo)\b|\bexplica\w*\b|\bcuentame mas\b|\bno (lo |te )?entiendo\b|\bmas (claro|sencillo|facil|despacio)\b/],
    ["risa", /^(ja|je|ji){2,}j?$|^(lol|xd+)$/]
  ];
  const palabra = s => { const q = s.match(/(?:que (?:es|son|significa)|definicion de) (?:el |la |los |las |un |una )?(.+?)\??$/); if (!q) return null; const p = Z.PALABRAS.find(p => p[0].test(q[1].trim())); return p ? p[1] : null; };
  const idea = q => { const s = q.replace(/\?/g, "").trim() + (/\?/.test(q) ? "?" : ""), b = s.replace("?", ""); if (palabra(s)) return "palabra"; const i = IDEAS.find(i => i[1].test(s) || i[1].test(b)); if (i) return i[0]; if (/\b(rapido|prisa|tarde|impuls\w+|seguidas)\b/.test(s)) return "tema"; return /\?/.test(s) || /^(ayuda|como|quiero|necesito)/.test(s) || s.split(" ").length <= 4 ? (Z.TEMAS.some(t => t[1].test(s)) ? "tema" : null) : null; };
  /* palabras → de qué fallos se habla */
  const SOBRE = [[/\bstop\b/, ["sinstop", "mueves"]], [/\b(lot\w+|tamano|riesgo|arriesg\w+)\b/, ["pasas", "subes"]], [/\b(objetivos?|ganadoras|take profit)\b/, ["cortas"]], [/\b(aguant\w+|perdedoras)\b/, ["aguantas", "miedo"]], [/\b(cerrar(la|las)?|cierro|salir|salidas?)\b/, ["cortas", "miedo", "aguantas"]], [/\bconfirmacion\b/, ["noconf"]], [/\bestrategias?\b/, ["sinestr"]], [/\b(persig\w+|tarde)\b/, ["persigues"]], [/\bgrafico (grande|de 1 hora)\b/, ["htf"]], [/\b(tendencia|contracorriente)\b/, ["contra", "htf"]], [/\bsenal\b/, ["fakesig"]], [/\b(prisa|paciencia|rapido|impuls\w+|esperar)\b/, ["prisa"]], [/\b(parar|maximo|seguidas)\b/, ["demas", "limite"]], [/\bhorario\b/, ["horario"]], [/\bcansad\w+\b/, ["cansado"]]];
  function sobre(K, a, c) {
    const L = look(c), f = K.map(k => L.a.by[k]).filter(f => f && !(c.channel === "whatsapp" && T[f.k].salud)).sort((x, y) => (y.st === "fallo") - (x.st === "fallo") || y.bad - x.bad)[0]; if (!f || !L.a.ready || f.n < 5) return { text: `${Z.F[K[0]].corto}\n\nDe ti todavía no tengo bastantes datos sobre esto. Cuando los tenga, te lo digo con números.` };
    if (!f.bad) return { text: `En eso vas bien: ${BIENDE[f.k]} siempre, ${f.n} de ${f.n}.\n\n${Z.F[f.k].corto}` };
    const w = L.w, o = left(f.k, c).slice(0, 3), t = `${cap(Z.F[f.k].cuenta(f.bad, f.n, c.gap))}. ${f.st === "fallo" ? coste(f) : ""}`.trim() + `\n\n${Z.F[f.k].por}`;
    return f.st !== "fallo" ? { text: `${t}\n\n${f.st === "gratis" ? "Pero a ti no te sale peor, así que no lo trato como un fallo." : f.st === "mirando" ? "Me falta ver las velas de más operaciones para decirte si te cuesta." : "De momento pasa poco. Lo tengo vigilado."}` } : w && w.k !== f.k ? { text: `${t}\n\nPero ahora estás con otra cosa, y es mejor una cada vez.` } : o.length ? { text: `${t}\n\n${w && w.rule ? "¿Quieres cambiar de regla?" : "¿Le ponemos una regla?"} Elige la que cumplirías incluso un mal día.`, buttons: o.map(r => r[1]), k: f.k } : { text: t };
  }
  const GRUPO = { cuando: c => t => { const h = M.hourOf(Date.parse(t.open_time), c.tz); return `entre las ${String(h).padStart(2, "0")}:00 y las ${String((h + 1) % 24).padStart(2, "0")}:00`; }, dia: c => t => "los " + DIAS[R.parts(Date.parse(t.open_time), c.tz).wd].replace(/([oa])$/, "$1s"), mercado: () => t => "en " + sym(t) };
  function charlar(id, s, m, c) {
    const a = m.a || M.F[m.k].a, yo = Z.NOMBRE[a], wa = c.channel === "whatsapp";
    if (id === "palabra") return { text: palabra(s) };
    if (id === "quien") return { text: `Soy ${yo}, un programa de Tickora, y me ocupo de ${PROFES[a]}.\n\nPuedes preguntarme cómo voy, qué mejorar o cuál es mi regla. También cómo fue tu semana, a qué hora te va mejor, en qué mercado, o qué significa una palabra.`.replace("cómo voy", "cómo vas").replace("mi regla", "tu regla") };
    if (id === "risa") return { text: "Me alegra que te lo tomes con humor. Sigo aquí para lo que quieras mirar." };
    if (id === "luego") return { text: "Sin prisa. Lo dejo aquí y me contestas cuando puedas." };
    if (id === "pesado") return { text: `Tienes razón en decírmelo. Solo sé hablar de lo que veo en tus operaciones, y a veces me quedo corto.\n\n${wa ? "Si no te sirve, escribe BAJA y no insisto." : "Si algo no te sirve, dímelo así, y si prefieres que no te escriba, está en Ajustes."}`.replace("me quedo corto", yo === "Vera" || yo === "Nora" ? "me quedo corta" : "me quedo corto") };
    if (id === "consejo") return contesta("mejoro", a, c);
    if (id === "bien") return contesta("voy", a, c);
    if (id === "tema") { const K = (SOBRE.find(x => x[0].test(s)) || [0, []])[1], ka = K.length && M.F[K[0]].a; if (ka === a) return sobre(K, a, c); if (ka) return { text: `De eso sabe más ${Z.NOMBRE[ka]}, que lleva ${PROFES[ka]}. Pregúntaselo en su chat.`, ir: ka };
      const L = Z.TEMAS.filter(t => t[1].test(s)).map(t => t[0]); if (L.includes(a)) return contesta("mejoro", a, c); return { text: `De eso sabe más ${Z.NOMBRE[L[0]]}, que lleva ${PROFES[L[0]]}. Pregúntaselo en su chat.`, ir: L[0] }; }
    if (c.complete === false) return { text: "Ahora mismo no tengo todas tus operaciones cargadas, y prefiero no decirte un número a medias. Pregúntame dentro de un rato." };
    const L = look(c), w = L.w, C = c.trades.filter(t => t.status === "closed" && t.r != null), hoy = R.parts(c.now, c.tz).day, dk = t => R.parts(Date.parse(t.open_time), c.tz).day;
    const planBien = T => { const by = new Map(), k = t => (t.account || "") + "|" + dk(t); C.forEach(t => { if (!by.has(k(t))) by.set(k(t), []); by.get(k(t)).push(t); }); return T.filter(t => R.checkTrade(t, c.planOf(t), by.get(k(t)), c.tz).good).length; };
    if (id === "mal") return { text: `Lo siento. Un día así pesa, y no hay que arreglarlo ahora.\n\nCierra el gráfico un rato. Lo que ha pasado no se recupera hoy, y con esa sensación es cuando más caro sale intentarlo.\n\nCuando estés mejor, lo miramos juntos. Y si lo que pesa va más allá del trading, háblalo con alguien de confianza.` };
    if (id === "contento") { const T = C.filter(t => dk(t) === hoy), g = planBien(T); return { text: T.length ? `Me alegro. Y lo que más me gusta mirar no es cuánto: ${g === T.length ? `hoy ${T.length === 1 ? "tu operación cumplía" : `tus ${T.length} operaciones cumplían`} tu plan. Eso es lo que se puede repetir.` : g ? `hoy ${g} de tus ${T.length} operaciones cumplían tu plan. Esas son las que se pueden repetir.` : "hoy ninguna cumplía tu plan. Disfrútalo, pero no te fíes de ese camino."}` : "Me alegro mucho. Quédate con qué hiciste para llegar ahí, que eso es lo que se repite." }; }
    if (id === "cuantas") return { text: C.length ? `Llevas ${pl(C.length, "operación cerrada", "operaciones cerradas")} en Tickora. En los últimos 30 días, ${C.filter(t => c.now - Date.parse(t.open_time) < 30 * DAY).length}.` : "Todavía no tienes ninguna operación cerrada en Tickora." };
    if (id === "mejorop") { const T = C.filter(t => c.now - Date.parse(t.open_time) < 90 * DAY).sort((x, y) => /peor/.test(s) ? x.r - y.r : y.r - x.r), t = T[0]; if (!t) return { text: "No tienes operaciones cerradas en los últimos tres meses." }; return { text: `En los últimos tres meses, ${sym(t)}, con ${rr(+t.r)}. ${planBien([t]) ? "Cumplía tu plan." : "Y no cumplía tu plan."}\n\n${/peor/.test(s) ? "Ábrela sin buscar culpables: ¿qué verías si fuera de otra persona?" : "Lo que vale de ella no es el resultado, es lo que hiciste antes de entrar."}`, ops: [t.id] }; }
    if (id === "otraregla") { if (!w || !w.rule) return contesta("mejoro", a, c); if (M.F[w.k].a !== a) return contesta("regla", a, c); const o = left(w.k, c).slice(0, 3); return o.length ? { text: "Vale. ¿Con cuál te ves de verdad?", buttons: o.map(r => r[1]), k: w.k } : { text: "Las mías ya las has probado. Escribe la tuya en Mejorar." }; }
    if (id === "nopuedo") { const k = w && w.rule && M.F[w.k].a === a ? w.k : null, o = k ? left(k, c).slice(0, 3) : []; return o.length ? { text: "Entonces no es falta de ganas: esa regla te pide demasiado en el peor momento.\n\nElige otra más fácil. Mejor una pequeña que cumplas siempre.", buttons: o.map(r => r[1]), k } : k ? { text: "Entonces hace falta una regla más fácil, y las mías ya las has probado. Escribe la tuya en Mejorar, lo más pequeña posible." } : contesta("mejoro", a, c); }
    if (id === "plan") { const p = c.planOf({ account: null }); return { text: `Esto es lo que decidiste con calma:\n· Riesgo por operación: ${pc(p.riskPct)}.${p.maxTrades ? `\n· Máximo al día: ${pl(+p.maxTrades, "operación", "operaciones")}.` : ""}${p.dayLimitR ? `\n· Parar al perder ${R.nf(p.dayLimitR, 1)} R en el día.` : ""}${R.winsOf(p).length ? `\n· Horario: ${R.winsLbl(p)}.` : ""}\n\nSi alguna de tus cuentas tiene normas propias, allí mandan esas. Se cambia en Plan.` }; }
    if (id === "periodo") {
      const q = /ayer/.test(s) ? ["Ayer", t => dk(t) === R.parts(c.now - DAY, c.tz).day] : /mes/.test(s) ? ["En los últimos 30 días", t => c.now - Date.parse(t.open_time) < 30 * DAY] : /semana|resumen/.test(s) ? ["En los últimos 7 días", t => c.now - Date.parse(t.open_time) < 7 * DAY] : ["Hoy", t => dk(t) === hoy], T = C.filter(q[1]);
      if (!T.length) return { text: `${q[0]} no tienes operaciones cerradas. No operar también es una decisión.` };
      const g = planBien(T), ids = new Set(T.map(t => t.id)), mal = L.a.list.filter(f => f.a === a && !(wa && T[f.k].salud)).map(f => ({ f, E: f.events.filter(e => (e.x && ids.has(e.x.t.id)) || (e.bads || []).some(b => ids.has(b.t.id))) })).map(o => ({ k: o.f.k, n: o.E.length, b: o.E.filter(e => e.bad).length })).filter(o => o.b && o.n > 1).sort((x, y) => y.b - x.b)[0];
      return { text: `${q[0]} has cerrado ${pl(T.length, "operación", "operaciones")}, y ${T.length === 1 ? "acabó en" : "suman"} ${rr(T.reduce((n, t) => n + +t.r, 0))}.\n\n${T.length === 1 ? (g ? "Cumplía tu plan, y eso pesa más que el resultado." : "No cumplía tu plan, y eso pesa más que el resultado.") : `${g} de ${T.length} cumplían tu plan. Ese número pesa más que el otro.`}${mal ? `\n\nEn lo mío: ${Z.F[mal.k].cuenta(mal.b, mal.n, c.gap)}.` : ""}` };
    }
    if (id === "cuando" || id === "mercado") {
      const g = new Map(), key = GRUPO[id === "mercado" ? "mercado" : /\bdias?\b/.test(s) ? "dia" : "cuando"](c), V = C.filter(t => c.now - Date.parse(t.open_time) < 90 * DAY); V.forEach(t => { const k = key(t), x = g.get(k) || { k, n: 0, r: 0 }; x.n++; x.r += +t.r; g.set(k, x); });
      const G5 = [...g.values()].filter(x => x.n >= 5).sort((x, y) => y.r / y.n - x.r / x.n); if (G5.length < 2) return { text: "Para compararlo necesito al menos 5 operaciones en dos sitios distintos, y todavía no las tengo. No me lo voy a inventar." };
      const A = G5[0], B = G5[G5.length - 1], d = x => `${x.k}: ${x.n} operaciones, ${rr(x.r)} en total`; return { text: `En los últimos tres meses, donde mejor te ha ido es ${d(A)}.\n\nDonde peor, ${d(B)}.\n\nEs lo que ya ha pasado, no una promesa. Sirve para decidir dónde poner más cuidado, no para operar más.` };
    }
    /* de lo que se está hablando; si no, lo primero de lo suyo */
    const k = m.k || (L.a.list.filter(f => f.a === a && f.st === "fallo" && !(wa && T[f.k].salud)).sort((x, y) => x.cost - y.cost)[0] || {}).k, f = k && L.a.by[k]; if (!f || !f.bad) return { text: "En lo mío no tengo nada malo que enseñarte. Y no me lo voy a inventar." };
    if (id === "coste") return { text: `${cap(Z.F[k].cuenta(f.bad, f.n, w && w.k === k ? w.gap || c.gap : c.gap))}.\n\n${coste(f) || "Todavía no he podido mirar las velas de bastantes para decirte cuánto."}` };
    if (id === "porque") return { text: `${Z.F[k].por}\n\n${Z.F[k].corto}` };
    const U = f.trades.slice().sort((x, y) => Date.parse(y.open_time) - Date.parse(x.open_time)).slice(0, 3); return { text: `${U.length === 1 ? "Es esta" : "Estas son las últimas"}. Míralas con calma, como si fueran de otra persona.`.replace("Míralas", U.length === 1 ? "Mírala" : "Míralas").replace("fueran", U.length === 1 ? "fuera" : "fueran"), ops: U.map(t => t.id) };
  }
  /* preguntas a mano de cada uno: las tres de siempre y una de lo suyo */
  const preguntas = a => PREGUNTAS.concat([{ mente: "¿Cómo fue mi semana?", riesgo: "¿Cuál es mi plan?", entrada: "¿Qué mercado me va mejor?", salida: "¿Cuánto me cuesta?", analisis: "¿A qué hora me va mejor?" }[a]]);
  const BIENDE = { prisa: "esperas después de perder", demas: "respetas tu máximo", limite: "paras en tu límite", cansado: "bajas el ritmo los días malos", horario: "operas en tu horario", pasas: "arriesgas lo tuyo", subes: "no subes el tamaño tras perder", sinstop: "entras con stop", mueves: "dejas el stop en su sitio", cortas: "dejas correr las ganadoras", miedo: "dejas trabajar a tu stop", aguantas: "cortas donde toca", persigues: "no persigues el precio", sinestr: "entras con tu estrategia", contra: "vas a favor del movimiento", noconf: "esperas la confirmación", news: "respetas las noticias", fakesig: "distingues tus señales", htf: "miras el gráfico grande" };

  /* Una respuesta. conv: { msg, step } (step: "porque" → "regla" → "otra" → "fin"). Devuelve lo que contesta, cómo queda la
     conversación y, si toca, la acción que tendrá que hacer quien lo llame (aquí no se guarda nada). */
  function reply(conv, txt, c) {
    const m = conv && conv.msg, step = (conv && conv.step) || (m && (m.nivel === 3 && FALTA(m) ? "freno" : 0)) || (m && { fallo: "porque", tropiezo: "porque", cambio: "otra", superada: "superada" }[m.kind]) || "fin", btns = (conv && conv.buttons) || (step === "fin" ? [] : (m && m.buttons) || []);
    let x = classify(txt, btns); const out = (text, buttons, st, action, more) => Object.assign({ text, buttons: buttons || [], conv: { msg: m, step: st, buttons: buttons || [] }, action: action || null, t: x.t }, more);
    const app = c.channel === "whatsapp" ? {} : FIJAS_APP;
    if (x.t === "baja") return out(app.baja || FIJAS.baja, [], "fin", { do: "baja" });
    if (x.t === "ayuda") return out(FIJAS.ayuda, [], "fin", { do: "silencio" }); // no se sigue hablando de trading
    if (x.t === "persona") return app.persona ? out(app.persona, btns, step) : out(FIJAS.persona, [], "fin", { do: "persona" });
    /* si le han preguntado qué pasó y lo cuenta con sus palabras, vale: no hace falta que encaje con un botón */
    if (step === "porque" && (x.t === "otra" || (x.t === "idea" && !/^(quien|luego|cuales|porque|palabra)/.test(x.id))) && flat(txt).split(" ").length >= 3 && !/\?/.test(txt)) x = { t: "boton", i: 0, libre: true };
    if (x.t === "idea") { const r = charlar(x.id, flat(txt), m, c); return r.k ? Object.assign(out(r.text, r.buttons, "otra"), { conv: { msg: { k: r.k, a: m.a, kind: "pregunta", nivel: 0 }, step: "otra", buttons: r.buttons } }) : out(r.text, btns, step, null, { ops: r.ops, ir: r.ir }); }
    if (x.t === "saludo" && c.channel !== "whatsapp") return out(/gracias/.test(flat(txt)) ? "A ti. Seguimos." : Z.VOZ[m.a || M.F[m.k].a].saludo, btns, step);
    if (x.t === "pregunta") { const r = contesta(x.q, m.a, c); return r.k ? Object.assign(out(r.text, r.buttons, "otra"), { conv: { msg: { k: r.k, a: m.a, kind: "pregunta", nivel: 0 }, step: "otra", buttons: r.buttons } }) : out(r.text, btns, step); }
    if (x.t !== "boton") return out(app[x.t] || FIJAS[x.t], btns, step);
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
      const a = x.libre ? [null, `Te leo. Me quedo con lo que me cuentas, con tus palabras.`] : t.ans[x.i].slice(), prev = (c.log || []).filter(l => l.k === k && a[0] && l.answer === a[0] && l.key !== m.key).length, again = prev >= 2 ? ` Es la ${prev + 1}.ª vez que me lo dices, así que la clave está justo ahí.` : "";
      const N = m.nivel || 0; a[1] = a[1].replace("Gracias por decirlo tal cual.", Z.voz(k).gracias); if (!N) a[1] += "\n\n" + Z.F[k].por; 
      const C = f && f.bad ? clues(k, L, c) : [], cl = C.length ? C[(x.i + N) % C.length] : "", cola = f && N < 2 && f.rest.n + f.trades.length < 100 ? " Son pocas todavía: tómalo como una pista." : "";
      if (m.kind === "tropiezo") return out([a[1] + again, cl && cl + cola, `Tu regla sigue siendo: «${ruleTxt(k, L.w && L.w.k === k && L.w.rule ? L.w.rule.txt : t.rules[0][0])}» La próxima es otra oportunidad de cumplirla.`].filter(Boolean).join("\n\n"), [], "fin", null, { answer: a[0] || "con sus palabras" });
      const r = left(k, c)[0]; if (!r) return out([a[1] + again, cl && cl + cola, "Ya has probado todas mis reglas para esto. Escribe la tuya en Tickora, en Mejorar."].filter(Boolean).join("\n\n"), [], "fin", null, { answer: a[0] || "con sus palabras" });
      return out([a[1] + again, cl && cl + cola, `${N >= 2 ? "Vamos a ponerle una regla. Tú la sigues y yo llevo la cuenta." : Z.voz(k).propone}\n\n${ruleTxt(k, r[0])}`].filter(Boolean).join("\n\n"), left(k, c).length > 1 ? ["La pruebo", "Prefiero otra"] : ["La pruebo"], "regla", null, { answer: a[0] || "con sus palabras" });
    }
    const o = left(k, c);
    if (step === "regla") { if (!o.length) return out("Tus reglas han cambiado mientras hablábamos. Míralas en Tickora, en Mejorar.", [], "fin"); return x.i === 0 ? regla(o[0]) : out("Elige la que veas más fácil de cumplir.", o.slice(1, 4).map(r => r[1]), "otra"); }
    const r = t.rules.find(z => z[1] === btns[x.i]); return r ? regla(r) : out(FIJAS.otra, btns, step);
  }

  G.TkProfes = { T, CFG, PROFES, MAX, decide, still, reply, classify, look, clues, gate, trato, hola, conoce, preguntas, PREGUNTAS, FIJAS, FIJAS_APP };
})(typeof globalThis !== "undefined" ? globalThis : this);
