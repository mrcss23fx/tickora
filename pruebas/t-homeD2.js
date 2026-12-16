const { open } = require("./harness");
const shim = t => `(() => { const off = ${t} - Date.now(); const D0 = Date; class FD extends D0 { constructor(...a) { if (!a.length) super(D0.now() + off); else super(...a); } static now() { return D0.now() + off; } } window.Date = FD; })()`;
(async () => {
  for (const [tag, iso, mobile] of [["antes", "2026-11-30T11:20:00Z", false], ["antes", "2026-11-30T11:20:00Z", true], ["despues", "2026-11-30T18:30:00Z", false]]) {
    const { browser, page, errors } = await open({ mobile, hash: "#inicio", ls: { "tk-onb-done": 1 }, init: shim(Date.parse(iso)) });
    await page.waitForTimeout(4500);
    console.log(tag, mobile ? "m" : "pc", await page.evaluate(() => ({ ph: (document.querySelector(".f9") || {}).dataset && document.querySelector(".f9").dataset.ph, strip: (document.querySelector(".fD-strip .f9-lbl") || {}).textContent, btn: [...document.querySelectorAll(".fD-act button,.fD-act a")].map(b => b.textContent.trim()).join(" | ") })));
    if (tag === "antes" && !mobile) {
      await page.click(".fD-act [data-pcommit]"); await page.waitForTimeout(600);
      console.log("tras comprometerse:", await page.evaluate(() => (document.querySelector(".fD-act .f9-ok") || {}).textContent));
    }
    if (tag === "despues") {
      await page.click('[data-f9="openclose"]'); await page.waitForTimeout(500);
      console.log("cierre abierto:", await page.evaluate(() => document.querySelectorAll(".fD-close textarea").length));
      await page.screenshot({ path: "homeD-despues.png" });
    } else await page.screenshot({ path: `homeD-antes-${mobile ? "m" : "pc"}.png`, fullPage: !mobile });
    console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 5));
    await browser.close();
  }
})();
