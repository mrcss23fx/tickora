const { open } = require("./harness");
(async () => {
  const { browser, page } = await open({ mobile: false, hash: "#inicio", ls: { "tk-onb-done": 1, "tk-bgmove": "false" } });
  await page.waitForTimeout(2500);
  await page.addStyleTag({ content: ':root[data-bgn="malla"][data-theme="dark"] .f9-hero::before{background:rgba(255,0,0,.5)!important}' });
  await page.evaluate(() => tkBgAt(120)); await page.waitForTimeout(200);
  await page.screenshot({ path: "hero-red.png", clip: { x: 0, y: 60, width: 1440, height: 320 } });
  console.log(await page.evaluate(() => { const h = document.querySelector("header.f9-hero"); const r = h.getBoundingClientRect(); const out = []; let e = h; while (e) { const cs = getComputedStyle(e); out.push(e.tagName + "." + e.className.toString().slice(0, 20) + " z=" + cs.zIndex + " pos=" + cs.position + " iso=" + cs.isolation + " op=" + cs.opacity + " tf=" + cs.transform + " filt=" + cs.filter + " mbm=" + cs.mixBlendMode); e = e.parentElement; } return { r: [r.x, r.y, r.width, r.height], chain: out }; }));
  await browser.close();
})();
