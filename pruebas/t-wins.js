const { open } = require("./harness");
const shim = t => `(() => { const off = ${t} - Date.now(); const D0 = Date; class FD extends D0 { constructor(...a) { if (!a.length) super(D0.now() + off); else super(...a); } static now() { return D0.now() + off; } } window.Date = FD; })()`;
const setPlan = async page => page.evaluate(() => { const A = TKAPP; A.S.planDoc = { current: Object.assign({}, A.S.basePlan, { wins: [{ start: "09:00", end: "11:00" }, { start: "15:30", end: "18:00" }], start: "09:00", end: "18:00" }), saved: true }; A.S.basePlan = A.effectivePlan(); A.applyAcct(); A.S.lastView = null; A.render(); });
(async () => {
  for (const [hhmm, iso] of [["10:00", "2026-11-30T09:00:00Z"], ["13:00", "2026-11-30T12:00:00Z"], ["16:00", "2026-11-30T15:00:00Z"], ["19:00", "2026-11-30T18:00:00Z"]]) {
    const { browser, page, errors } = await open({ mobile: false, hash: "#inicio", ls: { "tk-onb-done": 1 }, init: shim(Date.parse(iso)) });
    await page.waitForTimeout(4000); await setPlan(page); await page.waitForTimeout(1200);
    const r = await page.evaluate(() => ({
      ph: document.querySelector(".f9").dataset.ph, hi: document.querySelector(".f9-hi").innerText.replace(/\s+/g, " "), sub: document.querySelector(".f9-sub").innerText,
      bar: [...document.querySelectorAll(".hx-c.on .hb-sbar span")].map(s => s.textContent).join("–"), strip: (document.querySelector(".fD-strip .f9-lbl") || {}).textContent,
      inS: TKAPP.inSession(TKAPP.S.plan)
    }));
    console.log(hhmm, JSON.stringify(r));
    if (hhmm === "13:00") await page.screenshot({ path: "wins-13.png" });
    console.log(" errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 5));
    await browser.close();
  }
  // evaluar operaciones y el formulario del plan
  const { browser, page, errors } = await open({ mobile: false, hash: "#plan", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(3500); await setPlan(page); await page.evaluate(() => { location.hash = "#plan"; }); await page.waitForTimeout(1500);
  console.log("evaluate:", await page.evaluate(() => { const A = TKAPP; const mk = h => ({ id: "x" + h, account: "", symbol: "EURUSD", open_time: new Date(`2026-11-30T${h}:00`).toISOString(), sl: 1, status: "closed", r: 1 });
    return ["10:00", "13:00", "16:30"].map(h => h + ":" + (A.evaluate(mk(h)).fail.map(f => f.bad).join("|") || "ok")); }));
  console.log("tarjeta:", await page.evaluate(() => [...document.querySelectorAll(".pkc")].map(e => e.innerText.replace(/\s+/g, " ")).find(t => /Horario/.test(t))));
  console.log("filas:", await page.evaluate(() => [...document.querySelectorAll("#winList .winrow")].map(r => [...r.querySelectorAll("input")].map(i => i.value).join("-")).join(" | ")));
  await page.click("#addWin"); await page.waitForTimeout(200);
  console.log("tras añadir:", await page.evaluate(() => [...document.querySelectorAll("#winList .winrow")].map(r => [...r.querySelectorAll("input")].map(i => i.value).join("-")).join(" | ")));
  await page.locator("#winList .winrow").nth(2).locator("[data-winx]").click(); await page.waitForTimeout(200);
  console.log("tras quitar:", await page.evaluate(() => document.querySelectorAll("#winList .winrow").length));
  // pisar tramos → error
  await page.locator('#winList .winrow').nth(1).locator('[data-win="start"]').fill("10:30");
  let saved = null; page.on("request", rq => { if (rq.url().includes("/rest/v1/docs") && rq.method() === "POST") { try { const b = JSON.parse(rq.postData()); if (b && (b.id === "plan" || (b[0] && b[0].id === "plan"))) saved = b; } catch (e) { } } });
  await page.click('#planForm button[type="submit"]'); await page.waitForTimeout(700);
  console.log("pisados → toast:", await page.evaluate(() => (document.querySelector(".toast") || {}).textContent), "guardado:", !!saved);
  await page.locator('#winList .winrow').nth(1).locator('[data-win="start"]').fill("15:30");
  await page.click('#planForm button[type="submit"]'); await page.waitForTimeout(1200);
  console.log("guardado:", JSON.stringify(saved && (saved.data || saved[0].data)).slice(0, 400));
  await page.evaluate(() => document.getElementById("winList").scrollIntoView()); await page.screenshot({ path: "wins-form.png" });
  console.log(" errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 5));
  await browser.close();
})();
