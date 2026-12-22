// Tests del cerebro de los profesores. Se ejecutan con: node --test tests/*.test.js
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), { execFileSync } = require("node:child_process");
require("../mejorar-motor.js"); require("../reglas.js"); require("../profesores-voz.js"); require("../profesores-motor.js");
const { trader, conDiario, DAY, MIN } = require("./profes-datos.js"), P = globalThis.TkProfes, M = globalThis.TkMejorar;
const TZ = "Europe/Madrid", NOW = Date.parse("2026-12-17T17:30:00Z"), ON = { on: true }; // jueves, 18:30 en Madrid
const PLAN = { riskPct: .5, maxTrades: 3, dayLimitR: 2, start: "15:30", end: "17:30" };
let seq = 0;
/* d: día de diciembre · hora de Madrid */
const tr = (d, hhmm, mins, r, o) => { const a = Date.parse(`2026-12-${String(d).padStart(2, "0")}T${hhmm}:00+01:00`); return Object.assign({ id: "t" + (++seq), user_id: "u", account: "1", symbol: "MNQ", side: "buy", volume: .5, sl: 1.09, open_price: 1.1, sl_moved: false, risk_pct: .5, status: "closed", r, open_time: new Date(a).toISOString(), close_time: new Date(a + mins * MIN).toISOString() }, o); };
const ctx = (trades, o) => Object.assign({ user: "u", trades, complete: true, now: NOW, tz: TZ, planOf: () => PLAN, accts: [], tired: [], gap: 10, mejorar: {}, channel: "whatsapp", cfg: ON, log: [] }, o);
/* 8 días: pierde y vuelve a entrar a los 4 minutos; más tarde, una buena. El último día es hoy */
const prisa = (last = 17) => { const T = []; for (let d = last - 7; d <= last; d++) T.push(tr(d, "15:30", 10, -1), tr(d, "15:44", 5, -1), tr(d, "16:30", 5, 1.5)); return T; };
const W = o => ({ cur: Object.assign({ k: "prisa", acct: "", gap: 10, base: { n: 14, bad: 9 }, rule: { txt: "me levanto 10 minutos", min: 10 }, start: Date.parse("2026-12-01T00:00:00Z") }, o) });

