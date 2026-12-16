const { open } = require("./harness"); const fs = require("fs");
(async () => {
  const { browser, page } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(4500);
  const d = await page.evaluate(() => { const X = TkChart.current.X, B = X.ch.getDataList().slice(0, -1).map(b => ({ o: b.open, h: b.high, l: b.low, c: b.close }));
    const M = TkInd.M, Bk = X.ch.getDataList().slice(0, -1), c = Bk.map(b => b.close), out = {};
    const S = TkInd.SPECS, I = id => TkInd.inputsOf(S[id], {});
    const last = (R, k) => R[k][R[k].length - 1];
    out.ema = last(S.EMA.calc(Bk, Object.assign(I("EMA"), { len: 20 })), "ma"); out.rsi = last(S.RSI.calc(Bk, I("RSI")), "rsi");
    const m = S.MACD.calc(Bk, I("MACD")); out.macd = last(m, "macd"); out.sig = last(m, "signal");
    out.atr = last(S.ATR.calc(Bk, I("ATR")), "a"); const bb = S.BOLL.calc(Bk, I("BOLL")); out.bbu = last(bb, "upper");
    const st = S.STOCH.calc(Bk, I("STOCH")); out.k = last(st, "k"); out.d = last(st, "d"); out.cci = last(S.CCI.calc(Bk, I("CCI")), "cci");
    const dm = S.DMI.calc(Bk, I("DMI")); out.adx = last(dm, "adx"); out.pdi = last(dm, "plus");
    return { B, out }; });
  fs.writeFileSync("indnum.json", JSON.stringify(d)); await browser.close();
})();
