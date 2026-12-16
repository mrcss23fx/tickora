const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-tf": "5m" } });
  await page.waitForSelector(".gx-top", { timeout: 20000 }); await page.waitForTimeout(2500);
  const r = await page.evaluate(() => {
    const X = TkChart.current.X, ch = X.ch, L = ch.getDataList(), n = L.length, P = (i, f) => ({ timestamp: L[n - i].timestamp, value: L[n - i].close * (f || 1) });
    const add = (name, pts, ed) => { try { return !!ch.createOverlay({ name, groupId: "draw", points: pts, extendData: Object.assign({ color: "#5b7cfa" }, ed || {}) }); } catch (e) { return "ERR " + e.message; } };
    return {
      spiral: add("tkFibSpiral", [P(60, 1), P(50, 1.002)]),
      gann: add("tkGannSquare", [P(120, .998), P(95, 1.004)]),
      sector: add("tkSector", [P(40, .997), P(30, .997), P(36, 1.002)]),
      bars: add("tkBarPattern", [P(90), P(75), P(10, 1.001)]),
      ghost: add("tkGhost", [P(2), { timestamp: L[n - 1].timestamp + 10 * 3e5, value: L[n - 1].close * 1.003 }, { timestamp: L[n - 1].timestamp + 25 * 3e5, value: L[n - 1].close * .999 }]),
      vpf: add("tkVPFixed", [P(140), P(100)]),
      vpa: add("tkVPAnchor", [P(70)]),
      pin: add("tkPin", [P(20, 1.003)], { text: "Revisar aquí" }),
      table: add("tkTable", [P(150, 1.006)], { text: "Mercado,Entrada,Stop;EURUSD,1.0950,1.0920" }),
      img: add("tkImage", [P(30, 1.006), P(15, 1.004)], { img: "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"><rect width="80" height="40" fill="#5b7cfa"/><text x="10" y="26" fill="white">img</text></svg>') })
    };
  });
  console.log(JSON.stringify(r));
  await page.waitForTimeout(800);
  await page.screenshot({ path: "tools.png" });
  // demostración y medir
  await page.evaluate(() => { const X = TkChart.current.X; }); 
  await page.click('[data-act="ruler"]'); console.log("medir:", await page.evaluate(() => TkChart.current.X.st.tool));
  await page.keyboard.press("Escape");
  // menú con nombres nuevos
  await page.click('[data-more="fib"]'); await page.waitForTimeout(300);
  console.log("menú fib:", await page.$eval(".gx-pop", e => e.innerText.replace(/\s+/g, " ").slice(0, 400)));
  await page.screenshot({ path: "tools-menu.png" });
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 5));
  await browser.close();
})();
