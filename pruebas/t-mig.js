const { open } = require("./harness.js");
(async () => {
  for (const [lbl, ls] of [["aurora guardado", { "tk-bg": JSON.stringify({ d: "niebla", n: "aurora" }) }], ["negro guardado", { "tk-bg": JSON.stringify({ n: "negro" }) }], ["nada", {}]]) {
    const { page, browser } = await open({ mobile: false, ls });
    await page.waitForTimeout(1500);
    const r = await page.evaluate(() => ({ bgn: document.documentElement.dataset.bgn, tkbg: localStorage.getItem("tk-bg"), flag: localStorage.getItem("tk-bg5"), info: window.tkBgInfo && tkBgInfo() }));
    console.log(lbl, JSON.stringify(r));
    // después de la migración, elegir Negro a mano debe quedarse
    if (lbl === "aurora guardado") {
      await page.evaluate(() => { localStorage.setItem("tk-bg", JSON.stringify({ d: "niebla", n: "negro" })); });
      await page.reload(); await page.waitForTimeout(1200);
      console.log("  tras elegir Negro y recargar:", await page.evaluate(() => document.documentElement.dataset.bgn));
    }
    const errs = []; page.on("pageerror", e => errs.push(e.message));
    await browser.close();
  }
})();
