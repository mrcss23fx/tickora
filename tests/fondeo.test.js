const test = require("node:test"), assert = require("node:assert"), F = require("../fondeo.js");
test("no deja seguir hasta contestar, y las de fondeo solo con el sí de su empresa", () => {
  assert.equal(F.need({}), true); assert.equal(F.need({ fund: "yes" }), true); assert.equal(F.need({ fund: "no" }), false); assert.equal(F.need({ fund: "ok" }), false); assert.equal(F.need(null), true);
});
test("cada empresa lleva su norma y el enlace a su propia página", () => {
  F.FIRMS.forEach(f => { assert.ok(f.t.length > 20, f.n); assert.match(f.u, /^https:\/\//, f.n); assert.ok(new URL(f.u).hostname.replace(/[^a-z0-9]/g, "").includes(f.k === "alpha" ? "alphacapital" : f.k === "fundednext" ? "fundednext" : f.k), f.n + ": el enlace tiene que ser el suyo"); });
  assert.equal(new Set(F.FIRMS.map(f => f.k)).size, F.FIRMS.length);
});
test("la tarjeta pregunta primero, y con una empresa elegida enseña su norma y el aviso", () => {
  assert.match(F.card({}), /¿Es una cuenta de una empresa de fondeo\?/); const h = F.card({ fund: "yes", firm: "fundednext" });
  assert.match(h, /50\.000/); assert.match(h, /podrías perder la cuenta/); assert.match(h, /no tiene relación con estas empresas/); assert.match(h, /Ya me han dicho que sí/); assert.doesNotMatch(F.card({ fund: "yes", firm: "<b>" }), /<b>\.<\/b>/);
});
