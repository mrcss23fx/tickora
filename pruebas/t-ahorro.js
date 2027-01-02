// El precio en vivo de MetaTrader descansa con la página escondida 5 minutos y vuelve al mirar. Supabase es falso.
const { open, bars } = require("./harness"), { routeAll } = require("./mockcuentas");
const res = [], ok = (c, m) => { res.push(!!c); console.log((c ? "OK  " : "NO  ") + m); }, iso = t => new Date(t).toISOString(), D = "70001234", watch = [];
(async () => {
  const init = () => { const T = window.setTimeout, I = window.setInterval; window.__hid = false; window.setTimeout = (f, ms, ...a) => T(f, ms === 300000 ? 1500 : ms, ...a); window.setInterval = (f, ms, ...a) => I(f, ms === 20000 ? 400 : ms, ...a);
    Object.defineProperty(document, "hidden", { get: () => window.__hid }); window.__set = v => { window.__hid = v; document.dispatchEvent(new Event("visibilitychange")); }; };
  const { browser, ctx, page, errors } = await open({ mobile: process.env.MOB === "1", hash: "#inicio", ls: { "tk-tipseen": 1, "tk-onb-done": 1, "tk-tf": "5m" } }); await ctx.addInitScript(init); await routeAll(ctx);
  const key = { key_hash: "k", created_at: "2026-10-30T10:00:00Z", last_seen: iso(Date.now()), last_info: { version: "2.21", account: D, broker: "Prueba", currency: "USD", balance: 1e4, symbols: [{ s: "EURUSD", tv: 1, ts: .00001, vmin: .01, vstep: .01, vmax: 500, d: 5, p: 1.0842 }] } };
  await ctx.route(/supabase\.co\/rest\/v1\/(bridge_keys|bridge_accts|bridge_hist|rpc\/bridge_watch_set)/, r => { const p = new URL(r.request().url()).pathname.split("/v1/")[1];
    if (p === "bridge_keys") return r.fulfill({ json: [key] }); if (p === "bridge_accts") return r.fulfill({ json: [] });
    if (p === "bridge_hist") { const w = watch.filter(x => x.p_req).pop(), j = w ? { req: w.p_req, sym: w.p_sym, tf: w.p_tf, bars: bars("EURUSD", w.p_tf, null, 300) } : null; return r.fulfill({ json: (r.request().headers().accept || "").includes("vnd.pgrst.object") ? j : j ? [j] : [] }); }
    watch.push(JSON.parse(r.request().postData())); return r.fulfill({ json: true }); });
  await page.goto("about:blank"); await page.goto("http://localhost:8123/#analizar"); await page.waitForSelector(".gx-qo .gx-qb", { timeout: 20000 }); await page.waitForTimeout(3500);
  const label = () => page.evaluate(() => TkChart.current.X.st.prov.label), n = async ms => { const a = watch.length; await page.waitForTimeout(ms); return watch.length - a; }, hide = v => page.evaluate(x => window.__set(x), v);
  ok(/Tu MT5 · en vivo/.test(await label()), "el gráfico usa el precio de MetaTrader: " + await label()); ok(await n(1500) >= 2, "mirándolo, se sigue pidiendo");
  await hide(true); ok(await n(900) >= 1, "recién escondida, todavía se pide"); await hide(false); await hide(true); await page.waitForTimeout(1900); ok(await n(1500) === 0, "escondida un rato, deja de pedirse");
  const r0 = watch.filter(x => x.p_req).length; await hide(false); await page.waitForTimeout(2500); ok(watch.filter(x => x.p_req).length > r0, "al volver pide las velas otra vez (sin huecos)"); ok(await n(1500) >= 2 && /Tu MT5 · en vivo/.test(await label()), "y el precio sigue en vivo");
  await page.evaluate(() => TkChart.current.hk.P.list.push({ id: "x", mode: "live", sym: "OTRO", status: "open", at: Date.now() })); await hide(true); await page.waitForTimeout(1900); ok(await n(1500) >= 2, "con una entrada de práctica abierta no descansa"); await page.evaluate(() => { TkChart.current.hk.P.list.length = 0; });
  await hide(false); const bad = errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_|409/.test(e)); ok(!bad.length, "sin errores " + bad.slice(0, 2)); console.log(res.every(Boolean) ? "TODO BIEN" : "HAY FALLOS"); await browser.close();
})().catch(e => { console.log("NO  Error", String(e).slice(0, 600)); process.exit(1); });
