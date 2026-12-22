// Progreso en 3 páginas: secciones, direcciones antiguas, un solo periodo y los extras de la cuenta «Backtesting».
// En móvil: MOB=1 node t-progreso.js
const { open } = require("./harness");
const { routeAll, sim } = require("./mockcuentas");
const MOB = process.env.MOB === "1", DAY = 864e5, now = Date.now();
/* 24 operaciones de backtesting: velas de hace un año, practicadas estos días (14) y hace 200 días (10) */
for (let i = 0; i < 24; i++) { const d = new Date(now - (400 - i) * DAY); d.setHours(16, 5, 0, 0);
  sim.push({ id: "sim:viejo" + i, session_id: i % 3 ? "b2" : null, symbol: "NAS100", tf: "5m", side: "buy", entry_time: d.toISOString(), entry: 20000, stop: 19950, tp: 20100, exit_time: new Date(+d + 18e5).toISOString(), exit: 20100, r: [2, -1, 1.5, -1][i % 4], created_at: new Date(now - (i < 14 ? 3 : 200) * DAY).toISOString(), x: { mode: "replay" } }); }
(async () => {
  const { browser, ctx, page, errors } = await open({ mobile: MOB, hash: "#inicio", ls: { "tk-tipseen": 1, "tk-onb-done": 1 } });
  await routeAll(ctx); await page.reload(); await page.waitForFunction(() => window.TKAPP && TKAPP.S.loaded && window.tkSec, null, { timeout: 15000 }); await page.waitForTimeout(800);
  const res = [], ok = (c, m, x) => { res.push(!!c); console.log((c ? "OK  " : "NO  ") + m + (c || x == null ? "" : " → " + JSON.stringify(x))); };
  const to = async (h, ms) => { await page.evaluate(h => { location.hash = h; }, h); await page.waitForTimeout(ms || 500); };
  const st = () => page.evaluate(() => { const b = document.querySelector(".pr-bar"), c = document.querySelector(".pr-tabs [aria-current]"), end = b ? b.getBoundingClientRect().bottom : 0, s = c && document.getElementById("ps-" + c.dataset.prs);
    return { h1: [...document.querySelectorAll("h1")].map(x => x.textContent).join("|"), cur: c && c.dataset.prs, gap: s ? Math.round(s.getBoundingClientRect().top - end) : null, y: Math.round(scrollY), end: Math.round(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2, secs: [...document.querySelectorAll(".pr-sec")].map(x => x.id.slice(3)).join(), ox: document.documentElement.scrollWidth - innerWidth, wide: [...document.querySelectorAll(".pr-sec .card,.pr-sec .dj-c,.pr-k")].filter(x => x.getBoundingClientRect().right > innerWidth + 1).length, top: b ? Math.round(b.getBoundingClientRect().top) : null, hb: document.querySelector(".hbtop").offsetHeight }; });
  const nav = await page.evaluate(() => TKAPP.NAV_APPS.find(a => a[0] === "resultados")[2].map(x => x[1]).join());
  ok(nav === "Mejorar,Tu manual,Disciplina,Tu mente,Números", "el menú de Progreso tiene Mejorar, Tu manual y sus 3 páginas", nav);
  for (const [h, t, secs] of [["progreso", "Disciplina", "resumen,normas,decisiones,errores,trazo,ahorro"], ["mente", "Tu mente", "como,emociones,situaciones"], ["rendimiento", "Números", "resumen,curva,mes,dia,mercado"]]) {
    await to(h); const s = await st(); ok(s.h1 === t && s.secs === secs && s.y === 0 && s.cur === secs.split(",")[0], `${t}: un solo título y sus secciones, desde arriba`, s); ok(s.ox <= 0 && !s.wide, `${t}: nada se sale de la pantalla`, [s.ox, s.wide]);
  }
  for (const [h, t, sec] of [["aprender", "Disciplina", "decisiones"], ["errores", "Disciplina", "errores"], ["ahorro", "Disciplina", "ahorro"], ["comofuncionas", "Tu mente", "como"], ["emociones", "Tu mente", "emociones"], ["conocete", "Tu mente", "situaciones"]]) {
    await to("inicio", 200); await to(h, 700); const s = await st(); ok(s.h1 === t && s.cur === sec && (sec === "como" || Math.abs(s.gap - 14) < 4 || s.end), `la dirección antigua #${h} abre ${t} por su sección`, s);
  }
  await to("progreso"); await page.click('[data-prs="errores"]'); await page.waitForTimeout(1200); let s = await st();
  ok(s.cur === "errores" && Math.abs(s.gap - 14) < 4, "tocar «Tus errores» baja hasta ellos", s);
  ok(Math.abs(s.top - s.hb) < 2, "las secciones se quedan fijas arriba al bajar", s);
  await page.mouse.move(200, 400); await page.mouse.wheel(0, -6000); await page.waitForTimeout(500); s = await st(); ok(s.cur === "resumen" && s.y === 0, "al subir se marca la sección en la que estás", s);
  const reg = async () => page.evaluate(() => [...document.querySelectorAll(".pr button")].filter(b => /Registrar emoción/.test(b.textContent)).length);
  await to("mente"); ok(await reg() === 1, "un solo «Registrar emoción», en Tu mente"); await page.click("#eNew"); ok(await page.locator(".xmodal").count() === 1, "«Registrar emoción» abre su ventana"); await page.keyboard.press("Escape");
  await page.click(".cn-main [data-cna]"); await page.waitForTimeout(200); await page.click('.cn-main [data-cn="next"]'); await page.waitForTimeout(300); ok(/Situación 2/.test(await page.textContent(".cn-main")), "las situaciones de «¿Qué harías tú?» avanzan");
  const setPer = p => MOB ? page.selectOption("[data-prsel]", p) : page.click(`[data-prper="${p}"]`);
  await to("progreso"); const k90 = await page.textContent(".pr-ks"); await setPer("30"); await page.waitForTimeout(300);
  ok(/30 días/.test(await page.textContent("#ps-normas")) && /30 días/.test(await page.textContent("#ps-errores")), "el periodo cambia toda la página a la vez");
  await to("rendimiento"); ok(/En 30 días/.test(await page.textContent("#ps-resumen")), "y se mantiene al pasar a Números"); await to("mente"); ok(/30 días/.test(await page.textContent("#ps-emociones")), "y en Tu mente");
  await page.reload(); await page.waitForFunction(() => window.tkSec && document.querySelector(".pr"), null, { timeout: 15000 }); ok(await page.evaluate(() => TKAPP.progPer()) === "30", "y al volver a abrir la app"); await page.waitForTimeout(500);
  await setPer("90"); await to("btanalisis", 1200); s = await st();
  ok(s.h1 === "Números" && await page.evaluate(() => TKAPP.S.acctSel) === "p:bt", "el antiguo análisis abre Números con la cuenta Backtesting", s);
  ok(s.secs === "resumen,estudio,curva,sesion,mes,dia,mercado,fiable,operaciones", "con Backtesting salen además Estudio, Por sesión, ¿Te puedes fiar? y Operaciones", s.secs); ok(s.ox <= 0 && !s.wide, "nada se sale de la pantalla", [s.ox, s.wide]);
  const n = async () => +((await page.textContent(".pr-line")).match(/^\D*(\d+)/) || [])[1];
  const a = await n(); await setPer("all"); await page.waitForTimeout(400); const b = await n(); ok(a === 14 && b >= 24, "el periodo cuenta cuándo practicaste, no la fecha de las velas", [a, b]);
  await page.selectOption("#prSes", "__none"); await page.waitForTimeout(400); const c = await n(), rows = await page.locator("#ps-operaciones tbody tr").count(); ok(c === 8 && rows === 8, "la sesión filtra toda la página, también la tabla", [c, rows]);
  const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 5000 }), page.click('[data-rpx="csv"]')]); ok(/\.csv$/.test(dl.suggestedFilename()), "las operaciones se descargan");
  await page.evaluate(() => { TKAPP.setProgPer("30"); TKAPP.S.btaF = ""; TKAPP.setAcct("p:b1", true); }); await page.waitForTimeout(400);
  const none = await page.locator(".pr-none").count(); await page.click(".pr-none button"); await page.waitForTimeout(400); ok(none === 1 && await page.locator("#ps-curva").count() === 1, "sin operaciones en el periodo, ofrece ver todo");
  ok(await page.locator("#ps-estudio").count() === 1 && await page.locator("#ps-sesion").count() === 0, "un reto de práctica con datos pasados enseña su tiempo de estudio");
  ok(await page.evaluate(() => TKAPP.NAV_APPS.find(a => a[0] === "analizar")[2].some(x => x[0] === "btanalisis")), "el atajo al análisis del backtesting sigue en el menú de Gráfico");
  const e = errors.filter(x => !/TUNNEL|WebSocket|ERR_|503|frankfurter|Failed to load resource/.test(x)); ok(!e.length, "sin errores", e.slice(0, 3));
  await browser.close(); console.log(res.every(Boolean) ? "TODO BIEN" : "HAY FALLOS");
})();
