const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#ajustes", ls: { "tk-onb-done": 1 } });
  for (const h of ["#ajustes", "#noticias", "#resultados", "#cuentas", "#diario"]) {
    await page.evaluate(h => { location.hash = h; }, h); await page.waitForTimeout(2500);
    const n = await page.evaluate(() => ({ seg: document.querySelectorAll(".seg button,.xseg button").length, pills: document.querySelectorAll(".pills button,.pseg button,.chipb").length, tipo: document.querySelectorAll(".tipo").length }));
    console.log(h, JSON.stringify(n));
    await page.screenshot({ path: `sel2-${h.slice(1)}.png` });
  }
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 5));
  await browser.close();
})();
