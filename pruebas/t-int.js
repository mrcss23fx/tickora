const { open } = require("./harness");
(async () => {
  const mobile = process.argv[2] === "m";
  for (const lv of ["sutil", "media", "marcada"]) {
    const { browser, page, errors } = await open({ mobile, hash: "#inicio", ls: { "tk-onb-done": 1, "tk-bgmove": "false", "tk-bgint": JSON.stringify(lv) } });
    await page.waitForTimeout(2500);
    await page.evaluate(() => tkBgAt(120)); await page.waitForTimeout(200);
    await page.screenshot({ path: `int-${mobile ? "m" : "pc"}-${lv}.png` });
    console.log(lv, await page.evaluate(() => document.documentElement.dataset.bgint), errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 3));
    await browser.close();
  }
})();
