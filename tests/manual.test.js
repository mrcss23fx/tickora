const test = require("node:test"), assert = require("node:assert");
require("../manual.js"); const M = globalThis.TkManual;
const h = (k, txt, st, acct) => ({ k, txt, st, acct: acct || "", before: { n: 14, bad: 9 }, after: { n: 10, bad: 2 } });
test("cada regla va a su sitio, también las que no sirvieron", () => {
  const O = M.arrange([h("prisa", "a", "prueba"), h("prisa", "b", "superada"), h("prisa", "c", "no"), h("mueves", "d", "cambiada"), h("mueves", "e", "aparte")]);
  assert.deepEqual([O.test, O.ok, O.no, O.half].map(L => L.map(x => x.txt).join("")), ["a", "b", "c", "de"]);
});
test("si la misma regla se probó dos veces, vale lo último", () => { const O = M.arrange([h("prisa", "Espero", "no"), h("prisa", "espero ", "superada")]); assert.equal(O.no.length, 1); assert.equal(O.ok.length, 0); });
test("la práctica no tapa lo de verdad", () => { const O = M.arrange([h("prisa", "x", "no", "p:live"), h("prisa", "x", "superada")]); assert.equal(O.ok.length, 1); assert.equal(O.no.length, 1); });
test("en cada momento sale primero la comprobada, y nunca una que no sirvió", () => {
  const m = M.moments(M.arrange([h("prisa", "nueva", "prueba"), h("prisa", "buena", "superada"), h("mueves", "mala", "no")]));
  assert.equal(m.length, 1); assert.equal(m[0].l, "Acabo de perder"); assert.deepEqual(m[0].L.map(x => x.txt), ["buena"]);
});
test("entre dos comprobadas, la de verdad antes que la de práctica", () => { const m = M.moments(M.arrange([h("prisa", "p", "superada", "p:live"), h("prisa", "v", "superada")])); assert.equal(m[0].L[0].txt, "v"); });
test("vacío y estados raros no rompen nada", () => { assert.deepEqual(M.moments(M.arrange(null)), []); assert.deepEqual(M.arrange([h("prisa", "x", "otro")]).ok, []); assert.equal(M.share({ n: 0, bad: 0 }), null); });
test("todos los fallos de Mejorar tienen su momento", () => { require("../mejorar-motor.js"); Object.keys(globalThis.TkMejorar.F).forEach(k => assert.equal(M.moments(M.arrange([h(k, "x", "superada")])).length, 1, k)); });
test("en un momento salen como mucho 3 reglas, las comprobadas primero", () => { const m = M.moments(M.arrange([h("pasas", "a", "prueba"), h("sinstop", "b", "superada"), h("contra", "c", "superada"), h("htf", "d", "superada")])); assert.deepEqual(m[0].L.map(x => x.txt), ["b", "c", "d"]); });
