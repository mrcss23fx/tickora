const test = require("node:test"), assert = require("node:assert"), C = require("../conectar.js");
const now = Date.UTC(2026, 11, 31, 12), b = (k, min) => ({ key_hash: k, last_seen: min == null ? null : new Date(now - min * 6e4).toISOString() });
test("dice si está conectado, sin señal, esperando o nada", () => {
  assert.equal(C.state([], now), "none"); assert.equal(C.state([b("a")], now), "wait");
  assert.equal(C.state([b("a", 60)], now), "off"); assert.equal(C.state([b("a", 60), b("b", 1)], now), "on");
});
test("reconoce la cuenta recién conectada, no la que ya estaba", () => {
  assert.equal(C.fresh([b("a", 1)], ["a"], now), null); assert.equal(C.fresh([b("a", 1), b("b", 0)], ["a"], now).key_hash, "b");
  assert.equal(C.fresh([b("a", 0)], [], now).key_hash, "a", "una que estaba sin señal y vuelve también cuenta"); assert.equal(C.fresh([b("c")], [], now), null);
});
