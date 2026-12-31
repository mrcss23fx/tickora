const test = require("node:test"), assert = require("node:assert"); require("../codigo-motor.js"); const P = globalThis.TkPine;
const H = 'indicator("x", overlay = true)\n', B = P.sample(400), near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-8, `${m || ""} ${a} ≠ ${b}`);
const run = (c, bars, I, env) => { const r = P.check(H + c, bars || B, I, env); assert.ok(r.ok, r.err && `línea ${r.err.line}: ${r.err.m}`); return r; }, err = c => { const r = P.check(H + c, B); assert.ok(!r.ok, "tenía que fallar: " + c); return r.err; };
const val = (c, i = B.length - 1) => run(`plot(${c})`).out[0].a[i];
const cl = B.map(b => b.close), N = B.length, mean = (a, n, i) => a.slice(i - n + 1, i + 1).reduce((x, y) => x + y, 0) / n;

test("las cuentas básicas salen como a mano", () => {
  near(val("ta.sma(close, 20)"), mean(cl, 20, N - 1)); assert.strictEqual(run("plot(ta.sma(close, 20))").out[0].a[18], null);
  let e = mean(cl, 9, 8); for (let i = 9; i < N; i++) e = cl[i] * .2 + e * .8; near(val("ta.ema(close, 9)"), e);
  near(val("close[3] - close"), cl[N - 4] - cl[N - 1]); near(val("(high + low)[1]"), B[N - 2].high + B[N - 2].low);
  near(val("ta.highest(10)"), Math.max(...B.slice(-10).map(b => b.high))); near(val("math.sum(volume, 3)"), B.slice(-3).reduce((s, b) => s + b.volume, 0));
  near(val("1 + 2 * 3 - 4 / 2"), 5); near(val("-2 * -3 % 4"), 2); near(val("true and not false ? 1 : 2"), 1); near(val("nz(na, 7)"), 7); near(val("bar_index"), N - 1);
});
test("frases, funciones con memoria propia, var, bucles y listas", () => {
  const r = run(`f(x, n = 2) =>
    a = ta.sma(x, n)
    a + 0
plot(f(close) - f(open, 5))
var c = 0
if close > open
    c += 1
else if close < open
    c -= 1
plot(c)
var l = array.new<float>(0)
l.push(close)
if l.size() > 4
    l.shift()
plot(l.avg())
s = 0
for i = 1 to 10
    if i % 2 == 0
        continue
    if i > 7
        break
    s += i
plot(s)
k = switch
    close > 1e9 => 1
    => 2
plot(k +
     1)
[m, g, h] = ta.macd(close, 12, 26, 9)
plot(m - g - h)`), v = r.out.map(o => o.a[N - 1]);
  near(v[0], mean(cl, 2, N - 1) - mean(B.map(b => b.open), 5, N - 1)); near(v[1], B.reduce((s, b) => s + Math.sign(b.close - b.open), 0)); near(v[2], mean(cl, 4, N - 1)); near(v[3], 16); near(v[4], 3); near(v[5], 0);
});
test("lo de las versiones antiguas también se entiende", () => { const r = P.check('study("v", overlay=true)\nn = input(title="Len", type=input.integer, defval=14, minval=1)\nplot(sma(close, n), color=red, transp=50)', B); assert.ok(r.ok); assert.strictEqual(r.out[0].c[N - 1], "rgba(242,54,69,0.5)"); assert.deepStrictEqual([r.inputs[0].id, r.inputs[0].t, r.inputs[0].d, r.inputs[0].min], ["u_len", "int", 14, 1]); });
test("los ajustes se leen y mandan", () => { const c = 'n = input.int(5, "Velas", minval = 2, maxval = 50, group = "Uno")\nt = input.string("a", "Tipo", options = ["a", "b"])\ns = input.source(close, "Fuente")\nplot(t == "b" ? n : 0)\nplot(s)';
  const r = run(c, B, { u_velas: 999, u_tipo: "b", u_fuente: "high" }); near(r.out[0].a[N - 1], 50); near(r.out[1].a[N - 1], B[N - 1].high); near(run(c, B, { u_tipo: "<script>" }).out[0].a[5], 0); near(run(c, B, { u_fuente: cl.map(x => x * 2) }).out[1].a[7], cl[7] * 2); });
