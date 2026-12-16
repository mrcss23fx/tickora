// PSAR (everget) y Colored EMA /SMA: se añaden desde la ventana, se dibujan, leyenda, y la ventana de ajustes como la de TradingView.
const { open } = require("./harness");
const ok = (n, c, x) => { console.log((c ? "OK  " : "MAL ") + n + (c || x === undefined ? "" : " → " + JSON.stringify(x).slice(0, 400))); if (!c) process.exitCode = 1; };
(async () => {
  for (const mobile of [false, true]) {
    const tag = mobile ? "móvil" : "pc";
    const { browser, page, errors } = await open({ mobile, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-hint-boleto": 1, "tk-tf": '"15m"' } });
    await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.st.lastBar, null, { timeout: 20000 });
    await page.addStyleTag({ content: "#toast{display:none!important}" }); await page.waitForTimeout(1200);
    // añadir los dos desde la ventana de indicadores, buscando
    await page.evaluate(() => TkChart.current.X.modalInd()); await page.waitForTimeout(300);
    for (const q of ["psar", "colored"]) {
      await page.fill(".gxi-search input", q); await page.waitForTimeout(250);
      const rows = await page.$$eval(".gxi-add", b => b.map(x => x.dataset.add + ": " + x.textContent.trim().slice(0, 60)));
      if (!mobile) console.log("   buscar «" + q + "»:", rows.join(" | "));
      await page.evaluate(id => document.querySelector(`.gxi-add[data-add="${id}"]`).click(), q === "psar" ? "PSAR" : "CEMA"); await page.waitForTimeout(400);
    }
    await page.evaluate(() => document.querySelector("[data-close]").click()); await page.waitForTimeout(1500);
    const r = await page.evaluate(() => { const X = TkChart.current.X, a = X.activeInd(), ch = X.ch; return { lista: a.map(x => x.n), leyenda: [...document.querySelectorAll(".gx-lgr .n")].map(e => e.textContent.trim()), panes: ch.getIndicators().filter(i => /^tvi_/.test(i.id)).map(i => i.paneId) }; });
    ok(tag + ": añadidos", JSON.stringify(r.lista) === '["PSAR","CEMA"]', r);
    ok(tag + ": en el gráfico (encima de las velas)", r.panes.every(p => p === "candle_pane"), r.panes);
    ok(tag + ": leyenda «PSAR» y «Colored EMA /SMA 20 8»", r.leyenda.includes("PSAR") && r.leyenda.some(t => t.startsWith("Colored EMA /SMA 20 8")), r.leyenda);
    const v = await page.evaluate(() => { const X = TkChart.current.X, a = X.activeInd(), ch = X.ch, s = TkInd.series(ch, a[1]); return s.map(z => z.t + ":" + (z.a.filter(x => x != null).length)); });
    ok(tag + ": EMA y SMA con valores", v.length === 2 && v.every(t => +t.split(":")[1] > 100), v);
    await page.screenshot({ path: `/tmp/psar-chart-${tag}.png` });
    // ajustes del PSAR
    await page.evaluate(() => TkInd.dialog(TkChart.current.X, 0, () => {})); await page.waitForTimeout(300);
    const d1 = await page.evaluate(() => ({ t: document.querySelector(".tvi .tvd-t").textContent, tabs: [...document.querySelectorAll(".tvi [data-tab]")].map(b => b.textContent), rows: [...document.querySelectorAll(".tvi [data-body] .tvd-row,.tvi [data-body] .tvd-sub")].map(e => e.textContent.trim().replace(/\s+/g, " ")) }));
    ok(tag + ": título «PSAR»", d1.t === "PSAR", d1.t);
    ok(tag + ": pestañas", d1.tabs.join("|") === "Entradas de datos|Estilo|Visibilidad", d1.tabs);
    ok(tag + ": entradas como TradingView", d1.rows.join("|") === "Calculation|Start|Increment|Maximum|Visuals|Point Width|Show Buy/Sell Labels|Highlight Start Points|Highlight State", d1.rows);
    await page.screenshot({ path: `/tmp/psar-in-${tag}.png` });
    await page.click('.tvi [data-tab="st"]'); await page.waitForTimeout(200);
    const d2 = await page.evaluate(() => [...document.querySelectorAll(".tvi [data-body] .tvd-row,.tvi [data-body] .tvd-sub")].map(e => { const c = e.querySelector("input[type=checkbox]"); const s = e.querySelector("select"); return (c ? (c.checked ? "☑ " : "☐ ") : "") + (s ? (e.querySelector(".tvd-l").textContent.trim()) : e.textContent.trim().replace(/\s+/g, " ")) + (s ? " [" + s.options[s.selectedIndex].text + "]" : ""); }));
    ok(tag + ": estilo como TradingView", d2.join("|") === "☑ PSAR|Color 0|Color 1|☑ Long Start [Debajo de la barra]|☐ Buy Label [Absoluto]|☑ Short Start [Encima de la barra]|☐ Sell Label [Absoluto]|☐ Trade State Filling|Color 0|Color 1|Valores de salida|Precisión [Por defecto]|☐ Etiquetas en la escala de precios|☐ Valores en la línea de estado|Valores de entrada|☐ Entradas en línea de estado", d2);
    await page.screenshot({ path: `/tmp/psar-st-${tag}.png` });
    if (!mobile) {
      // cambiar la forma de Long Start a círculo y el sitio a Absoluto (como el original), y el color 0 del PSAR a opaco
      await page.click('.tvi [data-shb="longStart"]'); await page.waitForTimeout(150);
      await page.click('.tvd-pop [data-shk="circle"]'); await page.waitForTimeout(150);
      await page.selectOption('.tvi [data-sat="longStart"]', "abs"); await page.waitForTimeout(150);
      await page.click('.tvi [data-ptb="psar"]'); await page.waitForTimeout(150);
      const tys = await page.$$eval(".tvd-pop [data-ty]", b => b.map(x => x.textContent.trim())); ok("tipos de trazo", tys.length === 10 && tys.includes("Círculos"), tys);
      await page.click(".tvi .tvd-t"); await page.waitForTimeout(150);
      const s = await page.evaluate(() => { const x = TkChart.current.X.activeInd()[0]; return x.s; });
      ok("guardado: forma y sitio", s.sh && s.sh.longStart && s.sh.longStart.kind === "circle" && s.sh.longStart.at === "abs", s);
      await page.click('.tvi [data-x]'); await page.waitForTimeout(200);
      const s2 = await page.evaluate(() => TkChart.current.X.activeInd()[0].s || {});
      ok("Cancelar deshace", !(s2.sh && s2.sh.longStart && s2.sh.longStart.kind), s2);
    } else await page.click('.tvi [data-x]');
    await page.waitForTimeout(200);
    // ajustes de Colored EMA /SMA
    await page.evaluate(() => TkInd.dialog(TkChart.current.X, 1, () => {})); await page.waitForTimeout(300);
    const d3 = await page.evaluate(() => ({ t: document.querySelector(".tvi .tvd-t").textContent, rows: [...document.querySelectorAll(".tvi [data-body] .tvd-row")].map(e => { const c = e.querySelector("input[type=checkbox]"), n = e.querySelector("input[type=number]"); return (c ? (c.checked ? "☑ " : "☐ ") : "") + e.textContent.trim() + (n ? " " + n.value : ""); }) }));
    ok(tag + ": título «Colored EMA /SMA»", d3.t === "Colored EMA /SMA", d3.t);
    ok(tag + ": entradas", d3.rows.join("|") === "☑ Show EMA on chart|Ema Length 20|☑ Show SMA on chart|Sma Length 8", d3.rows);
    await page.screenshot({ path: `/tmp/cema-in-${tag}.png` });
    await page.click('.tvi [data-tab="st"]'); await page.waitForTimeout(200);
    const d4 = await page.evaluate(() => [...document.querySelectorAll(".tvi [data-body] .tvd-row,.tvi [data-body] .tvd-sub")].map(e => { const c = e.querySelector("input[type=checkbox]"); const sl = e.querySelector("select"); return (c ? (c.checked ? "☑ " : "☐ ") : "") + (sl ? e.querySelector(".tvd-l").textContent.trim() + " " + sl.options[sl.selectedIndex].text : e.textContent.trim().replace(/\s+/g, " ")); }));
    ok(tag + ": estilo de Colored EMA /SMA", d4.join("|") === "☑ EMA|Color 0|Color 1|Color 2|☑ SMA|Color 0|Color 1|Color 2|Valores de salida|Precisión Por defecto|☑ Etiquetas en la escala de precios|☑ Valores en la línea de estado|Valores de entrada|☑ Entradas en línea de estado", d4);
    await page.screenshot({ path: `/tmp/cema-st-${tag}.png` });
    await page.click('.tvi [data-x]'); await page.waitForTimeout(200);
    ok(tag + ": sin errores", !errors.filter(e => !/favicon|ERR_|Failed to load resource|WebSocket|503/.test(e)).length, errors.filter(e => !/favicon|ERR_|Failed to load resource|WebSocket|503/.test(e)));
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
