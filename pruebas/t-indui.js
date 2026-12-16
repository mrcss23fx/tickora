// Ventana de indicadores nueva: tipos a la izquierda, lista, favoritos, añadir sin cerrar, buscar con teclado, móvil.
const { open } = require("./harness");
(async () => {
  for (const mobile of [false, true]) {
    const tag = mobile ? "m" : "pc";
    const { browser, page, errors } = await open({ mobile, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-hint-boleto": 1 } });
    await page.waitForTimeout(4000);
    await page.evaluate(() => TkChart.current.X.modalInd());
    await page.waitForTimeout(500);
    await page.screenshot({ path: `ind-${tag}-1.png` });
    const st = () => page.evaluate(() => ({ act: TkChart.current.X.activeInd().map(x => x.n), open: !document.querySelector(".gx-modal").hidden, msg: (document.querySelector(".gxi-msg") || {}).textContent, cur: (document.querySelector('.gxi-sb[aria-current="true"]') || {}).textContent, rows: document.querySelectorAll(".gxi-add").length, head: (document.querySelector(".gxi-lh") || {}).textContent }));
    console.log(tag, "al abrir:", JSON.stringify(await st()));
    await page.click('.gxi-sb[data-tab="Osciladores"]'); await page.waitForTimeout(200);
    console.log(tag, "Osciladores:", JSON.stringify(await st()));
    await page.click('.gxi-add[data-add="RSI"]'); await page.waitForTimeout(300);
    console.log(tag, "tras pulsar RSI:", JSON.stringify(await st()));
    await page.click('.gxi-add[data-add="RSI"]'); await page.waitForTimeout(300);
    console.log(tag, "RSI otra vez:", JSON.stringify(await st()), "marca:", await page.evaluate(() => (document.querySelector('.gxi-add[data-add="RSI"] .gxi-on') || {}).textContent));
    // estrella
    if (!mobile) await page.hover('.gxi-add[data-add="MACD"]');
    await page.click('.gxi-star[data-fav="MACD"]'); await page.waitForTimeout(200);
    await page.screenshot({ path: `ind-${tag}-2.png` });
    await page.click('.gxi-sb[data-tab="Favoritos"]'); await page.waitForTimeout(200);
    console.log(tag, "favoritos:", JSON.stringify(await st()));
    // buscar con teclado
    await page.fill('.gxi-search input', "boll"); await page.waitForTimeout(150);
    console.log(tag, "buscar «boll»:", JSON.stringify(await st()));
    await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter"); await page.waitForTimeout(300);
    console.log(tag, "Intro:", JSON.stringify(await st()));
    await page.fill('.gxi-search input', ""); await page.waitForTimeout(100);
    await page.click('.gxi-sb[data-tab="En el gráfico"]'); await page.waitForTimeout(200);
    await page.screenshot({ path: `ind-${tag}-3.png` });
    console.log(tag, "en el gráfico:", await page.evaluate(() => [...document.querySelectorAll(".gxi-mine .gxi-t b")].map(b => b.textContent).join(" | ")));
    await page.click('.gxi-mine [data-deli="0"]'); await page.waitForTimeout(300);
    console.log(tag, "quitar el primero:", JSON.stringify(await st()));
    await page.fill('.gxi-search input', "zzzz"); await page.waitForTimeout(150); await page.screenshot({ path: `ind-${tag}-4.png` });
    await page.click("[data-close]"); await page.waitForTimeout(200);
    // ajustes del gráfico: otra ventana sin la clase de indicadores
    await page.evaluate(() => TkChart.current.X.modalInd("Todos")); await page.waitForTimeout(200); await page.click("[data-close]");
    console.log(tag, "favoritos guardados:", await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem("tk-cfg") || "{}").indFav)), "· clase tras cerrar:", await page.evaluate(() => document.querySelector(".gx-dlg").className));
    console.log(tag, "errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_|503/.test(e)).slice(0, 5));
    await browser.close();
  }
})();
