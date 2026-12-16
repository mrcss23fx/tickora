// prueba de punta a punta sin red: Dukascopy y Yahoo de mentira; se llama a la función como lo hace la app
const realFetch = globalThis.fetch;
const calls: string[] = [];
const DAY = 864e5, base = Date.UTC(2025, 2, 10); // 10-mar-2025: mucho más atrás de lo que guarda Yahoo en 1 min
globalThis.fetch = (async (u: string | URL | Request, init?: RequestInit) => {
  const url = String(u instanceof Request ? u.url : u);
  if (url.startsWith("http://127.0.0.1") || url.startsWith("http://localhost")) return realFetch(u, init);
  calls.push(url);
  const q = new URL(url).searchParams;
  if (url.includes("dukascopy")) {
    const iv = q.get("interval"), to = +q.get("timestamp")!, lim = +q.get("limit")!, step = iv === "1DAY" ? DAY : iv === "1MIN" ? 6e4 : 3e5;
    const out: number[][] = []; let t = Math.floor(to / step) * step - step;
    for (let i = 0; i < lim && out.length < lim; i++, t -= step) { const p = 20000 + ((t / 6e4) % 97); out.push([t, p, p + 3, p - 2, p + 1, 1]); }
    return new Response(`_callbacks____1(${JSON.stringify(out.reverse())});`);
  }
  if (url.includes("yahoo")) {
    const iv = q.get("interval"), p1 = +q.get("period1")!, p2 = +q.get("period2")!;
    if (iv === "1d") { const ts: number[] = [], c: number[] = []; for (let d = Math.floor(p1 / 86400) * 86400 + 5 * 3600; d < p2; d += 86400) { ts.push(d); c.push(20250); } // 00:00 de NY
      return Response.json({ chart: { result: [{ timestamp: ts, indicators: { quote: [{ close: c, open: c, high: c, low: c }] } }] } }); }
    return Response.json({ chart: { result: [{ timestamp: [], indicators: { quote: [{}] } }] } });
  }
  return new Response("?", { status: 404 });
}) as typeof fetch;
await import("/home/claude/tickora/supabase/functions/velas/servidor.ts");
await new Promise(r => setTimeout(r, 300));
const ask = async (b: unknown) => (await realFetch("http://127.0.0.1:8000/", { method: "POST", body: JSON.stringify(b) })).json();
const ok = (c: boolean, m: string, x?: unknown) => { console.log((c ? "OK  " : "NO  ") + m + (!c && x !== undefined ? " → " + JSON.stringify(x).slice(0, 300) : "")); if (!c) Deno.exit(1); };
const r = await ask({ sym: "MNQ1!", tf: "1m", to: Math.floor((base + 15 * 3600e3) / 1000) });
ok(r.src === "dukascopy-futuro" && r.proxy === "USATECH.IDX/USD" && r.deep === true && r.more === true, "MNQ en 1 min de hace meses: velas del Nasdaq 100 de contado", r && { src: r.src, err: r.error, n: r.bars?.length });
ok(r.bars.length > 1000 && r.bars.every((b: number[], i: number) => i === 0 || b[0] - r.bars[i - 1][0] === 6e4), "velas de 1 min seguidas", r.bars.length);
const last = r.bars[r.bars.length - 1]; ok(Math.abs(last[4] / ((20000 + ((last[0] / 6e4) % 97)) + 1) - 20250 / (20000 + 1 + (((base + 14 * 3600e3) / 6e4 - 0) % 1) + 0)) < 0.02, "precio llevado al nivel del futuro (base del día)", last);
const r5 = await ask({ sym: "ES1!", tf: "5m", to: Math.floor((base + 15 * 3600e3) / 1000) });
ok(r5.proxy === "USA500.IDX/USD" && r5.bars.length > 500, "ES en 5 min: S&P 500 de contado", { p: r5.proxy, n: r5.bars?.length });
const ry = await ask({ sym: "MNQ1!", tf: "1h" });
ok(ry.deep === true && ry.more === true, "lo reciente sigue viniendo de Yahoo, pero dice que se puede ir más atrás", { deep: ry.deep, more: ry.more, src: ry.src });
const rz = await ask({ sym: "ZW1!", tf: "1m", to: Math.floor((base + 15 * 3600e3) / 1000) });
ok(!rz.deep && Array.isArray(rz.bars) && rz.bars.length === 0, "trigo (sin contado): como antes", rz);
const rd = await ask({ sym: "EURUSD", tf: "1m", to: Math.floor((base + 15 * 3600e3) / 1000) });
ok(rd.src === "dukascopy" && rd.deep === true, "divisas: igual que siempre (Dukascopy)", rd.src);
console.log("TODO BIEN"); Deno.exit(0);
