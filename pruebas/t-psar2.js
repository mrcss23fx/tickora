// SAR integrado → «Cambiar por el PSAR»; aviso de versión nueva.
const { open } = require("./harness");
const ok = (n, c, x) => { console.log((c ? "OK  " : "MAL ") + n + (c || x === undefined ? "" : " → " + JSON.stringify(x).slice(0, 400))); if (!c) process.exitCode = 1; };
(async () => {
  for (const mobile of [false, true]) {
    const tag = mobile ? "móvil" : "pc";
    const { browser, ctx, page, errors } = await open({ mobile, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-hint-boleto": 1, "tk-ind2": [{ n: "EMA", id: "tvi_a1", i: { len: 50 } }, { n: "SAR", id: "tvi_s1", i: { start: 0.03 } }] } });
    await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.st.lastBar, null, { timeout: 20000 });
    await page.addStyleTag({ content: "#toast{display:none!important}" }); await page.waitForTimeout(800);
    await page.evaluate(() => TkInd.dialog(TkChart.current.X, 1, () => {})); await page.waitForTimeout(300);
    ok(tag + ": aviso en el SAR integrado", !!(await page.$(".tvi-swap [data-swap]")));
    await page.screenshot({ path: `/tmp/sar-swap-${tag}.png` });
    await page.click(".tvi-swap [data-swap]"); await page.waitForTimeout(500);
    const r = await page.evaluate(() => ({ t: document.querySelector(".tvi .tvd-t").textContent, tab: document.querySelector('.tvi [data-tab][aria-selected="true"]').textContent, list: TkChart.current.X.activeInd().map(x => ({ n: x.n, id: x.id, i: x.i })), leyenda: [...document.querySelectorAll(".gx-lgr .n")].map(e => e.textContent.trim()) }));
    ok(tag + ": ventana del PSAR en Estilo", r.t === "PSAR" && r.tab === "Estilo", r);
    ok(tag + ": en el mismo sitio, con su Start", JSON.stringify(r.list) === JSON.stringify([{ n: "EMA", id: "tvi_a1", i: { len: 50 } }, { n: "PSAR", id: "tvi_s1", i: { start: 0.03 } }]), r.list);
    await page.click(".tvi [data-x]"); await page.waitForTimeout(300);
    const r2 = await page.evaluate(() => ({ list: TkChart.current.X.activeInd().map(x => x.n), leyenda: [...document.querySelectorAll(".gx-lgr .n")].map(e => e.textContent.trim()) }));
    ok(tag + ": Cancelar no lo devuelve al SAR", r2.list.join() === "EMA,PSAR" && r2.leyenda.includes("PSAR"), r2);
    await page.screenshot({ path: `/tmp/sar-swap2-${tag}.png` });
    // versión nueva
    await ctx.route(/index\.html\?_=/, async route => { const res = await route.fetch(); let t = await res.text(); t = t.replace(/indicadores\.js\?v=\d+/, "indicadores.js?v=999"); route.fulfill({ response: res, body: t }); });
    await page.evaluate(() => window.tkCheckUpdate()); await page.waitForTimeout(500);
    ok(tag + ": aviso de versión nueva", (await page.textContent(".tk-upd").catch(() => "")).includes("Hay una versión nueva"));
    await page.screenshot({ path: `/tmp/upd-${tag}.png` });
    ok(tag + ": sin errores", !errors.filter(e => !/favicon|ERR_|Failed to load resource|WebSocket|503/.test(e)).length, errors);
    await browser.close();
  }
  // sin versión nueva no avisa
  const { browser, page } = await open({ hash: "#inicio" }); await page.waitForTimeout(1500);
  await page.evaluate(() => window.tkCheckUpdate()); await page.waitForTimeout(600);
  ok("misma versión: sin aviso", !(await page.$(".tk-upd")));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
