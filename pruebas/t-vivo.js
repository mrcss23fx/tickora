// Velas que se mueven tick a tick: precio público con ticks falsos de «vivo» (TK_TICKS) y Binance con un WebSocket falso.
const { open } = require("./harness");
const log = (...a) => console.log(...a);
const init = () => {
  window.TK_TICKS = { subs: [], subscribe(sym, fn) { const o = { sym, fn, off: false }; this.subs.push(o); return () => { o.off = true; }; } };
  const Real = window.WebSocket;
  window.__ws = [];
  window.WebSocket = function (url) {
    if (!/binance/.test(String(url))) return new Real(url);
    const o = { url, readyState: 1, send() {}, close() { o.readyState = 3; }, onmessage: null, onclose: null, onopen: null };
    window.__ws.push(o); return o;
  };
};
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", init, ls: { "tk-tf": "5m" } });
  await page.waitForSelector(".g3-bot", { timeout: 15000 }); await page.waitForTimeout(3000);
  const st = await page.evaluate(() => { const X = TkChart.current.X, L = X.ch.getDataList(), b = L[L.length - 1]; return { sym: X.st.sym, tf: X.st.tf, prov: X.st.prov.id, subs: TK_TICKS.subs.filter(s => !s.off).map(s => s.sym), n: L.length, last: b }; });
  log("gráfico:", st.sym, st.tf, st.prov, "· suscrito a ticks:", JSON.stringify(st.subs), "· velas", st.n);
  // 1) una tanda de 5 ticks separados 200 ms dentro de la vela actual: se reproducen con su ritmo
  const T0 = st.last.timestamp + 60000, P0 = st.last.close;
  const batch = [0, 1, 2, 3, 4].map(i => [T0 + i * 200, +(P0 + (i + 1) * 0.0002).toFixed(5), 0.5]);
  await page.evaluate(b => TK_TICKS.subs.filter(s => !s.off).forEach(s => s.fn(b)), batch);
  const at = async ms => { await page.waitForTimeout(ms); return page.evaluate(() => { const L = TkChart.current.X.ch.getDataList(), b = L[L.length - 1]; return { ts: b.timestamp, c: b.close, h: b.high, v: b.volume, n: L.length }; }); };
  const a1 = await at(60), a2 = await at(500), a3 = await at(700);
  log("a los 60 ms:", JSON.stringify(a1)); log("a los 560 ms:", JSON.stringify(a2)); log("a los 1260 ms:", JSON.stringify(a3));
  log("ritmo real:", a1.c < batch[4][1] && a3.c === batch[4][1] ? "sí (empieza en el primero y acaba en el último)" : "NO");
  // 2) un tick viejo (anterior al último) no mueve el cierre
  await page.evaluate(b => TK_TICKS.subs.filter(s => !s.off).forEach(s => s.fn(b)), [[T0 - 5000, 9.99999, 1]]);
  const a4 = await at(200); log("tick viejo ignorado:", a4.c === batch[4][1] && a4.h < 9 ? "sí" : "NO " + JSON.stringify(a4));
  // 3) tick de la vela siguiente: nace una vela nueva que abre en ese tick
  const T1 = st.last.timestamp + 300000 + 1500;
  await page.evaluate(b => TK_TICKS.subs.filter(s => !s.off).forEach(s => s.fn(b)), [[T1, +(P0 - 0.001).toFixed(5), 0.2]]);
  const a5 = await page.evaluate(async () => { await new Promise(r => setTimeout(r, 300)); const L = TkChart.current.X.ch.getDataList(), b = L[L.length - 1]; return { n: L.length, ts: b.timestamp, o: b.open, c: b.close, v: b.volume }; });
  log("vela nueva:", JSON.stringify(a5), a5.n === a3.n + 1 && a5.ts === st.last.timestamp + 300000 ? "bien" : "MAL");
  // 4) etiqueta «en vivo» arriba y en la leyenda
  const lab = await page.evaluate(() => ({ src: document.querySelector(".gx-src").textContent, lg: (document.querySelector(".gx-lg0 .src") || {}).textContent }));
  log("etiquetas:", JSON.stringify(lab));
  // 5) 3 minutos: velas derivadas (3 min a partir de 1 min) también se mueven
  await page.evaluate(() => TkChart.current.X.setTf("3m")); await page.waitForTimeout(1500);
  const d3 = await page.evaluate(() => { const L = TkChart.current.X.ch.getDataList(); return { n: L.length, last: L[L.length - 1], subs: TK_TICKS.subs.filter(s => !s.off).length }; });
  const T3 = Math.floor(Date.now() / 6e4) * 6e4 + 20000; // dentro del minuto actual (la última vela de 1 min)
  await page.evaluate(b => TK_TICKS.subs.filter(s => !s.off).forEach(s => s.fn(b)), [[T3, +(d3.last.close + 0.0007).toFixed(5), 0.1]]);
  const a6 = await at(300); log("3 min:", d3.subs, "suscripciones · cierre", a6.c, a6.c === +(d3.last.close + 0.0007).toFixed(5) ? "se mueve" : "NO se mueve");
  // 6) cambiar de mercado suelta el canal anterior
  await page.evaluate(() => TkChart.current.X.setTf("5m")); await page.waitForTimeout(800);
  await page.evaluate(() => TkChart.current.setSymbol("GBPUSD")); await page.waitForTimeout(2500);
  log("suscripciones tras cambiar a GBPUSD:", JSON.stringify(await page.evaluate(() => TK_TICKS.subs.filter(s => !s.off).map(s => s.sym))));
  // 7) Binance: kline cada 2 s y operaciones entre medias
  await page.evaluate(() => TkChart.current.setSymbol("BTCUSDT")); await page.waitForTimeout(3000);
  const bi = await page.evaluate(() => { const X = TkChart.current.X, L = X.ch.getDataList(), w = __ws[__ws.length - 1]; return { prov: X.st.prov.id, url: w && w.url, n: L.length, last: L[L.length - 1] }; });
  log("Binance:", bi.prov, bi.url, "velas", bi.n);
  if (bi.url) {
    const b0 = bi.last || { timestamp: Math.floor(Date.now() / 3e5) * 3e5, close: 96000 };
    const send = m => page.evaluate(m => { const w = __ws[__ws.length - 1]; w.onmessage && w.onmessage({ data: JSON.stringify(m) }); }, m);
    await send({ stream: "btcusdt@kline_5m", data: { e: "kline", E: b0.timestamp + 10000, k: { t: b0.timestamp, o: String(b0.open || 96000), h: "96100", l: "95900", c: "96050", v: "12.5" } } });
    await send({ stream: "btcusdt@aggTrade", data: { e: "aggTrade", T: b0.timestamp + 11000, p: "96120.5", q: "0.3" } });
    const x1 = await at(450); // con el movimiento suave llega al precio en lo que tarda el siguiente (≤ 260 ms)
    await send({ stream: "btcusdt@aggTrade", data: { e: "aggTrade", T: b0.timestamp + 300500, p: "96130", q: "0.1" } });
    const x2 = await at(150);
    log("operación mueve la vela:", x1.c === 96120.5 && x1.h === 96120.5 ? "sí" : "NO " + JSON.stringify(x1), "· vela nueva con la operación:", x2.ts === b0.timestamp + 300000 && x2.c === 96130 ? "sí" : "NO " + JSON.stringify(x2));
  }
  // 8) MT5 (programa 2.1): ticks de un segundo y, al final, la vela de MT5 manda; programa antiguo: solo velas
  const mt = await page.evaluate(async () => {
    const out = [], T = Math.floor(Date.now() / 3e5) * 3e5;
    const E = TkChart.sources.tickEngine("5m", b => out.push([performance.now(), b.timestamp === T ? "act" : "ant", b.close, b.high]), v => +(+v).toFixed(2));
    E.seed({ timestamp: T, open: 100, high: 101, low: 99, close: 100.5, volume: 10 }, 0);
    const t0 = performance.now();
    E.ticks([[T + 1000, 100.6, 1], [T + 1300, 101.4, 1], [T + 1600, 100.7, 1]], [{ timestamp: T - 3e5, open: 98, high: 99, low: 97, close: 98.5, volume: 5 }, { timestamp: T, open: 100, high: 101.4, low: 99, close: 100.8, volume: 13 }]);
    await new Promise(r => setTimeout(r, 1000));
    const n1 = out.length;
    E.ticks([], [{ timestamp: T, open: 100, high: 101.5, low: 99, close: 101.2, volume: 14 }]); // programa 2.0: solo la vela
    await new Promise(r => setTimeout(r, 200));
    E.stop();
    return { seq: out.map(o => [Math.round(o[0] - t0), o[1], o[2], o[3]]), n1 };
  });
  log("MT5 2.1:", JSON.stringify(mt.seq));
  const okSeq = mt.seq.length >= 5 && mt.seq[0][2] === 100.6 && mt.seq.some(x => x[1] === "ant" && x[2] === 98.5) && mt.seq[mt.n1 - 1][2] === 100.8 && mt.seq[mt.seq.length - 1][2] === 101.2;
  log("MT5: ticks con ritmo, vela de MT5 al final y programa antiguo:", okSeq ? "bien" : "MAL");
  log("errores:", errors.filter(e => !/TUNNEL|WebSocket|ERR_|503/.test(e)).slice(0, 8));
  await browser.close();
})();
