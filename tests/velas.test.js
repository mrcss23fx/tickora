/* Función «velas»: futuros en segundos. Sin red: Dukascopy y Yahoo de mentira. */
const test = require("node:test"), assert = require("node:assert");
const NOW = Math.floor(Date.now() / 6e4) * 6e4, LATE = 10 * 6e4, K = 1.0125, spot = t => 21000 + 40 * Math.sin(t / 9e5);
let handler, yahoo1m = true, yahoo5m = true;
global.Deno = { serve: f => { handler = f; } };
global.fetch = async u => {
  const url = String(u), q = new URL(url).searchParams;
  if (url.includes("dukascopy")) {
    const iv = q.get("interval"), to = +q.get("timestamp"), lim = +q.get("limit"), st = { "1SEC": 1e3, "10SEC": 1e4, "1MIN": 6e4, "5MIN": 3e5, "1DAY": 864e5, TICK: 500 }[iv], out = [];
    for (let i = lim, e = Math.floor(to / st) * st; i > 0; i--) { const t = e - i * st, p = iv === "1DAY" ? 21000 : spot(t + st - 1); out.push(iv === "TICK" ? [t, p, p, 1e6] : [t, p, p + 1, p - 1, p, 1]); }
    return new Response(`_callbacks____1(${JSON.stringify(out)});`);
  }
  const p1 = +q.get("period1"), p2 = +q.get("period2"), ts = [], c = [];
  if (q.get("interval") === "1d") for (let d = Math.floor(p1 / 86400) * 86400 + 18000; d < p2; d += 86400) { ts.push(d); c.push(21000 * 1.03); }
  else { const st = parseInt(q.get("interval")) * 60; if (st === 60 ? yahoo1m : yahoo5m) for (let t = Math.ceil(p1 / st) * st; t < p2 && t * 1000 < NOW - LATE; t += st) { ts.push(t); c.push(spot(t * 1000 + st * 1000 - 1) * K); } }
  if (!ts.length) return Response.json({ chart: { result: [{ meta: {}, indicators: { quote: [{}] } }] } });
  return Response.json({ chart: { result: [{ timestamp: ts, indicators: { quote: [{ close: c }] } }] } });
};
const ask = async b => (await handler(new Request("http://x/", { method: "POST", body: JSON.stringify(b) }))).json();
test.before(async () => { await import("../supabase/functions/velas/servidor.ts"); });

test("MNQ en 15 s y 30 s: seguidas, hasta ahora y al nivel del futuro", async () => {
  for (const [tf, ms] of [["15s", 15e3], ["30s", 3e4]]) {
    const r = await ask({ sym: "MNQ1!", tf });
    assert.equal(r.src, "dukascopy-futuro"); assert.equal(r.proxy, "USATECH.IDX/USD"); assert.ok(r.more && r.bars.length > 300, tf + " " + r.bars.length);
    r.bars.forEach((b, i) => { assert.equal(b[0] % ms, 0); if (i) assert.equal(b[0] - r.bars[i - 1][0], ms); assert.ok(Math.abs(b[4] / spot(b[0] + ms) / K - 1) < 2e-4); assert.ok(b[2] >= b[4] && b[3] <= b[4]); });
    assert.ok(Date.now() - r.bars.at(-1)[0] < ms + 2e3);
  }
});
test("lo último (sondeo) tiene el mismo nivel aunque Yahoo llegue 10 minutos tarde", async () => {
  const r = await ask({ sym: "MNQ1!", tf: "15s", last: 1 }); assert.ok(r.bars.length >= 10); const b = r.bars.at(-2); assert.ok(Math.abs(b[4] / spot(b[0] + 15e3) / K - 1) < 2e-4);
});
test("más atrás de 28 días, y si Yahoo no da minutos, se usa el cierre diario", async () => {
  const to = Math.floor((NOW - 200 * 864e5) / 1000), r = await ask({ sym: "MNQ1!", tf: "30s", to }); assert.ok(r.bars.length > 300 && r.bars.at(-1)[0] <= to * 1000); assert.ok(Math.abs(r.bars[50][4] / spot(r.bars[50][0] + 3e4) / 1.03 - 1) < 2e-4);
  yahoo1m = yahoo5m = false; const r2 = await ask({ sym: "MNQ1!", tf: "15s" }); yahoo1m = yahoo5m = true; assert.ok(Math.abs(r2.bars[50][4] / spot(r2.bars[50][0] + 15e3) / 1.03 - 1) < 2e-4);
});
test("si Yahoo se queda sin velas de 1 minuto, el nivel sale de las de 5 y el futuro en 1 minuto no se queda vacío", async () => {
  yahoo1m = false;
  try {
    for (const tf of ["15s", "1m"]) for (const last of [undefined, 1]) { const r = await ask({ sym: "MNQ1!", tf, last }), ms = tf === "1m" ? 6e4 : 15e3, b = r.bars.at(-2); assert.equal(r.src, "dukascopy-futuro"); assert.ok(Math.abs(b[4] / spot(b[0] + ms) / K - 1) < 3e-4, tf); }
  } finally { yahoo1m = true; }
  assert.equal((await ask({ sym: "MNQ1!", tf: "1m" })).src, "yahoo");
});
test("6J va al revés; el trigo, los ticks de futuros y las divisas siguen como estaban", async () => {
  const j = await ask({ sym: "6J1!", tf: "15s" }); j.bars.forEach(b => assert.ok(b[2] >= b[1] && b[3] <= b[1]));
  assert.ok((await ask({ sym: "ZW1!", tf: "15s" })).error); assert.ok((await ask({ sym: "MNQ1!", tf: "100T" })).error);
  const e = await ask({ sym: "EURUSD", tf: "15s" }); assert.equal(e.src, "dukascopy"); assert.ok(!e.proxy && e.bars.length > 300);
});
