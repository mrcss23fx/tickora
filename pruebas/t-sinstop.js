// Una operación cerrada sin stop (MetaTrader no manda la R): su dinero sale en Calendario, Operaciones, Inicio y su ficha.
const { open } = require("./harness"), { routeAll } = require("./mockcuentas");
(async () => {
  const { browser, ctx, page, errors } = await open({ hash: "#calendario", ls: { "tk-tipseen": 1, "tk-onb-done": 1 } }); await routeAll(ctx);
  const res = [], ok = (c, m, x) => { res.push(!!c); console.log((c ? "OK  " : "NO  ") + m + (c || x == null ? "" : " → " + JSON.stringify(x))); };
  const o = new Date(Date.now() - 9 * 6e4), iso = o.toISOString(), t = { id: "mt5:70001234:1", source: "mt5", account: "70001234", broker: "MetaQuotes", symbol: "EURUSD", side: "sell", volume: .05, open_time: iso, close_time: new Date(+o + 75e3).toISOString(), open_price: 1.0598, close_price: 1.05987, sl: null, tp: null, sl_moved: false, profit: -.33, commission: 0, swap: 0, currency: "EUR", balance_at_open: 10000, risk_money: null, risk_pct: null, r: null, status: "closed", updated_at: iso };
  await ctx.route(/rest\/v1\/trades/, r => r.request().method() === "GET" ? r.fulfill({ json: [t] }) : r.fallback()); await ctx.route(/rest\/v1\/docs/, r => r.request().method() === "GET" ? r.fulfill({ json: [] }) : r.fallback());
  await ctx.route(/rest\/v1\/bridge_keys/, r => r.fulfill({ json: [{ key_hash: "k", created_at: iso, last_seen: new Date().toISOString(), last_info: { version: "2.21", account: "70001234", currency: "EUR", balance: 9999.67 } }] }));
  for (const h of ["#calendario", "#historial", "#inicio", "#op/" + encodeURIComponent(t.id)]) {
    await page.evaluate(x => { location.hash = x; }, h); await page.reload(); await page.waitForFunction(() => window.TKAPP && TKAPP.S.loaded, null, { timeout: 15000 }); await page.waitForTimeout(900);
    const x = await page.innerText("#main"); ok(/−0,33\s€/.test(x), h.slice(0, 11) + " enseña lo que ganó o perdió", x.slice(0, 200)); if (/op\//.test(h)) ok(/Entraste sin stop, así que la R/.test(x), "y explica de dónde sale la R");
  }
  ok(await page.evaluate(() => { const y = TKAPP.S.allTrades[0]; y.r = 1.5; TKAPP.applyAcct(); return y.r; }) === 1.5, "si llega la R de verdad, manda ella");
  const er = errors.filter(x => !/TUNNEL|WebSocket|ERR_|50[03]|frankfurter|Failed to load resource/.test(x)); ok(!er.length, "sin errores", er.slice(0, 3));
  await browser.close(); console.log(res.every(Boolean) ? "TODO BIEN" : "HAY FALLOS");
})().catch(e => { console.log("Error " + e.message.slice(0, 300) + "\nHAY FALLOS"); process.exit(1); });
