// Indicadores con código: crear, fallo con su línea, ajustes, igual que los de Tickora, guardar en la cuenta, cambiar y borrar. MOB=1, THEME=light, SHOT=carpeta
const { open } = require("./harness"); const MOB = !!process.env.MOB, SHOT = process.env.SHOT;
let fails = 0; const ok = (c, m) => { console.log((c ? "OK " : "NO ") + m); if (!c) fails++; };
(async () => {
  const { browser, page } = await open({ mobile: MOB, hash: "#analizar", ls: Object.assign({ "tk-onb-done": 1, "tk-ind2": [] }, process.env.THEME ? { "bt-tema2": process.env.THEME, "bt-tema": process.env.THEME } : {}) }), errs = [], docs = [];
  page.on("pageerror", e => errs.push(e.message)); page.on("console", m => { if (m.type() === "error" && /indicador|TkChartExt/.test(m.text())) errs.push(m.text()); });
  page.on("request", r => { if (/rest\/v1\/docs/.test(r.url()) && r.method() !== "GET" && (/indcode/.test(r.postData() || "") || /indcode/.test(r.url()))) docs.push(r.method() + " " + r.url() + " " + (r.postData() || "")); });
  await page.waitForTimeout(3500); const shot = n => SHOT && page.screenshot({ path: `${SHOT}/${n}-${MOB ? "movil" : "ordenador"}.png` });
  const openTab = async () => { await page.evaluate(() => { document.querySelector('[data-act="ind"]').click(); }); await page.waitForTimeout(250); await page.click('[data-tab="Con código"]'); await page.waitForTimeout(150); };
  const type = async t => { await page.fill(".cod-ta", t); await page.waitForTimeout(700); }, st = () => page.textContent(".cod-st");
  await openTab(); ok(await page.isVisible(".cod-new"), "Indicadores › Con código, con el botón de crear"); await shot("1-lista-vacia");
  await page.click(".cod-new"); await page.waitForTimeout(500); ok(/Funciona/.test(await st()), "sale un ejemplo que ya funciona: " + await st()); await shot("2-editor");
  const al = await page.evaluate(() => { const a = document.querySelector(".cod-ta"), b = document.querySelector(".cod-hl"), x = a.getBoundingClientRect(), y = b.getBoundingClientRect(), g = getComputedStyle; return [Math.abs(x.left - y.left), Math.abs(x.top - y.top), g(a).font === g(b).font, g(a).lineHeight === g(b).lineHeight, a.scrollHeight <= a.clientHeight + 1, a.scrollWidth <= a.clientWidth + 1]; }); ok(al[0] < 1 && al[1] < 1 && al[2] && al[3] && al[4] && al[5], "lo que se escribe cae justo encima del texto de colores " + al);
  await type('indicator("Prueba", overlay = true)\nm = ta.ema(close, 9)\nplot(mm)'); ok(/Línea 3/.test(await st()) && /mm/.test(await st()), "un fallo dice su línea: " + await st()); await shot("3-fallo");
  await page.click("[data-csave]"); ok(await page.isVisible(".cod-ta"), "con un fallo no se guarda"); await page.click("[data-goto]"); ok(await page.evaluate(() => { const t = document.querySelector(".cod-ta"); return t.value.slice(t.selectionStart, t.selectionEnd); }) === "plot(mm)", "tocar «Línea 3» la señala");
  if (!MOB) { await type('indicator("a")\n'); await page.focus(".cod-ta"); await page.keyboard.press("Control+End"); await page.keyboard.type("if close > open"); await page.keyboard.press("Enter"); await page.keyboard.type("x"); ok((await page.inputValue(".cod-ta")).endsWith("if close > open\n    x"), "Intro sangra solo dentro de un «if»"); }
  await page.click("[data-close]"); await page.waitForTimeout(150); await openTab(); await page.click(".cod-new"); await page.waitForTimeout(300); ok(!/Media con color/.test(await page.inputValue(".cod-ta")), "al cerrar sin guardar, lo escrito sigue ahí");
  await page.click('[data-ct="ej"]'); await shot("4-ejemplos"); await page.click('[data-ct="ay"]'); await shot("5-ayuda"); await page.click('[data-ct="code"]');
  const CODE = `indicator("Prueba <b>x</b>", "PRU", overlay = false)
n = input.int(14, "Velas", minval = 1)
plot(ta.ema(close, n), "ema")
plot(ta.rsi(close, n), "rsi")
[m, s, h] = ta.macd(close, 12, 26, 9)
plot(s, "sen")
plot(ta.cci(hlc3, 20), "cci")
[p, q, x] = ta.dmi(n, n)
plot(x, "adx")
plot(ta.sar(0.02, 0.02, 0.2), "sar")
[t, d] = ta.supertrend(3, 10)
plot(t, "st")
plot(ta.atr(n), "atr")
plot(ta.mfi(hlc3, n), "mfi")
plot(ta.hma(close, 9), "hma")
plot(ta.linreg(close, 25, 0), "lr")`;
  await type(CODE); await page.click("[data-csave]"); await page.waitForTimeout(700);
  ok(await page.evaluate(() => [...document.querySelectorAll(".gx-lgr .n")].some(z => /^PRU 14/.test(z.textContent))), "está en el gráfico con su nombre corto y su ajuste"); ok(docs.some(d => /^POST/.test(d) && /Prueba/.test(d)), "se guarda en la cuenta");
  const cmp = await page.evaluate(() => { const c = TkCode.list()[0], S = TkInd.SPECS["COD_" + c.id], B = TkPine.sample(600), cx = { tf: "5m", sym: "X", digits: 5 }, R = S.calc(B, Object.assign({}, TkInd.inputsOf(S, null)), cx), T = (id, i, p) => { const Z = TkInd.SPECS[id]; return Z.calc(B, Object.assign(TkInd.inputsOf(Z, null), i), cx)[p]; };
    const W = { ema: T("EMA", { len: 14 }, "ma"), rsi: T("RSI", {}, TkInd.SPECS.RSI.plots[0].id), sen: T("MACD", {}, TkInd.SPECS.MACD.plots.find(z => /se[ñn]al/i.test(z.t)).id), cci: T("CCI", {}, TkInd.SPECS.CCI.plots[0].id), adx: T("DMI", {}, "adx"), sar: T("SAR", {}, TkInd.SPECS.SAR.plots[0].id), atr: T("ATR", {}, TkInd.SPECS.ATR.plots[0].id), mfi: T("MFI", {}, TkInd.SPECS.MFI.plots[0].id), hma: T("HMA", {}, "ma"), lr: T("LSMA", {}, "ma") };
    const u = T("SUPERTREND", {}, "up"), d = T("SUPERTREND", {}, "dn"); W.st = u.map((v, i) => v != null ? v : d[i]); return Object.keys(W).map(k => { let m = 0, n = 0; for (let i = 100; i < 600; i++) { const a = R["p_" + k][i], b = W[k][i]; if (a == null || b == null) { if (a != b) m = 9; continue; } n++; m = Math.max(m, Math.abs(a - b)); } return [k, m, n]; }); });
  cmp.forEach(([k, m, n]) => ok(m < 1e-6 && n > 400, `${k}: igual que el de Tickora (diferencia ${m.toExponential(1)}, ${n} velas)`));
  await page.evaluate(() => { document.querySelector('[data-lgi="set"]').click(); }); await page.waitForTimeout(300); ok(await page.isVisible('[data-in="u_velas"]') && await page.isVisible("[data-code]"), "sus ajustes salen en la ventana de siempre, con «Ver código»"); ok(!(await page.$(".tvd-t b")), "el nombre se enseña como texto, no como página"); await page.fill('[data-in="u_velas"]', "21"); await page.dispatchEvent('[data-in="u_velas"]', "change"); await page.click("[data-ok]"); await page.waitForTimeout(300); ok(await page.evaluate(() => /PRU 21/.test(document.querySelector(".gx-lgr .n").textContent)), "cambiar un ajuste llega al gráfico");
  await page.evaluate(() => document.querySelector('[data-lgi="set"]').click()); await page.waitForTimeout(200); await page.click("[data-code]"); await page.waitForTimeout(300);
  /* los cinco ejemplos, de verdad en el gráfico */
  const N = await page.evaluate(() => TkCode.EX.length); for (let i = 0; i < N; i++) { const c = await page.evaluate(k => TkCode.EX[k][2], i); await type(c); ok(/Funciona/.test(await st()), "ejemplo " + (i + 1) + ": " + await st()); await page.click("[data-csave]"); await page.waitForTimeout(500); ok(await page.evaluate(() => document.querySelector(".gx-lgr .n").textContent.startsWith(TkCode.list()[0].t)), "y la leyenda dice su nombre"); await shot("6-ejemplo" + (i + 1)); await openTab(); if (i === N - 1) { ok(await page.evaluate(() => document.querySelector(".gxi-row .gxi-t").getBoundingClientRect().width > 100), "en la lista se lee su nombre"); await shot("7-lista"); } await page.click(".gxi-row [data-cod]"); await page.waitForTimeout(250); }
  const big = await page.evaluate(() => { const c = TkCode.list()[0], S = TkInd.SPECS["COD_" + c.id], B = TkPine.sample(10000), cx = { tf: "5m", sym: "Y", digits: 5 }, I = () => Object.assign({}, TkInd.inputsOf(S, null)); let t = performance.now(); S.calc(B, I(), cx); const a = performance.now() - t; const z = B.slice(); z[9999] = Object.assign({}, z[9999], { close: z[9999].close + .01, high: z[9999].high + 1 }); t = performance.now(); S.calc(z, I(), cx); return [a, performance.now() - t]; }); console.log("10.000 velas con cajas: " + big.map(v => v.toFixed(0) + " ms").join(", después "));
  await page.evaluate(() => { window.tkConfirm = async () => true; }); await page.click("[data-cdel]"); await page.waitForTimeout(500); ok(await page.evaluate(() => !document.querySelector(".gx-lgr") && !TkCode.list().length), "borrar lo quita del gráfico y de la lista"); ok(docs.some(d => /^DELETE/.test(d)), "y de la cuenta");
  ok(!errs.length, "sin errores " + errs.slice(0, 3).join(" | ")); console.log(fails ? "HAY FALLOS" : "TODO BIEN"); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
