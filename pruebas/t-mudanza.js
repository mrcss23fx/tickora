// El aviso de mudanza: apagado mientras no haya dirección nueva; en la antigua sale una vez al día y no estorba.
const { open } = require("./harness"), { routeAll } = require("./mockcuentas"), fs = require("fs"), path = require("path");
const res = [], ok = (c, m, x) => { res.push(!!c); console.log((c ? "OK  " : "NO  ") + m + (c || x == null ? "" : " → " + JSON.stringify(x))); };
const CFG = fs.readFileSync(path.join(__dirname, "..", "config.js"), "utf8");
async function nav(nueva, vieja, o) {
  const h = await open(Object.assign({ hash: "#inicio" }, o)); await routeAll(h.ctx);
  await h.ctx.route(/\/config\.js/, r => r.fulfill({ contentType: "text/javascript", body: CFG + `\nwindow.TK_WEB_NUEVA=${JSON.stringify(nueva)};window.TK_WEB_VIEJA=${JSON.stringify(vieja)};` }));
  h.go = async () => { await h.page.reload(); await h.page.waitForFunction(() => window.TKAPP && TKAPP.S.loaded, null, { timeout: 15000 }); await h.page.waitForTimeout(11500); }; h.n = () => h.page.locator(".tk-mud").count(); return h;
}
(async () => {
  ok(/^window\.TK_WEB_NUEVA = "(https:\/\/[a-z0-9.-]+\/)?";$/m.test(CFG), "la dirección de config.js está vacía o bien escrita");
  const [a, b, c] = await Promise.all([nav("", "localhost"), nav("https://nueva.example/", "otra.example"), nav("https://nueva.example/", "localhost", { mobile: true })]);
  await Promise.all([a.go(), b.go(), c.go()]);
  ok(await a.n() === 0, "sin dirección nueva no sale"); ok(await b.n() === 0, "en la dirección nueva no sale"); ok(await c.n() === 1, "en la antigua sale");
  const r = await c.page.evaluate(() => { const e = document.querySelector(".tk-mud"), q = e.getBoundingClientRect(); return { x: q.left, r: q.right, w: innerWidth, href: e.querySelector("a").href, h: location.hash }; });
  ok(r.x >= 0 && r.r <= r.w, "cabe en el móvil", r); ok(r.href === "https://nueva.example/" + r.h, "lleva a la misma página", r.href);
  if (process.env.FOTO) await c.page.screenshot({ path: path.join(__dirname, "mudanza-m.png") });
  await c.page.click(".tk-mud button"); ok(await c.n() === 0, "se cierra"); await c.go(); ok(await c.n() === 0, "y no vuelve a salir ese día");
  for (const x of [a, b, c]) await x.browser.close(); console.log(res.every(Boolean) ? "TODO BIEN" : "HAY FALLOS");
})().catch(e => { console.log("Error " + e.message.slice(0, 300) + "\nHAY FALLOS"); process.exit(1); });
