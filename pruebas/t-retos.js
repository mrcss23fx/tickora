const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#backtest", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(3500);
  // en el carrusel, la diapositiva de retos
  await page.click('.xhead [data-bsnewm="fondeo"]'); await page.waitForTimeout(500);
  console.log("empresas:", await page.$$eval(".rtlist button", B => B.map(b => b.textContent).join(" | ")));
  console.log("programas FTMO:", await page.$$eval(".rtprogs button", B => B.map(b => b.textContent + (b.getAttribute("aria-pressed") === "true" ? "*" : "")).join(" | ")));
  console.log("normas:", await page.$$eval(".rtrules div", D => D.map(d => d.innerText.replace(/\s+/g, " ")).join("\n   ")));
  await page.screenshot({ path: "retos-drawer.png" });
  if (!(await page.$(".rtlist"))) { await page.click(".rtpick-b"); await page.waitForTimeout(150); } await page.click('.rtlist [data-firm="fundednext"]'); await page.waitForTimeout(200);
  await page.click('[data-prog="s1"]'); await page.waitForTimeout(200);
  console.log("FundedNext 1-Step:", await page.$$eval(".rtrules div", D => D.slice(0, 3).map(d => d.innerText.replace(/\s+/g, " ")).join(" / ")), "| tamaños:", await page.$$eval('[aria-label="Tamaño de la cuenta"] button', B => B.map(b => b.textContent + (b.getAttribute("aria-pressed") === "true" ? "*" : "")).join(" ")));
  await page.click('[data-when="live"]'); await page.waitForTimeout(200);
  console.log("periodo oculto en directo:", await page.$eval('[data-k="from"]', e => e.closest(".row").style.display));
  await page.click("[data-go]"); await page.waitForTimeout(3500);
  console.log("tras crear:", await page.evaluate(() => ({ hash: location.hash, chLive: localStorage.getItem("tk-chlive"), band: (document.querySelector("#bsBand .tag") || {}).textContent, tag: (document.querySelector(".gx-qreto") || {}).textContent, acct: JSON.stringify(window.tkReto.acct("live")) })));
  console.log("panel:", await page.evaluate(() => (document.getElementById("rtLive") || {}).innerText));
  await page.screenshot({ path: "retos-live.png" });
  // comprar en práctica dentro del reto
  await page.click(".gx-qo .gx-qb"); await page.waitForTimeout(800); await page.click('[data-en="ok"]'); await page.waitForTimeout(600);
  console.log("posición del reto:", await page.evaluate(() => { const x = JSON.parse(localStorage.getItem("tk-paper-pos") || "[]"); return x.map(p => p.ch && p.ch.sid ? "reto" : "práctica").join(","); }));
  // simulamos una caída por debajo de la pérdida diaria
  const r = await page.evaluate(() => { const a = tkReto.acct("live"); return tkReto.equity({ mode: "live", ts: Date.now(), bal: a.bal, eq: a.bal - 3100, eqLow: a.bal - 3100, nOpen: 1 }); });
  await page.waitForTimeout(400);
  console.log("caída:", JSON.stringify(r), "| aviso:", await page.evaluate(() => (document.querySelector("#rtMsg") || {}).innerText));
  await page.click("[data-rtok]");
  await page.click(".gx-qo .gx-qb"); await page.waitForTimeout(300);
  console.log("bloqueado:", await page.evaluate(() => (document.querySelector(".gx-hint") || {}).textContent || JSON.stringify(tkReto.acct("live").blocked)));
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 6));
  await browser.close();
})();
