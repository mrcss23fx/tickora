// Toques en móvil: cada cosa debe responder al primer toque (toques reales con la pantalla táctil simulada)
const { open } = require("./harness");
const W = +process.env.W || 390, H = +process.env.H || 844;
(async () => {
  const { browser, page, errors } = await open({ mobile: true, w: W, h: H, hash: "#analizar", ls: { "tk-tipseen": 1 } });
  await page.waitForSelector(".g3-bot", { timeout: 15000 }); await page.waitForTimeout(3500);
  const cdp = await page.context().newCDPSession(page);
  const res = []; const ok = (c, m) => { res.push(!!c); console.log((c ? "OK  " : "NO  ") + m); };
  const vis = s => page.evaluate(s => { const e = [...document.querySelectorAll(s)].find(e => e.offsetParent || getComputedStyle(e).position === "fixed"); if (!e) return null; const b = e.getBoundingClientRect(); return b.width && b.height ? { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height } : null; }, s);
  const tap = async (x, y, wait = 350) => { await page.touchscreen.tap(x, y); await page.waitForTimeout(wait); };
  /* toque con el dedo de verdad: baja, se mueve unos píxeles y sube */
  const wob = async (x, y, d = 7, wait = 450) => { await touch("touchStart", [[x, y]]); await page.waitForTimeout(40); await touch("touchMove", [[x + d * 0.6, y + d * 0.4]]); await page.waitForTimeout(30); await touch("touchMove", [[x + d * 0.7, y + d * 0.5]]); await touch("touchEnd", []); await page.waitForTimeout(wait); };
  const tapSel = async (s, wait) => { const b = await vis(s); if (!b) { console.log("   (no está: " + s + ")"); return false; } await tap(b.x, b.y, wait); return true; };
  const touch = async (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
  const drag = async (x0, y0, x1, y1, n = 12) => { await touch("touchStart", [[x0, y0]]); await page.waitForTimeout(60); for (let i = 1; i <= n; i++) { await touch("touchMove", [[x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]]); await page.waitForTimeout(16); } await touch("touchEnd", []); await page.waitForTimeout(400); };
  const S = () => page.evaluate(() => { const X = TkChart.current.X; const d = X.ch.getOverlays({ groupId: "draw" }); return { tool: X.st.tool, sel: X.st.sel || null, n: d.length, names: d.map(o => o.name), pop: !!document.querySelector(".gx-pop:not([hidden])"), dlg: !!document.querySelector(".gx-modal:not([hidden]) .gx-dlg, .gx-dlg:not([hidden])"), float: !!document.querySelector(".gx-float:not([hidden])"), tf: X.st.tf }; });
  const cv = await vis(".gx-chart"); const cx = cv.x, cy = cv.y; console.log("gráfico", JSON.stringify(cv));

  // menús de arriba
  ok(await tapSel(".gx-tfdd") && (await S()).pop, "marco: un toque abre la lista");
  console.log("   lista:", await page.evaluate(() => [...document.querySelectorAll(".gx-pop button")].slice(0, 6).map(b => Object.keys(b.dataset).map(k => k + "=" + b.dataset[k]).join(",")).join(" | ")));
  ok(await tapSel('.gx-pop [data-tfq="1h"], .gx-pop [data-tf="1h"], .gx-pop [data-pick="1h"]', 1200) && (await S()).tf === "1h", "marco: un toque en 1h lo cambia");
  await page.evaluate(() => TkChart.current.X.closePop());
  ok(await tapSel('.gx-pen') && await page.evaluate(() => !!document.querySelector(".gx.tools-on")), "lápiz: un toque saca las herramientas");
  // herramienta línea horizontal desde su grupo
  ok(await tapSel('[data-more="lines"]') && (await S()).pop, "flechita del grupo de líneas: abre la lista");
  ok(await tapSel('.gx-pop [data-pick="horizontalStraightLine"]') && (await S()).tool === "horizontalStraightLine", "un toque elige «Línea horizontal»");
  await tap(cx - 60, cy - 120, 600); let s = await S();
  ok(s.n === 1, "un toque en el gráfico pone la línea (" + s.n + ")");
  if (s.sel) { await tap(cx - 40, cy + 150, 500); }
  s = await S(); console.log("   tras tocar fuera:", JSON.stringify(s));
  await wob(cx + 30, cy - 112); s = await S();
  ok(!!s.sel && s.float, "un toque 8 px por debajo de la línea, moviendo un poco el dedo, la elige y sale su barra");
  await wob(cx - 40, cy + 150); s = await S();
  ok(!s.sel, "un toque fuera moviendo un poco el dedo la suelta");
  await tap(cx + 30, cy - 128, 500); s = await S();
  ok(!!s.sel && s.float, "un toque 8 px por encima de la línea la elige");
  const p0 = await page.evaluate(() => TkChart.current.X.ch.getOverlays({ groupId: "draw" })[0].points[0].value);
  await drag(cx + 30, cy - 120, cx + 30, cy - 40); const p1 = await page.evaluate(() => TkChart.current.X.ch.getOverlays({ groupId: "draw" })[0].points[0].value);
  ok(p1 < p0, "arrastrar la línea con el dedo la mueve (" + p0 + " → " + p1 + ")");
  s = await S(); ok(!!s.sel, "sigue elegida tras moverla");
  ok(await tapSel('.gx-float [data-fact="del"], .gx-float [data-act="del"], .gx-float [aria-label^="Borrar"], .gx-float [aria-label^="Eliminar"]') && (await S()).n === 0, "un toque en la papelera la borra");
  // rectángulo: dos toques
  await page.evaluate(() => { const b = document.querySelector('.gx-tools [data-grp="shapes"] .gx-tool'); }); 
  ok(await tapSel('.gx-tools [data-grp="shapes"] > .gx-tool') && (await S()).pop && (await S()).tool === "cursor", "tocar el grupo de figuras abre su lista (sin elegir nada aún)");
  await page.screenshot({ path: "touch-grp.png" });
  ok(await tapSel('.gx-pop [data-pick="tkRect"]') && (await S()).tool === "tkRect" && !(await S()).pop, "un toque en Rectángulo lo elige y cierra la lista");
  await wob(cx - 100, cy - 60, 8, 300); await wob(cx + 20, cy + 40, 8, 600); s = await S();
  ok(s.n === 1 && s.names[0] === "tkRect", "dos toques (moviendo un poco el dedo) dibujan el rectángulo (" + s.names + ")");
  await tap(cx + 100, cy + 200, 400); s = await S(); const wasSel = !!s.sel;
  await tap(cx - 40, cy - 10, 500); s = await S();
  ok(!!s.sel, "un toque dentro del rectángulo lo elige" + (wasSel ? " (estaba elegido)" : ""));
  const r0 = await page.evaluate(() => JSON.stringify(TkChart.current.X.ch.getOverlays({ groupId: "draw" })[0].points));
  await drag(cx - 40, cy - 10, cx + 10, cy - 10); const r1 = await page.evaluate(() => JSON.stringify(TkChart.current.X.ch.getOverlays({ groupId: "draw" })[0].points));
  ok(r0 !== r1, "arrastrar el rectángulo lo mueve");
  await page.screenshot({ path: "touch-rect.png" });
  // posición larga: un toque
  ok(await tapSel('[data-more="measure"]') && await tapSel('.gx-pop [data-pick="tkLong"]') && (await S()).tool === "tkLong", "elige Posición larga");
  await tap(cx - 80, cy + 120, 700); s = await S();
  ok(s.names.includes("tkPos"), "un toque pone la posición (" + s.names + ")");
  await page.screenshot({ path: "touch-long.png" });
  // borde del rectángulo con un toque impreciso, sin el rectángulo elegido
  await page.evaluate(() => { const X = TkChart.current.X; X.ch.getOverlays({ groupId: "draw" }).filter(o => o.name === "tkPos").forEach(o => X.ch.removeOverlay({ id: o.id })); });
  await tap(cx + 150, cy + 250, 400);
  // favoritos en el móvil
  const fv = await vis(".gx-favbar"); ok(!!fv, "la barra de favoritos se ve en el móvil");
  ok(await tapSel('.gx-favbar [data-tool="segment"]') && (await S()).tool === "segment", "un toque en un favorito elige la herramienta");
  await wob(cx - 120, cy + 100, 6, 300); await wob(cx - 20, cy + 60, 6, 600); s = await S();
  ok(s.names.includes("segment"), "y con dos toques se dibuja (" + s.names + ")");
  // pantalla completa con el botón de abajo
  await page.evaluate(() => { const t = document.querySelector(".toast"); if (t) t.remove(); });
  ok(await tapSel("#fullBtn", 800), "botón de pantalla completa");
  const fc = await page.evaluate(() => { const r = document.getElementById("tvcard").getBoundingClientRect(), c = document.querySelector(".gx-canvas").getBoundingClientRect(); return { h: r.height, w: r.width, ch: c.height, vh: innerHeight, vw: innerWidth }; });
  ok(fc.h >= fc.vh - 1 && fc.w >= fc.vw - 1 && fc.ch > 650, "ocupa toda la pantalla y el gráfico crece (" + JSON.stringify(fc) + ")");
  await tapSel("#fullBtn", 800);
  ok(await page.evaluate(() => !document.getElementById("tvcard").classList.contains("full") && !document.body.classList.contains("tk-fullchart")), "otro toque lo deja como estaba");
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|ERR_|503/.test(e)).slice(0, 6));
  console.log(res.every(Boolean) ? "TODO BIEN" : "HAY FALLOS");
  await browser.close();
})();
