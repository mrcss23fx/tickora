const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(4500);
  const r = await page.evaluate(() => { const X = TkChart.current.X, ch = X.ch, L = ch.getDataList(), vr = ch.getVisibleRange();
    const i0 = vr.to - 60, i1 = vr.to - 20;
    let rid, e1, lid; try { lid = ch.createOverlay({ name: "segment", groupId: "draw", points: [{ timestamp: L[i0 - 30].timestamp, value: L[i0].low }, { timestamp: L[i1].timestamp, value: L[i1].high }], extendData: { color: "#4fbf8f", width: 4 } }); rid = ch.createOverlay({ name: "tkRect", groupId: "draw", points: [{ timestamp: L[i0].timestamp, value: L[i0].high }, { timestamp: L[i1].timestamp, value: L[i1].low }], extendData: { color: "#e0a33a" } }); } catch (e) { e1 = String(e); }
    return { vr, n: L.length, rid, lid, e1, list: ch.getOverlays({ groupId: "draw" }).map(o => o.name + ":" + !!o.__tkz) }; });
  console.log(JSON.stringify(r));
  console.log("errores:", errors.slice(0, 5));
  await browser.close();
})();
