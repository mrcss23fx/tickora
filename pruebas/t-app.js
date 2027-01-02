// Tickora como aplicación: tarjeta de Ajustes (Android, iPhone, Safari de Mac, ya instalada), invitación única en el móvil,
// que el navegador la acepta como instalable y la pantalla sin conexión. Con SHOT=carpeta guarda capturas.
const { open, setRest } = require("./harness");
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
let bad = 0; const ok = (c, t) => { console.log((c ? "OK  " : "NO  ") + t); if (!c) bad++; };
const SHOT = process.env.SHOT, shot = (p, n) => SHOT ? p.screenshot({ path: `${SHOT}/${n}.jpg`, type: "jpeg", quality: 80 }) : null;
const ua = (s, x = "") => `Object.defineProperty(navigator,"userAgent",{get:()=>${JSON.stringify(s)}});${x}`;
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const ANDROID = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";
const PROMPT = `setTimeout(()=>{const e=new Event("beforeinstallprompt");e.prompt=async()=>{window.__prompted=1};e.userChoice=Promise.resolve({outcome:"accepted"});dispatchEvent(e)},2500);`;
const own = errs => errs.filter(x => !/^console:/.test(x));
setRest({ "/rest/v1/trades": [{ id: "t1", user_id: "u", symbol: "EURUSD", side: "buy", status: "closed", open_time: "2026-12-22T09:00:00Z", close_time: "2026-12-22T10:00:00Z", r: 1, net: 50, open_price: 1.08, close_price: 1.09, sl: 1.07, volume: 0.1 }] });

async function tarjeta() {
  for (const [n, init, want] of [["iphone", ua(IPHONE), /Añadir a pantalla de inicio/], ["mac", ua(MAC), /Añadir al Dock/], ["android", ua(ANDROID, PROMPT), /Instalar Tickstride/], ["instalada", ua(ANDROID, `const m0=window.matchMedia.bind(window);window.matchMedia=q=>/display-mode: standalone/.test(q)?{matches:true,addListener(){},addEventListener(){}}:m0(q);`), /Ya estás usando/]]) {
    const { browser, page, errors } = await open({ mobile: n !== "mac", hash: "#ajustes", init });
    await page.waitForSelector("#instalar"); await page.waitForTimeout(3000);
    ok(want.test(await page.textContent("#instalar")), "tarjeta " + n);
    await page.locator("#instalar").scrollIntoViewIfNeeded(); await shot(page, "tarjeta-" + n);
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "sin desbordar " + n);
    if (n === "android") { await page.click("#instalar [data-apinst]"); await page.waitForTimeout(200); ok(await page.evaluate(() => window.__prompted === 1), "el botón abre la ventana del navegador"); }
    ok(!own(errors).length, "sin errores " + n + " " + own(errors)); await browser.close();
  }
}
async function invitacion() {
  const { browser, page, errors } = await open({ mobile: true, hash: "#inicio", init: ua(IPHONE) });
  await page.waitForSelector(".ap-inv", { timeout: 15000 }); ok(true, "sale la invitación"); await shot(page, "invitacion");
  await page.click(".ap-inv [data-apno]"); ok(!(await page.$(".ap-inv")), "se cierra");
  await page.reload(); await page.waitForTimeout(10000); ok(!(await page.$(".ap-inv")), "no vuelve a salir");
  ok(!own(errors).length, "sin errores " + own(errors)); await browser.close();
}
async function sinConexion() {
  /* servidor propio: se apaga de verdad para simular que no hay internet */
  const root = path.join(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webmanifest": "application/manifest+json" };
  const make = () => http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": T[path.extname(f)] || "text/plain", connection: "close" }); r.end(d); }); });
  let srv = make(); await new Promise(r => srv.listen(8124, r));
  const b = await chromium.launch({ executablePath: fs.existsSync("/usr/bin/google-chrome") ? "/usr/bin/google-chrome" : undefined, args: ["--no-sandbox"] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await ctx.newPage(), U = "http://localhost:8124/";
  await p.goto(U + "sin-conexion.html"); // página ligera: solo interesa el sw, no la app
  await p.evaluate(async () => { await navigator.serviceWorker.register("sw.js"); await navigator.serviceWorker.ready; });
  const cdp = await ctx.newCDPSession(p); await p.goto(U, { waitUntil: "domcontentloaded" });
  const m = await cdp.send("Page.getAppManifest"); ok(!m.errors.length && /icon-512-m/.test(m.data), "manifiesto sin errores");
  const ie = (await cdp.send("Page.getInstallabilityErrors")).installabilityErrors.map(x => x.errorId).filter(x => x !== "in-incognito"); ok(!ie.length, "instalable " + ie);
  for (const i of JSON.parse(m.data).icons) ok((await p.request.get(U + i.src)).ok(), "icono " + i.src);
  ok(/Tickstride/.test(await p.title()) && !/Sin conexión/.test(await p.title()), "con internet abre la app");
  srv.closeAllConnections(); await new Promise(r => srv.close(r));
  await p.goto(U + "?x=1#hoy", { waitUntil: "domcontentloaded" }); ok(/Sin conexión/.test(await p.title()), "sin internet sale su pantalla"); await shot(p, "sin-conexion");
  srv = make(); await new Promise(r => srv.listen(8124, r));
  await Promise.all([p.waitForNavigation({ waitUntil: "domcontentloaded" }), p.click("#r")]); ok(await p.title() === "Tickstride", "al volver internet abre la app");
  ok((await p.evaluate(async () => { const o = []; for (const k of await caches.keys()) o.push(...(await (await caches.open(k)).keys()).map(r => new URL(r.url).pathname)); return o.join(); })) === "/sin-conexion.html", "solo guarda esa pantalla");
  await b.close(); srv.closeAllConnections(); srv.close();
}
Promise.all([tarjeta(), invitacion(), sinConexion()]).then(() => { console.log(bad ? "HAY FALLOS" : "TODO BIEN"); process.exit(bad ? 1 : 0); }).catch(e => { console.log("NO  " + e.stack); process.exit(1); });
