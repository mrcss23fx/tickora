// Cambia el nombre de la app en todo lo que ve la gente, de una vez.
// Uso: node herramientas/nombre.js "NombreNuevo"     (sin nombre, solo dice dónde sale el de ahora)
// El nombre de ahora lo lee de manifest.webmanifest. Después: revisa `git diff` y pasa las pruebas.
// No toca: comentarios, direcciones, el programa de MetaTrader (Tickora.mq5), lo guardado en el navegador ni los nombres que el código compara.
// La dirección nueva va aparte, en config.js (TK_WEB_NUEVA). El logo también va aparte.
const fs = require("fs"), path = require("path"), cp = require("child_process"), R = path.join(__dirname, ".."), rd = f => fs.readFileSync(path.join(R, f), "utf8"), wr = (f, s) => fs.writeFileSync(path.join(R, f), s);
const old = JSON.parse(rd("manifest.webmanifest")).name, nuevo = (process.argv[2] || "").trim(), low = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
if (nuevo && !/^[A-Za-zÁ-ú0-9][A-Za-zÁ-ú0-9 ]{1,23}$/.test(nuevo)) { console.error("El nombre solo puede llevar letras, números y espacios (2 a 24)."); process.exit(1); }
const files = fs.readdirSync(R).filter(f => f.endsWith(".js") && !["config.js", "mudanza.js"].includes(f))
  .concat(["index.html", "legal.html", "sin-conexion.html", "manifest.webmanifest", "antigua/index.html", "inicio/index.html", "supabase/functions/alertas/nucleo.ts", "supabase/functions/guardian/reglas.js", "pruebas/t-app.js", "pruebas/t-cuentas.js", "pruebas/t-excel.js"]);
const comments = s => [/\/\*[\s\S]*?\*\//g, /(?:^[ \t]*|[;{}),][ \t]*|[ \t])\/\/(?![^\n]*["`'][^\n]*["`'][ \t]*[;,)])[^\n]*/gm, /<!--[\s\S]*?-->/g].flatMap(re => [...s.matchAll(re)].map(m => [m.index, m.index + m[0].length]));
let n = 0; const changed = [];
for (const f of files) {
  const s = rd(f), C = comments(s); let c = 0;
  const t = s.replace(new RegExp([...new Set([old, low(old)])].join("|"), "gi"), (w, i) => {
    const b = s.slice(i + w.length, i + w.length + 12), a = s.slice(Math.max(0, i - 40), i), line = s.slice(s.lastIndexOf("\n", i) + 1, (s.indexOf("\n", i) + 1 || s.length + 1) - 1);
    if (C.some(([x, y]) => i >= x && i < y) || /\/\/ fijo/.test(line) || /^\.(mq5|ex5)/.test(b) || /mrcss23fx\/?|mrcss23fx\.github\.io\/$|compatible; $|user-agent": "$/i.test(a)) return w;
    if (w === w.toLowerCase() && /^(-hoja|-sin|-"\)|")/.test(b)) return w; // portapapeles, caché y botones: nombres internos
    c++; return !nuevo ? w : w === w.toUpperCase() ? nuevo.toUpperCase() : w === w.toLowerCase() ? low(nuevo) : nuevo; });
  if (!c) continue; n += c; if (!nuevo) { console.log(String(c).padStart(4), f); continue; } if (t !== s) { wr(f, t); changed.push(f); }
}
if (nuevo && changed.length) {
  let h = rd("index.html"); changed.filter(f => /^[\w-]+\.js$/.test(f)).forEach(f => { h = h.replace(new RegExp("(src=\"" + f.replace(".", "\\.") + "\\?v=)(\\d+)"), (m, a, v) => a + (+v + 1)); }); wr("index.html", h);
  if (changed.includes("sin-conexion.html")) wr("sw.js", rd("sw.js").replace(/(-sin-conexion-)(\d+)/, (m, a, v) => a + (+v + 1)));
}
console.log(nuevo ? `${n} sitios: ${old} → ${nuevo}, en ${changed.length} archivos` : `${n} sitios con «${old}»`);
