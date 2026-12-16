const { open, setRest } = require("./harness");
const { seedTrades } = require("./seed");
(async () => {
  setRest({ "/rest/v1/trades": seedTrades() });
  const { browser, page } = await open({ mobile: false, hash: "#btanalisis", ls: { "tk-onb-done": 1, "tk-bgmove": "false", "tk-bgint": "\"marcada\"" } });
  await page.waitForTimeout(3500);
  await page.evaluate(() => tkBgAt(120)); await page.waitForTimeout(150);
  const r = await page.evaluate(() => { const e = document.querySelector("div.xk"); const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return { x: b.x, y: b.y, w: b.width, h: b.height, rad: cs.borderRadius, sh: cs.boxShadow.slice(0, 80), before: getComputedStyle(e, "::before").content + " " + getComputedStyle(e, "::before").backgroundImage.slice(0, 60), after: getComputedStyle(e, "::after").content + " " + getComputedStyle(e, "::after").backgroundImage.slice(0, 60) }; });
  console.log(r);
  const clip = { x: r.x - 10, y: r.y - 10, width: r.w + 20, height: r.h + 20 };
  await page.screenshot({ path: "xk-on.png", clip });
  await page.evaluate(() => { document.getElementById("tkBg").style.visibility = "hidden"; }); await page.waitForTimeout(150);
  await page.screenshot({ path: "xk-off.png", clip });
  await browser.close();
})();
