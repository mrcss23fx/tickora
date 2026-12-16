// Ticks a rachas (como Dukascopy a veces): 3 s de ticks cada 3 s. La vela debe moverse sin parar y acabar cada racha antes de la siguiente.
const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(3000);
  const r = await page.evaluate(async () => {
    const out = [], T = Math.floor(Date.now() / 3e5) * 3e5, E = TkChart.sources.tickEngine("5m", b => out.push([performance.now(), b.close]), v => +(+v).toFixed(5));
    E.seed({ timestamp: T, open: 1, high: 1, low: 1, close: 1, volume: 0 }, T);
    const t0 = performance.now(); let p = 1, ms = T + 1;
    for (let k = 0; k < 4; k++) { const b = []; for (let j = 0; j < 30; j++) { ms += 100; p = +(p + 0.00001).toFixed(5); b.push([ms, p, 0.1]); } E.ticks(b); await new Promise(r => setTimeout(r, 3000)); }
    E.stop();
    const late = out.filter(o => o[0] - t0 > 3200); let gap = 0; for (let i = 1; i < late.length; i++) gap = Math.max(gap, late[i][0] - late[i - 1][0]);
    return { n: out.length, maxGap: Math.round(gap), last: out[out.length - 1][1], end: p };
  });
  console.log("pintados:", r.n, "· mayor parada tras la primera racha:", r.maxGap, "ms · acaba en el último precio:", r.last === r.end ? "sí" : "NO");
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|ERR_|503/.test(e)).slice(0, 5));
  await browser.close();
})();
