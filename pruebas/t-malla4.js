const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#grafico", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(3500);
  console.log("gráfico:", JSON.stringify(await page.evaluate(() => tkBgInfo())));
  await page.evaluate(() => { location.hash = "#inicio"; }); await page.waitForTimeout(2500);
  console.log("inicio:", JSON.stringify(await page.evaluate(() => tkBgInfo())));
  await page.evaluate(() => { document.documentElement.dataset.theme = "light"; }); await page.waitForTimeout(400);
  console.log("claro:", JSON.stringify(await page.evaluate(() => tkBgInfo())));
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 5));
  await browser.close();
})();
