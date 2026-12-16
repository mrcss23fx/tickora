const { open } = require("./harness");
const log = (...a) => console.log(...a);
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar" });
  page.on("dialog", d => d.accept());
  await page.waitForSelector(".g3-bot", { timeout: 15000 }); await page.waitForTimeout(3500);
  const box = await page.$eval(".gx-chart", e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
  const at = (fx, fy) => [box.x + box.w * fx, box.y + box.h * fy];
  // dos líneas horizontales con Alt+H
  let [x, y] = at(0.4, 0.35); await page.mouse.move(x, y); await page.keyboard.press("Alt+KeyH"); await page.waitForTimeout(200);
  [x, y] = at(0.4, 0.6); await page.mouse.move(x, y); await page.keyboard.press("Alt+KeyH"); await page.waitForTimeout(200);
  const ov = () => page.evaluate(() => TkChart.current.X.ch.getOverlays({ groupId: "draw" }).map(o => ({ z: o.zLevel || 0, lock: !!o.lock, vis: o.visible !== false, v: +o.points[0].value.toFixed(4) })));
  log("dos líneas:", JSON.stringify(await ov()));
  // al fondo la primera, guardado con z
  [x, y] = at(0.55, 0.35); await page.mouse.click(x, y, { button: "right" }); await page.waitForTimeout(200);
  await page.click('.g3-cm .gx-mi:has-text("Enviar al fondo")'); await page.waitForTimeout(200);
  [x, y] = at(0.55, 0.6); await page.mouse.click(x, y, { button: "right" }); await page.waitForTimeout(200);
  await page.click('.g3-cm .gx-mi:has-text("Traer al frente")'); await page.waitForTimeout(300);
  log("orden:", JSON.stringify(await ov()), "· guardado:", await page.evaluate(() => { const d = JSON.parse(localStorage.getItem("tk-draw-EURUSD") || "null"); const l = d && (Array.isArray(d) ? d : d.list); return l ? l.map(o => o.z || 0).join(",") : "—"; }));
  // bloquear desde el menú
  [x, y] = at(0.55, 0.6); await page.mouse.click(x, y, { button: "right" }); await page.waitForTimeout(200);
  await page.click('.g3-cm .gx-mi:has-text("Bloquear")'); await page.waitForTimeout(200);
  log("bloqueada:", JSON.stringify(await ov()));
  // copiar y pegar desde los menús
  [x, y] = at(0.55, 0.35); await page.mouse.click(x, y, { button: "right" }); await page.waitForTimeout(200);
  await page.click('.g3-cm .gx-mi:has-text("Copiar")'); await page.waitForTimeout(200);
  [x, y] = at(0.3, 0.8); await page.mouse.click(x, y, { button: "right" }); await page.waitForTimeout(200);
  log("pegar en el menú:", await page.$$eval(".g3-cm:not([hidden]) .gx-mi .g3-l", b => b.map(z => z.textContent).filter(t => /Pegar/.test(t)).join("|")));
  await page.click('.g3-cm .gx-mi:has-text("Pegar el dibujo")'); await page.waitForTimeout(250);
  log("tras pegar:", (await ov()).length);
  // ocultar los dibujos desde el menú del gráfico y volver a mostrarlos
  [x, y] = at(0.3, 0.8); await page.mouse.click(x, y, { button: "right" }); await page.waitForTimeout(200);
  await page.click('.g3-cm .gx-mi:has-text("Ocultar los dibujos")'); await page.waitForTimeout(200);
  log("ocultos:", (await ov()).map(o => o.vis).join(","));
  [x, y] = at(0.3, 0.8); await page.mouse.click(x, y, { button: "right" }); await page.waitForTimeout(200);
  await page.click('.g3-cm .gx-mi:has-text("Mostrar los dibujos")'); await page.waitForTimeout(200);
  log("visibles:", (await ov()).map(o => o.vis).join(","));
  // «/» abre indicadores; Alt+R restablece
  await page.mouse.move(...at(0.5, 0.5)); await page.keyboard.press("/"); await page.waitForTimeout(250);
  log("/ abre:", await page.$eval(".gx-dlg h3", e => e.textContent).catch(() => "nada"));
  await page.keyboard.press("Escape"); await page.waitForTimeout(150);
  await page.mouse.wheel(0, 400); await page.waitForTimeout(300);
  const bs0 = await page.evaluate(() => TkChart.current.X.ch.getBarSpace().bar);
  await page.keyboard.press("Alt+KeyR"); await page.waitForTimeout(700);
  log("Alt+R: espacio", bs0.toFixed(2), "→", (await page.evaluate(() => TkChart.current.X.ch.getBarSpace().bar)).toFixed(2), "· última vela visible:", await page.evaluate(() => { const ch = TkChart.current.X.ch, v = ch.getVisibleRange(), n = ch.getDataList().length; return v.to >= n; }));
  // Ctrl+Z deshace el borrado de todos
  log("atajos:", await page.evaluate(() => { const b = document.querySelector('[data-act="keys"]'); if (b) b.click(); const t = document.querySelector(".gx-keys"); return t ? [...t.querySelectorAll(".gx-krow")].map(r => r.innerText.replace(/\s+/g, " ")).filter(s => /Alt G|Alt L|Alt P|Alt I|\/|derecho/.test(s)).join(" | ") : "sin lista"; }));
  log("errores:", errors.filter(e => !/TUNNEL|WebSocket|ERR_|503/.test(e)).slice(0, 6));
  await browser.close();
})().catch(e => { console.error("FALLO", String(e).slice(0, 500)); process.exit(1); });
