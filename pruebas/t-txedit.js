// Escribir el texto de los dibujos ahí mismo: Intro hace una línea nueva, pulsar encima del texto lo edita, al colocar un texto se escribe.
const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(4500);
  const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const away = { x: box.x + 30, y: box.y + box.h - 30 };
  const draw = async (tool, a, b, keep) => { await page.evaluate(t => TkChart.current.X.setTool(t), tool); await page.mouse.move(a.x, a.y); await page.mouse.click(a.x, a.y); if (b) { await page.mouse.move(b.x, b.y, { steps: 5 }); await page.mouse.click(b.x, b.y); } await page.waitForTimeout(300); if (!keep) { await page.mouse.click(away.x, away.y); await page.waitForTimeout(200); } };
  const hint = () => page.evaluate(() => { const p = document.querySelector(".tvat"); if (!p || p.hidden) return null; const r = p.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  const ed = () => page.evaluate(() => { const t = document.querySelector(".tvat-in"); return t ? { v: t.value, focus: document.activeElement === t } : null; });
  const txt = n => page.evaluate(n => { const o = TkChart.current.X.ch.getOverlays({ name: n }).pop(); return o && o.extendData.text; }, n);
  const shot = (f, a, b) => page.screenshot({ path: f, clip: { x: Math.min(a.x, b.x) - 60, y: Math.min(a.y, b.y) - 80, width: Math.abs(b.x - a.x) + 120, height: Math.abs(b.y - a.y) + 160 } });

  // 1. línea: «+ Añadir texto», Intro = línea nueva, clic fuera guarda
  const A = { x: box.x + box.w * .15, y: box.y + box.h * .55 }, B = { x: box.x + box.w * .45, y: box.y + box.h * .35 }, M = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
  await draw("segment", A, B);
  await page.mouse.click(M.x, M.y); await page.waitForTimeout(300);
  await page.mouse.move(M.x + 10, M.y - 14, { steps: 5 }); await page.waitForTimeout(200);
  const h = await hint(); console.log("línea elegida: sale «+ Añadir texto»:", !!h);
  await page.mouse.click(h.x, h.y); await page.waitForTimeout(250);
  await page.keyboard.type("Soporte del día"); await page.keyboard.press("Enter"); await page.keyboard.type("segunda línea");
  const e1 = await ed(); console.log("Intro no cierra:", !!e1, "· texto en el cuadro:", JSON.stringify(e1 && e1.v));
  await shot("tx-1.png", A, B);
  await page.mouse.click(away.x, away.y); await page.waitForTimeout(400);
  console.log("guardado:", JSON.stringify(await txt("segment")), "· cuadro cerrado:", !(await ed()));
  await shot("tx-2.png", A, B);

  // 2. pulsar encima del texto de la línea elegida: se edita
  await page.mouse.click(M.x, M.y); await page.waitForTimeout(350);
  const r1 = await page.evaluate(id => { const r = TkChart.U.D.TXR.get(id); return r; }, await page.evaluate(() => TkChart.current.X.ch.getOverlays({ name: "segment" })[0].id));
  const cr = box; const tp = { x: cr.x + r1.x - Math.sin(r1.ang) * 0 , y: cr.y + r1.y - 12 };
  await page.mouse.click(tp.x, tp.y); await page.waitForTimeout(450);
  let e2 = await ed(); console.log("pulsar el texto de la línea elegida abre la escritura:", !!e2, e2 && JSON.stringify(e2.v), "foco:", e2 && e2.focus);
  await shot("tx-3.png", A, B);
  await page.keyboard.press("End"); await page.keyboard.type(" (editada)"); await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  console.log("tras Esc:", JSON.stringify(await txt("segment")));

  // 3. colocar un texto: se escribe ahí mismo
  const T = { x: box.x + box.w * .55, y: box.y + box.h * .65 };
  await draw("tkText", T, null, true); await page.waitForTimeout(200);
  let e3 = await ed(); console.log("al colocar un texto se escribe ahí:", !!e3, e3 && JSON.stringify(e3.v), "foco:", e3 && e3.focus);
  await page.keyboard.type("Uno"); await page.keyboard.press("Enter"); await page.keyboard.type("Dos y tres");
  await shot("tx-4.png", T, { x: T.x + 200, y: T.y + 40 });
  await page.mouse.click(away.x, away.y); await page.waitForTimeout(400);
  console.log("texto:", JSON.stringify(await txt("tkText")));
  await shot("tx-5.png", T, { x: T.x + 200, y: T.y + 40 });
  // pulsar encima (elegido) → edita
  await page.mouse.click(T.x + 15, T.y); await page.waitForTimeout(350); await page.mouse.click(T.x + 15, T.y + 2); await page.waitForTimeout(450);
  let e4 = await ed(); console.log("pulsar el texto elegido lo edita:", !!e4, e4 && JSON.stringify(e4.v));
  await page.keyboard.press("Escape"); await page.waitForTimeout(250);
  // doble clic abre la configuración, no la escritura
  await page.mouse.dblclick(T.x + 15, T.y); await page.waitForTimeout(500);
  console.log("doble clic: configuración", await page.evaluate(() => !!document.querySelector(".gx-modal:not([hidden]) .tvdlg, .tvdlg")), "· escritura:", !!(await ed()));
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);

  // 4. rectángulo con texto de dos líneas
  const R1 = { x: box.x + box.w * .6, y: box.y + box.h * .15 }, R2 = { x: box.x + box.w * .85, y: box.y + box.h * .4 }, C = { x: (R1.x + R2.x) / 2, y: (R1.y + R2.y) / 2 };
  await draw("tkRect", R1, R2);
  await page.mouse.click(R1.x + 20, R1.y); await page.waitForTimeout(300);
  await page.mouse.move(C.x + 5, C.y + 4, { steps: 5 }); await page.waitForTimeout(200);
  const h2 = await hint(); console.log("rectángulo: sale «+ Añadir texto»:", !!h2);
  if (h2) { await page.mouse.click(h2.x, h2.y); await page.waitForTimeout(250); await page.keyboard.type("Zona de oferta"); await page.keyboard.press("Enter"); await page.keyboard.type("H4");
    await shot("tx-6.png", R1, R2); await page.mouse.click(away.x, away.y); await page.waitForTimeout(400);
    console.log("rectángulo:", JSON.stringify(await txt("tkRect"))); await shot("tx-7.png", R1, R2); }
  // recargar: se conserva con sus líneas
  await page.reload(); await page.waitForTimeout(4500);
  console.log("tras recargar:", JSON.stringify(await txt("segment")), JSON.stringify(await txt("tkText")), JSON.stringify(await txt("tkRect")));
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_|503/.test(e)).slice(0, 5));
  await browser.close();
})();
