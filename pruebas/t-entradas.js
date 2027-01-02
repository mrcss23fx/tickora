// Abrir y cerrar entradas de práctica: posiciones de otro mercado, mover el stop y la ventana de la orden. MOB=1 para el móvil, SHOT=carpeta.
const { open, bars } = require("./harness");
let bad = 0; const ok = (c, t, x) => { if (!c) bad++; console.log(c ? "OK " : "NO ", t, x == null ? "" : JSON.stringify(x)); };
(async () => {
  const MOB = !!process.env.MOB, t0 = Date.now() - 36e5;
  // una posición abierta en otro mercado, repetida como la dejaba el fallo de antes
  const gbp = { id: "pg", sym: "GBPUSD", tf: "5m", side: "buy", kind: "mkt", status: "open", entry: 1.27, stop: 1.268, tp: 1.274, risk: 0.002, riskMoney: 50, riskPct: 0.5, frac: 1, parts: [], mfe: 0, mae: 0, created: t0, openTime: t0, mode: "live" };
  const { browser, page, errors } = await open({ mobile: MOB, hash: "#analizar", ls: { "tk-tf": "5m", "tk-paper-pos": [gbp, gbp] } });
  await page.waitForSelector(".gx-chart canvas"); await page.waitForTimeout(3500);
  const ev = (f, a) => page.evaluate(f, a), saved = () => ev(() => JSON.parse(localStorage["tk-paper-pos"]).map(p => p.id));
  await ev(() => { const X = TkChart.current.X; X.bpToggle(true); document.querySelector('[data-bpt="pos"]').click(); }); await page.waitForTimeout(1500);
  const row = await ev(() => document.querySelector(".gx-bpb").innerText.replace(/\s+/g, " "));
  const px1 = bars("GBPUSD", "1m", null, 3).pop()[4], now = parseFloat((row.match(/1,27400 (\S+)/) || [])[1].replace(",", "."));
  ok(Math.abs(now - px1) < 0.004, "la de otro mercado se mide con su propio precio", row.slice(60, 160));
  await ev(() => { window.__id = TkChart.current.X.HK.place({ side: "buy" }).id; });
  let l = await saved(); ok(l.length === 2 && new Set(l).size === 2, "no se repiten al guardarlas", l.length);
  await ev(() => TkChart.current.X.bpToggle(false)); await page.waitForTimeout(400);
  // arrastrar el stop hacia la entrada
  const at = () => ev(() => { const X = TkChart.current.X, p = X.HK.P.list.find(z => z.id === __id), r = X.ch.getDom().getBoundingClientRect(), f = v => X.ch.convertToPixel({ value: v }, { paneId: "candle_pane", absolute: true }).y + r.top; return { x: r.left + 120, s: f(p.stop), e: f(p.entry), stop: p.stop, stop0: p.stop0, risk: p.risk, entry: p.entry }; });
  const a = await at();
  if (!MOB) {
    await page.mouse.move(a.x, a.s); await page.mouse.down(); await page.mouse.move(a.x, (a.s + a.e) / 2 + 3, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(300);
    const b = await at(); ok(b.stop > a.stop && b.stop0 === a.stop, "al mover el stop se recuerda el del principio", [a.stop, b.stop, b.stop0]);
    const y = b.s; await page.mouse.move(a.x, y); await page.mouse.down(); await page.mouse.move(a.x, a.e - 40, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(200);
    const c = await at(); ok(c.stop === b.stop, "un stop al otro lado del precio no se acepta y se avisa", await ev(() => document.querySelector(".gx-hint").textContent));
    await ev(() => { const X = TkChart.current.X, p = X.HK.P.list.find(z => z.id === __id); document.querySelector('.gx-bp'); X.HK.closeAll(); }); await page.waitForTimeout(300);
    const h = await ev(() => { const z = TkChart.current.X.HK.P.hist[0]; return [z.stop, z.r]; }); ok(h[0] === a.stop, "el diario guarda el stop con el que entraste", h);
  } else await ev(() => TkChart.current.X.HK.closeAll());
  // cerrar la del otro mercado desde aquí
  await ev(() => { TkChart.current.X.bpToggle(true); document.querySelector('[data-bpt="pos"]').click(); document.querySelector('[data-pa="close"][data-id="pg"]').click(); }); await page.waitForTimeout(1200);
  const g = await ev(() => { const z = TkChart.current.X.HK.P.hist[0]; return [z.symbol, z.exit, z.r]; });
  ok(g[0] === "GBPUSD" && Math.abs(g[1] - px1) < 0.004, "se cierra con el precio de su mercado", g);
  l = await saved(); ok(!l.length, "una vez cerrada no vuelve", l);
  // precios escritos a mano
  const n = await ev(() => { const f = TkChart.U.numIn; return [f("20.915,5", 20900), f("20.915", 20900), f("20915.5", 20900), f("1.0850", 1.08), f("1,0850", 1.08), f("0,5", 0), f("151.320", 151)]; });
  ok(JSON.stringify(n) === "[20915.5,20915,20915.5,1.085,1.085,0.5,151.32]", "los precios se entienden con punto y con coma", n);
  // la ventana de la orden: las casillas caben y no se pisan
  await ev(() => { TkChart.current.X.bpToggle(false); document.querySelector('[data-qo="ticket"]').click(); }); await page.waitForTimeout(400);
  const o = await ev(() => { const d = document.querySelector(".gx-dlg").getBoundingClientRect(), r = [...document.querySelectorAll(".gx-og .gx-in")].map(i => i.getBoundingClientRect()); return { dentro: r.every(q => q.left >= d.left + 8 && q.right <= d.right - 8), pisa: r.some((q, i) => r.some((z, j) => j > i && q.left < z.right && z.left < q.right && q.top < z.bottom && z.top < q.bottom)) }; });
  ok(o.dentro && !o.pisa, "las casillas de la orden caben sin pisarse", o);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + "/orden-" + (MOB ? "movil" : "ordenador") + ".png" });
  const e = errors.filter(x => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(x)); ok(!e.length, "sin errores", e.slice(0, 3));
  console.log(bad ? "HAY FALLOS" : "TODO BIEN"); await browser.close();
})();
