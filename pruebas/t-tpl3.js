// El caso de Marcos: un rectángulo con color y un texto en el centro; se guarda la plantilla y se pone en otro rectángulo distinto.
const { open } = require("./harness");
const { PNG } = require("pngjs");
const ok = (n, c, x) => { console.log((c ? "OK  " : "MAL ") + n + (c || x === undefined ? "" : " → " + JSON.stringify(x).slice(0, 600))); if (!c) process.exitCode = 1; };
(async () => {
  for (const mobile of [false, true]) {
    const tag = mobile ? "móvil" : "pc";
    const { browser, page, errors } = await open({ mobile, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-hint-boleto": 1 } });
    await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.st.lastBar, null, { timeout: 20000 });
    await page.waitForTimeout(1200); await page.addStyleTag({ content: "#toast{display:none!important}" });
    await page.evaluate(() => { window.prompt = () => { throw new Error("prompt() is and will not be supported."); }; });
    const mk = (i0, i1, f0, f1) => page.evaluate(([i0, i1, f0, f1]) => { const X = TkChart.current.X, L = X.ch.getDataList(), n = L.length, lo = Math.min(...L.slice(-80).map(b => b.low)), hi = Math.max(...L.slice(-80).map(b => b.high)); X.setTool("tkRect"); X.setTool(null); return X.ch.createOverlay({ name: "tkRect", groupId: "draw", points: [{ timestamp: L[n - i0].timestamp, value: lo + (hi - lo) * f0 }, { timestamp: L[n - i1].timestamp, value: lo + (hi - lo) * f1 }], extendData: X.newStyle ? X.newStyle("tkRect") : { color: "#2962ff", width: 1.5, dash: "solid" } }); }, [i0, i1, f0, f1]);
    const a = await mk(70, 45, .55, .9), b = await mk(30, 6, .1, .35);
    // A: color en Estilo, texto en el centro en Texto
    await page.evaluate(id => TkChart.current.X.HK.drawSettings(id), a); await page.waitForTimeout(250);
    await page.evaluate(() => document.querySelector('.tvd [data-lb="ln"]').click()); await page.waitForTimeout(120);
    await page.evaluate(() => { const p = document.querySelector(".tvd-pop:not([hidden])"); p.querySelectorAll("[data-c]")[30].click(); const w = p.querySelector('[data-w="2"]'); w && w.click(); }); await page.evaluate(() => document.querySelector(".tvd .tvd-t").click());
    const fills = await page.$$(".tvd [data-fcsw]"); if (fills.length) { await fills[0].click(); await page.waitForTimeout(120); await page.evaluate(() => { const p = document.querySelector(".tvd-pop:not([hidden])"); p.querySelectorAll("[data-c]")[31].click(); }); await page.evaluate(() => document.querySelector(".tvd .tvd-t").click()); }
    await page.evaluate(() => document.querySelector('.tvd [data-tab="tx"]').click()); await page.waitForTimeout(150);
    await page.fill(".tvd [data-k=text]", "Zona de compra"); await page.evaluate(() => { const t = document.querySelector(".tvd [data-k=text]"); t.dispatchEvent(new Event("input", { bubbles: true })); t.dispatchEvent(new Event("change", { bubbles: true })); });
    await page.evaluate(() => { const s = document.querySelector('.tvd [data-k="tv"]'); if (s) { s.value = "m"; s.dispatchEvent(new Event("change", { bubbles: true })); } const sz = document.querySelector('.tvd [data-k="size"]'); if (sz) { sz.value = "20"; sz.dispatchEvent(new Event("change", { bubbles: true })); } const bb = document.querySelector('.tvd [data-bi="bold"]'); bb && bb.click(); });
    await page.evaluate(() => document.querySelector(".tvd [data-tvtpl]").click()); await page.waitForTimeout(100);
    await page.evaluate(() => document.querySelector(".tvd-pop [data-tps]").click()); await page.waitForTimeout(150);
    await page.fill(".tk-askn input", "Zona"); await page.click(".tk-askn-o"); await page.waitForTimeout(100);
    await page.evaluate(() => document.querySelector(".tvd [data-tvok]").click()); await page.waitForTimeout(150);
    // B: aplicar la plantilla desde la barra flotante (como lo haría Marcos)
    await page.evaluate(id => { const X = TkChart.current.X; X.st.sel = id; X.showFloat(id, true); }, b); await page.waitForTimeout(120);
    await page.evaluate(() => document.querySelector('.tvb [data-tv="tpl"]').click()); await page.waitForTimeout(120);
    await page.evaluate(() => [...document.querySelectorAll("[data-tpa]")].find(x => x.textContent.trim() === "Zona").click()); await page.waitForTimeout(200);
    await page.evaluate(() => { const X = TkChart.current.X; X.hideFloat(); X.st.sel = null; }); await page.mouse.move(3, 3); await page.waitForTimeout(250);
    await page.screenshot({ path: `/tmp/tpl3-${tag}.png` });
    const r = await page.evaluate(([a, b]) => { const X = TkChart.current.X, g = id => Object.assign({}, X.getOv(id).extendData); return { A: g(a), B: g(b) }; }, [a, b]);
    const ks = new Set([...Object.keys(r.A), ...Object.keys(r.B)]), d = []; ks.forEach(k => { if (!/^fx/.test(k) /* medidas del dibujo, no su estilo */ && JSON.stringify(r.A[k]) !== JSON.stringify(r.B[k])) d.push(k + ": " + JSON.stringify(r.A[k]) + " ≠ " + JSON.stringify(r.B[k])); });
    ok(tag + ": el otro rectángulo queda igual (color, relleno, texto, tamaño, negrita, centro)", !d.length && r.B.text === "Zona de compra", d.length ? d : r);
    // un rectángulo nuevo sale con el último estilo, pero sin el texto (como TradingView)
    const c = await page.evaluate(() => { const X = TkChart.current.X, L = X.ch.getDataList(), n = L.length; return X.newStyle ? X.newStyle("tkRect") : null; });
    if (c) ok(tag + ": como TradingView, tras poner la plantilla el rectángulo nuevo sale igual (también el texto)", c.color === r.A.color && c.text === "Zona de compra", c);
    ok(tag + ": sin errores", !errors.filter(e => !/favicon|ERR_|Failed to load resource|WebSocket|503/.test(e)).length, errors);
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
