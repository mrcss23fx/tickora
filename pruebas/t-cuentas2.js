// Con una cuenta de práctica elegida, todas las páginas abren sin errores (y con la de verdad, igual)
const { open } = require("./harness");
const { routeAll } = require("./mockcuentas");
const V = ["inicio","hoy","noticias","analizar","analizador","backtest","btanalisis","btnotas","calendario","historial","diario","comofuncionas","progreso","rendimiento","emociones","ahorro","aprender","errores","plan","estrategias","cuentas","finanzas","asistente","ajustes","informe"];
(async () => {
  const { browser, ctx, page, errors } = await open({ mobile: false, hash: "#inicio", ls: { "tk-tipseen": 1, "tk-onb-done": 1 } });
  await routeAll(ctx); await page.reload(); await page.waitForTimeout(3500);
  const res = []; const ok = (c, m) => { res.push(!!c); console.log((c ? "OK  " : "NO  ") + m); };
  const SEL = process.env.SEL; // SEL=todas (o una cuenta) hace solo esa: se pueden lanzar varias a la vez
  for (const acc of ["p:live", "p:rlive", "p:bt", "a1", ""].filter(a => !SEL || (a || "todas") === SEL)) {
    await page.evaluate(a => window.TKAPP.setAcct(a, true), acc); await page.waitForTimeout(500);
    const e0 = errors.length, bad = [];
    for (const v of V) { await page.evaluate(v => { location.hash = "#" + v; }, v); await page.waitForTimeout(v === "analizar" ? 3000 : 700);
      const e = errors.slice(e0).filter(x => !/TUNNEL|WebSocket|ERR_|503|frankfurter|Failed to load resource/.test(x)); if (e.length > bad.length) bad.push(v + ": " + e[e.length - 1].slice(0, 140)); }
    const lab = await page.evaluate(() => (document.querySelector(".gx-qo .gx-qmode, .gx-qlab, [data-qomode]") || {}).textContent || "");
    ok(!bad.length, `cuenta «${acc || "todas"}»: las ${V.length} páginas sin errores` + (bad.length ? " → " + bad.join(" | ") : ""));
  }
  await page.evaluate(() => window.TKAPP.setAcct("p:rlive", true)); await page.waitForTimeout(500);
  await page.evaluate(() => { location.hash = "#analizar"; }); await page.waitForTimeout(3500);
  const band = await page.evaluate(() => ({ band: !!document.getElementById("bsBand"), txt: (document.getElementById("bsBand") || {}).textContent || "" }));
  ok(band.band && /Reto en directo/.test(band.txt), "con el reto en directo elegido, el gráfico enseña su banda de reto");
  await page.screenshot({ path: "cu-grafico-reto.png" });
  await browser.close();
  console.log(res.every(Boolean) ? "TODO BIEN" : "HAY FALLOS");
})();
