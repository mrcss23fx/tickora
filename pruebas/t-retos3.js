const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#backtest", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(3500);
  await page.click('.xhead [data-bsnewm="fondeo"]'); await page.waitForTimeout(500);
  console.log("grupos:", await page.$$eval(".rtgrp", B => B.map(b => b.textContent).join(" | ")));
  console.log("empresas:", await page.$$eval(".rtlist [role=radiogroup]", G => G.map(g => [...g.querySelectorAll("button")].map(b => b.textContent).join(", ")).join("  //  ")));
  await page.screenshot({ path: "retos3-drawer.png" });
  for (const [f, pg] of [["wsf", "rapid"], ["apex", null], ["lucid", "pro"], ["topstep", null]]) {
    if (!(await page.$(".rtlist"))) { await page.click(".rtpick-b"); await page.waitForTimeout(150); } await page.click(`.rtlist [data-firm="${f}"]`); await page.waitForTimeout(200);
    if (pg) { await page.click(`[data-prog="${pg}"]`); await page.waitForTimeout(200); }
    console.log(`\n${f}:`, await page.$$eval(".rtprogs button", B => B.map(b => b.textContent + (b.getAttribute("aria-pressed") === "true" ? "*" : "")).join(" | ")), "| tamaños:", await page.$$eval('[aria-label="Tamaño de la cuenta"] button', B => B.map(b => b.textContent + (b.getAttribute("aria-pressed") === "true" ? "*" : "")).join(" ")));
    console.log("  normas:", await page.$$eval(".rtrules div", D => D.map(d => d.innerText.replace(/\s+/g, " ")).join("\n   ")));
    console.log("  R:", await page.evaluate(() => [...document.querySelectorAll(".small.muted")].map(e => e.textContent).find(t => /por operación/.test(t))));
  }
  await page.click('[data-when="live"]'); await page.waitForTimeout(200);
  await page.click("[data-go]"); await page.waitForTimeout(3500);
  console.log("\ntras crear Topstep:", await page.evaluate(() => ({ hash: location.hash, acct: JSON.stringify(window.tkReto.acct("live")) })));
  console.log("panel:", await page.evaluate(() => (document.getElementById("rtLive") || {}).innerText));
  await page.screenshot({ path: "retos3-live.png" });
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 6));
  await browser.close();
})();
