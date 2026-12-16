// Tanda 1: segundos, ticks, rangos, marcos a medida, tipos nuevos (Kagi, punto y figura, velas de volumen, área HLC) y 16 gráficos.
const { open } = require("./harness");
const init = () => { window.TK_TICKS = { subs: [], subscribe(sym, fn) { const o = { sym, fn, off: false }; this.subs.push(o); return () => { o.off = true; }; } }; };
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", init, ls: { "tk-onb-done": 1, "tk-hint-boleto": 1, "tk-tf": "5m" } });
  await page.waitForSelector(".g3-bot", { timeout: 15000 }); await page.waitForTimeout(2500);
  const X = "TkChart.current.X";
  // menú de marcos
  await page.click('[data-menu="tf"]'); await page.waitForTimeout(200);
  console.log("grupos del menú:", await page.evaluate(() => [...document.querySelectorAll(".gx-tfg")].map(b => b.textContent.trim()).join(" · ")));
  console.log("marcos:", await page.evaluate(() => [...document.querySelectorAll(".gx-pop [data-pick] b")].map(b => b.textContent).join(" ")));
  await page.screenshot({ path: "t1-menu.png", clip: { x: 100, y: 30, width: 420, height: 860 } });
  // añadir uno a medida desde el menú: 2 días
  await page.fill(".gx-tfadd input", "2"); await page.selectOption(".gx-tfadd select", "d"); await page.click("[data-tfaddgo]"); await page.waitForTimeout(1500);
  let st = await page.evaluate(() => { const L = TkChart.current.X.ch.getDataList(); return { tf: TkChart.current.X.st.tf, n: L.length, gaps: L.slice(-8).map((b, i, a) => i ? Math.round((b.timestamp - a[i - 1].timestamp) / 864e5) : 0).slice(1), dows: L.slice(-6).map(b => new Date(b.timestamp).getUTCDay()) }; });
  console.log("2 días:", JSON.stringify(st));
  for (const tf of ["5s", "30s", "100T", "10R", "3M"]) {
    await page.evaluate(k => TkChart.current.X.setTf(k), tf); await page.waitForTimeout(1800);
    st = await page.evaluate(() => { const X = TkChart.current.X, L = X.ch.getDataList(); const d = L.slice(-6).map((b, i, a) => i ? b.timestamp - a[i - 1].timestamp : 0).slice(1); const inc = L.every((b, i) => !i || b.timestamp > L[i - 1].timestamp); const rngOk = L.slice(1, -1).every(b => /R$/.test(X.st.tf) ? Math.abs((b.high - b.low) - 0.0001) < 1e-9 : true); return { tf: X.st.tf, n: L.length, dif: d, crec: inc, rango: rngOk, src: document.querySelector(".gx-src").textContent, msg: (document.querySelector(".gx-msg") || {}).textContent }; });
    console.log(tf + ":", JSON.stringify(st));
  }
  // en vivo con ticks de 100T: llegan 250 ticks → se cierran velas y la actual sigue
  await page.evaluate(k => TkChart.current.X.setTf(k), "100T"); await page.waitForTimeout(1800);
  const live = await page.evaluate(async () => {
    const X = TkChart.current.X, L0 = X.ch.getDataList().slice(), last = L0[L0.length - 1], subs = TK_TICKS.subs.filter(s => !s.off && s.sym === X.st.sym);
    let t = Date.now() + 1000, p = last.close; const batch = []; for (let i = 0; i < 250; i++) { t += 30; p = +(p + (i % 7 - 3) * 0.00001).toFixed(5); batch.push([t, p, 0.1]); }
    subs.forEach(s => s.fn(batch)); await new Promise(r => setTimeout(r, 2500));
    const L = X.ch.getDataList(); return { subs: subs.length, antes: L0.length, despues: L.length, ultimo: L[L.length - 1].close === p };
  });
  console.log("100T en vivo:", JSON.stringify(live), live.despues >= live.antes + 2 && live.ultimo ? "bien" : "MAL");
  // futuros: sin segundos, ticks ni rangos
  await page.evaluate(() => TkChart.current.X.opts.onSymbol("ES1!")); await page.waitForTimeout(1500);
  await page.click('[data-menu="tf"]'); await page.waitForTimeout(200);
  console.log("futuros, marcos apagados:", await page.evaluate(() => [...document.querySelectorAll(".gx-pop [data-pick].off b")].map(b => b.textContent).join(" ")));
  await page.keyboard.press("Escape"); await page.evaluate(() => TkChart.current.X.closePop());
  await page.evaluate(() => TkChart.current.X.opts.onSymbol("EURUSD")); await page.waitForTimeout(800);
  // tipos nuevos
  await page.evaluate(k => TkChart.current.X.setTf(k), "5m"); await page.waitForTimeout(1500);
  for (const ty of ["kagi", "pnf", "vcandle", "hlc", "renko"]) {
    await page.click('[data-menu="type"]'); await page.waitForTimeout(150); await page.click(`.gx-pop [data-pick="${ty}"]`); await page.waitForTimeout(1200);
    const r = await page.evaluate(() => { const L = TkChart.current.X.ch.getDataList(); return { n: L.length, kg: L.filter(b => b._kg).length, pf: L.filter(b => b._pf).length, x: L.filter(b => b._pf && b._pf.x).length }; });
    await page.screenshot({ path: `t1-${ty}.png`, clip: { x: 50, y: 40, width: 1100, height: 600 } });
    console.log("tipo", ty + ":", JSON.stringify(r));
  }
  // Kagi en vivo: precio que sube mucho → la última línea crece o nace otra
  await page.click('[data-menu="type"]'); await page.waitForTimeout(150); await page.click('.gx-pop [data-pick="kagi"]'); await page.waitForTimeout(1200);
  const kl = await page.evaluate(async () => { const X = TkChart.current.X, L0 = X.ch.getDataList().slice(), b = X.st.xfBase[X.st.xfBase.length - 1], subs = TK_TICKS.subs.filter(s => !s.off && s.sym === X.st.sym);
    const T = b.timestamp + 1000; subs.forEach(s => s.fn([[T, +(b.close + 0.004).toFixed(5), 1], [T + 300, +(b.close + 0.006).toFixed(5), 1]])); await new Promise(r => setTimeout(r, 2500));
    const L = X.ch.getDataList(); return { antes: L0.length, despues: L.length, ultAntes: L0[L0.length - 1].close, ultAhora: L[L.length - 1].close }; });
  console.log("Kagi en vivo:", JSON.stringify(kl), kl.ultAhora > kl.ultAntes ? "bien" : "MAL");
  // ajustes: punto y figura con caja fija
  await page.click('[data-menu="type"]'); await page.waitForTimeout(150); await page.click('.gx-pop [data-pick="pnf"]'); await page.waitForTimeout(1000);
  await page.evaluate(() => TkChart.current.X.modalSettings()); await page.waitForTimeout(300);
  console.log("ajustes de punto y figura:", await page.evaluate(() => [...document.querySelectorAll(".gx-sbody .gx-srow .gx-sl")].slice(0, 6).map(x => x.textContent.trim()).join(" | ")));
  await page.selectOption('[data-cfg="pfMode"]', "fixed"); await page.waitForTimeout(300); await page.fill('[data-cfg="pfBox"]', "0.0005"); await page.dispatchEvent('[data-cfg="pfBox"]', "change"); await page.waitForTimeout(800);
  const pf = await page.evaluate(() => { const L = TkChart.current.X.ch.getDataList(); return L.slice(0, 5).map(b => b._pf && b._pf.box); });
  console.log("caja fija 0,0005:", JSON.stringify(pf));
  await page.click("[data-ok]"); await page.waitForTimeout(200);
  await page.click('[data-menu="type"]'); await page.waitForTimeout(150); await page.click('.gx-pop [data-pick="candle_solid"]'); await page.waitForTimeout(800);
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_|503/.test(e)).slice(0, 6));
  await browser.close();
})();
