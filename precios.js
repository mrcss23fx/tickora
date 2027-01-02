/* Tickora · precios al instante, la parte de red (las cuentas están en precios-motor.js).
   El navegador se conecta directamente a las fuentes públicas (Kraken, Binance, Hyperliquid y Gate): sin pasar por el servidor de
   Tickora, el precio tarda décimas de segundo y no importa cuánta gente mire. Una sola conexión por fuente para toda la app.
   Si una fuente se calla se usa la de reserva y, si tampoco, el precio público de siempre. Prueba: pruebas/t-precios.js. */
(function () {
  "use strict";
  const T = window.TkFast; if (!T) return;
  /* ---------- conexiones ---------- */
  const DAY0 = {}, n = v => +v, SRC = {
    kr: { url: "wss://ws.kraken.com/v2", sub: (c, on) => [{ method: on ? "subscribe" : "unsubscribe", params: { channel: "ticker", event_trigger: "bbo", symbol: c } }], ping: { method: "ping" },
      read: m => m.channel === "ticker" && Array.isArray(m.data) ? m.data.map(d => [d.symbol, Date.parse(d.timestamp) || Date.now(), (n(d.bid) + n(d.ask)) / 2]) : null },
    bt: { url: "wss://fstream.binance.com/public/stream", sub: (c, on) => [{ method: on ? "SUBSCRIBE" : "UNSUBSCRIBE", params: c.map(x => x.toLowerCase() + "@bookTicker"), id: ++ID }], ping: { method: "LIST_SUBSCRIPTIONS", id: 1 },
      read: m => { const d = m.data; return d && d.e === "bookTicker" ? [[d.s, n(d.T || d.E), (n(d.b) + n(d.a)) / 2, (n(d.a) - n(d.b)) / n(d.b)]] : null; } },
    bi: { url: "wss://fstream.binance.com/market/stream", sub: (c, on) => [{ method: on ? "SUBSCRIBE" : "UNSUBSCRIBE", params: c.map(x => x.toLowerCase() + "@markPrice@1s"), id: ++ID }], ping: { method: "LIST_SUBSCRIPTIONS", id: 1 },
      read: m => { const d = m.data; return d && d.e === "markPriceUpdate" ? [[d.s, n(d.E), n(d.i)]] : null; } },
    bs: { url: "wss://data-stream.binance.vision/stream", sub: (c, on) => [{ method: on ? "SUBSCRIBE" : "UNSUBSCRIBE", params: c.flatMap(x => [x.toLowerCase() + "@miniTicker", x.toLowerCase() + "@aggTrade"]), id: ++ID }], ping: { method: "LIST_SUBSCRIPTIONS", id: 1 },
      read: m => { const d = m.data; if (d && d.e === "24hrMiniTicker") { DAY0[d.s] = n(d.o); return [[d.s, n(d.E), n(d.c), n(d.o)]]; } return d && d.e === "aggTrade" ? [[d.s, n(d.T), n(d.p), DAY0[d.s]]] : null; } }, // cada operación, al momento; la apertura del día, cada segundo
    hl: { url: "wss://api.hyperliquid.xyz/ws", sub: (c, on) => c.map(x => ({ method: on ? "subscribe" : "unsubscribe", subscription: { type: "bbo", coin: x } })), ping: { method: "ping" },
      read: m => { const d = m.channel === "bbo" && m.data; return d && d.bbo && d.bbo[0] && d.bbo[1] ? [[d.coin, n(d.time), (n(d.bbo[0].px) + n(d.bbo[1].px)) / 2]] : null; } },
    gt: { url: "wss://fx-ws.gateio.ws/v4/ws/usdt", sub: (c, on) => [{ time: Math.floor(Date.now() / 1000), channel: "futures.tickers", event: on ? "subscribe" : "unsubscribe", payload: c }], ping: { time: 0, channel: "futures.ping" },
      read: m => m.channel === "futures.tickers" && m.event === "update" && Array.isArray(m.result) ? m.result.map(d => [d.contract, n(d.t) || n(m.time_ms) || Date.now(), n(d.index_price)]) : null },
    gb: { url: "wss://fx-ws.gateio.ws/v4/ws/usdt", sub: (c, on) => [{ time: Math.floor(Date.now() / 1000), channel: "futures.book_ticker", event: on ? "subscribe" : "unsubscribe", payload: c }], ping: { time: 0, channel: "futures.ping" },
      read: m => { const d = m.channel === "futures.book_ticker" && m.event === "update" && m.result; return d && n(d.b) > 0 && n(d.a) > 0 ? [[d.s, n(d.t) || Date.now(), (n(d.b) + n(d.a)) / 2, (n(d.a) - n(d.b)) / n(d.b)]] : null; } }
  };
  let ID = 1; const POKE = new Set(); // al darse por caída una fuente, cada mercado que la usa busca la de reserva al momento
  Object.keys(SRC).forEach(k => Object.assign(SRC[k], { subs: new Map(), ws: null, open: false, seen: 0, fails: 0, downTill: 0, re: null }));
  const isDown = k => SRC[k].downTill > Date.now(), send = (s, list) => { if (s.open) list.forEach(x => { try { s.ws.send(JSON.stringify(x)); } catch (e) { /* se vuelve a conectar sola */ } }); };
  function connect(k) {
    const s = SRC[k]; clearTimeout(s.re); s.re = null; if (s.ws || !s.subs.size || document.hidden && hiddenLong) return;
    let ws; try { ws = new WebSocket(s.url); } catch (e) { lost(k); return; }
    s.ws = ws; s.open = false; s.seen = Date.now();
    ws.onopen = () => { if (s.ws !== ws) return; s.open = true; s.seen = Date.now(); send(s, s.sub([...s.subs.keys()], true)); };
    ws.onmessage = ev => { if (s.ws !== ws) return; s.seen = Date.now(); let m; try { m = JSON.parse(ev.data); } catch (e) { return; } const r = s.read(m); if (!r) return; s.fails = 0;
      r.forEach(([c, t, p, o]) => { const f = s.subs.get(c); if (f && p > 0 && isFinite(p)) { f.last = [t, p, o]; f.fns.forEach(g => { try { g(t, p, o); } catch (e) { /* nada */ } }); } }); };
    ws.onclose = () => { if (s.ws === ws) lost(k); };
  }
  function drop(k) { const s = SRC[k], w = s.ws; s.ws = null; s.open = false; if (w) { w.onclose = null; try { w.close(); } catch (e) { /* ya cerrada */ } } }
  function lost(k) { const s = SRC[k]; drop(k); if (!s.subs.size) return; if (++s.fails >= 3) { s.downTill = Date.now() + 3 * 6e4; s.fails = 0; POKE.forEach(f => setTimeout(f, 0)); } clearTimeout(s.re); s.re = setTimeout(() => connect(k), Math.min(15000, 800 * Math.pow(2, s.fails)) + Math.random() * 400); }
  function listen(k, code, fn) {
    const s = SRC[k]; let f = s.subs.get(code);
    if (!f) { f = { fns: new Set(), last: null }; s.subs.set(code, f); if (s.open) send(s, s.sub([code], true)); else connect(k); }
    f.fns.add(fn); if (f.last) { const l = f.last; setTimeout(() => { if (f.fns.has(fn)) fn(l[0], l[1], l[2]); }, 0); }
    return () => { f.fns.delete(fn); setTimeout(() => { if (f.fns.size || s.subs.get(code) !== f) return; s.subs.delete(code); if (s.subs.size) send(s, s.sub([code], false)); else drop(k); }, 4000); }; // un cambio de marco no corta la conexión
  }
  /* fuentes que dan el índice cada segundo: entre uno y otro se mueve con el libro de órdenes del mismo mercado (T.blend) */
  const MIX = { bi: "bt", gt: "gb" };
  function follow(k, code, fn) {
    if (!MIX[k]) return listen(k, code, fn);
    const X = T.blend(), a = listen(k, code, (t, p) => { const v = X.index(p, Date.now()); if (v) fn(t, v); }), b = listen(MIX[k], code, (t, p, s) => { const v = X.book(p, s, Date.now()); if (v) fn(t, v); });
    return () => { a(); b(); };
  }
  let hiddenLong = false, hidT = null;
  setInterval(() => { Object.keys(SRC).forEach(k => { const s = SRC[k]; if (!s.ws) return; const q = Date.now() - s.seen; if (q > 20000) lost(k); else if (q > 8000) send(s, [s.ping]); }); }, 5000);
  document.addEventListener("visibilitychange", () => { // con la pestaña oculta más de 30 s se sueltan las conexiones; al volver, al momento
    clearTimeout(hidT);
    if (document.hidden) hidT = setTimeout(() => { hiddenLong = true; Object.keys(SRC).forEach(drop); }, 30000);
    else { hiddenLong = false; Object.keys(SRC).forEach(k => { const s = SRC[k]; if (!s.ws && s.subs.size) { s.fails = 0; connect(k); } }); }
  });

  /* ---------- velas de 1 minuto de cada fuente ---------- */
  const get = async (u, o) => { const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 6000); try { const r = await fetch(u, Object.assign({ signal: ac.signal }, o)); if (!r.ok) throw new Error(u.split("/")[2] + " " + r.status); return await r.json(); } finally { clearTimeout(tm); } };
  const row = k => [n(k[0]), n(k[1]), n(k[2]), n(k[3]), n(k[4]), n(k[5]) || 0];
  async function candles(k, code, end) { // las últimas 300 o, con «end», las 120 anteriores a ese momento
    const lim = end ? 120 : 300, e = end ? "&endTime=" + end : "";
    if (k === "bt") return (await get(`https://fapi.binance.com/fapi/v1/klines?symbol=${code}&interval=1m&limit=${lim}${e}`)).map(row);
    if (k === "bi") return (await get(`https://fapi.binance.com/fapi/v1/indexPriceKlines?pair=${code}&interval=1m&limit=${lim}${e}`)).map(x => row(x.slice(0, 5)));
    if (k === "hl") { const to = end || Date.now(); return (await get("https://api.hyperliquid.xyz/info", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "candleSnapshot", req: { coin: code, interval: "1m", startTime: to - lim * 6e4, endTime: to } }) })).map(x => row([x.t, x.o, x.h, x.l, x.c, x.v])); }
    if (k === "gt") { const to = Math.floor((end || Date.now()) / 1000); return (await get(`https://api.gateio.ws/api/v4/futures/usdt/candlesticks?contract=index_${code}&interval=1m&from=${to - lim * 60}&to=${to}`)).map(x => row([x.t * 1000, x.o, x.h, x.l, x.c, 0])); }
    if (k === "kr") { const d = await get(`https://api.kraken.com/0/public/OHLC?pair=${code.replace("/", "")}&interval=1`), a = d && d.result && Object.keys(d.result).filter(x => x !== "last").map(x => d.result[x])[0]; if (!a) throw new Error("kraken"); return a.map(x => row([x[0] * 1000, x[1], x[2], x[3], x[4], x[6]])); } // las últimas 720; no deja pedir más atrás
    return [];
  }
  /* ---------- nivel de cada mercado: se calcula al empezar y se repasa cada minuto ---------- */
  const A = new Map(); // mercado → { t, ok, legs, lv, fast, refEnd, p }
  async function make(sym, invoke) {
    const F = T.feedOf(sym), now = Date.now(); if (!T.isOpen(F.cat, now)) return { ok: false, why: "cerrado" };
    const refP = invoke("velas", { sym, tf: "1m", last: 1 }).then(({ data }) => { if (!data || data.error || !Array.isArray(data.bars) || data.bars.length < 3) throw new Error("sin velas"); return data; }); refP.catch(() => null);
    let err = "caída";
    for (const legs of F.alts) {
      if (legs.some(l => isDown(l[0]))) continue;
      try {
        const [d, C] = await Promise.all([refP, Promise.all(legs.map(l => candles(l[0], l[1])))]);
        const ref = d.bars.slice(0, -1), end0 = d.bars[d.bars.length - 1][0], refEnd = Math.max(+d.asof || 0, end0); // la última puede estar a medias
        if (T.openMin(F.cat, refEnd, now, 60) > 45) return { ok: false, why: "fiesta" };
        const fast = T.combine(C, legs); let lv = T.level(ref, fast);
        if (!lv && now - refEnd > 36e5) lv = T.level(ref, T.combine(await Promise.all(legs.map(l => candles(l[0], l[1], end0))), legs)); // recién abierto: con las de la última sesión
        if (!lv || !fast.length || now - fast[fast.length - 1][0] > 10 * 6e4) { err = "sin nivel"; continue; }
        return { ok: true, at: now, legs, lv, fast, refEnd, src: d.src };
      } catch (e) { err = String(e && e.message || e); }
    }
    return { ok: false, why: err };
  }
  function anchor(sym, invoke, maxAge) {
    if (!T.feedOf(sym) || !invoke) return Promise.resolve({ ok: false, why: "sin fuente" });
    const c = A.get(sym), age = c ? Date.now() - c.t : 1e12; if (c && c.busy) return c.p;
    if (c && c.v && age < (c.v.ok ? (c.v.old ? 15000 : maxAge || 50000) : /cerrado|fiesta/.test(c.v.why) ? 30000 : 8000) && !(c.v.ok && c.v.legs.some(l => isDown(l[0])))) return c.p;
    const e = { t: Date.now(), v: null, busy: true }; e.p = make(sym, invoke).catch(() => ({ ok: false, why: "error" })).then(v => {
      const p = c && c.v; // un fallo suelto no apaga lo que ya iba bien: el nivel de hace unos minutos sigue valiendo
      if (!v.ok && p && p.ok && Date.now() - p.at < 20 * 6e4 && !/cerrado|fiesta/.test(v.why) && !p.legs.some(l => isDown(l[0]))) v = Object.assign({}, p, { old: true });
      e.v = v; e.t = Date.now(); e.busy = false; return v; });
    A.set(sym, e); return e.p;
  }
  const live = sym => { const c = A.get(sym); return c && c.v && c.v.ok ? c.v : null; };

  /* ---------- seguir un mercado ----------
     cb([[ms, precio, 0], …]) ya en el nivel de siempre; onState(true | false): si llega precio al instante o hay que usar el otro */
  function subscribe(sym, invoke, cb, onState, o) {
    o = o || {}; const F = T.feedOf(sym); let alive = true, legs = null, offs = [], px = [], up = null, tm = null, buf = null, bt = null, lastT = 0, lastF = 0; const every = o.every || 33;
    const say = v => { if (alive && up !== v) { up = v; try { onState && onState(v); } catch (e) { /* nada */ } } };
    const flush = () => { clearTimeout(bt); bt = null; lastF = performance.now(); const b = buf; buf = null; if (!alive || !b) return; const L = live(sym); if (!L || !T.isOpen(F.cat, Date.now())) return;
      // en una tanda van el máximo, el mínimo y el último, para no perder ninguna mecha
      const v = [b.hi, b.lo, b.p].filter((x, i, a) => i === 2 || (x !== b.p && a.indexOf(x) === i)), t0 = Math.max(lastT + 1, b.t - v.length + 1); lastT = t0 + v.length - 1; cb(v.map((x, i) => [t0 + i, x * L.lv.base, 0])); };
    const tick = i => (t, p) => { px[i] = p; if (px.length < legs.length || px.some(x => !x)) return; const v = legs.reduce((a, l, j) => a * T.up(px[j], l[2]), 1);
      if (!buf) buf = { t, p: v, hi: v, lo: v }; else { buf.t = Math.max(buf.t, t); buf.p = v; buf.hi = Math.max(buf.hi, v); buf.lo = Math.min(buf.lo, v); } if (bt) return; const w = every - (performance.now() - lastF); if (w <= 0) flush(); else bt = setTimeout(flush, w); }; // el primer precio pasa sin esperar; si llegan muchos seguidos, como mucho 30 veces por segundo
    const unwire = () => { offs.forEach(f => f()); offs = []; legs = null; px = []; };
    const poke = () => { if (legs && legs.some(l => isDown(l[0]))) check(); };
    const check = async () => {
      if (!alive) return; clearTimeout(tm);
      if (!document.hidden) {
        const v = await anchor(sym, invoke, o.maxAge); if (!alive) return;
        if (!v.ok) { unwire(); say(false); }
        else { if (JSON.stringify(legs) !== JSON.stringify(v.legs)) { unwire(); legs = v.legs; px = new Array(legs.length).fill(0); legs.forEach((l, i) => offs.push((o.lite ? listen : follow)(l[0], l[1], tick(i)))); }
          say(!v.legs.some(l => isDown(l[0]))); }
      }
      clearTimeout(tm); if (alive) tm = setTimeout(check, !up ? 9000 : o.maxAge ? 60000 : 15000);
    };
    POKE.add(poke); check();
    return () => { alive = false; POKE.delete(poke); clearTimeout(tm); clearTimeout(bt); unwire(); };
  }
  /* completa las velas de «velas» hasta ahora mismo. Devuelve null si no se puede */
  function fill(sym, bars, asof, key, tf) {
    const v = live(sym), F = T.feedOf(sym); if (!v || !F || !bars.length || v.old || Date.now() - v.at > 90000) return null; const now = Date.now(), end = Math.max(+asof || 0, v.refEnd);
    const out = T.complete(bars, v.fast, v.lv, end, now, F.cat, key, F.fut && tf === "1d"); return { bars: out, asof: Math.max(end, v.fast[v.fast.length - 1][0]), label: T.labelOf(v.legs), fut: F.fut || !!F.calc };
  }

  /* ---------- la lista de seguimiento: precio y cambio del día al momento ---------- */
  function watch(list, invoke, getQ, cb, binSym) {
    let alive = true; const offs = [], queue = [];
    list.forEach(sym => {
      const b = binSym && binSym(sym);
      if (b) { offs.push(listen("bs", b, (t, p, o) => cb(sym, p, o ? (p - o) / o * 100 : null))); return; }
      if (T.feedOf(sym)) queue.push(sym);
    });
    const next = () => { if (!alive || !queue.length) return; const sym = queue.shift(); // de uno en uno, para no pedir todos los niveles a la vez
      let prev = null; // cierre de ayer, sacado del último precio y su cambio
      offs.push(subscribe(sym, invoke, L => { const q = getQ(sym), p = L[L.length - 1][1]; if (prev == null && q && q.chg != null && q.last) prev = q.last / (1 + q.chg / 100); cb(sym, p, prev ? (p - prev) / prev * 100 : null); }, null, { every: 100, maxAge: 20 * 6e4, lite: true })); setTimeout(next, 700); };
    next();
    return () => { alive = false; offs.forEach(f => f()); };
  }
  window.TkVivo = { calc: s => { const F = T.feedOf(s); return !!F && !!(F.fut || F.calc); }, has: s => !!T.feedOf(s), open: s => { const F = T.feedOf(s); return !!F && T.isOpen(F.cat, Date.now()); }, anchor, live, subscribe, fill, watch, label: s => { const v = live(s); return v ? T.labelOf(v.legs) : ""; }, SRC };
})();
