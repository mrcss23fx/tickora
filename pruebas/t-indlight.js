const { open } = require("./harness");
(async () => {
  for (const mobile of [false, true]) {
    const { browser, page } = await open({ mobile, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-hint-boleto": 1, "bt-tema2": "light", "tk-cfg": JSON.stringify({ indFav: ["MACD", "RSI"] }) } });
    await page.waitForTimeout(3500);
    await page.evaluate(() => TkChart.current.X.modalInd("Volatilidad")); await page.waitForTimeout(400);
    if (!mobile) await page.hover('.gxi-add[data-add="ATR"]');
    await page.screenshot({ path: `ind-light-${mobile ? "m" : "pc"}.png` });
    await browser.close();
  }
})();
