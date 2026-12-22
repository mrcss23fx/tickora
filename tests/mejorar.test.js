// Tests del motor de «Mejorar». Se ejecutan con: node --test tests/
const test = require("node:test");
const assert = require("node:assert/strict");
require("../mejorar-motor.js");
require("../reglas.js");
const M = globalThis.TkMejorar, R = globalThis.TkRules;

const PLAN = { riskPct: 0.5, maxTrades: 3, dayLimitR: 2 };
const NOW = new Date(2026, 11, 20, 20, 0).getTime();
let seq = 0;
/* día (1 = 1-dic-2026), hora de entrada, minutos dentro, R */
const tr = (d, hhmm, mins, r, o) => { const [h, m] = hhmm.split(":").map(Number), a = new Date(2026, 11, d, h, m); return Object.assign({ id: "t" + (++seq), account: "1", symbol: "EURUSD", side: "buy", volume: 0.5, sl: 1.09, open_price: 1.092, sl_moved: false, risk_pct: 0.5, status: "closed", r, open_time: a.toISOString(), close_time: new Date(+a + mins * 6e4).toISOString() }, o); };
const opt = o => Object.assign({ now: NOW, planOf: () => PLAN }, o);
const by = (T, k, o) => M.analyze(T, opt(o)).by[k];

