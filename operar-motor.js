/* Tickora · operar en tu MT5, la parte de cuentas (sin página ni red: tests/operar.test.js).
   Qué nombre tiene un mercado en tu bróker, cuánto pierdes de verdad si salta el stop, cuánto es «la mitad»
   y si una orden puede hacerte pasar la pérdida máxima de la cuenta (la de tu empresa de fondeo o la que tú le pusiste). */
(function (G) {
  "use strict";
  const norm = x => String(x || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  /* el mismo mercado, con los nombres que le ponen los brókers */
  const SAME = [["NAS100", "US100", "USTEC", "NDX100", "USTECH100", "NASDAQ100"], ["US500", "SPX500", "SP500", "USA500"], ["US30", "DJ30", "WS30", "DJI30", "USA30"], ["US2000", "RUSSELL2000", "USTWO2000"],
    ["GER40", "DE40", "DAX40", "GERMANY40"], ["UK100", "FTSE100"], ["FRA40", "CAC40"], ["SPA35", "ESP35", "ES35", "IBEX35"], ["EU50", "EUSTX50", "STOXX50", "ESTX50"], ["JPN225", "JP225", "NI225", "JAP225"],
    ["XAUUSD", "GOLD"], ["XAGUSD", "SILVER"], ["USOIL", "WTI", "XTIUSD", "WTIUSD", "USOUSD"], ["UKOIL", "BRENT", "XBRUSD", "UKOUSD"], ["NATGAS", "XNGUSD"]];
  /* El mercado de Tickora en la lista de tu bróker: igual, con añadido («EURUSD.r», «US100.cash») o con otro nombre.
     Si hay dudas (dos que encajan, o un precio que no se parece), null: antes no operar que operar otra cosa. */
  function symFor(list, sym, price) {
    const L = (list || []).filter(x => x && x.s), ex = L.find(x => x.s === sym); if (ex) return ex;
    if (/!$/.test(String(sym || ""))) return null; // los futuros de la bolsa no son los índices del bróker
    const k = norm(String(sym || "").replace(/\.US$/i, "")); if (k.length < 2) return null;
    const near = x => !(price > 0 && +x.p > 0) || Math.abs(x.p / price - 1) < 0.03, one = l => l.length === 1 ? l[0] : null;
    const names = (SAME.find(g => g.includes(k)) || [k]).slice().sort((a, b) => (b === k) - (a === k));
    for (const n of names) { const r = L.find(x => norm(x.s) === n && near(x)); if (r) return r; }
    if (k.length < 4) return null; // «GE» no es «GER40»
    const tail = x => names.some(n => { const z = norm(x.s), t = z.slice(n.length); return z.startsWith(n) && t.length <= 4 && !/^\d/.test(t); });
    return one(L.filter(x => tail(x) && near(x)));
  }
  /* Al revés: cómo se llama en Tickora un mercado de tu bróker («US100.cash» → NAS100, «EURUSD.r» → EURUSD, «MNQH7» → MNQ1!).
     known(s): si Tickora tiene ese mercado. Si no lo reconoce, se queda como viene */
  function mktOf(sym, known) {
    const s = String(sym || "").toUpperCase().trim(), k = norm(s), has = known || (() => false); if (!k || /!$/.test(s) || has(s)) return s;
    const fu = /^([A-Z0-9]{2,4}?)[FGHJKMNQUVXZ]\d{1,2}$/.exec(k); if (fu && has(fu[1] + "1!")) return fu[1] + "1!";
    const ex = SAME.find(g => g.includes(k)); if (ex) return ex[0];
    const tail = n => n.length >= 4 && k.startsWith(n) && k.length - n.length <= 4 && !/^\d/.test(k.slice(n.length)), g = SAME.find(x => x.some(tail)); if (g) return g[0];
    for (let n = Math.max(3, k.length - 4); n < k.length; n++) { const a = k.slice(0, n), b = k.slice(n); if (n >= 6 && !/^\d/.test(b) && has(a)) return a; }
    return s;
  }
  /* Cuentas de céntimos: MetaTrader llama USC al céntimo de dólar y EUC al de euro, así que 10 $ salen como 1.000 USC.
     unit("USC") → { cur: "USD", k: 100 }: la moneda de verdad y cuántas unidades de la cuenta hacen una. Las cuentas de MT5 se hacen
     siempre en lo que manda MT5 (saldo, pérdidas y lotes van en la misma unidad); solo se divide al enseñarlo o al juntarlo con otra cuenta. */
  const CENT = { USC: "USD", USX: "USD", EUC: "EUR", GBC: "GBP", GBX: "GBP", AUC: "AUD", NZC: "NZD" };
  const unit = cur => { const c = String(cur || "").toUpperCase(), r = CENT[c]; return r ? { cur: r, k: 100 } : { cur: c, k: 1 }; };
  const isCent = cur => unit(cur).k > 1;
  /* dinero que se gana o se pierde de un precio a otro */
  const cash = (info, from, to, lots) => info && +info.ts > 0 && +info.tv > 0 && isFinite(from) && isFinite(to) && lots > 0 ? Math.abs(from - to) / info.ts * info.tv * lots : null;
  /* el lote que se puede pedir: redondeado hacia abajo al paso del bróker; 0 si no llega al mínimo */
  function step(lots, info) {
    const st = info && +info.vstep > 0 ? +info.vstep : 0.01, mn = info && +info.vmin > 0 ? +info.vmin : st, mx = info && +info.vmax > 0 ? +info.vmax : Infinity;
    const l = Math.floor(Math.min(lots, mx) / st + 1e-9) * st; return l >= mn - 1e-9 ? +l.toFixed(3) : 0;
  }
  /* la mitad, dejando abierta al menos la cantidad mínima; 0 si no se puede partir */
  const half = (lots, info) => { const h = step(lots / 2, info), mn = info && +info.vmin > 0 ? +info.vmin : 0.01; return h > 0 && lots - h >= mn - 1e-9 ? h : 0; };
  /* los marcos que entiende el programa de MT5 y que admite el diario: el mayor que no pase del tuyo */
  const TFN = { m: 1, h: 60, d: 1440, w: 10080, M: 43200 };
  const tfNear = (tf, ok) => { if (ok.includes(tf)) return tf; const v = k => { const m = /^(\d+)(m|h|d|w|M)$/.exec(k); return m ? m[1] * TFN[m[2]] : 0; }, t = v(tf); return ok.filter(k => v(k) <= t).sort((a, b) => v(b) - v(a))[0] || ok[0]; };
  /* Con todo lo abierto saltando por su stop y la nueva también, ¿se pasa la pérdida máxima de la cuenta?
     o: { bal, net: cerrado hoy, atStops: lo que darían las abiertas en su stop (con signo), risk: lo que arriesga la nueva,
          size: tamaño de la cuenta, day, dayU, max, maxU: límites en % o en R, one: 1 R en dinero } → null o { k: "day"|"max", left, risk } */
  function limits(o) {
    const n = v => { const x = parseFloat(String(v == null ? "" : v).replace(",", ".")); return x > 0 ? x : 0; }, start = o.bal - (o.net || 0), base = n(o.size) || start;
    const amt = (v, u) => u === "R" ? n(v) * (o.one || 0) : base * n(v) / 100, now = o.bal + (o.atStops || 0), out = [];
    const d = amt(o.day, o.dayU), m = amt(o.max, o.maxU);
    if (d > 0) out.push({ k: "day", left: now - (start - d) }); if (m > 0 && n(o.size)) out.push({ k: "max", left: now - (n(o.size) - m) });
    const w = out.sort((a, b) => a.left - b.left)[0]; return w && o.risk > w.left + 0.01 ? { k: w.k, left: Math.max(0, w.left), risk: o.risk } : null;
  }
  /* Entradas de práctica en el móvil y en el ordenador: se juntan las dos listas. Las cerradas en cualquiera no vuelven;
     si la misma está cambiada en los dos, vale el último cambio (rev). Una que llega de fuera no mira velas de antes de ese cambio. */
  function mergePos(mine, cloud, gone) {
    const g = gone || {}, out = (mine || []).filter(p => !g[p.id]); let ch = out.length !== (mine || []).length;
    (cloud || []).forEach(q => {
      if (!q || !q.id || g[q.id]) return; const i = out.findIndex(p => p.id === q.id); if (i >= 0 && (out[i].rev || 0) >= (q.rev || 0)) return;
      const n = Object.assign({}, q, { at: Math.max(q.at || 0, q.rev || 0, i >= 0 ? out[i].at || 0 : 0) || undefined }); if (i >= 0) out[i] = n; else out.push(n); ch = true;
    });
    return { list: out, changed: ch };
  }
  G.TkOperar = { mergePos, symFor, mktOf, unit, isCent, cash, step, half, tfNear, limits, WATCH: ["1m", "5m", "15m", "30m", "1h", "4h", "1d", "1w"], DIARY: ["1m", "3m", "5m", "15m", "30m", "45m", "1h", "2h", "4h", "1d", "1w"] };
  if (typeof module !== "undefined") module.exports = G.TkOperar;
})(typeof window !== "undefined" ? window : globalThis);