test("cuenta lo de hoy con sus horas y los mismos números que «Mejorar»", () => {
  const T = prisa(), { msg } = P.decide(ctx(T)), f = M.analyze(T, { now: NOW, tz: TZ, planOf: () => PLAN }).by.prisa;
  assert.equal(msg.k, "prisa"); assert.equal(msg.profe, "Mente"); assert.equal(f.bad, 8); assert.equal(f.n, 16);
  assert.match(msg.text, /Hoy perdiste 1 R en MNQ a las 15:40, y a las 15:44 ya estabas dentro otra vez\. Acabó en −1 R\./);
  assert.match(msg.text, /de las 16 veces que has perdido, en 8 volviste a entrar en menos de 10 minutos\./); assert.equal(msg.nombre, "Vera");
  assert.match(msg.text, /¿Qué pensabas a las 15:44\?$/);
});
test("se calla cuando debe, y dice por qué", () => {
  const T = prisa(), why = o => P.decide(ctx(T, o)).why, at = s => Date.parse(`2026-12-17T${s}:00+01:00`);
  assert.equal(why({ cfg: {} }), "sin permiso"); assert.equal(why({ complete: false }), "datos incompletos");
  assert.equal(why({ trades: T.concat(tr(17, "18:00", 5, null, { status: "open", close_time: null })) }), "operación abierta");
  assert.equal(why({ trades: T.concat(tr(17, "18:00", 5, 1, { user_id: "otra" })) }), "operaciones de otra persona"); assert.equal(why({ user: null }), "operaciones de otra persona");
  assert.equal(why({ now: at("22:00") }), "fuera de sus horas"); assert.equal(why({ now: at("16:40") }), "acaba de operar"); assert.equal(why({ now: at("17:00") }), "en su horario de operar");
  assert.equal(why({ log: [{ key: "x", ts: at("10:00"), answered: true }] }), "ya le ha escrito hoy");
  assert.equal(why({ trades: T.slice(0, 9) }), "faltan datos"); assert.equal(why({ now: NOW + 3 * DAY }), "nada nuevo");
  assert.equal(why({}), null);
});
test("nunca repite lo mismo y, si no contestan, escribe menos", () => {
  const T = prisa(), m = P.decide(ctx(T)).msg, d = (n, a) => ({ key: "k" + n, ts: NOW - n * DAY, answered: a });
  assert.equal(P.decide(ctx(T, { log: [{ key: m.key, ts: NOW - 2 * DAY, answered: true }] })).why, "eso ya se lo ha dicho");
  assert.equal(P.decide(ctx(T, { log: [d(1), d(2)] })).why, "no ha contestado a los últimos"); assert.ok(P.decide(ctx(T, { log: [d(1, true), d(2)] })).msg);
  assert.equal(P.decide(ctx(T, { log: [d(6), d(7), d(8)] })).why, "no ha contestado a los últimos"); assert.ok(P.decide(ctx(T, { log: [d(7), d(8), d(9)] })).msg);
});
test("si la persona corrige o borra la operación antes del envío, no sale", () => {
  const T = prisa(), c = ctx(T), m = P.decide(c).msg; assert.equal(P.still(m, c), true);
  assert.equal(P.still(m, ctx(T.slice(0, -2))), false); assert.equal(P.still(m, ctx(T.map((t, i) => i === T.length - 2 ? Object.assign({}, t, { r: -2 }) : t))), false);
  assert.equal(P.still(m, ctx(T, { cfg: { on: false } })), false);
});
test("lo de descanso y ánimo no sale por WhatsApp", () => {
  const T = [], tired = []; for (let d = 8; d <= 17; d++) { T.push(tr(d, "15:40", 5, -1), tr(d, "16:20", 5, 1.2)); tired.push("2026-12-" + String(d).padStart(2, "0")); }
  const a = P.decide(ctx(T, { tired, channel: "tickora" })); assert.equal(a.msg.k, "cansado"); assert.notEqual((P.decide(ctx(T, { tired })).msg || {}).k, "cansado");
  assert.equal(P.decide(ctx(T, { tired, mejorar: W({ k: "cansado", rule: null, start: null }) })).msg, null);
});
test("con una regla en marcha: tropiezo, cambio de regla, superada y bien", () => {
  const good = n => Array.from({ length: n }, (_, i) => [tr(17 - n + 1 + i, "15:30", 10, -1), tr(17 - n + 1 + i, "16:30", 5, 1)]).flat(), slip = [...good(5).slice(0, 8), tr(17, "15:30", 10, -1), tr(17, "15:44", 5, 1)];
  const say = T => P.decide(ctx(T, { mejorar: W() })).msg;
  assert.equal(say(slip).kind, "tropiezo"); assert.match(say(slip).text, /la has cumplido 4 de 5 veces/);
  const no = say(prisa()); assert.equal(no.kind, "cambio"); assert.match(no.text, /te ha pasado 3 de 5 veces\. Antes, 9 de 14/); assert.ok(!no.buttons.includes("Levantarme 10 min"));
  const ok = say(good(10)); assert.equal(ok.kind, "superada"); assert.match(ok.text, /Antes te pasaba 9 de 14 veces\. Desde que tienes tu regla, 0 de 10\./);
  assert.equal(say(good(1)).kind, "bien"); assert.equal(say(good(2)), undefined || null); assert.equal(say(good(4)).kind, "bien");
});
test("si trabajas una cosa en práctica, no se inventa números de tus cuentas para esa regla", () => { const m = P.decide(ctx(prisa(), { mejorar: W({ acct: "p:live" }) })).msg; assert.equal(m.kind, "fallo"); });

