// Colores del gráfico según su fondo real: tema oscuro con fondo claro (como lo tiene Marcos) y al revés.
const { open } = require("./harness");
const log = (...a) => console.log(...a);
const look = page => page.evaluate(() => {
  const U = TkChart.U, cv = document.querySelector(".gx-canvas"), lg = document.querySelector(".gx-lg"), X = TkChart.current.X;
  const ax = X.ch.getStyles().yAxis.tickText.color, cr = X.ch.getStyles().crosshair.horizontal.text;
  const up = lg.querySelector(".up");
  return { theme: document.documentElement.dataset.theme, cbg: cv.dataset.cbg || "(igual que el tema)", CDARK: U.CDARK, leyenda: getComputedStyle(lg).color, fuente: lg.querySelector(".src") ? getComputedStyle(lg.querySelector(".src")).color : null, sube: up ? getComputedStyle(up).color : null, escala: ax, cruz: cr.color + " sobre " + cr.backgroundColor, logo: lg.querySelector(".gx-lglogo") ? getComputedStyle(lg.querySelector(".gx-lglogo")).color : null };
});
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "bt-tema2": "dark", "tk-cfg": { bg: "#d6d6d6", bgMode: "solid", up: "#00fdff", down: "#000000" } } });
  await page.waitForSelector(".g3-bot", { timeout: 15000 }); await page.waitForTimeout(3500);
  log("oscuro + fondo claro:", JSON.stringify(await look(page)));
  await page.screenshot({ path: "g5-oscuro-fondo-claro.png" });
  // cambiar el fondo a oscuro desde Ajustes › Fondo y cuadrícula: los indicadores se rehacen y la leyenda vuelve a los colores del tema
  const nInd = () => page.evaluate(() => TkChart.current.X.ch.getIndicators().length);
  log("indicadores antes:", await nInd());
  await page.evaluate(() => document.querySelector('[data-act="settings"]').click()); await page.waitForTimeout(300);
  await page.click('[data-stab="fondo"]'); await page.waitForTimeout(150);
  await page.evaluate(() => { const i = document.querySelector('.gx-dlg [data-cfg="bg"]'); i.value = "#101318"; i.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForTimeout(400);
  log("oscuro + fondo oscuro:", JSON.stringify(await look(page)), "· indicadores:", await nInd());
  await page.click("[data-cancel]"); await page.waitForTimeout(300);
  log("tras Cancelar:", JSON.stringify(await look(page)));
  const all = [...errors];
  await browser.close();
  for (const [name, ls] of [["claro + fondo oscuro", { "bt-tema2": "light", "tk-cfg": { bg: "#0f1115", bgMode: "solid" } }], ["claro sin fondo propio", { "bt-tema2": "light", "tk-cfg": {} }], ["oscuro con degradado claro", { "bt-tema2": "dark", "tk-cfg": { bg: "#ffffff", bg2: "#dfe3ea", bgMode: "grad" } }]]) {
    const o = await open({ mobile: false, hash: "#analizar", ls });
    await o.page.waitForSelector(".g3-bot", { timeout: 15000 }); await o.page.waitForTimeout(3000);
    log(name + ":", JSON.stringify(await look(o.page)));
    if (name === "claro + fondo oscuro") await o.page.screenshot({ path: "g5-claro-fondo-oscuro.png" });
    all.push(...o.errors); await o.browser.close();
  }
  log("errores:", all.filter(e => !/TUNNEL|WebSocket|ERR_|503/.test(e)).slice(0, 8));
})();
