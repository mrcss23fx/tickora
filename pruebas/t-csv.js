// Exportar datos (CSV) desde el botón de la cámara: velas, volumen y líneas de los indicadores.
const { open } = require("./harness");
const fs = require("fs");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-hint-boleto": 1, "tk-ind2": JSON.stringify([{ n: "RSI", id: "r1", i: {}, s: {} }, { n: "EMA", id: "e1", i: { len: 50 }, s: {} }, { n: "KDJ", p: [9, 3, 3] }]) } });
  await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.st.lastBar, null, { timeout: 20000 });
  await page.addStyleTag({ content: "#toast{display:none!important}" }); await page.waitForTimeout(2000);
  await page.evaluate(() => document.querySelector('[data-act="shot"]').click()); await page.waitForTimeout(200);
  console.log("menú:", await page.evaluate(() => [...document.querySelectorAll(".gx-pop [data-pick]")].map(b => b.textContent.trim()).join(" | ")));
  await page.click('.gx-pop [data-pick="csv"]'); await page.waitForTimeout(200);
  console.log("ventana:", (await page.evaluate(() => document.querySelector(".gx-dlg").innerText)).replace(/\s+/g, " ").slice(0, 260));
  for (const [fmt, time] of [["es", "local"], ["std", "iso"]]) {
    if (!(await page.evaluate(() => !!document.querySelector("[data-csvgo]")))) { await page.evaluate(() => document.querySelector('[data-act="shot"]').click()); await page.click('.gx-pop [data-pick="csv"]'); await page.waitForTimeout(200); }
    await page.selectOption('[data-cf="fmt"]', fmt); await page.selectOption('[data-cf="time"]', time);
    const [dl] = await Promise.all([page.waitForEvent("download"), page.click("[data-csvgo]")]);
    const p = "csv-" + fmt + ".csv"; await dl.saveAs(p); const txt = fs.readFileSync(p, "utf8"), L = txt.split("\r\n");
    console.log(fmt, time, "→", dl.suggestedFilename(), "· filas:", L.length - 1, "· bom:", txt.charCodeAt(0) === 0xfeff);
    console.log("  cabecera:", L[0].replace(/^﻿/, "").slice(0, 220));
    console.log("  última:", L[L.length - 1].slice(0, 200));
  }
  console.log("errores:", errors.filter(e => !/favicon|ERR_|Failed to load resource|WebSocket|503/.test(e)).slice(0, 5));
  await browser.close();
})();
