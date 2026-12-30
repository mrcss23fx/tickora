// Plantillas de dibujo exactamente como en TradingView, con el caso de Marcos (rectángulo con color, relleno y texto en el centro).
const { open } = require("./harness");
const ok = (n, c, x) => { console.log((c ? "OK  " : "MAL ") + n + (c || x === undefined ? "" : " → " + JSON.stringify(x).slice(0, 500))); if (!c) process.exitCode = 1; };
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  for (const mobile of [false, true]) {
    const tag = mobile ? "móvil" : "pc";
    const { browser, page, errors } = await open({ mobile, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-hint-boleto": 1 } });
    await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.st.lastBar, null, { timeout: 20000 });
    await page.waitForTimeout(1200); await page.addStyleTag({ content: "#toast{display:none!important}" });
    await page.evaluate(() => { window.prompt = () => { throw new Error("prompt() no"); }; window.confirm = () => { throw new Error("confirm() no"); }; });
    const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart canvas").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
    const ids = () => page.evaluate(() => TkChart.current.X.ch.getOverlays({ groupId: "draw" }).map(o => o.id));
    const drawRect = async (fx, fy) => { await page.evaluate(() => { const X = TkChart.current.X; X.hideFloat(); X.st.sel = null; X.setTool("tkRect"); }); await wait(60); for (const [ax, ay] of [[fx, fy], [fx + .12, fy + .15]]) { await page.mouse.move(box.x + box.w * ax, box.y + box.h * ay, { steps: 2 }); await page.mouse.click(box.x + box.w * ax, box.y + box.h * ay); await wait(90); } await wait(150); const a = await ids(); return a[a.length - 1]; };
    const ed = id => page.evaluate(id => Object.assign({}, TkChart.current.X.getOv(id).extendData), id);
    const diff = (A, B) => { const ks = new Set([...Object.keys(A), ...Object.keys(B)]), d = []; ks.forEach(k => { if (!/^fx/.test(k) /* medidas del dibujo, no su estilo */ && JSON.stringify(A[k]) !== JSON.stringify(B[k])) d.push(k + ":" + JSON.stringify(A[k]) + "≠" + JSON.stringify(B[k])); }); return d; };
    const sel = id => page.evaluate(id => { const X = TkChart.current.X; X.st.sel = id; X.showFloat(id, true); }, id);
    const barMenu = async () => { await page.evaluate(() => document.querySelector('.tvb [data-tv="tpl"]').click()); await wait(150); return page.evaluate(() => [...document.querySelectorAll(".gx-pop .gx-mi span")].map(s => s.textContent)); };
    // 1. personalizar el rectángulo en su ventana: color, relleno, texto en el centro
    const a = await drawRect(.18, .18);
    await page.evaluate(id => TkChart.current.X.HK.drawSettings(id), a); await wait(250);
    await page.evaluate(() => document.querySelector('.tvd [data-lb="ln"]').click()); await wait(120);
    await page.evaluate(() => { const p = document.querySelector(".tvd-pop:not([hidden])"); p.querySelectorAll("[data-c]")[30].click(); const w = p.querySelector('[data-w="2"]'); w && w.click(); }); await page.evaluate(() => document.querySelector(".tvd .tvd-t").click());
    const f = await page.$(".tvd [data-fcsw]"); if (f) { await f.click(); await wait(120); await page.evaluate(() => { const p = document.querySelector(".tvd-pop:not([hidden])"); p.querySelectorAll("[data-c]")[44].click(); }); await page.evaluate(() => document.querySelector(".tvd .tvd-t").click()); }
    await page.evaluate(() => document.querySelector('.tvd [data-tab="tx"]').click()); await wait(150);
    await page.fill(".tvd [data-k=text]", "Zona de compra"); await page.evaluate(() => { const t = document.querySelector(".tvd [data-k=text]"); t.dispatchEvent(new Event("input", { bubbles: true })); t.dispatchEvent(new Event("change", { bubbles: true })); const s = document.querySelector('.tvd [data-k="tv"]'); if (s) { s.value = "m"; s.dispatchEvent(new Event("change", { bubbles: true })); } const z = document.querySelector('.tvd [data-k="size"]'); if (z) { z.value = "18"; z.dispatchEvent(new Event("change", { bubbles: true })); } });
    await page.evaluate(() => document.querySelector(".tvd [data-tvok]").click()); await wait(150);
    // 2. barra flotante › Plantilla › Guardar plantilla de dibujo como…
    await sel(a); const m = await barMenu();
    ok(tag + ": menú como TradingView", m[0] === "Guardar plantilla de dibujo como…" && m[1] === "Aplicar plantilla de dibujo predeterminada", m);
    await page.evaluate(() => document.querySelector("[data-tpsaveas]").click()); await page.waitForSelector(".tk-askn input");
    ok(tag + ": «Guardar» apagado sin nombre", await page.evaluate(() => document.querySelector(".tk-askn-o").disabled));
    await page.fill(".tk-askn input", "Zona"); await page.click(".tk-askn-o"); await wait(150);
    const A = await ed(a);
    // 3. otro rectángulo: en su barra, Plantilla › «Zona» → idéntico
    const b = await drawRect(.45, .2); await sel(b); await barMenu(); await page.evaluate(() => [...document.querySelectorAll("[data-tpa]")].find(x => x.textContent.trim() === "Zona").click()); await wait(200);
    const B = await ed(b); ok(tag + ": al poner la plantilla queda idéntico (color, relleno, texto, tamaño, centro)", !diff(A, B).length && B.text === "Zona de compra", diff(A, B));
    // 4. el siguiente rectángulo ya sale igual (la última plantilla queda como predeterminada)
    const c = await drawRect(.7, .2); const Cc = await ed(c);
    ok(tag + ": el siguiente rectángulo ya sale igual, sin elegir nada", !diff(A, Cc).length, diff(A, Cc));
    const c2 = await drawRect(.2, .55); const C2 = await ed(c2);
    ok(tag + ": y el siguiente también", !diff(A, C2).length, diff(A, C2));
    // 5. «Aplicar plantilla de dibujo predeterminada»: estilo de fábrica, el texto se queda
    await sel(c2); await barMenu(); await page.evaluate(() => document.querySelector("[data-tpfac]").click()); await wait(200);
    const F = await ed(c2); ok(tag + ": predeterminada: estilo de fábrica y el texto se queda", F.color !== A.color && F.text === "Zona de compra" && !F.fc, F);
    // 6. desde la ventana de ajustes: Plantilla › «Zona» y Aceptar
    const e = await drawRect(.45, .55);
    await page.evaluate(id => TkChart.current.X.HK.drawSettings(id), e); await wait(250);
    await page.evaluate(() => document.querySelector(".tvd [data-tvtpl]").click()); await wait(120);
    const dm = await page.evaluate(() => [...document.querySelectorAll(".tvd-pop .tvl-i span")].map(s => s.textContent));
    ok(tag + ": ventana: Guardar como… / Aplicar valores predeterminados / Zona", dm.join("|") === "Guardar como…|Aplicar valores predeterminados|Zona", dm);
    await page.evaluate(() => document.querySelector('.tvd-pop [data-tpa="0"]').click()); await wait(120); await page.evaluate(() => document.querySelector(".tvd [data-tvok]").click()); await wait(150);
    const E = await ed(e); ok(tag + ": desde la ventana, idéntico", !diff(A, E).length, diff(A, E));
    const g = await drawRect(.7, .55); const G = await ed(g); ok(tag + ": y el siguiente sale igual", !diff(A, G).length, diff(A, G));
    await page.evaluate(() => { const X = TkChart.current.X; X.hideFloat(); X.st.sel = null; }); await page.mouse.move(3, 3); await wait(200);
    await page.screenshot({ path: `/tmp/tpl4-${tag}.png` });
    // 7. eliminar con su papelera y confirmación
    await sel(g); await barMenu(); await page.evaluate(() => document.querySelector("[data-tpdel]").click()); await page.waitForSelector(".tk-askn-m");
    const q = await page.evaluate(() => document.querySelector(".tk-askn-m").textContent); await page.click(".tk-askn-o"); await wait(150);
    ok(tag + ": eliminar pide confirmación y la quita", /¿Eliminar la plantilla de dibujo «Zona»\?/.test(q) && !(await page.evaluate(() => (TkChart.current.X.tplAll().tkRect.list || []).length)), q);
    ok(tag + ": sin errores", !errors.filter(x => !/favicon|ERR_|Failed to load resource|WebSocket|503|TUNNEL/.test(x)).length, errors);
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
