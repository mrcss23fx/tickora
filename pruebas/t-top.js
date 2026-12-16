const { open } = require("./harness");
(async () => {
  const { browser, page } = await open({ mobile: false, hash: "#analizar" });
  await page.waitForSelector(".gx-top", { timeout: 20000 }); await page.waitForTimeout(2500);
  console.log(await page.$$eval(".gx-top > *, .gx-top .gx-tfq > *", els => els.map(e => (e.className || e.tagName) + ":" + (e.dataset.act || e.dataset.menu || e.dataset.mode || "") + ":" + (e.title || e.textContent || "").slice(0, 40).replace(/\s+/g, " ")).join("\n")));
  console.log("layout:", await page.evaluate(() => [...document.querySelectorAll("[data-lay],[data-layout],.lay-btn,#layBtn")].map(e => e.outerHTML.slice(0, 160)).slice(0, 5)));
  const r = await page.$eval(".gx-top", e => { const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; });
  await page.screenshot({ path: "top.png", clip: { x: 0, y: 0, width: 1440, height: r[1] + r[3] + 40 } });
  await browser.close();
})();
