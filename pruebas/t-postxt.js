const { open } = require("./harness");
(async () => {
  for (const mobile of [false, true]) {
  const { browser, page, errors } = await open({ mobile, hash: "#analizar", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(4500);
  const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  await page.evaluate(() => TkChart.current.X.setTool("tkLong"));
  await page.mouse.click(box.x + box.w * 0.4, box.y + box.h * 0.5); await page.waitForTimeout(500);
  const id = await page.evaluate(() => TkChart.current.X.ch.getOverlays({ groupId: "draw" }).find(o => o.name === "tkPos").id);
  await page.evaluate(id => TkChart.current.X.HK.drawSettings(id), id); await page.waitForTimeout(300);
  await page.click('.tvd [data-tab="lb"]'); await page.waitForTimeout(200);
  const typ = async (k, v) => { await page.click(`.tvd [data-k="${k}"]`); await page.keyboard.type(v); };
  const sec = k => page.click(`.tvd [data-lbk="${k}"]`);
  await sec("tp"); await typ("nmTp", "TP1"); await sec("sl"); await typ("nmSl", "SL"); await sec("c"); await typ("nmBuy", "LARGO ORO"); await typ("text", "Ruptura de Londres");
  await page.waitForTimeout(200);
  if (!mobile) await page.screenshot({ path: "postxt-dlg.png" });
  await page.click(".tvd [data-tvok]"); await page.waitForTimeout(300);
  // textos pintados
  const txt = await page.evaluate(id => { const X = TkChart.current.X, o = X.ch.getOverlays({ id })[0]; TkChart.__sel = id;
    const tmpl = window.klinecharts && klinecharts.getOverlayClass ? null : null;
    return { ed: o.extendData, n: X.ch.getOverlays({ groupId: "draw" }).length }; }, id);
  console.log(mobile ? "móvil" : "pc", JSON.stringify(txt.ed));
  await page.mouse.click(box.x + box.w * 0.4 + 5, box.y + box.h * 0.5); await page.waitForTimeout(300);
  await page.screenshot({ path: mobile ? "postxt-m.png" : "postxt.png", clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
  // una nueva posición: recuerda los nombres, no la nota
  await page.evaluate(() => TkChart.current.X.setTool("tkLong"));
  await page.mouse.click(box.x + box.w * 0.2, box.y + box.h * 0.3); await page.waitForTimeout(500);
  const ed2 = await page.evaluate(() => { const L = TkChart.current.X.ch.getOverlays({ groupId: "draw" }).filter(o => o.name === "tkPos"); return L[L.length - 1].extendData; });
  console.log("nueva:", JSON.stringify(ed2));
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).slice(0, 5));
  await browser.close();
  }
})();
