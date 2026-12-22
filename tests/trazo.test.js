// Tests de «Tu trazo». Se ejecutan con: node --test tests/
const test = require("node:test");
const assert = require("node:assert/strict");
require("../trazo.js");
const Z = globalThis.TkTrazo;
const at = (w, d, h = 16) => new Date(2026, 8, 7 + w * 7 + d, h).getTime(); // el 7-sep-2026 es lunes
const ev = (w, d, ok, h) => ({ t: at(w, d, h), ok });

test("sin operaciones no hay trazo", () => assert.equal(Z.build([], at(0, 0)), null));

test("cada operación cae en su semana y su día, también con el cambio de hora", () => {
  const B = Z.build([ev(0, 0, 1), ev(7, 3, 0), ev(9, 4, 1, 23)], at(10, 1));
  assert.equal(B.weeks, 11); assert.deepEqual(B.ev.map(e => [e.w, e.d]), [[0, 0], [7, 3], [9, 4]]); assert.equal(B.days, 5);
});

test("con operaciones en fin de semana la vuelta tiene 7 días", () => assert.equal(Z.build([ev(0, 6, 1)], at(0, 6)).days, 7));

test("con mucho historial se quedan las últimas semanas", () => {
  const B = Z.build(Array.from({ length: 60 }, (_, w) => ev(w, 1, 1)), at(59, 2));
  assert.equal(B.weeks, Z.MAXW); assert.equal(B.all, 60); assert.equal(B.ev.length, Z.MAXW); assert.equal(B.ev[0].w, 0);
});

test("los anillos nunca se cruzan, ni con muchas operaciones el mismo día", () => {
  const L = []; for (let w = 0; w < 12; w++) for (let i = 0; i < 30; i++) L.push(ev(w, i % 5, i % 3 > 0, 9 + i % 8));
  const R = Z.rings(Z.build(L, at(11, 4)));
  for (let w = 1; w < R.length; w++) R[w].forEach((v, i) => assert.ok(v > R[w - 1][i]));
});

test("se abre donde cumples y se aprieta donde rompes", () => {
  const w = ok => { const R = Z.rings(Z.build([ev(0, 2, ok, 12)], at(0, 4)))[0]; return R[100] - R[0]; }; // miércoles a mediodía = media vuelta
  assert.ok(w(1) > 0 && w(0) < 0 && w(1) - w(0) > 1.5);
});

test("las líneas caben en su cuadro y no tienen números rotos", () => {
  const R = Z.rings(Z.build([ev(0, 1, 1), ev(1, 3, 0), ev(2, 4, 1)], at(2, 4)));
  for (const fit of [true, false]) { const P = Z.paths(R, 100, fit); assert.equal(P.length, 3); P.join(" ").match(/-?[\d.]+/g).map(Number).forEach(v => assert.ok(v >= 0 && v <= 100)); assert.ok(!/NaN/.test(P.join())); }
  assert.equal(Z.paths(R, 100, true, 2).length, 2);
});

/* dos dibujos, a la misma escala: cuánto se separan sus contornos, en % del radio */
const list = f => { const L = []; for (let w = 0; w < 12; w++) for (let i = 0; i < 4; i++) L.push({ t: at(w, (w + i) % 5, 15) + i * 9e5, ok: (w + i) % 4 > 0, k: "EURUSD|buy|" + (i - 1) }); if (f) f(L); return L; };
const draw = L => Z.rings(Z.build(L, at(11, 4)));
const dist = (a, b) => { const x = a[a.length - 1], y = b[b.length - 1], mx = Math.max(...x), my = Math.max(...y); return Math.max(...x.map((v, i) => Math.abs(v / mx - y[i] / my))) * 100; };

test("los mismos datos dan siempre el mismo dibujo, lleguen en el orden que lleguen", () => {
  assert.deepEqual(draw(list()), draw(list())); assert.deepEqual(draw(list(L => L.reverse())), draw(list()));
});

test("una sola decisión distinta en un minuto, un resultado o un mercado cambia el dibujo y se nota", () => {
  for (const i of [0, 20, 47]) for (const f of [e => { e.t += 6e4; }, e => { e.k = "EURUSD|buy|9"; }, e => { e.k = e.k.replace("EURUSD", "XAUUSD"); }]) {
    const d = dist(draw(list()), draw(list(L => f(L[i])))); assert.ok(d > 1.5, `decisión ${i}: ${d.toFixed(1)} %`);
  }
});

test("mil personas con los mismos hábitos y días: ningún dibujo se repite ni se parece demasiado", () => {
  const P = Array.from({ length: 1000 }, (_, p) => { const R = draw(list(L => L.forEach((e, i) => { e.t += ((p * 7919 + i * 104729) % 40) * 6e4; e.k += i === 0 ? p : ""; }))), l = R[R.length - 1], m = Math.max(...l); return l.map(v => v / m); });
  let min = 1; for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) { let d = 0; for (let i = 0; i < 200; i += 5) d = Math.max(d, Math.abs(P[a][i] - P[b][i])); if (d < min) min = d; }
  assert.ok(min > .02, "la pareja más parecida se separa un " + (min * 100).toFixed(1) + " %");
});

test("el dibujo ya hecho no cambia con las decisiones nuevas", () => {
  const a = Z.rings(Z.build(list().slice(0, 40), at(9, 4))), b = draw(list()); assert.deepEqual(a, b.slice(0, 10));
});

test("lejos de un plan roto, los anillos nunca se aprietan", () => {
  const R = draw(list(L => L.forEach(e => { e.ok = true; }))); for (let w = 1; w < R.length; w++) R[w].forEach((v, i) => assert.ok(v - R[w - 1][i] >= .619));
});
