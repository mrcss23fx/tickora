const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#backtest", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(4000);
  console.log(await page.evaluate(() => ({ hash: location.hash, main: document.querySelector("#main") && document.querySelector("#main").innerText.slice(0, 300) })));
  console.log(errors.slice(0, 5));
  await page.screenshot({ path: "dbg5.png" });
  await browser.close();
})();
