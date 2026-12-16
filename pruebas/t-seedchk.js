const { open, setRest } = require("./harness");
const { seedTrades } = require("./seed");
(async () => {
  setRest({ "/rest/v1/trades": seedTrades() });
  const { browser, page, errors } = await open({ mobile: false, hash: "#historial", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(3500);
  console.log(await page.evaluate(() => ({ n: (window.S && S.allTrades || []).length, rows: document.querySelectorAll("tr").length, txt: document.querySelector("main") ? document.querySelector("main").innerText.slice(0, 300) : "" })));
  // botones «Semana» y «3 meses»
  for (const [h, t] of [["#diario", "Semana"], ["#aprender", "3 meses"], ["#conocete", "Objetivo"]]) {
    await page.evaluate(h => { location.hash = h; }, h); await page.waitForTimeout(1500);
    console.log(h, await page.evaluate(t => { const e = [...document.querySelectorAll("button,div.e")].find(x => x.textContent.trim().startsWith(t)); if (!e) return null; const p = e.parentElement; const cs = getComputedStyle(p); return { el: e.outerHTML.slice(0, 160), parent: p.tagName + "." + p.className + " bg=" + cs.backgroundColor + " bd=" + cs.borderTopWidth, gp: p.parentElement.className }; }, t));
  }
  console.log(errors.slice(0, 3));
  await browser.close();
})();
