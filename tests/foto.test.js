const test = require("node:test"), assert = require("node:assert"), F = require("../foto.js");
const bars = (n, t0, ms, f) => Array.from({ length: n }, (_, i) => { const c = f ? f(i) : 100; return { timestamp: t0 + i * ms, open: c, high: c + 1, low: c - 1, close: c }; });
test("el marco: el tuyo si la operación se entiende en él", () => {
  assert.equal(F.pick(60 * 6e4, "5m"), "5m"); assert.equal(F.pick(75e3, "5m"), "1m", "dura un minuto"); assert.equal(F.pick(3 * 864e5, "1m"), "4h"); assert.equal(F.pick(60 * 6e4, "15s"), "5m", "los segundos no valen"); assert.equal(F.pick(400 * 864e5, "5m"), "1w"); assert.equal(F.pick(0, "5m"), "1m");
});
test("se ven la entrada y la salida, con más de antes que de después", () => {
  const L = bars(200, 0, 3e5), v = F.view(L, 100 * 3e5 + 7e4, 112 * 3e5 + 1e3, 90);
  assert.equal(v.i, 100); assert.equal(v.j, 112); const aft = v.end - v.j, bef = v.span - aft - 13; assert.ok(bef > aft && aft >= 4, `${bef} ${aft}`); assert.ok(v.span <= 90);
  assert.equal(F.view(L.slice(50), 10 * 3e5, 20 * 3e5, 90), null, "no llegan las velas a la entrada"); assert.equal(F.view(L, 198 * 3e5, 199 * 3e5, 90).end, 199, "recién cerrada");
});
test("el precio de tu bróker, a la altura de las velas", () => {
  const L = bars(60, 0, 3e5, () => 20000);
  assert.equal(F.level(L, 40, 50, 20000.4, 19999.5), 0); assert.equal(F.level(L, 40, 50, 20001.5, 20000), 0, "un poco de spread no cuenta");
  assert.equal(F.level(L, 40, 50, 20031, 20033), 32, "las dos igual de lejos: se mueven"); assert.equal(F.level(L, 40, 50, 20031, 20000), null, "no cuadran entre sí"); assert.equal(F.level(L, 40, 50, 25000, 25010), null, "otro mercado"); assert.equal(F.level(L, 40, 50, null, null), 0);
});
test("los carteles no se pisan", () => {
  const ok = (y, lo, hi) => { const r = F.spread(y, 23, lo, hi), s = r.slice().sort((a, b) => a - b); assert.ok(s.every((v, i) => !i || v - s[i - 1] >= 22.9), r.join()); assert.ok(s[0] >= lo - .1 && s[s.length - 1] <= hi + .1, r.join()); return r; };
  assert.deepEqual(ok([50, 200, 120], 13, 300), [50, 200, 120]); ok([100, 101, 102, 103], 13, 300); ok([290, 295, 400, 120], 13, 300); ok([-50, 5, 10, 200], 13, 300);
});
