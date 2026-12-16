// Alertas pro: ventana nueva (condiciones, varias, canal, disparador, mensaje, avisos), comprobar, crear, panel, editar, leyenda.
const { open } = require("./harness");
const SUPA = "https://xsvezicjksfrklwjskfv.supabase.co";
(async () => {
  for (const mobile of [false, true]) {
    const tag = mobile ? "m" : "pc";
    const DB = [], SENT = [], FN = [];
    const { browser, ctx, page, errors } = await open({ mobile, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-hint-boleto": 1,
      "tk-ind2": JSON.stringify([{ n: "RSI", id: "r1", i: {}, s: {} }, { n: "EMA", id: "e1", i: { len: 50 }, s: {} }, { n: "KDJ", p: [9, 3, 3] }]),
      "tk-watch": JSON.stringify({ open: false, list: ["EURUSD", "XAUUSD", "BTCUSD"] }), "tk-bpopen": "true", "tk-bptab": '"alr"' } });
    await ctx.route(SUPA + "/rest/v1/rpc/alert_caps", r => r.fulfill({ json: { email: true } }));
    await ctx.route(SUPA + "/functions/v1/alertas", r => { const b = JSON.parse(r.request().postData() || "{}"); FN.push(b);
      if (b.probe) return r.fulfill({ json: { res: (b.probe.syms || [b.probe.sym]).map((s, i) => ({ sym: s, ok: i === 0, bars: 300, src: "Dukascopy", items: b.probe.conds.map((c, k) => ({ ok: k === 0, a: 48.95 + k, b: 30, b2: 70, t: Date.now() })) })) } });
      if (b.test === "webhook") return r.fulfill({ json: { status: "200", sent: "x" } });
      if (b.test === "email") return r.fulfill({ json: { status: "ok" } });
      return r.fulfill({ json: {} }); });
    await ctx.route(new RegExp("^" + SUPA.replace(/\./g, "\\.") + "/rest/v1/(alerts|alert_events)"), r => { const req = r.request(), m = req.method(), u = new URL(req.url());
      if (u.pathname.endsWith("alert_events")) return r.fulfill({ json: [] });
      if (m === "GET") return r.fulfill({ json: DB });
      const b = JSON.parse(req.postData() || "{}"); SENT.push({ m, b, q: u.search });
      if (m === "POST") { const row = Object.assign({ id: "a" + (DB.length + 1), created_at: new Date().toISOString(), fired: 0 }, b); DB.unshift(row); return r.fulfill({ status: 201, json: [] }); }
      if (m === "PATCH") { const id = (u.searchParams.get("id") || "").replace("eq.", ""); const row = DB.find(x => x.id === id); if (row) Object.assign(row, b); return r.fulfill({ status: 204, body: "" }); }
      if (m === "DELETE") { const id = (u.searchParams.get("id") || "").replace("eq.", ""); const i = DB.findIndex(x => x.id === id); if (i >= 0) DB.splice(i, 1); return r.fulfill({ status: 204, body: "" }); }
      return r.fulfill({ json: [] }); });
    await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.st.lastBar, null, { timeout: 20000 });
    await page.waitForTimeout(1500);
    const clk = sel => page.evaluate(sel => { const e = document.querySelector(sel); if (!e) throw new Error("no está: " + sel); e.click(); }, sel);
    await page.addStyleTag({ content: "#toast{pointer-events:none!important;opacity:0!important}" });
    const q = s => page.evaluate(s => { const e = document.querySelector(s); return e ? (e.value != null && e.tagName !== "BUTTON" ? e.value : e.textContent) : null; }, s);
    // 1) abrir desde la barra
    await page.evaluate(() => TkChart.current.hk.alertDialog());
    await page.waitForTimeout(300);
    console.log(tag, "título:", await q(".tvd-t span"), "· origen:", await q('[data-c="a"][data-k="0"]'), "· op:", await q('[data-c="op"][data-k="0"]'), "· valor:", await q('[data-c="v"][data-k="0"]'), "· marco:", await q('[data-c="tf"][data-k="0"]'));
    console.log(tag, "orígenes:", await page.evaluate(() => [...document.querySelectorAll('[data-c="a"][data-k="0"] optgroup')].map(g => g.label + "(" + g.children.length + ")").join(" | ")));
    // 2) origen RSI: valor 70 y niveles
    const rsiKey = await page.evaluate(() => [...document.querySelectorAll('[data-c="a"][data-k="0"] option')].find(o => /^RSI/.test(o.parentNode.label || "") && o.textContent === "RSI 14 close").value);
    await page.selectOption('[data-c="a"][data-k="0"]', rsiKey); await page.waitForTimeout(200);
    console.log(tag, "RSI → valor:", await q('[data-c="v"][data-k="0"]'), "· niveles:", await page.evaluate(() => [...document.querySelectorAll(".gal-lv button")].map(b => b.textContent).join(" ")));
    await clk('.gal-lv button[data-lv="30"]'); await page.waitForTimeout(150);
    await page.selectOption('[data-c="op"][data-k="0"]', "up"); await page.waitForTimeout(150);
    console.log(tag, "nivel 30 y «Cruza al alza» → valor:", await q('[data-c="v"][data-k="0"]'));
    // 3) segunda condición: precio en canal con la EMA y un valor
    await clk("[data-cadd]"); await page.waitForTimeout(200);
    await page.selectOption('[data-c="op"][data-k="1"]', "enter"); await page.waitForTimeout(150);
    const emaKey = await page.evaluate(() => [...document.querySelectorAll('[data-c="b"][data-k="1"] option')].find(o => /^EMA/.test(o.textContent)).value);
    await page.selectOption('[data-c="b"][data-k="1"]', emaKey); await page.waitForTimeout(150);
    await page.fill('[data-c="v2"][data-k="1"]', "1,05"); await page.selectOption('[data-c="tf"][data-k="1"]', "1h"); await page.waitForTimeout(150);
    // 4) tercera: KDJ sube 5 en 3 velas, y «cualquiera»
    await clk("[data-cadd]"); await page.waitForTimeout(200);
    const kKey = await page.evaluate(() => [...document.querySelectorAll('[data-c="a"][data-k="2"] option')].find(o => o.textContent === "KDJ 9 3 3 · K").value);
    await page.selectOption('[data-c="a"][data-k="2"]', kKey); await page.selectOption('[data-c="op"][data-k="2"]', "mup"); await page.waitForTimeout(150);
    await page.fill('[data-c="v"][data-k="2"]', "5"); await page.click('[data-c="n"][data-k="2"]'); await page.keyboard.press("Control+A"); await page.keyboard.type("3"); await clk('[data-logic="any"]'); await page.waitForTimeout(150);
    await clk('[data-fr="close"]'); await page.waitForTimeout(100);
    await page.selectOption('[data-f="expk"]', "d"); await page.waitForTimeout(150);
    await page.fill('[data-f="name"]', "Giro del RSI"); await page.fill('[data-f="msg"]', '{"t":"{{ticker}}","c":{{close}},"rsi":{{plot_0}}}');
    console.log(tag, "condiciones:", await page.evaluate(() => document.querySelectorAll(".gal-c").length), "· marcador:", await page.evaluate(() => document.querySelector('[data-f="msg"]').placeholder));
    await page.screenshot({ path: `alr-${tag}-1.png`, fullPage: false });
    // 5) comprobar ahora
    await clk("[data-probe]"); await page.waitForTimeout(500);
    console.log(tag, "comprobar:", (await q(".gal-probe")).replace(/\s+/g, " ").slice(0, 300));
    await page.screenshot({ path: `alr-${tag}-2.png` });
    // 6) avisos
    await clk('[data-tab="not"]'); await page.waitForTimeout(400);
    console.log(tag, "correo habilitado:", await page.evaluate(() => !document.querySelector('[data-n="email"]').disabled));
    await page.check('[data-n="email"]'); await page.check('[data-n="sound"]'); await page.check('[data-n="hook"]'); await page.waitForTimeout(200);
    await page.fill('[data-n="webhook"]', "https://example.com/hook"); await clk("[data-thook]"); await page.waitForTimeout(400);
    console.log(tag, "webhook de prueba:", await q("[data-thookr]"));
    await clk("[data-tmail]"); await page.waitForTimeout(400); console.log(tag, "correo de prueba:", await q("[data-tmailr]"));
    await page.screenshot({ path: `alr-${tag}-3.png` });
    // 7) crear
    await clk("[data-go]"); await page.waitForTimeout(800);
    const ins = SENT.find(x => x.m === "POST"); const b = ins ? ins.b : {};
    console.log(tag, "creada:", JSON.stringify({ kind: b.kind, sym: b.sym, tf: b.tf, freq: b.freq, logic: b.logic, name: b.name, exp: !!b.expires, d: b.p1 && b.p1.d, notify: b.notify }));
    console.log(tag, "conds:", JSON.stringify((b.conds || []).map(c => ({ tf: c.tf, op: c.op, a: c.a && (c.a.k + ":" + (c.a.n || c.a.f) + ":" + (c.a.p || "") + (c.a.lp ? "[" + c.a.lp + "]" : "") + (c.a.i ? "{len " + c.a.i.len + ",src " + c.a.i.src + "}" : "")), b: c.b && (c.b.k === "num" ? c.b.v : c.b.k + ":" + c.b.n + ":" + c.b.p + (c.b.pr ? " (precio)" : "")), b2: c.b2 && c.b2.v, n: c.n }))));
    console.log(tag, "ventana cerrada:", await page.evaluate(() => document.querySelector(".gx-modal").hidden));
    await page.waitForTimeout(800);
    console.log(tag, "líneas de alerta en el gráfico:", await page.evaluate(() => { try { return TkChart.current.X.ch.getOverlays({ groupId: "alerts" }).map(o => o.extendData.t).join(" | "); } catch (e) { return "error " + e.message; } }));
    // 8) panel
    await page.evaluate(() => TkChart.current.X.bpToggle && TkChart.current.X.bpToggle(true)); await page.waitForTimeout(300);
    await page.evaluate(() => { const b = document.querySelector('[data-bpt="alr"]'); b && b.click(); }); await page.waitForTimeout(500);
    console.log(tag, "panel:", (await page.evaluate(() => (document.querySelector(".gx-alr table") || {}).innerText || "")).replace(/\s+/g, " ").slice(0, 400));
    await page.screenshot({ path: `alr-${tag}-4.png` });
    // 9) editar
    await page.evaluate(() => document.querySelector("[data-ale]").click()); await page.waitForTimeout(400);
    console.log(tag, "editar:", await q(".tvd-t span"), "· condiciones:", await page.evaluate(() => document.querySelectorAll(".gal-c").length), "· nombre:", await q('[data-f="name"]'), "· op 2:", await q('[data-c="op"][data-k="1"]'), "· cualquiera:", await page.evaluate(() => (document.querySelector('[data-logic="any"]') || {}).getAttribute && document.querySelector('[data-logic="any"]').getAttribute("aria-pressed")));
    await page.fill('[data-f="name"]', "Giro del RSI (2)"); await clk("[data-go]"); await page.waitForTimeout(600);
    const pt = SENT.find(x => x.m === "PATCH"); console.log(tag, "guardada:", pt ? JSON.stringify({ q: pt.q, name: pt.b.name, conds: pt.b.conds.length, state: pt.b.state }) : "no");
    // 10) parar, activar y borrar
    await page.evaluate(() => document.querySelector("[data-alt]").click()); await page.waitForTimeout(400);
    console.log(tag, "parar:", JSON.stringify(SENT.filter(x => x.m === "PATCH").pop().b));
    // 10b) alerta en una línea de tendencia dibujada
    await page.evaluate(() => { const X = TkChart.current.X, l = X.ch.getDataList(), a = l[l.length - 40], b = l[l.length - 10];
      const id = X.ch.createOverlay({ name: "segment", points: [{ timestamp: a.timestamp, value: a.close }, { timestamp: b.timestamp, value: b.close * 1.001 }] }); X.st.sel = Array.isArray(id) ? id[0] : id; TkChart.current.hk.alertDialog({ fromSel: true }); });
    await page.waitForTimeout(300);
    console.log(tag, "dibujo → destino:", await page.evaluate(() => { const s = document.querySelector('[data-c="b"][data-k="0"]'); return s ? s.options[s.selectedIndex].textContent + " / " + s.options[s.selectedIndex].parentNode.label : "sin ventana"; }));
    await clk("[data-go]"); await page.waitForTimeout(500);
    { const ln = SENT.filter(x => x.m === "POST").pop(); console.log(tag, "alerta de línea:", JSON.stringify(ln.b.conds[0].b).slice(0, 160)); }
    // 11) campana de la leyenda (RSI) y alerta en un precio
    await page.evaluate(() => { const b = document.querySelector('.gx-lgr [data-lgi="alr"]'); b && b.click(); }); await page.waitForTimeout(300);
    console.log(tag, "leyenda → origen:", await page.evaluate(() => { const s = document.querySelector('[data-c="a"][data-k="0"]'); return s ? s.options[s.selectedIndex].textContent + " / " + s.options[s.selectedIndex].parentNode.label : "sin ventana"; }), "· valor:", await q('[data-c="v"][data-k="0"]'));
    await clk(".tvd-x"); await page.waitForTimeout(200);
    await page.evaluate(() => TkChart.current.hk.alertDialog({ value: 1.23456 })); await page.waitForTimeout(300);
    console.log(tag, "en un precio → valor:", await q('[data-c="v"][data-k="0"]'));
    await page.selectOption('[data-f="scope"]', "watch"); await page.waitForTimeout(200);
    console.log(tag, "lista:", await q(".tvd-t span"), "·", (await page.evaluate(() => (document.querySelector(".tvd-b .tvd-note") || {}).textContent || "")).slice(0, 80));
    await clk("[data-go]"); await page.waitForTimeout(500);
    const li = SENT.filter(x => x.m === "POST").pop(); console.log(tag, "alerta de lista:", JSON.stringify({ sym: li.b.sym, syms: li.b.syms, list_id: li.b.list_id, state: li.b.state }));
    // 12) la lista cambia: la alerta la sigue
    await page.evaluate(() => { localStorage.setItem("tk-watch", JSON.stringify({ open: false, list: ["EURUSD", "XAUUSD"] })); });
    await page.evaluate(async () => { const w = window.tkWatchList(); }); // (la app lee su estado en memoria; se prueba la función directamente)
    console.log(tag, "errores:", errors.filter(e => !/favicon|ERR_|Failed to load resource|WebSocket/.test(e)).slice(0, 5));
    await browser.close();
  }
})();
