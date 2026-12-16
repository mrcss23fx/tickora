const { open } = require("./harness");
(async () => {
  let ok = true; const chk = (c, m, x) => { console.log((c ? "OK  " : "NO  ") + m + (x !== undefined && !c ? " → " + JSON.stringify(x) : "")); if (!c) ok = false; };
  for (const mobile of [false, true]) {
    const tag = mobile ? "móvil" : "pc";
    const { browser, page, errors } = await open({ mobile, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-sidehint": 1 } });
    await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.st.lastBar, null, { timeout: 20000 });
    await page.addStyleTag({ content: "#toast{display:none!important}" }); await page.waitForTimeout(1200);
    await page.evaluate(() => {
      const A = window.TKAPP, now = Date.now(), r5 = t => Math.floor(t / 3e5) * 3e5, d = new Date(now), H = d.getHours() * 60 + d.getMinutes();
      const hm = m => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
      const a = Math.max(0, H - 150), z = Math.min(1439, H + 40);
      A.S.plan = Object.assign({}, A.S.plan || {}, { wins: [{ start: hm(a), end: hm(z) }], start: hm(a), end: hm(z) });
      A.S.news = { got: now, err: false, events: [
        { ts: r5(now - 100 * 6e4), country: "USD", impact: "High", title: "Non-Farm Employment Change", forecast: "180K", previous: "150K", actual: "201K" },
        { ts: r5(now - 100 * 6e4), country: "USD", impact: "High", title: "Unemployment Rate", forecast: "4.1%", previous: "4.1%", actual: "4.0%" },
        { ts: r5(now - 200 * 6e4), country: "EUR", impact: "Medium", title: "Manufacturing PMI", forecast: "47.1", previous: "46.8" },
        { ts: r5(now + 25 * 6e4), country: "EUR", impact: "High", title: "ECB President Lagarde Speaks" }] };
      const X = TkChart.current.X; X.HK.onRestyle && X.HK.onRestyle();
    });
    await page.waitForTimeout(900);
    const g = await page.evaluate(() => { const X = TkChart.current.X, d = X.ch.getDom("x_axis_pane", "main"), cv = d && d.querySelector(".g3-axs"), r = d.getBoundingClientRect(), cr = document.querySelector(".gx-chart").getBoundingClientRect();
      let px = 0; if (cv) { const c = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data; for (let i = 3; i < c.length; i += 4) if (c[i] > 0) px++; }
      return { axH: Math.round(r.height), cv: !!cv, px, top: Math.round(r.top - cr.top) }; });
    chk(g.cv && g.px > 100, tag + ": la franja se pinta en la zona de las horas", g);
    chk(g.axH >= 25, tag + ": la zona de las horas es algo más alta para que quepa", g);
    // tocar la noticia fuerte (USD)
    const pt = await page.evaluate(() => { const X = TkChart.current.X, L = X.ch.getDataList(), ts = TKAPP.S.news.events[0].ts, i = L.findIndex(b => b.timestamp >= ts); const p = X.ch.convertToPixel({ dataIndex: i, value: L[i].close }, { paneId: "candle_pane", absolute: true }); const d = X.ch.getDom("x_axis_pane", "main").getBoundingClientRect(), c = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: c.left + p.x, y: d.bottom - 12 }; });
    if (mobile) await page.touchscreen.tap(pt.x, pt.y); else { await page.mouse.move(pt.x, pt.y); await page.mouse.down(); await page.mouse.up(); }
    await page.waitForTimeout(400);
    const pop = await page.evaluate(() => { const p = document.querySelector(".g3-nwpop"); return p ? p.innerText.replace(/\s+/g, " ") : null; });
    chk(pop && /Non-Farm/.test(pop) && /Unemployment/.test(pop) && /201K/.test(pop) && /Zona de no operar/.test(pop) && /empleos/.test(pop), tag + ": al tocar la noticia sale su detalle (las dos de esa hora, datos, explicación y zona)", pop);
    await page.screenshot({ path: `/tmp/ax-${tag}.png` });
    await page.keyboard.press("Escape"); await page.waitForTimeout(200);
    chk(await page.evaluate(() => !document.querySelector(".g3-nwpop")), tag + ": se cierra con Escape");
    // tocar fuera de una noticia no abre nada
    if (!mobile) { await page.mouse.move(pt.x + 300, pt.y); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(300); chk(await page.evaluate(() => !document.querySelector(".g3-nwpop")), tag + ": fuera de una noticia no sale nada"); }
    // quitar la franja: el lienzo se limpia y el eje vuelve a su alto
    await page.evaluate(() => { const X = TkChart.current.X; Object.assign(TkChart.U.CFG, { plOn: false, nwStrip: false }); X.restyle && X.restyle(); X.HK.onRestyle && X.HK.onRestyle(); });
    await page.waitForTimeout(600);
    const g2 = await page.evaluate(() => { const d = TkChart.current.X.ch.getDom("x_axis_pane", "main"), cv = d.querySelector(".g3-axs"); let px = 0; if (cv) { const c = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data; for (let i = 3; i < c.length; i += 4) if (c[i] > 0) px++; } return { px, h: Math.round(d.getBoundingClientRect().height) }; });
    chk(g2.px === 0, tag + ": sin horario ni franja de noticias, no se pinta nada", g2);
    chk(errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).length === 0, tag + ": sin errores", errors.slice(0, 3));
    await browser.close();
  }
  console.log(ok ? "TODO BIEN" : "HAY FALLOS");
})();
