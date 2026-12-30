const test = require("node:test"), assert = require("node:assert"); require("../hoja-motor.js"); require("../hoja-kits.js");
const H = globalThis.TkHoja, K = globalThis.TkKits, o = mob => ({ mob, hoy: new Date("2026-12-28T10:00"), plan: { lineas: ["Arriesgo 1 % en cada una", "Máximo 3 operaciones"] }, sem: { rango: "del 21 al 27 dic", n: 4, r: "+1,5 R", plan: 3 }, porque: "" });
test("todas las hojas preparadas salen bien y nada se pisa", () => { for (const mob of [false, true]) for (const [k] of K.LIST) {
  const L = K.build(k, o(mob)); assert.ok(L.length > 3, k); assert.strictEqual(H.clean({ v: 2, it: L }).it.length, L.length, k); assert.ok(typeof K.title(k, o(mob)) === "string");
  const N = L.filter(i => i.t === "text" && k !== "ejemplo").map(H.box); N.forEach((a, i) => N.forEach((b, j) => { if (j > i) assert.ok(a.x + a.w <= b.x + 1 || b.x + b.w <= a.x + 1 || a.y + a.h <= b.y + 1 || b.y + b.h <= a.y + 1, `${k} mob=${mob}: ${i} y ${j}`); }));
  if (mob && !["chart", "trade"].includes(k)) assert.ok(H.boxAll(L).w <= 380, k + " cabe en el móvil: " + H.boxAll(L).w); } });
test("casillas: se encuentran, se marcan y se desmarcan", () => {
  const t = H.cleanItem({ t: "text", x: 0, y: 0, w: 300, s: 20, v: "Lista\n☐ uno\n☑ dos" }); assert.strictEqual(H.checkAt(t, 10, 35), 1); assert.strictEqual(H.checkAt(t, 10, 10), -1); assert.strictEqual(H.checkAt(t, 120, 35), -1);
  const u = H.toggle(H.toggle(t, 1), 2); assert.strictEqual(u.v, "Lista\n☑ uno\n☐ dos"); assert.strictEqual(t.v, "Lista\n☐ uno\n☑ dos"); });
test("un hueco vacío se guarda, pero no sale en el resumen", () => { const t = H.cleanItem({ t: "text", x: 0, y: 0, w: 300, s: 20, v: "", ph: "Escribe" }); assert.strictEqual(t.v, ""); assert.strictEqual(H.cleanItem({ t: "text", x: 0, y: 0, w: 300, s: 20, v: " " }), null); assert.ok(!/Escribe/.test(H.html({ it: [t] }))); });