/* ---------- la conversación ---------- */
const talk = (c, ...ts) => { let conv = { msg: P.decide(c).msg }, a; for (const t of ts) { a = P.reply(conv, t, c); conv = a.conv; } return a; };
test("contestar, elegir otra regla y dejarla puesta", () => {
  const c = ctx(prisa()), a = talk(c, "Quería recuperarla"); assert.deepEqual(a.buttons, ["La pruebo", "Prefiero otra"]); assert.equal(a.answer, "Quería recuperarla"); assert.match(a.text, /Si pierdo una, me levanto 10 minutos\./);
  assert.deepEqual(talk(c, "1", "la pruebo").action, { do: "regla", k: "prisa", txt: "me levanto 10 minutos", min: 10 });
  const o = talk(c, "No lo sé", "Prefiero otra"); assert.equal(o.buttons.length, 3); assert.deepEqual(talk(c, "No lo sé", "Prefiero otra", "Parar media hora").action, { do: "regla", k: "prisa", txt: "dejo de mirar el gráfico media hora", min: 30 });
  assert.equal(talk(c, "No lo sé", "La pruebo", "gracias").t, "saludo");
});
test("no vuelve a ofrecer una regla que ya probó, y se acuerda de lo que contestó", () => {
  const c = ctx(prisa(), { mejorar: { hist: [{ k: "prisa", txt: "me levanto 10 minutos" }] }, log: [1, 2].map(i => ({ key: "a" + i, k: "prisa", ts: NOW - i * 5 * DAY, answered: true, answer: "Quería recuperarla" })) });
  const a = talk(c, "quería recuperarla"); assert.match(a.text, /3\.ª vez que me lo dices/); assert.doesNotMatch(a.text, /me levanto/);
});
test("baja, persona, consejo y ayuda se entienden en cualquier momento", () => {
  const is = (t, L) => L.forEach(s => assert.equal(P.classify(s, ["La pruebo"]).t, t, s));
  is("baja", ["BAJA", "Baja.", "stop", "darme de baja", "quiero darme de baja ya", "No me escribas más"]);
  is("persona", ["Prefiero hablar con una persona", "PERSONA", "quiero hablar con alguien"]);
  is("consejo", ["¿Compro ya el Nasdaq?", "¿qué compro hoy?", "dame señales", "¿va a subir el oro?", "¿entro ahora?"]);
  is("ayuda", ["me quiero morir", "no quiero vivir", "he pensado en suicidarme", "quiero hacerme daño", "quiero acabar con todo y darme de baja"]);
  is("bot", ["¿Eres un bot?"]); is("saludo", ["gracias", "Hola!"]); is("otra", ["el euro va a la baja hoy", "", "👍", "x".repeat(5000)]);
  const c = ctx(prisa()); assert.deepEqual(talk(c, "baja").action, { do: "baja" }); assert.deepEqual(talk(c, "me quiero morir").action, { do: "silencio" }); assert.match(talk(c, "me quiero morir").text, /024/);
  assert.deepEqual(talk(c, "¿compro?").buttons, P.decide(c).msg.buttons); // y se puede seguir contestando
});

