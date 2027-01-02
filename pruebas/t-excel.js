// Excel: subir el informe de MetaTrader (.xlsx y .xls) y descargar las operaciones del backtesting, sin cargar nada de otras webs.
const { open } = require("./harness");
const { routeAll } = require("./mockcuentas");
const X = require("../lib/xlsx-0.20.3.js"), fs = require("fs"), os = require("os"), path = require("path");
let fail = false; const ok = (c, m, x) => { if (!c) fail = true; console.log(c ? "OK " : "NO ", m, c ? "" : "→ " + JSON.stringify(x)); };
/* informe de mentira con la forma del de MT5: cabecera y «Posiciones» */
const rows = [["Informe del historial"], ["Nombre:", "", "", "Demo"], ["Cuenta:", "", "", "1234567 (USD, Broker-Demo, demo, Hedge)"], ["Empresa:", "", "", "Broker de prueba"], ["Posiciones"],
  ["Fecha/Hora", "Posición", "Símbolo", "Tipo", "Volumen", "Precio", "S / L", "T / P", "Fecha/Hora", "Precio", "Comisión", "Swap", "Beneficio"]];
for (let i = 1; i <= 6; i++) rows.push([`2026.11.0${i} 10:00:00`, String(900 + i), "EURUSD", i % 2 ? "buy" : "sell", "0.50", "1.08000", "1.07900", "1.08200", `2026.11.0${i} 11:00:00`, "1.08100", "-1.00", "0.00", i % 2 ? "50.00" : "-50.00"]);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tk-xls-"));
const libro = ext => { const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(rows), "Informe"); const f = path.join(dir, "informe." + ext); fs.writeFileSync(f, X.write(wb, { type: "buffer", bookType: ext === "xls" ? "biff8" : "xlsx" })); return f; };
(async () => {
  const { browser, ctx, page, errors } = await open({ mobile: process.env.MOB === "1", hash: "#inicio", ls: { "tk-tipseen": 1, "tk-onb-done": 1 } });
  await routeAll(ctx); const csp = []; page.on("console", m => /Content Security Policy/.test(m.text()) && csp.push(m.text().slice(0, 160)));
  const ready = () => page.waitForFunction(() => window.TKAPP && TKAPP.S.loaded && window.TK_X10, null, { timeout: 15000 });
  for (const ext of ["xlsx", "xls"]) {
    await page.evaluate(() => { location.hash = "#inicio"; }); await page.reload(); await ready(); ok(!(await page.evaluate(() => !!window.XLSX)), ext + ": el lector no se carga hasta que hace falta");
    await page.evaluate(() => { TKAPP.S.onb = { step: "drop" }; location.hash = "#bienvenida"; }); await page.waitForSelector("[data-obfile]", { state: "attached", timeout: 8000 }); await page.setInputFiles("[data-obfile]", libro(ext));
    await page.waitForFunction(() => TKAPP.S.onb && (TKAPP.S.onb.P || TKAPP.S.onb.err), null, { timeout: 15000 }).catch(() => {});
    const r = await page.evaluate(() => { const o = TKAPP.S.onb || {}; return { n: o.P && o.P.pos.length, cta: o.P && o.P.info.number, p: o.P && o.P.pos[0].profit, err: o.err }; });
    ok(r.n === 6 && r.cta === "1234567" && r.p === 50, `informe .${ext}: lee las 6 operaciones y la cuenta`, r);
  }
  await page.evaluate(() => { location.hash = "#inicio"; }); await page.reload(); await ready(); await page.evaluate(() => window.tkUseAcct("p:bt", "#rendimiento")); await page.waitForSelector('[data-prper="all"]', { timeout: 8000, state: "attached" }); await page.evaluate(() => document.querySelector('[data-prper="all"]').click());
  await page.waitForSelector('[data-rpx="xlsx"],[data-rpx="xls"]', { timeout: 8000, state: "attached" });
  const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 15000 }), page.evaluate(() => document.querySelector('[data-rpx^="xls"]').click())]);
  const f = path.join(dir, "bajada.xlsx"); await dl.saveAs(f); const t = X.utils.sheet_to_json(X.read(fs.readFileSync(f)).Sheets.Operaciones, { header: 1 });
  ok(/^tickstride-backtesting-.*\.xlsx$/.test(dl.suggestedFilename()) && t.length > 1 && t[0][1] === "Entrada", "descarga el Excel del backtesting con sus operaciones", [dl.suggestedFilename(), t.length, t[0]]);
  ok(!csp.length, "el navegador no bloquea nada", csp);
  const er = errors.filter(e => !/favicon|ERR_|Failed to load|WebSocket|503/.test(e)); ok(!er.length, "sin errores", er.slice(0, 3));
  console.log(fail ? "HAY FALLOS" : "TODO BIEN"); await browser.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("Error", e.message.slice(0, 400)); console.log("HAY FALLOS"); process.exit(1); });
