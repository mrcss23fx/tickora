const { open } = require("./harness");
(async () => {
  const { browser, page } = await open({ mobile: false, hash: "#inicio", ls: { "tk-onb-done": 1, "tk-bgmove": "false" } });
  await page.waitForTimeout(2500);
  await page.evaluate(() => tkBgAt(120)); await page.waitForTimeout(200);
  await page.screenshot({ path: "h-on.png", clip: { x: 0, y: 60, width: 1440, height: 320 } });
  await page.addStyleTag({ content: '.f9-hero::before{display:none!important}' }); await page.waitForTimeout(100);
  await page.evaluate(() => tkBgAt(120)); await page.waitForTimeout(200);
  await page.screenshot({ path: "h-off.png", clip: { x: 0, y: 60, width: 1440, height: 320 } });
  await browser.close();
})();
