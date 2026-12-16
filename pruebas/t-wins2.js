const { open } = require("./harness");
const shim = t => `(() => { const off = ${t} - Date.now(); const D0 = Date; class FD extends D0 { constructor(...a) { if (!a.length) super(D0.now() + off); else super(...a); } static now() { return D0.now() + off; } } window.Date = FD; })()`;
(async () => {
  for (const [hash, mobile] of [["#plan", false], ["#hoy", false], ["#inicio", true]]) {
    const { browser, page, errors } = await open({ mobile, hash, ls: { "tk-onb-done": 1 }, init: shim(Date.parse("2026-11-30T12:00:00Z")) });
    await page.waitForTimeout(3500);
    await page.evaluate(() => { const A = TKAPP; A.S.planDoc = { current: Object.assign({}, A.S.basePlan, { wins: [{ start: "09:00", end: "11:00" }, { start: "15:30", end: "18:00" }], start: "09:00", end: "18:00" }), saved: true }; A.S.basePlan = A.effectivePlan(); A.applyAcct(); A.S.lastView = null; A.render(); });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `wins-${hash.slice(1)}-${mobile ? "m" : "pc"}.png` });
    console.log(hash, await page.evaluate(() => document.querySelector("#main").innerText.replace(/\s+/g, " ").match(/.{0,60}(09:00|tramo|Tramo|horario).{0,80}/g)?.slice(0, 6)));
    console.log(" errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 5));
    await browser.close();
  }
})();
