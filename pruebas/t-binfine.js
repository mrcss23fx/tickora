// Cripto (Binance): 5 segundos (de velas de 1 s), 100 ticks y 1000 rangos con operaciones de prueba.
const { open } = require("./harness");
const init = () => { const Real = window.WebSocket; window.__ws = []; window.WebSocket = function (url) { if (!/binance/.test(String(url))) return new Real(url); const o = { url, readyState: 1, send() {}, close() { o.readyState = 3; }, onmessage: null, onclose: null }; window.__ws.push(o); return o; }; };
(async () => {
  const { browser, ctx, page, errors } = await open({ mobile: false, hash: "#analizar", init, ls: { "tk-onb-done": 1, "tk-hint-boleto": 1 } });
  const now = Date.now(); let id0 = 5000000;
  await ctx.route(/data-api\.binance\.vision\/api\/v3\/klines/, r => { const u = new URL(r.request().url()), iv = u.searchParams.get("interval"), end = +(u.searchParams.get("endTime") || now), ms = iv === "1s" ? 1000 : 300000, out = []; let p = 96500;
    for (let i = 999; i >= 0; i--) { const t = Math.floor(end / ms) * ms - i * ms; const o = p, c = o + Math.sin(i / 9) * 3; out.push([t, String(o), String(Math.max(o, c) + 1), String(Math.min(o, c) - 1), String(c), "0.5"]); p = c; } r.fulfill({ json: out }); });
  await ctx.route(/data-api\.binance\.vision\/api\/v3\/aggTrades/, r => { const u = new URL(r.request().url()), from = u.searchParams.get("fromId"), start = from != null ? +from : id0 - 1000, out = [];
    for (let k = 0; k < 1000; k++) { const a = start + k; if (a >= id0) break; out.push({ a, p: String(96500 + Math.sin(a / 50) * 40), q: "0.01", T: now - (id0 - a) * 80, m: a % 2 === 0 }); } r.fulfill({ json: out }); });
  await page.waitForSelector(".g3-bot", { timeout: 15000 }); await page.waitForTimeout(1500);
  await page.evaluate(() => TkChart.current.X.opts.onSymbol("BTCUSDT")); await page.waitForTimeout(1500);
  for (const tf of ["5s", "100T", "1000R"]) {
    await page.evaluate(k => TkChart.current.X.setTf(k), tf); await page.waitForTimeout(2000);
    const r = await page.evaluate(() => { const X = TkChart.current.X, L = X.ch.getDataList(); return { tf: X.st.tf, prov: X.st.prov.id, n: L.length, dif: L.slice(-4).map((b, i, a) => i ? b.timestamp - a[i - 1].timestamp : 0).slice(1), rango: L.slice(1, -1).slice(-5).map(b => +(b.high - b.low).toFixed(2)), ws: window.__ws.filter(w => w.readyState === 1).map(w => w.url.split("/").pop()).slice(-2), msg: (document.querySelector(".gx-msg") || {}).textContent }; });
    console.log(tf + ":", JSON.stringify(r));
  }
  // en vivo: 150 operaciones por el WebSocket de aggTrade → velas de 1000 rangos (10 $) nuevas si el precio sube 30 $
  const lv = await page.evaluate(async () => { const X = TkChart.current.X, n0 = X.ch.getDataList().length, w = window.__ws.filter(x => x.readyState === 1 && /aggTrade/.test(x.url)).pop(); let t = Date.now() + 500;
    for (let i = 0; i < 150; i++) { t += 20; w.onmessage({ data: JSON.stringify({ e: "aggTrade", T: t, p: String(96540 + i * 0.2), q: "0.01" }) }); }
    await new Promise(r => setTimeout(r, 2500)); const L = X.ch.getDataList(); return { antes: n0, despues: L.length, cierre: L[L.length - 1].close }; });
  console.log("1000R en vivo:", JSON.stringify(lv), lv.despues > lv.antes ? "bien" : "MAL");
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_|503/.test(e)).slice(0, 5));
  await browser.close();
})();
