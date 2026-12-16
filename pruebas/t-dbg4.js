const { open } = require("./harness");
(async () => {
  const { browser, page } = await open({ mobile: false, hash: "#inicio", ls: { "tk-onb-done": 1, "tk-home3": JSON.stringify("grid"), "tk-home": JSON.stringify("grid"), "tk-hlay": JSON.stringify({ cur: { order: ["resultados", "hoy"], size: { resultados: "l" }, hidden: [], custom: true }, tpls: {}, active: "" }) } });
  await page.waitForTimeout(3500);
  console.log(await page.evaluate(() => { const t = document.querySelector('.hb-t[data-hc="resultados"]'), g = t.parentNode; const cs = getComputedStyle(t); return { cls: t.className, gc: cs.gridColumn, gr: cs.gridRow, ga: cs.gridArea, gcls: g.className, cols: getComputedStyle(g).gridTemplateColumns, areas: getComputedStyle(g).gridTemplateAreas }; }));
  await browser.close();
})();
