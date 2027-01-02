// Que los datos cuadren: varias cuentas de MT5, límites de la de fondeo, lote de verdad y la práctica en dos aparatos.
// Supabase es falso: no sale ninguna orden de verdad. PARTE=mt5 o PARTE=practica hacen solo la mitad (a la vez van más rápido).
const { open, bars } = require("./harness"), { routeAll, trades } = require("./mockcuentas");
const H = { "tk-tipseen": 1, "tk-onb-done": 1, "tk-tf": "5m", "tk-cfg": undefined };
const res = [], ok = (c, m) => { res.push(!!c); console.log((c ? "OK  " : "NO  ") + m); };
const SYM = (s, x) => Object.assign({ s, tv: 1, ts: 0.00001, vmin: 0.01, vstep: 0.01, vmax: 500, d: 5, p: 1.0842 }, x), iso = t => new Date(t).toISOString();
const key = (n, syms, bal) => ({ key_hash: "k" + n, created_at: "2026-10-30T10:00:00Z", last_seen: iso(Date.now()), last_info: { version: "2.21", account: n, broker: "Prueba", currency: "USD", balance: bal, symbols: syms } });
const acct = (n, bal, px, x) => ({ login: n, updated_at: iso(Date.now() + 6e5), data: Object.assign({ v: "2.21", login: +n, demo: 1, cur: "USD", ok: 1, why: "", lock: "", max: 1, bal, eq: bal, pos: [], ord: [], q: { s: px, b: 1.0842, a: 1.08425 } }, x) });
const F = "5012345", D = "70001234"; // FTMO de 100.000 y una demo de 10.000 (mockcuentas.js)
const st = { keys: [], accts: [], docs: {}, sim: [], sent: [], watch: [], patched: [], dup: false };
async function rutas(ctx) {
  await routeAll(ctx);
  await ctx.route(/supabase\.co\/rest\/v1\/(bridge_keys|bridge_accts|bridge_orders|bridge_hist|sim_trades|docs|rpc\/(trade_send|bridge_watch_set))/, async r => {
    const q = r.request(), u = new URL(q.url()), p = u.pathname.split("/v1/")[1], m = q.method(), body = () => JSON.parse(q.postData() || "{}"), one = (q.headers().accept || "").includes("vnd.pgrst.object");
    if (p === "bridge_keys") return r.fulfill({ json: st.keys }); if (p === "bridge_accts") return r.fulfill({ json: st.accts });
    if (p === "rpc/trade_send") { st.sent.push(body().p_cmd); return r.fulfill({ json: st.sent.length }); } if (p === "bridge_orders") return r.fulfill({ json: [{ status: "done", result: { ok: true, p: "1.08425" } }].map(x => x)[one ? "at" : "slice"](0) });
    if (p === "bridge_hist") { const w = st.back && st.watch.filter(x => x.p_req).pop(); return r.fulfill({ json: w ? [{ req: w.p_req, sym: w.p_sym, tf: w.p_tf, bars: bars("EURUSD", w.p_tf, null, 300) }] : [] }); }
    if (p === "rpc/bridge_watch_set") { st.watch.push(body()); return r.fulfill({ json: true }); }
    if (p === "sim_trades" && m === "POST") { if (st.dup) return r.fulfill({ status: 409, json: { code: "23505", message: "duplicate key" } }); st.sim.push(body()); return r.fulfill({ status: 201, body: "" }); }
    if (p === "docs") { const col = (u.searchParams.get("col") || "").replace("eq.", ""), id = (u.searchParams.get("id") || "").replace("eq.", "");
      if (m === "POST") { const b = [].concat(body())[0]; if (b.col === "paper") { st.docs[b.id] = b.data; return r.fulfill({ status: 201, body: "" }); } }
      else if (col === "paper" && id) return st.docs[id] ? r.fulfill({ json: one ? { data: st.docs[id] } : [{ data: st.docs[id] }] }) : r.fulfill(one ? { status: 406, json: { code: "PGRST116", details: "0 rows" } } : { json: [] }); }
    return r.fallback();
  });
}
(async () => {
  const MOB = process.env.MOB === "1", ls = Object.assign({}, H); delete ls["tk-cfg"];
  st.keys = [key(D, [SYM("EURUSD")], 10000), key(F, [SYM("EURUSD.r"), SYM("US100.cash", { ts: .1, tv: .1, vmin: .1, vstep: .1, d: 1, p: 20915 })], 100000)]; st.accts = [acct(D, 10000, "EURUSD"), acct(F, 100000, "EURUSD.r")];
  st.docs.acct = { bal: 10150, start: 10000, cur: "USD", riskPct: .5, com: 0, slip: 0, n: 6, t: 5 };
  const { browser, ctx, page, errors } = await open({ mobile: MOB, hash: "#inicio", ls }); page.setDefaultTimeout(8000); await rutas(ctx);
  // horario abierto todo el día para que la hora a la que se pasa la prueba no cuente
  const load = async (sel, extra) => { await page.goto("about:blank"); await page.goto("http://localhost:8123/#inicio"); await page.evaluate(([s, x]) => { localStorage.setItem("tk-acct", s); localStorage.setItem("tk-qomode", '"sim"'); Object.entries(x || {}).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))); }, [sel, extra]);
    await page.goto("about:blank"); await page.goto("http://localhost:8123/#analizar"); await page.waitForSelector(".gx-qo .gx-qb", { timeout: 20000 }); await page.waitForTimeout(2200); await page.evaluate(() => { const P = TKAPP.S.basePlan; P.wins = [{ start: "00:00", end: "23:59" }]; P.start = "00:00"; P.end = "23:59"; P.maxTrades = 9; }); };
  const hint = () => page.$eval(".gx-hint", e => e.textContent), menu = async () => { await page.click(".gx-acslot [data-qo=mode]"); await page.waitForTimeout(200); return page.$eval(".gx-pop", e => e.innerText.replace(/\s+/g, " ")); }, mode = async k => { await menu(); await page.click(`.gx-pop [data-pick="${k || "a1"}"]`); await page.waitForTimeout(500); }, bar = () => page.evaluate(() => [".gx-acslot", ".gx-qo"].map(q => document.querySelector(q).innerText.replace(/\s+/g, " ")).join(" "));
  const buy = async () => { await page.click(".gx-qo .gx-qb"); await page.waitForTimeout(700); }, go = async () => { await page.evaluate(() => document.querySelector('[data-en="ok"]').click()); /* el aviso «Cerca de la pérdida diaria» puede estar encima */ await page.waitForTimeout(900); };

  const PARTE = process.env.PARTE || "";
  if (PARTE !== "practica") {
  await load(""); const m0 = await menu(); ok(/Práctica Con precios/.test(m0) && /FTMO 100k/.test(m0) && /Demo MetaQuotes/.test(m0) && /Conectar una cuenta/.test(m0), "el botón de la cuenta enseña la práctica y todas las de MetaTrader: " + m0);
  await page.click(".gx-acslot [data-qo=mode]"); ok(await page.$eval(".gx-pop", e => e.hidden), "tocarlo otra vez cierra la lista");
  await buy(); ok(await page.evaluate(() => !!TkChart.current.hk.draft()), "hay una entrada preparada en la práctica"); await mode("a1");
  ok(await page.evaluate(() => !TkChart.current.hk.draft()) && !st.sent.length, "al cambiar de cuenta, lo que estabas preparando se quita y no se envía nada");
  ok(/MT5 demo FTMO 100k/i.test(await bar()) && await page.evaluate(() => TKAPP.S.acctSel) === "a1", "con dos abiertas, eliges una y el botón lo dice: " + await bar());
  await page.evaluate(() => { const z = TKAPP.S.accts.find(x => x.id !== "a1" && x.number === "70001234"); window.__d = z.id; }); const dk = await page.evaluate(() => window.__d); await mode(dk); ok(await page.evaluate(() => TkChart.current.X.opts.trade.state("EURUSD").login) === D, "de una cuenta de MetaTrader se pasa a otra de un toque");
  await mode("p:live"); ok(/Operas en Práctica/i.test(await bar()) && await page.evaluate(() => localStorage.getItem("tk-qomode")) === '"sim"', "y se vuelve a la práctica: " + await bar());
  const old = st.accts, oldK = st.keys; st.accts = [old[0], Object.assign({}, old[1], { updated_at: iso(Date.now() - 6e5) })]; await load(""); const m1 = await menu(); await page.click('.gx-pop [data-pick="a1"]'); await page.waitForTimeout(300);
  ok(/MetaTrader cerrado/.test(m1) && /abre MetaTrader/.test(await hint()) && /Operas en Práctica/i.test(await bar()), "una cuenta cerrada lo dice y no te cambia: " + await hint());
  st.accts = [old[0], Object.assign({}, old[1], { data: Object.assign({}, old[1].data, { demo: 0 }) })]; await load(""); await mode("a1"); ok(/Dinero real FTMO 100k/i.test(await bar()) && /dinero de verdad/.test(await hint()) && await page.$(".gx-acslot .gx-qlive"), "una real se distingue y avisa: " + await hint());
  await page.evaluate(() => { localStorage.setItem("tk-acct", ""); }); st.accts = old; await page.goto("about:blank"); await page.goto("http://localhost:8123/#analizar"); await page.waitForSelector(".gx-acslot [data-qo=mode]", { timeout: 20000 }); await page.waitForTimeout(3000); ok(/Elige cuenta/.test(await bar()) && !await page.$(".gx-qo .gx-qb"), "si no hay una elegida, no deja comprar: " + await bar());
  await load("p:live"); await mode("a1"); ok(/FTMO 100k/.test(await bar()), "con la práctica elegida arriba, también se cambia desde aquí");

  st.watch.length = 0; await load("a1"); await mode(); ok(/FTMO 100k/.test(await hint() + await bar()), "dice en qué cuenta operas: " + await hint());
  await buy(); const txt = await page.evaluate(() => (document.querySelector(".en-card:not([hidden])") || document.querySelector(".en-en")).innerText.replace(/\s+/g, " ")); await go();
  const o = st.sent[0] || {}; ok(o.login === F && o.sym === "EURUSD.r", `la orden va a la cuenta elegida y con el nombre de ese bróker (${o.login} ${o.sym})`);
  ok(o.lots === 1, "el lote no pasa del máximo del programa: " + o.lots); const real = Math.round(Math.abs(o.e - o.sl) / .00001); ok(txt.replace(/\./g, "").includes(String(real)), `el riesgo que enseña es el de verdad con ese lote (${real}): ${txt}`);
  ok(st.watch.length && st.watch.every(w => w.p_login === F && w.p_sym === "EURUSD.r"), "los precios se piden a esa cuenta " + JSON.stringify(st.watch.filter(w => w.p_login !== F).slice(0, 2)));
  ok(await page.evaluate(() => TkChart.current.X.opts.trade.half("US100.cash", .1) === 0 && TkChart.current.X.opts.trade.half("US100.cash", .3) === .1), "la mitad respeta el lote mínimo (0,1 no se parte)");
  ok(await page.evaluate(() => TkChart.current.X.opts.trade.state("NAS100", 20900).msym) === "US100.cash", "NAS100 es «US100.cash» en ese bróker"); ok(await page.evaluate(() => !TkChart.current.X.opts.trade.state("NQ1!", 20900).ok), "un futuro no se confunde con el índice");

  // una de fondeo sin el permiso de su empresa: solo se apunta
  const g = await page.evaluate(() => { const S = TKAPP.S, a = S.accts.find(x => x.id === "a1"), T = TkChart.current.X.opts.trade, cmd = { op: "open", kind: "mkt", side: "buy", sym: "EURUSD.r", e: 1.08425, sl: 1.08325, lots: .1 }, was = a.orders; a.orders = ""; const r = { st: T.state("EURUSD"), ck: T.check(cmd), li: T.accounts().find(x => x.key === "a1"), dm: T.accounts().find(x => x.key !== "a1" && x.mt5) }; a.orders = was; return Object.assign(r, { back: T.state("EURUSD").ok }); });
  const nS = st.sent.length; ok(!g.st.ok && /solo se apunta/.test(g.st.why) && /tiene que permitir/.test(g.ck) && /solo se apunta/.test(g.li.why) && !g.dm.why && g.back && st.sent.length === nS, "una cuenta de fondeo sin el sí de su empresa no envía órdenes, y lo dice: " + g.st.why);

  // la de fondeo, cerca de su pérdida máxima del día (5 % = 5.000): lleva −4.950
  await page.evaluate(n => { const S = TKAPP.S, a = S.accts.find(x => x.number === n); a.dailyDD = 5; a.dailyU = "%"; a.maxDD = 10; a.maxU = "%"; S.basePlan.dayLimitR = 99; const t = new Date(); S.allTrades.push({ id: "mt5:" + n + ":9", account: n, symbol: "EURUSD.r", side: "buy", status: "closed", profit: -4950, commission: 0, swap: 0, r: -9, open_time: t.toISOString(), close_time: t.toISOString() }); }, F);
  const n0 = st.sent.length; await page.waitForTimeout(1100); await page.evaluate(() => { const T = TkChart.current.X.opts.trade; T.state("EURUSD").acct.bal = 95050; }); await buy(); await go();
  const no = MOB ? await page.$eval(".en-card", e => e.innerText.replace(/\s+/g, " ")) : await hint(); ok(/pérdida máxima del día/.test(no) && st.sent.length === n0, "no deja pasar la pérdida máxima de la cuenta: " + no);
  // MetaTrader dejó de mandar velas y vuelve: el gráfico recupera sus precios sin recargar
  const src = () => page.evaluate(() => TkChart.current.X.st.prov.label), l0 = await src(); st.back = true; await page.evaluate(() => window.dispatchEvent(new CustomEvent("tk-mt5-back", { detail: TkChart.current.X.st.sym }))); await page.waitForTimeout(1800);
  ok(/no responde/.test(l0) && /Tu MT5 · en vivo/.test(await src()), `si MetaTrader se cae, precio público; si vuelve, el suyo (${l0} → ${await src()})`); st.back = false;
  }
  if (PARTE !== "mt5") {

  // práctica: un marco de segundos llega al diario, el saldo se suma a lo último de la nube y una cerrada en otro aparato no cuenta dos veces
  await load(""); await page.evaluate(() => TkChart.current.X.setTf("10s")); await page.waitForTimeout(1500); ok(await page.evaluate(() => TkG2.paper().bal) === 10150, "el saldo de práctica sale de tu cuenta, no del navegador"); await buy(); await go(); await page.waitForTimeout(900);
  ok((st.docs.pos || {}).list && st.docs.pos.list.length === 1, "la entrada de práctica abierta se guarda en tu cuenta"); st.docs.acct = Object.assign({}, st.docs.acct, { bal: 10500, n: 8, t: Date.now() }); // mientras, otra operación en el móvil
  await page.evaluate(() => { const H = TkChart.current.hk, p = H.P.list[0]; p.entry = H.sim.nowPrice() - p.risk; return H.closeAll(); }); await page.waitForTimeout(1500);
  const s0 = st.sim[0] || {}; ok(s0.tf === "1m" && s0.x && s0.x.tf === "10s", `la operación en velas de 10 segundos llega al diario (${s0.tf}, de verdad ${s0.x && s0.x.tf})`);
  ok(Math.abs(st.docs.acct.bal - 10500 - s0.x.money) < .01 && st.docs.acct.n === 9, `el dinero se suma al último saldo: 10500 + ${s0.x && s0.x.money} = ${st.docs.acct.bal}`);
  ok(await page.evaluate(() => TkG2.paper().bal === TKAPP.S.paperDoc.bal) && !st.docs.pos.list.length, "el gráfico y Cuentas tienen el mismo saldo, y la entrada ya no está abierta");
  // otro aparato abre una: aparece aquí; otro la cierra antes: aquí no cuenta
  const pos = await page.evaluate(() => { const px = TkChart.current.hk.sim.nowPrice(); return { id: "pmovil", sym: TkChart.current.X.st.sym, tf: "5m", side: "buy", kind: "mkt", status: "open", entry: px, stop: px - .002, tp: px + .004, risk: .002, riskMoney: 50, riskPct: .5, frac: 1, parts: [], mfe: 0, mae: 0, created: Date.now(), openTime: Date.now(), at: Date.now(), mode: "live", rev: Date.now() }; });
  await page.evaluate(d => window.dispatchEvent(new CustomEvent("tk-paper", { detail: { id: "pos", data: { list: [d], gone: {} } } })), pos); await page.waitForTimeout(400);
  ok(await page.evaluate(() => TkChart.current.hk.P.list.some(p => p.id === "pmovil") && TkChart.current.X.ch.getOverlays({ groupId: "sim" }).length === 1), "una entrada abierta en el móvil aparece en este gráfico");
  const b1 = st.docs.acct.bal, n1 = st.sim.length; st.dup = true; await page.evaluate(() => TkChart.current.hk.closeAll()); await page.waitForTimeout(1200); st.dup = false;
  ok(st.sim.length === n1 && st.docs.acct.bal === b1 && await page.evaluate(() => TkG2.paper().bal) === b1, "si ya se cerró en otro aparato, no cuenta dos veces: " + b1);
  await page.evaluate(d => { window.dispatchEvent(new CustomEvent("tk-paper", { detail: { id: "pos", data: { list: [d], gone: {} } } })); window.dispatchEvent(new CustomEvent("tk-paper", { detail: { id: "pos", data: { list: [], gone: { pm2: 1 } } } })); }, Object.assign({}, pos, { id: "pm2" })); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !TkChart.current.hk.P.list.length), "si la cierras en el móvil, aquí desaparece");
  await page.evaluate(() => { const p = TkG2.paper(); localStorage.setItem("tk-paper", JSON.stringify(Object.assign(p, { bal: -20 }))); }); await buy(); ok(/sin saldo/.test(await hint()), "sin saldo no se abre y dice cómo seguir");
  }
  ok(!errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_|409/.test(e)).length, "sin errores: " + errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_|409/.test(e)).slice(0, 3));
  console.log(res.every(Boolean) ? "TODO BIEN" : "HAY FALLOS"); await browser.close();
})().catch(e => { console.log("NO  Error", String(e).slice(0, 900)); process.exit(1); });
