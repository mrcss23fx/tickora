const { open } = require("./harness");
(async () => {
  for (const mobile of [false, true]) {
    for (const [tag, ls] of [["def", {}], ["grid", { "tk-home": JSON.stringify("grid"), "tk-home3": JSON.stringify("grid") }]]) {
      const { browser, page } = await open({ mobile, hash: "#inicio", ls: Object.assign({ "tk-onb-done": 1, "tk-nav": JSON.stringify("old") }, ls) });
      await page.waitForTimeout(4000);
      const info = await page.evaluate(() => ({ sw: [...document.querySelectorAll("#main .hx-sw button")].map(b => (b.dataset.home3 || b.dataset.home || "") + ":" + b.getAttribute("aria-pressed")).join(","), h: document.documentElement.scrollHeight }));
      console.log(mobile ? "m" : "pc", tag, JSON.stringify(info));
      await page.screenshot({ path: `old-${mobile ? "m" : "pc"}-${tag}.png`, fullPage: true });
      await browser.close();
    }
  }
})();