/* ---------- la voz ---------- */
const prev = (n, o) => Array.from({ length: n }, (_, i) => Object.assign({ key: "p" + i, k: "prisa", kind: "fallo", ts: NOW - (n - i) * 1.5 * DAY, answered: true }, o));
test("el tono cambia con las veces, y a la cuarta deja de repetirse y propone otra cosa", () => {
  const L = [0, 1, 2, 3, 6].map(n => P.decide(ctx(prisa(), { log: prev(n) })).msg); assert.deepEqual(L.map(m => m.nivel), [0, 1, 2, 3, 3]); assert.equal(new Set(L.slice(0, 4).map(m => m.text.split("\n")[0])).size, 4);
  assert.match(L[2].text, /Cuéntame la verdad/); assert.deepEqual(L[3].buttons, ["Dame una regla", "No lo veo tan grave", "Dejarlo por ahora"]); assert.ok(L[3].text.length < L[0].text.length);
  const c = ctx(prisa(), { log: prev(3) }), a = talk(c, "Dejarlo por ahora"); assert.equal(a.action.do, "aparte"); assert.equal(talk(c, "no lo veo tan grave", "Lo trabajamos", "Parar media hora").action.do, "regla"); assert.equal(talk(c, "no es para tanto", "Déjalo estar").action.do, "aparte");
  assert.equal(P.decide(ctx(prisa(), { cfg: { on: true, aparte: { prisa: a.action.until } } })).msg.k, "limite");
});
test("el riesgo se habla más serio que la prisa", () => {
  const T = []; for (let d = 10; d <= 17; d++) T.push(tr(d, "15:30", 10, -1, { sl: null }), tr(d, "16:30", 5, .5)); const m = P.decide(ctx(T)).msg; assert.equal(m.k, "sinstop"); assert.equal(m.tono, "serio"); assert.equal(m.nombre, "Bruno"); assert.equal(P.decide(ctx(prisa())).msg.tono, "cercano");
});
test("si va a mejor lo reconoce y baja el tono; si lo hizo bien, se empieza de cero", () => {
  const T = prisa(12); for (let d = 13; d <= 16; d++) T.push(tr(d, "15:30", 10, -1), tr(d, "16:30", 5, 1)); T.push(tr(17, "15:30", 10, -1), tr(17, "15:44", 5, -1));
  const log = prev(4).map((l, i) => Object.assign(l, { ts: NOW - (12 - i) * DAY })).slice(0, 4).map((l, i) => Object.assign(l, { ts: NOW - (8 - i) * DAY })); log.forEach((l, i) => { l.ts = NOW - (5 + (3 - i) * .5) * DAY; });
  const m = P.decide(ctx(T, { log })).msg; assert.equal(m.nivel, 1); assert.match(m.text, /vas a mejor/); assert.match(m.text, /lo has hecho bien \d de \d veces/);
  assert.equal(P.decide(ctx(prisa(), { log: prev(3).concat({ key: "b", k: "prisa", kind: "bien", ts: NOW - DAY, answered: true }) })).msg.nivel, 0);
});
test("entiende respuestas escritas con sus palabras", () => {
  const c = ctx(prisa()), m = P.decide(c).msg; [["pues quería recuperar lo que perdí", 0], ["tenía mucha rabia", 0], ["la veía clarísima, la verdad", 1], ["me pareció una buena entrada", 1], ["ni idea", 2], ["no lo sé", 2]].forEach(([t, i]) => { const x = P.classify(t, m.buttons); assert.equal(x.t === "boton" ? x.i : -1, i, t); });
  assert.equal(talk(c, "ni idea", "vale, venga").action.do, "regla"); assert.equal(talk(c, "ni idea", "prefiero otra").buttons.length, 3);
});
test("dice bien cuándo mirará si la regla funciona", () => { for (const k in M.F) { const z = globalThis.TkProfesVoz.F[k]; assert.ok(M.F[k].seg ? !z.luego : z.luego.includes(` ${M.F[k].need} `), k); } });
test("nunca insulta, promete ni se hace pasar por persona", () => {
  const src = fs.readFileSync(path.join(__dirname, "../profesores-voz.js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "") + JSON.stringify(P.FIJAS);
  assert.doesNotMatch(src, /idiota|tont[oa]|inútil|ridícul|vergüenza|fracas|ganarás|te harás|garantiz|rentable|soy una persona|años de experiencia|cuando yo operaba/i);
});

/* ---------- la primera vez se presentan ---------- */
test("cada profesor se presenta una sola vez, con su nombre y con lo que ya ha visto", () => {
  const c = ctx(prisa(), { channel: "tickora" }), H = Object.keys(P.PROFES).map(a => P.hola(a, c)); assert.equal(new Set(H.map(h => h.text)).size, 5);
  const v = H.find(h => h.a === "mente"); assert.match(v.text, /^Hola, soy Vera, tu profesora de Mente en Tickora\./); assert.match(v.text, /de las 16 veces que has perdido, en 8 volviste a entrar/); assert.match(v.text, /escríbeme\.$/);
  const uno = P.decide(c).msg; assert.match(uno.text, /^Hola, soy Vera/); // si escribe sin haberse presentado, empieza por ahí
  const log = [{ key: v.key, a: "mente", kind: "hola", ts: NOW }]; assert.doesNotMatch(P.decide(Object.assign({}, c, { log })).msg.text, /soy Vera/);
  assert.equal(P.decide(ctx(prisa(), { log })).why, "ya le ha escrito hoy"); // por WhatsApp presentarse sí cuenta como el mensaje del día
  assert.match(P.hola("mente", ctx(prisa())).text, /BAJA\.$/); assert.match(P.hola("mente", ctx(prisa().slice(0, 6))).text, /Todavía te estoy conociendo\. Con \d+ .* llevas 6\./); assert.doesNotMatch(P.hola("mente", ctx([], { complete: false })).text, /llevas/);
  assert.match(P.hola("riesgo", ctx(prisa().map(t => Object.assign({}, t, { risk_pct: .5 })))).text, /Bruno, tu profesor de Riesgo/);
});
test("se le puede preguntar cuando quieras: cómo voy, qué mejoro y cuál es mi regla", () => {
  const c = ctx(prisa(), { channel: "tickora" }), conv = { msg: P.hola("mente", c) }, ask = (t, o, a) => P.reply(a ? { msg: P.hola(a, c) } : conv, t, Object.assign({}, c, o));
  P.PREGUNTAS.forEach(q => assert.equal(P.classify(q, []).t, "pregunta")); assert.match(ask("¿Cómo voy?").text, /en 8 volviste a entrar/); assert.match(ask("¿Cuál es mi regla?").text, /ninguna regla/);
  const m = ask("oye, ¿en qué fallo?"); assert.equal(m.buttons.length, 3); assert.equal(P.reply(m.conv, m.buttons[1], c).action.k, "prisa");
  assert.match(ask("mi regla", { mejorar: W({ start: NOW }) }).text, /me levanto 10 minutos/); assert.match(ask("¿Qué mejoro?", { mejorar: W({ start: NOW }) }).text, /Seguimos con lo mismo/);
  assert.match(ask("¿Cuál es mi regla?", { mejorar: W({ start: NOW }) }, "riesgo").text, /una de Vera \(Mente\)/); assert.match(ask("¿Cómo voy?", { complete: false }).text, /prefiero no decirte un número a medias/);
  assert.match(ask("¿Cómo voy?", { trades: prisa().slice(0, 6) }).text, /Todavía es pronto/); assert.match(ask("quiero hablar con una persona").text, /somos un programa/); assert.equal(ask("quiero hablar con una persona").action, null); assert.match(ask("¿Compro oro?").text, /Ahí no entro/);
  const d = P.decide(c).msg; assert.deepEqual(P.reply({ msg: d }, "¿Cómo voy?", c).buttons, d.buttons); // y se puede seguir con lo que había preguntado
});

test("entiende muchas cosas escritas de cualquier manera, y si no tiene datos lo dice", () => {
  const c = ctx(prisa(), { channel: "tickora" }), ask = (t, a) => P.reply({ msg: P.hola(a || "mente", c) }, t, c), re = { "¿quién eres?": /un programa/, "como fue mi semana": /7 días has cerrado \d+ operaciones/, "q tal hoy": /./, "¿cuál es mi plan?": /0,5 %[\s\S]*15:30/, "¿a qué hora me va mejor?": /entre las|No me lo voy a inventar/, "qué es el drawdown": /punto más alto/, "¿qué es una R?": /arriesgar/, "estoy fatal, he perdido mucho": /Lo siento/, "hoy he ganado": /plan/, "¿cuáles son?": /últimas/, "¿cuánto me cuesta?": /costado/, "¿por qué me dices eso?": /./, "mi peor operación": /MNQ/, "cuántas operaciones llevo": /24/, "luego": /Sin prisa/, "jajaja": /humor/, "¿puedes ser más claro?": /./, "ayúdame a no entrar tan rápido": /en 8 volviste/ };
  for (const t in re) { const r = ask(t); assert.match(r.text, re[t], t); assert.ok(!/undefined|NaN|null/.test(r.text), r.text); if (t !== "q tal hoy") assert.equal(r.t, "idea", t); }
  assert.equal(ask("¿y el stop?").ir, "riesgo"); assert.equal(ask("¿y el stop?", "riesgo").ir, undefined); assert.equal(ask("me gusta el fútbol").t, "otra"); assert.equal(ask("quiero quitarme la vida, estoy fatal").action.do, "silencio"); assert.equal(ask("¿compro oro hoy?").t, "consejo");
  const d = P.decide(c).msg, l = P.reply({ msg: d }, "pues llegaba tarde y me lie", c); assert.match(l.text, /con tus palabras/); assert.equal(l.conv.step, "regla"); // contarlo a su manera también vale
  assert.equal(new Set(Object.keys(P.PROFES).map(a => ask("hola", a).text)).size, 5); Object.keys(P.PROFES).forEach(a => P.preguntas(a).forEach(q => assert.ok(["idea", "pregunta"].includes(ask(q, a).t), q)));
});

/* ---------- mucha gente inventada ---------- */
const bad = s => /undefined|NaN|null|\[object|Infinity|−0 R|\+0 R|  /.test(s);
test("400 historiales: mensajes correctos, que caben en WhatsApp y con los números de «Mejorar»", async () => {
  const S = await import("../supabase/functions/profesores/servidor.mjs"); let n = 0; const ks = new Set(), lv = new Set();
  for (let s = 1; s <= 400; s++) {
    const u = trader(s, NOW - 40 * MIN, 60), ch = s % 2 ? "whatsapp" : "tickora", c = S.toCtx(Object.assign({ complete: true, channel: ch, now: NOW }, u)); c.cfg = ON; const k0 = (P.look(c).a.top.find(x => ch === "tickora" || x.k !== "cansado") || {}).k; c.log = Array.from({ length: s % 5 }, (_, i) => ({ key: "v" + i, k: k0, kind: "fallo", ts: NOW - (i + 1) * 8 * DAY, answered: true, answer: "Quería recuperarla" })); const { msg, why } = P.decide(c); assert.ok(msg || why, "sin motivo"); if (!msg) continue;
    n++; ks.add(msg.k); const f = P.look(c).a.by[msg.k]; assert.deepEqual([msg.facts.bad, msg.facts.n, msg.facts.cost], [f.bad, f.n, f.cost]); if (msg.nivel < 3 && !msg.suave) assert.ok(new RegExp(`\\b${f.n}\\b.*\\b${f.bad}\\b`).test(msg.text), msg.text); lv.add(msg.nivel); assert.equal(P.look(c).a.top.find(x => ch === "tickora" || x.k !== "cansado").k, msg.k);
    if (ch === "whatsapp") assert.ok(!P.T[msg.k].salud); msg.trades.forEach(id => assert.ok(u.trades.some(t => t.id === id)));
    const walk = (conv, d) => (conv.buttons || msg.buttons).forEach(b => { const a = P.reply(conv, b, c); check(a.text, a.buttons); assert.equal(a.t, "boton"); if (d < 4) walk(a.conv, d + 1); });
    const check = (t, B) => { assert.ok(t.length <= 1024 && !bad(t), t); assert.ok(B.length <= 3 && B.every(b => b.length <= 20) && new Set(B).size === B.length, B.join()); };
    check(msg.text, msg.buttons); walk({ msg }, 0);
  }
  assert.ok(n >= 60 && ks.size >= 4 && lv.size === 4, `${n} mensajes de ${[...ks]}`);
});
test("Entrada, Salida y Análisis: 260 historiales con diario y velas, todo lo que pueden decir está bien escrito", async () => {
  const S = await import("../supabase/functions/profesores/servidor.mjs"), ks = {}, malo = t => bad(t) || /\.\.|\n\n\n|: \.|^\s|\s$/.test(t);
  const ver = (t, B) => { assert.ok(t.length <= 1024 && !malo(t), t); assert.ok(B.length <= 3 && B.every(b => b.length <= 20) && new Set(B).size === B.length, B.join()); };
  for (let s = 1; s <= 260; s++) {
    const u = conDiario(trader(s, NOW - 40 * MIN, 60), s), c = S.toCtx(Object.assign({ complete: true, channel: "tickora", now: NOW }, u)); c.cfg = ON; c.facts = u.facts; const { top, by } = P.look(c).a;
    Object.keys(P.PROFES).forEach(a => { const h = P.hola(a, c); ver(h.text, []); P.PREGUNTAS.forEach(q => { const r = P.reply({ msg: h }, q, c); assert.equal(r.t, "pregunta"); ver(r.text, r.buttons); if (r.buttons[0]) assert.equal(P.reply(r.conv, r.buttons[0], c).action.do, "regla"); }); });
    /* se obliga a hablar de cada fallo, no solo del primero, en todos los niveles */
    for (const f of top) if ((ks[f.k] = (ks[f.k] || 0) + 1) <= 12) for (let N = 0; N < 4; N++) {
      const cfg = { on: true, aparte: Object.fromEntries(top.filter(x => x !== f).map(x => [x.k, NOW + DAY])) }, log = Array.from({ length: N }, (_, i) => ({ key: "v" + i, k: f.k, kind: "fallo", ts: NOW - (i + 1) * 8 * DAY, answered: true })), d = Object.assign({}, c, { cfg, log }), { msg } = P.decide(d); if (!msg) break;
      assert.equal(msg.k, f.k); ver(msg.text, msg.buttons); assert.deepEqual([msg.facts.bad, msg.facts.n], [by[f.k].bad, by[f.k].n]);
      const walk = (conv, n) => (conv.buttons || msg.buttons).forEach(b => { const a = P.reply(conv, b, d); ver(a.text, a.buttons); assert.equal(a.t, "boton"); if (n < 4) walk(a.conv, n + 1); }); walk({ msg }, 0);
    }
  }
  assert.deepEqual(Object.keys(M.F).filter(k => M.F[k].a !== "mente" && M.F[k].a !== "riesgo" && !(ks[k] > 2)), []);
});
test("60 días seguidos, mirando cada 15 minutos: como mucho uno al día y nunca dos iguales", async () => {
  const S = await import("../supabase/functions/profesores/servidor.mjs"); let tot = 0;
  for (const s of [3, 8, 21]) {
    const u = trader(s, NOW, 90), log = [];
    for (let now = NOW - 20 * DAY; now <= NOW; now += 15 * MIN) {
      const T = u.trades.filter(t => Date.parse(t.open_time) <= now).map(t => Date.parse(t.close_time) <= now ? t : Object.assign({}, t, { status: "open", r: null, close_time: null }));
      const c = S.toCtx(Object.assign({}, u, { trades: T, complete: true, channel: "whatsapp", now })); c.cfg = ON; c.log = log; const { msg } = P.decide(c); if (!msg) continue;
      assert.ok(!T.some(t => t.status === "open")); log.push({ key: msg.key, k: msg.k, ts: now, answered: true, answer: msg.buttons[0] });
    }
    tot += log.length; assert.equal(new Set(log.map(l => l.key)).size, log.length); assert.equal(new Set(log.map(l => M.dayOf(l.ts, TZ))).size, log.length);
    log.forEach(l => { const h = M.hourOf(l.ts, TZ); assert.ok(h >= 9 && h < 21); });
  }
  assert.ok(tot >= 3, "mensajes: " + tot);
});

/* ---------- el servidor ---------- */
test("da igual la hora del servidor: manda la de la persona, también al cambiar la hora", () => {
  const run = tz => execFileSync(process.execPath, ["-e", `require("./mejorar-motor.js");require("./reglas.js");require("./profesores-voz.js");require("./profesores-motor.js");const {trader}=require("./tests/profes-datos.js");(async()=>{const S=await import("./supabase/functions/profesores/servidor.mjs");const o=[];for(const now of [${NOW},Date.parse("2026-10-26T18:30:00Z")])for(let s=1;s<=60;s++){const c=S.toCtx(Object.assign({complete:true,channel:"tickora",now},trader(s,now-24e5,60)));c.cfg={on:true};const d=TkProfes.decide(c);o.push(d.why||d.msg.text)}console.log(JSON.stringify(o))})()`], { cwd: path.join(__dirname, ".."), env: Object.assign({}, process.env, { TZ: tz }) }).toString();
  const a = run("UTC"); assert.equal(a, run("Asia/Tokyo")); assert.equal(a, run("Europe/Madrid")); assert.ok(/Hoy/.test(a));
});
/* una base de datos de mentira que entrega 1.000 filas como mucho */
function fake(tables, fail) {
  const asked = []; return { asked, from: name => { const F = []; const q = { select: () => q, order: () => q, eq: (k, v) => (F.push(r => r[k] === v), asked.push([name, k, v]), q), in: (k, v) => (F.push(r => v.includes(r[k])), asked.push([name, k, v]), q),
    range: async (a, b) => { if (fail && name === "trades" && a >= fail) return { data: null, error: { message: "corte" } }; const L = tables[name].filter(r => F.every(f => f(r))); return { data: L.slice(a, Math.min(b + 1, a + 1000)), error: null, count: L.length }; }, then: (y, n) => q.range(0, 999).then(y, n) }; return q; } };
}
test("el servidor lee todas las operaciones, solo las suyas, y calla si se corta", async () => {
  const S = await import("../supabase/functions/profesores/servidor.mjs"), a = trader(5, NOW - 40 * MIN, 900), b = trader(6, NOW, 300), own = (u, L) => L.map(x => Object.assign({ user_id: u.user }, x));
  const db = { trades: [...a.trades, ...b.trades], docs: [...own(a, a.docs), ...own(b, b.docs)], consents: [...own(a, a.consents)] }, sb = fake(db); assert.ok(a.trades.length > 1000);
  const c = await S.load(sb, a.user, NOW, "whatsapp"); assert.equal(c.trades.length, a.trades.length); assert.equal(c.complete, true); assert.ok(c.trades.every(t => t.user_id === a.user)); assert.equal(c.tired.length, 0);
  assert.ok(!sb.asked.some(x => Array.isArray(x[2]) && x[2].includes("mente"))); assert.ok(["trades", "docs", "consents"].every(n => sb.asked.some(x => x[0] === n && x[1] === "user_id" && x[2] === a.user)));
  assert.ok((await S.load(sb, a.user, NOW, "tickora")).tired.length > 0);
  assert.equal((await S.mirar(sb, a.user, NOW, "whatsapp")).why, "sin permiso"); // nadie lo ha activado
  db.docs.push({ user_id: a.user, col: "profes", id: "cfg", data: { on: true } }); assert.equal((await S.mirar(fake(db, 1000), a.user, NOW, "whatsapp")).why, "datos incompletos");
});
test("sin permiso de salud no se miran los días malos", async () => { const S = await import("../supabase/functions/profesores/servidor.mjs"), u = trader(5, NOW, 60); assert.equal(S.toCtx(Object.assign({}, u, { consents: [], channel: "tickora", now: NOW })).tired.length, 0); });

/* ---------- que no se separe de la app ---------- */
test("las reglas y las frases son las mismas que en «Mejorar»", () => {
  const src = fs.readFileSync(path.join(__dirname, "../mejorar.js"), "utf8"), i = src.indexOf("const T = {"), j = src.indexOf("\n  };", i), T = Function("pl", "return " + src.slice(i + 10, j) + "\n}")((n, a, b) => `${n} ${n === 1 ? a : b}`);
  assert.deepEqual(Object.keys(P.T).sort(), Object.keys(T).sort());
  for (const k in T) { assert.equal(P.T[k].si, T[k].si); assert.equal(P.T[k].oc, T[k].oc); assert.equal(P.T[k].ok, T[k].ok); assert.deepEqual(P.T[k].rules.map(r => [r[0], r[2]]), T[k].rules.map(r => [r[0], r[1]])); P.T[k].rules.forEach(r => assert.ok(r[1].length <= 20, r[1])); P.T[k].ans.forEach(a => assert.ok(a[0].length <= 20, a[0])); }
  const S = fs.readFileSync(path.join(__dirname, "../supabase/functions/profesores/servidor.mjs"), "utf8"), idx = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
  assert.equal(S.match(/LEGAL_VERSION = "([^"]+)"/)[1], idx.match(/LEGAL_VERSION="([^"]+)"/)[1]);
});
