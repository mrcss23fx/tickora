const { open } = require("./harness");
(async () => {
  for (const mobile of [false, true]) {
    const { browser, page, errors } = await open({ mobile, hash: "#backtest", ls: { "tk-onb-done": 1 } });
    await page.waitForTimeout(3500);
    await page.click('.xhead [data-bsnewm="clasico"], .xhead [data-bsnew]').catch(async () => { await page.click('.xhead [data-bsnewm="fondeo"]'); });
    await page.waitForTimeout(500);
    const st = () => page.evaluate(() => ({ campo: (document.querySelector('[data-mktoggle="main"]') || {}).innerText, extras: [...document.querySelectorAll(".mkextra .xchip")].map(x => x.textContent).join(","), lista: !!document.querySelector(".mklist"), foco: document.activeElement && (document.activeElement.className || document.activeElement.tagName) }));
    console.log(mobile ? "\n== MÓVIL" : "== PC", JSON.stringify(await st()));
    await page.click('[data-mktoggle="main"]'); await page.waitForTimeout(200);
    console.log("abierta:", await page.$$eval(".mklist button", B => B.length), "grupos:", await page.$$eval(".mklist .rtgrp", G => G.map(g => g.textContent).join(" | ")), "foco:", await page.evaluate(() => document.activeElement.className));
    await page.screenshot({ path: `mk-${mobile ? "m" : "pc"}-1.png` });
    await page.fill(".mkq", "oro"); await page.waitForTimeout(100);
    console.log("busca 'oro':", await page.$$eval(".mklist button:not([hidden])", B => B.filter(b => !b.closest("[hidden]")).map(b => b.innerText.replace(/\s+/g, " ")).join(" / ")));
    await page.press(".mkq", "Enter"); await page.waitForTimeout(200);
    console.log("tras Enter:", JSON.stringify(await st()));
    await page.click('[data-mktoggle="add"]'); await page.waitForTimeout(200);
    await page.fill(".mkq", "nasdaq"); await page.press(".mkq", "Enter"); await page.waitForTimeout(200);
    await page.click('[data-mktoggle="add"]'); await page.waitForTimeout(200);
    await page.click('[data-mkadd="EURUSD"]'); await page.waitForTimeout(200);
    console.log("tras añadir:", JSON.stringify(await st()));
    await page.click('[data-mktoggle="add"]'); await page.waitForTimeout(200);
    await page.fill(".mkq", "zzz"); await page.waitForTimeout(100);
    console.log("sin resultados:", await page.$eval(".mkempty", e => !e.hidden));
    await page.press(".mkq", "Escape"); await page.waitForTimeout(200);
    console.log("Escape cierra la lista y no el cajón:", JSON.stringify(await st()), !!(await page.$(".xdrawer")));
    await page.screenshot({ path: `mk-${mobile ? "m" : "pc"}-2.png` });
    console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 5));
    await browser.close();
  }
})();
