// Más de 1.000 filas: se cargan y se descargan todas (el servidor falso, como Supabase, da 1.000 como mucho por petición); y el saldo cabe en su tarjeta
const fs = require("fs"); const { open } = require("./harness"); const { routeAll } = require("./mockcuentas");
(async () => {
  let ok = true; const chk = (c, m, x) => { console.log((c ? "OK  " : "NO  ") + m + (x !== undefined && !c ? " → " + JSON.stringify(x) : "")); if (!c) ok = false; };
  const { browser, ctx, page } = await open({ hash: "#cuentas", ls: { "tk-tipseen": 1, "tk-onb-done": 1 } });
  await routeAll(ctx); const N = 2300, t0 = Date.now(); let failAt = -1;
  const trades = Array.from({ length: N }, (_, i) => ({ id: "t" + i, source: "mt5", account: "5012345", broker: "FTMO", symbol: "EURUSD", side: "buy", volume: 1, open_time: new Date(t0 - i * 36e5).toISOString(), close_time: new Date(t0 - i * 36e5 + 6e5).toISOString(), open_price: 1.08, close_price: 1.081, sl: 1.079, tp: 1.082, r: 1, profit: 10, status: "closed", currency: "USD", risk_pct: .5 }));
  const sim = Array.from({ length: 1500 }, (_, i) => ({ id: "s" + i, session_id: null, symbol: "EURUSD", tf: "5m", side: "buy", entry_time: new Date(t0 - i * 36e5).toISOString(), entry: 1.08, stop: 1.079, tp: 1.082, exit_time: new Date(t0 - i * 36e5 + 6e5).toISOString(), exit: 1.081, r: 1, created_at: new Date(t0 - i * 36e5).toISOString(), x: { mode: "live" } }));
  const serve = rows => r => { if (r.request().method() !== "GET") return r.fulfill({ status: 204, body: "" }); const u = new URL(r.request().url()), o = +(u.searchParams.get("offset") || 0), l = Math.min(1000, +(u.searchParams.get("limit") || 1000));
    if (o === failAt) return r.fulfill({ status: 500, json: { message: "fallo de prueba" } });
    const p = rows.slice(o, o + l); r.fulfill({ status: 200, json: p, headers: { "content-range": `${o}-${o + p.length - 1}/${rows.length}`, "access-control-expose-headers": "content-range", "access-control-allow-origin": "*" } }); };
  await ctx.route(/\/rest\/v1\/trades/, serve(trades)); await ctx.route(/\/rest\/v1\/sim_trades/, serve(sim));
  await page.reload(); await page.waitForTimeout(4000);
  const n = () => page.evaluate(() => { const S = TKAPP.S; return [S.allTrades.length, new Set(S.allTrades.map(t => t.id)).size, (S.btTrades || []).length]; });
  let c = await n(); chk(c[0] === N && c[1] === N && c[2] === 1500, "se cargan las 2.300 operaciones y las 1.500 de práctica, sin repetir", c);
  for (const w of [1024, 1280, 1440, 1920, 390]) { await page.setViewportSize({ width: w, height: 900 }); await page.waitForTimeout(400);
    const out = await page.evaluate(() => [...document.querySelectorAll(".anums")].flatMap(a => { const r = a.getBoundingClientRect(); return [...a.querySelectorAll("b,small")].filter(e => e.getBoundingClientRect().right > r.right + 1).map(e => e.textContent); })); chk(!out.length, "Cuentas a " + w + " px: nada se sale de su recuadro", out); }
  await page.setViewportSize({ width: 1440, height: 900 }); await page.screenshot({ path: "/tmp/carga-cuentas.png" });
  await page.evaluate(() => { location.hash = "#ajustes"; }); await page.waitForTimeout(1200);
  const [d] = await Promise.all([page.waitForEvent("download"), page.click("#exportBtn")]); const j = JSON.parse(fs.readFileSync(await d.path(), "utf8")).tablas;
  chk(j.trades.length === N && j.sim_trades.length === 1500 && Object.keys(j).length === 8, "«Descargar mis datos» trae todas las filas de las 8 tablas", [j.trades.length, j.sim_trades.length, Object.keys(j)]);
  failAt = 1000; let dl = false; page.on("download", () => { dl = true; }); await page.click("#exportBtn"); await page.waitForTimeout(6000);
  chk(!dl && /No se han podido descargar/.test(await page.textContent("#toast")), "si falla a medias, avisa y no da un archivo incompleto");
  await browser.close(); console.log(ok ? "TODO BIEN" : "HAY FALLOS"); process.exit(ok ? 0 : 1);
})();
