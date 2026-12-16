const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: true, hash: "#analizar" });
  await page.waitForSelector(".g3-bot", { timeout: 15000 }); await page.waitForTimeout(3500);
  await page.screenshot({ path: "g4m-grafico.png" });
  console.log("pestaña del menú en táctil:", await page.evaluate(() => { const t = document.querySelector(".side-tab"); return t ? getComputedStyle(t).display : "no hay"; }));
  await page.evaluate(() => document.querySelector('[data-act="settings"]').click()); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('[data-stab="escalas"]').click()); await page.waitForTimeout(300);
  await page.screenshot({ path: "g4m-ajustes.png" });
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|ERR_|503/.test(e)).slice(0, 6));
  await browser.close();
})();
