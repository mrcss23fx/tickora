/* Tickora · motor de «Mejorar» (22-dic-2026)
   Solo cuentas, sin pantalla ni red, para poder probarlo (tests/mejorar.test.js). Mira las operaciones, encuentra los fallos
   que se repiten, dice cuánto cuestan en R, prepara los ejercicios y comprueba si la regla elegida funciona.
   La unidad es la «ocasión»: cada vez que el fallo podía pasar (por ejemplo, cada pérdida es una ocasión de volver a entrar con prisa).
   Así se compara lo de antes y lo de después de la misma manera. Deja todo en globalThis.TkMejorar. */
(function (G) {
  "use strict";
  const MIN_T = 15, GAP = 10, DAY = 864e5;
  /* en el navegador, la hora del aparato; en el servidor (los profesores), la de la persona: o.tz, p. ej. «Europe/Madrid» */
  const FMT = {}, inTz = (ts, tz) => { const f = FMT[tz] || (FMT[tz] = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" })), p = {}; f.formatToParts(new Date(ts)).forEach(x => { p[x.type] = x.value; }); return p; };
  const dayOf = (ts, tz) => { if (tz) { const p = inTz(ts, tz); return p.year + "-" + p.month + "-" + p.day; } const d = new Date(ts); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const hourOf = (ts, tz) => tz ? +inTz(ts, tz).hour : new Date(ts).getHours();
  const noon = (day, tz) => { if (!tz) return new Date(day + "T12:00:00").getTime(); const u = Date.parse(day + "T12:00:00Z"), p = inTz(u, tz); return u - (Date.parse(p.year + "-" + p.month + "-" + p.day + "T" + p.hour + ":00:00Z") - u); };
  const has = v => v != null && v !== "" && isFinite(+v);
  const hasSl = t => has(t.sl) && +t.sl !== 0;

  /* ---------- operaciones ordenadas, agrupadas por cuenta (y sesión de práctica) y día ---------- */
  function prep(trades, o) {
    const now = o.now || Date.now(), D = new Map();
    const L = (trades || []).filter(t => t && t.open_time && isFinite(Date.parse(t.open_time)) && (t.status !== "closed" || has(t.r))).map(t => {
      const ot = Date.parse(t.open_time), ct = t.status === "closed" && t.close_time ? Date.parse(t.close_time) : null;
      /* en la práctica con datos pasados cuenta el día en que practicaste, no la fecha de las velas */
      return { t, ot, ct, r: t.status === "closed" ? +t.r : null, day: dayOf(ot, o.tz), seen: t.sim && t.updated_at ? Date.parse(t.updated_at) : 0, plan: (o.planOf && o.planOf(t)) || {} };
    }).sort((a, b) => a.ot - b.ot);
    L.forEach(x => { const k = (x.t.account || "") + "|" + (x.t.session_id || "") + "|" + x.day; if (!D.has(k)) D.set(k, []); D.get(k).push(x); });
    D.forEach(g => g.forEach((x, i) => {
      const past = g.filter(y => y !== x && y.ct != null && y.ct <= x.ot).sort((a, b) => a.ct - b.ct);
      x.i = i; x.prev = past[past.length - 1] || null; x.before = past.reduce((s, y) => s + y.r, 0);
    }));
    return { L, days: [...D.values()], now, tz: o.tz, today: dayOf(now, o.tz), gap: +o.gap || GAP, tired: o.tired || [], inHours: o.inHours };
  }
  const ev = (at, bad, bads, x, more) => Object.assign({ at, bad, bads: bad ? bads : [], x: x || null }, more);
  const seenOf = (e, x) => { e.seen = x && x.seen ? x.seen : e.at; return e; };

  /* ---------- los fallos ----------
     a: parte del trading · need/pass: de cuántas ocasiones, cuántas bien para darlo por superado (seg: seguidas) */
  const F = {
    prisa: { a: "mente", need: 10, pass: 8, ej: "decide",
      events: P => P.days.flatMap(g => {
        const loss = g.filter(x => x.ct != null && x.r < 0).sort((a, b) => a.ct - b.ct);
        return loss.map((l, i) => {
          const nx = g.filter(x => x.ot >= l.ct && x !== l)[0], l2 = loss[i + 1];
          if (l2 && (!nx || l2.ct <= nx.ot)) return null; // perdió otra antes de volver a entrar: cuenta la última
          const mins = nx ? (nx.ot - l.ct) / 6e4 : null, bad = mins != null && mins < P.gap;
          return seenOf(ev(l.ct, bad, [nx], nx, { mins, loss: l, wait: !bad && P.now < l.ct + P.gap * 6e4 }), l);
        }).filter(Boolean);
      }) },
    demas: { a: "mente", need: 5, pass: 4, ej: "decide",
      events: P => P.days.map(g => { const m = Math.round(+g[0].plan.maxTrades) || 0; if (!m || g.length < m) return null; const ex = g.slice(m); return seenOf(ev(g[m - 1].ot, !!ex.length, ex, ex[0], { max: m, wait: !ex.length && g[0].day === P.today }), g[m - 1]); }).filter(Boolean) },
    limite: { a: "mente", need: 5, pass: 4, ej: "decide",
      events: P => P.days.map(g => {
        const lim = +g[0].plan.dayLimitR || 0; if (!lim) return null;
        let s = 0, hit = null; g.filter(x => x.ct != null).sort((a, b) => a.ct - b.ct).forEach(x => { s += x.r; if (!hit && s <= -lim + 1e-9) hit = x; });
        if (!hit) return null; const ex = g.filter(x => x.ot >= hit.ct && x !== hit);
        return seenOf(ev(hit.ct, !!ex.length, ex, ex[0], { lim, wait: !ex.length && hit.day === P.today }), hit);
      }).filter(Boolean) },
    cansado: { a: "mente", need: 5, pass: 4, ej: "decide",
      events: P => P.tired.map(k => {
        const g = P.L.filter(x => x.day === k && !x.t.sim), ex = g.filter((x, i) => i > 0 || (has(x.t.risk_pct) && +x.plan.riskPct > 0 && +x.t.risk_pct > x.plan.riskPct * .6));
        const at = g.length ? g[0].ot : noon(k, P.tz);
        return ev(at, !!ex.length, ex, g[0], { seen: at, n: g.length, wait: !ex.length && k === P.today });
      }) },
    /* o.inHours(operación): dentro o fuera de tu horario; null si no tienes horario */
    horario: { a: "mente", need: 20, seg: true, ej: "decide",
      events: P => !P.inHours ? [] : P.L.map(x => { const h = P.inHours(x.t); return h == null ? null : seenOf(ev(x.ot, !h, [x], x), x); }).filter(Boolean) },
    pasas: { a: "riesgo", need: 20, seg: true, ej: "lotes",
      events: P => P.L.filter(x => has(x.t.risk_pct) && +x.t.risk_pct > 0 && +x.plan.riskPct > 0).map(x => seenOf(ev(x.ot, +x.t.risk_pct > x.plan.riskPct * 1.15, [x], x), x)) },
    subes: { a: "riesgo", need: 10, pass: 8, ej: "lotes",
      events: P => P.L.filter(x => x.prev && x.prev.r < 0).map(x => {
        const a = x.prev.t, b = x.t, k = has(a.risk_pct) && has(b.risk_pct) && +a.risk_pct > 0 ? b.risk_pct / a.risk_pct : a.symbol === b.symbol && has(a.volume) && has(b.volume) && +a.volume > 0 ? b.volume / a.volume : null;
        return k == null ? null : seenOf(ev(x.ot, k > 1.15, [x], x, { times: k }), x);
      }).filter(Boolean) },
    sinstop: { a: "riesgo", need: 20, seg: true, ej: "lotes",
      events: P => P.L.map(x => seenOf(ev(x.ot, !hasSl(x.t), [x], x), x)) },
    mueves: { a: "riesgo", need: 20, seg: true, ej: "alejar",
      events: P => P.L.filter(x => hasSl(x.t)).map(x => seenOf(ev(x.ot, !!x.t.sl_moved, [x], x, { wait: x.ct == null && !x.t.sl_moved }), x)) }
  };
  const eventsOf = (k, P) => F[k].events(P).sort((a, b) => a.at - b.at);

  /* ---------- qué falla y cuánto cuesta ----------
     o.since: { fallo: ts } → lo superado solo cuenta desde entonces. o.days: cuánto se mira hacia atrás */
  function analyze(trades, o) {
    o = o || {}; const P = prep((trades || []).filter(t => t && t.status === "closed"), o), from = P.now - (o.days || 90) * DAY;
    const inW = s => s >= from, rec = P.L.filter(x => inW(x.seen || x.ot)), all = rec.length < MIN_T, L = all ? P.L : rec;
    const total = L.reduce((s, x) => s + x.r, 0), list = Object.keys(F).map(k => {
      const E = eventsOf(k, P).filter(e => !e.wait && (all || inW(e.seen)) && e.seen >= ((o.since || {})[k] || 0));
      const B = E.filter(e => e.bad), T = [...new Set(B.flatMap(e => e.bads))], cost = T.reduce((s, x) => s + (x.r || 0), 0);
      const st = E.length < 5 ? "faltan" : B.length >= 3 && B.length / E.length >= .1 ? "fallo" : B.length ? "ojo" : "bien";
      return { k, a: F[k].a, n: E.length, bad: B.length, cost, trades: T.map(x => x.t), rest: { n: L.length - T.length, r: total - cost }, st, events: E };
    });
    /* primero lo que más R cuesta; a igual coste, lo que más se repite */
    const top = L.length < MIN_T ? [] : list.filter(f => f.st === "fallo").sort((a, b) => Math.max(0, -b.cost) - Math.max(0, -a.cost) || b.bad / b.n - a.bad / a.n);
    return { n: L.length, min: MIN_T, ready: L.length >= MIN_T, all, list, top, by: Object.fromEntries(list.map(f => [f.k, f])) };
  }

  /* ---------- la comprobación ---------- */
  function check(w, trades, o) {
    const f = F[w.k]; if (!f || !w.start) return { st: "sin", n: 0, bad: 0, need: f ? f.need : 0, dots: [] };
    const E = eventsOf(w.k, prep(trades, Object.assign({}, o, { gap: w.gap }))).filter(e => !e.wait && e.seen >= w.start), dots = [];
    let bad = 0, run = 0, st = "en", last = null, cost = 0;
    const ids = new Set();
    for (const e of E) {
      if (st !== "en") break;
      dots.push(!e.bad); last = e; if (e.bad) { bad++; run = 0; e.bads.forEach(x => { if (!ids.has(x)) { ids.add(x); cost += x.r || 0; } }); } else run++;
      if (f.seg) { if (run >= f.need) st = "ok"; else if (bad >= 3) st = "no"; }
      else if (bad > f.need - f.pass) st = "no"; else if (dots.length >= f.need) st = "ok";
    }
    return { st, seg: !!f.seg, n: dots.length, bad, good: dots.length - bad, run, need: f.need, pass: f.pass || f.need, dots, last, cost, bads: E.slice(0, dots.length).filter(e => e.bad), goods: E.slice(0, dots.length).filter(e => !e.bad) };
  }
  /* ¿los fallos se juntan al final del día? Devuelve la hora a partir de la cual pasan casi todos, o null */
  function lateHour(bads, goods, tz) {
    if (bads.length < 3) return null; const h = e => hourOf(e.at, tz);
    for (const H of [...new Set(bads.map(h))].sort((a, b) => b - a)) {
      const b = bads.filter(e => h(e) >= H).length / bads.length, g = goods.length ? goods.filter(e => h(e) >= H).length / goods.length : 1;
      if (b >= .75) return g <= .5 ? H : null;
    }
    return null;
  }

  /* ---------- ejercicios ---------- */
  const mix = (B, R, n) => { // sobre todo fallos, pero siempre alguno en el que sí tocaba entrar; si no, se contesta sin pensar
    const b = B.slice(-n).reverse(), r = R.slice(-n).reverse(), nr = Math.min(r.length, Math.max(2, n - b.length)), l = b.slice(0, n - nr).concat(r.slice(0, nr));
    return l.map((x, i) => [((i * 7 + 3) % 5) + i / 100, x]).sort((a, z) => a[0] - z[0]).map(x => x[1]);
  };
  /* momentos reales para decidir: { x: operación, stop: tocaba esperar o parar, … } */
  function moments(k, trades, o) {
    o = Object.assign({}, o); const P = prep((trades || []).filter(t => t && t.status === "closed"), o), E = eventsOf(k, P), ok = x => !o.inPlan || o.inPlan(x.t);
    const B = E.filter(e => e.bad && e.x).map(e => Object.assign({ stop: true, x: e.x, e }, e.mins != null ? { mins: e.mins } : null));
    let R;
    if (k === "prisa") R = E.filter(e => !e.bad && e.x && ok(e.x)).map(e => ({ stop: false, x: e.x, e, mins: e.mins }));
    else if (k === "cansado") R = P.L.filter(x => x.i === 0 && !P.tired.includes(x.day) && ok(x)).map(x => ({ stop: false, x }));
    else if (k === "horario") R = E.filter(e => !e.bad && ok(e.x)).map(e => ({ stop: false, x: e.x }));
    else R = P.L.filter(x => (!x.plan.maxTrades || x.i < x.plan.maxTrades) && (!x.plan.dayLimitR || x.before > -x.plan.dayLimitR) && ok(x)).map(x => ({ stop: false, x }));
    return mix(B, R, 5);
  }
  /* cuentas de tamaño: o.lots(símbolo, entrada, stop, dinero, divisa) da el lotaje bueno. o.bal: saldo si la operación no lo trae */
  const EX = [["EURUSD", 1.0850, 1.0830], ["XAUUSD", 2650, 2644], ["EURUSD", 1.0850, 1.0835], ["XAUUSD", 2650, 2641], ["EURUSD", 1.0850, 1.0810]];
  function sizeCases(trades, o) {
    const out = [], used = new Set(), add = (sym, e, s, bal, cur, rp, t) => {
      if (out.length >= 5 || !(bal > 0) || !(rp > 0)) return; const money = bal * rp / 100, L = o.lots(sym, e, s, money, cur);
      if (!L || !(L.lots > 0) || L.small || L.lots < L.min * 4) return; const dec = v => +v.toFixed(2), id = sym + "|" + Math.abs(e - s).toPrecision(3); if (used.has(id)) return; used.add(id);
      const i = out.length, wrong = [[.5, 2], [2, 3], [.25, .5], [1.5, 2.5], [.5, 3]][i].map(m => dec(L.lots * m)), opts = [...new Set([L.lots, ...wrong])]; if (opts.length < 3) return;
      out.push({ sym, e, s, bal, cur, rp, money, lots: L.lots, u: L.u || "lotes", per: L.per, opts: opts.sort((a, b) => a - b), t: t || null, did: t && has(t.volume) ? +t.volume : null });
    };
    (trades || []).filter(t => t.status === "closed" && hasSl(t) && has(t.open_price)).sort((a, b) => Date.parse(b.open_time) - Date.parse(a.open_time)).slice(0, 60)
      .forEach(t => add(t.symbol, +t.open_price, +t.sl, +t.balance_at_open || o.bal, t.currency || o.cur, +((o.planOf && o.planOf(t)) || {}).riskPct || .5, t));
    EX.forEach(([sy, e, s]) => add(sy, e, s, o.bal || 10000, o.cur, o.riskPct || .5, null));
    return out;
  }
  /* alejar el stop: cuánto pasas a arriesgar de verdad */
  function moveCases(o) { const rp = +o.riskPct || .5, r = v => +v.toFixed(2); return [[20, 40], [10, 30], [30, 45], [15, 60], [40, 100]].map(([a, b]) => { const good = r(rp * b / a); return { a, b, rp, good, x: b / a, opts: [...new Set([rp, good, r(rp * (b / a + 1))])].sort((x, y) => x - y) }; }); }
  /* lo que queda de la cuenta tras n pérdidas seguidas, en % */
  const afterLosses = (rp, n) => (Math.pow(1 - rp / 100, n) - 1) * 100;

  G.TkMejorar = { F, MIN_T, GAP, analyze, check, moments, sizeCases, moveCases, afterLosses, lateHour, dayOf, hourOf };
})(typeof globalThis !== "undefined" ? globalThis : this);
