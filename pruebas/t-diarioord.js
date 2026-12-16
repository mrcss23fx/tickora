const { open } = require("./harness");
(async () => {
  for (const mobile of [false, true]) {
    const { browser, page, errors } = await open({ mobile, hash: "#inicio", ls: { "tk-onb-done": 1, "tk-sidehint": 1 } });
    await page.waitForTimeout(3500);
    const r = await page.evaluate(() => { const a = TKAPP.NAV_APPS ? TKAPP.NAV_APPS.find(x => x[0] === "diario") : null; return a ? a[2].map(x => x[1]).join(" > ") : "?"; });
    // abrir Diario desde la barra lateral
    let via = "";
    if (!mobile) { await page.click("[data-navd]"); await page.waitForTimeout(400); const it = await page.$('.xdrawer.navd .nv-it:has(.nv-n:text-is("Diario")) .nv-a'); await it.click(); await page.waitForTimeout(300); await page.keyboard.press("Escape"); await page.waitForTimeout(300); await page.evaluate(() => { const t = [...document.querySelectorAll("a[href]")].find(a => /Diario/.test(a.textContent) && a.closest("main")); t && t.click(); }); await page.waitForTimeout(1200);
      via = await page.evaluate(() => [...document.querySelectorAll('.xdrawer.navd .nv-it.open a')].map(a => a.textContent.trim().split("\n")[0]).join(" | ")); }
    else { await page.click('nav.tabs a:has-text("Diario")'); await page.waitForTimeout(1500); via = "pestaña"; }
    const h = await page.evaluate(() => location.hash);
    console.log(mobile ? "móvil" : "pc", "orden:", r, "| barra:", via, "| hash:", h, "| errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).length);
    await browser.close();
  }
})();
