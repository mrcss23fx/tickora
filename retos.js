/* Tickora · retos de fondeo de práctica (2-dic-2026)
   Las normas de las empresas de fondeo más conocidas, copiadas de sus webs públicas, y un motor sin dependencias
   que las aplica a una cuenta de práctica (en backtesting o en directo). Lo usan la app y los tests (tests/retos.test.js).
   Tickora no tiene relación con estas empresas: es una práctica gratis con sus normas, para aprender a pasarlas.
   Todo queda en globalThis.TkRetos. */
(function (G) {
  "use strict";
  const CHECKED = "2026-12-02";
  /* ---------- normas ----------
     steps: fases (target %, minDays días con al menos una operación abierta, profitDays días con beneficio cerrado ≥ profitPct % del inicial)
     daily: pct; ref "bal" = saldo al empezar el día, "maxBE" = el mayor entre saldo y equidad al empezar el día;
            base "init" = % del saldo inicial, "ref" = % de esa referencia; pause = solo pausa el día (no suspende)
     max:   pct; type "static" (fija desde el inicial), "eodTrail" (sube con el mayor saldo al cierre del día, sin tope),
            "trailLock" (sube con el mayor saldo cerrado y se queda fija al llegar al saldo inicial)
     reset: "cet" = 00:00 hora de Europa central; "srv" = 00:00 del servidor (17:00 de Nueva York)
     amounts: en futuros las normas van en dólares por tamaño: { tamaño: { t: [objetivo por fase], d: pérdida diaria o null, m: pérdida máxima } }
     daily.ref "eq" = la equidad al empezar el día; daily null = sin límite diario
     max.type "eodLock": sube con el saldo al cierre de cada día y se queda fija en el inicial + lock
     maxDays: plazo en días; maxRiskIdea: riesgo máximo por operación en % de la pérdida diaria; kind "fut" = futuros */
  const F = [
    { id: "ftmo", name: "FTMO", web: "https://ftmo.com", programs: [
      { id: "2s", name: "2-Step", steps: [{ n: "FTMO Challenge", target: 10, minDays: 4 }, { n: "Verificación", target: 5, minDays: 4 }],
        daily: { pct: 5, ref: "bal", base: "init" }, max: { pct: 10, type: "static" }, reset: "cet", sizes: [10000, 25000, 50000, 100000, 200000],
        src: ["https://ftmo.com/en/2-step-challenge/", "https://ftmo.com/en/trading-objectives/"] },
      { id: "1s", name: "1-Step", steps: [{ n: "FTMO Challenge", target: 10 }], bestDay: 50,
        daily: { pct: 3, ref: "bal", base: "init" }, max: { pct: 10, type: "eodTrail" }, reset: "cet", sizes: [10000, 25000, 50000, 100000, 200000],
        src: ["https://ftmo.com/en/1-step-challenge/", "https://ftmo.com/en/trading-objectives/"] }] },
    { id: "fundednext", name: "FundedNext", web: "https://fundednext.com", programs: [
      { id: "s2", name: "Stellar 2-Step", steps: [{ n: "Fase 1", target: 8, minDays: 5 }, { n: "Fase 2", target: 5, minDays: 5 }],
        daily: { pct: 5, ref: "bal", base: "init" }, max: { pct: 10, type: "static" }, reset: "srv", inactive: 60, sizes: [6000, 15000, 25000, 50000, 100000, 200000],
        src: ["https://help.fundednext.com/en/articles/17255124-stellar-2-step-challenge", "https://fundednext.com/general-rules/cfds/trading-objectives"] },
      { id: "s1", name: "Stellar 1-Step", steps: [{ n: "Fase única", target: 10, minDays: 2 }],
        daily: { pct: 3, ref: "bal", base: "init" }, max: { pct: 6, type: "static" }, reset: "srv", inactive: 60, sizes: [6000, 15000, 25000, 50000, 100000, 200000],
        src: ["https://fundednext.com/cfds/stellar-1-step", "https://help.fundednext.com/en/articles/17252927-stellar-1-step-account"] }] },
    { id: "the5ers", name: "The5ers", web: "https://the5ers.com", programs: [
      { id: "hs", name: "High Stakes", steps: [{ n: "Paso 1", target: 8, profitDays: 3 }, { n: "Paso 2", target: 5, profitDays: 3 }], profitPct: 0.5,
        daily: { pct: 5, ref: "maxBE", base: "init" }, max: { pct: 10, type: "static" }, reset: "srv", inactive: 30, sizes: [5000, 10000, 25000, 50000, 100000],
        src: ["https://the5ers.com/high-stakes/", "https://the5ers.com/faqs/what-is-the-drawdown-rule-for-high-stakes/"] },
      { id: "hg", name: "Hyper Growth", steps: [{ n: "Paso 1", target: 10 }],
        daily: { pct: 3, ref: "bal", base: "init", pause: true }, max: { pct: 6, type: "static" }, reset: "srv", inactive: 30, sizes: [5000, 10000, 20000],
        src: ["https://the5ers.com/faqs/how-does-the-hyper-growth-program-work/"] }] },
    { id: "fundingpips", name: "FundingPips", web: "https://fundingpips.com", programs: [
      { id: "2ss", name: "2 Step Standard", steps: [{ n: "Fase 1", target: 8 }, { n: "Fase 2", target: 5, minDays: 3 }],
        daily: { pct: 5, ref: "maxBE", base: "ref" }, max: { pct: 10, type: "static" }, reset: "srv", inactive: 30, sizes: [5000, 10000, 25000, 50000, 100000],
        src: ["https://help.fundingpips.com/hc/en-us/articles/34501809112081-2-Step-Standard"] },
      { id: "1s", name: "1 Step", steps: [{ n: "Fase única", target: 10, minDays: 3 }],
        daily: { pct: 3, ref: "maxBE", base: "ref" }, max: { pct: 6, type: "static" }, reset: "srv", inactive: 30, sizes: [5000, 10000, 25000, 50000, 100000],
        src: ["https://help.fundingpips.com/hc/en-us/articles/48982278587665-1-Step-Model"] }] },
    { id: "alpha", name: "Alpha Capital", web: "https://alphacapitalgroup.uk", programs: [
      { id: "pro10", name: "Alpha Pro 10%", steps: [{ n: "Fase 1", target: 10, minDays: 3 }, { n: "Fase 2", target: 5, minDays: 3 }],
        daily: { pct: 5, ref: "bal", base: "ref" }, max: { pct: 10, type: "static" }, reset: "srv", sizes: [5000, 10000, 25000, 50000, 100000, 200000],
        src: ["https://help.alphacapitalgroup.uk/en/articles/8420429-alpha-pro-8-10", "https://alphacapitalgroup.uk/terms-and-conditions"] },
      { id: "pro8", name: "Alpha Pro 8%", steps: [{ n: "Fase 1", target: 8, minDays: 3 }, { n: "Fase 2", target: 5, minDays: 3 }],
        daily: { pct: 4, ref: "bal", base: "ref" }, max: { pct: 8, type: "static" }, reset: "srv", sizes: [5000, 10000, 25000, 50000, 100000, 200000],
        src: ["https://help.alphacapitalgroup.uk/en/articles/8420429-alpha-pro-8-10"] },
      { id: "one10", name: "Alpha One 10%", steps: [{ n: "Fase única", target: 10, minDays: 1 }],
        daily: { pct: 4, ref: "maxBE", base: "ref" }, max: { pct: 6, type: "trailLock" }, reset: "srv", sizes: [5000, 10000, 25000, 50000, 100000, 200000],
        src: ["https://alphacapitalgroup.uk/posts/alpha-capital-rules-explained-drawdown-profit-targets-daily-loss-and-evaluation-rules-2026"] }] },
    { id: "fxify", name: "FXIFY", web: "https://fxify.com", programs: [
      { id: "2std", name: "Two Phase Standard", steps: [{ n: "Fase 1", target: 10, minDays: 5 }, { n: "Fase 2", target: 5, minDays: 5 }],
        daily: { pct: 4, ref: "bal", base: "ref" }, max: { pct: 10, type: "trailLock" }, reset: "srv", inactive: 60, sizes: [10000, 25000, 50000, 100000, 200000],
        src: ["https://fxify.com/blog/drawdown-rules-choosing-a-prop-firm/", "https://fxify.com/blog/top-5-prop-firms-in-the-uk-2026/"] },
      { id: "1p", name: "One Phase", steps: [{ n: "Fase única", target: 10, minDays: 5 }],
        daily: { pct: 3, ref: "bal", base: "ref" }, max: { pct: 6, type: "trailLock" }, reset: "srv", inactive: 60, sizes: [10000, 25000, 50000, 100000, 200000],
        src: ["https://fxify.com/faqs/all-faqs/what-are-the-rules-for-the-assessment-account/", "https://fxify.com/blog/drawdown-rules-choosing-a-prop-firm/"] }] },
    { id: "e8", name: "E8 Markets", web: "https://e8markets.com", programs: [
      { id: "one", name: "E8 One (estándar)", steps: [{ n: "Fase única", target: 6 }],
        daily: { pct: 3, ref: "bal", base: "init" }, max: { pct: 4, type: "trailLock" }, reset: "srv", inactive: 60, sizes: [5000, 10000, 25000, 50000, 100000, 200000],
        src: ["https://help.e8markets.com/en/articles/11775980-e8-one", "https://e8markets.com/e8-one"] }] },
    { id: "wsf", name: "WSFunded (WSF)", web: "https://wsfunded.com", programs: [
      { id: "classic", name: "Wall Street Classic", steps: [{ n: "Fase 1", target: 8, minDays: 4 }, { n: "Fase 2", target: 5, minDays: 4 }], maxRiskIdea: 50,
        daily: { pct: 5, ref: "eq", base: "init" }, max: { pct: 8, type: "static" }, reset: "srv", inactive: 30, sizes: [5000, 10000, 25000, 50000, 100000],
        src: ["https://faq.wsfunded.com/en/articles/8717270-2-phases-wall-street-classic"] },
      { id: "ultra", name: "Wall Street Ultra", steps: [{ n: "Fase 1", target: 10, minDays: 4 }, { n: "Fase 2", target: 5, minDays: 4 }], maxRiskIdea: 50,
        daily: { pct: 5, ref: "eq", base: "init" }, max: { pct: 10, type: "static" }, reset: "srv", inactive: 30, sizes: [5000, 10000, 25000, 50000, 100000],
        src: ["https://faq.wsfunded.com/en/articles/8717276-2-phases-wall-street-ultra"] },
      { id: "rapid", name: "Wall Street Rapid", steps: [{ n: "Fase única", target: 10, minDays: 4 }], maxRiskIdea: 50,
        daily: { pct: 4, ref: "eq", base: "init" }, max: { pct: 6, type: "static" }, reset: "srv", inactive: 30, sizes: [5000, 10000, 25000, 50000, 100000],
        src: ["https://faq.wsfunded.com/en/articles/8717253-1-phase-wall-street-rapid"] }] },
    { id: "topstep", name: "Topstep", kind: "fut", web: "https://www.topstep.com", programs: [
      { id: "combine", name: "Trading Combine", steps: [{ n: "Evaluación", target: 6 }], bestDay: 55, daily: null, dailyOpt: true, max: { type: "eodLock", lock: 0 }, reset: "srv",
        amounts: { 50000: { t: [3000], d: null, m: 2000 }, 100000: { t: [6000], d: null, m: 3000 }, 150000: { t: [9000], d: null, m: 4500 } }, sizes: [50000, 100000, 150000],
        src: ["https://help.topstep.com/en/articles/8284197-trading-combine-parameters", "https://help.topstep.com/en/articles/8284099-topstep-program-overview"] }] },
    { id: "apex", name: "Apex Trader Funding", kind: "fut", web: "https://apextraderfunding.com", programs: [
      { id: "eod", name: "Evaluación EOD", steps: [{ n: "Evaluación", target: 6 }], daily: { ref: "bal", base: "init", pause: true }, max: { type: "eodTrail" }, reset: "srv", maxDays: 30,
        amounts: { 25000: { t: [1500], d: 500, m: 1000 }, 50000: { t: [3000], d: 1000, m: 2000 }, 100000: { t: [6000], d: 1500, m: 3000 }, 150000: { t: [9000], d: 2000, m: 4000 } }, sizes: [25000, 50000, 100000, 150000],
        src: ["https://apextraderfunding.com/help-center/eod-trailing-drawdown-accounts/eod-evaluations/", "https://apextraderfunding.com/help-center/additional-helpful-items/daily-loss-limit-explained/"] }] },
    { id: "lucid", name: "Lucid Trading", kind: "fut", web: "https://lucidtrading.com", programs: [
      { id: "pro", name: "LucidPro", steps: [{ n: "Evaluación", target: 6 }], daily: { ref: "bal", base: "init", pause: true }, max: { type: "eodLock", lock: 100 }, reset: "srv",
        amounts: { 25000: { t: [1250], d: null, m: 1000 }, 50000: { t: [3000], d: 1200, m: 2000 }, 100000: { t: [6000], d: 1800, m: 3000 }, 150000: { t: [9000], d: 2700, m: 4500 } }, sizes: [25000, 50000, 100000, 150000],
        src: ["https://support.lucidtrading.com/en/articles/12890029-lucidpro-evaluation-account", "https://support.lucidtrading.com/en/articles/12890136-lucidpro-drawdown", "https://support.lucidtrading.com/en/articles/12890122-lucidpro-daily-loss-limit"] },
      { id: "flex", name: "LucidFlex", steps: [{ n: "Evaluación", target: 6 }], bestDay: 40, daily: null, dailyOpt: true, max: { type: "eodLock", lock: 100 }, reset: "srv",
        amounts: { 25000: { t: [1250], d: null, m: 1000 }, 50000: { t: [3000], d: null, m: 2000 }, 100000: { t: [6000], d: null, m: 3000 }, 150000: { t: [9000], d: null, m: 4500 } }, sizes: [25000, 50000, 100000, 150000],
        src: ["https://support.lucidtrading.com/en/articles/12945790-lucidflex-evaluation-account", "https://support.lucidtrading.com/en/articles/12945805-lucidflex-consistency-percentage", "https://support.lucidtrading.com/en/articles/12945815-lucidflex-drawdown"] }] }
  ];
  const firm = id => F.find(f => f.id === id) || null;
  const prog = (fid, pid) => { const f = firm(fid); return f && (f.programs.find(p => p.id === pid) || null); };
  /* un reto personalizado con las normas de siempre (objetivo, límite diario y total) */
  const custom = (target, daily, max) => ({ id: "custom", name: "Personalizado", steps: [{ n: "Reto", target: +target || 8 }], daily: { pct: +daily || 5, ref: "bal", base: "init" }, max: { pct: +max || 10, type: "static" }, reset: "srv", sizes: [], src: [] });

  /* ---------- fechas: qué día de trading es cada instante, según la empresa ---------- */
  const fmt = {};
  function zparts(ts, tz) {
    const f = fmt[tz] || (fmt[tz] = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }));
    const o = {}; f.formatToParts(new Date(ts)).forEach(p => { o[p.type] = p.value; }); return o;
  }
  /* "cet": el día cambia a las 00:00 de Praga; "srv": a las 17:00 de Nueva York (las 00:00 de los servidores GMT+2/+3) */
  function dayOf(ts, reset) {
    if (reset === "cet") { const o = zparts(ts, "Europe/Prague"); return o.year + "-" + o.month + "-" + o.day; }
    const o = zparts(ts + 7 * 3600e3, "America/New_York"); return o.year + "-" + o.month + "-" + o.day;
  }

  /* ---------- el reto ---------- */
  function start(p, size, ts) {
    return { v: 1, att: 1, ph: 0, st: "run", why: "", at: null, bal: size, size, t0: ts || null, day: null, eodHi: size, hwm: size, days: {}, minEq: size, lastTrade: ts || null, log: [] };
  }
  function restart(p, s, ts) { const n = start(p, s.size, ts); n.att = (s.att || 1) + 1; n.log = (s.log || []).slice(-30); return n; }
  const r2 = v => Math.round(v * 100) / 100;
  /* objetivo de cada fase, pérdida diaria (null = no hay) y pérdida máxima, en dólares */
  function amt(p, size) {
    const A = p.amounts && p.amounts[size];
    if (A) return { t: A.t, d: p.daily ? A.d : null, m: A.m };
    return { t: p.steps.map(x => size * x.target / 100), d: p.daily ? size * p.daily.pct / 100 : null, m: size * p.max.pct / 100 };
  }
  function floors(p, s) {
    const size = s.size, d = s.day || { bal0: s.bal, eq0: s.bal }, a = amt(p, size), dl = p.daily;
    const ref = !dl ? d.bal0 : dl.ref === "maxBE" ? Math.max(d.bal0, d.eq0) : dl.ref === "eq" ? d.eq0 : d.bal0;
    const dayAmt = !dl || a.d == null ? null : dl.base === "ref" && dl.pct ? ref * dl.pct / 100 : a.d, maxAmt = a.m;
    let mx = size - maxAmt;
    if (p.max.type === "eodTrail") mx = Math.max(size, s.eodHi) - maxAmt;
    else if (p.max.type === "trailLock") mx = Math.min(size, Math.max(size, s.hwm) - maxAmt);
    else if (p.max.type === "eodLock") mx = Math.min(size + (p.max.lock || 0), Math.max(size, s.eodHi) - maxAmt);
    return { day: dayAmt == null ? null : r2(ref - dayAmt), max: r2(mx), dayAmt: dayAmt == null ? null : r2(dayAmt), maxAmt: r2(maxAmt) };
  }
  /* pasa el día cuando toca: guarda el saldo y la equidad con los que empieza (y el mayor saldo al cierre, para el que sube) */
  function roll(p, s, ts, bal, eq) {
    const k = dayOf(ts, p.reset);
    if (!s.day || s.day.k !== k) {
      if (s.day) s.eodHi = Math.max(s.eodHi, bal);
      s.day = { k, bal0: bal, eq0: eq == null ? bal : eq };
      if (s.st === "pause") s.st = "run";
      return true;
    }
    return false;
  }
  const stepOf = (p, s) => p.steps[Math.min(s.ph, p.steps.length - 1)];
  function daysDone(p, s) {
    const st = stepOf(p, s), init = s.size, pp = (p.profitPct || 0.5) / 100 * init, L = Object.values(s.days || {});
    return { trade: L.filter(d => d.n > 0).length, profit: L.filter(d => d.pnl >= pp - 1e-9).length, needT: st.minDays || 0, needP: st.profitDays || 0 };
  }
  function bestDayOk(p, s) {
    if (!p.bestDay) return { ok: true };
    const L = Object.values(s.days || {}).map(d => d.pnl), tot = L.reduce((a, b) => a + b, 0), best = Math.max(0, ...L);
    return { ok: tot > 0 && best <= tot * p.bestDay / 100 + 1e-9, best: r2(best), tot: r2(tot), need: r2(best / (p.bestDay / 100)) };
  }
  /* qué falta para pasar la fase (vacío = nada) */
  function missing(p, s, nOpen) {
    const out = [], tgt = amt(p, s.size).t[Math.min(s.ph, p.steps.length - 1)], prof = s.bal - s.size;
    if (prof < tgt - 1e-9) out.push("target");
    const dd = daysDone(p, s);
    if (dd.trade < dd.needT) out.push("days");
    if (dd.profit < dd.needP) out.push("pdays");
    if (!bestDayOk(p, s).ok && prof >= tgt - 1e-9) out.push("best");
    if (nOpen) out.push("open");
    return out;
  }
  function passIf(p, s, ts, nOpen) {
    if (s.st !== "run" || missing(p, s, nOpen).length) return null;
    s.log.push({ att: s.att, ph: s.ph, st: "pass", at: ts, bal: r2(s.bal) });
    if (s.ph + 1 < p.steps.length) {
      const ph = s.ph + 1; Object.assign(s, { ph, bal: s.size, t0: ts, day: null, eodHi: s.size, hwm: s.size, days: {}, minEq: s.size, lastTrade: ts });
      return { ev: "phase", ph };
    }
    s.st = "done"; s.at = ts; return { ev: "done" };
  }
  /* cada vez que cambia el precio (o avanza una vela): mira los límites con la equidad más baja de ese momento */
  function tick(p, s, o) {
    if (!s || s.st === "fail" || s.st === "done") return null;
    const ts = o.ts, bal = o.bal != null ? o.bal : s.bal, eq = o.eq != null ? o.eq : bal, low = o.eqLow != null ? Math.min(o.eqLow, eq) : eq;
    if (s.tsMax && ts < s.tsMax) return null; s.tsMax = ts; // en backtesting, volver atrás no cuenta
    roll(p, s, ts, bal, eq);
    s.hwm = Math.max(s.hwm, bal); s.minEq = Math.min(s.minEq, low);
    if (p.inactive && s.lastTrade && !o.nOpen && ts - s.lastTrade > p.inactive * 864e5) return fail(s, ts, "inactive", { days: p.inactive });
    if (p.maxDays && s.t0 && ts - s.t0 > p.maxDays * 864e5) return fail(s, ts, "time", { days: p.maxDays });
    if (s.st === "pause") return null;
    const f = floors(p, s);
    if (low <= f.max + 1e-9) return fail(s, ts, "max", { eq: r2(low), floor: f.max, amt: f.maxAmt });
    if (f.day != null && low <= f.day + 1e-9) {
      if (p.daily.pause) { s.st = "pause"; s.log.push({ att: s.att, ph: s.ph, st: "pause", at: ts }); return { ev: "pause", eq: r2(low), floor: f.day, amt: f.dayAmt }; }
      return fail(s, ts, "daily", { eq: r2(low), floor: f.day, amt: f.dayAmt });
    }
    return o.nOpen ? null : passIf(p, s, ts, 0);
  }
  function fail(s, ts, why, d) { s.st = "fail"; s.why = why; s.at = ts; s.fd = d || null; s.log.push({ att: s.att, ph: s.ph, st: "fail", why, at: ts }); return Object.assign({ ev: "fail", why }, d || {}); }
  /* al abrir una operación: cuenta como día de trading */
  function opened(p, s, ts) {
    if (!s || s.st !== "run") return;
    roll(p, s, ts, s.bal, null); const k = s.day.k; (s.days[k] = s.days[k] || { n: 0, pnl: 0 }).n++; s.lastTrade = ts;
  }
  /* al cerrar: suma al saldo y al día en que se cierra; si ya está todo, pasa la fase */
  function closed(p, s, o) {
    if (!s || s.st === "fail" || s.st === "done") return null;
    roll(p, s, o.ts, s.bal, null);
    s.bal = r2(s.bal + (+o.money || 0)); s.hwm = Math.max(s.hwm, s.bal); s.lastTrade = o.ts;
    const k = s.day.k; (s.days[k] = s.days[k] || { n: 0, pnl: 0 }).pnl = r2(s.days[k].pnl + (+o.money || 0));
    return passIf(p, s, o.ts, o.nOpen || 0);
  }
  /* todo lo que hace falta para pintarlo */
  function view(p, s, eqNow) {
    const st = stepOf(p, s), f = floors(p, s), eq = eqNow == null ? s.bal : eqNow, tgt = r2(amt(p, s.size).t[Math.min(s.ph, p.steps.length - 1)]), prof = r2(s.bal - s.size);
    return { phase: s.ph, phases: p.steps.length, stepName: st.n, target: tgt, profit: prof, prog: Math.max(0, Math.min(1, prof / tgt)),
      dayFloor: f.day, dayRoom: f.day == null ? null : r2(eq - f.day), dayAmt: f.dayAmt, maxRisk: p.maxRiskIdea && f.dayAmt ? r2(f.dayAmt * p.maxRiskIdea / 100) : null, maxFloor: f.max, maxRoom: r2(eq - f.max), maxAmt: f.maxAmt,
      days: daysDone(p, s), best: bestDayOk(p, s), miss: missing(p, s, 0), st: s.st, why: s.why };
  }
  /* las normas, en frases cortas */
  function rules(p, size) {
    const money = v => Math.round(v).toLocaleString("es-ES") + " $", L = [], ph = p.steps, a = amt(p, size), dl = p.daily, usd = !!p.amounts;
    const pc = v => usd ? "" : v + " % ";
    L.push(["Objetivo", ph.map((x, i) => (ph.length > 1 ? x.n + ": " : "") + "+" + (usd ? money(a.t[i]) : x.target + " % (" + money(a.t[i]) + ")")).join(" · ")]);
    const refT = !dl ? "" : dl.ref === "maxBE" ? "el mayor entre tu saldo y tu equidad al empezar el día" : dl.ref === "eq" ? "tu equidad al empezar el día" : "tu saldo al empezar el día";
    if (!dl || a.d == null) L.push(["Pérdida diaria", p.dailyOpt ? "Es opcional al comprar el reto; aquí se practica sin ella." : "No tiene."]);
    else L.push([dl.pause ? "Pérdida diaria (pausa)" : "Pérdida diaria", (dl.base === "ref" && dl.pct ? dl.pct + " % de " + refT : (usd ? money(a.d) : dl.pct + " % del saldo inicial (" + money(a.d) + ")") + ", contado desde " + refT) + ". Cuenta lo que llevas abierto." + (dl.pause ? " Si la tocas, no se suspende: se cierra todo y no puedes operar hasta el día siguiente." : "")]);
    const mt = p.max.type;
    L.push(["Pérdida máxima", (usd ? money(a.m) : p.max.pct + " % (" + money(a.m) + ")") + ". " + (mt === "static" ? "Fija: tu equidad nunca por debajo de " + money(size - a.m) + "." : mt === "eodTrail" ? "Sube con tu mayor saldo al cerrar cada día y ya no baja." : mt === "eodLock" ? "Sube con tu mayor saldo al cerrar cada día y se queda fija en " + money(size + (p.max.lock || 0)) + " cuando lo pasas." : "Sube con tu mayor saldo cerrado y se queda fija al llegar al saldo inicial.")]);
    const md = ph.map(x => x.profitDays ? x.profitDays + " días con beneficio de al menos " + (p.profitPct || 0.5) + " %" : x.minDays ? x.minDays + " días operando" : "sin mínimo");
    L.push(["Días mínimos", [...new Set(md)].length === 1 ? md[0] + (ph.length > 1 ? " en cada fase" : "") : ph.map((x, i) => x.n + ": " + md[i]).join(" · ")]);
    if (p.bestDay) L.push(["Consistencia", "Tu mejor día no puede pasar del " + p.bestDay + " % del beneficio total. Si pasa, sigues operando hasta que se cumpla."]);
    if (p.maxRiskIdea && a.d) L.push(["Riesgo por idea", "Como mucho el " + p.maxRiskIdea + " % de la pérdida diaria: " + money(a.d * p.maxRiskIdea / 100) + " por operación."]);
    L.push(["Cambio de día", p.amounts ? "Al cierre de la sesión de futuros, a las 17:00 de Nueva York: las 23:00 de Madrid (las 22:00 unas semanas de marzo y de octubre a noviembre)" : p.reset === "cet" ? "A las 00:00 de Europa central (hora de Praga)" : "A las 00:00 del servidor: las 23:00 de Madrid (las 22:00 unas semanas de marzo y de octubre a noviembre)"]);
    L.push(["Plazo", (p.maxDays ? p.maxDays + " días naturales desde que empiezas" : "Sin límite") + (p.inactive ? "; se cierra si pasas " + p.inactive + " días sin operar" : "")]);
    if (p.amounts) L.push(["Futuros", "Aquí se practica con los índices y materias primas del gráfico (US100 en vez de NQ, US500 en vez de ES, XAUUSD en vez de GC). El máximo de contratos no se simula."]);
    return L;
  }
  G.TkRetos = { CHECKED, FIRMS: F, firm, prog, custom, dayOf, start, restart, tick, opened, closed, floors, view, rules, missing, amt };
})(typeof globalThis !== "undefined" ? globalThis : this);