test("prisa: cada pérdida es una ocasión, y solo falla si vuelves antes de 10 minutos", () => {
  const T = [tr(1, "15:30", 10, -1), tr(1, "15:44", 10, -1), tr(2, "15:30", 10, -1), tr(2, "16:00", 10, 2), tr(3, "15:30", 10, -1)];
  const f = by(T, "prisa");
  assert.equal(f.n, 4); // la segunda del día 1 también fue pérdida y no volvió a entrar
  assert.equal(f.bad, 1); assert.equal(f.cost, -1); assert.equal(f.trades[0].id, T[1].id);
});
test("prisa: otra cuenta u otro día no cuentan como volver a entrar", () => {
  assert.equal(by([tr(1, "15:30", 10, -1), tr(1, "15:42", 10, -1, { account: "2" })], "prisa").bad, 0);
  assert.equal(by([tr(1, "23:50", 5, -1), tr(2, "00:01", 5, -1)], "prisa").bad, 0);
});
test("dos pérdidas a la vez antes de volver a entrar son una sola ocasión", () => {
  const f = by([tr(1, "15:30", 10, -1), tr(1, "15:31", 10, -1), tr(1, "15:43", 5, -1)], "prisa");
  assert.equal(f.bad, 1); assert.equal(f.n, 2);
});
test("demasiadas operaciones: cuestan solo las que sobran", () => {
  const f = by([tr(1, "15:30", 5, 1), tr(1, "15:50", 5, 1), tr(1, "16:10", 5, 1), tr(1, "16:30", 5, -1), tr(1, "16:50", 5, -1)], "demas");
  assert.equal(f.n, 1); assert.equal(f.bad, 1); assert.equal(f.cost, -2);
});
test("límite del día: falla si abres otra después de llegar", () => {
  assert.equal(by([tr(1, "15:30", 5, -1), tr(1, "15:50", 5, -1), tr(1, "16:10", 5, 3)], "limite").bad, 1);
  const f = by([tr(1, "15:30", 5, -1), tr(1, "15:50", 5, -1)], "limite"); assert.equal(f.n, 1); assert.equal(f.bad, 0);
});
test("riesgo: sin stop, stop movido, más riesgo del tuyo y subir tras perder", () => {
  const T = [tr(1, "15:30", 5, -1), tr(1, "15:50", 5, -1, { risk_pct: 1 }), tr(2, "15:30", 5, -1, { sl: null, risk_pct: null }), tr(3, "15:30", 5, -1, { sl_moved: true })];
  assert.equal(by(T, "pasas").bad, 1); assert.equal(by(T, "pasas").n, 3);
  assert.equal(by(T, "subes").bad, 1); assert.equal(by(T, "sinstop").bad, 1); assert.equal(by(T, "mueves").bad, 1); assert.equal(by(T, "mueves").n, 3);
});
test("subir tras perder no compara lotes de mercados distintos", () => {
  assert.equal(by([tr(1, "15:30", 5, -1, { risk_pct: null, volume: 0.1 }), tr(1, "15:50", 5, -1, { risk_pct: null, volume: 5, symbol: "NAS100" })], "subes").n, 0);
});
test("cansado: con la mitad de riesgo y una operación está bien; no operar también", () => {
  const T = [tr(1, "15:30", 5, 1, { risk_pct: .25 }), tr(2, "15:30", 5, -1), tr(3, "15:30", 5, 1, { risk_pct: .25 }), tr(3, "16:30", 5, -1, { risk_pct: .25 })];
  const f = by(T, "cansado", { tired: ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"] });
  assert.equal(f.n, 4); assert.equal(f.bad, 2);
});
const many = () => { const T = []; for (let d = 1; d <= 9; d++) { T.push(tr(d, "15:30", 10, -1), tr(d, "15:44", 5, -1), tr(d, "16:30", 5, 1.5, d < 5 ? { sl_moved: true } : {})); } return T; };
test("con pocas operaciones no propone nada", () => { const a = M.analyze(many().slice(0, 14), opt()); assert.equal(a.ready, false); assert.equal(a.top.length, 0); });
test("propone primero lo que más cuesta, y las cuentas cuadran", () => {
  const a = M.analyze(many(), opt()); assert.equal(a.top[0].k, "prisa"); assert.equal(a.top[0].cost, -9);
  assert.equal(a.top[0].rest.n + a.top[0].trades.length, a.n); assert.ok(Math.abs(a.top[0].rest.r - 4.5) < 1e-9);
  assert.ok(a.top.some(f => f.k === "mueves")); // salió bien, pero sigue siendo un fallo
});
test("lo superado solo cuenta desde que se superó", () => { assert.equal(M.analyze(many(), opt({ since: { prisa: NOW } })).by.prisa.n, 0); });

const W = (k, o) => Object.assign({ k, start: new Date(2026, 11, 1).getTime(), gap: 10 }, o);
const waits = (n, bads) => Array.from({ length: n }, (_, i) => [tr(i + 1, "15:30", 10, -1), tr(i + 1, bads.includes(i) ? "15:44" : "16:30", 5, 1)]).flat();
test("comprobación: 8 de 10 lo supera, y con 3 fallos se cambia de regla sin esperar", () => {
  assert.equal(M.check(W("prisa"), waits(10, [1, 4]), opt()).st, "ok");
  const c = M.check(W("prisa"), waits(10, [0, 1, 2]), opt()); assert.equal(c.st, "no"); assert.equal(c.n, 3);
  const e = M.check(W("prisa"), waits(6, [0]), opt()); assert.equal(e.st, "en"); assert.equal(e.good, 5);
});
test("comprobación: solo cuenta desde que elegiste la regla", () => {
  assert.equal(M.check(W("prisa", { start: new Date(2026, 11, 8).getTime() }), waits(10, [0, 1, 2]), opt()).n, 3);
  assert.equal(M.check({ k: "prisa" }, waits(10, []), opt()).st, "sin");
});
test("comprobación: lo de cada operación pide 20 seguidas", () => {
  const T = n => Array.from({ length: n }, (_, i) => tr(1 + i % 18, String(8 + Math.floor(i / 18)) + ":00", 5, 1, i === 2 ? { risk_pct: 1 } : {}));
  assert.equal(M.check(W("pasas"), T(20), opt()).st, "en"); assert.equal(M.check(W("pasas"), T(30), opt()).st, "ok");
});
test("una pérdida de hace 3 minutos aún no cuenta como espera cumplida", () => {
  const t = tr(20, "19:50", 7, -1); assert.equal(M.check(W("prisa"), [t], opt()).n, 0);
  assert.equal(M.check(W("prisa"), [t], opt({ now: NOW + 9 * 6e4 })).good, 1);
});
test("en la práctica cuenta el día en que practicaste, no la fecha de las velas", () => {
  const T = waits(3, []).map(t => Object.assign(t, { sim: true, updated_at: new Date(2026, 11, 19).toISOString(), open_time: t.open_time.replace("2026", "2024"), close_time: t.close_time.replace("2026", "2024") }));
  assert.equal(M.check(W("prisa", { start: new Date(2026, 11, 18).getTime() }), T, opt()).n, 3);
});
test("si los fallos son al final del día, lo dice", () => {
  const e = h => ({ at: new Date(2026, 11, 1, h, 5).getTime() });
  assert.equal(M.lateHour([e(17), e(18), e(17), e(17)], [e(15), e(16), e(15)]), 17);
  assert.equal(M.lateHour([e(15), e(16), e(17)], [e(17), e(17)]), null);
});
test("ejercicio de decidir: 5 momentos y siempre alguno en el que sí tocaba entrar", () => {
  const m = M.moments("prisa", waits(12, [0, 1, 2, 3, 4, 5]), opt()); assert.equal(m.length, 5);
  assert.equal(m.filter(x => !x.stop).length, 2); m.forEach(x => assert.equal(x.stop, x.mins < 10));
  for (const k of ["demas", "limite"]) { const T = [tr(1, "15:30", 5, -1), tr(1, "15:50", 5, -1), tr(1, "16:10", 5, 3), tr(1, "16:30", 5, -1), tr(2, "15:30", 5, 1)]; const l = M.moments(k, T, opt()); assert.ok(l.some(x => x.stop) && l.some(x => !x.stop), k); }
});
test("ejercicio de tamaño: la buena está entre las tres y arriesga lo que toca", () => {
  const lots = (s, e, st, money) => { const per = Math.abs(e - st) * (s === "XAUUSD" ? 100 : 100000); return { lots: Math.floor(money / per / .01 + 1e-9) * .01, per, min: .01 }; };
  const C = M.sizeCases([], { lots, bal: 10000, cur: "USD", riskPct: 1 }); assert.equal(C.length, 5);
  C.forEach(c => { assert.equal(c.opts.length, 3); assert.ok(c.opts.includes(c.lots)); assert.ok(c.lots * c.per <= c.money + 1e-6); });
});
test("alejar el stop y rachas de pérdidas", () => {
  M.moveCases({ riskPct: .5 }).forEach(c => { assert.equal(c.opts.length, 3); assert.ok(c.opts.includes(c.good)); });
  assert.equal(M.moveCases({ riskPct: .5 })[0].good, 1); assert.ok(Math.abs(M.afterLosses(1, 6) + 5.85) < .01);
});

test("horario: solo si tienes horario, y cuenta lo de fuera", () => {
  const T = [tr(1, "15:30", 5, 1), tr(1, "19:00", 5, -1)], inHours = t => new Date(t.open_time).getHours() < 18;
  assert.equal(by(T, "horario").n, 0); const f = by(T, "horario", { inHours }); assert.equal(f.n, 2); assert.equal(f.bad, 1); assert.equal(f.cost, -1);
});

/* ---------- Salida, Entrada y Análisis ---------- */
const X5 = { sl: 1.09, open_price: 1.1, tp: 1.12 }; // stop a 100 puntos, objetivo a 2 R
const barsAt = (t0, L) => L.map((p, i) => ({ timestamp: t0 + i * 3e5, open: p[0], high: p[1], low: p[2], close: p[3] }));
const flat = (n, p) => Array.from({ length: n }, () => [p, p + .0002, p - .0002, p]);
test("velas: qué habría pasado dejándola; si toca los dos en la misma vela cuenta el stop", () => {
  const t = tr(1, "15:30", 30, .5, X5), t0 = Date.parse(t.open_time) - 40 * 3e5, B = tail => barsAt(t0, flat(50, 1.1).concat(tail));
  assert.equal(M.barFacts(t, B([[1.1, 1.121, 1.1, 1.12]]), NOW).alt, 2); assert.equal(M.barFacts(t, B([[1.1, 1.1, 1.089, 1.09]]), NOW).alt, -1);
  assert.equal(M.barFacts(t, B([[1.1, 1.121, 1.089, 1.1]]), NOW).alt, -1);
  const n = M.barFacts(t, B([]), Date.parse(t.close_time) + 36e5); assert.equal(n.alt, null); assert.equal(n.open, true);
});
test("velas: perseguir el precio y contracorriente, en compras y ventas", () => {
  const t = tr(1, "15:30", 30, .5, X5), t0 = Date.parse(t.open_time) - 40 * 3e5;
  const up = flat(33, 1.075).concat(Array.from({ length: 7 }, (_, i) => { const p = 1.075 + (i + 1) * .0035; return [p - .0035, p + .0002, p - .0037, p]; }), flat(10, 1.1));
  const f = M.barFacts(t, barsAt(t0, up), NOW); assert.ok(f.run >= 1.5, "run " + f.run); assert.ok(f.trend >= 2, "trend " + f.trend);
  const v = M.barFacts(Object.assign({}, t, { side: "sell", sl: 1.11, tp: 1.08 }), barsAt(t0, up), NOW); assert.ok(v.run < .5); assert.ok(v.trend <= -2);
  assert.equal(M.barFacts(t, barsAt(t0, flat(50, 1.2)), NOW).run, null); // precios que no cuadran con el bróker: no se usan
});
test("ganadoras cortas: solo es un fallo si dejarlas habría ido mejor", () => {
  const T = Array.from({ length: 16 }, (_, i) => tr(1 + i, "15:30", 30, i < 8 ? .5 : 2, X5)), go = alt => M.analyze(T, opt({ facts: () => ({ alt }) }));
  const a = go(2).by.cortas; assert.equal(a.n, 16); assert.equal(a.bad, 8); assert.equal(a.cost, -12); assert.equal(a.st, "fallo"); assert.equal(a.got, 4);
  assert.equal(go(-1).by.cortas.st, "gratis"); assert.equal(M.analyze(T, opt()).by.cortas.st, "mirando");
  const m = M.moments("cortas", T, opt()); assert.ok(m.some(x => x.stop && !x.fin) && m.some(x => !x.stop && x.fin === "tp"));
});
test("contracorriente: solo se propone si sale peor", () => {
  const go = r => M.analyze(Array.from({ length: 16 }, (_, i) => tr(1 + i, "15:30", 30, r, X5)), opt({ facts: t => ({ trend: +t.id.slice(1) % 2 ? -3 : 1 }) })).by.contra;
  assert.equal(go(-1).st, "fallo"); assert.equal(go(1).st, "gratis"); assert.equal(go(1).n, 16);
});
test("aguantar pérdidas cuenta solo lo que pasa de 1 R, y no repite lo del stop movido", () => {
  const f = by([tr(1, "15:30", 9, -1, X5), tr(2, "15:30", 9, -2.5, X5), tr(3, "15:30", 9, -3, Object.assign({}, X5, { sl_moved: true }))], "aguantas"); assert.equal(f.n, 2); assert.equal(f.bad, 1); assert.equal(f.cost, -1.5);
});
test("sin estrategia: solo si tienes estrategias y las marcas", () => {
  const T = Array.from({ length: 9 }, (_, i) => tr(1 + i, "15:30", 9, -1, { review: i < 5 ? { strat: "a" } : i < 8 ? { mot: ["Impulso"] } : null }));
  assert.equal(by(T, "sinestr").n, 0); const f = by(T, "sinestr", { strats: 1 }); assert.equal(f.n, 8); assert.equal(f.bad, 3);
});
test("lo que marcas en el detective también cuenta", () => { const T = Array.from({ length: 10 }, (_, i) => tr(1 + i, "15:30", 9, -1, { review: i < 3 ? { err: { id: "noconf" } } : null })), f = by(T, "noconf"); assert.equal(f.bad, 3); assert.equal(f.st, "fallo"); });

/* el aviso del guardián con la regla que entrenas */
const g = (T, foco, now) => R.guardian({ plan: PLAN, now, trades: T, cfg: { foco } }).filter(a => a.rule === "foco");
test("guardián: tras perder una, cuenta atrás con tu regla, y se acaba sola", () => {
  const t = tr(15, "16:00", 10, -1), end = Date.parse(t.close_time), foco = { k: "prisa", min: 10, txt: "Si pierdo una, me levanto 10 minutos." };
  const a = g([t], foco, end + 6e4); assert.equal(a.length, 1); assert.equal(a[0].until, end + 6e5); assert.match(a[0].msg, /me levanto 10 minutos/);
  assert.equal(g([t], foco, end + 11 * 6e4).length, 0); assert.equal(g([t], null, end + 6e4).length, 0);
  assert.equal(g([Object.assign({}, t, { r: 1 })], foco, end + 6e4).length, 0);
});
test("guardián: avisa si arriesgas más de lo tuyo mientras lo entrenas", () => {
  const t = tr(15, "16:00", 10, -1, { risk_pct: 1.2, status: "open", close_time: null }), n = Date.parse(t.open_time) + 6e4;
  assert.equal(g([t], { k: "pasas", txt: "x" }, n).length, 1); assert.equal(g([t], { k: "prisa", min: 10 }, n).length, 0);
});
