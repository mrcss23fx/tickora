// Tests del motor de retos de fondeo (node --test tests/retos.test.js)
const test = require("node:test"), assert = require("node:assert/strict");
require("../retos.js"); const T = globalThis.TkRetos;
const at = (d, hm) => Date.parse(`${d}T${hm}:00+01:00`); // hora de Madrid en invierno

test("hay 11 empresas (3 de futuros) y cada programa tiene fuente y tamaños", () => {
  assert.equal(T.FIRMS.length, 11); assert.equal(T.FIRMS.filter(f => f.kind === "fut").length, 3);
  T.FIRMS.forEach(f => f.programs.forEach(p => { assert.ok(p.src.length, f.id + p.id); assert.ok(p.sizes.length); assert.ok(p.steps.length); }));
});

test("cambio de día: FTMO a medianoche de Praga, el resto a las 17:00 de Nueva York", () => {
  assert.equal(T.dayOf(at("2026-12-02", "23:30"), "cet"), "2026-12-02");
  assert.equal(T.dayOf(at("2026-12-03", "00:10"), "cet"), "2026-12-03");
  assert.equal(T.dayOf(at("2026-12-02", "22:59"), "srv"), "2026-12-02");
  assert.equal(T.dayOf(at("2026-12-02", "23:01"), "srv"), "2026-12-03");
});

test("FTMO 2-Step: pérdida diaria con la equidad (suspende) y paso a Verificación", () => {
  const p = T.prog("ftmo", "2s"), s = T.start(p, 100000, at("2026-12-01", "09:00"));
  // 4 días operando, +10.500 cerrados
  ["01", "02", "03", "04"].forEach((d, i) => { const ts = at("2026-12-" + d, "10:00"); T.opened(p, s, ts); T.closed(p, s, { ts: ts + 3600e3, money: i < 3 ? 3000 : 1500, nOpen: 0 }); });
  assert.equal(s.ph, 1, "pasa a la fase 2"); assert.equal(s.bal, 100000, "la fase 2 empieza con el saldo inicial");
  // fase 2: un día con flotante de −5.001 → suspendido por pérdida diaria
  const ts = at("2026-12-07", "10:00"); T.opened(p, s, ts);
  const r = T.tick(p, s, { ts: ts + 60e3, bal: 100000, eq: 96000, eqLow: 94999, nOpen: 1 });
  assert.equal(r.ev, "fail"); assert.equal(r.why, "daily"); assert.equal(s.st, "fail");
});

test("FTMO 2-Step: con el objetivo pero sin 4 días no pasa", () => {
  const p = T.prog("ftmo", "2s"), s = T.start(p, 100000, at("2026-12-01", "09:00"));
  const ts = at("2026-12-01", "10:00"); T.opened(p, s, ts); const r = T.closed(p, s, { ts: ts + 1e3, money: 12000, nOpen: 0 });
  assert.equal(r, null); assert.deepEqual(T.missing(p, s, 0), ["days"]);
});

test("FTMO 1-Step: la pérdida máxima sube con el saldo al cierre del día y el mejor día ≤ 50 %", () => {
  const p = T.prog("ftmo", "1s"), s = T.start(p, 100000, at("2026-12-01", "09:00"));
  let ts = at("2026-12-01", "10:00"); T.opened(p, s, ts); T.closed(p, s, { ts, money: 6000 });
  T.tick(p, s, { ts: at("2026-12-02", "10:00"), bal: 106000, eq: 106000 });           // nuevo día: el máximo al cierre fue 106.000
  assert.equal(T.floors(p, s).max, 96000);
  T.opened(p, s, at("2026-12-02", "10:05")); const r = T.closed(p, s, { ts: at("2026-12-02", "11:00"), money: 4500 }); // 10.500 en total, mejor día 6.000 > 50 %
  assert.equal(r, null); assert.deepEqual(T.missing(p, s, 0), ["best"]);
  T.opened(p, s, at("2026-12-03", "10:00")); const r2 = T.closed(p, s, { ts: at("2026-12-03", "11:00"), money: 1600 }); // 12.100: 6.000 ≤ 6.050
  assert.equal(r2.ev, "done"); assert.equal(s.st, "done");
});

test("The5ers Hyper Growth: la pausa diaria no suspende, solo para el día", () => {
  const p = T.prog("the5ers", "hg"), s = T.start(p, 10000, at("2026-12-01", "09:00"));
  T.opened(p, s, at("2026-12-01", "10:00"));
  const r = T.tick(p, s, { ts: at("2026-12-01", "10:30"), bal: 10000, eq: 9690, nOpen: 1 });
  assert.equal(r.ev, "pause"); assert.equal(s.st, "pause");
  T.tick(p, s, { ts: at("2026-12-02", "09:00"), bal: 9690, eq: 9690 });
  assert.equal(s.st, "run", "al día siguiente vuelve");
  const r2 = T.tick(p, s, { ts: at("2026-12-02", "10:00"), bal: 9690, eq: 9399, nOpen: 1 });
  assert.equal(r2.why, "max", "6 % por debajo del inicial: suspendido");
});

