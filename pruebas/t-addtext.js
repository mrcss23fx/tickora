const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(4500);
  const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const away = { x: box.x + 30, y: box.y + box.h - 30 };
  const draw = async (tool, a, b) => { await page.evaluate(t => TkChart.current.X.setTool(t), tool); await page.mouse.move(a.x, a.y); await page.mouse.click(a.x, a.y); await page.mouse.move(b.x, b.y, { steps: 5 }); await page.mouse.click(b.x, b.y); await page.waitForTimeout(300); await page.mouse.click(away.x, away.y); await page.waitForTimeout(200); };
  const hint = () => page.evaluate(() => { const p = document.querySelector(".tvat"); if (!p || p.hidden) return null; const r = p.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  const A = { x: box.x + box.w * .15, y: box.y + box.h * .55 }, B = { x: box.x + box.w * .45, y: box.y + box.h * .35 };
  await draw("segment", A, B);
  const M = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
  await page.mouse.move(M.x, M.y + 40); await page.mouse.move(M.x, M.y - 12, { steps: 5 }); await page.waitForTimeout(200);
  console.log("sin elegir, sale:", !!(await hint()));
  await page.mouse.click(M.x, M.y); await page.waitForTimeout(300);           // elegirla
  await page.mouse.move(M.x + 150, M.y - 60, { steps: 3 }); await page.waitForTimeout(150);
  console.log("elegida, ratón lejos, sale:", !!(await hint()));
  await page.mouse.move(M.x + 10, M.y - 14, { steps: 5 }); await page.waitForTimeout(200);
  const h = await hint(); console.log("elegida, ratón en la zona del texto, sale:", !!h);
  await page.screenshot({ path: "at-1.png", clip: { x: A.x - 40, y: B.y - 60, width: B.x - A.x + 80, height: A.y - B.y + 120 } });
  if (h) {
    await page.mouse.move(h.x, h.y, { steps: 3 }); await page.waitForTimeout(100); await page.mouse.click(h.x, h.y); await page.waitForTimeout(300);
    await page.keyboard.type("Soporte del día", { delay: 15 });
    await page.screenshot({ path: "at-2.png", clip: { x: A.x - 40, y: B.y - 60, width: B.x - A.x + 80, height: A.y - B.y + 120 } });
    await page.keyboard.press("Enter"); await page.waitForTimeout(400);
    console.log("texto guardado:", await page.evaluate(() => TkChart.current.X.ch.getOverlays({ name: "segment" })[0].extendData.text));
  }
  // rectángulo
  const R1 = { x: box.x + box.w * .55, y: box.y + box.h * .2 }, R2 = { x: box.x + box.w * .8, y: box.y + box.h * .45 };
  await draw("tkRect", R1, R2);
  const C = { x: (R1.x + R2.x) / 2, y: (R1.y + R2.y) / 2 };
  await page.mouse.click(R1.x + 20, R1.y); await page.waitForTimeout(300);
  await page.mouse.move(C.x + 5, C.y + 4, { steps: 5 }); await page.waitForTimeout(200);
  const h2 = await hint(); console.log("rectángulo elegido, centro, sale:", !!h2);
  await page.screenshot({ path: "at-3.png", clip: { x: R1.x - 30, y: R1.y - 30, width: R2.x - R1.x + 60, height: R2.y - R1.y + 60 } });
  if (h2) { await page.mouse.click(h2.x, h2.y); await page.waitForTimeout(250); await page.keyboard.type("Zona de oferta"); await page.mouse.click(away.x, away.y); await page.waitForTimeout(400);
    console.log("texto del rectángulo:", await page.evaluate(() => TkChart.current.X.ch.getOverlays({ name: "tkRect" })[0].extendData.text)); }
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).slice(0, 5));
  await browser.close();
})();
