// Todas las plantillas de Tickora, con prompt() y confirm() que fallan como en la app de escritorio de Claude.
const { open } = require("./harness");
const ok = (n, c, x) => { console.log((c ? "OK  " : "MAL ") + n + (c || x === undefined ? "" : " → " + JSON.stringify(x).slice(0, 500))); if (!c) process.exitCode = 1; };
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-hint-boleto": 1, "tk-ind2": [] } });
  await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.st.lastBar, null, { timeout: 20000 });
  await page.waitForTimeout(1200); await page.addStyleTag({ content: "#toast{display:none!important}" });
  await page.evaluate(() => { window.prompt = () => { throw new Error("prompt() is and will not be supported."); }; window.confirm = () => { throw new Error("confirm() is and will not be supported."); }; window.alert = () => { throw new Error("alert()"); }; });
  const ask = async (name, opts = {}) => { await page.waitForSelector(".tk-askn input", { timeout: 3000 }); await page.fill(".tk-askn input", name); if (opts.checks) for (const i of opts.checks) await page.click(`.tk-askn-k:nth-of-type(${i + 1}) input`).catch(() => page.evaluate(i => document.querySelectorAll(".tk-askn-k input")[i].click(), i)); await page.click(".tk-askn-o"); await wait(120); };
  const yes = async () => { await page.waitForSelector(".tk-askn .tk-askn-o", { timeout: 3000 }); await page.click(".tk-askn .tk-askn-o"); await wait(150); };
  const X = fn => page.evaluate(fn);

  // ---------- 1. plantillas de indicadores ----------
  await X(() => TkChart.current.X.saveInd(TkInd.migrate([{ n: "EMA", i: { len: 21 } }, { n: "RSI", i: { len: 9 } }]).list)); await wait(300);
  const indBtn = await page.$('[data-menu="indtpl"]'); ok("botón de plantillas de indicadores", !!indBtn);
  await page.evaluate(() => document.querySelector('[data-menu="indtpl"]').click()); await wait(150);
  const m1 = await X(() => [...document.querySelectorAll(".gx-pop .gx-mi span")].map(s => s.textContent));
  ok("menú: guardar, y plantillas de Tickora", m1[0] === "Guardar plantilla de indicadores…" && m1.includes("Momento · RSI y MACD"), m1);
  await page.click('.gx-pop [data-pick="save"]'); await ask("Mis medias", { checks: [0] });
  const T1 = await X(() => JSON.parse(localStorage.getItem("tk-indtpl") || "{}")), sym = await X(() => TkChart.current.X.st.sym);
  ok("guardada con su mercado", T1["Mis medias"] && T1["Mis medias"].list.length === 2 && T1["Mis medias"].sym === sym && !T1["Mis medias"].tf, T1);
  ok("va también a la cuenta (con las de dibujos)", await X(() => !!(TkChart.current.X.tplAll()["@ind"] || {})["Mis medias"]));
  await X(() => TkChart.current.X.saveInd([])); await wait(200);
  await page.evaluate(() => document.querySelector('[data-menu="indtpl"]').click()); await wait(150); await page.click('.gx-pop [data-pick="use:Mis medias"]'); await wait(400);
  const a1 = await X(() => TkChart.current.X.activeInd().map(x => x.n + ":" + JSON.stringify(x.i)));
  ok("se carga igual", a1.join() === 'EMA:{"len":21},RSI:{"len":9}', a1);
  await page.evaluate(() => document.querySelector('[data-menu="indtpl"]').click()); await wait(150); await page.click('.gx-pop [data-pick="save"]'); await page.fill(".tk-askn input", "Mis medias"); await page.click(".tk-askn-o"); await wait(120);
  const sub = await X(() => ({ b: (document.querySelector(".tk-askn-o") || {}).textContent, w: (document.querySelector(".tk-askn-w") || {}).textContent }));
  ok("mismo nombre: pregunta si sustituir", sub.b === "Sustituir" && /sustituirla/.test(sub.w), sub); await page.click(".tk-askn-o"); await wait(120);
  await page.evaluate(() => document.querySelector('[data-menu="indtpl"]').click()); await wait(150); await page.click('.gx-pop [data-pick="pre:1"]'); await wait(400);
  ok("plantilla de Tickora: RSI y MACD", (await X(() => TkChart.current.X.activeInd().map(x => x.n).join())) === "RSI,MACD");
  await page.evaluate(() => document.querySelector('[data-menu="indtpl"]').click()); await wait(150); await page.click('.gx-pop [data-tpldel="Mis medias"]'); await yes();
  ok("quitar con confirmación", !(await X(() => JSON.parse(localStorage.getItem("tk-indtpl") || "{}")["Mis medias"])));

  // ---------- 2. plantillas de ajustes del gráfico ----------
  const bg0 = await X(() => TkChart.U.CFG.bg || null);
  await X(() => TkChart.current.X.modalSettings()); await wait(250);
  await X(() => { const C = TkChart.U.CFG; C.bg = "#123456"; }); // como si se cambiara el fondo
  await page.click("[data-ctpl]"); await wait(100);
  const m2 = await X(() => [...document.querySelectorAll(".gx-ctplm [role=menuitem]")].map(b => b.textContent));
  ok("ajustes: menú Plantilla como TradingView", m2[0] === "Guardar como…" && m2[1] === "Aplicar valores predeterminados", m2);
  await page.click("[data-ctsave]"); await ask("Fondo azul");
  ok("ajustes: guardada", await X(() => (JSON.parse(localStorage.getItem("tk-cfgtpl") || "{}")["Fondo azul"] || {}).bg === "#123456"));
  await page.click("[data-ctpl]"); await wait(100); await page.click('.gx-ctplm [data-q="reset"]'); await wait(250);
  ok("ajustes: aplicar valores predeterminados", await X(() => TkChart.U.CFG.bg !== "#123456"));
  await page.click("[data-ctpl]"); await wait(100); await page.click('.gx-ctplm [data-ctuse="Fondo azul"]'); await wait(250);
  ok("ajustes: aplicar la plantilla", await X(() => TkChart.U.CFG.bg === "#123456"));
  await page.click("[data-ctpl]"); await wait(100); await page.click('.gx-ctplm [data-ctdel="Fondo azul"]'); await yes();
  ok("ajustes: quitar con confirmación", !(await X(() => JSON.parse(localStorage.getItem("tk-cfgtpl") || "{}")["Fondo azul"])));
  await page.click(".gx-sfoot [data-cancel]"); await wait(250);
  ok("ajustes: Cancelar deja el fondo como estaba", (await X(() => TkChart.U.CFG.bg || null)) === bg0);

  // ---------- 3. borrar dibujos y quitar indicadores: confirmación propia ----------
  await X(() => { const X = TkChart.current.X, L = X.ch.getDataList(), n = L.length; X.ch.createOverlay({ name: "segment", groupId: "draw", points: [{ timestamp: L[n - 20].timestamp, value: L[n - 20].low }, { timestamp: L[n - 5].timestamp, value: L[n - 5].high }], extendData: { color: "#2962ff", width: 1.5, dash: "solid" } }); });
  await X(() => { document.querySelector('.gx-tool[data-act="clear"]').click(); }); await wait(200);
  const askC = await X(() => (document.querySelector(".tk-askn-m") || {}).textContent || "");
  ok("borrar dibujos pregunta con ventana propia", /¿Borrar todos los dibujos/.test(askC), askC);
  if (askC) await yes();
  ok("y los borra", (await X(() => TkChart.current.X.ch.getOverlays({ groupId: "draw" }).length)) === 0);

  // ---------- 4. diseños de varios gráficos ----------
  await page.evaluate(() => document.querySelector('#layBtn').click()); await wait(250);
  if (await page.$("#laySave")) {
    await page.click("#laySave"); await ask("Mi diseño");
    ok("diseño de gráficos guardado", await X(() => !!JSON.parse(localStorage.getItem("tk-layouts") || "{}")["Mi diseño"]));
    await page.evaluate(() => document.querySelector('#layBtn').click()); await wait(200); if (!(await page.$('[data-laydel="Mi diseño"]'))) { await page.evaluate(() => document.querySelector('#layBtn').click()); await wait(200); }
    await page.click('[data-laydel="Mi diseño"]'); await yes();
    ok("diseño de gráficos quitado con confirmación", !(await X(() => JSON.parse(localStorage.getItem("tk-layouts") || "{}")["Mi diseño"])));
  } else ok("menú de varios gráficos", false);
  await page.keyboard.press("Escape");

  // ---------- 5. diseños de Inicio ----------
  await X(() => { location.hash = "#hoy"; }); await wait(1200);
  await X(() => { localStorage.setItem("tk-home3", JSON.stringify("grid")); localStorage.setItem("tk-home", JSON.stringify("grid")); localStorage.setItem("tk-home5", JSON.stringify("grid")); location.hash = "#inicio"; }); await wait(1500);
  const plus = await page.$("#main .hz-plus");
  if (plus) { await plus.click(); await ask("Fin de semana"); ok("diseño de Inicio creado", await X(() => !!(JSON.parse(localStorage.getItem("tk-hlay") || "{}").tpls || {})["Fin de semana"])); }
  else ok("botón de diseño de Inicio (+)", false, await X(() => location.hash));

  ok("sin errores (ni prompt ni confirm)", !errors.filter(e => !/favicon|ERR_|Failed to load resource|WebSocket|503|TUNNEL/.test(e)).length, errors);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
