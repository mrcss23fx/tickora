/* Tickora · indicadores con código, solo cuentas (31-dic-2026): sin pantalla, para poder probarlo con Node (tests/codigo.test.js).
   Lee el lenguaje de los indicadores de TradingView (Pine Script, versiones 3 a 6) y lo ejecuta vela a vela.
   SEGURIDAD: el código del usuario nunca pasa por eval, Function ni nada parecido. Se lee, se convierte en una lista de pasos y
   esos pasos solo llegan a las funciones de este archivo (las tablas BV y F). No hay forma de tocar la página, la sesión,
   el almacenamiento ni internet. Además hay topes de tiempo, de memoria y de tamaño. No añadas aquí nada que salga de estas cuentas.
   Para que cada precio nuevo no cueste rehacerlo todo, lo que recuerda cada función se guarda por vela (st.x[i]): así se puede
   repetir solo desde la primera vela que haya cambiado (Run.update). Los códigos con listas o dibujos se rehacen enteros. */
(function (G) {
  "use strict";
  class CodeErr extends Error { constructor(m, line) { super(m); this.line = line || 0; } }
  const bad = (m, l) => { throw new CodeErr(m, l); };
  const isNa = v => v == null || v !== v, fin = v => typeof v === "number" && isFinite(v), truthy = v => !isNa(v) && !!v;
  const MAXCODE = 1e5, MAXSTR = 4096, MAXARR = 1e5, MAXLEN = 5000;

  /* ======================= leer: palabras ======================= */
  const OPS = ["=>", ":=", "==", "!=", "<=", ">=", "+=", "-=", "*=", "/=", "%=", "+", "-", "*", "/", "%", "<", ">", "=", "?", ":", "(", ")", "[", "]", ",", "."];
  const CONT_END = new Set(["=", ":=", "==", "!=", "<=", ">=", "+=", "-=", "*=", "/=", "%=", "+", "-", "*", "/", "%", "<", ">", "?", ":", ",", ".", "and", "or", "not"]);
  const CONT_START = new Set(["==", "!=", "<=", ">=", "+", "-", "*", "/", "%", "<", ">", "?", ":", ",", ".", "and", "or"]);
  const BLOCK = new Set(["if", "for", "while", "switch", "else"]);
  function lex(src) {
    if (typeof src !== "string") src = ""; if (src.length > MAXCODE) bad("El código es demasiado largo (máximo 100.000 letras).", 1);
    const s = src.replace(/\r\n?/g, "\n").replace(/[\u00a0\u2000-\u200b\ufeff]/g, " "), T = []; let i = 0, line = 1, depth = 0; const n = s.length, stack = [0];
    let first = null, opener = false, lineInd = 0; // la línea lógica en curso
    const push = (t, v, x) => { if (!first) first = v; if (BLOCK.has(v) && t === "id") { const p = T[T.length - 1]; if (first === v || (p && (p.v === "=" || p.v === ":=" || p.v === "else"))) opener = true; } T.push(Object.assign({ t, v, line }, x)); };
    const peekOp = j => { const w = /^[A-Za-z_]\w*/.exec(s.slice(j, j + 12)); if (w) return w[0]; return OPS.find(o => s.startsWith(o, j)) || ""; };
    const newline = () => { // al empezar una línea con algo escrito: ¿sigue la anterior, abre un bloque o lo cierra?
      let ind = 0; while (i < n && (s[i] === " " || s[i] === "\t")) { ind += s[i] === "\t" ? 4 : 1; i++; }
      if (i >= n || s[i] === "\n" || s.startsWith("//", i)) return;
      const p = T[T.length - 1];
      if (first && p) {
        const st = peekOp(i), open = p.v === "=>" && p.t === "op";
        if ((p.t !== "str" && CONT_END.has(p.v)) || (ind > lineInd && !open && (CONT_START.has(st) || !opener))) return; // sigue la línea anterior
        T.push({ t: "nl", v: "\n", line: p.line });
      }
      first = null; opener = false; lineInd = ind;
      if (ind > stack[stack.length - 1]) { stack.push(ind); T.push({ t: "in", v: "", line }); }
      else { while (ind < stack[stack.length - 1]) { stack.pop(); T.push({ t: "out", v: "", line }); } if (ind !== stack[stack.length - 1]) bad("Los espacios del principio no cuadran con las líneas de arriba. Usa 4 espacios por cada nivel.", line); }
    };
    newline();
    while (i < n) {
      const c = s[i];
      if (c === "\n") { i++; line++; if (!depth) newline(); continue; }
      if (c === " " || c === "\t") { i++; continue; }
      if (s.startsWith("//", i)) { while (i < n && s[i] !== "\n") i++; continue; }
      if (c === '"' || c === "'") {
        let j = i + 1, o = ""; while (j < n && s[j] !== c) { if (s[j] === "\n") bad("Falta cerrar las comillas de este texto.", line); if (s[j] === "\\" && j + 1 < n) { j++; o += s[j] === "n" ? "\n" : s[j] === "t" ? "\t" : s[j]; } else o += s[j]; j++; }
        if (j >= n) bad("Falta cerrar las comillas de este texto.", line); push("str", o); i = j + 1; continue;
      }
      let m = /^#([0-9a-fA-F]{8}|[0-9a-fA-F]{6})\b/.exec(s.slice(i, i + 10)); if (m) { push("col", mkCol(m[1].slice(0, 6), m[1].length === 8 ? parseInt(m[1].slice(6), 16) / 255 : 1)); i += m[0].length; continue; }
      m = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(s.slice(i, i + 40)); if (m) { push("num", parseFloat(m[0]), { fl: /[.eE]/.test(m[0]) }); i += m[0].length; continue; }
      m = /^[A-Za-z_]\w*/.exec(s.slice(i, i + 200)); if (m) { push("id", m[0]); i += m[0].length; continue; }
      const o = OPS.find(z => s.startsWith(z, i)); if (!o) bad(`No entiendo el signo «${c}».`, line);
      if (o === "(" || o === "[") depth++; if (o === ")" || o === "]") { depth--; if (depth < 0) bad(`Sobra un «${o}».`, line); }
      push("op", o); i += o.length;
    }
    if (depth > 0) bad("Falta cerrar un paréntesis o un corchete.", T.length ? T[T.length - 1].line : 1);
    T.push({ t: "nl", v: "\n", line }); while (stack.length > 1) { stack.pop(); T.push({ t: "out", v: "", line }); } T.push({ t: "eof", v: "", line });
    return T;
  }

  /* ======================= leer: frases ======================= */
  const TYPES = new Set(["int", "float", "bool", "string", "color", "line", "label", "box", "table", "linefill", "polyline", "series", "simple", "const", "input"]);
  const ASG = new Set([":=", "+=", "-=", "*=", "/=", "%="]), KW = new Set(["if", "else", "for", "while", "switch", "and", "or", "not", "to", "by", "in", "var", "varip", "true", "false", "break", "continue"]);
  function parse(src) {
    const T = lex(src); let p = 0, deep = 0;
    const tk = (k = 0) => T[Math.min(p + k, T.length - 1)], is = (v, k = 0) => { const t = tk(k); return (t.t === "op" || t.t === "id") && t.v === v; };
    const show = t => t.t === "nl" || t.t === "eof" ? "el final de la línea" : t.t === "in" || t.t === "out" ? "un cambio de nivel" : `«${t.v}»`;
    const eat = (v, why) => { if (!is(v)) bad(`Esperaba «${v}»${why ? " " + why : ""} y hay ${show(tk())}.`, tk().line); return T[p++]; };
    const name = () => { const t = tk(); if (t.t !== "id" || KW.has(t.v)) bad(`Esperaba un nombre y hay ${show(t)}.`, t.line); p++; return t.v; };
    const node = (k, o, l) => Object.assign({ k, line: l || tk().line }, o);
    const guard = f => { if (++deep > 180) bad("Hay demasiadas cosas metidas unas dentro de otras.", tk().line); const r = f(); deep--; return r; };
    function block() {
      if (tk().t === "nl") { p++; if (tk().t !== "in") bad("Falta lo que va dentro: escríbelo debajo, con 4 espacios delante.", tk(-1).line); p++; const L = []; while (tk().t !== "out" && tk().t !== "eof") stmts(L); if (tk().t === "out") p++; return L; }
      const L = []; do { L.push(simple()); } while (is(",") && ++p); endl(); return L;
    }
    let ended = false; // un bloque ya se ha comido su final de línea
    const endl = () => { if (ended) { ended = false; return; } const t = tk(); if (t.t === "nl") { p++; return; } if (t.t === "eof" || t.t === "out") return; bad(`No esperaba ${show(t)} aquí.`, t.line); };
    function stmts(L) { if (tk().t === "nl") { p++; return; } if (tk().t === "in") bad("Esta línea tiene espacios de más al principio.", tk().line); ended = false; L.push(simple()); while (!ended && is(",")) { p++; L.push(simple()); } endl(); }
    const typeAhead = () => { // ¿empieza por un tipo? devuelve cuántas palabras ocupa
      let k = 0; while (tk(k).t === "id" && ["series", "simple", "const", "input"].includes(tk(k).v) && tk(k + 1).t === "id") k++;
      const t = tk(k); if (t.t !== "id" || KW.has(t.v)) return 0;
      if (is("<", k + 1) && ["array", "map", "matrix"].includes(t.v)) { let j = k + 2; while (tk(j).t === "id" || is(",", j) || is(".", j)) j++; if (is(">", j) && tk(j + 1).t === "id") return j + 1; return 0; }
      if (is("[", k + 1) && is("]", k + 2) && tk(k + 3).t === "id") return k + 3;
      if (is(".", k + 1) && tk(k + 2).t === "id" && tk(k + 3).t === "id" && is("=", k + 4)) return k + 3;
      return tk(k + 1).t === "id" && !KW.has(tk(k + 1).v) ? k + 1 : k;
    };
    const isFn = k => { if (tk(k).t !== "id" || !is("(", k + 1)) return false; let d = 0, j = k + 1; for (;; j++) { const t = tk(j); if (t.t === "eof" || t.t === "nl") return false; if (is("(", j)) d++; if (is(")", j) && --d === 0) return is("=>", j + 1); } };
    function simple() {
      const l = tk().line, t = tk();
      if (is("import") || is("type") && tk(1).t === "id" || is("enum") && tk(1).t === "id") bad(t.v === "import" ? "Todavía no se pueden usar bibliotecas de otras personas (import)." : `Todavía no se pueden crear tipos propios («${t.v}»).`, l);
      if (is("export")) p++;
      let method = false; if (is("method") && tk(1).t === "id") { p++; method = true; }
      if (isFn(0)) {
        const n = name(), ps = []; eat("("); while (!is(")")) { p += typeAhead(); const q = { n: name(), d: null }; if (is("=")) { p++; q.d = expr(); } ps.push(q); if (!is(")")) eat(","); } eat(")"); eat("=>");
        const b = block(); ended = true; return node("fn", { n, ps, b, method }, l);
      }
      if (is("break") || is("continue")) { p++; return node(t.v, {}, l); }
      if (is("[")) { let j = 1; while (tk(j).t === "id" || is(",", j)) j++; if (is("]", j) && is("=", j + 1)) { p++; const ns = []; while (!is("]")) { ns.push(name()); if (!is("]")) eat(","); } p += 2; return node("tup", { ns, e: expr() }, l); } }
      let keep = false; if ((is("var") || is("varip")) && tk(1).t === "id") { p++; keep = true; }
      const ty = typeAhead(), tyn = ty ? tk(ty - 1).v : ""; if (keep || ty && is("=", ty + 1)) p += ty;
      if (tk().t === "id" && !KW.has(tk().v) && is("=", 1)) { const n = name(); p++; return node("decl", { n, keep, e: expr(), ty: tyn }, l); }
      if (keep) bad("Después de «var» va un nombre, un «=» y su valor.", l);
      if (tk().t === "id" && tk(1).t === "op" && ASG.has(tk(1).v)) { const n = name(), op = T[p++].v; return node("asg", { n, op, e: expr() }, l); }
      return node("exp", { e: expr() }, l);
    }
    const STRUCT = () => is("if") || is("for") || is("while") || is("switch");
    function struct() {
      const l = tk().line;
      if (is("if")) {
        p++; const c = tern(), a = block(); let b = null;
        if (is("else")) { p++; if (is("if")) b = [node("exp", { e: struct() })]; else b = block(); }
        ended = true; return node("if", { c, a, b }, l);
      }
      if (is("while")) { p++; const c = tern(), b = block(); ended = true; return node("while", { c, b }, l); }
      if (is("for")) {
        p++; let ix = null, v;
        if (is("[")) { p++; ix = name(); eat(","); v = name(); eat("]"); } else { p += typeAhead(); v = name(); }
        if (is("in")) { p++; const e = tern(), b = block(); ended = true; return node("forin", { ix, v, e, b }, l); }
        eat("="); const a = tern(); eat("to"); const z = tern(); let by = null; if (is("by")) { p++; by = tern(); } const b = block(); ended = true; return node("for", { v, a, z, by, b }, l);
      }
      eat("switch"); const e = tk().t === "nl" ? null : tern(), cs = []; if (tk().t !== "nl") bad(`No esperaba ${show(tk())} aquí.`, tk().line); p++; if (tk().t !== "in") bad("Faltan los casos del «switch» debajo, con 4 espacios delante.", l); p++;
      while (tk().t !== "out" && tk().t !== "eof") { if (tk().t === "nl") { p++; continue; } let c = null; if (is("=>")) p++; else { c = tern(); eat("=>"); } cs.push({ c, b: block() }); ended = false; } if (tk().t === "out") p++;
      ended = true; return node("switch", { e, cs }, l);
    }
    const expr = () => guard(() => STRUCT() ? struct() : tern());
    function tern() { return guard(() => { const c = bin(0); if (!is("?")) return c; const l = tk().line; p++; const a = tern(); eat(":", "en «condición ? sí : no»"); return node("tern", { c, a, b: tern() }, l); }); }
    const LV = [["or"], ["and"], ["==", "!="], ["<", ">", "<=", ">="], ["+", "-"], ["*", "/", "%"]];
    function bin(k) { if (k === LV.length) return un(); let a = bin(k + 1); while (LV[k].some(o => is(o))) { const t = T[p++]; a = node("bin", { o: t.v, a, b: bin(k + 1) }, t.line); } return a; }
    function un() { const l = tk().line; if (is("not") || is("-") || is("+")) { const o = T[p++].v; return guard(() => node("un", { o, a: un() }, l)); } return post(); }
    function post() {
      let e = atom();
      for (;;) {
        const l = tk().line;
        if (is(".") && tk(1).t === "id") { p++; e = node("mem", { o: e, p: T[p++].v }, l); continue; }
        if (is("<") && (e.k === "mem" || e.k === "id")) { let j = 1; while (tk(j).t === "id" || is(".", j) || is(",", j)) j++; if (j > 1 && is(">", j) && is("(", j + 1) && /^(new|new_\w+|from)$/.test(e.p || "")) { p += j + 1; continue; } }
        if (is("(")) { p++; const as = []; while (!is(")")) { let n = null; if (tk().t === "id" && is("=", 1)) { n = tk().v; p += 2; } as.push({ n, e: tern() }); if (!is(")")) eat(",", "o «)»"); } p++; e = node("call", { f: e, as }, l); continue; }
        if (is("[")) { p++; const i = tern(); eat("]"); e = node("hist", { a: e, i }, l); continue; }
        return e;
      }
    }
    function atom() {
      const t = tk(), l = t.line;
      if (t.t === "num") { p++; return node("num", { v: t.v, fl: t.fl }, l); }
      if (t.t === "str" || t.t === "col") { p++; return node(t.t, { v: t.v }, l); }
      if (is("(")) { p++; const e = tern(); eat(")"); return e; }
      if (is("[")) { p++; const es = []; while (!is("]")) { es.push(tern()); if (!is("]")) eat(","); } p++; return node("list", { es }, l); }
      if (is("true") || is("false")) { p++; return node("bool", { v: t.v === "true" }, l); }
      if (t.t === "id" && !KW.has(t.v)) { p++; return node("id", { n: t.v }, l); }
      bad(t.t === "nl" || t.t === "eof" ? "Aquí falta algo al final de la línea." : `No esperaba ${show(t)} aquí.`, l);
    }
    const L = []; while (tk().t !== "eof") { if (tk().t === "out") { p++; continue; } stmts(L); }
    return L;
  }

  /* ======================= colores, horas y textos ======================= */
  function mkCol(hex, al) { hex = hex.toUpperCase(); if (al >= 1) return "#" + hex; return `rgba(${parseInt(hex.slice(0, 2), 16)},${parseInt(hex.slice(2, 4), 16)},${parseInt(hex.slice(4, 6), 16)},${Math.max(0, Math.round(al * 1000) / 1000)})`; }
  const unCol = c => { if (typeof c !== "string") return null; if (c[0] === "#") return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16), 1]; const m = /^rgba\((\d+),(\d+),(\d+),([\d.]+)\)$/.exec(c); return m ? [+m[1], +m[2], +m[3], +m[4]] : null; };
  const rgb = (r, g, b, al) => mkCol([r, g, b].map(v => Math.max(0, Math.min(255, Math.round(+v || 0))).toString(16).padStart(2, "0")).join(""), al == null ? 1 : al);
  const withT = (c, t) => { const u = unCol(c); return u ? rgb(u[0], u[1], u[2], fin(t) ? 1 - Math.max(0, Math.min(100, t)) / 100 : u[3]) : NaN; };
  const COLORS = { aqua: "#00BCD4", black: "#363A45", blue: "#2962FF", fuchsia: "#E040FB", gray: "#787B86", green: "#4CAF50", lime: "#00E676", maroon: "#880E4F", navy: "#311B92", olive: "#808000", orange: "#FF9800", purple: "#9C27B0", red: "#F23645", silver: "#B2B5BE", teal: "#089981", white: "#FFFFFF", yellow: "#FDD835" };
  const TF = {}; let nTF = 0;
  const okTz = z => { try { new Intl.DateTimeFormat("en-US", { timeZone: z }); return true; } catch (e) { return false; } };
  function tzOff(tz, ts) { // diferencia con UTC, en ms (una consulta por hora, guardada)
    const g = /^(?:UTC|GMT)([+-]\d{1,2})(?::?(\d{2}))?$/.exec(tz); if (g) return (+g[1] + Math.sign(+g[1] || 1) * (+g[2] || 0) / 60) * 36e5; if (tz === "UTC" || tz === "GMT" || tz === "Etc/UTC") return 0;
    const h = Math.floor(ts / 36e5), k = tz + "|" + h; if (TF[k] != null) return TF[k]; if (++nTF > 6e4) { Object.keys(TF).forEach(z => delete TF[z]); nTF = 0; }
    const D = tzOff.f[tz] || (tzOff.f[tz] = okTz(tz) ? new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }) : bad(`No conozco la zona horaria «${tz}».`));
    const p = {}; D.formatToParts(h * 36e5).forEach(z => { p[z.type] = z.value; }); return (TF[k] = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute) - h * 36e5);
  }
  tzOff.f = Object.create(null);
  /* marcos como los escribe Pine: "5", "60", "240", "D", "1W", "M", "30S"; "" es el del gráfico */
  const tfParse = (s, rt) => { s = String(s == null ? "" : s); if (!s) return null; const m = /^(\d*)([SDWM]?)$/.exec(s); if (!m) { const q = /^(\d+)([smhdw])$/.exec(s); if (!q) bad(`No entiendo el marco «${s}». Ejemplos: "5", "60", "240", "D", "W".`, rt && rt.line); return { u: { s: "S", m: "", h: "", d: "D", w: "W" }[q[2]], n: +q[1] * (q[2] === "h" ? 60 : 1) }; } return { u: m[2], n: +m[1] || 1 }; };
  const tfMs = t => t.n * ({ S: 1e3, "": 6e4, D: 864e5, W: 6048e5, M: 2592e6 })[t.u];
  const tfStart = (t, ts) => { if (t.u === "M") { const d = new Date(ts), m = d.getUTCFullYear() * 12 + d.getUTCMonth(), k = Math.floor(m / t.n) * t.n; return Date.UTC(Math.floor(k / 12), k % 12, 1); } const ms = tfMs(t), o = t.u === "W" ? 3456e5 : 0; return Math.floor((ts - o) / ms) * ms + o; };
  const inSess = (sess, tz, ts) => { // "0930-1600", con días opcionales ":23456"; varias separadas por comas
    const L = ts + tzOff(tz, ts), mn = Math.floor(L / 6e4) % 1440, dw = new Date(L).getUTCDay() + 1;
    return String(sess).split(",").some(z => { const m = /^\s*(\d{2})(\d{2})-(\d{2})(\d{2})(?::([1-7]+))?\s*$/.exec(z); if (!m) bad(`No entiendo el horario «${sess}». Ejemplo: "0930-1600".`); const a = +m[1] * 60 + +m[2], b = +m[3] * 60 + +m[4], wrap = a >= b, on = wrap ? mn >= a || mn < b : mn >= a && mn < b; if (!on) return false; if (!m[5]) return true; const d = wrap && mn < b && a !== b ? (dw + 5) % 7 + 1 : dw; return m[5].includes(String(d)); });
  };
  const cap = s => { if (s.length > MAXSTR) bad("Un texto es demasiado largo (máximo 4.096 letras)."); return s; };
  function numFmt(v, f, rt) {
    if (f === "format.mintick") return v.toFixed(rt.env.digits); if (f === "format.percent") return v.toFixed(2) + "%"; if (f === "format.volume") { const a = Math.abs(v); return a >= 1e9 ? (v / 1e9).toFixed(3) + "B" : a >= 1e6 ? (v / 1e6).toFixed(3) + "M" : a >= 1e3 ? (v / 1e3).toFixed(3) + "K" : String(Math.round(v)); }
    const m = /^([^#0]*)([#0,]*)(?:\.([#0]*))?(.*)$/.exec(String(f)); if (!m || !f) return String(+v.toFixed(10)); const pct = m[4].includes("%"), d = (m[3] || "").length, mn = (m[3] || "").replace(/#/g, "").length;
    let s = (pct ? v * 100 : v).toFixed(Math.min(16, d)); if (d > mn) { const cut = d - mn; let z = 0; while (z < cut && s.endsWith("0")) { s = s.slice(0, -1); z++; } if (s.endsWith(".")) s = s.slice(0, -1); }
    let [a, b] = s.split("."); const neg = a[0] === "-"; if (neg) a = a.slice(1); a = a.padStart((m[2] || "").replace(/[^0]/g, "").length, "0"); if (m[2].includes(",")) a = a.replace(/\B(?=(\d{3})+$)/g, ","); return m[1] + (neg ? "-" : "") + a + (b ? "." + b : "") + m[4];
  }
  const toStr = (v, f, rt) => isNa(v) ? "NaN" : typeof v === "string" ? v : typeof v === "boolean" ? String(v) : typeof v === "number" ? numFmt(v, f, rt) : v instanceof Arr ? "[" + v.a.slice(0, 200).map(z => toStr(z, f, rt)).join(", ") + "]" : "";

  /* ======================= listas y dibujos ======================= */
  class Arr { constructor(a) { this.a = a; } }
  class Draw { constructor(t, o) { this.t = t; this.del = false; this.o = o; } }
  const DRAW = {
    line: { p: ["x1", "y1", "x2", "y2", "xloc", "extend", "color", "style", "width", "force_overlay"], d: { xloc: "xloc.bar_index", extend: "extend.none", color: "#2962FF", style: "line.style_solid", width: 1 } },
    label: { p: ["x", "y", "text", "xloc", "yloc", "color", "style", "textcolor", "size", "textalign", "tooltip", "text_font_family", "force_overlay"], d: { text: "", xloc: "xloc.bar_index", yloc: "yloc.price", color: "#2962FF", style: "label.style_label_down", textcolor: "#FFFFFF", size: "size.normal", textalign: "text.align_center" } },
    box: { p: ["left", "top", "right", "bottom", "border_color", "border_width", "border_style", "extend", "xloc", "bgcolor", "text", "text_size", "text_color", "text_halign", "text_valign", "text_wrap", "text_font_family", "force_overlay"], d: { border_color: "#2962FF", border_width: 1, border_style: "line.style_solid", extend: "extend.none", xloc: "xloc.bar_index", bgcolor: "#2962FF", text: "", text_size: "size.auto", text_color: "#363A45", text_halign: "text.align_center", text_valign: "text.align_center" } }
  };
  const NODRAW = new Set(["table", "linefill", "polyline"]);
  const NODRAWN = { table: "Las tablas todavía no se dibujan; lo demás sí.", linefill: "Los rellenos entre líneas dibujadas (linefill) todavía no se ven; lo demás sí.", polyline: "Las polilíneas todavía no se dibujan; lo demás sí." };

  /* ======================= lo que hay escrito sin paréntesis (close, bar_index, ta.tr…) ======================= */
  const lt = (rt, i, tz) => new Date(rt.B[i].timestamp + tzOff(tz || rt.env.tz, rt.B[i].timestamp));
  const week = d => { const z = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); z.setUTCDate(z.getUTCDate() + 4 - (z.getUTCDay() || 7)); return Math.ceil(((z - Date.UTC(z.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7); };
  const BS = { // series de las velas: (rt, i) → valor
    open: (r, i) => r.o[i], high: (r, i) => r.h[i], low: (r, i) => r.l[i], close: (r, i) => r.c[i], volume: (r, i) => r.v[i], bar_index: (r, i) => i, n: (r, i) => i, time: (r, i) => r.B[i].timestamp,
    hl2: (r, i) => (r.h[i] + r.l[i]) / 2, hlc3: (r, i) => (r.h[i] + r.l[i] + r.c[i]) / 3, ohlc4: (r, i) => (r.o[i] + r.h[i] + r.l[i] + r.c[i]) / 4, hlcc4: (r, i) => (r.h[i] + r.l[i] + 2 * r.c[i]) / 4,
    time_close: (r, i) => r.B[i].timestamp + r.env.ms, year: (r, i) => lt(r, i).getUTCFullYear(), month: (r, i) => lt(r, i).getUTCMonth() + 1, dayofmonth: (r, i) => lt(r, i).getUTCDate(), dayofweek: (r, i) => lt(r, i).getUTCDay() + 1, hour: (r, i) => lt(r, i).getUTCHours(), minute: (r, i) => lt(r, i).getUTCMinutes(), second: (r, i) => lt(r, i).getUTCSeconds(), weekofyear: (r, i) => week(lt(r, i)),
    time_tradingday: (r, i) => Math.floor(r.B[i].timestamp / 864e5) * 864e5
  };
  const SRCS = ["open", "high", "low", "close", "hl2", "hlc3", "ohlc4", "hlcc4"];
  const tfOf = rt => { const ms = rt.env.ms; return ms >= 2592e6 ? { u: "M", n: Math.round(ms / 2592e6) } : ms >= 6048e5 ? { u: "W", n: Math.round(ms / 6048e5) } : ms >= 864e5 ? { u: "D", n: Math.round(ms / 864e5) } : ms < 6e4 ? { u: "S", n: Math.round(ms / 1e3) } : { u: "", n: Math.round(ms / 6e4) }; };
  const BV = {
    na: () => NaN, timenow: () => Date.now(), last_bar_index: r => { r.usesLast = true; return r.n - 1; }, last_bar_time: r => { r.usesLast = true; return r.B[r.n - 1].timestamp; },
    "barstate.isfirst": r => r.i === 0, "barstate.islast": r => r.i === r.n - 1, "barstate.isnew": () => true, "barstate.isrealtime": r => r.i === r.n - 1, "barstate.ishistory": r => r.i < r.n - 1, "barstate.isconfirmed": r => r.i < r.n - 1, "barstate.islastconfirmedhistory": r => { r.usesLast = true; return r.i === r.n - 2; },
    "syminfo.ticker": r => r.env.sym, "syminfo.tickerid": r => r.env.sym, "syminfo.root": r => r.env.sym, "syminfo.description": r => r.env.sym, "syminfo.prefix": () => "", "syminfo.mintick": r => r.env.tick, "syminfo.pointvalue": () => 1, "syminfo.timezone": r => r.env.tz, "syminfo.currency": () => "USD", "syminfo.basecurrency": () => "", "syminfo.type": () => "", "syminfo.session": () => "session.regular", "syminfo.volumetype": () => "tick",
    tickerid: r => r.env.sym, ticker: r => r.env.sym,
    "timeframe.period": r => { const t = tfOf(r); return t.u ? (t.n > 1 ? t.n : t.u === "S" ? 1 : "") + t.u : String(t.n); }, "timeframe.multiplier": r => tfOf(r).n, "timeframe.isintraday": r => r.env.ms < 864e5, "timeframe.isminutes": r => r.env.ms < 864e5 && r.env.ms >= 6e4, "timeframe.isseconds": r => r.env.ms < 6e4, "timeframe.isdaily": r => tfOf(r).u === "D", "timeframe.isweekly": r => tfOf(r).u === "W", "timeframe.ismonthly": r => tfOf(r).u === "M", "timeframe.isdwm": r => r.env.ms >= 864e5, "timeframe.isticks": () => false,
    "math.pi": () => Math.PI, "math.e": () => Math.E, "math.phi": () => 1.618033988749895, "math.rphi": () => 0.618033988749895,
    "session.ismarket": () => true, "session.ispremarket": () => false, "session.ispostmarket": () => false, "session.isfirstbar": r => r.i === 0 || Math.floor(r.B[r.i].timestamp / 864e5) !== Math.floor(r.B[r.i - 1].timestamp / 864e5),
    "chart.bg_color": () => "#131722", "chart.fg_color": () => "#D1D4DC", "chart.is_standard": () => true,
    "dayofweek.sunday": () => 1, "dayofweek.monday": () => 2, "dayofweek.tuesday": () => 3, "dayofweek.wednesday": () => 4, "dayofweek.thursday": () => 5, "dayofweek.friday": () => 6, "dayofweek.saturday": () => 7,
    "line.all": r => new Arr(r.draws.filter(d => d.t === "line" && !d.del)), "label.all": r => new Arr(r.draws.filter(d => d.t === "label" && !d.del)), "box.all": r => new Arr(r.draws.filter(d => d.t === "box" && !d.del))
  };
  Object.keys(COLORS).forEach(k => { BV["color." + k] = () => COLORS[k]; });
  "period multiplier isintraday isdaily isweekly ismonthly isdwm".split(" ").forEach(k => { if (k !== "period" && k !== "multiplier") BV[k] = BV["timeframe." + k]; }); BV.period = BV["timeframe.period"]; BV.interval = BV["timeframe.multiplier"];
  /* palabras fijas: valen por su propio nombre */
  const ENUMS = new Set(["shape", "location", "plot", "size", "xloc", "yloc", "extend", "text", "display", "format", "hline", "position", "font", "scale", "order", "alert", "barmerge", "session", "input", "currency", "adjustment", "backadjustment", "settlement_as_close", "strategy"]);
  const V4T = new Set(["integer", "float", "bool", "string", "source", "symbol", "resolution", "session", "color", "time"]);

  /* ======================= funciones de cada vela ======================= */
  const F = Object.create(null); // nombre → { p: nombres de lo que recibe, f(rt, st, ...valores), s: guarda memoria }
  const fn = (names, p, f, s) => names.split(" ").forEach(n => { F[n] = { p: p ? p.split(" ") : [], f, s: !!s }; });
  const ta = (n, p, f) => fn("ta." + n, p, f, true);
  const put = (st, k, i, v) => { const a = st[k] || (st[k] = []); a[i] = typeof v === "boolean" ? +v : v; return a; };
  const at = (a, i) => { const v = i >= 0 ? a[i] : NaN; return v === undefined ? NaN : v; };
  const sub = (st, k) => st[k] || (st[k] = {});
  const LEN = (rt, n, min = 1) => { n = Math.trunc(n); if (!(n >= min)) bad(`La longitud tiene que ser un número a partir de ${min}.`); if (n > MAXLEN) bad(`La longitud no puede pasar de ${MAXLEN} velas.`); rt.tick(n >> 3); return n; };
  /* la última vela en la que se ejecutó esta función (puede haber huecos si está dentro de un «if») */
  const prev = (st, i) => { const L = st.$l, P = st.$p || (st.$p = []); if (L === undefined) P[i] = -1; else if (L < i) P[i] = L; else if (P[i] === undefined || L > i) { let j = i - 1; while (j >= 0 && P[j] === undefined) j--; P[i] = j; } st.$l = i; return P[i]; };
  const win = (a, i, n, f) => { if (i < n - 1) return NaN; for (let j = 0; j < n; j++) { const v = a[i - j]; if (!fin(v)) return NaN; f(v, j); } return 0; };
  const sum = (rt, st, x, n) => { n = LEN(rt, n); let t = 0; return win(put(st, "s", rt.i, x), rt.i, n, v => { t += v; }) === 0 ? t : NaN; };
  const sma = (rt, st, x, n) => { n = LEN(rt, n); return sum(rt, st, x, n) / n; };
  const emaA = (rt, st, x, n, al) => { n = LEN(rt, n); const i = rt.i, a = put(st, "s", i, x), q = prev(st, i), p = q >= 0 ? at(st.r || [], q) : NaN; let r = NaN; if (fin(x)) { if (fin(p)) r = al * x + (1 - al) * p; else { let t = 0; if (win(a, i, n, v => { t += v; }) === 0) r = t / n; } } put(st, "r", i, r); return r; };
  const ema = (rt, st, x, n) => emaA(rt, st, x, n, 2 / (Math.trunc(n) + 1)), rma = (rt, st, x, n) => emaA(rt, st, x, n, 1 / Math.trunc(n));
  const wma = (rt, st, x, n) => { n = LEN(rt, n); let t = 0; return win(put(st, "s", rt.i, x), rt.i, n, (v, j) => { t += v * (n - j); }) === 0 ? t / (n * (n + 1) / 2) : NaN; };
  const vari = (rt, st, x, n, biased) => { n = LEN(rt, n); const a = put(st, "s", rt.i, x); let t = 0, q = 0; if (win(a, rt.i, n, v => { t += v; }) !== 0) return NaN; const m = t / n; for (let j = 0; j < n; j++) q += (a[rt.i - j] - m) ** 2; return q / (biased === false ? n - 1 : n); };
  const stdev = (rt, st, x, n, b) => Math.sqrt(vari(rt, st, x, n, b));
  const ext = (rt, st, x, n, sg, bars) => { n = LEN(rt, n); const i = rt.i, a = put(st, "s", i, x); if (i < n - 1) return NaN; let m = NaN, k = NaN; for (let j = 0; j < n; j++) { const v = a[i - j]; if (fin(v) && !(sg * v <= sg * m)) { m = v; k = -j; } } return bars ? k : m; };
  const two = (x, n, d) => n === undefined ? [d, x] : [x, n]; // ta.highest(20) o ta.highest(high, 20)
  const trOf = (rt, i, first) => i ? Math.max(rt.h[i] - rt.l[i], Math.abs(rt.h[i] - rt.c[i - 1]), Math.abs(rt.l[i] - rt.c[i - 1])) : first ? rt.h[i] - rt.l[i] : NaN;
  const atr = (rt, st, n) => rma(rt, st, trOf(rt, rt.i, true), n);
  const chg = (rt, st, x, n) => { n = n === undefined ? 1 : Math.trunc(n); const i = rt.i, a = put(st, "s", i, x); const p = at(a, i - n); return typeof x === "boolean" ? !isNa(p) && !!p !== x : x - p; };
  const linreg = (rt, st, x, n, off) => { n = LEN(rt, n); let sx = 0, sy = 0, sxy = 0, sxx = 0; if (win(put(st, "s", rt.i, x), rt.i, n, (y, j) => { const z = n - 1 - j; sx += z; sy += y; sxy += z * y; sxx += z * z; }) !== 0) return NaN; const sl = (n * sxy - sx * sy) / (n * sxx - sx * sx || 1); return (sy - sl * sx) / n + sl * (n - 1 - (off || 0)); };
  const cum = (rt, st, x) => { const i = rt.i, q = prev(st, i), r = (q >= 0 ? at(st.r, q) || 0 : 0) + (fin(x) ? x : 0); put(st, "r", i, r); return r; };
  const cross = (rt, st, a, b, d) => { const i = rt.i, A = put(st, "a", i, a), B = put(st, "b", i, b), x = at(A, i - 1), y = at(B, i - 1); if (!fin(a) || !fin(b) || !fin(x) || !fin(y)) return false; return (d >= 0 && a > b && x <= y) || (d <= 0 && a < b && x >= y); };
  const sorted = (rt, st, x, n) => { n = LEN(rt, n); rt.tick(n); const L = []; return win(put(st, "s", rt.i, x), rt.i, n, v => L.push(v)) === 0 ? L.sort((p, q) => p - q) : null; };
  const pivot = (rt, st, x, L, R, sg) => { const i = rt.i, a = put(st, "s", i, x); L = LEN(rt, L, 0); R = LEN(rt, R, 0); const c = i - R, v = at(a, c); if (c - L < 0 || !fin(v)) return NaN; for (let j = 1; j <= L; j++) { const w = at(a, c - j); if (!fin(w) || sg * w > sg * v) return NaN; } for (let j = 1; j <= R; j++) { const w = at(a, c + j); if (!fin(w) || sg * w >= sg * v) return NaN; } return v; };
  const maBy = (rt, st, x, n, exp) => exp === false ? sma(rt, st, x, n) : ema(rt, st, x, n);
  ta("sma", "source length", sma); ta("ema", "source length", ema); ta("rma", "source length", rma); ta("wma", "source length", wma);
  ta("vwma", "source length", (rt, st, x, n) => { const v = rt.v[rt.i]; return sma(rt, sub(st, "a"), x * v, n) / sma(rt, sub(st, "b"), v, n); });
  ta("hma", "source length", (rt, st, x, n) => wma(rt, sub(st, "c"), 2 * wma(rt, sub(st, "a"), x, Math.max(1, Math.floor(n / 2))) - wma(rt, sub(st, "b"), x, n), Math.max(1, Math.round(Math.sqrt(n)))));
  ta("swma", "source", (rt, st, x) => { const i = rt.i, a = put(st, "s", i, x); return at(a, i - 3) / 6 + at(a, i - 2) / 3 + at(a, i - 1) / 3 + x / 6; });
  ta("alma", "series length offset sigma floor", (rt, st, x, n, off, sig) => { n = LEN(rt, n); const m = off * (n - 1), s = n / sig; let t = 0, w = 0; return win(put(st, "s", rt.i, x), rt.i, n, (v, j) => { const k = Math.exp(-((n - 1 - j - m) ** 2) / (2 * s * s)); t += v * k; w += k; }) === 0 ? t / w : NaN; });
  ta("linreg", "source length offset", linreg); ta("stdev", "source length biased", stdev); ta("variance", "source length biased", vari); fn("math.sum", "source length", sum, true);
  ta("dev", "source length", (rt, st, x, n) => { const m = sma(rt, sub(st, "m"), x, n), a = put(st, "s", rt.i, x); if (!fin(m)) return NaN; let q = 0; n = Math.trunc(n); for (let j = 0; j < n; j++) q += Math.abs(a[rt.i - j] - m); return q / n; });
  ta("highest", "source length", (rt, st, x, n) => { [x, n] = two(x, n, rt.h[rt.i]); return ext(rt, st, x, n, 1); }); ta("lowest", "source length", (rt, st, x, n) => { [x, n] = two(x, n, rt.l[rt.i]); return ext(rt, st, x, n, -1); });
  ta("highestbars", "source length", (rt, st, x, n) => { [x, n] = two(x, n, rt.h[rt.i]); return ext(rt, st, x, n, 1, true); }); ta("lowestbars", "source length", (rt, st, x, n) => { [x, n] = two(x, n, rt.l[rt.i]); return ext(rt, st, x, n, -1, true); });
  ta("rsi", "source length", (rt, st, x, n) => { const d = chg(rt, sub(st, "d"), x), u = rma(rt, sub(st, "u"), Math.max(d, 0), n), w = rma(rt, sub(st, "w"), -Math.min(d, 0), n); return !fin(u) || !fin(w) ? NaN : w === 0 ? 100 : u === 0 ? 0 : 100 - 100 / (1 + u / w); });
  ta("macd", "source fastlen slowlen siglen", (rt, st, x, a, b, s) => { const m = ema(rt, sub(st, "a"), x, a) - ema(rt, sub(st, "b"), x, b), g = ema(rt, sub(st, "s"), m, s); return [m, g, m - g]; });
  ta("stoch", "source high low length", (rt, st, x, h, l, n) => { const a = ext(rt, sub(st, "h"), h, n, 1), b = ext(rt, sub(st, "l"), l, n, -1); return a === b ? NaN : 100 * (x - b) / (a - b); });
  ta("cci", "source length", (rt, st, x, n) => { const m = sma(rt, sub(st, "a"), x, n), d = F["ta.dev"].f(rt, sub(st, "b"), x, n); return d ? (x - m) / (0.015 * d) : NaN; });
  ta("mfi", "series length", (rt, st, x, n) => { const d = chg(rt, sub(st, "d"), x), v = rt.v[rt.i], u = sum(rt, sub(st, "u"), d <= 0 ? 0 : v * x, n), w = sum(rt, sub(st, "w"), d >= 0 ? 0 : v * x, n); return !fin(u) || !fin(w) ? NaN : 100 - 100 / (1 + u / w); });
  ta("tr", "handle_na", (rt, st, h) => trOf(rt, rt.i, h === true)); ta("atr", "length", atr);
  const bb = (rt, st, x, n, m) => { const b = sma(rt, sub(st, "a"), x, n), d = m * stdev(rt, sub(st, "b"), x, n); return [b, b + d, b - d]; };
  ta("bb", "series length mult", bb); ta("bbw", "series length mult", (rt, st, x, n, m) => { const [b, u, l] = bb(rt, st, x, n, m); return (u - l) / b; });
  const kc = (rt, st, x, n, m, tr) => { const b = ema(rt, sub(st, "a"), x, n), r = ema(rt, sub(st, "b"), tr === false ? rt.h[rt.i] - rt.l[rt.i] : trOf(rt, rt.i, true), n); return [b, b + r * m, b - r * m]; };
  ta("kc", "series length mult useTrueRange", kc); ta("kcw", "series length mult useTrueRange", (rt, st, x, n, m, t) => { const [b, u, l] = kc(rt, st, x, n, m, t); return (u - l) / b; });
  ta("dmi", "diLength adxSmoothing", (rt, st, n, s) => { const i = rt.i, up = i ? rt.h[i] - rt.h[i - 1] : NaN, dn = i ? rt.l[i - 1] - rt.l[i] : NaN, t = rma(rt, sub(st, "t"), trOf(rt, i, false), n);
    const fx = (k, v) => { const r = 100 * rma(rt, sub(st, k), v, n) / t, q = sub(st, k + "f"), p = prev(q, i), z = fin(r) ? r : p >= 0 ? at(q.r, p) : NaN; put(q, "r", i, z); return z; };
    const a = fx("p", !i ? NaN : up > dn && up > 0 ? up : 0), b = fx("m", !i ? NaN : dn > up && dn > 0 ? dn : 0), z = a + b; return [a, b, 100 * rma(rt, sub(st, "x"), Math.abs(a - b) / (z === 0 ? 1 : z), s)]; });
  ta("supertrend", "factor atrPeriod", (rt, st, k, n) => {
    const i = rt.i, a = atr(rt, sub(st, "a"), n), m = (rt.h[i] + rt.l[i]) / 2, q = prev(st, i), P = q >= 0 && st.r[q] ? st.r[q] : null, pc = i ? rt.c[i - 1] : rt.c[i]; let lo = m - k * a, hi = m + k * a, dir = 1;
    if (!fin(a)) { put(st, "r", i, null); return [NaN, 1]; }
    if (P) { lo = lo > P.lo || pc < P.lo ? lo : P.lo; hi = hi < P.hi || pc > P.hi ? hi : P.hi; dir = P.t === P.hi ? (rt.c[i] > hi ? -1 : 1) : (rt.c[i] < lo ? 1 : -1); }
    const t = dir === -1 ? lo : hi; put(st, "r", i, { lo, hi, t }); return [t, dir]; });
  ta("sar", "start inc max", (rt, st, s, inc, mx) => { // paso a paso, como su código de referencia
    const i = rt.i, { h, l, c } = rt; if (i < 1) return NaN; let z = i > 1 && st.r ? st.r[i - 1] : null, f = false; let res, mm, acc, up;
    if (!z) { up = c[i] > c[i - 1]; mm = up ? h[i] : l[i]; res = up ? l[i - 1] : h[i - 1]; f = true; acc = s; } else ({ res, mm, acc, up } = z);
    res += acc * (mm - res);
    if (up) { if (res > l[i]) { f = true; up = false; res = Math.max(h[i], mm); mm = l[i]; acc = s; } } else if (res < h[i]) { f = true; up = true; res = Math.min(l[i], mm); mm = h[i]; acc = s; }
    if (!f) { if (up) { if (h[i] > mm) { mm = h[i]; acc = Math.min(acc + inc, mx); } } else if (l[i] < mm) { mm = l[i]; acc = Math.min(acc + inc, mx); } }
    if (up) { res = Math.min(res, l[i - 1]); if (i > 1) res = Math.min(res, l[i - 2]); } else { res = Math.max(res, h[i - 1]); if (i > 1) res = Math.max(res, h[i - 2]); }
    put(st, "r", i, { res, mm, acc, up }); return res; });
  ta("cross", "source1 source2", (rt, st, a, b) => cross(rt, st, a, b, 0)); ta("crossover", "source1 source2", (rt, st, a, b) => cross(rt, st, a, b, 1)); ta("crossunder", "source1 source2", (rt, st, a, b) => cross(rt, st, a, b, -1));
  ta("change", "source length", chg); ta("mom", "source length", chg); ta("roc", "source length", (rt, st, x, n) => { const p = at(put(st, "s", rt.i, x), rt.i - LEN(rt, n)); return 100 * (x - p) / p; });
  ta("cum", "source", cum);
  ta("barssince", "condition", (rt, st, c) => { const i = rt.i, q = prev(st, i), l = truthy(c) ? i : q >= 0 ? at(st.r, q) : NaN; put(st, "r", i, l); return i - l; });
  ta("valuewhen", "condition source occurrence", (rt, st, c, x, n) => { const i = rt.i, q = prev(st, i), h = truthy(c) ? { v: x, b: q >= 0 ? st.r[q] : null } : q >= 0 ? st.r[q] : null; put(st, "r", i, h); let z = h; for (let k = 0; z && k < (n || 0); k++) { z = z.b; rt.tick(1); } return z ? z.v : NaN; });
  ta("pivothigh", "source leftbars rightbars", (rt, st, x, a, b) => b === undefined ? pivot(rt, st, rt.h[rt.i], x, a, 1) : pivot(rt, st, x, a, b, 1)); ta("pivotlow", "source leftbars rightbars", (rt, st, x, a, b) => b === undefined ? pivot(rt, st, rt.l[rt.i], x, a, -1) : pivot(rt, st, x, a, b, -1));
  const trend = (rt, st, x, n, sg) => { const a = put(st, "s", rt.i, x); n = LEN(rt, n); for (let j = 1; j <= n; j++) { const v = at(a, rt.i - j); if (!fin(v) || !(sg * x > sg * v)) return false; } return true; };
  ta("rising", "source length", (rt, st, x, n) => trend(rt, st, x, n, 1)); ta("falling", "source length", (rt, st, x, n) => trend(rt, st, x, n, -1));
  ta("percentrank", "source length", (rt, st, x, n) => { n = LEN(rt, n); const a = put(st, "s", rt.i, x); let k = 0; for (let j = 1; j <= n; j++) { const v = at(a, rt.i - j); if (!fin(v)) return NaN; if (v <= x) k++; } return 100 * k / n; });
  ta("percentile_nearest_rank", "source length percentage", (rt, st, x, n, p) => { const L = sorted(rt, st, x, n); return L ? L[Math.max(0, Math.ceil(p / 100 * L.length) - 1)] : NaN; });
  const lin = (L, p) => { const k = p / 100 * L.length - .5, a = Math.max(0, Math.min(L.length - 1, Math.floor(k))), b = Math.max(0, Math.min(L.length - 1, a + (k < 0 ? 0 : 1))); return L[a] + (L[b] - L[a]) * Math.max(0, k - a); };
  ta("percentile_linear_interpolation", "source length percentage", (rt, st, x, n, p) => { const L = sorted(rt, st, x, n); return L ? lin(L, p) : NaN; });
  const med = L => L.length ? (L.length % 2 ? L[(L.length - 1) / 2] : (L[L.length / 2 - 1] + L[L.length / 2]) / 2) : NaN, modeOf = L => { let b = NaN, m = 0; for (let j = 0; j < L.length;) { let k = j; while (k < L.length && L[k] === L[j]) k++; if (k - j > m) { m = k - j; b = L[j]; } j = k; } return b; };
  ta("median", "source length", (rt, st, x, n) => { const L = sorted(rt, st, x, n); return L ? med(L) : NaN; }); ta("mode", "source length", (rt, st, x, n) => { const L = sorted(rt, st, x, n); return L ? modeOf(L) : NaN; });
  ta("range", "source length", (rt, st, x, n) => ext(rt, sub(st, "a"), x, n, 1) - ext(rt, sub(st, "b"), x, n, -1));
  ta("correlation", "source1 source2 length", (rt, st, x, y, n) => { const a = sma(rt, sub(st, "a"), x, n), b = sma(rt, sub(st, "b"), y, n), c = sma(rt, sub(st, "c"), x * y, n); return (c - a * b) / (stdev(rt, sub(st, "d"), x, n) * stdev(rt, sub(st, "e"), y, n)); });
  ta("cog", "source length", (rt, st, x, n) => { let t = 0, u = 0; n = LEN(rt, n); return win(put(st, "s", rt.i, x), rt.i, n, (v, j) => { t += v; u += v * (j + 1); }) === 0 ? -u / t : NaN; });
  ta("cmo", "series length", (rt, st, x, n) => { const d = chg(rt, sub(st, "d"), x), a = sum(rt, sub(st, "a"), d >= 0 ? d : d < 0 ? 0 : NaN, n), b = sum(rt, sub(st, "b"), d >= 0 ? 0 : -d, n); return 100 * (a - b) / (a + b); });
  ta("tsi", "source short_length long_length", (rt, st, x, a, b) => { const d = chg(rt, sub(st, "d"), x), f = (k, v) => ema(rt, sub(st, k + "2"), ema(rt, sub(st, k + "1"), v, b), a); return f("p", d) / f("q", Math.abs(d)); });
  ta("wpr", "length", (rt, st, n) => { const i = rt.i, a = ext(rt, sub(st, "a"), rt.h[i], n, 1), b = ext(rt, sub(st, "b"), rt.l[i], n, -1); return 100 * (rt.c[i] - a) / (a - b); });
  ta("vwap", "source anchor stdev_mult", (rt, st, x, an, k) => { const i = rt.i, D = 864e5; if (x === undefined) x = BS.hlc3(rt, i); const q = prev(st, i), nw = an === undefined ? !i || Math.floor(rt.B[i].timestamp / D) !== Math.floor(rt.B[i - 1].timestamp / D) : truthy(an), p = nw || q < 0 ? [0, 0, 0] : st.r[q], v = rt.v[i], z = fin(x) ? [p[0] + x * v, p[1] + v, p[2] + x * x * v] : p; put(st, "r", i, z); const w = z[0] / z[1]; if (k === undefined) return w; const s = Math.sqrt(Math.max(0, z[2] / z[1] - w * w)); return [w, w + s * k, w - s * k]; });
  const mfm = (rt, i) => { const { h, l, c } = rt; return h[i] === l[i] ? 0 : (2 * c[i] - l[i] - h[i]) / (h[i] - l[i]); }, pch = (rt, i) => i ? rt.c[i] - rt.c[i - 1] : NaN;
  ta("obv", "", (rt, st) => cum(rt, st, Math.sign(pch(rt, rt.i)) * rt.v[rt.i])); ta("accdist", "", (rt, st) => cum(rt, st, mfm(rt, rt.i) * rt.v[rt.i])); ta("pvt", "", (rt, st) => cum(rt, st, rt.i ? pch(rt, rt.i) / rt.c[rt.i - 1] * rt.v[rt.i] : NaN)); ta("iii", "", rt => mfm(rt, rt.i) / rt.v[rt.i]);
  ta("wvad", "", rt => { const i = rt.i; return (rt.c[i] - rt.o[i]) / (rt.h[i] - rt.l[i]) * rt.v[i]; }); ta("wad", "", (rt, st) => { const i = rt.i, d = pch(rt, i); return cum(rt, st, d > 0 ? rt.c[i] - Math.min(rt.l[i], rt.c[i - 1]) : d < 0 ? rt.c[i] - Math.max(rt.h[i], rt.c[i - 1]) : 0); });
  const vi = sg => (rt, st) => { const i = rt.i, q = prev(st, i), p = q >= 0 ? at(st.r, q) : 1, r = i && sg * rt.v[i] > sg * rt.v[i - 1] ? p * (1 + pch(rt, i) / rt.c[i - 1]) : p; put(st, "r", i, r); return r; }; ta("nvi", "", vi(-1)); ta("pvi", "", vi(1));
  ta("max", "source", (rt, st, x) => { const q = prev(st, rt.i), p = q >= 0 ? at(st.r, q) : NaN, r = fin(p) && !(x > p) ? p : x; put(st, "r", rt.i, r); return r; }); ta("min", "source", (rt, st, x) => { const q = prev(st, rt.i), p = q >= 0 ? at(st.r, q) : NaN, r = fin(p) && !(x < p) ? p : x; put(st, "r", rt.i, r); return r; });
  "tr obv accdist pvt iii wvad wad nvi pvi vwap".split(" ").forEach(k => { BV["ta." + k] = { call: "ta." + k }; });

  const m1 = (n, f) => fn("math." + n, "number", (rt, st, x) => isNa(x) ? NaN : f(x));
  "abs acos asin atan ceil cos exp floor sign sin sqrt tan".split(" ").forEach(k => m1(k, Math[k])); m1("log", Math.log); m1("log10", Math.log10); m1("todegrees", x => x * 180 / Math.PI); m1("toradians", x => x * Math.PI / 180);
  fn("math.pow", "base exponent", (rt, st, a, b) => Math.pow(a, b)); fn("math.max", "...", (rt, st, ...a) => a.some(isNa) ? NaN : Math.max(...a)); fn("math.min", "...", (rt, st, ...a) => a.some(isNa) ? NaN : Math.min(...a)); fn("math.avg", "...", (rt, st, ...a) => a.reduce((x, y) => x + y, 0) / a.length);
  const round = (x, p) => { if (!fin(x)) return NaN; const k = Math.pow(10, Math.max(0, Math.min(15, Math.trunc(p) || 0))); return Math.sign(x) * Math.round(Math.abs(x) * k + 1e-9) / k; };
  fn("math.round", "number precision", (rt, st, x, p) => round(x, p)); fn("math.round_to_mintick", "number", (rt, st, x) => fin(x) ? +(Math.round(x / rt.env.tick) * rt.env.tick).toFixed(rt.env.digits) : NaN);
  fn("math.random", "min max seed", (rt, st, a, b) => { const i = rt.i; let z = (i + 1) * 2654435761 >>> 0; z ^= z >>> 15; z = Math.imul(z, 2246822519) >>> 0; z ^= z >>> 13; const r = (z >>> 0) / 4294967296; a = a === undefined ? 0 : a; return a + r * ((b === undefined ? 1 : b) - a); });
  fn("na", "x", (rt, st, x) => isNa(x)); fn("nz", "source replacement", (rt, st, x, y) => isNa(x) ? (y === undefined ? 0 : y) : x); fn("iff", "condition then _else", (rt, st, c, a, b) => truthy(c) ? a : b);
  fn("fixnan", "source", (rt, st, x) => { const q = prev(st, rt.i), r = isNa(x) ? (q >= 0 ? at(st.r, q) : NaN) : x; put(st, "r", rt.i, r); return r; }, true);
  fn("int", "x", (rt, st, x) => isNa(x) ? NaN : Math.trunc(x)); fn("float", "x", (rt, st, x) => isNa(x) ? NaN : +x); fn("bool", "x", (rt, st, x) => truthy(x)); fn("string color line label box", "x", (rt, st, x) => x);
  fn("color.new", "color transp", (rt, st, c, t) => withT(c, t)); fn("color.rgb", "red green blue transp", (rt, st, r, g, b, t) => [r, g, b].some(isNa) ? NaN : rgb(r, g, b, fin(t) ? 1 - Math.max(0, Math.min(100, t)) / 100 : 1));
  fn("color.from_gradient", "value bottom_value top_value bottom_color top_color", (rt, st, v, a, b, x, y) => { const p = unCol(x), q = unCol(y); if (!fin(v) || !p || !q) return NaN; const k = a === b ? 1 : Math.max(0, Math.min(1, (v - a) / (b - a))), m = j => p[j] + (q[j] - p[j]) * k; return rgb(m(0), m(1), m(2), m(3)); });
  ["r", "g", "b"].forEach((k, j) => fn("color." + k, "color", (rt, st, c) => { const u = unCol(c); return u ? u[j] : NaN; })); fn("color.t", "color", (rt, st, c) => { const u = unCol(c); return u ? Math.round((1 - u[3]) * 100) : NaN; });
  const S = (n, p, f) => fn("str." + n, p, (rt, st, ...a) => { const r = f(...a.map(v => typeof v === "string" ? v : isNa(v) ? undefined : v)); return typeof r === "string" ? cap(r) : r; }), sx = v => v === undefined ? "" : String(v);
  fn("str.tostring tostring", "value format", (rt, st, v, f) => cap(toStr(v, f === undefined ? "" : f, rt)));
  fn("str.format", "formatString ...", (rt, st, f, ...a) => cap(String(f).replace(/\{(\d+)(?:,\s*(\w+)(?:,\s*([^}]*))?)?\}/g, (m, k, ty, fm) => { const v = a[+k]; return toStr(v, ty === "number" ? (fm === "integer" ? "#" : fm === "percent" ? "#%" : fm || "#.###") : typeof v === "number" ? "#.###" : "", rt); })));
  fn("str.format_time", "time format timezone", (rt, st, t, f, z) => { if (!fin(t)) return ""; const d = new Date(t + tzOff(z || rt.env.tz, t)), p = (v, n) => String(v).padStart(n, "0"); return String(f || "yyyy-MM-dd'T'HH:mm:ss").replace(/'([^']*)'|yyyy|yy|MM|dd|HH|mm|ss/g, (m, q) => q !== undefined ? q : m === "yyyy" ? d.getUTCFullYear() : m === "yy" ? p(d.getUTCFullYear() % 100, 2) : m === "MM" ? p(d.getUTCMonth() + 1, 2) : m === "dd" ? p(d.getUTCDate(), 2) : m === "HH" ? p(d.getUTCHours(), 2) : m === "mm" ? p(d.getUTCMinutes(), 2) : p(d.getUTCSeconds(), 2)); });
  S("length", "string", s => sx(s).length); S("contains", "source str", (s, x) => sx(s).includes(sx(x))); S("pos", "source str", (s, x) => { const k = sx(s).indexOf(sx(x)); return k < 0 ? NaN : k; }); S("substring", "source begin_pos end_pos", (s, a, b) => sx(s).slice(a, b)); S("startswith", "source str", (s, x) => sx(s).startsWith(sx(x))); S("endswith", "source str", (s, x) => sx(s).endsWith(sx(x)));
  S("upper", "source", s => sx(s).toUpperCase()); S("lower", "source", s => sx(s).toLowerCase()); S("trim", "source", s => sx(s).trim()); S("tonumber", "string", s => { const v = parseFloat(s); return isFinite(v) ? v : NaN; });
  S("replace_all", "source target replacement", (s, a, b) => { s = sx(s); a = sx(a); b = sx(b); if (!a) return s; const L = s.split(a); if (s.length + L.length * b.length > MAXSTR * 2) cap("x".repeat(MAXSTR + 1)); return L.join(b); }); S("replace", "source target replacement occurrence", (s, a, b, n) => { s = sx(s); a = sx(a); let k = -1; for (let j = 0; j <= (n || 0); j++) { k = s.indexOf(a, k + 1); if (k < 0) return s; } return s.slice(0, k) + sx(b) + s.slice(k + a.length); });
  S("repeat", "source repeat separator", (s, n, z) => { s = sx(s); z = sx(z); n = Math.max(0, Math.trunc(n) || 0); if (n * (s.length + z.length) > MAXSTR) bad("Un texto es demasiado largo (máximo 4.096 letras)."); return Array(n).fill(s).join(z); });
  fn("str.split", "string separator", (rt, st, s, z) => new Arr(sx(s).split(sx(z))));
  /* horas */
  fn("time time_close", "timeframe session timezone", (rt, st, tf, se, tz) => { const ts = rt.B[rt.i].timestamp; if (typeof se === "string" && se && se !== "24x7" && !inSess(se, tz || rt.env.tz, ts)) return NaN; const t = tfParse(tf, rt); return t ? tfStart(t, ts) : ts; });
  F.time_close = { p: F.time.p, s: false, f: (rt, st, tf, se, tz) => { const a = F.time.f(rt, st, tf, se, tz), t = tfParse(tf, rt); return a + (t ? tfMs(t) : rt.env.ms); } };
  fn("timeframe.change", "timeframe", (rt, st, tf) => { const t = tfParse(tf, rt), i = rt.i; return i > 0 && (!t || tfStart(t, rt.B[i].timestamp) !== tfStart(t, rt.B[i - 1].timestamp)); }); fn("timeframe.in_seconds", "timeframe", (rt, st, tf) => { const t = tfParse(tf, rt); return (t ? tfMs(t) : rt.env.ms) / 1e3; });
  const dt = (n, g) => fn(n, "time timezone", (rt, st, t, z) => fin(t) ? g(new Date(t + tzOff(z || rt.env.tz, t))) : NaN); dt("year", d => d.getUTCFullYear()); dt("month", d => d.getUTCMonth() + 1); dt("dayofmonth", d => d.getUTCDate()); dt("dayofweek", d => d.getUTCDay() + 1); dt("hour", d => d.getUTCHours()); dt("minute", d => d.getUTCMinutes()); dt("second", d => d.getUTCSeconds()); dt("weekofyear", week);
  fn("timestamp", "...", (rt, st, ...a) => { if (a.length === 1 && typeof a[0] === "string") { const v = Date.parse(/\d{2}:\d{2}.*([+-]\d{2}:?\d{2}|Z)$/.test(a[0]) ? a[0] : a[0] + " UTC"); return isFinite(v) ? v : bad(`No entiendo la fecha «${a[0]}». Ejemplo: "2026-12-31".`); } const tz = typeof a[0] === "string" ? a.shift() : rt.env.tz, u = Date.UTC(a[0], a[1] - 1, a[2], a[3] || 0, a[4] || 0, a[5] || 0); return u - tzOff(tz, u - tzOff(tz, u)); });
  /* listas */
  const ar = (n, p, f) => { F["array." + n] = { p: p ? p.split(" ") : [], arr: true, f: (rt, st, A, ...a) => { if (!(A instanceof Arr)) bad(`«array.${n}» necesita una lista.`); rt.tick(A.a.length >> 4); return f(A.a, a, rt, A); } }; };
  const mkArr = (rt, n, v) => { n = n === undefined ? 0 : Math.trunc(n); if (!(n >= 0) || n > MAXARR) bad("El tamaño de la lista no vale (de 0 a 100.000)."); rt.tick(n >> 4); return new Arr(new Array(n).fill(v === undefined ? NaN : v)); };
  "new new_int new_float new_bool new_string new_color new_line new_label new_box new_table new_linefill".split(" ").forEach(k => { F["array." + k] = { p: ["size", "initial_value"], mut: true, f: (rt, st, n, v) => mkArr(rt, n, v) }; }); F["array.from"] = { p: ["..."], mut: true, f: (rt, st, ...a) => new Arr(a) };
  const idx = (a, i, x) => { i = Math.trunc(i); if (i < 0) i += a.length; if (!(i >= 0 && i < a.length + (x || 0))) bad(`Pides el puesto ${isNaN(i) ? "na" : i} de una lista que tiene ${a.length}.`); return i; }, nums = a => a.filter(fin), grow = a => { if (a.length >= MAXARR) bad("Una lista no puede pasar de 100.000 cosas."); };
  ar("get", "id index", (a, [i]) => a[idx(a, i)]); ar("set", "id index value", (a, [i, v]) => { a[idx(a, i)] = v; }); ar("size", "id", a => a.length); ar("push", "id value", (a, [v]) => { grow(a); a.push(v); }); ar("unshift", "id value", (a, [v], rt) => { grow(a); rt.tick(a.length >> 3); a.unshift(v); });
  const some = a => { if (!a.length) bad("La lista está vacía: mira antes si tiene algo (array.size)."); }; ar("pop", "id", a => { some(a); return a.pop(); }); ar("shift", "id", a => { some(a); return a.shift(); }); ar("first", "id", a => { some(a); return a[0]; }); ar("last", "id", a => { some(a); return a[a.length - 1]; });
  ar("clear", "id", a => { a.length = 0; }); ar("insert", "id index value", (a, [i, v]) => { grow(a); a.splice(idx(a, i, 1), 0, v); }); ar("remove", "id index", (a, [i]) => a.splice(idx(a, i), 1)[0]); ar("fill", "id value index_from index_to", (a, [v, x, y]) => { a.fill(v, x, y); }); ar("reverse", "id", a => { a.reverse(); });
  ar("copy", "id", a => new Arr(a.slice())); ar("slice", "id index_from index_to", (a, [x, y]) => new Arr(a.slice(x, y))); ar("concat", "id1 id2", (a, [b], rt, A) => { if (b instanceof Arr) { if (a.length + b.a.length > MAXARR) bad("Una lista no puede pasar de 100.000 cosas."); b.a.slice().forEach(v => a.push(v)); } return A; });
  ar("includes", "id value", (a, [v]) => a.includes(v)); ar("indexof", "id value", (a, [v]) => a.indexOf(v)); ar("lastindexof", "id value", (a, [v]) => a.lastIndexOf(v)); ar("join", "id separator", (a, [z], rt) => { let s = ""; for (let i = 0; i < a.length; i++) s = cap(s + (i ? sx(z) : "") + toStr(a[i], "", rt)); return s; });
  const ord = d => (x, y) => (x < y ? -1 : x > y ? 1 : 0) * d; ar("sort", "id order", (a, [o]) => { a.sort(ord(o === "order.descending" ? -1 : 1)); }); ar("sort_indices", "id order", (a, [o]) => new Arr(a.map((_, i) => i).sort((i, j) => ord(o === "order.descending" ? -1 : 1)(a[i], a[j]))));
  const red = (a, f) => { let r = NaN; for (const v of a) if (fin(v) && !(f(r, v))) r = v; return r; }; ar("max", "id nth", (a, [n]) => n ? nums(a).sort(ord(-1))[n] : red(a, (r, v) => r >= v)); ar("min", "id nth", (a, [n]) => n ? nums(a).sort(ord(1))[n] : red(a, (r, v) => r <= v));
  const tot = a => nums(a).reduce((x, y) => x + y, 0), mean = a => { const L = nums(a); return L.length ? tot(L) / L.length : NaN; }, varr = (a, b) => { const L = nums(a), m = mean(L); return L.length ? L.reduce((s, v) => s + (v - m) ** 2, 0) / (b === false ? L.length - 1 : L.length) : NaN; };
  ar("sum", "id", tot); ar("avg", "id", mean); ar("variance", "id biased", (a, [b]) => varr(a, b)); ar("stdev", "id biased", (a, [b]) => Math.sqrt(varr(a, b))); ar("range", "id", a => F["array.max"].f({ tick() {} }, 0, new Arr(a)) - F["array.min"].f({ tick() {} }, 0, new Arr(a))); ar("median", "id", a => med(nums(a).sort(ord(1)))); ar("mode", "id", a => modeOf(nums(a).sort(ord(1)))); ar("percentile_linear_interpolation", "id percentage", (a, [p]) => { const L = nums(a).sort(ord(1)); return L.length ? lin(L, p) : NaN; }); ar("percentile_nearest_rank", "id percentage", (a, [p]) => { const L = nums(a).sort(ord(1)); return L.length ? L[Math.max(0, Math.ceil(p / 100 * L.length) - 1)] : NaN; });
  /* dibujos */
  Object.keys(DRAW).forEach(t => {
    const D = DRAW[t], P = "id ";
    F[t + ".new"] = { p: D.p, mut: true, f: (rt, st, ...a) => { const o = Object.assign({}, D.d); D.p.forEach((k, j) => { if (a[j] !== undefined) o[k] = a[j]; }); const d = new Draw(t, o); d.b = rt.i; rt.draws.push(d); const lim = rt.lim[t]; if (++rt.nd[t] > lim) { const z = rt.draws.findIndex(x => x.t === t && !x.del); if (z >= 0) { rt.draws[z].del = true; rt.draws.splice(z, 1); rt.nd[t]--; } } return d; } };
    const on = (n, p, f) => { F[t + "." + n] = { p: (P + p).trim().split(" "), mut: true, f: (rt, st, d, ...a) => d instanceof Draw && !d.del ? f(d, a, rt) : n[0] === "g" ? NaN : undefined }; };
    on("delete", "", (d, a, rt) => { d.del = true; rt.nd[t]--; const z = rt.draws.indexOf(d); if (z >= 0) rt.draws.splice(z, 1); }); on("copy", "", (d, a, rt) => F[t + ".new"].f(rt, 0, ...D.p.map(k => d.o[k])));
    D.p.forEach(k => { on("set_" + k, k, (d, [v]) => { d.o[k] = v; }); on("get_" + k, "", d => d.o[k] === undefined ? NaN : d.o[k]); });
    if (t === "line") { on("set_xy1", "x y", (d, [x, y]) => { d.o.x1 = x; d.o.y1 = y; }); on("set_xy2", "x y", (d, [x, y]) => { d.o.x2 = x; d.o.y2 = y; }); on("get_price", "x", (d, [x]) => d.o.y1 + (d.o.y2 - d.o.y1) * (x - d.o.x1) / (d.o.x2 - d.o.x1)); on("set_xloc", "x1 x2 xloc", (d, [a, b, x]) => Object.assign(d.o, { x1: a, x2: b, xloc: x })); }
    if (t === "label") { on("set_xy", "x y", (d, [x, y]) => { d.o.x = x; d.o.y = y; }); on("set_xloc", "x xloc", (d, [x, l]) => Object.assign(d.o, { x, xloc: l })); }
    if (t === "box") { on("set_lefttop", "left top", (d, [x, y]) => { d.o.left = x; d.o.top = y; }); on("set_rightbottom", "right bottom", (d, [x, y]) => { d.o.right = x; d.o.bottom = y; }); }
  });
  fn("runtime.error", "message", (rt, st, m) => bad(String(m).slice(0, 200))); fn("max_bars_back", "var num", () => undefined); fn("log.info log.warning log.error alert alertcondition", "...", () => undefined);
  /* nombres de las versiones 3 y 4 (sin «ta.», «math.» ni «str.») */
  const OLD = Object.create(null); Object.keys(F).forEach(k => { const m = /^(ta|math)\.(\w+)$/.exec(k); if (m && !F[m[2]] && !["range", "tr"].includes(m[2])) OLD[m[2]] = k; }); OLD.tr = "ta.tr"; OLD.max = "math.max"; OLD.min = "math.min";
  ["obv", "accdist", "vwap", "tr"].forEach(k => { if (!BV[k]) BV[k] = BV["ta." + k]; });

  /* ======================= lo que se ve: plot, hline, fill… (cada llamada escrita es una salida) ======================= */
  const OUT = {
    plot: "series title color linewidth style trackprice histbase offset join editable show_last display format precision force_overlay linestyle transp",
    plotshape: "series title style location color offset text textcolor editable size show_last display format precision force_overlay transp",
    plotchar: "series title char location color offset text textcolor editable size show_last display format precision force_overlay transp",
    hline: "price title color linestyle linewidth editable display", fill: "a b color title editable show_last fillgaps display transp",
    bgcolor: "color offset editable show_last title display force_overlay transp", barcolor: "color offset editable show_last title display"
  };
  const HEAD = "title shorttitle overlay format precision scale max_bars_back timeframe timeframe_gaps explicit_plot_zorder max_lines_count max_labels_count max_boxes_count";
  const INP = { "input.int": "int", "input.float": "float", "input.bool": "bool", "input.string": "text", "input.text_area": "text", "input.source": "src", "input.color": "color", "input.timeframe": "text", "input.session": "text", "input.symbol": "text", "input.time": "int", "input.price": "float" };
  const NOPE = { "plotcandle": "Todavía no se pueden pintar velas propias (plotcandle).", "plotbar": "Todavía no se pueden pintar barras propias (plotbar).", "plotarrow": "Todavía no se puede usar plotarrow: usa plotshape.", strategy: "Esto es una estrategia, no un indicador. Tickstride no ejecuta operaciones: cambia strategy(...) por indicator(...) y quita las líneas que empiezan por «strategy.».", library: "Esto es una biblioteca, no un indicador." };
  const slug = s => String(s || "").normalize("NFD").replace(/[^\w ]/g, "").trim().replace(/\s+/g, "_").toLowerCase().slice(0, 32);

  /* ======================= convertir el código en pasos ======================= */
  class Slot { constructor(keep) { this.a = []; this.keep = keep; this.init = null; this.ps = 0; } }
  function compile(ast, rt, cap0) {
    const root = { m: new Map(), up: null, local: false }; let nodes = 0, sites = 0; const ids = {}, warn = new Set(); let depthFn = 0;
    const uid = (pre, t) => { const b = pre + (slug(t) || "x"); ids[b] = (ids[b] || 0) + 1; return ids[b] > 1 ? b + "_" + ids[b] : b; };
    const find = (sc, n) => { for (; sc; sc = sc.up) if (sc.m.has(n)) return sc.m.get(n); return null; };
    const kid = (sc, loop) => ({ m: new Map(), up: sc, local: true, loop: loop || sc.loop });
    const state = () => { sites++; return {}; };
    const rd = s => () => { const v = s.a[rt.i]; return v === undefined ? NaN : v; };
    const newSlot = (sc, n, keep, line) => { if (sc.m.has(n)) bad(`«${n}» ya existe. Para cambiar su valor usa «:=» en vez de «=».`, line); const s = new Slot(keep); if (keep) rt.keeps.push(s); return s; };
    const path = (e, sc) => { if (e.k === "id") return find(sc, e.n) ? null : e.n; if (e.k === "mem") { const a = path(e.o, sc); return a == null ? null : a + "." + e.p; } return null; };
    const wrap = (line, f) => () => { rt.line = line; return f(); };
    function body(L, sc) { // una lista de frases; vale lo que valga la última
      const fs = L.map(s => stmt(s, sc)), n = fs.length; return () => { let v = NaN; for (let j = 0; j < n; j++) { v = fs[j](); if (rt.brk) return v; } return v === undefined ? NaN : v; };
    }
    function stmt(s, sc) {
      const l = s.line;
      if (s.k === "fn") { const old = sc.m.get(s.n); if (old && !old.fns) bad(`«${s.n}» ya existe.`, l); const f = { ast: s, sc }; if (old) old.fns.push(f); else sc.m.set(s.n, { fns: [f] }); return () => undefined; }
      if (s.k === "decl") { const e = ex(s.e, sc, s.n), v = newSlot(sc, s.n, s.keep, l); sc.m.set(s.n, v); if (s.keep) return wrap(l, () => { const i = rt.i; if (v.init == null || v.init > i || (v.init === i && v.ps !== rt.pass)) { v.init = i; v.ps = rt.pass; v.a[i] = e(); } return v.a[i]; }); return wrap(l, () => v.a[rt.i] = e()); }
      if (s.k === "tup") { const e = ex(s.e, sc), vs = s.ns.map(n => { if (n === "_") return new Slot(); const v = newSlot(sc, n, false, l); sc.m.set(n, v); return v; }); return wrap(l, () => { const r = e(); if (!Array.isArray(r)) { if (isNa(r)) { vs.forEach(v => { v.a[rt.i] = NaN; }); return r; } bad(`Aquí hacen falta ${vs.length} valores y solo hay uno.`, l); } if (r.length !== vs.length) bad(`Aquí hay ${r.length} valores para ${vs.length} nombres.`, l); vs.forEach((v, j) => { v.a[rt.i] = r[j]; }); return r; }); }
      if (s.k === "asg") { const v = find(sc, s.n); if (!v || !v.a) bad(v ? `«${s.n}» no se puede cambiar.` : `«${s.n}» no existe todavía. La primera vez se escribe con «=».`, l); const e = s.op === ":=" ? ex(s.e, sc) : ex({ k: "bin", o: s.op[0], a: { k: "id", n: s.n, line: l }, b: s.e, line: l }, sc); return wrap(l, () => v.a[rt.i] = e()); }
      if (s.k === "break" || s.k === "continue") { if (!sc.loop) bad(`«${s.k}» solo vale dentro de un «for» o un «while».`, l); const b = s.k === "break" ? 1 : 2; return () => { rt.brk = b; }; }
      return wrap(l, ex(s.e, sc));
    }
    const eager = (e, sc) => { const a = sites, f = ex(e, sc); return [f, sites > a]; }; // ¿guarda memoria? entonces se calcula en todas las velas
    function ex(e, sc, hint) {
      if (++nodes > 2e5) bad("El código es demasiado grande.", e.line);
      const l = e.line;
      switch (e.k) {
        case "num": case "str": case "col": case "bool": { const v = e.v; return () => v; }
        case "list": { const fs = e.es.map(z => ex(z, sc)); return () => fs.map(f => f()); }
        case "id": { const s = find(sc, e.n); if (s) { if (!s.a) bad(`«${e.n}» es una función: se escribe con paréntesis.`, l); return rd(s); } return bvar(e.n, l); }
        case "mem": { const p = path(e, sc); if (p == null) bad(`No sé leer «.${e.p}» aquí: los tipos propios todavía no se pueden usar.`, l); return bvar(p, l); }
        case "un": { const a = ex(e.a, sc); return e.o === "not" ? () => !truthy(a()) : e.o === "-" ? () => -a() : a; }
        case "tern": { const c = ex(e.c, sc), [a, sa] = eager(e.a, sc), [b, sb] = eager(e.b, sc); if (!sa && !sb) return () => truthy(c()) ? a() : b(); return () => { const z = truthy(c()), x = z || sa ? a() : 0, y = !z || sb ? b() : 0; return z ? x : y; }; }
        case "bin": return bin(e, sc);
        case "hist": return hist(e, sc);
        case "call": return call(e, sc, hint);
        case "if": { const c = ex(e.c, sc), a = body(e.a, kid(sc)), b = e.b ? body(e.b, kid(sc)) : null; return () => truthy(c()) ? a() : b ? b() : NaN; }
        case "switch": { const v = e.e ? ex(e.e, sc) : null, cs = e.cs.map(z => [z.c ? ex(z.c, sc) : null, body(z.b, kid(sc))]); return () => { const x = v ? v() : null; for (const [c, b] of cs) if (!c || (v ? c() === x : truthy(c()))) return b(); return NaN; }; }
        case "while": { const c = ex(e.c, sc), b = body(e.b, kid(sc, true)); return () => { let r = NaN; while (truthy(c())) { rt.tick(4); r = b(); if (rt.brk) { const k = rt.brk; rt.brk = 0; if (k === 1) break; } } return r; }; }
        case "for": { const a = ex(e.a, sc), z = ex(e.z, sc), by = e.by ? ex(e.by, sc) : null, s2 = kid(sc, true), v = new Slot(); s2.m.set(e.v, v); const b = body(e.b, s2);
          return () => { const x = a(), y = z(); let st = Math.abs(by ? by() : 1), r = NaN; if (!fin(x) || !fin(y)) return r; if (!(st > 0)) bad("El paso del «for» no puede ser 0.", l); const up = y >= x; for (let k = x; up ? k <= y : k >= y; k += up ? st : -st) { rt.tick(4); v.a[rt.i] = k; r = b(); if (rt.brk) { const q = rt.brk; rt.brk = 0; if (q === 1) break; } } return r; }; }
        case "forin": { const a = ex(e.e, sc), s2 = kid(sc, true), v = new Slot(), ix = new Slot(); s2.m.set(e.v, v); if (e.ix) s2.m.set(e.ix, ix); const b = body(e.b, s2);
          return () => { const A = a(); let r = NaN; if (!(A instanceof Arr)) bad("El «for … in» necesita una lista.", l); for (let k = 0; k < A.a.length; k++) { rt.tick(4); v.a[rt.i] = A.a[k]; ix.a[rt.i] = k; r = b(); if (rt.brk) { const q = rt.brk; rt.brk = 0; if (q === 1) break; } } return r; }; }
      }
      bad("No entiendo esta parte.", l);
    }
    function bvar(n, l) {
      if (Object.hasOwn(BS, n)) { const f = BS[n]; return () => f(rt, rt.i); }
      if (Object.hasOwn(BV, n)) { const f = BV[n]; if (typeof f === "object") { const g = F[f.call].f, st = state(); return () => g(rt, st); } if (/\.all$/.test(n)) rt.mut = true; if (/^last_bar|lastconfirmed/.test(n)) rt.usesLast = true; return () => f(rt); }
      const d = n.split("."); if (d.length === 1 && Object.hasOwn(COLORS, n)) return () => COLORS[n];
      if (d.length === 2 && (ENUMS.has(d[0]) || ["line", "label"].includes(d[0]) && d[1].startsWith("style_")) || n === "plot.linestyle_solid") return () => n;
      if (d.length > 1 && d[0] === "color") bad(`No conozco el color «${d[1]}».`, l);
      bad(d.length > 1 ? `No conozco «${n}».` : `No conozco «${n}». ¿Está bien escrito? Hay que crearlo antes, con «${n} = …».`, l);
    }
    function bin(e, sc) {
      const o = e.o, a = ex(e.a, sc);
      if (o === "and" || o === "or") { const [b, s] = eager(e.b, sc); return o === "and" ? s ? () => { const x = truthy(a()), y = truthy(b()); return x && y; } : () => truthy(a()) && truthy(b()) : s ? () => { const x = truthy(a()), y = truthy(b()); return x || y; } : () => truthy(a()) || truthy(b()); }
      const b = ex(e.b, sc);
      switch (o) {
        case "+": return () => { const x = a(), y = b(); return typeof x === "number" && typeof y === "number" ? x + y : typeof x === "string" || typeof y === "string" ? cap((isNa(x) ? "" : toStr(x, "", rt)) + (isNa(y) ? "" : toStr(y, "", rt))) : +x + +y; };
        case "-": return () => a() - b(); case "*": return () => a() * b(); case "/": return () => { const r = a() / b(); return fin(r) ? r : NaN; }; case "%": return () => a() % b();
        case "<": return () => a() < b(); case ">": return () => a() > b(); case "<=": return () => a() <= b(); case ">=": return () => a() >= b();
        case "==": return () => { const x = a(), y = b(); return !isNa(x) && !isNa(y) && x === y; }; default: return () => { const x = a(), y = b(); return !isNa(x) && !isNa(y) && x !== y; };
      }
    }
    function hist(e, sc) {
      const n = ex(e.i, sc), l = e.line, k = () => { const v = n(); if (v < 0) bad("Entre corchetes no puede ir un número negativo: sería mirar el futuro.", l); return fin(v) ? rt.i - Math.trunc(v) : -1; };
      if (e.a.k === "id") { const s = find(sc, e.a.n); if (s && s.a) return () => at(s.a, k()); if (!s && Object.hasOwn(BS, e.a.n)) { const f = BS[e.a.n]; return () => { const j = k(); return j >= 0 ? f(rt, j) : NaN; }; } }
      const f = ex(e.a, sc), st = state(); st.a = []; return () => { st.a[rt.i] = f(); return at(st.a, k()); };
    }
    /* coloca lo que va entre paréntesis en su sitio: primero en orden, después por su nombre */
    function args(e, sc, p, n, hintN) {
      const r = new Array(p.length).fill(null), rest = []; let k = 0;
      e.as.forEach(a => { if (a.n) { const j = p.indexOf(a.n); if (j < 0) { ex(a.e, sc); if (p.includes("...")) return; bad(`«${n}» no tiene «${a.n}».`, e.line); } r[j] = a.e; } else if (p[k] === "...") rest.push(a.e); else { if (k >= p.length) bad(`A «${n}» le sobran datos entre los paréntesis.`, e.line); r[k++] = a.e; } });
      return p.includes("...") ? r.slice(0, p.indexOf("...")).concat(rest) : r;
    }
    const calls = (rt2, F0, st, fs, l) => { const n = fs.length, f = F0.f; if (n === 1) { const a = fs[0]; return () => { const x = a ? a() : undefined; rt.line = l; return f(rt, st, x); }; } if (n === 2) { const a = fs[0], b = fs[1]; return () => { const x = a ? a() : undefined, y = b ? b() : undefined; rt.line = l; return f(rt, st, x, y); }; } return () => { const v = new Array(n); for (let j = 0; j < n; j++) v[j] = fs[j] ? fs[j]() : undefined; rt.line = l; return f(rt, st, ...v); }; };
    function call(e, sc, hint) {
      const l = e.line; let n = path(e.f, sc);
      if (n == null) {
        if (e.f.k === "id") { const s = find(sc, e.f.n); if (s.fns) return ufn(s, e, sc, e.as); bad(`«${e.f.n}» no es una función.`, l); }
        if (e.f.k === "mem") return method(e, sc);
        bad("No sé qué hay que calcular aquí.", l);
      }
      if (n === "indicator" || n === "study") return head(e, sc);
      if (Object.hasOwn(NOPE, n)) bad(NOPE[n], l); if (n.startsWith("strategy.")) bad(NOPE.strategy, l);
      if (Object.hasOwn(OUT, n)) return out(n, e, sc, hint);
      if (n === "input" || Object.hasOwn(INP, n)) return input(n, e, sc, hint);
      if (n === "security" || n === "request.security") return security(e, sc);
      const ns = n.split(".")[0]; if (n.startsWith("request.")) bad(`Todavía no se puede usar «${n}»: solo hay datos del mercado que tienes en el gráfico.`, l);
      if (ns === "ticker" || ns === "map" || ns === "matrix" || ns === "chart") bad(`Todavía no se puede usar «${n}».`, l);
      if (NODRAW.has(ns)) { warn.add(NODRAWN[ns]); return () => NaN; }
      if (!F[n] && Object.hasOwn(OLD, n)) n = OLD[n]; const d = F[n]; if (!d) { if (e.f.k === "mem" && e.f.o.k === "call") return method(e, sc); const g = OLD[n.split(".").pop()]; bad(`No conozco la función «${n}».${g && g !== n ? ` ¿Querías decir «${g}»?` : ""}`, l); }
      if (n === "alert" || n === "alertcondition") warn.add("Las alertas del código no avisan todavía; el dibujo sí funciona.");
      if (d.mut || d.arr || n === "str.split") rt.mut = true;
      const as = args(e, sc, d.p, n).map(z => z ? ex(z, sc) : null); if (d.s && !as.some(Boolean) && d.p.length && !["ta.tr", "ta.vwap"].includes(n)) bad(`A «${n}» le faltan datos entre los paréntesis.`, l);
      return calls(rt, d, d.s ? state() : null, as, l);
    }
    function ufn(s, e, sc, as) { // cada llamada a una función tuya tiene su propia memoria, como en Pine
      const cnt = as.length, D = s.fns.find(f => cnt <= f.ast.ps.length && cnt >= f.ast.ps.filter(q => !q.d).length) || s.fns[s.fns.length - 1], A = D.ast, l = e.line;
      if (D.busy) bad(`«${A.n}» no puede llamarse a sí misma.`, l); if (++depthFn > 40) bad("Hay demasiadas funciones dentro de otras.", l);
      const r = args({ as, line: l }, sc, A.ps.map(q => q.n), A.n), s2 = { m: new Map(), up: D.sc, local: true }, vs = A.ps.map((q, j) => { const x = r[j] || q.d; if (!x) bad(`A «${A.n}» le falta «${q.n}».`, l); const v = new Slot(); return [v, ex(x, r[j] ? sc : D.sc)]; });
      A.ps.forEach((q, j) => s2.m.set(q.n, vs[j][0])); D.busy = true; const b = body(A.b, s2); D.busy = false; depthFn--; sites++;
      return () => { rt.tick(1); const v = vs.map(z => z[1]()); vs.forEach((z, j) => { z[0].a[rt.i] = v[j]; }); const q = b(); rt.line = l; return q; };
    }
    function method(e, sc) {
      const l = e.line, m = e.f.p, u = find(sc, m); if (u && u.fns) return ufn(u, e, sc, [{ n: null, e: e.f.o }].concat(e.as));
      if (!["array", "line", "label", "box"].some(t => F[t + "." + m])) { if (/^(cell|cell_\w+|merge_cells|set_\w+|clear|delete)$/.test(m)) return () => NaN; bad(`No conozco «.${m}()».`, l); }
      rt.mut = true; const o = ex(e.f.o, sc), byT = {}; ["array", "line", "label", "box"].forEach(t => { const d = F[t + "." + m]; if (d) { try { byT[t] = [d, args({ as: [{ n: null, e: { k: "num", v: 0 } }].concat(e.as), line: l }, sc, d.p, m).slice(1).map(z => z ? ex(z, sc) : null)]; } catch (x) { byT[t] = x; } } });
      const list = Object.values(byT); if (list.every(z => z instanceof Error)) throw list[0];
      return () => { const v = o(); rt.line = l; if (isNa(v)) { if (byT.array && !byT.line) bad(`Esta lista todavía no existe (na).`, l); return NaN; } const t = v instanceof Arr ? "array" : v instanceof Draw ? v.t : null, d = t && byT[t]; if (!d) bad(`«.${m}()» no vale para esto.`, l); if (d instanceof Error) throw d; const a = d[1].map(f => f ? f() : undefined); rt.line = l; return d[0].f(rt, null, v, ...a); };
    }
    function head(e, sc) {
      if (sc.local) bad("indicator() va arriba del todo, fuera de «if» y funciones.", e.line); const p = HEAD.split(" "), r = e.as.filter(a => !a.n || p.includes(a.n)), h = {}; let k = 0; r.forEach(a => { h[a.n || p[k++]] = ex(a.e, sc); });
      rt.i = 0; const g = n => { try { return h[n] ? h[n]() : undefined; } catch (x) { return undefined; } }; rt.head = { title: g("title"), short: g("shorttitle"), overlay: truthy(g("overlay")), precision: g("precision"), format: g("format") };
      ["line", "label", "box"].forEach(t => { const v = g("max_" + t + (t === "box" ? "es" : "s") + "_count"); if (fin(v)) rt.lim[t] = Math.max(1, Math.min(500, v)); }); return () => undefined;
    }
    function input(n, e, sc, hint) {
      const sig = n === "input" ? "defval title type minval maxval step options tooltip inline group confirm display" : n === "input.source" || n === "input.bool" || n === "input.color" || n === "input.session" || n === "input.symbol" || n === "input.text_area" || n === "input.time" || n === "input.price" ? "defval title tooltip inline group confirm display active" : n === "input.string" || n === "input.timeframe" ? "defval title options tooltip inline group confirm display active" : null;
      const isN = n === "input.int" || n === "input.float", s2 = isN ? (e.as.some(a => a.n === "options") || e.as[2] && !e.as[2].n && e.as[2].e.k === "list" ? "defval title options tooltip inline group confirm display active" : "defval title minval maxval step tooltip inline group confirm display active") : sig, P = s2.split(" ");
      const as = args(e, sc, P, n), g = k => as[P.indexOf(k)] || null, c = k => { const a = g(k); if (!a) return undefined; rt.i = 0; const f = ex(a, sc); return f(); };
      const D = g("defval"); if (!D) bad(`A «${n}» le falta el valor por defecto.`, e.line); let t = INP[n], d; const v4 = g("type"); if (v4) { const q = path(v4, sc); const w = q ? q.split(".").pop() : ""; t = { integer: "int", float: "float", bool: "bool", string: "text", source: "src", color: "color" }[w] || "text"; }
      if (D.k === "id" && SRCS.includes(D.n) && !find(sc, D.n) && (!t || t === "src")) { t = "src"; d = D.n; } else { if (t === "src") bad("La fuente tiene que ser open, high, low, close, hl2, hlc3, ohlc4 o hlcc4.", e.line); d = c("defval"); }
      if (!t) t = typeof d === "boolean" ? "bool" : typeof d === "string" ? (D.k === "str" ? "text" : "color") : D.k === "num" && !D.fl || D.k === "un" && D.a.k === "num" && !D.a.fl ? "int" : "float";
      const title = c("title"), q = { id: uid("u_", title || hint), l: String(title || hint || "Valor").slice(0, 60), t, d, sl: !(t === "bool" || t === "color") }, mn = c("minval"), mx = c("maxval"), sp = c("step"), gr = c("group"); if (fin(mn)) q.min = mn; if (fin(mx)) q.max = mx; if (fin(sp)) q.step = sp; if (gr) q.group = String(gr).slice(0, 60);
      const op = c("options"); if (Array.isArray(op)) { q.t = "sel"; q.num = typeof d === "number"; q.opts = op.slice(0, 100).map(v => [String(v), String(v)]); q.d = String(d); }
      rt.inputs.push(q); const I = rt.I, own = Object.hasOwn(I, q.id) && I[q.id] != null ? I[q.id] : q.d;
      if (t === "src") return Array.isArray(own) ? () => { const v = own[rt.i]; return fin(v) ? v : NaN; } : (f => () => f(rt, rt.i))(BS[SRCS.includes(own) ? own : "close"]);
      let v = q.t === "sel" ? (q.opts.some(z => z[0] === String(own)) ? own : q.d) : own; if (t === "int" || t === "float" || q.num) { v = t === "int" ? Math.trunc(+v) : +v; if (!fin(v)) v = +q.d; if (q.min != null) v = Math.max(q.min, v); if (q.max != null) v = Math.min(q.max, v); } else if (t === "bool") v = v === true || v === "true"; else if (t === "color") v = normCol(v) || d; else v = String(v == null ? "" : v).slice(0, 400);
      return () => v;
    }
    function out(n, e, sc, hint) {
      if (sc.local) bad(`«${n}» tiene que ir fuera de «if», «for» y funciones. Para que solo salga a veces, pon «na» cuando no toque.`, e.line);
      let P = OUT[n].split(" "), grad = false; if (n === "fill" && (e.as.some(a => a.n === "top_color") || e.as.filter(a => !a.n).length > 5)) { P = "a b top_value bottom_value color bottom_color title display fillgaps editable transp".split(" "); grad = true; }
      let as0 = e.as; if (n === "fill") as0 = as0.map(a => ({ n: { hline1: "a", hline2: "b", plot1: "a", plot2: "b", top_color: "color" }[a.n] || a.n, e: a.e }));
      const as = args({ as: as0, line: e.line }, sc, P, n), f = {}; P.forEach((k, j) => { if (as[j]) f[k] = ex(as[j], sc); }); if (!f[P[0]]) bad(`A «${n}» le falta lo que hay que pintar.`, e.line);
      const O = rt.out, kind = n, tl = f.title ? (() => { rt.i = 0; try { return f.title(); } catch (x) { return ""; } })() : "", o = { kind, id: "", t: typeof tl === "string" ? tl.slice(0, 60) : "", line: e.line, a: [], c: [], st: null, grad };
      o.id = uid({ plot: "p_", hline: "h_", fill: "f_", plotshape: "s_", plotchar: "s_", bgcolor: "b_", barcolor: "b_" }[n], o.t || hint || n); O.push(o); if (O.length > 200) bad("Hay demasiadas cosas que pintar (máximo 200).", e.line);
      const once = () => { if (o.st) return; const z = {}; Object.keys(f).forEach(k => { if (!["series", "price", "color", "a", "b", "title", "textcolor", "top_value", "bottom_value", "bottom_color"].includes(k)) z[k] = f[k](); }); o.st = z; };
      const colr = i => { let c = f.color(); if (f.transp && typeof c === "string") c = withT(c, o.st.transp); o.c[i] = typeof c === "string" ? c : null; };
      return wrap(e.line, () => {
        const i = rt.i; once(); let v;
        if (n === "plot") { v = f.series(); if (typeof v === "boolean") v = +v; o.a[i] = fin(v) ? v : null; } else if (n === "hline") { v = f.price(); if (i === 0 || o.v == null) o.v = fin(v) ? v : null; }
        else if (n === "fill") { const x = f.a(), y = f.b(); if (!x || !y || !x.$out || !y.$out) bad("fill() necesita dos líneas hechas con plot() o con hline().", e.line); o.x = x.$out; o.y = y.$out; }
        else if (n === "plotshape" || n === "plotchar") { v = f.series(); o.a[i] = isNa(v) || v === false || v === 0 && o.st.location !== "location.absolute" ? null : typeof v === "number" ? v : true; if (o.a[i] != null && f.textcolor) { const w = f.textcolor(); (o.tc || (o.tc = []))[i] = typeof w === "string" ? w : null; } }
        if (f.color) colr(i); return o.ref || (o.ref = { $out: o });
      });
    }
    /* otro marco de tiempo: todo el código se calcula otra vez sobre velas mayores, hechas con las del gráfico, y se copia el valor de esa llamada */
    function security(e, sc) {
      const P = "symbol timeframe expression gaps lookahead ignore_invalid_symbol currency calc_bars_count resolution".split(" "), as = args(e, sc, P, "request.security"), k = rt.nsec++, l = e.line; if (!as[2]) bad("A request.security le falta qué calcular.", l);
      const sy = as[0] && ex(as[0], sc), tf = (as[1] || as[8]) && ex(as[1] || as[8], sc), v = ex(as[2], sc), la = as[4] ? path(as[4], sc) || (as[4].k === "bool" && as[4].v ? "x.lookahead_on" : "") : ""; sites++;
      if (cap0) return () => { const r = v(); if (cap0.k === k) cap0.a[rt.i] = r; return r; };
      warn.add("Los datos de otro marco salen de las velas que tiene cargadas el gráfico."); let sec = null;
      return () => {
        const own = v(); rt.line = l; const T0 = tf ? tfParse(tf(), rt) : null, s = sy ? sy() : ""; if (typeof s === "string" && s && s !== rt.env.sym && s.split(":").pop() !== rt.env.sym) bad(`Solo hay datos del mercado del gráfico (${rt.env.sym}), no de «${s}».`, l);
        if (!T0 || tfMs(T0) <= rt.env.ms) return own;
        if (!sec) sec = { run: null, ver: -1 };
        if (sec.ver !== rt.ver) {
          const H = [], J = []; for (let i = 0; i < rt.n; i++) { const b = rt.B[i], t = tfStart(T0, b.timestamp), L = H[H.length - 1]; if (!L || L.timestamp !== t) H.push({ timestamp: t, open: b.open, high: b.high, low: b.low, close: b.close, volume: rt.v[i] }); else { L.high = Math.max(L.high, b.high); L.low = Math.min(L.low, b.low); L.close = b.close; L.volume += rt.v[i]; } J.push(H.length - 1); }
          const c = { k, a: [] }; const I2 = {}; Object.keys(rt.I).forEach(q => { if (!Array.isArray(rt.I[q])) I2[q] = rt.I[q]; }); new Run(ast, I2, Object.assign({}, rt.env, { ms: tfMs(T0) }), c, rt).update(H); Object.assign(sec, { a: c.a, J, ver: rt.ver });
        }
        const j = sec.J[rt.i], lastIn = rt.i === rt.n - 1 || sec.J[rt.i + 1] !== j, r = sec.a[/lookahead_on$/.test(la) || lastIn ? j : j - 1]; if (r !== undefined) return r; return Array.isArray(own) ? own.map(() => NaN) : NaN;
      };
    }
    const main = body(ast, root); rt.warn = [...warn]; return main;
  }
  const normCol = c => { if (typeof c !== "string") return null; if (/^#[0-9a-f]{6}$/i.test(c)) return c.toUpperCase(); const m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/.exec(c); return m ? rgb(+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]) : null; };

  /* ======================= ejecutar ======================= */
  const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
  const ENV = e => { const d = Object.assign({ sym: "", ms: 3e5, digits: 2, tz: "America/New_York", budget: 2500 }, e); d.tick = d.tick || Math.pow(10, -d.digits); return d; };
  class Run {
    constructor(ast, I, env, cap0, up) { this.ast = ast; this.I = I || {}; this.env = ENV(env); this.cap0 = cap0; this.up = up; this.n = 0; this.ver = 0; this.dur = 0; this.build(); }
    build() {
      const E = this.env; let ops = 0, next = 2e4, dead = Infinity; const up = this.up;
      const rt = this.rt = { i: 0, n: 1, line: 0, brk: 0, pass: 0, ver: 0, nsec: 0, env: E, I: this.I, keeps: [], inputs: [], out: [], draws: [], nd: { line: 0, label: 0, box: 0 }, lim: { line: 50, label: 50, box: 50 }, mut: false, usesLast: false, head: null, warn: [], B: [{ timestamp: 0 }], o: [NaN], h: [NaN], l: [NaN], c: [NaN], v: [NaN],
        tick: up ? w => up.tick(w) : w => { ops += w; if (ops > next) { next = ops + 2e4; if (now() > dead) bad("El código tarda demasiado. Usa menos vueltas en los «for» o longitudes más cortas."); } }, start: ms => { ops = 0; next = 2e4; dead = now() + ms; } };
      rt.start(E.budget); this.main = compile(this.ast, rt, this.cap0);
    }
    /* devuelve true si ha calculado algo; lanza CodeErr si el código falla */
    update(B) {
      let rt = this.rt; const n = B.length, on = rt.o.length === this.n ? this.n : 0; if (!n) { this.n = 0; return false; }
      const V = B.some(b => +b.volume > 0) ? b => +b.volume || 0 : () => 1; let k = 0;
      if (on) { const m = Math.min(on, n); while (k < m && rt.o[k] === B[k].open && rt.h[k] === B[k].high && rt.l[k] === B[k].low && rt.c[k] === B[k].close && rt.v[k] === V(B[k]) && this.T[k] === B[k].timestamp) k++; if (k === n && n === on) return false; }
      const full = !on || rt.mut || rt.nsec > 0 || (rt.usesLast && n !== on), t0 = now();
      if (on && full && k >= n - 1 && n === on && this.dur > 25 && t0 - this.t1 < this.dur * 12) return false; // lo que tarda mucho no se rehace en cada precio
      if (full) { if (on) { this.build(); rt = this.rt; } k = 0; } else k = Math.max(0, Math.min(k, on - 1, n - 1)); // la que era la última vela se repite: ya no lo es
      rt.B = B; rt.n = n; this.T = this.T || []; if (!on || full) { rt.o = []; rt.h = []; rt.l = []; rt.c = []; rt.v = []; this.T = []; }
      [rt.o, rt.h, rt.l, rt.c, rt.v, this.T].forEach(a => { a.length = Math.min(a.length, n); });
      for (let i = k; i < n; i++) { const b = B[i]; rt.o[i] = b.open; rt.h[i] = b.high; rt.l[i] = b.low; rt.c[i] = b.close; rt.v[i] = V(b); this.T[i] = b.timestamp; }
      rt.ver = ++this.ver; this.n = 0; if (!this.up) rt.start(this.env.budget);
      try {
        for (let i = k; i < n; i++) { rt.i = i; rt.pass++; rt.brk = 0; for (const s of rt.keeps) { if (s.init != null && s.init < i) s.a[i] = s.a[i - 1]; else { s.init = null; s.a[i] = undefined; } } rt.tick(8); this.main(); }
      } catch (e) { rt.o = []; if (e instanceof CodeErr) { if (!e.line) e.line = rt.line; throw e; } if (e instanceof RangeError) throw new CodeErr("El código es demasiado complicado para calcularlo.", rt.line); throw new CodeErr("Esta línea no se ha podido calcular.", rt.line); }
      rt.out.forEach(o => { if (o.a.length > n) o.a.length = n; if (o.c.length > n) o.c.length = n; });
      this.n = n; this.t1 = now(); if (full || !on) this.dur = this.t1 - t0; return true;
    }
  }
  /* velas inventadas, siempre las mismas: para saber qué líneas y colores tiene un código antes de ponerlo en el gráfico */
  function sample(n = 320, ms = 3e5) { let s = 7, p = 100; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, t0 = Date.UTC(2026, 0, 5), B = []; for (let i = 0; i < n; i++) { const o = p, c = o + Math.sin(i / 19) * .25 + (r() - .5) * .8, h = Math.max(o, c) + r() * .3, l = Math.min(o, c) - r() * .3; B.push({ timestamp: t0 + i * ms, open: o, high: h, low: l, close: c, volume: 100 + Math.round(r() * 900) }); p = c; } return B; }
  /* lee un código y dice cómo es: { ok, err: { m, line }, head, inputs, out, warn } */
  function check(src, bars, I, env) {
    let run = null; try { const ast = parse(src); if (!ast.length) bad("Todavía no hay código escrito.", 1); run = new Run(ast, I || {}, Object.assign({ digits: 2, budget: 4000 }, env)); if (!run.rt.head) bad(/\bstrategy\s*\(/.test(src) ? NOPE.strategy : "Falta la primera línea: indicator(\"Nombre\", overlay = true).", 1); run.update(bars && bars.length ? bars : sample());
      if (!run.rt.out.length && !Object.keys(DRAW).some(t => src.includes(t + ".new"))) bad("El código no pinta nada: añade al menos un plot(...).", 0);
      return { ok: true, ast, run, head: run.rt.head, inputs: run.rt.inputs, out: run.rt.out, warn: run.rt.warn }; }
    catch (e) { if (!(e instanceof CodeErr) && G.TkPineDebug) console.error(e); if (!(e instanceof CodeErr)) e = new CodeErr(e instanceof RangeError ? "El código es demasiado complicado." : "No se ha podido leer el código.", 0); return { ok: false, err: { m: e.message, line: e.line || 0 } }; }
  }
  G.TkPine = { parse, check, Run, CodeErr, sample, normCol, SRCS, names: () => Object.keys(F).concat(Object.keys(OUT), Object.keys(INP), Object.keys(BS), Object.keys(BV)) };
})(typeof window !== "undefined" ? window : globalThis);
