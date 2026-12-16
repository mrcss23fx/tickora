const { open } = require("./harness");
(async () => {
  for (const mobile of [false, true]) {
    const { browser, page, errors } = await open({ mobile, hash: "#backtest", ls: { "tk-onb-done": 1 } });
    await page.waitForTimeout(3500);
    await page.click('.xhead [data-bsnewm="fondeo"]'); await page.waitForTimeout(500);
    console.log(mobile ? "\n== MÓVIL" : "== PC", "| lista abierta al entrar:", await page.$$eval(".rtlist button", B => B.length), "| campo:", await page.$eval(".rtpick-b", b => b.innerText.replace(/\s+/g, " ")));
    await page.screenshot({ path: `sel-${mobile ? "m" : "pc"}-1.png` });
    await page.click('.rtlist [data-firm="wsf"]'); await page.waitForTimeout(300);
    console.log("tras elegir WSF:", await page.evaluate(() => ({ lista: !!document.querySelector(".rtlist"), campo: document.querySelector(".rtpick-b").innerText.replace(/\s+/g, " "), foco: document.activeElement && document.activeElement.className, progs: [...document.querySelectorAll(".rtprogs button")].map(b => b.textContent + (b.getAttribute("aria-pressed") === "true" ? "*" : "")).join(" | "), sizes: [...document.querySelectorAll(".rtsizes button")].map(b => b.textContent + (b.getAttribute("aria-pressed") === "true" ? "*" : "")).join(" ") })));
    await page.screenshot({ path: `sel-${mobile ? "m" : "pc"}-2.png` });
    // desplazar y tocar el tamaño: no debe volver arriba
    await page.evaluate(() => { const b = document.querySelector(".xdr-b"); b.scrollTop = 300; });
    const before = await page.evaluate(() => document.querySelector(".xdr-b").scrollTop);
    await page.click('.rtsizes [data-size="25000"]'); await page.waitForTimeout(200);
    console.log("scroll antes/después:", before, await page.evaluate(() => document.querySelector(".xdr-b").scrollTop), "| foco:", await page.evaluate(() => document.activeElement.dataset.size));
    await page.click('[data-when="live"]'); await page.waitForTimeout(200);
    await page.evaluate(() => { const b = document.querySelector(".xdr-b"); b.scrollTop = b.scrollHeight; });
    await page.screenshot({ path: `sel-${mobile ? "m" : "pc"}-3.png` });
    // teclado: abrir la lista con Enter
    await page.focus(".rtpick-b"); await page.keyboard.press("Enter"); await page.waitForTimeout(200);
    console.log("Enter abre:", await page.$$eval(".rtlist button", B => B.length), "| foco en el campo:", await page.evaluate(() => document.activeElement.hasAttribute("data-firmtoggle")));
    console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 5));
    await browser.close();
  }
})();
