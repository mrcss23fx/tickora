const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#inicio", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(2500);
  await page.click('button[aria-label*="stilo"], button[title*="stilo"], [data-style-open]').catch(() => {});
  const r = await page.evaluate(() => { const b = document.querySelector('[data-bgint="media"]'); if (!b) return { found: false }; b.click(); return { found: true }; });
  await page.waitForTimeout(400);
  console.log(r, await page.evaluate(() => ({ ls: localStorage.getItem("tk-bgint"), attr: document.documentElement.dataset.bgint, pressed: [...document.querySelectorAll("[data-bgint]")].map(b => b.dataset.bgint + ":" + b.getAttribute("aria-pressed")) })), errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 3));
  await browser.close();
})();
