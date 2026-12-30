const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-fx": JSON.stringify({ t: Date.now(), rates: { EUR: 1, USD: 1.08, GBP: .85, JPY: 162, CHF: .94, HKD: 8.4, DKK: 7.46 } }) } });
  await page.waitForTimeout(4000);
  console.log(await page.evaluate(() => { const A = TKAPP, t = (s, e, st, r, c) => { const x = A.posLots(s, e, st, r, c); return s + " " + JSON.stringify(x && { l: x.lots, per: x.per && +x.per.toFixed(2), u: x.u, k: x.k, small: x.small, noFx: x.noFx }); };
    return [t("MNQ1!", 21000, 20980, 100, "USD"), t("MNQ1!", 21000, 20980, 100, "EUR"), t("NQ1!", 21000, 20980, 300, "USD"), t("ES1!", 6000, 5990, 500, "USD"), t("GC1!", 2700, 2690, 1000, "USD"), t("6E1!", 1.08, 1.079, 200, "USD"),
      t("NAS100", 21000, 20980, 100, "USD"), t("GER40", 19000, 18980, 100, "EUR"), t("UK100", 8000, 7980, 100, "EUR"), t("USDJPY", 150, 149.8, 100, "EUR"), t("BTCUSDT", 90000, 89000, 100, "USD"), t("AAPL.US", 200, 195, 100, "EUR"), t("SPA35", 11000, 10980, 100, "EUR"), t("MNQ1!", 21000, 20900, 100, "USD")].join("\n"); }));
  await page.evaluate(() => TkChart.current.setSymbol("MNQ1!")); await page.waitForTimeout(4000);
  const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const n = await page.evaluate(() => TkChart.current.X.ch.getDataList().length); console.log("velas MNQ:", n);
  await page.evaluate(() => TkChart.current.X.setTool("tkLong"));
  await page.mouse.click(box.x + box.w * 0.4, box.y + box.h * 0.5); await page.waitForTimeout(500);
  const id = await page.evaluate(() => TkChart.current.X.ch.getOverlays({ groupId: "draw" }).find(o => o.name === "tkPos").id);
  await page.evaluate(id => TkChart.current.X.HK.drawSettings(id), id); await page.waitForTimeout(300);
  console.log("resumen:", await page.$eval(".tvd-psum", e => e.innerText.replace(/\s+/g, " ")));
  await page.screenshot({ path: "poslot2-in.png" });
  await page.click('.tvd [data-tab="lb"]'); await page.waitForTimeout(200);
  await page.check('.tvd [data-k="onlyMoney"]'); await page.waitForTimeout(100);
  // colores: fondo del objetivo con el selector, borde del stop
  await page.click('.tvd [data-pcol="tpBg"]'); await page.waitForTimeout(200);
  await page.locator(".tvd-pop:not([hidden]) [data-c]").nth(20).click(); await page.waitForTimeout(100);
  await page.click(".tvd .tvd-t"); await page.click('.tvd [data-lbk="sl"]'); await page.check('.tvd [data-k="slBdOn"]'); await page.click('.tvd [data-lbk="c"]');
  await page.click('.tvd [data-pcol="cTx"]'); await page.waitForTimeout(200); await page.locator(".tvd-pop:not([hidden]) [data-c]").nth(5).click(); await page.click(".tvd .tvd-t");
  await page.locator('.tvd [data-k="onlyMoney"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: "poslot2-st.png" });
  await page.click(".tvd [data-tvok]"); await page.waitForTimeout(300);
  console.log("ed:", JSON.stringify(await page.evaluate(id => TkChart.current.X.getOv(id).extendData, id)));
  await page.mouse.click(box.x + 10, box.y + box.h - 40); await page.waitForTimeout(300);
  await page.screenshot({ path: "poslot2.png", clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).slice(0, 5));
  await browser.close();
})();
