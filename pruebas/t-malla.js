const { open } = require("./harness");
(async () => {
  const mobile = process.argv[2] === "m";
  const { browser, page, errors } = await open({ mobile, hash: "#inicio", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(4000);
  const info = await page.evaluate(() => { const c = document.getElementById("tkBg"); return { bgn: document.documentElement.dataset.bgn, cls: document.documentElement.className, canvas: !!c, size: c && [c.width, c.height], disp: c && c.style.display }; });
  console.log(JSON.stringify(info));
  await page.screenshot({ path: `malla-${mobile ? "m" : "pc"}-1.png` });
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `malla-${mobile ? "m" : "pc"}-2.png` });
  const fps = await page.evaluate(() => new Promise(r => { let n = 0; const s = performance.now(); const f = () => { n++; if (performance.now() - s < 2000) requestAnimationFrame(f); else r(n / 2); }; requestAnimationFrame(f); }));
  console.log("fps aprox (sin GPU real):", fps);
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 5));
  await browser.close();
})();
