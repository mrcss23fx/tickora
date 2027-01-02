/* Tickora · precios al instante, la parte de cuentas (sin red: la red está en precios.js; tests en tests/precios.test.js).
   La fuente de siempre (Dukascopy y, en futuros, Yahoo) trae las velas buenas, pero a veces llega minutos tarde. Aquí se dice
   qué mercado se puede seguir al momento en otra fuente pública y cómo llevar ese precio al nivel de la de siempre:
   se comparan los mismos minutos en las dos («nivel» = la mitad de las veces, siempre lo / rápido) y se multiplica.
   Medido el 30-dic-2026 con 1.000 minutos y el nivel calculado 10 minutos antes: se desvía 0,3-1 puntos básicos de mediana. */
(function (G) {
  "use strict";
  /* patas: [fuente, código, exponente]. Fuentes: kr = Kraken, bt = Binance futuros (libro), bi = Binance futuros (índice del
     mercado de verdad, cada segundo), bs = Binance al contado, hl = Hyperliquid, gt = Gate (índice del mercado de verdad; se mueve cada pocos segundos) */
  const USD = { // cuántos dólares vale cada divisa: [principal, reserva]
    EUR: [["kr", "EUR/USD", 1], ["bi", "EURUSDUSDC", 1]], GBP: [["kr", "GBP/USD", 1], ["bi", "GBPUSDUSDC", 1]], JPY: [["bi", "USDJPYUSDC", -1], ["hl", "xyz:JPY", -1]],
    AUD: [["kr", "AUD/USD", 1]], CAD: [["kr", "USD/CAD", -1]], CHF: [["kr", "USD/CHF", -1]]
  };
  const inv = l => [l[0], l[1], -l[2]];
  function fx(a, b) { // EURUSD, USDJPY, GBPJPY…: una o dos patas
    if (a === b || (a !== "USD" && !USD[a]) || (b !== "USD" && !USD[b])) return null;
    const A = a === "USD" ? null : USD[a], B = b === "USD" ? null : USD[b], out = [];
    for (let i = 0; i < 2; i++) { if (i && !((A && A[1]) || (B && B[1]))) break; const L = []; if (A) L.push(A[i] || A[0]); if (B) L.push(inv(B[i] || B[0])); out.push(L); }
    return out;
  }
  const one = (...l) => l.map(x => [x]);
  const XAU = one(["bt", "XAUUSDT", 1], ["hl", "xyz:GOLD", 1]), XAG = one(["bt", "XAGUSDT", 1], ["hl", "xyz:SILVER", 1]), XPT = one(["bi", "XPTUSDT", 1], ["hl", "xyz:PLATINUM", 1]), XPD = one(["bi", "XPDUSDT", 1], ["hl", "xyz:PALLADIUM", 1]),
    WTI = one(["bt", "CLUSDT", 1], ["hl", "xyz:CL", 1]), BRN = one(["bt", "BZUSDT", 1], ["hl", "xyz:BRENTOIL", 1]), GAS = one(["bi", "NATGASUSDT", 1], ["hl", "xyz:NATGAS", 1]), CU = one(["bi", "COPPERUSDT", 1], ["hl", "xyz:COPPER", 1]),
    NDX = one(["bt", "QQQUSDT", 1], ["hl", "xyz:XYZ100", 1]), SPX = one(["bt", "SPYUSDT", 1], ["hl", "xyz:SP500", 1]), RUT = one(["bi", "IWMUSDT", 1]), NKY = one(["hl", "xyz:JP225", 1], ["gt", "JPN225_USDT", 1]), DOW = one(["gt", "US30_USDT", 1]), HKG = one(["gt", "HK50_USDT", 1]);
  const loc = (id, c) => USD[c].map(l => [["gt", id, 1], inv(l)]), DAX = loc("GER40_USDT", "EUR"), FTS = loc("UK100_USDT", "GBP"), ASX = loc("AUS200_USDT", "AUD"); // Gate los da en dólares: se pasan a su moneda
  /* índice del dólar: su fórmula oficial sin la corona sueca (pesa un 4 %); el nivel se corrige cada minuto. Medido: 0,24 puntos básicos de mediana */
  const DX = [0, 1].map(i => [["EUR", -.576], ["JPY", -.136], ["GBP", -.119], ["CAD", -.091], ["CHF", -.036]].map(([c, w]) => { const l = USD[c][i] || USD[c][0]; return [l[0], l[1], l[2] * w]; }));
  const NAMES = { DXY: DX, USDX: DX, XAUUSD: XAU, XAGUSD: XAG, XPTUSD: XPT, XPDUSD: XPD, USOIL: WTI, WTI, UKOIL: BRN, BRENT: BRN, NATGAS: GAS, COPPER: CU, NAS100: NDX, US100: NDX, USTEC: NDX, US500: SPX, SPX500: SPX, US2000: RUT, JPN225: NKY, JP225: NKY,
    US30: DOW, DJ30: DOW, GER40: DAX, DE40: DAX, UK100: FTS, HK50: HKG, AUS200: ASX };
  const CAT = { UKOIL: "brn", BRENT: "brn", DXY: "brn", USDX: "brn", HK50: "hk", AUS200: "au" }; ["NAS100", "US100", "USTEC", "US500", "SPX500", "US2000", "JPN225", "JP225", "US30", "DJ30", "GER40", "DE40", "UK100"].forEach(k => { CAT[k] = "idx"; });
  const FUT = { NQ: NDX, MNQ: NDX, ES: SPX, MES: SPX, YM: DOW, MYM: DOW, RTY: RUT, M2K: RUT, NKD: NKY, GC: XAU, MGC: XAU, SI: XAG, SIL: XAG, PL: XPT, PA: XPD, HG: CU, CL: WTI, MCL: WTI, BZ: BRN, NG: GAS };
  ["EUR", "GBP", "AUD", "CAD", "CHF", "JPY"].forEach((c, i) => { FUT["6" + "EBACSJ"[i]] = fx(c, "USD"); });
  /* acciones y ETF de EE. UU. con índice propio en Binance (el precio de la bolsa, no el del contrato) */
  const STK = new Set(("TSLA INTC HOOD MSTR AMZN CRCL COIN PLTR EWY EWJ META NVDA GOOGL QQQ SPY AAPL TSM MU SNDK MSFT AVGO BABA AMD QCOM USAR LITE ORCL DIS UBER CSCO HD SOXL MRVL CRWV WMT JPM V RKLB WDC ARM BE COHR LLY NVO NOK EWT ASTS DELL IBM NOW CRM IREN ONDS AMAT CRWD CRDO AAOI IWM NFLX COST URNM HIMS EBAY ZM DKNG RIVN GME XLE EWZ BMNR UVXY ADBE GLW ASML LRCX KLAC ALAB SMCI CIEN SONY TQQQ SQQQ CAT TXN TER TTWO WEN XBI GEV VRT SNOW APP SOXS SOFI PANW TMF TBT PYPL GS SMH KO RDDT GDX NET VST SHOP MRNA TEM MRK IONQ MARA PDD DDOG TEAM MDB ZS GTLB GPRO PATH AMC ANET HUT APLD OKLO CVNA RUM XOM ACN UNH NKE VKTX MCD AKAM SNPS CEG BAC IBKR MDT ABBV SMR OXY AMGN PFE MELI NU SOXX CCJ ETN JNJ NIO RBLX FTNT IVV").split(" "));
  const LABEL = { kr: "Kraken", bt: "Binance", bi: "Binance", bs: "Binance", hl: "Hyperliquid", gt: "Gate" };
  /* mercado de Tickora → { alts: [patas, patas de reserva], cat, fut } o null si no hay fuente rápida */
  function feedOf(sym) {
    const raw = String(sym || "").toUpperCase().trim(); let m = raw.match(/^([A-Z0-9]{1,4})1!$/);
    if (m) return FUT[m[1]] ? { alts: FUT[m[1]], cat: "cme", fut: true } : null;
    m = raw.match(/^([A-Z]{1,6})\.US$/); if (m) return STK.has(m[1]) ? { alts: [[["bi", m[1] + "USDT", 1]]], cat: "stk", fut: false } : null;
    if (!/^[A-Z0-9]{3,9}$/.test(raw)) return null;
    if (NAMES[raw]) return { alts: NAMES[raw], cat: CAT[raw] || "cme", fut: false, calc: NAMES[raw] === DX };
    if (/^[A-Z]{6}$/.test(raw)) { const alts = fx(raw.slice(0, 3), raw.slice(3)); return alts && alts.length ? { alts, cat: "fx", fut: false } : null; }
    return null;
  }
  const labelOf = legs => Array.from(new Set(legs.map(l => LABEL[l[0]]))).join(" y ");

  /* ---------- horarios (los de la fuente de siempre, casi todos en hora de Nueva York; comprobados en julio y diciembre de 2026) ---------- */
  const NYF = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
  const SYF = new Intl.DateTimeFormat("en-US", { timeZone: "Australia/Sydney", hourCycle: "h23", hour: "2-digit", minute: "2-digit" });
  const OFF = new Map(); // desfase de cada hora: pedir el huso a cada vela sería lento
  function ny(ts) {
    const h = Math.floor(ts / 36e5); let o = OFF.get(h);
    if (o == null) { const p = {}; NYF.formatToParts(new Date(h * 36e5)).forEach(x => { p[x.type] = +x.value; }); o = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - h * 36e5; if (OFF.size > 5000) OFF.clear(); OFF.set(h, o); }
    const d = new Date(ts + o); return { day: d.toISOString().slice(0, 10), wd: d.getUTCDay(), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
  }
  /* días sin bolsa en EE. UU. Cada año hay que añadir los del siguiente */
  const NOSTK = new Set(["2026-12-25", "2027-01-01", "2027-01-18", "2027-02-15", "2027-03-26", "2027-05-31", "2027-06-18", "2027-07-05", "2027-09-06", "2027-11-25", "2027-12-24"]);
  function isOpen(cat, ts) {
    const n = ny(ts);
    if (cat === "stk") return n.wd > 0 && n.wd < 6 && n.min >= 570 && n.min < 960 && !NOSTK.has(n.day);
    if (cat === "hk") { const d = new Date(ts), m = d.getUTCHours() * 60 + d.getUTCMinutes(), w = d.getUTCDay(); return w > 0 && w < 6 && ((m >= 75 && m < 240) || (m >= 300 && m < 510) || (m >= 555 && m < 1020)); } // Hong Kong no cambia de hora
    if (cat === "au") { if (n.wd === 6 || (n.wd === 0 && n.min < 1020) || (n.wd === 5 && n.min >= 960)) return false; const p = SYF.formatToParts(new Date(ts)), v = k => +p.find(x => x.type === k).value, m = v("hour") * 60 + v("minute"); return m < 420 || (m >= 590 && m < 990) || m >= 1030; }
    const start = cat === "fx" ? 1020 : 1080, md = n.day.slice(5); // divisas desde las 17:00 del domingo; lo demás, desde las 18:00
    if (n.wd === 6 || (n.wd === 0 && n.min < start) || (n.wd === 5 && n.min >= 1020)) return false;
    if ((md === "12-25" || md === "01-01") && n.min < start) return false;
    const [a, b] = cat === "fx" ? [0, 0] : cat === "idx" ? [975, 1080] : cat === "brn" ? [1020, 1200] : [1020, 1080]; return n.min < a || n.min >= b; // pausa de cada día
  }
  /* minutos de mercado abierto entre dos momentos (de 5 en 5): si la fuente de siempre lleva mucho sin velas con el mercado
     abierto, es que es fiesta o que algo falla, y entonces no se inventa nada */
  function openMin(cat, a, b, max) { let n = 0; for (let t = a; t < b && n < (max || 60); t += 3e5) if (isOpen(cat, t)) n += 5; return n; }
  const sessDay = ts => ny(ts + 6 * 36e5).day; // la sesión de futuros empieza a las 18:00 de la víspera

  const up = (v, e) => e === 1 ? v : e === -1 ? 1 / v : Math.pow(v, e); // precio de una pata elevado a su exponente
  /* ---------- índice + libro ----------
     El índice de una fuente es el precio bueno, pero llega una vez por segundo (o menos); el libro de órdenes de su contrato
     se mueve al instante, con una pequeña diferencia. Se mueve con el libro y el índice va corrigiendo esa diferencia. */
  function blend() {
    let r = 0, m = 0, mt = 0, rt = 0, odd = 0;
    return {
      index(p, now) {
        if (!(p > 0)) return 0; if (!m || now - mt > 3000) return p; // libro parado: manda el índice
        const s = p / m, far = r && Math.abs(s / r - 1) > 0.003; odd = far ? odd + 1 : 0;
        if (!r || now - rt > 20000 || odd >= 3) { r = s; odd = 0; } else if (!far) r += (s - r) * 0.1; // una diferencia grande suelta es que el índice va detrás de un movimiento brusco
        rt = now; return m * r;
      },
      book(p, spread, now) { if (!(p > 0) || spread > 0.001) return 0; m = p; mt = now; return r && now - rt < 20000 ? p * r : 0; }
    };
  }

  /* ---------- velas de 1 minuto de las patas → una sola serie ---------- */
  function combine(list, legs) { // list[i] = velas [t,o,h,l,c,v] de cada pata
    const M = list.map((L, i) => { const m = new Map(), e = legs[i][2]; L.forEach(b => { if (![b[1], b[2], b[3], b[4]].every(x => x > 0 && isFinite(x))) return; m.set(b[0], e === 1 ? b : [b[0], up(b[1], e), up(b[e > 0 ? 2 : 3], e), up(b[e > 0 ? 3 : 2], e), up(b[4], e), b[5]]); }); return m; });
    if (M.some(m => !m.size)) return [];
    const from = Math.max(...M.map(m => Math.min(...m.keys()))), to = Math.max(...M.map(m => Math.max(...m.keys()))), last = M.map(() => null), out = [];
    M.forEach((m, i) => { for (const [t, b] of m) if (t <= from && (!last[i] || t > last[i][0])) last[i] = b; });
    for (let t = from; t <= to; t += 6e4) {
      const B = M.map((m, i) => { const b = m.get(t); if (b) { last[i] = b; return b; } const c = last[i][4]; return [t, c, c, c, c, 0]; }); // minuto sin operaciones: el último precio
      if (B.length === 1) { out.push(B[0].slice()); continue; }
      const o = B.reduce((p, b) => p * b[1], 1), c = B.reduce((p, b) => p * b[4], 1); out.push([t, o, Math.max(o, c), Math.min(o, c), c, 0]);
    }
    return out;
  }
  const med = a => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
  /* nivel entre las dos fuentes con los últimos 10 minutos que tienen las dos (el volumen, con 45). null si no hay bastante o no se parecen */
  function level(ref, fast) {
    const F = new Map(fast.map(b => [b[0], b])), P = []; let vr = 0, vf = 0;
    for (let i = ref.length - 1; i >= 0 && P.length < 45; i--) { const f = F.get(ref[i][0]); if (f && f[4] > 0 && ref[i][4] > 0) { P.push(ref[i][4] / f[4]); vr += ref[i][5] || 0; vf += f[5] || 0; } }
    if (P.length < 8) return null;
    const Q = P.slice(0, 10), base = med(Q), dev = med(Q.map(x => Math.abs(x / base - 1)));
    return dev > 0.003 ? null : { base, dev, n: P.length, vol: vf > 0 && vr > 0 ? vr / vf : 0 };
  }
  /* completa las velas de un marco con los minutos que faltan. bars y fast: [t,o,h,l,c,v]; key(t) = hora de la vela del marco.
     oneBar: diaria de los futuros (su hora no es la de las demás): solo se mueve la última si es la de hoy */
  function complete(bars, fast, lv, refEnd, now, cat, key, oneBar) {
    const out = bars.map(b => b.slice()), k0 = Math.floor(refEnd / 6e4) * 6e4;
    for (const f of fast) {
      if (f[0] < k0 || f[0] > now || !isOpen(cat, f[0])) continue;
      const b = [f[0], f[1] * lv.base, f[2] * lv.base, f[3] * lv.base, f[4] * lv.base, f[0] === k0 ? 0 : (f[5] || 0) * lv.vol], L = out[out.length - 1];
      if (oneBar) { if (!L || ny(L[0]).day !== sessDay(f[0])) continue; } else { const k = key(f[0]); if (!L || k > L[0]) { out.push([k, b[1], b[2], b[3], b[4], b[5]]); continue; } if (k < L[0]) continue; }
      L[2] = Math.max(L[2], b[2]); L[3] = Math.min(L[3], b[3]); L[4] = b[4]; L[5] = (L[5] || 0) + b[5];
    }
    return out;
  }
  G.TkFast = { blend, up, feedOf, labelOf, isOpen, openMin, ny, sessDay, combine, level, complete, LABEL };
})(typeof globalThis !== "undefined" ? globalThis : window);
