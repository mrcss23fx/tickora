const { open, setRest } = require("./harness");
const { seedTrades } = require("./seed");
(async () => {
  const mobile = process.argv[2] === "m";
  setRest({ "/rest/v1/trades": seedTrades() });
  const { browser, page } = await open({ mobile, hash: "#inicio", ls: { "tk-onb-done": 1, "tk-bgmove": "false", "tk-bgint": "\"media\"" } });
  await page.waitForTimeout(3000);
  for (const v of (process.argv[3] || "inicio,hoy,comofuncionas").split(",")) {
    await page.evaluate(v => { location.hash = "#" + v; }, v); await page.waitForTimeout(1800);
    await page.evaluate(() => tkBgAt(120)); await page.waitForTimeout(150);
    await page.screenshot({ path: `vis-${mobile ? "m" : "pc"}-${v}.png` });
  }
  await browser.close();
})();
