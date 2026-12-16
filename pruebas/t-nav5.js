const { open } = require("./harness");
(async () => {
  for (const mobile of [false, true]) {
    const { browser, page, errors } = await open({ mobile, hash: "#inicio", ls: { "tk-onb-done": 1 } });
    await page.waitForTimeout(3500);
    const sfx = mobile ? "m" : "d";
    console.log(sfx, "inicio:", await page.evaluate(() => ({ grid: !!document.querySelector(".hb-full .hb-grid"), tabs: [...document.querySelectorAll(".tabs a")].map(a => a.textContent.trim() + (a.getAttribute("aria-current") ? "*" : "")).join(" | "), sw: [...document.querySelectorAll("#main .hx-sw button")].filter(b => getComputedStyle(b).display !== "none").map(b => b.dataset.home3 || b.dataset.home || b.className).join(",") })));
    await page.screenshot({ path: `nav5-${sfx}-inicio.png` });
    for (const h of ["historial", "comofuncionas", "plan", "backtest", "noticias"]) {
      await page.evaluate(h => location.hash = "#" + h, h); await page.waitForTimeout(1500);
      console.log(sfx, h, await page.evaluate(() => ({ tabs: [...document.querySelectorAll(".tabs a[aria-current]")].map(a => a.textContent.trim()).join(","), side: [...document.querySelectorAll(".sidenav .navapp")].map(a => a.textContent.trim() + (a.classList.contains("on") ? "*" : "")).join(" | "), sub: [...document.querySelectorAll(".sidenav .navsub a")].map(a => a.textContent.trim()).join(", "), err: !!document.querySelector("#main") })));
    }
    await page.evaluate(() => location.hash = "#historial"); await page.waitForTimeout(1200);
    await page.screenshot({ path: `nav5-${sfx}-diario.png` });
    // menú de todas las categorías
    await page.evaluate(() => location.hash = "#inicio"); await page.waitForTimeout(1500);
    await page.click("[data-navd]"); await page.waitForTimeout(600);
    console.log(sfx, "menú:", await page.$eval(".navd", e => e.innerText.replace(/\s+/g, " ").slice(0, 400)));
    await page.screenshot({ path: `nav5-${sfx}-menu.png` });
    console.log(sfx, "errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 5));
    await browser.close();
  }
})();
