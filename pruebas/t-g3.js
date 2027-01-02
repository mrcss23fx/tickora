// Pruebas de grafico3.js: barra de abajo, menús del botón derecho, ir a fecha, comparar y ventana de datos.
const { open } = require("./harness");
const log = (...a) => console.log(...a);
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar" });
  page.on("dialog", d => d.accept());
  await page.waitForSelector(".g3-bot", { timeout: 15000 });
  await page.waitForTimeout(3500);
  const info = () => page.evaluate(() => {
    const c = TkChart.current, X = c.X, ch = X.ch, L = ch.getDataList(), v = ch.getVisibleRange();
    const f = L[Math.max(0, v.from)], t = L[Math.min(L.length - 1, v.to - 1)];
    return { tf: X.st.tf, n: L.length, from: f && new Date(f.timestamp).toISOString(), to: t && new Date(t.timestamp).toISOString(), days: f && t ? +((t.timestamp - f.timestamp) / 864e5).toFixed(2) : null, bs: +ch.getBarSpace().bar.toFixed(2), draws: ch.getOverlays({ groupId: "draw" }).length };
  });
  log("inicio:", JSON.stringify(await info()));
  log("barra:", await page.$eval(".g3-bot", e => e.innerText.replace(/\s+/g, " ").trim()));
  log("tamaños:", JSON.stringify(await page.evaluate(() => { const ch = TkChart.current.X.ch; return { root: ch.getSize("candle_pane", "root"), main: ch.getSize("candle_pane", "main"), y: ch.getSize("candle_pane", "yAxis") }; })));

  // rangos
  for (const r of ["5D", "1M", "1A", "1D"]) {
    await page.click(`.g3-b[data-g3r="${["1D", "5D", "1M", "3M", "6M", "YTD", "1A", "5A", "Todo"].indexOf(r)}"]`);
    await page.waitForTimeout(2200);
    log("rango", r, "→", JSON.stringify(await info()));
  }

  // menú del botón derecho en el gráfico
  const box = await page.$eval(".gx-chart", e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
  const cx = box.x + box.w * 0.45, cy = box.y + box.h * 0.4;
  await page.mouse.move(cx, cy); await page.waitForTimeout(150);
  await page.mouse.click(cx, cy, { button: "right" }); await page.waitForTimeout(300);
  log("menú gráfico:", await page.$$eval(".g3-cm:not([hidden]) .gx-mi", b => b.map(x => x.querySelector(".g3-l").textContent + (x.querySelector("small") ? " [" + x.querySelector("small").textContent + "]" : "")).join(" | ")));
  await page.screenshot({ path: "g3-menu.png" });
  // línea horizontal desde el menú
  await page.click('.g3-cm .gx-mi:has-text("Línea horizontal")'); await page.waitForTimeout(400);
  log("dibujos tras la línea:", (await info()).draws);
  // botón derecho sobre la línea: menú del dibujo
  await page.mouse.move(cx + 60, cy); await page.waitForTimeout(100);
  await page.mouse.click(cx + 60, cy, { button: "right" }); await page.waitForTimeout(300);
  log("menú dibujo:", await page.$$eval(".g3-cm:not([hidden]) .gx-mh, .g3-cm:not([hidden]) .gx-mi", b => b.map(x => x.textContent.trim()).join(" | ")));
  await page.screenshot({ path: "g3-menu-dibujo.png" });
  await page.click('.g3-cm .gx-mi:has-text("Traer al frente")'); await page.waitForTimeout(200);
  log("z guardado:", await page.evaluate(() => { const o = TkChart.current.X.ch.getOverlays({ groupId: "draw" }); return o.map(x => x.zLevel); }));
  await page.mouse.click(cx + 60, cy, { button: "right" }); await page.waitForTimeout(250);
  await page.click('.g3-cm .gx-mi:has-text("Borrar")'); await page.waitForTimeout(300);
  log("dibujos tras borrar:", (await info()).draws);

  // escala: botón derecho en el eje de precios
  const ya = await page.evaluate(() => TkChart.current.X.ch.getSize("candle_pane", "yAxis"));
  await page.mouse.click(box.x + ya.left + ya.width / 2, box.y + 120, { button: "right" }); await page.waitForTimeout(250);
  log("menú escala:", await page.$$eval(".g3-cm:not([hidden]) .gx-mi", b => b.map(x => x.textContent.trim() + (x.getAttribute("aria-checked") === "true" ? "✓" : "")).join(" | ")));
  await page.keyboard.press("Escape"); await page.waitForTimeout(100);
  log("menú cerrado con Esc:", await page.$eval(".g3-cm", e => e.hidden));

  // %, log
  await page.click('.g3-b[data-g3="log"]'); await page.waitForTimeout(200);
  log("log:", await page.$eval('.g3-b[data-g3="log"]', e => e.getAttribute("aria-pressed")), await page.evaluate(() => TkChart.U.CFG.scale));
  await page.click('.g3-b[data-g3="pct"]'); await page.waitForTimeout(200);
  log("%:", await page.$eval('.g3-b[data-g3="pct"]', e => e.getAttribute("aria-pressed")), await page.evaluate(() => TkChart.U.CFG.scale));
  await page.click('.g3-b[data-g3="pct"]'); await page.waitForTimeout(200);
  log("normal:", await page.evaluate(() => TkChart.U.CFG.scale));

  // ir a una fecha (Alt+G)
  await page.mouse.move(cx, cy);
  await page.keyboard.press("Alt+KeyG"); await page.waitForTimeout(300);
  log("diálogo ir a:", await page.$eval(".gx-dlg", e => e.innerText.replace(/\s+/g, " ").slice(0, 200)));
  await page.fill('[data-gi="d"]', "2026-10-01");
  await page.keyboard.press("Enter"); await page.waitForTimeout(2500);
  log("tras ir a 1-oct:", JSON.stringify(await info()), "hint:", await page.$eval(".gx-hint", e => e.hidden ? "" : e.textContent));
  // rango personalizado
  await page.keyboard.press("Alt+KeyG"); await page.waitForTimeout(300);
  await page.click('[data-gt="r"]');
  await page.fill('[data-gi="d0"]', "2026-11-02"); await page.fill('[data-gi="d1"]', "2026-11-06");
  await page.click("[data-go]"); await page.waitForTimeout(2500);
  log("rango 2–6 nov:", JSON.stringify(await info()));

  // comparar
  await page.evaluate(() => document.querySelector('.g3-cmpb').click()); await page.waitForSelector(".mk-root");
  log("título:", await page.$eval("#mkT", e => e.textContent));
  await page.fill(".mk-s input", "oro"); await page.waitForTimeout(400); await page.keyboard.press("Enter"); await page.waitForTimeout(200);
  await page.fill(".mk-s input", "nasdaq"); await page.waitForTimeout(400); await page.keyboard.press("Enter"); await page.waitForTimeout(200);
  await page.keyboard.press("Escape"); await page.waitForTimeout(2500);
  log("comparados:", await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem("tk-cmp-main")))));
  log("leyenda:", await page.$$eval(".g3-lgc", r => r.map(x => x.innerText.replace(/\s+/g, " ")).join(" | ")));
  log("escala efectiva:", await page.evaluate(() => { const ch = TkChart.current.X.ch; const p = ch.getDrawPaneById("candle_pane"); return p.getYAxisComponents()[0].name; }), "botón %:", await page.$eval('.g3-b[data-g3="pct"]', e => e.getAttribute("aria-pressed")));
  log("línea TKCMP:", await page.evaluate(() => { const ch = TkChart.current.X.ch, ind = ch.getIndicators({ name: "TKCMP" })[0]; if (!ind) return "no"; const r = ind.result, v = ch.getVisibleRange(), L = ch.getDataList(); const k0 = r[v.from] || {}; return JSON.stringify({ figs: ind.figures.map(f => f.key), base: k0, mainBase: L[v.from].close, conValor: r.filter(x => x.c0 != null).length, n: r.length }); }));
  await page.screenshot({ path: "g3-comparar.png" });

  // ventana de datos
  await page.click('.g3-b[data-g3="dw"]'); await page.waitForTimeout(200);
  await page.mouse.move(box.x + box.w * 0.3, box.y + box.h * 0.5); await page.waitForTimeout(250);
  log("ventana de datos:", await page.$eval(".g3-dw", e => e.hidden ? "oculta" : e.innerText.replace(/\s+/g, " ")));
  await page.screenshot({ path: "g3-datos.png" });

  // zona horaria
  await page.click('.g3-b[data-g3="tz"]'); await page.waitForTimeout(250);
  const n = await page.$$eval(".g3-cm:not([hidden]) .gx-mi", b => b.length);
  await page.click('.g3-cm .gx-mi:has-text("Nueva York")'); await page.waitForTimeout(300);
  log("zonas:", n, "→", await page.$eval(".g3-clock", e => e.textContent), await page.evaluate(() => TkChart.U.CFG.tz));
  await page.click('.g3-b[data-g3="tz"]'); await page.waitForTimeout(200);
  await page.click('.g3-cm .gx-mi:has-text("La de tu dispositivo")'); await page.waitForTimeout(200);

  // quitar un comparado desde la leyenda
  await page.click('.g3-lgc [data-g3c="del"]', { force: true }); await page.waitForTimeout(300);
  log("tras quitar uno:", await page.$$eval(".g3-lgc", r => r.length));
  await page.click('.g3-lgc [data-g3c="del"]', { force: true }); await page.waitForTimeout(300);
  log("sin comparados, escala:", await page.evaluate(() => TkChart.current.X.ch.getDrawPaneById("candle_pane").getYAxisComponents()[0].name), "TKCMP:", await page.evaluate(() => TkChart.current.X.ch.getIndicators({ name: "TKCMP" }).length));

  log("errores:", errors.filter(e => !/TUNNEL|WebSocket|ERR_|503/.test(e)).slice(0, 8));
  await browser.close();
})().catch(e => { console.error("FALLO", e); process.exit(1); });
