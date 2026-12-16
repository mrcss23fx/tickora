const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-ind2": [{ n: "MACD", p: [], c: null }, { n: "RSI", p: [], c: null }] } });
  await page.waitForTimeout(4500);
  await page.evaluate(() => TkChart.current.X.HK.indDialog(0)); await page.waitForTimeout(300);
  await page.click('.tvd [data-tab="st"]'); await page.waitForTimeout(200);
  await page.screenshot({ path: "ind2-st.png", clip: { x: 380, y: 60, width: 680, height: 820 } });
  // cambiar el color de la señal y su grosor, el tipo del MACD a escalón, y el valor de la línea cero
  await page.click('.tvd [data-pcw="signal"]'); await page.waitForTimeout(150);
  await page.click('.tvd-pop [data-c]:nth-child(25)'); await page.click('.tvd-pop [data-w="3"]'); await page.waitForTimeout(150);
  await page.click('.tvd [data-ptb="macd"]'); await page.waitForTimeout(150); await page.click('.tvd-pop [data-ty="step"]'); await page.waitForTimeout(150); /* tipo de trazo: botón como TradingView */
  await page.click('.tvd [data-tab="in"]'); await page.fill('.tvd [data-in="fast"]', "8"); await page.dispatchEvent('.tvd [data-in="fast"]', "change"); await page.waitForTimeout(200);
  await page.click(".tvd [data-ok]"); await page.waitForTimeout(400);
  const x = await page.evaluate(() => TkChart.current.X.activeInd()[0]); console.log("guardado:", JSON.stringify({ i: x.i, s: x.s }));
  console.log("leyenda:", await page.evaluate(() => document.querySelector(".gx-lgr .n").textContent));
  // cancelar deshace
  await page.evaluate(() => TkChart.current.X.HK.indDialog(1)); await page.waitForTimeout(250);
  await page.fill('.tvd [data-in="len"]', "30"); await page.dispatchEvent('.tvd [data-in="len"]', "change"); await page.waitForTimeout(150);
  await page.click(".tvd [data-x].tvd-cn"); await page.waitForTimeout(300);
  console.log("tras cancelar:", JSON.stringify(await page.evaluate(() => TkChart.current.X.activeInd()[1].i)));
  // dos RSI a la vez desde el selector
  await page.evaluate(() => TkChart.current.X.modalInd("Todos")); await page.waitForTimeout(200);
  await page.click('[data-add="RSI"]'); await page.waitForTimeout(300);
  console.log("RSI en el gráfico:", await page.evaluate(() => TkChart.current.X.activeInd().filter(x => x.n === "RSI").length), "· botón:", await page.evaluate(() => (document.querySelector('[data-add="RSI"]') || {}).textContent));
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).slice(0, 8));
  await browser.close();
})();
