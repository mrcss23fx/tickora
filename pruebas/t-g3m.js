// grafico3.js en el móvil, en práctica y con dos gráficos.
const { open } = require("./harness");
const log = (...a) => console.log(...a);
const clean = e => e.filter(x => !/TUNNEL|WebSocket|ERR_|503/.test(x)).slice(0, 8);
(async () => {
  // 1) móvil
  {
    const { browser, page, errors } = await open({ mobile: true, hash: "#analizar", ls: { "tk-cmp-main": [{ s: "XAUUSD", ci: 0, h: 0 }] } });
    await page.waitForSelector(".g3-bot", { timeout: 15000 }); await page.waitForTimeout(4000);
    log("móvil · barra visible:", await page.$eval(".g3-bot", e => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.height), Math.round(e.scrollWidth), Math.round(e.clientWidth)].join(" "); }), "· alto ventana:", await page.evaluate(() => innerHeight));
    log("móvil · leyenda comparado:", await page.$$eval(".g3-lgc", r => r.map(x => getComputedStyle(x).display + " " + x.innerText.replace(/\s+/g, " ")).join(" | ")));
    await page.screenshot({ path: "g3-movil.png" });
    // mantener pulsado no abre el menú
    const box = await page.$eval(".gx-chart", e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    await page.dispatchEvent(".gx-chart canvas", "pointerdown", { pointerType: "touch" });
    await page.dispatchEvent(".gx-chart canvas", "contextmenu", {});
    await page.waitForTimeout(150);
    log("móvil · menú tras mantener pulsado:", await page.$$eval(".g3-cm:not([hidden])", m => m.length));
    // rango 5D con el dedo
    await page.tap('.g3-b[data-g3r="1"]'); await page.waitForTimeout(2500);
    log("móvil · 5D:", await page.evaluate(() => { const X = TkChart.current.X, ch = X.ch, L = ch.getDataList(), v = ch.getVisibleRange(); return X.st.tf + " " + ((L[v.to - 1].timestamp - L[v.from].timestamp) / 864e5).toFixed(2) + " días · bs " + ch.getBarSpace().bar.toFixed(2); }));
    await page.screenshot({ path: "g3-movil-5d.png" });
    log("móvil · errores:", clean(errors));
    await browser.close();
  }
  // 2) práctica (backtesting)
  {
    const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-cmp-main": [{ s: "XAUUSD", ci: 0, h: 0 }] } });
    page.on("dialog", d => d.accept());
    await page.waitForSelector(".g3-bot", { timeout: 15000 }); await page.waitForTimeout(3500);
    log("vivo · comparado en leyenda:", await page.$$eval(".g3-lgc", r => r.length), "· escala:", await page.evaluate(() => TkChart.current.X.ch.getDrawPaneById("candle_pane").getYAxisComponents()[0].name));
    await page.evaluate(() => document.querySelector('.gx-rpbtn').click()); await page.waitForTimeout(1500);
    await page.click('[data-back="7"]'); await page.waitForTimeout(3000);
    log("práctica · rangos desactivados:", await page.$$eval(".g3-b[data-g3r]", b => b.every(x => x.disabled)), "· comparados en leyenda:", await page.$$eval(".g3-lgc", r => r.length));
    await page.keyboard.press("Alt+KeyG"); await page.waitForTimeout(300);
    log("práctica · Alt+G:", await page.$eval(".gx-hint", e => e.hidden ? "" : e.textContent), "· diálogo:", await page.$eval(".gx-modal", e => !e.hidden));
    const box = await page.$eval(".gx-chart", e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    await page.mouse.click(box.x + box.w * 0.4, box.y + box.h * 0.45, { button: "right" }); await page.waitForTimeout(250);
    log("práctica · menú:", await page.$$eval(".g3-cm:not([hidden]) .gx-mi", b => b.map(x => x.querySelector(".g3-l").textContent).join(" | ")));
    await page.keyboard.press("Escape");
    await page.evaluate(() => document.querySelector('.gx-rpbtn').click()); await page.waitForTimeout(3000);
    log("de vuelta en vivo · comparados:", await page.$$eval(".g3-lgc", r => r.length), "· rangos activos:", await page.$$eval(".g3-b[data-g3r]", b => b.every(x => !x.disabled)));
    log("práctica · errores:", clean(errors));
    await browser.close();
  }
  // 3) dos gráficos
  {
    const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-lay": { k: "2v", syms: ["EURUSD", "XAUUSD"], sync: {} } } });
    await page.waitForSelector(".g3-bot", { timeout: 15000 }); await page.waitForTimeout(4500);
    log("dos · barras:", await page.$$eval(".g3-bot", b => b.length), "· botones comparar:", await page.$$eval(".g3-cmpb", b => b.length));
    const boxes = await page.$$eval(".gx-chart", es => es.map(e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }));
    await page.mouse.click(boxes[1].x + boxes[1].w * 0.4, boxes[1].y + boxes[1].h * 0.4, { button: "right" }); await page.waitForTimeout(250);
    log("dos · menú en el 2.º:", await page.$eval(".g3-cm .gx-mi .g3-l", e => e.textContent), "· activo:", await page.evaluate(() => TkChart.current.X.st.sym));
    await page.click('.g3-cm .gx-mi:has-text("Ventana de datos")'); await page.waitForTimeout(250);
    log("dos · ventanas de datos visibles:", await page.$$eval(".g3-dw", d => d.map(x => x.hidden ? "no" : "sí").join(",")));
    await page.keyboard.press("Alt+KeyL"); await page.waitForTimeout(250);
    log("dos · log en los dos:", await page.$$eval('.g3-b[data-g3="log"]', b => b.map(x => x.getAttribute("aria-pressed")).join(",")));
    await page.keyboard.press("Alt+KeyL"); await page.waitForTimeout(200);
    await page.screenshot({ path: "g3-dos.png" });
    log("dos · errores:", clean(errors));
    await browser.close();
  }
})().catch(e => { console.error("FALLO", String(e).slice(0, 600)); process.exit(1); });
