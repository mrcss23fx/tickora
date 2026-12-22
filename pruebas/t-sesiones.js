/* Sesiones de trading: cajas de Tokio, Londres y Nueva York a su hora (con el cambio de hora), opciones y ventana de ajustes */
const { open } = require("./harness");
const MOB = !!process.env.MOB;
(async () => {
  const { browser, page, errors } = await open({ mobile: MOB, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-ind2": [{ n: "SESSIONS", p: [], c: null, i: { oc: true, range: true, avg: true, border: false } }] } });
  await page.waitForTimeout(6000);
  let fail = 0; const chk = (ok, t) => { console.log((ok ? "OK " : "NO ") + t); if (!ok) fail++; };
  const info = () => page.evaluate(() => { const X = TkChart.current.X, x = X.activeInd()[0], o = X.ch.getIndicators({ id: "tvi_" + x.id })[0], L = X.ch.getDataList();
    /* el resultado está en la caché del indicador: lo recalculamos con la misma función para leerlo */
    const S = TkInd.SPECS.SESSIONS, I = TkInd.inputsOf(S, x), R = S.calc(L, I, {});
    const hm = t => { const d = new Date(t); return String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0"); };
    return { n: L.length, step: L[1].timestamp - L[0].timestamp, tick: R.$tick, ses: R.$ses.map(g => ({ k: g.k, a: hm(L[g.i0].timestamp), b: hm(L[g.i1].timestamp), hi: g.hi, lo: g.lo })) }; });
  let r = await info();
  console.log("velas", r.n, "paso", r.step / 6e4, "min · sesiones", r.ses.length);
  const by = k => r.ses.filter(g => g.k === k);
  chk(by(1).length >= 2 && by(1).slice(1).every(g => g.a === "00:00" && g.b === "08:55"), "Tokio de 00:00 a 09:00 UTC (09:00-18:00 en Tokio): " + by(1).slice(1, 3).map(g => g.a + "-" + g.b).join(", "));
  chk(by(2).slice(1).every(g => g.a === "08:00") && by(2).slice(0, -1).every(g => g.b === "16:55" || r.step > 3e5), "Londres de 08:00 a 17:00 (invierno, UTC): " + by(2).slice(0, 3).map(g => g.a + "-" + g.b).join(", "));
  chk(by(3).slice(1).every(g => g.a === "13:00") && by(3).slice(0, -1).every(g => g.b === "21:55"), "Nueva York de 13:00 a 22:00 UTC (08:00-17:00 en Nueva York, invierno): " + by(3).slice(0, 3).map(g => g.a + "-" + g.b).join(", "));
  chk(r.ses.every(g => g.hi >= g.lo), "cada caja va del mínimo al máximo");
  /* verano: Londres 08:30 = 07:30 UTC; Nueva York 09:30 = 13:30 UTC */
  const summer = await page.evaluate(() => { const S = TkInd.SPECS.SESSIONS, I = TkInd.inputsOf(S, null), t0 = Date.UTC(2026, 6, 15), B = [];
    for (let i = 0; i < 288; i++) B.push({ timestamp: t0 + i * 3e5, open: 1, high: 1.001, low: .999, close: 1 });
    const R = S.calc(B, I, {}); return R.$ses.map(g => g.k + ":" + new Date(B[g.i0].timestamp).toISOString().slice(11, 16)); });
  chk(summer.join(",") === "1:00:00,2:07:00,3:12:00", "en verano cambia la hora: " + summer.join(", "));
  const daily = await page.evaluate(() => { const S = TkInd.SPECS.SESSIONS, I = TkInd.inputsOf(S, null), B = []; for (let i = 0; i < 50; i++) B.push({ timestamp: Date.UTC(2026, 0, 1) + i * 864e5, open: 1, high: 1, low: 1, close: 1 }); return S.calc(B, I, {}).$ses.length; });
  chk(daily === 0, "en velas diarias no pinta nada");
  const wrap = await page.evaluate(() => { const S = TkInd.SPECS.SESSIONS, I = Object.assign(TkInd.inputsOf(S, null), { on2: false, on3: false, t1: "2200-0300", tz1: "UTC" }), B = []; for (let i = 0; i < 288 * 2; i++) B.push({ timestamp: Date.UTC(2026, 0, 1) + i * 3e5, open: 1, high: 1, low: 1, close: 1 });
    return S.calc(B, I, {}).$ses.map(g => new Date(B[g.i0].timestamp).toISOString().slice(11, 16) + "-" + new Date(B[g.i1].timestamp).toISOString().slice(11, 16)); });
  chk(wrap.join(",") === "00:00-02:55,22:00-02:55,22:00-23:55", "una sesión que pasa de medianoche es una sola caja: " + wrap.join(", "));
  const bd = await page.evaluate(() => TkInd.inputsOf(TkInd.SPECS.SESSIONS, null).border); chk(bd === true, "el borde sale de serie y se puede quitar");
  const lk = await page.evaluate(() => { const S = TkInd.SPECS.SESSIONS, I = TkInd.inputsOf(S, null), q = S.inputs.find(z => z.id === "look"); return I.look + "|" + q.opts.map(o => o[0]).join(","); });
  chk(lk === "box|box,lines", "dibujo de serie en caja y con la opción de solo líneas de máximo y mínimo: " + lk);
  /* con «lines» no se rellena nada: se pinta en un lienzo aparte y se miran los píxeles de dentro de la caja */
  const px = await page.evaluate(() => { const S = TkInd.SPECS.SESSIONS, B = [], t0 = Date.UTC(2026, 0, 5); for (let i = 0; i < 288; i++) B.push({ timestamp: t0 + i * 3e5, open: 1, high: 1.01, low: .99, close: 1 });
    const out = {}; ["box", "lines"].forEach(look => { const I = Object.assign(TkInd.inputsOf(S, null), { look, names: false }), R = S.calc(B, I, {}), cv = document.createElement("canvas"); cv.width = 600; cv.height = 200; const ctx = cv.getContext("2d");
      S.paint(ctx, { R, I, st: {}, X: i => i * 2, Y: v => 100 - (v - 1) * 5000, from: 0, to: 287, bs: { bar: 1 }, indicator: { precision: 5 } });
      const d = ctx.getImageData(0, 0, 600, 200).data, a = (x, y) => d[(y * 600 + x) * 4 + 3]; out[look] = { inside: a(150, 100), top: a(150, 50), bottom: a(150, 150) }; }); return out; });
  chk(px.box.inside > 0 && px.lines.inside === 0 && px.lines.top > 0 && px.lines.bottom > 0, "con «Líneas de máximo y mínimo» solo salen las dos líneas: " + JSON.stringify(px));
  const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
  await page.screenshot({ path: "/tmp/ses-chart" + (MOB ? "-m" : "") + ".png", clip: box });
  /* ventana de ajustes: nombre, horario y color */
  await page.evaluate(() => TkInd.dialog(TkChart.current.X, 0, () => TkChart.current.X.refreshInd && TkChart.current.X.refreshInd())); await page.waitForTimeout(400);
  const rows = await page.evaluate(() => [...document.querySelectorAll(".tvd-sub")].map(e => e.textContent));
  chk(rows.join("|") === "Primera sesión|Segunda sesión|Tercera sesión", "grupos de la ventana: " + rows.join(", "));
  await page.screenshot({ path: "/tmp/ses-dlg" + (MOB ? "-m" : "") + ".png" });
  await page.fill('[data-in="n2"]', "Europa"); await page.dispatchEvent('[data-in="n2"]', "change");
  await page.selectOption('[data-ss="t2"][data-j="0"]', "0700");
  await page.click('[data-ic="c3"]'); await page.waitForTimeout(200);
  await page.click('.tvd-pop [data-c]'); await page.waitForTimeout(200);
  const saved = await page.evaluate(() => TkChart.current.X.activeInd()[0].i);
  chk(saved.n2 === "Europa" && saved.t2 === "0700-1700" && /^#|rgba/.test(saved.c3 || ""), "se guardan nombre, horario y color: " + JSON.stringify(saved));
  await page.click("[data-ok]").catch(() => {}); await page.waitForTimeout(800);
  r = await info(); chk(by(2).slice(1).every(g => g.a === "07:00"), "Londres empieza ahora a las 07:00: " + by(2).slice(0, 2).map(g => g.a).join(", "));
  const lbl = await page.evaluate(() => TkInd.label(TkChart.current.X.activeInd()[0]));
  console.log("línea de estado:", lbl);
  
  const errs = errors.filter(e => !/ERR_TUNNEL|WebSocket|ERR_CONNECTION|Failed to load resource/.test(e)); chk(!errs.length, "sin errores de la página (sin contar la red de pruebas)");
  console.log(fail ? "HAY FALLOS" : "TODO BIEN");
  await browser.close();
})();
