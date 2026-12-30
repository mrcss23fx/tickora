/* «Mantener el tamaño»: lo fijo no crece ni encoge al ampliar o cambiar de temporalidad; lo demás sigue en sus precios y horas */
const { open } = require("./harness"); let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? "bien  " : "MAL   ") + t); };
(async () => {
  const { browser, page, errors } = await open({ mobile: process.argv.includes("m"), hash: "#analizar", ls: { "tk-onb-done": 1 } }), W = ms => page.waitForTimeout(ms), $ = (f, a) => page.evaluate(f, a);
  await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.ch.getDataList().length > 50); await W(1500);
  await $(() => {
    const X = TkChart.current.X, L = X.ch.getDataList(), k = L.length, v = L[k - 20].close, P = (i, d) => ({ timestamp: L[i].timestamp, value: v * (1 + d) }); window.IDS = {};
    const mk = (id, n, pts, ed) => { IDS[id] = X.ch.createOverlay({ name: n, groupId: "draw", points: pts, extendData: ed || {} }); };
    mk("suelto", "tkRect", [P(k - 24, 0), P(k - 12, .002)]); mk("fijo", "tkRect", [P(k - 24, 0), P(k - 12, .002)], { fix: true }); mk("imagen", "tkImage", [P(k - 20, 0), P(k - 10, -.002)]); mk("trazo", "tkBrush", [P(k - 20, 0), P(k - 16, .001)], { fix: true, pts: [[0, 0], [6e5, .001], [12e5, .0011]] }); X.fixSync();
    /* el tamaño de verdad: lo que se pinta */
    window.SIZE = id => { const o = X.getOv(IDS[id]), at = { paneId: "candle_pane" }, c = [].concat(X.ch.convertToPixel(o.points, at)), K = klinecharts.getOverlayClass(o.name), f = [].concat(new K().createPointFigures({ chart: X.ch, overlay: o, coordinates: c, bounding: { width: 1000, height: 600 } }))[0], a = [].concat(f.attrs)[0]; if (a.coordinates) { const x = a.coordinates.map(q => q.x), y = a.coordinates.map(q => q.y); return [Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y)].map(Math.round).join("x"); } return [a.width, a.height].map(Math.round).join("x"); };
    window.HAND = id => { const o = X.getOv(IDS[id]), c = [].concat(X.ch.convertToPixel(o.points, { paneId: "candle_pane" })), F = o.extendData.fxo; return Math.round(Math.max(Math.abs(c[1].x - c[0].x - F[1][0]), Math.abs(c[1].y - c[0].y - F[1][1]))); };
    window.PTS = id => JSON.stringify(X.getOv(IDS[id]).points.map(p => [p.timestamp, p.value]));
  });
  const all = () => $(() => Object.fromEntries(Object.keys(IDS).map(k => [k, SIZE(k)]))), a = await all(), p0 = await $(() => PTS("suelto")), tf = async k => { await $(k => TkChart.current.X.setTf(k), k); await W(900); };
  ok(a.suelto === a.fijo, "al fijarlo no cambia: " + a.fijo);
  for (const [n, f] of [["ampliar", () => $(() => TkChart.current.X.ch.setBarSpace(22))], ["reducir", () => $(() => TkChart.current.X.ch.setBarSpace(4))], ["pasar a 1 hora", () => tf("1h")], ["pasar a 1 minuto", () => tf("1m")]]) {
    await f(); await W(350); const b = await all(); ok(b.fijo === a.fijo && b.imagen === a.imagen && b.trazo === a.trazo, `${n}: lo fijo sigue igual (${b.fijo}, ${b.imagen}, ${b.trazo})`); ok(b.suelto !== a.suelto, `${n}: la zona sin fijar sigue a sus precios (${b.suelto})`);
    const h = await $(() => [HAND("fijo"), TkChart.current.X.ch.getBarSpace().bar]); ok(h[0] <= h[1] / 2 + 1.5, `${n}: las asas caen en su sitio (${h[0]} px)`);
  }
  await tf("5m"); ok(await $(() => PTS("suelto")) === p0, "la zona sin fijar no ha cambiado de precios ni de horas");
  // estirarlo a mano cambia el tamaño, y ese es el que mantiene
  await $(() => { const X = TkChart.current.X, o = X.getOv(IDS.fijo), P = o.points.map(p => ({ timestamp: p.timestamp, value: p.value })); P[1].timestamp += 3e5 * 10; X.ch.overrideOverlay({ id: IDS.fijo, points: P }); X.save(); }); const c = (await all()).fijo; ok(c !== a.fijo, "si lo estiras, cambia (" + c + ")"); await $(() => TkChart.current.X.ch.setBarSpace(16)); await W(300); ok((await all()).fijo === c, "y mantiene el tamaño nuevo");
  // la ventana de ajustes
  await $(() => TkChart.current.X.HK.drawSettings(IDS.suelto)); await W(150); ok(!(await page.isChecked('[data-k="fix"]')), "en los ajustes sale sin marcar"); const d = (await all()).suelto; await page.click('[data-k="fix"]'); await page.click(".gx-dlg [data-tvok]").catch(async () => { await $(() => [...document.querySelectorAll(".gx-dlg button")].find(b => b.textContent.trim() === "Aceptar").click()); }); await W(150); await $(() => TkChart.current.X.ch.setBarSpace(7)); await W(300); ok((await all()).suelto === d, "al marcarlo, se queda del tamaño que tenía (" + d + ")");
  await page.reload(); await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.ch.getOverlays({ groupId: "draw" }).length > 2); await W(1200); const R = await $(() => TkChart.current.X.ch.getOverlays({ groupId: "draw" }).map(o => [o.name, !!o.extendData.fix, !!o.extendData.fxo])); ok(R.filter(r => r[1] && r[2]).length === 3, "se guarda al volver a entrar");
  const E = errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_|frankfurter|503/.test(e)); ok(!E.length, "sin errores " + E.slice(0, 2)); console.log(bad ? bad + " MAL" : "TODO BIEN"); await browser.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("MAL   " + e.message); process.exit(1); });
