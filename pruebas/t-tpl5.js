// La librería mezcla extendData: comprobar que plantilla, «predeterminados» y Cancelar sustituyen del todo (también listas como los niveles).
const { open } = require("./harness");
const ok = (n, c, x) => { console.log((c ? "OK  " : "MAL ") + n + (c || x === undefined ? "" : " → " + JSON.stringify(x).slice(0, 500))); if (!c) process.exitCode = 1; };
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-hint-boleto": 1 } });
  await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.st.lastBar, null, { timeout: 20000 });
  await page.waitForTimeout(1200);
  const clean = e => JSON.parse(JSON.stringify(e)); // sin claves vacías
  const r = await page.evaluate(() => {
    const X = TkChart.current.X, L = X.ch.getDataList(), n = L.length, P = (i, v) => ({ timestamp: L[n - i].timestamp, value: L[n - i].close * v });
    const rect = X.ch.createOverlay({ name: "tkRect", groupId: "draw", points: [P(40, 1.002), P(20, .998)], extendData: { color: "#e5484d", width: 3, dash: "dashed", fill: true, fc: "#ffcc00", text: "AAA", size: 24, bold: true } });
    const fib = X.ch.createOverlay({ name: "fibonacciLine", groupId: "draw", points: [P(60, 1.003), P(30, .997)], extendData: { color: "#2962ff", width: 1, dash: "solid", lv: [[1, true, "#f00"], [0.786, true, "#0f0"], [0.618, true, "#00f"], [0.5, true, "#ff0"], [0.382, true, "#0ff"], [0.236, true, "#f0f"], [0, true, "#888"]] } });
    X.tplApply(rect, { n: "Simple", v: 2, ed: { color: "#00aa00", width: 2 } });
    X.tplApply(fib, { n: "Tres", v: 2, ed: { color: "#111111", lv: [[1, true, "#aaa"], [0.5, true, "#bbb"], [0, true, "#ccc"]] } });
    const g = id => JSON.parse(JSON.stringify(X.getOv(id).extendData));
    const A = g(rect), B = g(fib);
    X.tplFactory(rect); const F = g(rect);
    return { A, B, F, rect };
  });
  ok("plantilla sobre un rectángulo con más cosas: queda exactamente la plantilla", JSON.stringify(r.A) === JSON.stringify({ color: "#00aa00", width: 2 }), r.A);
  ok("plantilla con 3 niveles sobre un Fibonacci de 7: quedan 3", r.B.lv && r.B.lv.length === 3 && JSON.stringify(Object.keys(r.B).sort()) === JSON.stringify(["color", "lv"]), r.B);
  ok("predeterminados: solo el estilo de fábrica", !r.F.fc && !r.F.fill && !r.F.size && !r.F.bold, r.F);
  // Cancelar en la ventana deshace del todo (antes, lo añadido se quedaba)
  const before = await page.evaluate(id => JSON.parse(JSON.stringify(TkChart.current.X.getOv(id).extendData)), r.rect);
  await page.evaluate(id => TkChart.current.X.HK.drawSettings(id), r.rect); await wait(250);
  await page.evaluate(() => { const c = document.querySelector('.tvd input[type=checkbox][data-k="fill"]'); if (c) { c.checked = !c.checked; c.dispatchEvent(new Event("change", { bubbles: true })); } });
  await page.evaluate(() => document.querySelector('.tvd [data-tab="tx"]') && document.querySelector('.tvd [data-tab="tx"]').click()); await wait(120);
  await page.evaluate(() => { const t = document.querySelector(".tvd [data-k=text]"); if (t) { t.value = "BBB"; t.dispatchEvent(new Event("input", { bubbles: true })); t.dispatchEvent(new Event("change", { bubbles: true })); } const z = document.querySelector('.tvd [data-k="size"]'); if (z) { z.value = "28"; z.dispatchEvent(new Event("change", { bubbles: true })); } });
  const mid = await page.evaluate(id => JSON.parse(JSON.stringify(TkChart.current.X.getOv(id).extendData)), r.rect);
  await page.evaluate(() => document.querySelector(".tvd [data-tvcancel]").click()); await wait(200);
  const after = await page.evaluate(id => JSON.parse(JSON.stringify(TkChart.current.X.getOv(id).extendData)), r.rect);
  ok("Cancelar deshace todo lo cambiado (también lo que se añadió)", JSON.stringify(mid) !== JSON.stringify(before) && JSON.stringify(after) === JSON.stringify(before), { before, mid, after });
  ok("sin errores", !errors.filter(x => !/favicon|ERR_|Failed to load resource|WebSocket|503|TUNNEL/.test(x)).length, errors);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
