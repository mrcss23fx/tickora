const test = require("node:test"), assert = require("node:assert"); require("../precios-motor.js"); const T = globalThis.TkFast;
const at = s => Date.parse(s), M = 6e4, key5 = t => Math.floor(t / 3e5) * 3e5;
const mk = (t0, n, f) => Array.from({ length: n }, (_, i) => { const p = f(i); return [t0 + i * M, p, p * 1.0001, p * 0.9999, p, 10]; });
test("cada mercado sale de su fuente y los que no la tienen se quedan como estaban", () => {
  assert.strictEqual(T.feedOf("XAUUSD").alts[0][0][1], "XAUUSDT"); assert.strictEqual(T.feedOf("NQ1!").fut, true); assert.strictEqual(T.feedOf("TSLA.US").cat, "stk");
  assert.deepStrictEqual(T.feedOf("GBPJPY").alts[0], [["kr", "GBP/USD", 1], ["bi", "USDJPYUSDC", 1]]); assert.deepStrictEqual(T.feedOf("6J1!").alts[0], [["bi", "USDJPYUSDC", -1]]);
  ["SPA35", "VIX", "SAN.ES", "NZDUSD", "BTCUSD", "EURUSD/GBPUSD", "", null].forEach(s => assert.strictEqual(T.feedOf(s), null, String(s))); });
test("horarios de Nueva York, con cambio de hora, pausa y fiestas", () => {
  assert.ok(T.isOpen("stk", at("2026-12-30T14:30Z"))); assert.ok(!T.isOpen("stk", at("2026-12-30T14:29Z"))); assert.ok(!T.isOpen("stk", at("2026-12-30T21:00Z")));
  assert.ok(T.isOpen("stk", at("2027-06-30T13:30Z"))); assert.ok(!T.isOpen("stk", at("2027-01-01T16:00Z")));
  assert.ok(!T.isOpen("fx", at("2027-01-02T12:00Z"))); assert.ok(!T.isOpen("fx", at("2027-01-03T21:59Z"))); assert.ok(T.isOpen("fx", at("2027-01-03T22:00Z")));
  assert.ok(!T.isOpen("cme", at("2027-01-03T22:30Z"))); assert.ok(!T.isOpen("cme", at("2027-01-05T22:30Z"))); assert.ok(T.isOpen("cme", at("2027-01-05T23:00Z")));
  assert.ok(T.isOpen("idx", at("2026-12-17T21:14Z"))); assert.ok(!T.isOpen("idx", at("2026-12-17T21:15Z"))); assert.ok(!T.isOpen("idx", at("2026-07-16T20:15Z"))); assert.ok(T.isOpen("idx", at("2026-07-16T22:00Z"))); assert.ok(!T.isOpen("brn", at("2026-12-17T23:30Z")));
  assert.ok(!T.isOpen("hk", at("2026-12-17T04:30Z"))); assert.ok(T.isOpen("hk", at("2026-12-17T16:59Z"))); assert.ok(!T.isOpen("au", at("2026-12-17T20:30Z"))); assert.ok(T.isOpen("au", at("2026-12-17T22:50Z"))); assert.ok(T.isOpen("au", at("2026-07-16T20:55Z"))); assert.ok(!T.isOpen("au", at("2026-07-16T23:40Z"))); });
test("los índices que la fuente da en dólares se pasan a su moneda", () => { assert.deepStrictEqual(T.feedOf("GER40").alts[0], [["gt", "GER40_USDT", 1], ["kr", "EUR/USD", -1]]); assert.strictEqual(T.feedOf("GER40").cat, "idx"); assert.strictEqual(T.feedOf("YM1!").cat, "cme"); });
test("sin velas nuevas con el mercado abierto se nota; el fin de semana no cuenta", () => {
  assert.strictEqual(T.openMin("fx", at("2027-01-08T22:00Z"), at("2027-01-10T22:00Z")), 0); assert.ok(T.openMin("fx", at("2027-01-05T10:00Z"), at("2027-01-05T11:00Z")) > 45); });
test("dos patas: se multiplican, la del revés se invierte y el minuto sin operaciones sigue igual", () => {
  const t = at("2026-12-30T12:00Z"), a = mk(t, 4, () => 1.25), b = mk(t, 4, i => 160 + i).filter((_, i) => i !== 2), C = T.combine([a, b], [["kr", "x", 1], ["bi", "y", 1]]);
  assert.strictEqual(C.length, 4); assert.strictEqual(C[2][4], 1.25 * 161); assert.ok(Math.abs(T.combine([b], [["bi", "y", -1]])[0][4] - 1 / 160) < 1e-12); const i0 = T.combine([b], [["bi", "y", -1]])[0]; assert.ok(i0[2] > i0[3]); });
test("nivel: quita la diferencia entre fuentes, y si no se parecen no se usa", () => {
  const t = at("2026-12-30T12:00Z"), f = mk(t, 60, i => 100 + Math.sin(i)), ref = f.map(b => b.map((x, i) => i && i < 5 ? x * 0.998 : x)), L = T.level(ref, f);
  assert.ok(Math.abs(L.base - 0.998) < 1e-9); assert.strictEqual(L.vol, 1); assert.strictEqual(T.level(ref.slice(0, 5), f), null); assert.strictEqual(T.level(mk(t, 60, i => 100 + 5 * (i % 2)), f), null); });
test("rellena los minutos que faltan, sin tocar lo de antes ni inventar con el mercado cerrado", () => {
  const t = at("2026-12-30T12:00Z"), f = mk(t, 30, i => 100 + i), bars = [[t, 100, 105, 99, 104, 50], [t + 3e5, 104, 106, 104, 106, 20]], lv = { base: 1, vol: 1 };
  const out = T.complete(bars, f, lv, t + 7 * M + 2000, t + 17 * M, "fx", key5); assert.strictEqual(out.length, 4); assert.deepStrictEqual(out[0], bars[0]); assert.strictEqual(out[1][4], 109); assert.strictEqual(out[1][1], 104); assert.strictEqual(out[3][4], 117); assert.deepStrictEqual(bars[1][4], 106);
  const s = at("2027-01-02T12:00Z"); assert.strictEqual(T.complete([[s, 1, 1, 1, 1, 0]], mk(s, 30, i => 2), lv, s, s + 30 * M, "fx", key5).length, 1); });
test("diaria de futuros: solo se mueve la vela de la sesión de hoy", () => {
  const d = at("2026-12-30T05:00Z"), n = at("2026-12-30T15:00Z"), lv = { base: 1, vol: 1 }; assert.strictEqual(T.complete([[d, 90, 95, 89, 91, 5]], mk(n, 5, () => 99), lv, n, n + 5 * M, "cme", key5, true)[0][4], 99);
  const e = at("2026-12-30T23:30Z"), o = T.complete([[d, 90, 95, 89, 91, 5]], mk(e, 5, () => 99), lv, e, e + 5 * M, "cme", key5, true); assert.strictEqual(o.length, 1); assert.strictEqual(o[0][4], 91); });
