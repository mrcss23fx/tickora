// Mi plan en el gráfico: horario del plan y noticias por impacto con su zona de no operar.
const { open } = require("./harness");
const ok = (n, c, x) => { console.log((c ? "OK  " : "MAL ") + n + (c || x === undefined ? "" : " → " + JSON.stringify(x).slice(0, 300))); if (!c) process.exitCode = 1; };
(async () => {
  for (const mobile of [false, true]) {
    const tag = mobile ? "móvil" : "pc";
    const { browser, page, errors } = await open({ mobile, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-hint-boleto": 1, "tk-tf": "5m" } });
    await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.st.lastBar, null, { timeout: 20000 });
    await page.addStyleTag({ content: "#toast{display:none!important}" }); await page.waitForTimeout(1200);
    const info = await page.evaluate(() => {
      window.TK_NDAT = null; /* solo las noticias de esta prueba, sin las fechas oficiales */ const A = window.TKAPP, now = Date.now(), r5 = t => Math.floor(t / 3e5) * 3e5, d = new Date(now), H = d.getHours() * 60 + d.getMinutes();
      const hm = m => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
      const a = Math.max(0, H - 150), z = Math.min(1439, H + 40);
      A.S.plan = Object.assign({}, A.S.plan || {}, { wins: [{ start: hm(a), end: hm(z) }], start: hm(a), end: hm(z) });
      A.S.news = { got: now, err: false, events: [
        { ts: r5(now - 100 * 6e4), country: "USD", impact: "High", title: "Nóminas no agrícolas", forecast: "180K", previous: "150K", actual: "201K" },
        { ts: r5(now - 200 * 6e4), country: "EUR", impact: "Medium", title: "PMI manufacturero", forecast: "47,1", previous: "46,8" },
        { ts: r5(now - 60 * 6e4), country: "USD", impact: "Low", title: "Subasta a 4 semanas" },
        { ts: r5(now - 150 * 6e4), country: "GBP", impact: "High", title: "Tipos del BoE" },
        { ts: r5(now + 25 * 6e4), country: "EUR", impact: "High", title: "Discurso de Lagarde" }] };
      const X = TkChart.current.X; X.HK.onRestyle && X.HK.onRestyle();
      return { plan: A.winsTxt(A.S.plan), sym: X.st.sym };
    });
    await page.waitForTimeout(800);
    const lay = await page.evaluate(() => ["TKPLAN", "TKNEWS", "TKPLANL"].filter(n => TkChart.current.X.ch.getIndicators({ name: n }).length));
    ok(tag + ": por defecto, la franja y la zona de las noticias (sin fondo del horario)", lay.join() === "TKNEWS,TKPLANL", lay);
    const nl = await page.evaluate(sym => TkG2.newsList(sym).map(e => e.country + ":" + e.impact), info.sym);
    ok(tag + ": noticias de " + info.sym + " (alto y medio; el bajo viene apagado; sin GBP)", nl.join() === "EUR:Medium,USD:High,EUR:High", nl);
    await page.screenshot({ path: `/tmp/plan-${tag}.png` });
    // línea de estado al pasar por la vela de la noticia fuerte
    if (!mobile) {
      const pos = await page.evaluate(() => { const X = TkChart.current.X, L = X.ch.getDataList(), ts = TKAPP.S.news.events[0].ts, i = L.findIndex(b => b.timestamp >= ts); const p = X.ch.convertToPixel({ dataIndex: i, value: L[i].close }, { paneId: "candle_pane", absolute: true }); const r = document.querySelector(".gx-chart canvas").getBoundingClientRect(); return { x: r.left + p.x, y: r.top + p.y }; });
      await page.mouse.move(pos.x, pos.y); await page.waitForTimeout(400);
      const lg = await page.evaluate(() => (document.querySelector(".gx-lgn") || {}).textContent || "");
      ok(tag + ": la línea de estado dice la noticia", /impacto alto/.test(lg) && /Previsión 180K/.test(lg) && /Anterior 150K/.test(lg), lg);
      await page.mouse.move(5, 5);
    }
    // ajustes › Mi plan
    await page.evaluate(() => TkChart.current.X.modalSettings()); await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelector('[data-stab="plan"]').click()); await page.waitForTimeout(300);
    const txt = await page.evaluate(() => document.querySelector(".gx-sbody").innerText);
    ok(tag + ": pestaña Mi plan", /Tu horario en la franja/.test(txt) && /Zona de no operar/.test(txt) && txt.includes(info.plan), txt.slice(0, 200));
    await page.screenshot({ path: `/tmp/plan-set-${tag}.png` });
    const vals = await page.evaluate(() => ({ b: document.querySelector('[data-cfg="nwBefore"]').value, a: document.querySelector('[data-cfg="nwAfter"]').value }));
    ok(tag + ": 15 min antes y 15 después por defecto", vals.b === "15" && vals.a === "15", vals);
    await page.evaluate(() => { const i = document.querySelector('[data-cfg="nwBefore"]'); i.value = "30"; i.dispatchEvent(new Event("change", { bubbles: true })); const c = document.querySelector('[data-cfg="nwLow"]'); c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); });
    await page.waitForTimeout(200);
    const c1 = await page.evaluate(sym => ({ b: TkChart.U.CFG.nwBefore, low: TkChart.U.CFG.nwLow, n: TkG2.newsList(sym).length }), info.sym);
    ok(tag + ": se cambia (30 min antes, con impacto bajo)", c1.b === 30 && c1.low === true && c1.n === 4, c1);
    await page.evaluate(() => { const c = document.querySelector('[data-cfg="plOver"]'); c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); }); await page.waitForTimeout(400);
    const ov = await page.evaluate(() => ({ all: TkChart.current.X.ch.getIndicators().map(i => i.name).join(), cfg: [TkChart.U.CFG.plOn, TkChart.U.CFG.nwOn, TkChart.U.CFG.plOver], l: ["TKPLAN", "TKNEWS", "TKPLANL"].filter(n => TkChart.current.X.ch.getIndicators({ name: n }).length), t: /Fondo fuera de tu horario/.test(document.querySelector(".gx-sbody").innerText) }));
    ok(tag + ": «también sobre las velas» añade el fondo y sus ajustes", ov.l.includes("TKPLAN") && ov.t, ov);
    const tg = async k => { await page.evaluate(k => { const c = document.querySelector(`[data-cfg="${k}"]`); c.checked = !c.checked; c.dispatchEvent(new Event("change", { bubbles: true })); }, k); await page.waitForTimeout(350); return page.evaluate(() => ["TKPLAN", "TKNEWS", "TKPLANL"].filter(n => TkChart.current.X.ch.getIndicators({ name: n }).length).join()); };
    ok(tag + ": quitar «Sobre las velas» deja solo la franja", (await tg("nwChart")) === "TKPLAN,TKPLANL");
    const r2 = await tg("nwStrip"); ok(tag + ": sin ninguno de los dos sitios, las noticias no salen (el horario sigue)", r2 === "TKPLAN,TKPLANL" && (await page.evaluate(() => TkChart.U.CFG.nwStrip)) === false, r2);
    await page.evaluate(() => { const c = document.querySelector('[data-cfg="nwOn"]'); c.checked = false; c.dispatchEvent(new Event("change", { bubbles: true })); const d = document.querySelector('[data-cfg="plOn"]'); d.checked = false; d.dispatchEvent(new Event("change", { bubbles: true })); });
    await page.waitForTimeout(400);
    const lay2 = await page.evaluate(() => ["TKPLAN", "TKNEWS", "TKPLANL"].filter(n => TkChart.current.X.ch.getIndicators({ name: n }).length));
    ok(tag + ": se puede quitar", lay2.length === 0, lay2);
    await page.evaluate(() => document.querySelector(".gx-sfoot [data-cancel]").click()); await page.waitForTimeout(300);
    const lay3 = await page.evaluate(() => ({ l: ["TKPLAN", "TKNEWS", "TKPLANL"].filter(n => TkChart.current.X.ch.getIndicators({ name: n }).length), b: TkChart.U.CFG.nwBefore }));
    ok(tag + ": Cancelar lo deja como estaba", lay3.l.join() === "TKNEWS,TKPLANL" && lay3.b === 15, lay3);
    ok(tag + ": sin errores", !errors.filter(e => !/favicon|ERR_|Failed to load resource|WebSocket|503/.test(e)).length, errors);
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
