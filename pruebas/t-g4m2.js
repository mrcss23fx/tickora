const { open } = require("./harness");
(async () => {
  const { browser, page } = await open({ mobile: true, hash: "#analizar" });
  await page.waitForSelector(".g3-bot", { timeout: 15000 }); await page.waitForTimeout(3000);
  console.log(await page.evaluate(() => { const a = document.elementsFromPoint(200, 14).slice(0, 4).map(e => e.tagName + "." + (e.className && e.className.baseVal == null ? String(e.className).slice(0, 40) : "")); return a.join(" > ") + " · scrollY " + scrollY + " · side-tab " + getComputedStyle(document.querySelector(".side-tab")).display; }));
  await page.screenshot({ path: "g4m-top.png", clip: { x: 0, y: 0, width: 390, height: 120 } });
  await browser.close();
})();
