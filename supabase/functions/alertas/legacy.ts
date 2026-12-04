// Los 7 indicadores de Tickora que todavía calcula KLineChart (BBI, KDJ, BIAS, PSY, BRAR, CR y VR), para las alertas.
// Mismas cuentas que KLineChart 10.1.0 (licencia Apache 2.0, © KLineChart), para que la alerta salte con el mismo valor
// que se ve en el gráfico. El resto de indicadores sale de indicadores.js.
type K = { timestamp: number; open: number; high: number; low: number; close: number; volume?: number };
type Row = Record<string, number>;
type Spec = { params: number[]; keys: (p: number[]) => [string, string][]; calc: (d: K[], p: number[]) => Row[] };
const maxMin = (d: K[]) => { let h = Number.MIN_SAFE_INTEGER, l = Number.MAX_SAFE_INTEGER; for (const x of d) { h = Math.max(x.high ?? h, h); l = Math.min(x.low ?? l, l); } return [h, l]; };

export const LEGACY: Record<string, Spec> = {
  BBI: {
    params: [3, 6, 12, 24], keys: () => [["bbi", "BBI"]],
    calc: (d, p) => { const mx = Math.max(...p), sums: number[] = [], mas: number[] = [];
      return d.map((k, i) => { const r: Row = {}; p.forEach((n, j) => { sums[j] = (sums[j] ?? 0) + k.close; if (i >= n - 1) { mas[j] = sums[j] / n; sums[j] -= d[i - (n - 1)].close; } });
        if (i >= mx - 1) { let s = 0; mas.forEach(m => { s += m; }); r.bbi = p.length ? s / p.length : 0; } return r; }); },
  },
  KDJ: {
    params: [9, 3, 3], keys: () => [["k", "K"], ["d", "D"], ["j", "J"]],
    calc: (d, p) => { const out: Row[] = [];
      d.forEach((k, i) => { const r: Row = {};
        if (i >= p[0] - 1) { const [hn, ln] = maxMin(d.slice(i - (p[0] - 1), i + 1)), w = hn - ln, rsv = ((k.close - ln) / (w === 0 ? 1 : w)) * 100;
          r.k = ((p[1] - 1) * (out[i - 1]?.k ?? 50) + rsv) / p[1]; r.d = ((p[2] - 1) * (out[i - 1]?.d ?? 50) + r.k) / p[2]; r.j = 3 * r.k - 2 * r.d; }
        out.push(r); });
      return out; },
  },
  BIAS: {
    params: [6, 12, 24], keys: p => p.map((n, j) => ["bias" + (j + 1), "BIAS" + n]),
    calc: (d, p) => { const sums: number[] = [];
      return d.map((k, i) => { const r: Row = {}; p.forEach((n, j) => { sums[j] = (sums[j] ?? 0) + k.close; if (i >= n - 1) { const m = sums[j] / n; r["bias" + (j + 1)] = ((k.close - m) / m) * 100; sums[j] -= d[i - (n - 1)].close; } }); return r; }); },
  },
  PSY: {
    params: [12, 6], keys: () => [["psy", "PSY"], ["maPsy", "MAPSY"]],
    calc: (d, p) => { let up = 0, sum = 0; const ups: number[] = [], out: Row[] = [];
      d.forEach((k, i) => { const r: Row = {}, pc = (d[i - 1] ?? k).close, f = k.close - pc > 0 ? 1 : 0; ups.push(f); up += f;
        if (i >= p[0] - 1) { r.psy = (up / p[0]) * 100; sum += r.psy; if (i >= p[0] + p[1] - 2) { r.maPsy = sum / p[1]; sum -= out[i - (p[1] - 1)].psy ?? 0; } up -= ups[i - (p[0] - 1)]; }
        out.push(r); });
      return out; },
  },
  BRAR: {
    params: [26], keys: () => [["br", "BR"], ["ar", "AR"]],
    calc: (d, p) => { let hcy = 0, cyl = 0, ho = 0, ol = 0;
      return d.map((k, i) => { const r: Row = {}, pc = (d[i - 1] ?? k).close; ho += k.high - k.open; ol += k.open - k.low; hcy += k.high - pc; cyl += pc - k.low;
        if (i >= p[0] - 1) { r.ar = ol !== 0 ? (ho / ol) * 100 : 0; r.br = cyl !== 0 ? (hcy / cyl) * 100 : 0;
          const a = d[i - (p[0] - 1)], apc = (d[i - p[0]] ?? d[i - (p[0] - 1)]).close; hcy -= a.high - apc; cyl -= apc - a.low; ho -= a.high - a.open; ol -= a.open - a.low; }
        return r; }); },
  },
  CR: {
    params: [26, 10, 20, 40, 60], keys: () => [["cr", "CR"], ["ma1", "MA1"], ["ma2", "MA2"], ["ma3", "MA3"], ["ma4", "MA4"]],
    calc: (d, p) => { const fw = [1, 2, 3, 4].map(j => Math.ceil(p[j] / 2.5 + 1)), sums = [0, 0, 0, 0], lists: number[][] = [[], [], [], []], out: Row[] = []; let hs = 0, ms = 0;
      d.forEach((k, i) => { const r: Row = {}, pv = d[i - 1] ?? k, pm = (pv.high + pv.low) / 2; hs += Math.max(0, k.high - pm); ms += Math.max(0, pm - k.low);
        if (i >= p[0]) { const o = d[i - p[0]], op = d[i - p[0] - 1] ?? o, om = (op.high + op.low) / 2; hs -= Math.max(0, o.high - om); ms -= Math.max(0, om - o.low); }
        if (i >= p[0] - 1) { r.cr = ms !== 0 ? (hs / ms) * 100 : 0;
          for (let j = 0; j < 4; j++) { const n = p[j + 1]; sums[j] += r.cr;
            if (i >= p[0] + n - 2) { lists[j].push(sums[j] / n); if (i >= p[0] + n + fw[j] - 3) r["ma" + (j + 1)] = lists[j][lists[j].length - 1 - fw[j]]; sums[j] -= out[i - (n - 1)].cr ?? 0; } } }
        out.push(r); });
      return out; },
  },
  VR: {
    params: [26, 6], keys: () => [["vr", "VR"], ["maVr", "MAVR"]],
    calc: (d, p) => { let uvs = 0, dvs = 0, pvs = 0, sum = 0; const out: Row[] = [];
      d.forEach((k, i) => { const r: Row = {}, pc = (d[i - 1] ?? k).close, v = k.volume ?? 0;
        if (k.close > pc) uvs += v; else if (k.close < pc) dvs += v; else pvs += v;
        if (i >= p[0] - 1) { const h = pvs / 2; r.vr = dvs + h === 0 ? 0 : ((uvs + h) / (dvs + h)) * 100; sum += r.vr;
          if (i >= p[0] + p[1] - 2) { r.maVr = sum / p[1]; sum -= out[i - (p[1] - 1)].vr ?? 0; }
          const a = d[i - (p[0] - 1)], ap = d[i - p[0]] ?? a, av = a.volume ?? 0; if (a.close > ap.close) uvs -= av; else if (a.close < ap.close) dvs -= av; else pvs -= av; }
        out.push(r); });
      return out; },
  },
};
