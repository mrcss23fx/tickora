const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(4500);
  const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  await page.evaluate(([bw, bh]) => { const ch = TkChart.current.X.ch;
    const P = (x, y) => { const q = ch.convertFromPixel([{ x, y }], { paneId: "candle_pane" })[0]; return { timestamp: q.timestamp, value: q.value }; };
    const pos = [["t", "l"], ["t", "c"], ["t", "r"], ["m", "l"], ["m", "c"], ["m", "r"], ["b", "l"], ["b", "c"], ["b", "r"]];
    pos.forEach(([tv, th], i) => { const col = i % 3, row = Math.floor(i / 3); const x0 = bw * (0.05 + col * 0.3), y0 = bh * (0.12 + row * 0.26);
      ch.createOverlay({ name: "segment", groupId: "draw", points: [P(x0, y0 + 50), P(x0 + bw * 0.24, y0)], extendData: { text: `Texto ${tv}/${th}`, tv, th, color: "#7b93ff", width: 2 } }); });
    ch.createOverlay({ name: "horizontalStraightLine", groupId: "draw", points: [P(bw * .5, bh * .9)], extendData: { text: "Soporte del día", tv: "m", th: "r", color: "#e0a33a" } });
  }, [box.w, box.h]);
  await page.mouse.click(box.x + 20, box.y + box.h - 20); await page.waitForTimeout(500);
  await page.screenshot({ path: "ltext.png", clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).slice(0, 5));
  await browser.close();
})();
