const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#backtest", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(3500);
  await page.click('.xhead [data-bsnewm="fondeo"]'); await page.waitForTimeout(400);
  console.log("orden del panel:", await page.$$eval(".xdr-b .xsec", S => S.map(x => x.textContent).join(" › ")));
  if (!(await page.$(".rtlist"))) { await page.click(".rtpick-b"); await page.waitForTimeout(150); } await page.click('.rtlist [data-firm="the5ers"]'); await page.waitForTimeout(150);
  console.log("The5ers:", await page.$$eval(".rtprogs button", B => B.map(b => b.textContent).join(" | ")), "·", await page.$eval(".rtrules", e => e.innerText.replace(/\s+/g, " ").slice(0, 260)));
  if (!(await page.$(".rtlist"))) { await page.click(".rtpick-b"); await page.waitForTimeout(150); } await page.click('.rtlist [data-firm="ftmo"]'); await page.waitForTimeout(150);
  await page.click('[data-size="50000"]'); await page.waitForTimeout(150);
  await page.screenshot({ path: "retos-drawer2.png" });
  await page.click("[data-go]"); await page.waitForTimeout(6000);
  const st0 = await page.evaluate(() => ({ bt: document.body.classList.contains("bt-mode"), acct: tkReto.acct("replay"), live: tkReto.acct("live") }));
  console.log("backtesting:", st0.bt, "| reto:", st0.acct && st0.acct.label, st0.acct && st0.acct.size, "| en directo:", st0.live);
  await page.click(".gx-replay .gx-pq[data-sim=\"buy\"]"); await page.waitForTimeout(500); await page.click('[data-en="ok"]'); await page.waitForTimeout(600);
  await page.focus("#tvcard").catch(() => {}); await page.mouse.click(600, 400);
  for (let i = 0; i < 12; i++) { await page.keyboard.press("ArrowRight"); await page.waitForTimeout(120); }
  const s1 = await page.evaluate(() => { const x = TKAPP.S.bts.find(y => y.id === TKAPP.S.btRun.id); return { days: x.ch.days, day: x.ch.day && x.ch.day.k, bal: x.ch.bal, panel: (document.getElementById("rtLive") || {}).innerText }; });
  console.log("tras 12 velas:", JSON.stringify({ days: s1.days, day: s1.day, bal: s1.bal }));
  await page.evaluate(() => TkChart.all.find(c => c.key === "main").hk.closeAll()); await page.waitForTimeout(600);
  const s2 = await page.evaluate(() => { const x = TKAPP.S.bts.find(y => y.id === TKAPP.S.btRun.id); return { bal: x.ch.bal, days: x.ch.days, acct: tkReto.acct("replay").bal, panel: (document.getElementById("rtLive") || {}).innerText.replace(/\s+/g, " ") }; });
  console.log("tras cerrar:", JSON.stringify(s2));
  await page.screenshot({ path: "retos-replay.png" });
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 6));
  await browser.close();
})();
