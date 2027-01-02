const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-cfg": JSON.stringify({ axBgMode: "own", axBg: "#2a1f4d", lastColMode: "fixed", lastCol: "#f5c542" }) } });
  await page.waitForSelector(".gx-top", { timeout: 20000 }); await page.waitForTimeout(2500);
  console.log(await page.evaluate(() => { const ch = TkChart.current.X.ch; return { ax: ch.getDom("candle_pane", "yAxis").style.background, last: ch.getStyles().candle.priceMark.last.upColor }; }));
  await page.screenshot({ path: "axis.png" });
  await page.evaluate(() => document.querySelector('[data-act="settings"]').click()); await page.waitForTimeout(300);
  await page.evaluate(() => { const b = [...document.querySelectorAll(".gx-dlg button, .gx-dlg [role=tab]")].find(x => /Escalas/.test(x.textContent)); b && b.click(); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: "axis-set.png" });
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 5));
  await browser.close();
})();
