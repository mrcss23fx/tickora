const { open } = require("./harness");
(async () => {
  const { browser, page } = await open({ mobile: false, hash: "#inicio", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(2500);
  console.log(await page.evaluate(() => { const h = document.querySelector("header.f9-hero"); const cs = getComputedStyle(h, "::before"); return { theme: document.documentElement.dataset.theme, content: cs.content, bg: cs.backgroundImage.slice(0, 80), pos: cs.position, z: cs.zIndex, inset: cs.inset, w: cs.width, h: cs.height, hpos: getComputedStyle(h).position, css: [...document.styleSheets].map(s => s.href).filter(Boolean).filter(x => /extra2/.test(x)) }; }));
  await browser.close();
})();
