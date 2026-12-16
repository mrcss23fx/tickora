const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: true, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-ind2": [{ n: "RSI", p: [], c: null }, { n: "BOLL", p: [], c: null }] } });
  await page.waitForTimeout(4500);
  await page.screenshot({ path: "ind3-m.png" });
  await page.evaluate(() => TkChart.current.X.HK.indDialog(0)); await page.waitForTimeout(300);
  await page.click('.tvd [data-tab="st"]'); await page.waitForTimeout(200);
  await page.screenshot({ path: "ind3-dlg.png" });
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).slice(0, 8));
  await browser.close();
})();
