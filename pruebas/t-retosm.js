const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: true, hash: "#backtest", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(3500);
  await page.click('[data-bsnewm="fondeo"]'); await page.waitForTimeout(500);
  if (!(await page.$(".rtlist"))) { await page.click(".rtpick-b"); await page.waitForTimeout(150); } await page.click('.rtlist [data-firm="fundingpips"]'); await page.waitForTimeout(200);
  await page.screenshot({ path: "retos-m.png" });
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 6));
  await browser.close();
})();
