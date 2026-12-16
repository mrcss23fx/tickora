const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: true, hash: "#inicio", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(3500);
  console.log("vista:", await page.evaluate(() => [!!document.querySelector(".f9"), !!document.querySelector(".hb-full .hb-grid"), !!document.querySelector(".hz-go")]));
  await page.screenshot({ path: "homem0.png" });
  const go = await page.$(".hz-go"); if (go) { await go.click(); await page.waitForTimeout(1500); }
  console.log("rejilla:", await page.evaluate(() => [...document.querySelectorAll(".hb-grid > .hb-t:not([hidden])")].map(t => t.dataset.hc + ":" + [...t.classList].filter(c => /^hz-/.test(c)).join("")).join(" ")));
  console.log("barra:", await page.$eval(".hz-bar", e => e.innerText.replace(/\s+/g, " ")));
  await page.screenshot({ path: "homem1.png" });
  // tamaño de analizar -> grande; quitar asistente
  await page.click('[data-hzs="analizar"]'); await page.click('[data-hzs="analizar"]'); await page.click('[data-hzs="analizar"]');
  await page.click('[data-hzx="asistente"]'); await page.waitForTimeout(300);
  // añadir nota
  await page.click('[data-hz="add"]'); await page.waitForTimeout(200);
  const it = await page.$$eval(".hz-menu [data-i]", b => b.map(x => x.textContent)); console.log("añadir:", it);
  await page.evaluate(() => { const b = [...document.querySelectorAll(".hz-menu [data-i]")].find(x => /Tu nota/.test(x.textContent)); b.click(); }); await page.waitForTimeout(300);
  // arrastrar calendario al principio
  const a = await page.$('.hb-t[data-hc="calendario"]'), b = await page.$('.hb-t[data-hc="hoy"]');
  const ra = await a.boundingBox(), rb = await b.boundingBox();
  await page.mouse.move(ra.x + ra.width / 2, ra.y + ra.height / 2 + 20); await page.mouse.down();
  await page.mouse.move(rb.x + 20, rb.y + 30, { steps: 12 }); await page.mouse.up(); await page.waitForTimeout(300);
  console.log("orden:", await page.evaluate(() => JSON.parse(localStorage.getItem("tk-hlay")).cur.order.join(",")));
  await page.screenshot({ path: "homem2.png" });
  await page.click('[data-hz="done"]'); await page.waitForTimeout(300);
  await page.fill(".hz-note", "Hoy: máximo 2 operaciones y nada antes de las 15:30"); await page.waitForTimeout(1000);
  console.log("nota:", await page.$eval(".hz-note", e => e.value));
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 5));
  await browser.close();
})();
