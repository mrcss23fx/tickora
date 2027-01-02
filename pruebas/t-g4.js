// Ajustes con los apartados de TradingView, futuros, pantalla completa y menú escondido.
const { open } = require("./harness");
const log = (...a) => console.log(...a);
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar" });
  page.on("dialog", d => d.accept());
  await page.waitForSelector(".g3-bot", { timeout: 15000 }); await page.waitForTimeout(3500);
  const box = await page.$eval(".gx-chart", e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
  log("gráfico:", JSON.stringify(box));
  // menú escondido
  const side = () => page.evaluate(() => { const s = document.querySelector(".side"); return s ? { open: s.classList.contains("open"), clip: getComputedStyle(s).clipPath } : null; });
  log("menú al entrar:", JSON.stringify(await side()));
  await page.mouse.move(2, 400); await page.waitForTimeout(450);
  log("menú con el ratón en el borde:", JSON.stringify(await side()));
  await page.mouse.move(700, 400); await page.waitForTimeout(500);
  log("menú al salir:", JSON.stringify(await side()));
  await page.screenshot({ path: "g4-sin-menu.png" });
  // pantalla completa
  await page.evaluate(() => document.querySelector('#fullBtn').click()); await page.waitForTimeout(400);
  log("pantalla completa:", await page.evaluate(() => [document.querySelector(".tvcard").classList.contains("full"), document.body.classList.contains("tk-fullchart"), getComputedStyle(document.querySelector(".tvcard")).zIndex].join(" ")));
  await page.mouse.move(700, 400); await page.keyboard.press("Shift+KeyF"); await page.waitForTimeout(300);
  log("Mayús+F la quita:", await page.evaluate(() => document.querySelector(".tvcard").classList.contains("full")));
  // ajustes
  await page.evaluate(() => document.querySelector('[data-act="settings"]').click()); await page.waitForTimeout(300);
  log("apartados:", await page.$$eval(".gx-stabs button", b => b.map(x => x.textContent.trim()).join(" | ")));
  for (const t of ["velas", "fondo", "escalas", "datos", "operar", "plan", "alertas", "zoom"]) {
    await page.click(`[data-stab="${t}"]`); await page.waitForTimeout(150);
    const rows = await page.$$eval(".gx-sbody .gx-srow, .gx-sbody .gx-card h4", r => r.map(x => x.tagName === "H4" ? "§" + x.textContent.trim() : (x.querySelector(".gx-sl") || x).textContent.trim()).join(" · "));
    log(`  ${t}:`, rows.slice(0, 420));
    await page.screenshot({ path: `g4-aj-${t}.png` });
  }
  // cambiar opciones
  const setChk = async (k, v) => page.evaluate(([k, v]) => { const i = document.querySelector(`.gx-dlg [data-cfg="${k}"]`); if (!i) return "no"; if (i.type === "checkbox") i.checked = v; else i.value = v; i.dispatchEvent(new Event("change", { bubbles: true })); return "ok"; }, [k, v]);
  await page.click('[data-stab="datos"]'); await page.waitForTimeout(100);
  log("cambios estado:", await setChk("lgVol", true), await setChk("lgDay", true), await setChk("lgTitle", "both"), await setChk("lgBg", true));
  await page.click('[data-stab="escalas"]'); await page.waitForTimeout(100);
  log("cambios escalas:", await setChk("prevDay", "both"), await setChk("xDate", "dmYN"), await setChk("xH12", "true"));
  await page.click('[data-stab="zoom"]'); await page.waitForTimeout(100);
  log("cambios zoom:", await setChk("navBtns", "always"));
  await page.click('[data-stab="fondo"]'); await page.waitForTimeout(100);
  log("cambios fondo:", await setChk("gridColV", "#ff00aa"), await setChk("sessBreak", true));
  await page.click(".gx-dlg [data-ok]"); await page.waitForTimeout(500);
  log("leyenda:", await page.$eval(".gx-lg0", e => e.innerText.replace(/\s+/g, " ")), "· fondo:", await page.$eval(".gx-lg", e => e.classList.contains("bg")));
  log("capas:", await page.evaluate(() => ["TKPDC", "TKBRK", "TKSESS", "TKEXEC"].map(n => n + ":" + TkChart.current.X.ch.getIndicators({ name: n }).length).join(" ")));
  log("fecha de la cruz:", await page.evaluate(() => { const ch = TkChart.current.X.ch, f = ch.getChartStore().getInnerFormatter(), ts = Date.UTC(2026, 10, 25, 14, 30); return [f.formatDate(ts, "YYYY-MM-DD HH:mm", "crosshair"), f.formatDate(ts, "MM-DD", "xAxis"), f.formatDate(ts, "YYYY-MM", "xAxis"), f.formatDate(ts, "HH:mm", "xAxis")].join(" | "); }));
  log("cuadrícula vertical:", await page.evaluate(() => TkChart.current.X.ch.getStyles().grid.vertical.color));
  log("navegación visible:", await page.$eval(".g3-nav", e => getComputedStyle(e).opacity + " " + e.dataset.mode));
  const zb = await page.evaluate(() => TkChart.current.X.ch.getBarSpace().bar);
  await page.click('.g3-nav [data-g3n="in"]'); await page.waitForTimeout(400);
  log("acercar:", zb.toFixed(2), "→", (await page.evaluate(() => TkChart.current.X.ch.getBarSpace().bar)).toFixed(2));
  // botón +
  await page.mouse.move(box.x + box.w * 0.5, box.y + box.h * 0.4); await page.waitForTimeout(250);
  log("botón +:", await page.$eval(".g3-plus", e => e.hidden ? "oculto" : "visible en " + e.style.left + "," + e.style.top));
  await page.hover(".g3-plus"); await page.click(".g3-plus"); await page.waitForTimeout(250);
  log("menú del +:", await page.$$eval(".g3-cm:not([hidden]) .gx-mh, .g3-cm:not([hidden]) .gx-mi .g3-l", b => b.map(x => x.textContent).join(" | ")));
  await page.keyboard.press("Escape");
  await page.screenshot({ path: "g4-grafico.png" });
  // cancelar deshace
  await page.evaluate(() => document.querySelector('[data-act="settings"]').click()); await page.waitForTimeout(250);
  await page.click('[data-stab="datos"]'); await page.waitForTimeout(100);
  await setChk("lgOhlc", false); await page.waitForTimeout(150);
  const mid = await page.evaluate(() => TkChart.U.CFG.lgOhlc);
  await page.click(".gx-dlg [data-cancel]"); await page.waitForTimeout(250);
  log("cancelar:", mid, "→", await page.evaluate(() => TkChart.U.CFG.lgOhlc));
  // sesión de la bolsa en un índice de EE. UU.
  await page.evaluate(() => TkChart.current.setSymbol ? TkChart.current.setSymbol("US500") : null); await page.waitForTimeout(2500);
  log("US500 horario:", await page.evaluate(() => TkChart.current.X.st.sym + " TKSESS:" + TkChart.current.X.ch.getIndicators({ name: "TKSESS" }).length));
  await page.screenshot({ path: "g4-us500.png" });
  // futuros en el buscador
  await page.click(".gx-sym"); await page.waitForSelector(".mk-root");
  log("categorías:", await page.$$eval(".mk-chips button", b => b.map(x => x.textContent.trim()).join(" · ")));
  await page.fill(".mk-s input", "es1"); await page.waitForTimeout(350);
  log("«es1»:", await page.$$eval(".mk-row", r => r.slice(0, 5).map(x => x.dataset.s + " (" + x.querySelector(".mk-tag").textContent + ")").join(", ")));
  await page.fill(".mk-s input", "nasdaq"); await page.waitForTimeout(350);
  log("«nasdaq»:", await page.$$eval(".mk-row", r => r.slice(0, 6).map(x => x.dataset.s).join(", ")));
  await page.fill(".mk-s input", ""); await page.click('.mk-chips [data-mk-cat="fut"]'); await page.waitForTimeout(300);
  log("chip Futuros:", await page.$$eval(".mk-sec", s => s.map(x => x.textContent.trim()).join(" | ")), "·", await page.$$eval(".mk-row", r => r.length));
  await page.screenshot({ path: "g4-futuros.png" });
  await page.fill(".mk-s input", "NQ1!"); await page.waitForTimeout(300); await page.keyboard.press("Enter"); await page.waitForTimeout(2500);
  log("gráfico NQ1!:", await page.evaluate(() => { const X = TkChart.current.X; return X.st.sym + " · velas " + X.ch.getDataList().length + " · dec " + X.digits() + " · binance " + TkChart.U.binSym("NQ1!") + " · BTC1! " + TkChart.U.binSym("BTC1!"); }));
  log("leyenda NQ1!:", await page.$eval(".gx-lg0", e => e.innerText.replace(/\s+/g, " ")));
  log("errores:", errors.filter(e => !/TUNNEL|WebSocket|ERR_|503/.test(e)).slice(0, 8));
  await browser.close();
})().catch(e => { console.error("FALLO", String(e).slice(0, 800)); process.exit(1); });
