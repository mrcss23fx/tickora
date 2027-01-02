// Seguridad: un enlace con la sesión de otra persona no te cambia de cuenta, nada se carga de otras webs y el precio en vivo va por canal privado.
const { open } = require("./harness");
const b = o => Buffer.from(JSON.stringify(o)).toString("base64url"), now = Math.floor(Date.now() / 1000);
const OTRO = { id: "00000000-0000-0000-0000-0000000000ff", aud: "authenticated", role: "authenticated", email: "otra@example.invalid", user_metadata: { name: "Otra" }, app_metadata: {}, created_at: "2026-01-01T00:00:00Z" };
const jwt = b({ alg: "HS256", typ: "JWT" }) + "." + b({ sub: OTRO.id, exp: now + 3600, iat: now, role: "authenticated", aud: "authenticated", session_id: "s2" }) + ".sig";
const LINK = "http://localhost:8123/#access_token=" + jwt + "&refresh_token=r2&expires_in=3600&token_type=bearer&type=magiclink";
let fail = false; const ok = (c, m, x) => { if (!c) fail = true; console.log(c ? "OK " : "NO ", m, c ? "" : "→ " + JSON.stringify(x)); };
(async () => {
  const { browser, ctx, page, errors } = await open({ hash: "#inicio" }); await page.waitForFunction(() => window.TKAPP && TKAPP.S.loaded);
  const fuera = await page.evaluate(() => [...document.scripts].filter(s => s.src && !s.src.startsWith(location.origin)).map(s => s.src)); ok(!fuera.length, "no se carga código de otras webs", fuera);
  const bloquea = await page.evaluate(() => new Promise(r => { const s = document.createElement("script"); s.src = "https://ejemplo.invalid/x.js"; document.addEventListener("securitypolicyviolation", e => r(e.violatedDirective), { once: true }); s.onload = () => r("cargado"); document.head.append(s); setTimeout(() => r("nada"), 2000); }));
  ok(/script-src/.test(bloquea), "y si alguien lo intenta, el navegador lo impide", bloquea);
  const ch = await page.evaluate(() => TKAPP.sb.getChannels().filter(c => /vivo:/.test(c.topic)).map(c => c.params.config.private));
  await page.evaluate(() => { location.hash = "#analizar"; }); await page.waitForTimeout(3000);
  const ch2 = await page.evaluate(() => TKAPP.sb.getChannels().filter(c => /vivo:/.test(c.topic)).map(c => c.params.config.private)).catch(() => ch); ok(ch2.length && ch2.every(x => x === true), "el precio en vivo usa un canal privado", ch2);
  await ctx.route(/auth\/v1\/user/, r => r.fulfill({ json: (r.request().headers().authorization || "").includes(jwt) ? OTRO : {} }));
  const p2 = await ctx.newPage(); await p2.goto(LINK); await p2.waitForSelector(".tk-askn-m", { timeout: 15000 });
  const s = await p2.evaluate(() => ({ mail: TKAPP.S.user.email, txt: document.querySelector(".tk-askn-m").textContent, hash: location.hash })); ok(s.mail === "demo@tickora.app" && /otra cuenta/.test(s.txt) && !/access_token/.test(s.hash), "con tu sesión abierta, el enlace de otra cuenta no hace nada y avisa", s);
  const c3 = await browser.newContext({ locale: "es-ES" }); // sin sesión
  for (const [re, f] of [[/supabase\.co\/auth\/v1\/user/, { json: OTRO }], [/supabase\.co\/auth\/v1\/logout/, { status: 204, body: "" }], [/supabase\.co\/rest\/v1\//, { json: [] }], [/supabase\.co\/functions\//, { json: {} }], [/fonts\.g/, { body: "" }]]) await c3.route(re, r => r.fulfill(f));
  const p3 = await c3.newPage(); await p3.goto(LINK); await p3.waitForSelector(".tk-askn-m", { timeout: 15000 });
  const t3 = await p3.evaluate(() => document.querySelector(".tk-askn-m").textContent); ok(/otra@example\.invalid.*¿Es la tuya\?/.test(t3), "sin sesión, pregunta si la cuenta es tuya", t3);
  await p3.click("text=No es mía, salir"); await p3.waitForTimeout(1200); ok(!(await p3.evaluate(() => TKAPP.S.user)), "y «No es mía» cierra esa sesión");
  const er = errors.filter(e => !/ERR_|Failed to load|ejemplo\.invalid|Content Security/.test(e)); ok(!er.length, "sin errores", er.slice(0, 3));
  console.log(fail ? "HAY FALLOS" : "TODO BIEN"); await browser.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("Error", e.message.slice(0, 400)); console.log("HAY FALLOS"); process.exit(1); });
