const { open } = require("./harness");
(async () => {
  for (const mobile of [false, true]) {
    const { browser, page, errors } = await open({ mobile, hash: "#analizar", ls: { "tk-onb-done": 1 } });
    await page.waitForTimeout(4000);
    await page.evaluate(() => { const b = document.querySelector('[data-act="ind"]'); b ? b.click() : TkChart.current.X.modalInd && TkChart.current.X.modalInd(); });
    await page.waitForTimeout(700);
    await page.screenshot({ path: `ind-antes-${mobile ? "m" : "pc"}.png` });
    if (!mobile) { const t = await page.evaluate(() => { const m = document.querySelector(".gx-modal:not([hidden])"); return m ? m.innerText.slice(0, 1500) : "sin modal"; }); console.log(t); }
    await browser.close();
  }
})();
