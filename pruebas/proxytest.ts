// prueba sin red: la base de cada día y el ajuste
import { basisFor, applyBasis, sessDay, futProxyOf } from "/home/claude/tickora/supabase/functions/velas/servidor.ts";
const ok = (c: boolean, m: string) => { console.log((c ? "OK  " : "NO  ") + m); if (!c) Deno.exit(1); };
ok(futProxyOf("MNQ1!")?.[0] === "USATECH.IDX/USD" && futProxyOf("6J1!")?.[1] === true && futProxyOf("ZW1!") === null && futProxyOf("EURUSD") === null, "mapa de futuros a contado");
// 18:30 de NY del lunes 8-dic es la sesión del martes 9
ok(sessDay(Date.UTC(2026, 11, 8, 23, 30)) === "2026-12-09" && sessDay(Date.UTC(2026, 11, 9, 15, 0)) === "2026-12-09" && sessDay(Date.UTC(2026, 11, 9, 21, 30)) === "2026-12-09", "día de sesión de los futuros");
const fut = new Map([["2026-12-08", 21200], ["2026-12-09", 21300], ["2026-12-11", 21500]]);
const spot = new Map([["2026-12-08", 21000], ["2026-12-09", 21090], ["2026-12-10", 21100], ["2026-12-11", 21280]]);
const B = basisFor(["2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12"], fut, spot);
ok(Math.abs(B.get("2026-12-09")! - 21300 / 21090) < 1e-9 && B.has("2026-12-10") && Math.abs(B.get("2026-12-12")! - 21500 / 21280) < 1e-9, "base de cada día (y la más cercana si falta)");
const bars = [[Date.UTC(2026, 11, 9, 15, 0), 21080, 21095, 21070, 21090, 5]];
const A = applyBasis(bars, false, B); ok(Math.abs(A[0][4] - 21300) < 1e-6 && A[0][2] > A[0][3], "al cierre del día, el precio es el del futuro");
const I = applyBasis([[Date.UTC(2026, 11, 9, 15, 0), 150, 151, 149, 150.5, 1]], true, new Map([["2026-12-09", 1]]));
ok(Math.abs(I[0][2] - 1 / 149) < 1e-12 && Math.abs(I[0][3] - 1 / 151) < 1e-12, "al revés: el máximo sale del mínimo");
console.log("TODO BIEN"); Deno.exit(0);
