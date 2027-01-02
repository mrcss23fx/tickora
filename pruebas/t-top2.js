const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar" });
  await page.waitForSelector(".gx-top", { timeout: 20000 }); await page.waitForTimeout(2500);
  await page.screenshot({ path: "top2.png", clip: { x: 0, y: 0, width: 1440, height: 60 } });
  // Reproducción entra y sale
  await page.evaluate(() => document.querySelector('.gx-rpbtn').click()); await page.waitForTimeout(800);
  console.log("reproducción:", await page.$eval(".gx-rpbtn", b => b.getAttribute("aria-pressed")), await page.evaluate(() => TkChart.current.X.MODE));
  await page.evaluate(() => document.querySelector('.gx-rpbtn').click()); await page.waitForTimeout(800);
  console.log("sale:", await page.evaluate(() => TkChart.current.X.MODE));
  // plantillas
  await page.evaluate(() => TkChart.current.X.saveInd([{ n: "RSI", p: [14], c: null }, { n: "EMA", p: [20, 50], c: null }]));
  await page.evaluate(() => document.querySelector('.gx-indtpl').click()); await page.waitForTimeout(300);
  await page.fill(".gx-tplform input", "Mi tendencia"); await page.click(".gx-tplform button"); await page.waitForTimeout(300);
  await page.evaluate(() => TkChart.current.X.saveInd([])); await page.evaluate(() => document.querySelector('.gx-indtpl').click()); await page.waitForTimeout(300);
  await page.click('[data-pick="use:Mi tendencia"]'); await page.waitForTimeout(400);
  console.log("plantilla:", JSON.stringify(await page.evaluate(() => TkChart.current.X.activeInd().map(x => x.n))));
  // búsqueda rápida
  await page.keyboard.press("Control+k"); await page.waitForTimeout(300);
  await page.keyboard.type("15 minutos"); await page.waitForTimeout(200);
  console.log("búsqueda:", await page.$eval(".gx-qlist", e => e.innerText.replace(/\s+/g, " ").slice(0, 120)));
  await page.keyboard.press("Enter"); await page.waitForTimeout(800);
  console.log("marco:", await page.evaluate(() => TkChart.current.X.st.tf));
  await page.evaluate(() => document.querySelector('[data-act="qsearch"]').click()); await page.waitForTimeout(300); await page.keyboard.type("fibonacci retroceso"); await page.keyboard.press("Enter"); await page.waitForTimeout(300);
  console.log("herramienta:", await page.evaluate(() => TkChart.current.X.st.tool));
  // Operar abre el panel
  await page.keyboard.press("Escape");
  await page.click(".gx-operar"); await page.waitForTimeout(400);
  console.log("operar:", await page.$eval(".gx-operar", b => b.getAttribute("aria-pressed")), await page.$eval(".gx-bp", b => b.classList.contains("open")));
  // diseño
  await page.evaluate(() => document.querySelector('#layBtn').click()); await page.waitForTimeout(300);
  console.log("diseños:", await page.$eval("#layMenu", m => !m.hidden), await page.$eval("#layName", e => e.textContent));
  await page.screenshot({ path: "top3.png" });
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 5));
  await browser.close();
})();