test("The5ers High Stakes: días con beneficio de al menos 0,5 %", () => {
  const p = T.prog("the5ers", "hs"), s = T.start(p, 100000, at("2026-12-01", "09:00"));
  T.opened(p, s, at("2026-12-01", "10:00")); T.closed(p, s, { ts: at("2026-12-01", "11:00"), money: 8200 });
  assert.deepEqual(T.missing(p, s, 0), ["pdays"]);
  T.opened(p, s, at("2026-12-02", "10:00")); T.closed(p, s, { ts: at("2026-12-02", "11:00"), money: 400 }); // 0,4 %: no cuenta
  T.opened(p, s, at("2026-12-03", "10:00")); T.closed(p, s, { ts: at("2026-12-03", "11:00"), money: 600 });
  assert.equal(T.view(p, s).days.profit, 2);
  T.opened(p, s, at("2026-12-04", "10:00")); const r = T.closed(p, s, { ts: at("2026-12-04", "11:00"), money: 500 });
  assert.equal(r.ev, "phase");
});

test("pérdida máxima que sube y se queda en el saldo inicial (E8, FXIFY, Alpha One)", () => {
  const p = T.prog("e8", "one"), s = T.start(p, 100000, at("2026-12-01", "09:00"));
  T.opened(p, s, at("2026-12-01", "10:00")); T.closed(p, s, { ts: at("2026-12-01", "11:00"), money: 2000, nOpen: 1 });
  assert.equal(T.floors(p, s).max, 98000);
  T.closed(p, s, { ts: at("2026-12-01", "12:00"), money: 3000, nOpen: 1 });
  assert.equal(T.floors(p, s).max, 100000, "se queda en el inicial");
});

test("FundingPips: la diaria es un % del mayor entre saldo y equidad al empezar el día", () => {
  const p = T.prog("fundingpips", "1s"), s = T.start(p, 100000, at("2026-12-01", "09:00"));
  T.tick(p, s, { ts: at("2026-12-01", "09:00"), bal: 100000, eq: 102000, nOpen: 1 });
  assert.equal(T.floors(p, s).day, 98940); // 102.000 − 3 %
});

test("inactividad: 30 días sin operar en The5ers", () => {
  const p = T.prog("the5ers", "hs"), s = T.start(p, 100000, at("2026-11-01", "09:00"));
  const r = T.tick(p, s, { ts: at("2026-12-02", "10:00"), bal: 100000, eq: 100000 });
  assert.equal(r.why, "inactive");
});

test("las normas se leen en frases", () => {
  const L = T.rules(T.prog("ftmo", "2s"), 100000);
  assert.ok(L.find(x => x[0] === "Objetivo")[1].includes("Verificación: +5 %"));
  assert.ok(L.find(x => x[0] === "Días mínimos")[1].includes("4 días operando en cada fase"));
});

test("Topstep: pérdida máxima al cierre del día que se queda en el saldo inicial y mejor día ≤ 55 %", () => {
  const p = T.prog("topstep", "combine"), s = T.start(p, 50000, at("2026-12-01", "15:00"));
  assert.equal(T.floors(p, s).max, 48000); assert.equal(T.floors(p, s).day, null, "sin límite diario");
  T.opened(p, s, at("2026-12-01", "16:00")); T.closed(p, s, { ts: at("2026-12-01", "17:00"), money: 1500 });
  T.tick(p, s, { ts: at("2026-12-02", "16:00"), bal: 51500, eq: 51500 });   // cierre del día 1: 51.500
  assert.equal(T.floors(p, s).max, 49500);
  T.opened(p, s, at("2026-12-02", "16:05")); T.closed(p, s, { ts: at("2026-12-02", "17:00"), money: 1000 });
  T.tick(p, s, { ts: at("2026-12-03", "16:00"), bal: 52500, eq: 52500 });
  assert.equal(T.floors(p, s).max, 50000, "se queda en el inicial");
  T.opened(p, s, at("2026-12-03", "16:05")); const r = T.closed(p, s, { ts: at("2026-12-03", "17:00"), money: 600 });
  assert.equal(r.ev, "done", "3.100 $ con un mejor día de 1.500 $ (48 %)");
});

test("Apex EOD: el límite diario pausa y hay 30 días de plazo", () => {
  const p = T.prog("apex", "eod"), s = T.start(p, 50000, at("2026-12-01", "15:00"));
  T.opened(p, s, at("2026-12-01", "16:00"));
  const r = T.tick(p, s, { ts: at("2026-12-01", "16:30"), bal: 50000, eq: 48990, nOpen: 1 });
  assert.equal(r.ev, "pause");
  const r2 = T.tick(p, s, { ts: at("2027-01-02", "16:00"), bal: 49000, eq: 49000 });
  assert.equal(r2.why, "time");
});

test("Lucid: la pérdida máxima se queda en el inicial + 100 $", () => {
  const p = T.prog("lucid", "pro"), s = T.start(p, 50000, at("2026-12-01", "15:00"));
  T.opened(p, s, at("2026-12-01", "16:00")); T.closed(p, s, { ts: at("2026-12-01", "17:00"), money: 2500, nOpen: 1 });
  T.tick(p, s, { ts: at("2026-12-02", "16:00"), bal: 52500, eq: 52500, nOpen: 1 });
  assert.equal(T.floors(p, s).max, 50100);
  assert.equal(T.floors(p, s).dayAmt, 1200);
  assert.ok(T.rules(p, 50000).find(x => x[0] === "Futuros"));
});

test("WSF: la diaria se cuenta desde la equidad al empezar el día y hay riesgo máximo por idea", () => {
  const p = T.prog("wsf", "classic"), s = T.start(p, 100000, at("2026-12-01", "09:00"));
  T.tick(p, s, { ts: at("2026-12-01", "09:00"), bal: 100000, eq: 98000, nOpen: 1 });
  assert.equal(T.floors(p, s).day, 93000);
  assert.equal(T.view(p, s).maxRisk, 2500);
});
