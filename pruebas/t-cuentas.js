// Cuentas en un solo sitio: el selector tiene las de verdad y las de práctica, y las páginas siguen a la elegida
const { open } = require("./harness");
const { routeAll, PATCHES } = require("./mockcuentas");
const MOB = process.env.MOB === "1";
(async () => {
  const { browser, ctx, page, errors } = await open({ mobile: MOB, hash: "#inicio", ls: { "tk-tipseen": 1, "tk-onb-done": 1 } });
  await routeAll(ctx); await page.reload(); await page.waitForTimeout(3500);
  const res = []; const ok = (c, m) => { res.push(!!c); console.log((c ? "OK  " : "NO  ") + m); };
  const go = async h => { await page.evaluate(h => { location.hash = h; }, h); await page.waitForTimeout(1500); };
  const S = () => page.evaluate(() => { const A = window.TKAPP, s = A.S; return { sel: s.acctSel || "", n: s.trades.length, chLive: s.chLive || localStorage.getItem("tk-chlive"), qo: localStorage.getItem("tk-qomode") }; });
  // selector
  const sw = MOB ? ".mtop .acsw, .hbtop .acsw" : ".hbtop .acsw, .side .acsw";
  await page.evaluate(s => { const w = document.querySelector(s); w.querySelector("[data-acct-open]").click(); }, sw); await page.waitForTimeout(400);
  const menu = await page.evaluate(s => [...document.querySelector(s).querySelectorAll(".acm-g, .acm-o b")].map(e => e.textContent.trim()), sw);
  console.log("   menú:", menu.join(" | "));
  ok(menu.includes("De verdad") && menu.includes("Práctica en Tickstride"), "el selector tiene «De verdad» y «Práctica en Tickstride»");
  ok(["FTMO 100k", "Demo MetaQuotes", "Práctica en directo", "FTMO 2-Step 10K", "Estrategia TJR", "Backtesting"].every(n => menu.includes(n)), "salen las 2 de verdad, la práctica, los 2 retos y el backtesting");
  await page.screenshot({ path: "cu-sel-" + (MOB ? "m" : "d") + ".png" });
  // elegir la práctica en directo
  await page.evaluate(s => document.querySelector(s).querySelector('[data-acct-opt="p:live"]').click(), sw); await page.waitForTimeout(900);
  let st = await S(); ok(st.sel === "p:live" && st.n === 6, "práctica en directo elegida: 6 operaciones (" + st.n + ")");
  ok(st.qo === '"sim"', "Comprar y Vender del gráfico van a la práctica");
  await go("#historial"); const rows = await page.evaluate(() => document.querySelectorAll(".xtable tbody tr").length);
  ok(rows === 6, "Diario › Operaciones enseña las 6 de práctica (" + rows + ")");
  await go("#calendario"); const cal = await page.evaluate(() => ({ sub: document.querySelector(".xhead .small").textContent, tog: !!document.querySelector("[data-csrc]"), days: document.querySelectorAll(".calc.pos, .calc.neg, [data-cday].pos, [data-cday].neg").length }));
  ok(!cal.tog && /Práctica en directo/.test(cal.sub), "el calendario sigue a la cuenta y ya no tiene «Real | Práctica» (" + cal.sub.slice(0, 50) + ")");
  // el reto en directo
  await page.evaluate(() => window.TKAPP.setAcct("p:rlive")); await page.waitForTimeout(900); st = await S();
  ok(st.sel === "p:rlive" && st.n === 4 && /rlive/.test(st.chLive || ""), "reto en directo elegido: sus 4 operaciones y el gráfico opera en él");
  // backtesting: filtro de sesión en Operaciones
  await page.evaluate(() => window.TKAPP.setAcct("p:bt")); await page.waitForTimeout(700); await go("#historial");
  const ses = await page.evaluate(() => { const s = document.getElementById("hSess"); return s ? [...s.options].map(o => o.textContent) : null; });
  ok(ses && ses.includes("nas100"), "con Backtesting, Operaciones tiene el filtro de sesión (" + ses + ")");
  const n1 = await page.evaluate(() => document.querySelectorAll(".xtable tbody tr").length);
  await page.selectOption("#hSess", "b2"); await page.waitForTimeout(400);
  const n2 = await page.evaluate(() => document.querySelectorAll(".xtable tbody tr").length);
  ok(n1 === 5 && n2 === 5, "backtesting: 5 operaciones, 5 de la sesión nas100 (" + n1 + ", " + n2 + ")");
  // las direcciones antiguas
  await page.evaluate(() => window.TKAPP.setAcct("")); await page.waitForTimeout(500);
  await go("#btops"); await page.waitForTimeout(600); st = await S();
  ok((await page.evaluate(() => location.hash)) === "#historial" && st.sel === "p:bt", "«Operaciones simuladas» lleva a Operaciones con Backtesting");
  await page.evaluate(() => window.TKAPP.setAcct("")); await go("#btcal"); await page.waitForTimeout(600); st = await S();
  ok((await page.evaluate(() => location.hash)) === "#calendario" && st.sel === "p:bt", "el calendario de práctica lleva al calendario con Backtesting");
  // todas: solo las de verdad
  await page.evaluate(() => window.TKAPP.setAcct("")); await page.waitForTimeout(500); st = await S();
  ok(st.sel === "" && st.n === 20, "«Todas tus cuentas»: solo las 20 de verdad, sin práctica");
  // página Cuentas
  await go("#cuentas");
  const pg = await page.evaluate(() => ({ h2: [...document.querySelectorAll("h2.h2b")].map(e => e.textContent), cards: document.querySelectorAll(".acc2").length, prac: document.querySelectorAll(".acc2.prac").length }));
  ok(pg.h2.includes("De verdad") && pg.h2.includes("Práctica en Tickstride") && pg.prac === 4 && pg.cards === 6, "Cuentas: «De verdad» (2) y «Práctica en Tickstride» (4) " + JSON.stringify(pg));
  await page.screenshot({ path: "cu-pagina-" + (MOB ? "m" : "d") + ".png", fullPage: true });
  await page.click("#acctAdd"); await page.waitForTimeout(400);
  const ch = await page.evaluate(() => [...document.querySelectorAll(".anew-o b")].map(e => e.textContent));
  ok(ch.length === 4, "«+ Nueva cuenta» pregunta qué quieres hacer: " + ch.join(" · "));
  await page.screenshot({ path: "cu-nueva-" + (MOB ? "m" : "d") + ".png" });
  await page.click('[data-anew-k="real"]'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => !!document.getElementById("acctForm")), "«Registrar mi cuenta de verdad» abre el formulario de siempre");
  await page.evaluate(() => document.getElementById("acctCancel").click()); await page.waitForTimeout(400);
  // botón «Ver sus operaciones» de la práctica
  await page.evaluate(() => document.querySelector('[data-pgo="p:live|#historial"]').click()); await page.waitForTimeout(1200); st = await S();
  ok(st.sel === "p:live" && (await page.evaluate(() => location.hash)) === "#historial", "«Ver sus operaciones» de la práctica elige esa cuenta y abre Operaciones");
  // menú
  const nav = await page.evaluate(() => ({ top: [...document.querySelectorAll(".hbnav a")].map(a => a.textContent.trim()), tabs: [...document.querySelectorAll("nav.tabs a")].filter(a => getComputedStyle(a).display !== "none").map(a => a.textContent.trim()) }));
  console.log("   menú arriba:", nav.top.join(", "), "| abajo:", nav.tabs.join(", "));
  if (!MOB) ok(nav.top.includes("Cuentas"), "en el ordenador, Cuentas está en el menú principal");
  else ok(nav.tabs.length === 5 && !nav.tabs.includes("Cuentas"), "en el móvil, la barra de abajo se queda en 5");
  await go("#plan"); const sub = await page.evaluate(() => [...document.querySelectorAll(".pgsub a, .subnav a, .apptabs a, nav.ptabs a, .pgtabs a")].map(a => a.textContent.trim()));
  console.log("   subapartados de Plan:", sub.join(", "));
  ok(!sub.includes("Cuentas"), "Plan ya no tiene Cuentas dentro");
  // nota en una operación de práctica: se guarda en su operación de práctica
  await page.evaluate(() => window.TKAPP.setAcct("p:live")); await page.waitForTimeout(700);
  const saved = await page.evaluate(async () => { const t = window.TKAPP.S.trades[0]; t.review = { feel: "calma" }; const r = await window.TKAPP.saveTradeReview(t); return !r.error; });
  await page.waitForTimeout(300);
  const pt = PATCHES.filter(p => p.m === "PATCH");
  ok(saved && pt.some(p => /sim_trades/.test(p.path) && /review/.test(p.body || "")) && !pt.some(p => /\/trades$/.test(p.path)), "una nota en una operación de práctica se guarda en la práctica, no en las de verdad");
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|ERR_|503|frankfurter/.test(e)).slice(0, 6));
  console.log(res.every(Boolean) ? "TODO BIEN" : "HAY FALLOS");
  await browser.close();
})();
