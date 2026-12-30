const { open } = require("./harness");
(async () => {
  const mobile = process.argv[2] === "m";
  const { browser, page, errors } = await open({ mobile, hash: "#analizar", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(4500);
  const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  // dibujar una línea de tendencia
  const draw = async (tool, pts) => {
    await page.evaluate(t => { const me = TkChart.current; me.X.setTool(t); }, tool);
    for (const [fx, fy] of pts) { await page.mouse.move(box.x + box.w * fx, box.y + box.h * fy); await page.waitForTimeout(80); await page.mouse.click(box.x + box.w * fx, box.y + box.h * fy); await page.waitForTimeout(150); }
    await page.waitForTimeout(400);
  };
  await draw("segment", [[0.35, 0.6], [0.6, 0.35]]);
  const st1 = await page.evaluate(() => { const X = TkChart.current.X, F = document.querySelector(".gx-float"); return { sel: X.st.sel, name: X.st.sel && X.getOv(X.st.sel).name, fHidden: F.hidden, bar: [...F.querySelectorAll(".tvb [data-tv]")].map(b => b.dataset.tv) }; });
  console.log("tendencia:", JSON.stringify(st1));
  await page.screenshot({ path: `tv-${mobile ? "m" : "pc"}-1.png` });
  // grosor
  await page.click('.tvb [data-tv="lw"]'); await page.waitForTimeout(200);
  await page.screenshot({ path: `tv-${mobile ? "m" : "pc"}-2.png` });
  await page.click('.gx-pop [data-k="3"]'); await page.waitForTimeout(200);
  // configuración
  await page.click('.tvb [data-tv="set"]'); await page.waitForTimeout(300);
  await page.selectOption('.tvd [data-k="ext"]', "both"); await page.check('.tvd [data-k="mid"]'); await page.check('.tvd [data-k="plab"]');
  await page.selectOption('.tvd [data-k="stats"]', "values"); await page.check('.tvd [data-k="statsAlw"]');
  await page.click('.tvd [data-end="endR"]'); await page.waitForTimeout(200);
  await page.screenshot({ path: `tv-${mobile ? "m" : "pc"}-3.png` });
  await page.click('.tvd [data-tab="tx"]'); await page.waitForTimeout(150);
  await page.fill('.tvd [data-k="text"]', "Soporte del día"); await page.waitForTimeout(150);
  await page.screenshot({ path: `tv-${mobile ? "m" : "pc"}-4.png` });
  await page.click('.tvd [data-tab="co"]'); await page.waitForTimeout(150);
  await page.screenshot({ path: `tv-${mobile ? "m" : "pc"}-5.png` });
  await page.click('.tvd [data-tab="vi"]'); await page.waitForTimeout(150);
  await page.screenshot({ path: `tv-${mobile ? "m" : "pc"}-6.png` });
  await page.click('.tvd [data-tvok]'); await page.waitForTimeout(400);
  const ed = await page.evaluate(() => { const X = TkChart.current.X; const o = X.ch.getOverlays({ groupId: "draw" }).find(o => o.name === "segment"); return o && o.extendData; });
  console.log("ed:", JSON.stringify(ed));
  await page.mouse.click(box.x + 40, box.y + box.h - 60); await page.waitForTimeout(300);
  await page.screenshot({ path: `tv-${mobile ? "m" : "pc"}-7.png` });
  // Fibonacci
  await draw("fibonacciLine", [[0.3, 0.75], [0.55, 0.25]]);
  await page.screenshot({ path: `tv-${mobile ? "m" : "pc"}-8.png` });
  await page.click('.tvb [data-tv="set"]'); await page.waitForTimeout(300);
  await page.screenshot({ path: `tv-${mobile ? "m" : "pc"}-9.png` });
  await page.uncheck('.tvd [data-lvon="1"]'); await page.click(".tvd [data-alllv]"); await page.check('.tvd [data-lvon="7"]'); await page.selectOption('.tvd [data-k="lvMode"]', "p"); await page.selectOption('.tvd [data-k="labH"]', "right");
  await page.waitForTimeout(200);
  await page.click('.tvd [data-tvok]'); await page.waitForTimeout(300);
  await page.screenshot({ path: `tv-${mobile ? "m" : "pc"}-10.png` });
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).slice(0, 6));
  await browser.close();
})();
