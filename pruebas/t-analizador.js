// Analizador de mercados: tabla, grupos de columnas, filtros, columnas propias, listas, CSV, estrella, abrir en el gráfico, análisis listos y móvil.
const { open } = require("./harness");
const fs = require("fs");
const SUPA = "https://xsvezicjksfrklwjskfv.supabase.co";
const H = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 100003, 7);
function valOf(sym, a) {
  const h = H(sym);
  if (!a) return null;
  if (a.k === "num") return a.v;
  if (a.k === "price") return a.f === "volume" ? 1000 + h % 5000 : 1 + (h % 900) / 10;
  if (a.k === "fld") return ((h % 400) - 200) / 37;
  if (a.k === "ind") return a.n === "RSI" ? h % 50 : a.n === "EMA" ? 1 + (h % 900) / 10 - (a.i && a.i.len === 50 ? 0.5 : 1) : (h % 1000) / 10;
  return null;
}
const SCANS = [];
let fail = 0;
async function route(ctx) {
  await ctx.route(SUPA + "/functions/v1/analizador", async r => {
    const b = JSON.parse(r.request().postData() || "{}"), q = b.scan || {};
    SCANS.push(q);
    if (fail > 0) { fail--; return r.fulfill({ status: 400, json: { error: "faltan los mercados" } }); }
    const res = (q.syms || []).map(s => {
      if (s === "XAGUSD") return { s, e: "Sin datos" };
      const v = (q.cols || []).map(c => c.pat ? (H(s) % 2 ? ["bf", "f", 0] : null) : valOf(s, c.a));
      const f = (q.filt || []).map(c => { if (c.op === "pat") return H(s) % 2 === 1; const A = valOf(s, c.a), B = valOf(s, c.b); return c.op === "below" ? A < B : c.op === "above" ? A > B : true; });
      return { s, ok: !f.length || (q.logic === "any" ? f.some(Boolean) : f.every(Boolean)), v, f, src: "Dukascopy", t: Date.now() - 6e4, d: /JPY/.test(s) ? 3 : /^(XAU|NAS|US)/.test(s) ? 2 : 5 };
    });
    await new Promise(z => setTimeout(z, 80));
    r.fulfill({ json: { res, left: [], ms: 80 } });
  });
}
const ok = (n, c, x) => { console.log((c ? "OK  " : "MAL ") + n + (c || x === undefined ? "" : " → " + JSON.stringify(x).slice(0, 300))); if (!c) process.exitCode = 1; };
(async () => {
  const WL = ["EURUSD", "GBPUSD", "XAUUSD", "NAS100", "BTCUSDT", "XAGUSD"];
  const { browser, ctx, page, errors } = await open({ hash: "#inicio", ls: { "tk-watch": { open: false, list: WL } } });
  await route(ctx);
  await page.waitForTimeout(1200);
  await page.evaluate(() => { location.hash = "#analizador"; });
  await page.waitForSelector(".az-t tbody tr", { timeout: 15000 });
  await page.waitForTimeout(400);
  let n = await page.$$eval(".az-t tbody tr", t => t.length);
  ok("6 de la lista: 5 filas y 1 sin datos", n === 5, n);
  ok("estado «5 mercados · 1 sin datos»", /5\s*mercados.*1 sin datos/.test(await page.textContent(".az-st")), await page.textContent(".az-st"));
  ok("petición: marco 1d, 8 columnas de Resumen", SCANS[0] && SCANS[0].tf === "1d" && SCANS[0].cols.length === 8, SCANS[0]);
  ok("petición: la lista de seguimiento", SCANS[0] && JSON.stringify(SCANS[0].syms) === JSON.stringify(WL), SCANS[0] && SCANS[0].syms);
  const heads = await page.$$eval(".az-t thead th", t => t.map(x => x.textContent.trim()));
  ok("cabeceras de Resumen", heads.join("|") === "Mercado|Precio|Cambio %|Cambio|Máximo|Mínimo|Volumen|Vol. relativo|Volatilidad %", heads);
  // ordenar: por defecto Cambio % de mayor a menor
  const chg = async () => page.$$eval(".az-t tbody tr", t => t.map(r => r.children[2].textContent));
  const toN = s => +s.replace(/[^\d,−+-]/g, "").replace("−", "-").replace(",", ".");
  let c1 = (await chg()).map(toN); ok("orden por Cambio % (de mayor a menor)", c1.every((v, i) => !i || c1[i - 1] >= v), c1);
  await page.click('.az-t th [data-sort="1"]'); await page.waitForTimeout(150);
  let c2 = (await chg()).map(toN); ok("otra vez: de menor a mayor", c2.every((v, i) => !i || c2[i - 1] <= v), c2);
  ok("aria-sort en la cabecera", (await page.getAttribute(".az-t th:nth-child(3)", "aria-sort")) === "ascending");
  // grupos de columnas
  const before = SCANS.length;
  await page.click('[data-set="osc"]'); await page.waitForSelector('.az-t thead th:has-text("RSI (14)")', { timeout: 8000 });
  ok("Osciladores: nueva petición con RSI", SCANS.length > before && SCANS[SCANS.length - 1].cols.some(c => c.a && c.a.n === "RSI"), SCANS[SCANS.length - 1]);
  const oh = await page.$$eval(".az-t thead th", t => t.map(x => x.textContent.trim()));
  ok("cabeceras de Osciladores", oh.includes("Stoch (14, 3, 3) · %K") && oh.includes("MACD (12, 26, 9)") && oh.includes("MACD (12, 26, 9) · Señal"), oh);
  // filtro RSI < 30
  await page.click("#azFAdd"); await page.waitForSelector(".az-dlg");
  const pv = await page.textContent(".az-prev"); ok("filtro nuevo: RSI (14) < 30", pv.trim() === "RSI (14) < 30", pv);
  await page.click(".az-dlg [data-ok]"); await page.waitForTimeout(700);
  const last = SCANS[SCANS.length - 1];
  ok("petición con el filtro", last.filt && last.filt[0].op === "below" && last.filt[0].a.n === "RSI" && last.filt[0].b.v === 30, last.filt);
  const want = WL.filter(s => s !== "XAGUSD" && H(s) % 50 < 30).length;
  n = await page.$$eval(".az-t tbody tr", t => t.length).catch(() => 0);
  ok("solo los que cumplen (" + want + ")", n === want, n);
  ok("estado «de 5 mercados cumplen»", /de 5 mercados cumplen el filtro/.test(await page.textContent(".az-st")), await page.textContent(".az-st"));
  ok("pastilla del filtro", (await page.textContent(".az-pill")).includes("RSI (14) < 30"));
  // cambiar el filtro: Precio cruza al alza EMA (200)
  await page.click(".az-pt"); await page.waitForSelector(".az-dlg");
  await page.selectOption('.az-dlg [data-fa="k"]', "price:close");
  await page.selectOption(".az-dlg [data-op]", "up");
  await page.selectOption('.az-dlg [data-fb="k"]', "ind:EMA");
  await page.waitForTimeout(100);
  await page.fill('.az-dlg [data-fb-in="len"]', "200"); await page.dispatchEvent('.az-dlg [data-fb-in="len"]', "input");
  ok("vista previa del filtro", (await page.textContent(".az-prev")).trim() === "Precio cruza al alza EMA (200)", await page.textContent(".az-prev"));
  await page.click(".az-dlg [data-ok]"); await page.waitForTimeout(600);
  const l2 = SCANS[SCANS.length - 1].filt[0];
  ok("filtro cambiado en la petición", l2.op === "up" && l2.a.k === "price" && l2.b.n === "EMA" && l2.b.i.len === 200, l2);
  // quitar el filtro
  await page.click(".az-px"); await page.waitForTimeout(600);
  ok("sin filtros", !(await page.$(".az-pill")) && (await page.$$eval(".az-t tbody tr", t => t.length)) === 5);
  // columnas propias: añadir EMA 50
  await page.click("#azCols"); await page.waitForSelector(".az-dlg .az-cl");
  const nc = await page.$$eval(".az-ci", t => t.length);
  await page.click(".az-dlg [data-add]"); await page.waitForSelector('.az-dlg [data-cp="k"]');
  ok("columna nueva: EMA de partida", (await page.$eval('.az-dlg [data-cp="k"]', s => s.value)) === "ind:EMA");
  await page.fill('.az-dlg [data-cp-in="len"]', "21");
  await page.selectOption('.az-dlg [data-cp="tf"]', "4h");
  await page.click(".az-dlg [data-keep]"); await page.waitForSelector(".az-dlg .az-cl");
  ok("una columna más en la lista", (await page.$$eval(".az-ci", t => t.length)) === nc + 1);
  ok("nombre con su marco", (await page.$$eval(".az-ci .az-cn", t => t.map(x => x.textContent))).includes("EMA (21) · 4 h"), await page.$$eval(".az-ci .az-cn", t => t.map(x => x.textContent)));
  await page.click(".az-dlg [data-rm='0']");
  await page.click(".az-dlg [data-ok]"); await page.waitForTimeout(700);
  ok("pasa a «Mis columnas»", (await page.getAttribute('[data-set="mine"]', "aria-selected")) === "true");
  const lc = SCANS[SCANS.length - 1].cols;
  ok("petición con EMA 21 en 4 h", lc.some(c => c.a && c.a.n === "EMA" && c.a.i.len === 21 && c.tf === "4h"), lc.slice(-1));
  ok("sin el precio (quitado)", !lc.some(c => c.a && c.a.k === "price" && c.a.f === "close"), lc.map(c => c.a && (c.a.n || c.a.f)));
  // otra lista: divisas principales
  await page.selectOption("#azSrc", "fxm"); await page.waitForTimeout(800);
  const s3 = SCANS[SCANS.length - 1].syms;
  ok("divisas principales: 7", s3.length === 7 && s3.includes("EURUSD") && s3.includes("NZDUSD"), s3);
  ok("contador en la lista", /Divisas principales \(7\)/.test(await page.$eval("#azSrc", s => s.selectedOptions[0].textContent)));
  // marco
  await page.selectOption("#azTf", "15m"); await page.waitForTimeout(700);
  ok("marco 15m en la petición", SCANS[SCANS.length - 1].tf === "15m");
  // CSV
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#azCsv")]);
  const csv = fs.readFileSync(await dl.path(), "utf8");
  ok("CSV: cabecera y separador ;", /^﻿Mercado;Nombre;/.test(csv) && csv.split("\r\n").length === 8, csv.slice(0, 120));
  ok("CSV: decimales con coma", /;\d+,\d+/.test(csv));
  // estrella: añadir a la lista
  await page.click('.az-t tr[data-sym="USDJPY"] [data-star]'); await page.waitForTimeout(200);
  const wl = await page.evaluate(() => JSON.parse(localStorage.getItem("tk-watch")).list);
  ok("estrella: USDJPY en tu lista", wl.includes("USDJPY"), wl);
  ok("estrella marcada", (await page.getAttribute('.az-t tr[data-sym="USDJPY"] [data-star]', "aria-pressed")) === "true");
  // análisis listos
  await page.click("#azMine"); await page.waitForSelector(".az-menu");
  await page.click('.az-menu [data-pre="2"]'); await page.waitForTimeout(900);
  ok("análisis listo: nombre", (await page.textContent("#azMine")).includes("Sobreventa"), await page.textContent("#azMine"));
  ok("análisis listo: con su filtro", (await page.textContent(".az-pill")).includes("RSI (14) < 30"));
  ok("análisis listo: con la lista y el marco de antes", SCANS[SCANS.length - 1].tf === "15m" && SCANS[SCANS.length - 1].syms.length === 7, SCANS[SCANS.length - 1]);
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem("tk-scan")));
  ok("guardado: 2 análisis", st.list.length === 2 && st.cur === st.list[1].id, st.list.map(x => x.name));
  // volver al primero
  await page.click("#azMine"); await page.click(`.az-menu [data-use="${st.list[0].id}"]`); await page.waitForTimeout(700);
  ok("vuelve al primero (Mis columnas, 15m)", (await page.getAttribute('[data-set="mine"]', "aria-selected")) === "true" && SCANS[SCANS.length - 1].tf === "15m");
  // error del servidor
  fail = 1; await page.click("#azRun"); await page.waitForSelector(".az-err", { timeout: 5000 });
  ok("error: se ve el motivo", (await page.textContent(".az-err")).includes("faltan los mercados"));
  await page.click(".az-err [data-retry]"); await page.waitForTimeout(700);
  ok("reintentar", !(await page.$(".az-err")) && (await page.$$eval(".az-t tbody tr", t => t.length)) > 0);
  // abrir en el gráfico
  await page.click('.az-t tr[data-sym="GBPUSD"] td:nth-child(2)'); await page.waitForTimeout(1500);
  ok("abre el gráfico", (await page.evaluate(() => location.hash)) === "#analizar");
  ok("con GBPUSD", (await page.evaluate(() => JSON.parse(localStorage.getItem("tk-ansym")))) === "GBPUSD");
  // el botón del gráfico lleva al analizador
  await page.waitForSelector('.rail button[aria-label="Analizador de mercados"]', { timeout: 10000 });
  await page.click('.rail button[aria-label="Analizador de mercados"]'); await page.waitForSelector(".az-t tbody tr", { timeout: 10000 });
  ok("botón de la barra del gráfico", (await page.evaluate(() => location.hash)) === "#analizador");
  ok("sin errores", !errors.filter(e => !/favicon|Failed to load resource|WebSocket|ERR_TUNNEL/.test(e)).length, errors);
  await page.screenshot({ path: "/tmp/az-desk.png" });
  await browser.close();

  // móvil
  const m = await open({ mobile: true, hash: "#inicio", ls: { "tk-watch": { open: false, list: WL } } });
  await route(m.ctx); await m.page.waitForTimeout(1000);
  await m.page.evaluate(() => { location.hash = "#analizador"; });
  await m.page.waitForSelector(".az-t tbody tr", { timeout: 15000 }); await m.page.waitForTimeout(300);
  const ov = await m.page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: innerWidth, tw: document.querySelector(".az-wrap").scrollWidth, cw: document.querySelector(".az-wrap").clientWidth }));
  ok("móvil: la página no se sale de lado", ov.sw <= ov.w + 1, ov);
  ok("móvil: la tabla se desplaza dentro", ov.tw > ov.cw, ov);
  await m.page.screenshot({ path: "/tmp/az-mob.png", fullPage: false });
  await m.page.click("#azFAdd"); await m.page.waitForSelector(".az-dlg"); await m.page.waitForTimeout(200);
  await m.page.screenshot({ path: "/tmp/az-mob-f.png" });
  const dw = await m.page.$eval(".az-dlg", d => d.getBoundingClientRect().width);
  ok("móvil: la ventana del filtro cabe", dw <= 390, dw);
  ok("móvil: sin errores", !m.errors.filter(e => !/favicon|Failed to load resource|WebSocket|ERR_TUNNEL/.test(e)).length, m.errors);
  await m.browser.close();
})().catch(e => { console.error(e); process.exitCode = 1; process.exit(1); });
