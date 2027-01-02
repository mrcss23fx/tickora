// Precios al instante (precios.js) con fuentes falsas: rellena lo que falta, mueve la vela, reserva al caerse, futuros, lista.
// Uso: node t-precios.js [MOB=1]. Fuera del horario de mercado se simula un martes a las 16:00 de Madrid.
const { open } = require("./harness"), fs = require("fs"), MOB = !!process.env.MOB; let bad = 0;
const ok = (n, v, x) => { if (!v) bad++; console.log(v ? "bien" : "MAL ", n, x !== undefined ? JSON.stringify(x) : ""); };
const init = () => {
  const R = Date, d0 = R.UTC(2026, 11, 29, 15, 0, 20) - R.now(); class D extends R { constructor(...a) { a.length ? super(...a) : super(R.now() + d0); } static now() { return R.now() + d0; } } window.Date = D; // martes con todo abierto
  const Real = window.WebSocket; window.__ws = []; window.TK_TICKS = { subs: [], subscribe(sym, fn) { const o = { sym, fn, off: false }; this.subs.push(o); return () => { o.off = true; }; } };
  window.WebSocket = function (url) { if (!/binance|kraken|hyperliquid/.test(url)) return new Real(url); const o = { url, sent: [], send(x) { o.sent.push(JSON.parse(x)); }, close() { o.dead = 1; o.onclose && o.onclose({}); } }; window.__ws.push(o); if (!window.__down) setTimeout(() => o.onopen && o.onopen(), 20); else setTimeout(() => o.close(), 20); return o; };
  window.__px = 1.08; // las velas de siempre valen el doble de «nivel» que las rápidas: así se ve que se corrige
  window.__kr = p => __ws.filter(w => /kraken/.test(w.url) && !w.dead).forEach(w => w.onmessage({ data: JSON.stringify({ channel: "ticker", data: [{ symbol: "EUR/USD", bid: p, ask: p, timestamp: new Date().toISOString() }] }) }));
  window.__hl = p => __ws.filter(w => /hyperliquid/.test(w.url) && !w.dead).forEach(w => w.onmessage({ data: JSON.stringify({ channel: "bbo", data: { coin: "xyz:XYZ100", time: Date.now(), bbo: [{ px: p }, { px: p }] } }) }));
};
(async () => {
  const NOW = () => Date.UTC(2026, 11, 29, 15, 0, 20) + (Date.now() - t0); let t0 = Date.now(); const LAG = 7;
  const serie = (n, lag, k) => { const e = Math.floor(NOW() / 6e4) - lag; return Array.from({ length: n }, (_, i) => { const m = e - n + 1 + i, c = (1.08 + Math.sin(m / 9) * 0.001) * k, o = (1.08 + Math.sin((m - 1) / 9) * 0.001) * k; return [m * 6e4, o, Math.max(o, c), Math.min(o, c), c, 100]; }); };
  const { browser, ctx, page, errors } = await open({ mobile: MOB, precios: true, init, ls: { "tk-tf": '"1m"', "tk-ansym": '"EURUSD"', "tk-watch": { open: !MOB, list: ["EURUSD", "GER40"] } }, hash: "#plan" });
  t0 = await page.evaluate(() => Date.now()).then(d => Date.now() - (d - Date.UTC(2026, 11, 29, 15, 0, 20)));
  await ctx.route("**/functions/v1/velas", async r => { const b = JSON.parse(r.request().postData() || "{}"); if (b.catalog) return r.fallback(); if (b.quotes) return r.fulfill({ json: { q: Object.fromEntries(b.quotes.map(s => [s, { last: 1.08, chg: 1, t: NOW(), digits: 5 }])) } });
    const fut = /!$/.test(b.sym), lag = fut ? 10 : LAG, k = fut ? 26000 : 1, L = serie(b.last ? 120 : 600, lag, k); return r.fulfill({ json: { bars: b.to ? [] : L, more: false, src: fut ? "yahoo" : "dukascopy", delayed: fut, digits: fut ? 2 : 5, asof: 0 } }); });
  await ctx.route("https://api.kraken.com/**", r => r.fulfill({ json: { result: { XX: serie(720, 0, 0.9995).map(b => [b[0] / 1000, ...b.slice(1, 5).map(String), "0", String(b[5])]), last: 1 } } }));
  await ctx.route("https://api.hyperliquid.xyz/**", r => r.fulfill({ json: serie(300, 0, 25750).map(b => ({ t: b[0], o: b[1], h: b[2], l: b[3], c: b[4], v: b[5] })) }));
  await page.evaluate(() => { location.hash = "#analizar"; }); await page.waitForSelector(".gx-src", { state: "attached", timeout: 15000 }); await page.waitForTimeout(4500);
  const st = () => page.evaluate(() => { const X = TkChart.current.X, L = X.ch.getDataList(), b = L[L.length - 1]; let gap = 0; for (let i = L.length - 20; i < L.length; i++) if (L[i].timestamp - L[i - 1].timestamp !== 6e4) gap++; return { min: (Date.now() - b.timestamp) / 6e4, gap, c: b.close, h: b.high, lab: X.st.prov.label, slow: TK_TICKS.subs.filter(s => !s.off).length, n: L.length, src: document.querySelector(".gx-src").textContent }; });
  let a = await st(); ok("llega hasta el minuto de ahora, sin huecos", a.min < 1.2 && a.gap === 0, a); ok("dice de dónde sale", /^En vivo · Kraken$/.test(a.lab)); ok("no usa el precio lento", a.slow === 0);
  await page.evaluate(() => __kr(1.0830 * 0.9995)); await page.waitForTimeout(700); let b = await st(); ok("la vela se mueve al momento y en su nivel", Math.abs(b.c - 1.083) < 2e-5, b.c);
  const ms = await page.evaluate(() => { const L = () => { const d = TkChart.current.X.ch.getDataList(); return d[d.length - 1].close; }, t = performance.now(); __kr(1.0831 * 0.9995); return Math.abs(L() - 1.0831) < 2e-5 ? performance.now() - t : 999; }); ok("desde que llega el precio hasta la vela, menos de 20 ms", ms < 20, +ms.toFixed(1)); await page.waitForTimeout(100);
  await page.evaluate(() => { __kr(1.0850 * 0.9995); __kr(1.0835 * 0.9995); }); await page.waitForTimeout(1300); b = await st(); ok("no pierde la mecha entre dos precios", Math.abs(b.h - 1.085) < 2e-5 && Math.abs(b.c - 1.0835) < 2e-5, [b.h, b.c]);
  if (!MOB) { const w = await page.evaluate(() => [...document.querySelectorAll("#wlList .wl-row")].map(x => x.innerText.replace(/\s+/g, " "))); ok("la lista va a la vez que el gráfico", /1,08350/.test(w[0] || ""), w); }
  await page.screenshot({ path: `/tmp/precios-${MOB ? "movil" : "ordenador"}.png` });
  // futuro: calculado con Hyperliquid
  await page.evaluate(() => TkChart.current.setSymbol("NQ1!")); await page.waitForTimeout(4500); a = await st(); ok("el futuro llega a ahora y lo dice", a.min < 1.2 && a.gap === 0 && /calculado con Hyperliquid/.test(a.lab), a);
  await page.evaluate(() => __hl(25750 * 1.09)); await page.waitForTimeout(700); b = await st(); ok("el futuro se mueve en su nivel", Math.abs(b.c - 26000 * 1.09) < 1, b.c);
  // el mismo futuro con la fuente más rápida (Binance); Hyperliquid era la de reserva
  await ctx.route(/fapi\.binance\.com\/fapi\/v1\/klines\?symbol=QQQUSDT/, r => r.fulfill({ json: serie(300, 0, 620).map(b => [b[0], ...b.slice(1, 5).map(String), String(b[5])]) })); await page.evaluate(() => TkChart.current.setSymbol("MNQ1!")); await page.waitForTimeout(4500); a = await st(); ok("el MNQ va con Binance", /calculado con Binance/.test(a.lab) && a.gap === 0, a);
  const ms2 = await page.evaluate(() => { const L = () => { const d = TkChart.current.X.ch.getDataList(); return d[d.length - 1].close; }, t = performance.now(), p = 620 * 1.085; __ws.filter(w => /fstream.*public/.test(w.url) && !w.dead).forEach(w => w.onmessage({ data: JSON.stringify({ data: { e: "bookTicker", s: "QQQUSDT", b: p, a: p, T: Date.now(), E: Date.now() } }) })); return [Math.abs(L() - 26000 * 1.085) < 1 ? performance.now() - t : 999, L()]; }); ok("y su vela se mueve en menos de 20 ms", ms2[0] < 20, ms2);
  // se cae todo: vuelve al precio de siempre
  await page.evaluate(() => TkChart.current.setSymbol("EURUSD")); await page.waitForTimeout(4000); await ctx.unroute("https://api.kraken.com/**"); await page.evaluate(() => { window.__down = 1; __ws.slice().forEach(w => !w.dead && w.close()); });
  await page.waitForTimeout(12000); a = await st(); ok("si las fuentes rápidas se caen, sigue con la de siempre", a.slow === 1, a);
  const E = errors.filter(e => !/503|Failed to load|WebSocket connection/.test(e)); ok("sin errores", !E.length, E.slice(0, 4)); await browser.close(); console.log(bad ? bad + " MAL" : "todo bien"); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
