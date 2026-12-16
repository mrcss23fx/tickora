const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(4500);
  const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const info = await page.evaluate(() => {
    const X = TkChart.current.X, ch = X.ch, L = ch.getDataList(), vr = ch.getVisibleRange();
    const atr = L.slice(-200).reduce((a, b) => a + (b.high - b.low), 0) / 200;
    const sim = (i, buy, k) => { const e = L[i].close, s = buy ? e - 1.5 * atr : e + 1.5 * atr, t = buy ? e + 3 * atr : e - 3 * atr, end = Math.min(L.length - 1, i + k); let st = "open";
      for (let j = i + 1; j <= end; j++) { const b = L[j]; if (buy ? b.low <= s : b.high >= s) { st = "sl"; break; } if (buy ? b.high >= t : b.low <= t) { st = "tp"; break; } } return { e, s, t, st }; };
    const mk = (i, buy, k, extra) => { const q = sim(i, buy, k); const pts = [{ timestamp: L[i].timestamp, value: q.e }, { timestamp: L[i].timestamp, value: q.s }, { timestamp: L[i].timestamp, value: q.t }, { timestamp: L[Math.min(L.length - 1, i + k)].timestamp + (i + k >= L.length ? (i + k - L.length + 1) * 3e5 : 0), value: q.e }];
      Object.assign(pts[0], extra && extra.e != null ? { value: extra.e } : {});
      return ch.createOverlay({ name: "tkPos", groupId: "draw", points: pts, extendData: Object.assign({ side: buy ? "buy" : "sell" }, extra && extra.ed || {}) }); };
    const out = {}; const from = vr.from + 5;
    // una que gane (larga), una que pierda (corta) y una abierta en la vela de ahora
    for (let i = from; i < L.length - 60 && !(out.tp && out.sl); i += 3) { const a = sim(i, true, 25); if (a.st === "tp" && !out.tp && i < from + 60) out.tp = i; const b = sim(i, false, 25); if (b.st === "sl" && !out.sl && i > from + 60) out.sl = i; }
    const ids = {};
    if (out.tp != null) ids.tp = mk(out.tp, true, 25);
    if (out.sl != null) ids.sl = mk(out.sl, false, 25);
    ids.live = mk(L.length - 1, true, 15);
    ids.pend = mk(L.length - 40, true, 30, { e: L[L.length - 40].high + 6 * atr });
    return { out, ids, n: L.length, vr };
  });
  console.log(JSON.stringify(info.out), "ids", Object.keys(info.ids).join(","));
  await page.mouse.click(box.x + 40, box.y + box.h - 40); await page.waitForTimeout(500);
  const states = async () => page.evaluate(ids => { const X = TkChart.current.X, f = TkChart.U.D.posShade; const r = {}; for (const k in ids) { const o = X.ch.getOverlays({ id: ids[k] })[0]; const g = f(o, X.ch); r[k] = g ? g.state + (g.r != null ? " " + g.r.toFixed(2) + "R" : "") : null; } return r; }, info.ids);
  console.log("estados:", JSON.stringify(await states()));
  await page.screenshot({ path: "pos3-front.png", clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
  // detrás de las velas
  await page.evaluate(ids => { const X = TkChart.current.X; Object.values(ids).forEach(id => { const o = X.ch.getOverlays({ id })[0]; X.ch.overrideOverlay({ id, extendData: Object.assign({}, o.extendData, { shadeZ: "back" }) }); }); }, info.ids);
  await page.waitForTimeout(500);
  await page.screenshot({ path: "pos3-back.png", clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
  // la ventana: la opción nueva
  await page.evaluate(id => TkChart.current.X.HK.drawSettings(id, "st"), info.ids.tp || info.ids.live); await page.waitForTimeout(300);
  console.log("select:", await page.$eval('.tvd [data-k="shadeZ"]', s => s.value));
  await page.selectOption('.tvd [data-k="shadeZ"]', "front"); await page.waitForTimeout(200);
  await page.click(".tvd [data-tvok]"); await page.waitForTimeout(300);
  console.log("tras elegir delante:", await page.evaluate(id => TkChart.current.X.ch.getOverlays({ id })[0].extendData.shadeZ, info.ids.tp || info.ids.live));
  // borrar una posición «detrás»: la capa de abajo debe limpiarse
  await page.evaluate(id => TkChart.current.X.ch.removeOverlay({ id }), info.ids.sl); await page.waitForTimeout(300);
  await page.screenshot({ path: "pos3-del.png", clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).slice(0, 5));
  await browser.close();
})();
