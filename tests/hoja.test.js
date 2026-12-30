const test = require("node:test"), assert = require("node:assert");
require("../hoja-motor.js"); const H = globalThis.TkHoja, th = H.theme(true);
const chart = { t: "velas", x: 100, y: 100, w: 462, h: 250, sym: "NAS100", tf: "5m", d: 1, b: [[100, 110, 90, 105], [105, 120, 100, 101]] };
const lvl = { t: "lvl", x: 100, y: 228, w: 400, c: "morado", v: "Máximo" };
test("lo guardado que no se entiende o es peligroso se quita", () => {
  const h = H.clean({ bg: "x", it: [null, { t: "nada" }, { t: "constructor" }, { t: "rect", x: 0, y: 0, w: "9", h: 1, k: 2 }, { t: "img", x: 0, y: 0, w: 5, h: 5, src: "https://malo/x.png" }, { t: "img", x: 0, y: 0, w: 5, h: 5, src: 'data:image/png;base64,AA"onload="x' }, { t: "text", x: 0, y: 0, w: 90, s: 20, v: " " }, { t: "lvl", x: 0, y: 0, w: 9, c: "url(x)" }] });
  assert.equal(h.bg, "liso"); assert.equal(h.it.length, 1); assert.equal(h.it[0].c, "tinta"); assert.deepEqual(H.clean(null).it, []);
});
test("el texto no puede meter código en la hoja", () => { for (const t of [{ t: "text", x: 0, y: 0, w: 900, s: 20 }, { t: "tag", x: 0, y: 0 }, { t: "zone", x: 0, y: 0, w: 9, h: 9 }]) assert.ok(!/<img/.test(H.draw(Object.assign({ v: "<img src=x>" }, t), th, []))); assert.ok(!/<img/.test(H.html({ it: [{ t: "text", x: 0, y: 0, w: 900, s: 20, v: "<img src=x>" }] }))); });
test("un nivel encima de un gráfico real dice su precio; fuera, no", () => {
  assert.equal(H.yOf(chart, 120), 128); assert.ok(Math.abs(H.priceAt(chart, H.yOf(chart, 103)) - 103) < 1e-9);
  assert.match(H.draw(lvl, th, [chart, lvl]), /Máximo · 105,0/); assert.ok(!/·/.test(H.draw(Object.assign({}, lvl, { y: 900 }), th, [chart, lvl])));
});
test("operación: la R sale de las distancias y el stop no cruza la entrada", () => {
  const p = { t: "pos", x: 0, w: 200, e: 100, s: 140, g: 20 }; assert.equal(H.rr(p), 2);
  assert.ok(H.drag(p, "s", 0, 50).s > 100); assert.ok(H.drag(p, "g", 0, 300).g < 100); const e = H.drag(p, "e", 0, 500).e; assert.ok(e < 140 && e > 20);
  const f = H.flip(p); assert.deepEqual([f.g, f.s, H.rr(f)], [180, 60, 2]);
});
test("mover y volver deja todo igual, sin tocar el original", () => {
  for (const it of [{ t: "pen", w: 3, p: [1, 2, 3, 4] }, { t: "line", x1: 0, y1: 1, x2: 2, y2: 3, w: 2 }, { t: "chan", x1: 0, y1: 1, x2: 2, y2: 3, o: 50 }, lvl, chart, { t: "pos", x: 0, w: 200, e: 100, s: 140, g: 20 }]) { const c = JSON.stringify(it); assert.deepEqual(H.move(H.move(it, 10, -7), -10, 7), it); assert.equal(JSON.stringify(it), c); }
});
test("lo dibujado encima del gráfico va con él", () => { const out = { t: "tag", x: 900, y: 900, v: "HH" }, under = { t: "tag", x: 200, y: 200, v: "LL" }; assert.deepEqual(H.riders([under, chart, lvl, out], chart), [lvl]); });
test("al tocar gana el dibujo antes que el gráfico de debajo, y no lo de dentro de un rectángulo vacío", () => {
  const r = { t: "rect", x: 150, y: 150, w: 200, h: 100, k: 2 };
  assert.equal(H.hit([lvl, chart], 200, 229, 5), lvl); assert.equal(H.hit([chart, r], 250, 190, 5), chart); assert.equal(H.hit([chart, r], 150, 190, 5), r); assert.equal(H.hit([r], 250, 190, 5), r); assert.equal(H.hit([chart], 5, 5, 5), null);
});
test("velas a mano: siguen el recorrido, seguidas y también dibujando hacia atrás", () => {
  const up = [0, 300, 100, 200, 200, 240, 300, 40], a = H.sketch(up), b = H.sketch([300, 40, 200, 240, 100, 200, 0, 300]);
  assert.deepEqual(a, b); assert.equal(a.b.length, 23); assert.ok(a.b.at(-1)[3] > a.b[0][0]);
  a.b.forEach((c, i) => { assert.ok(c[1] >= Math.max(c[0], c[3]) && c[2] <= Math.min(c[0], c[3])); if (i) assert.equal(c[0], a.b[i - 1][3]); }); assert.equal(H.sketch([5, 5, 6, 9]), null);
});
test("texto: se parte por palabras, respeta los saltos y una palabra larguísima no se sale", () => {
  H.setMeasure((t, s) => t.length * 10); const w = v => H.wrap({ v, s: 10, w: 100 });
  assert.deepEqual(w("hola que tal estas\n\nfin"), ["hola que", "tal estas", "", "fin"]); assert.deepEqual(w("a".repeat(23)), ["a".repeat(10), "a".repeat(10), "aaa"]);
});
test("el trazo se aligera sin cambiar de forma", () => { const p = []; for (let i = 0; i <= 100; i++) p.push(i, 0); p.push(100, 50); assert.deepEqual(H.simplify(p, .4), [0, 0, 100, 0, 100, 50]); });
test("el resumen para el buscador lleva el texto y los gráficos", () => { assert.match(H.html({ it: [chart, lvl] }), /Máximo.*NAS100 · 5m/); assert.match(H.html({ it: [{ t: "pen", w: 2, p: [0, 0] }] }), /dibujos/); assert.equal(H.html({ it: [] }), ""); });
test("el resultado de estirar por una esquina respeta la proporción en imágenes", () => { const i = { t: "img", x: 0, y: 0, w: 100, h: 50, src: "" }, n = H.drag(i, "se", 200, 60); assert.deepEqual([n.w, n.h], [200, 100]); const m = H.drag(i, "nw", 50, 25); assert.deepEqual([m.x, m.y, m.w], [50, 25, 50]); });
test("color de la hoja: cualquiera, y lo escrito siempre se lee encima", () => {
  const L = c => { const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, con = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  Object.keys(H.PAPERS).concat("#808080", "#ff0000", "#777777", "#ffff00").forEach(k => { const t = H.themeOf(k, true); assert.ok(con(t.paper, t.col("tinta")) >= 4, k); });
  Object.keys(H.PAPERS).forEach(k => { const t = H.themeOf(k, true); Object.keys(H.COL).forEach(c => assert.ok(con(t.paper, t.col(c)) >= 3, k + " " + c + " " + con(t.paper, t.col(c)).toFixed(2))); });
  assert.equal(H.clean({ paper: "#12ab34" }).paper, "#12ab34"); for (const p of ["red;x", "constructor", "#12345", 7]) assert.equal(H.clean({ paper: p }).paper, "app");
});
test("lisa de entrada; los puntos de las primeras hojas se quitan y los elegidos ahora se quedan", () => { assert.equal(H.clean({}).bg, "liso"); assert.equal(H.clean({ v: 1, bg: "puntos" }).bg, "liso"); assert.equal(H.clean({ v: 1, bg: "rayas" }).bg, "rayas"); assert.equal(H.clean({ v: 2, bg: "puntos" }).bg, "puntos"); });

/* guías, imán y alinear */
const cj = (x, y, w, h) => ({ x, y, w, h }), rc = (x, y, w, h) => H.cleanItem({ t: "dib", n: "tkRect", p: [x, y, x + w, y + h], c: "tinta", e: {} });
test("guías: se pega a la izquierda y deja la separación justa debajo", () => {
  const k = H.snap(cj(103, 144 + H.GAP - 4, 50, 20), [cj(100, 100, 200, 40)], 7);
  assert.equal(k.dx, -3); assert.equal(144 + H.GAP - 4 + k.dy, 140 + H.GAP); assert.ok(k.g.length >= 2);
});
test("guías: lejos de todo no mueve nada", () => { const k = H.snap(cj(400, 400, 50, 20), [cj(100, 100, 200, 40)], 7); assert.deepEqual([k.dx, k.dy, k.g.length], [0, 0, 0]); });
test("alinear a la izquierda y repartir en columna", () => {
  const L = [rc(0, 0, 100, 20), rc(30, 50, 60, 20), rc(10, 130, 80, 20)], a = H.align(L, "l"); assert.deepEqual(L.map((i, k) => i.p[0] + a[k][0]), [0, 0, 0]);
  const c = H.align(L, "col"), y = L.map((i, k) => i.p[1] + c[k][1]); assert.ok(Math.abs((y[1] - y[0]) - (y[2] - y[1])) < 1e-6);
});
test("un dibujo del gráfico raro no entra al abrir la hoja", () => {
  assert.equal(H.cleanItem({ t: "dib", n: "<img>", p: [0, 0, 1, 1] }), null); assert.equal(H.cleanItem({ t: "dib", n: "segment", p: [0, 0, 1] }), null); assert.equal(H.cleanItem({ t: "dib", n: "segment", p: [0, NaN, 1, 2] }), null);
  const i = H.cleanItem({ t: "dib", n: "segment", p: [0, 0, 1, 1], c: "morado", e: { text: "hola", width: 3 } }); assert.equal(i.e.text, "hola"); assert.equal(i.e.width, 3);
});
