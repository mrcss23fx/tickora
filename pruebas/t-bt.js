const { open } = require("/home/claude/pruebas/harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar" });
  await page.waitForSelector(".g3-bot", { timeout: 15000 }); await page.waitForTimeout(3000);
  const btn = await page.evaluate(() => { const b = [...document.querySelectorAll(".gx-mode button, button")].find(x => /Reproducción/.test(x.textContent) && x.closest(".gx-top, .gx-mode")); if (b) { b.click(); return b.outerHTML.slice(0, 80); } return null; });
  await page.waitForTimeout(1500);
  await page.click('.rail [data-side-toggle]'); await page.waitForTimeout(400);
  console.log("botón:", btn);
  console.log(JSON.stringify(await page.evaluate(() => ({ bt: document.body.classList.contains("bt-mode"), title: document.querySelector("#anSide .anside-h b").innerText.trim(), note: (document.querySelector("#anSide .btnote") || {}).offsetHeight > 0, form: (document.querySelector("#anSide #anForm") || {}).offsetHeight > 0, scrollH: document.documentElement.scrollHeight, vh: innerHeight }))));
  await page.screenshot({ path: "/home/claude/pruebas/panel-bt.png" });
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|ERR_|503/.test(e)).slice(0, 5));
  await browser.close();
})();
