const test = require("node:test"), assert = require("node:assert"), O = require("../operar-motor.js");
const L = (...s) => s.map(x => Array.isArray(x) ? { s: x[0], p: x[1] } : { s: x });
const name = (l, s, p) => { const r = O.symFor(l, s, p); return r && r.s; };
test("encuentra el mercado en tu bróker aunque se llame distinto", () => {
  assert.equal(name(L("EURUSD", "EURUSD.r"), "EURUSD"), "EURUSD"); assert.equal(name(L("EURUSD.r", "GBPUSD.r"), "EURUSD"), "EURUSD.r");
  assert.equal(name(L("US100.cash", "US500.cash"), "NAS100"), "US100.cash"); assert.equal(name(L("USTEC", "XAUUSDm"), "NAS100"), "USTEC"); assert.equal(name(L("GOLD"), "XAUUSD"), "GOLD");
  assert.equal(name(L("AMD", "NVDA"), "NVDA.US"), "NVDA");
});
test("si hay dudas, no elige", () => {
  assert.equal(name(L("EURUSD.a", "EURUSD.b"), "EURUSD"), null); assert.equal(name(L("NQ100"), "NQ1!"), null, "un futuro no es el índice del bróker");
  assert.equal(name(L("US500"), "US50"), null); assert.equal(name(L("GER40"), "GE"), null); assert.equal(name(L("GBPUSD"), "EURUSD"), null);
  assert.equal(name(L(["US30.cash", 4800]), "US30", 48000), null, "el precio no se parece"); assert.equal(name(L(["US30.cash", 48100]), "US30", 48000), "US30.cash");
});
test("la mitad respeta el paso y el mínimo del bróker", () => {
  const fx = { vmin: .01, vstep: .01 }, idx = { vmin: .1, vstep: .1 }, uno = { vmin: 1, vstep: 1 };
  assert.equal(O.half(.3, fx), .15); assert.equal(O.half(.05, fx), .02); assert.equal(O.half(.01, fx), 0);
  assert.equal(O.half(.1, idx), 0, "antes se pedía 0,05 y el programa cerraba la posición entera"); assert.equal(O.half(.3, idx), .1); assert.equal(O.half(3, uno), 1); assert.equal(O.half(1, uno), 0);
});
test("el lote se redondea hacia abajo y nunca por debajo del mínimo", () => {
  assert.equal(O.step(.129, { vmin: .01, vstep: .01 }), .12); assert.equal(O.step(.05, { vmin: .1, vstep: .1 }), 0); assert.equal(O.step(900, { vmin: .01, vstep: .01, vmax: 500 }), 500);
});
test("el dinero en juego sale del lote de verdad", () => {
  const eur = { ts: .00001, tv: 1 }; assert.equal(Math.round(O.cash(eur, 1.1, 1.098, 1)), 200); assert.equal(O.cash(null, 1, 2, 1), null);
});
test("marcos: el mayor que no pase del tuyo", () => {
  assert.equal(O.tfNear("5m", O.WATCH), "5m"); assert.equal(O.tfNear("2h", O.WATCH), "1h"); assert.equal(O.tfNear("45m", O.WATCH), "30m"); assert.equal(O.tfNear("10s", O.DIARY), "1m"); assert.equal(O.tfNear("100T", O.DIARY), "1m");
  assert.equal(O.tfNear("10m", O.DIARY), "5m"); assert.equal(O.tfNear("1M", O.DIARY), "1w");
});
test("las entradas de práctica se juntan entre el móvil y el ordenador", () => {
  const a = { id: "a", stop: 1, rev: 10, at: 50 }, b = { id: "b", stop: 2, rev: 20 };
  assert.deepEqual(O.mergePos([a], [a], {}), { list: [a], changed: false }); let r = O.mergePos([a], [b], {}); assert.equal(r.list.length, 2); assert.equal(r.list[1].at, 20);
  r = O.mergePos([a], [{ id: "a", stop: 3, rev: 90 }], {}); assert.equal(r.list[0].stop, 3); assert.equal(r.list[0].at, 90, "no mira velas de antes de mover el stop");
  assert.equal(O.mergePos([{ id: "a", stop: 9, rev: 99 }], [a], {}).list[0].stop, 9); assert.deepEqual(O.mergePos([a, b], [a, b], { a: 1 }).list.map(x => x.id), ["b"], "la cerrada no vuelve");
});
test("avisa antes de pasar la pérdida máxima de la cuenta", () => {
  const ftmo = { size: 100000, day: "5", dayU: "%", max: "10", maxU: "%", bal: 100000, net: 0, atStops: 0, one: 500 };
  const f = o => O.limits(Object.assign({}, ftmo, o));
  assert.equal(f({ risk: 500 }), null); assert.equal(f({ risk: 5000 }), null, "justo en el límite aún vale"); assert.equal(f({ risk: 5100 }).k, "day");
  assert.deepEqual(f({ bal: 95600, net: -4400, risk: 700 }), { k: "day", left: 600, risk: 700 }); assert.equal(f({ bal: 95600, net: -4400, risk: 500 }), null);
  assert.equal(f({ bal: 95600, net: -4400, atStops: -400, risk: 500 }).left, 200, "cuenta lo que ya arriesgas abierto"); assert.equal(f({ bal: 90300, net: 0, risk: 500 }).k, "max");
  assert.equal(f({ bal: 90000, net: 0, risk: 1 }).left, 0); assert.equal(O.limits({ bal: 1000, risk: 900 }), null, "sin límites puestos no dice nada");
  assert.equal(O.limits({ bal: 9900, net: -100, one: 50, day: 2, dayU: "R", risk: 50 }).k, "day", "también en R");
});
test("el nombre del bróker, dicho como en Tickora", () => {
  const K = ["EURUSD", "XAUUSD", "NAS100", "MNQ1!", "ES1!", "NVDA.US", "GBPJPY"], f = s => O.mktOf(s, x => K.includes(x));
  assert.equal(f("EURUSD"), "EURUSD"); assert.equal(f("EURUSD.r"), "EURUSD"); assert.equal(f("GBPJPYm"), "GBPJPY"); assert.equal(f("US100.cash"), "NAS100"); assert.equal(f("USTEC"), "NAS100");
  assert.equal(f("GOLD"), "XAUUSD"); assert.equal(f("XAUUSD.pro"), "XAUUSD"); assert.equal(f("MNQH7"), "MNQ1!"); assert.equal(f("ESZ26"), "ES1!"); assert.equal(f("NVDA.US"), "NVDA.US"); assert.equal(f("US500"), "US500"); assert.equal(f("RAROUSD"), "RAROUSD");
});
test("céntimos: reconoce las cuentas en USC y EUC, y no toca las demás", () => {
  assert.deepEqual(O.unit("USC"), { cur: "USD", k: 100 }); assert.deepEqual(O.unit("euc"), { cur: "EUR", k: 100 });
  assert.deepEqual(O.unit("USD"), { cur: "USD", k: 1 }); assert.deepEqual(O.unit(""), { cur: "", k: 1 }); assert.equal(O.isCent("USDC"), false, "USDC es una criptomoneda, no céntimos");
});