test("precio a precio da lo mismo que calcularlo todo de golpe", () => {
  const codes = ["plot(ta.rsi(close, 14))\nplot(ta.sar(0.02, 0.02, 0.2))\n[a, d] = ta.supertrend(3, 10)\nplot(a)\nplot(d)\n[p, m, x] = ta.dmi(14, 14)\nplot(x)", "var h = 0.0\nh := math.max(h, high)\nplot(h)\nplot(ta.barssince(ta.crossover(close, ta.ema(close, 9))))\nplot(ta.valuewhen(close > open, high, 2))\nplot(ta.cum(close))\nplot(ta.vwap)", "var a = array.new<float>()\na.push(close)\nplot(a.size())", 'plot(request.security("", "60", ta.sma(close, 3)))', "plot(last_bar_index - bar_index)", "if bar_index % 7 == 0\n    ta.sma(close, 3)\nplot(bar_index % 3 == 0 ? ta.ema(close, 5) : close)"];
  codes.forEach(c => { const ast = P.parse(H + c), inc = new P.Run(ast, {}, {}); inc.update(B.slice(0, 200)); inc.dur = 0;
    for (let n = 200; n < 230; n++) { const L = B.slice(0, n + 1), z = Object.assign({}, B[n], { close: B[n].open, high: B[n].open + .1, low: B[n].open - .1 }); inc.update(L.slice(0, n).concat(z)); inc.dur = 0; inc.update(L); inc.dur = 0; }
    inc.update(B.slice(0, 215)); inc.dur = 0; inc.update(B.slice(0, 260)); // vuelve atrás (reproducción) y sigue
    const all = new P.Run(ast, {}, {}); all.update(B.slice(0, 260)); inc.rt.out.forEach((o, j) => { const w = all.rt.out[j].a; assert.strictEqual(o.a.length, w.length); o.a.forEach((v, i) => { if (v == null || w[i] == null) assert.strictEqual(v, w[i], `${c} · vela ${i}`); else near(v, w[i], `${c} · vela ${i}`); }); }); });
});
test("otro marco: solo se ve lo que ya ha pasado", () => { const r = run('plot(request.security(syminfo.tickerid, "60", close))'), a = r.out[0].a; near(a[11], cl[11]); near(a[12], cl[11]); near(a[22], cl[11]); near(a[23], cl[23]); assert.strictEqual(a[5], null); assert.match(err('plot(request.security("AAPL", "60", close))').m, /mercado del gráfico/); });
test("dibujos: se crean, se cambian, se borran y tienen tope", () => { const r = run('var line l = na\nline.delete(l)\nl := line.new(bar_index - 5, low, bar_index, high, color = color.red)\nl.set_width(3)\nlabel.new(bar_index, high, "v" + str.tostring(close, "#.#"))'); const D = r.run.rt.draws; assert.strictEqual(D.filter(d => d.t === "line").length, 1); assert.strictEqual(D.find(d => d.t === "line").o.width, 3); assert.strictEqual(D.filter(d => d.t === "label").length, 50); });
test("los fallos dicen la línea y qué pasa", () => {
  assert.deepStrictEqual([err("x = 1\nplot(clos)").line, /clos/.test(err("plot(clos)").m)], [3, true]); assert.match(err("plot(sma2(close))").m, /sma2/); assert.match(err("plot((close)").m, /paréntesis/); assert.match(err("x = 1\nx = 2\nplot(x)").m, /:=/); assert.match(err("if close > 1\nplot(close)").m, /4 espacios/); assert.match(err("if true\n    plot(close)").m, /fuera de/); assert.match(err("plot(close[-1])").m, /futuro/); assert.match(err("f(x) => f(x)\nplot(f(1))").m, /sí misma/);
  assert.match(P.check('strategy("x")\nplot(close)').err.m, /estrategia/); assert.match(P.check("plot(close)").err.m, /indicator/); assert.match(err("x = 1").m, /no pinta nada/); assert.ok(!P.check("").ok); assert.ok(!P.check(null).ok);
});
test("el código no llega a nada de fuera", () => {
  globalThis.localStorage2 = { robado: 1 };
  ["window", "globalThis", "document", "localStorage2", "fetch", "eval", "constructor", "__proto__", "this", "process", "close.constructor", "close.__proto__", '"a".constructor', "ta.constructor", "math.__proto__", "array.prototype", "input.constructor"].forEach(w => { assert.ok(!P.check(H + `plot(${w})`).ok || w === "input.constructor" && P.check(H + `plot(${w})`).out[0].a.every(v => v == null), w); });
  ['eval("1")', 'Function("return 1")()', 'fetch("https://x")', "toString()", "hasOwnProperty(1)", "ta.toString()", "math.valueOf()", 'close.constructor("return 1")()', "array.constructor()", "array.new<float>().constructor()", 'array.from(1).__defineGetter__("a", 1)', "import(1)", "require(1)"].forEach(w => assert.ok(!P.check(H + `x = ${w}\nplot(close)`).ok, w));
  const r = P.check(H + "constructor = 1\n__proto__ = 2\ntoString = 3\nplot(constructor + __proto__ + toString)"); assert.ok(r.ok, r.err && r.err.m); near(r.out[0].a[3], 6); assert.strictEqual({}.a, undefined);
});
test("topes de tiempo, memoria y tamaño", () => {
  const t = Date.now(); assert.match(P.check(H + "while true\n    x = 1\nplot(close)", B, null, { budget: 200 }).err.m, /tarda demasiado/); assert.match(P.check(H + "s = 0\nfor i = 0 to 1e12\n    s += 1\nplot(s)", B, null, { budget: 200 }).err.m, /tarda demasiado/); assert.ok(Date.now() - t < 3000);
  assert.match(err('var s = "a"\ns := s + s\nplot(close)').m, /demasiado largo/); assert.match(err("a = array.new<float>(1e9)\nplot(close)").m, /tamaño/); assert.match(err('x = str.repeat("a", 1e9)\nplot(close)').m, /largo/); assert.match(err("plot(ta.sma(close, 1e7))").m, /5000/); assert.ok(!P.check(H + "plot(" + "(".repeat(5000) + "1" + ")".repeat(5000) + ")").ok); assert.ok(!P.check(H + "x = " + "-".repeat(9000) + "1\nplot(x)").ok);
});
