const { open } = require("./harness");
(async () => {
  let ok = true; const chk = (c, m) => { console.log((c ? "OK  " : "NO  ") + m); if (!c) ok = false; };
  { const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-sidehint": 1 } });
    await page.waitForTimeout(4500);
    chk(await page.evaluate(() => getComputedStyle(document.querySelector(".side")).display === "none"), "pc: la barra antigua no está");
    await page.mouse.move(300, 400); await page.mouse.move(2, 400); await page.waitForTimeout(600);
    chk(await page.evaluate(() => !!document.querySelector(".xdrawer.navd.nv2.in")), "pc: al llevar el ratón al borde sale la barra nueva");
    await page.screenshot({ path: "navgx.png" });
    await page.mouse.move(150, 400); await page.waitForTimeout(200);
    chk(await page.evaluate(() => !!document.querySelector(".xdrawer.navd")), "pc: sigue abierta con el ratón encima");
    await page.mouse.move(900, 400); await page.waitForTimeout(800);
    chk(await page.evaluate(() => !document.querySelector(".xdrawer.navd")), "pc: se cierra al sacar el ratón");
    await page.mouse.move(2, 400); await page.waitForTimeout(600);
    await page.click('.xdrawer.navd a[href="#hoy"], .xdrawer.navd [data-nvx]'); await page.waitForTimeout(300);
    chk(await page.evaluate(() => !!document.querySelector(".xdrawer.navd")), "pc: dentro de ella se puede pulsar");
    // dibujar junto al borde no la abre
    await page.mouse.move(2, 600); await page.mouse.down(); await page.mouse.move(200, 600); await page.mouse.up();
    chk(errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).length === 0, "pc: sin errores");
    await browser.close(); }
  { const { browser, page, errors } = await open({ mobile: true, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-sidehint": 1 } });
    await page.waitForTimeout(4500);
    const tab = await page.$(".side-tab");
    if (tab && await tab.isVisible()) { await tab.tap(); await page.waitForTimeout(500); chk(await page.evaluate(() => !!document.querySelector(".xdrawer.navd.nv2")), "móvil: el botón abre la barra nueva"); }
    else console.log("--  móvil: sin botón lateral (usa las pestañas de abajo)");
    chk(errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).length === 0, "móvil: sin errores");
    await browser.close(); }
  console.log(ok ? "TODO BIEN" : "HAY FALLOS");
})();
