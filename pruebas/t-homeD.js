const { open } = require("./harness");
(async () => {
  for (const mobile of [false, true]) {
    const { browser, page, errors } = await open({ mobile, hash: "#inicio", ls: { "tk-onb-done": 1 } });
    await page.waitForTimeout(4500);
    const info = await page.evaluate(() => ({
      fD: !!document.querySelector(".f9.fD"), strip: (document.querySelector(".fD-strip .f9-lbl") || {}).textContent,
      cards: [...document.querySelectorAll(".hx-c")].map(c => c.dataset.hc).join(","), labels: [...document.querySelectorAll(".hx-cl5 button")].map(b => b.textContent + (b.getAttribute("aria-current") === "true" ? "*" : "")).join(" "),
      sw: [...document.querySelectorAll("#main .hx-sw button")].filter(b => getComputedStyle(b).display !== "none").map(b => b.dataset.home3 || b.className).join(","), edit: !!document.querySelector(".hz-go")
    }));
    console.log(mobile ? "m" : "pc", JSON.stringify(info));
    await page.screenshot({ path: `homeD-${mobile ? "m" : "pc"}.png`, fullPage: !mobile });
    // carrusel: ir a «Plan» por su nombre
    await page.click('.hx-cl5 button:has-text("Plan")'); await page.waitForTimeout(400);
    console.log("tras Plan:", await page.evaluate(() => (document.querySelector(".hx-c.on") || {}).dataset.hc), await page.$eval('.hx-cl5 button[aria-current="true"]', b => b.textContent));
    if (!mobile) {
      await page.click('[data-home3="grid"]'); await page.waitForTimeout(1200);
      console.log("cuadros:", await page.evaluate(() => !!document.querySelector(".hb-full .hb-grid")), await page.evaluate(() => localStorage.getItem("tk-home5")));
      await page.click('[data-home3="fase"]'); await page.waitForTimeout(1200);
      console.log("vuelta a D:", await page.evaluate(() => !!document.querySelector(".f9.fD")));
    }
    console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 5));
    await browser.close();
  }
})();
