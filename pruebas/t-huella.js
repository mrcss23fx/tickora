// Huella de volumen: divisas (función «velas» fp simulada) y cripto (velas de Binance con compras del agresor y operaciones en vivo).
const { open, bars } = require("./harness");
const SUPA = "https://xsvezicjksfrklwjskfv.supabase.co";
const wsInit = () => { const Real = window.WebSocket; window.__ws = []; window.WebSocket = function (url) { if (!/binance/.test(String(url))) return new Real(url); const o = { url, readyState: 1, send() {}, close() { o.readyState = 3; } }; window.__ws.push(o); setTimeout(() => o.onopen && o.onopen(), 10); return o; }; };
(async () => {
  // ---------- divisas ----------
  {
    const FPQ = [];
    const { browser, ctx, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-hint-boleto": 1, "tk-tf": '"5m"', "tk-cfg": JSON.stringify({ type: "footprint" }) } });
    await ctx.route(SUPA + "/functions/v1/velas", async r => { const b = JSON.parse(r.request().postData() || "{}"); if (b.tf !== "fp") return r.fallback(); FPQ.push(b);
      const ms = { "1m": 6e4, "5m": 3e5, "15m": 9e5, "1h": 36e5 }[b.bt] || 3e5, B = bars(b.sym, b.bt, null, 1000).filter(x => (!b.fromMs || x[0] >= b.fromMs - 1) && x[0] < (b.toMs || Date.now()));
      const out = B.slice(-(b.n || 60)).map(x => { const r0 = Math.floor(x[3] / b.step + 1e-9), r1 = Math.floor(x[2] / b.step + 1e-9), buy = [], sell = []; for (let r = r0; r <= r1; r++) { buy.push((r * 7) % 13 + 1); sell.push((r * 5) % 11 + 1); } return [x[0], r0, buy, sell]; });
      r.fulfill({ json: { sym: b.sym, step: b.step, src: "ticks", bars: out } }); });
    await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.st.lastBar, null, { timeout: 20000 });
    await page.addStyleTag({ content: "#toast{display:none!important}" });
    await page.waitForTimeout(2500);
    const s1 = await page.evaluate(() => { const X = TkChart.current.X; return { type: JSON.parse(localStorage.getItem("tk-cfg")).type, step: X.fp.step, barras: X.fp.bars.size, nota: X.fp.note, tktype: X.ch.getIndicators().some(i => i.name === "TKTYPE") }; });
    console.log("divisas:", JSON.stringify(s1), "· peticiones:", FPQ.length, JSON.stringify(FPQ[0] || {}).slice(0, 160));
    await page.screenshot({ path: "huella-fx-lejos.png" });
    await page.evaluate(() => { const ch = TkChart.current.X.ch; ch.setBarSpace(90); ch.scrollToRealTime(); }); await page.waitForTimeout(800);
    await page.screenshot({ path: "huella-fx-cerca.png" });
    // ajustes: delta y ticks por fila
    await page.evaluate(() => { const c = JSON.parse(localStorage.getItem("tk-cfg")); c.fpMode = "delta"; c.fpRows = 20; localStorage.setItem("tk-cfg", JSON.stringify(c)); Object.assign(TkChart.U.CFG, c); TkChart.current.restyle(); });
    await page.waitForTimeout(1500);
    console.log("delta y 20 ticks:", JSON.stringify(await page.evaluate(() => { const X = TkChart.current.X; return { step: X.fp.step, barras: X.fp.bars.size }; })), "· pide con paso:", (FPQ[FPQ.length - 1] || {}).step);
    await page.screenshot({ path: "huella-fx-delta.png" });
    // 1 hora: velas de 5 min en el servidor; y en 10 s no hay huella
    await page.evaluate(() => TkChart.current.X.setTf("10s")); await page.waitForTimeout(2000);
    console.log("10 s:", await page.evaluate(() => TkChart.current.X.fp.note));
    console.log("errores:", errors.filter(e => !/favicon|ERR_|Failed to load resource|WebSocket|503/.test(e)).slice(0, 5));
    await browser.close();
  }
  // ---------- cripto ----------
  {
    const { browser, ctx, page, errors } = await open({ mobile: false, hash: "#analizar", init: wsInit, ls: { "tk-onb-done": 1, "tk-hint-boleto": 1, "tk-tf": '"1m"', "tk-cfg": JSON.stringify({ type: "footprint" }) } });
    const now = Date.now(); let kq = [];
    await ctx.route(/data-api\.binance\.vision\/api\/v3\/klines/, r => { const u = new URL(r.request().url()), iv = u.searchParams.get("interval"), ms = iv === "1s" ? 1000 : iv === "1m" ? 6e4 : 3e5;
      kq.push(iv + " " + (u.searchParams.get("startTime") ? "desde" : "")); const end = +(u.searchParams.get("endTime") || now), st = +(u.searchParams.get("startTime") || 0), out = [];
      const base = st ? Math.ceil(st / ms) * ms + 999 * ms : Math.floor(end / ms) * ms;
      for (let i = 999; i >= 0; i--) { const t = base - i * ms; if ((st && t < st) || t > end) continue; const o = 96500 + Math.sin(t / 7e5) * 120, c = o + Math.sin(t / 3e4) * 8, v = 2 + Math.abs(Math.sin(t / 1e4)) * 3;
        out.push([t, String(o), String(Math.max(o, c) + 3), String(Math.min(o, c) - 3), String(c), v.toFixed(4), t + ms - 1, "0", 10, (v * (c > o ? .7 : .3)).toFixed(4), "0", "0"]); }
      r.fulfill({ json: out.slice(0, 1000) }); });
    await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.st.lastBar, null, { timeout: 20000 });
    await page.addStyleTag({ content: "#toast{display:none!important}" });
    await page.evaluate(() => TkChart.current.X.opts.onSymbol("BTCUSDT")); await page.waitForTimeout(3500);
    const c1 = await page.evaluate(() => { const X = TkChart.current.X; return { sym: X.st.sym, prov: X.st.prov.id, step: X.fp.step, barras: X.fp.bars.size, nota: X.fp.note }; });
    console.log("cripto:", JSON.stringify(c1), "· velas pedidas:", kq.filter(x => /desde/.test(x)).slice(0, 4).join(", "));
    // en vivo: 40 compras y 10 ventas por el WebSocket
    const lv = await page.evaluate(async () => { const X = TkChart.current.X, L = X.ch.getDataList(), last = L[L.length - 1].timestamp, d0 = X.fp.bars.get(last), sum = d => { let b = 0, s = 0; if (d) d.m.forEach(c => { b += c[0]; s += c[1]; }); return [b, s]; };
      const before = sum(d0), w = window.__ws.filter(x => x.readyState === 1 && /aggTrade/.test(x.url)).pop(); if (!w) return "sin websocket";
      const lb = L[L.length - 1]; w.onmessage({ data: JSON.stringify({ stream: "k", data: { e: "kline", E: Date.now(), k: { t: lb.timestamp, o: String(lb.open), h: String(lb.high), l: String(lb.low), c: String(lb.close), v: String(lb.volume) } } }) });
      let t = Date.now() + 1000; for (let i = 0; i < 50; i++) { t += 10; w.onmessage({ data: JSON.stringify({ stream: "x", data: { e: "aggTrade", T: t, p: String(L[L.length - 1].close + (i % 5)), q: "0.5", m: i >= 40 } }) }); }
      await new Promise(r => setTimeout(r, 800)); const k = X.ch.getDataList().slice(-1)[0].timestamp; return { antes: before, despues: sum(X.fp.bars.get(k)), misma: k === last }; });
    console.log("en vivo:", JSON.stringify(lv));
    await page.evaluate(() => { const ch = TkChart.current.X.ch; ch.setBarSpace(90); ch.scrollToRealTime(); }); await page.waitForTimeout(800);
    await page.screenshot({ path: "huella-btc-cerca.png" });
    console.log("errores:", errors.filter(e => !/favicon|ERR_|Failed to load resource|WebSocket|503/.test(e)).slice(0, 5));
    await browser.close();
  }
})();
