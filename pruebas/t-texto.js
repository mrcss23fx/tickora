/* El texto de un cuadrado o de una línea no se queda solo cuando, en un marco mayor, el dibujo ya no se ve. El tamaño no se toca:
   los dibujos van pegados a sus precios y horas (y los guardados con «tamaño fijo» el 30-dic-2026 vuelven a su sitio). */
const { open } = require("./harness"); let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? "bien  " : "MAL   ") + t); };
(async () => {
  const { browser, page, errors } = await open({ mobile: process.argv.includes("m"), hash: "#analizar", ls: { "tk-onb-done": 1 } }), W = ms => page.waitForTimeout(ms), $ = (f, a) => page.evaluate(f, a);
  const ready = () => page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.ch.getDataList().length > 50); await ready(); await W(1500);
  const tools = () => $(() => {
    const X = TkChart.current.X, all = () => X.ch.getOverlays({ groupId: "draw" });
    window.OV = t => all().find(o => (o.extendData.id0 || o.extendData.text) === t);
    window.SEE = t => { const o = OV(t); let f = []; const c = [].concat(X.ch.convertToPixel(o.points, { paneId: "candle_pane" })), K = klinecharts.getOverlayClass(o.name); f = [].concat(new K().createPointFigures({ chart: X.ch, overlay: o, coordinates: c, bounding: { width: 1000, height: 600 } })); return f.some(g => g && /text/i.test(g.type) && [].concat(g.attrs).some(a => a.text === o.extendData.text)); };
    window.WID = t => { const c = [].concat(X.ch.convertToPixel(OV(t).points, { paneId: "candle_pane" })); return Math.round(Math.abs(c[1].x - c[0].x)); };
    window.PTS = t => JSON.stringify(OV(t).points.map(p => [p.timestamp, p.value]));
  });
  await tools();
  await $(() => {
    const X = TkChart.current.X, L = X.ch.getDataList(), k = L.length; let i0 = k - 40; while (L[i0].timestamp % 36e5 !== 6e5) i0--; const v = L[i0].close, mk = (n, a, b, t, ed) => X.ch.createOverlay({ name: n, groupId: "draw", points: [{ timestamp: L[i0 + a].timestamp, value: v }, { timestamp: L[i0 + b].timestamp, value: v * (n === "segment" ? 1.00005 : 1.002) }], extendData: Object.assign({ text: t }, ed) });
    mk("tkRect", 0, 15, "Zona de compra"); mk("tkRect", -120, 15, "Zona larga"); mk("segment", 0, 13, "Mi línea de hoy"); mk("tkRect", 1, 2, "Bloque de órdenes"); mk("tkRect", 0, 9, "Alargado a la derecha", { extR: true }); X.save();
  });
  const N = ["Zona de compra", "Zona larga", "Mi línea de hoy", "Bloque de órdenes", "Alargado a la derecha"], see = () => $(N => N.map(n => SEE(n)), N), tf = async k => { await $(k => TkChart.current.X.setTf(k), k); await W(1000); }, p0 = await $(() => PTS("Zona de compra")), w0 = await $(() => WID("Zona de compra"));
  ok((await see()).every(x => x), "en 5 minutos se ven todos los textos, también el de un cuadrado de una vela");
  await tf("1h"); let s = await see(); ok(!s[0], "en 1 hora, el cuadrado pequeño no deja su texto suelto (" + await $(() => WID("Zona de compra")) + " px)"); ok(s[1], "el cuadrado grande sí enseña el suyo"); ok(!s[2], "la línea pequeña tampoco"); ok(!s[3], "ni el de una vela"); ok(s[4], "el alargado se ve, y su texto también");
  await tf("4h"); s = await see(); ok(!s[0] && !s[2], "en 4 horas tampoco"); await tf("1m"); ok((await see())[0], "en 1 minuto se ve");
  await tf("5m"); ok((await see()).every(x => x), "al volver a 5 minutos salen todos"); ok(await $(() => PTS("Zona de compra")) === p0, "sus precios y horas no han cambiado");
  await $(() => TkChart.current.X.ch.setBarSpace(20)); await W(200); const w1 = await $(() => WID("Zona de compra")); ok(w1 > w0 * 1.5, `al ampliar crece con el gráfico, como siempre (${w0} → ${w1} px)`);
  await $(() => TkChart.current.X.ch.setBarSpace(1)); await W(200); s = await see(); ok(!s[3], "alejando mucho en 5 minutos, el que no se ve no deja texto"); await $(() => TkChart.current.X.ch.setBarSpace(10));
  // nuevo por la herramienta y sin restos del tamaño fijo
  await $(() => TkChart.current.X.HK.drawSettings(OV("Zona de compra").id)); await W(120); ok(!(await page.$('[data-k="fix"]')), "la opción de tamaño fijo ya no está"); await $(() => document.querySelector("[data-tvcancel]").click()); ok(!("fix" in await $(() => TkChart.current.X.newStyle("tkRect"))), "los nuevos van pegados a sus precios");
  // los guardados con tamaño fijo vuelven a donde se pusieron
  const want = await $(() => { const k = Object.keys(localStorage).find(k => /^tk-draw-/.test(k)), d = JSON.parse(localStorage.getItem(k)), P = [[1.7e12, 1.1], [1.7e12 + 9e5, 1.2]], now = [{ timestamp: 1.7e12, value: 1.1 }, { timestamp: 1.7e12 + 6e6, value: 1.15 }]; d.t = Date.now() + 1e5; d.list = [{ name: "tkRect", points: now, extendData: { text: "Fijo", fix: true, fxo: [[0, 0], [90, 50]], fxs: now.map(q => q.timestamp + ":" + q.value).join("|"), fx0: P } }]; localStorage.setItem(k, JSON.stringify(d)); return JSON.stringify(P); });
  await page.evaluate(() => { window.__no = 1; }); const st = await $(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => /^tk-draw-/.test(k)))); await page.addInitScript(st => { JSON.parse(st).forEach(([k, v]) => localStorage.setItem(k, v)); }, st); await page.reload(); await ready(); await W(1500); await tools();
  ok(await $(() => PTS("Fijo")) === want, "uno guardado con tamaño fijo vuelve a donde se puso"); ok(await $(() => !Object.keys(OV("Fijo").extendData).some(k => /^fi?x/.test(k))), "y sin restos");
  const E = errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_|frankfurter|503/.test(e)); ok(!E.length, "sin errores " + E.slice(0, 2)); console.log(bad ? bad + " MAL" : "TODO BIEN"); await browser.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("MAL   " + e.message); process.exit(1); });
