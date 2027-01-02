// Operar en MT5 desde el gráfico con un MT5 falso (TK_TRADE)
const { open } = require("./harness");
const init = () => {
  const now = Date.now();
  window.__sent = [];
  const acct = { v: "2.2", demo: 1, cur: "EUR", ok: 1, why: "", lock: "", max: 1, bal: 10000, eq: 10012.5,
    pos: [[111, "EURUSD", 0, 0.3, 1.0890, 1.0860, 1.0950, 12.5, now - 3600e3]], ord: [[222, "EURUSD", 2, 0.2, 1.0850, 1.0830, 1.0900, now - 600e3]], q: { s: "EURUSD", b: 1.0901, a: 1.09025 } };
  window.__acct = acct;
  window.TK_TRADE = {
    accounts() { return Object.assign([{ key: "p:live", name: "Práctica", sub: "", icon: "" }, { key: "a1", name: "Prueba", mt5: true, demo: true, why: "", sub: "Demo", icon: "" }], { mt5: "a1", prac: "p:live" }); }, use() { return false; },
    state(sym) { return sym === "EURUSD" ? { ok: true, msym: "EURUSD", d: 5, demo: true, acct: window.__acct, q: window.__acct.q } : { ok: false, why: "Este mercado no está en tu MT5." }; },
    riskPct: () => 0.5,
    lots: (m, e, s, money) => Math.floor(money / (Math.abs(e - s) * 100000) * 100) / 100,
    check: () => "", watch(m, tf) { window.__watch = m + "|" + tf; },
    async send(cmd) { window.__sent.push(cmd); await new Promise(r => setTimeout(r, 150)); if (window.__block) return { ok: false, msg: "Estás fuera de tu horario (15:30–17:30).", plan: true }; return { ok: true, res: { p: "1.09031" } }; }
  };
};
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", init, ls: { "tk-tf": "5m", "tk-bpopen": true, "tk-bptab": "pos" } });
  await page.waitForSelector(".gx-qo .gx-qb", { timeout: 20000 }); await page.waitForTimeout(2000);
  const tag = await page.$eval(".gx-acslot [data-qo=mode]", e => e.textContent);
  console.log("etiqueta:", tag);
  await page.click(".gx-acslot [data-qo=mode]"); await page.click('.gx-pop [data-pick="a1"]'); await page.waitForTimeout(500);
  const bar = await page.$eval(".gx-qo", e => e.innerText.replace(/\s+/g, " "));
  console.log("barra MT5:", bar, "· vigila:", await page.evaluate(() => window.__watch));
  const ovs = await page.evaluate(() => TkChart.current.X.ch.getOverlays({ groupId: "mt5" }).map(o => ({ side: o.extendData.side, pend: o.extendData.pend, pts: o.points.map(p => p.value) })));
  console.log("dibujadas:", JSON.stringify(ovs));
  const panel = await page.$eval(".gx-bp", e => e.innerText.replace(/\s+/g, " ").slice(0, 300));
  console.log("panel:", panel);
  await page.screenshot({ path: "mt5-1.png" });
  await page.click(".gx-qo .gx-qb"); await page.waitForTimeout(600); await page.click('[data-en="ok"]'); await page.waitForTimeout(600);
  console.log("orden:", JSON.stringify(await page.evaluate(() => window.__sent[0])), "· aviso:", await page.$eval(".gx-hint", e => e.textContent));
  await page.evaluate(() => { window.__block = true; }); await page.click(".gx-qo .gx-qs"); await page.waitForTimeout(600); await page.click('[data-en="ok"]'); await page.waitForTimeout(600);
  console.log("bloqueada:", await page.$eval(".gx-hint", e => e.textContent));
  await page.click('[data-en="no"]'); await page.waitForTimeout(300); // la entrada bloqueada sigue preparada: se cancela
  // seleccionar la posición y Supr
  const xy = await page.evaluate(() => { const X = TkChart.current.X, o = X.ch.getOverlays({ groupId: "mt5" }).find(z => !z.extendData.pend);
    const c = X.ch.convertToPixel({ value: o.points[0].value }, { paneId: "candle_pane", absolute: true }); const r = X.ch.getDom().getBoundingClientRect(); return { x: r.left + 200, y: r.top + c.y }; });
  console.log("xy", JSON.stringify(xy)); await page.mouse.click(xy.x, xy.y); await page.waitForTimeout(300); await page.screenshot({ path: "mt5-sel.png" }); await page.keyboard.press("Delete"); await page.waitForTimeout(400);
  const dlg = await page.$eval(".gx-dlg", e => e.innerText.replace(/\s+/g, " ")).catch(() => "sin ventana");
  console.log("ventana:", dlg);
  await page.evaluate(() => { window.__block = false; });
  const go = await page.$(".gx-dlg [data-go]"); if (go) { await go.click(); await page.waitForTimeout(500); }
  console.log("cerrar:", JSON.stringify(await page.evaluate(() => window.__sent[window.__sent.length - 1])));
  // los botones del cartel: la mitad, quitar el objetivo y dar la vuelta (cierra y, si se cerró, abre al revés)
  const last = () => page.evaluate(() => JSON.stringify(window.__sent.slice(-2)));
  const pos = '.en-en:has-text("12,50")'; await page.hover(pos + " .en-t"); await page.click(pos + ' [data-en="half"]'); await page.waitForTimeout(400); console.log("mitad:", await last());
  await page.click('.en-tp [data-en="rmTp"] >> nth=0'); await page.waitForTimeout(400); console.log("sin objetivo:", await last());
  await page.hover(pos + " .en-t"); await page.click(pos + ' [data-en="rev"]'); await page.waitForTimeout(300); console.log("pregunta:", await page.$eval(".gx-dlg", e => e.innerText.replace(/\s+/g, " "))); await page.click(".gx-dlg [data-go]"); await page.waitForTimeout(700); console.log("vuelta:", await last());
  // botón Anular del panel (pestaña órdenes)
  await page.evaluate(() => TkChart.current.X.bpToggle(true)); await page.waitForTimeout(300); await page.evaluate(() => document.querySelector('[data-bpt="pos"]').click()); await page.waitForTimeout(400);
  console.log("posiciones:", await page.$eval(".gx-bpb", e => e.innerText.replace(/\s+/g, " ")));
  await page.evaluate(() => document.querySelector('[data-bpt="ord"]').click()); await page.waitForTimeout(400);
  console.log("órdenes:", await page.$eval(".gx-bpb", e => e.innerText.replace(/\s+/g, " ")));
  await page.screenshot({ path: "mt5-2.png" });
  // volver a práctica
  await page.click(".gx-acslot [data-qo=mode]"); await page.click('.gx-pop [data-pick="p:live"]'); await page.waitForTimeout(400);
  console.log("de vuelta:", await page.$eval(".gx-qo", e => e.innerText.replace(/\s+/g, " ").slice(0, 60)), "· dibujadas MT5:", await page.evaluate(() => TkChart.current.X.ch.getOverlays({ groupId: "mt5" }).length));
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 5));
  await browser.close();
})();
