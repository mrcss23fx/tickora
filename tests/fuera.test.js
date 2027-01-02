// La web no puede cargar código de otras direcciones (la norma de index.html lo bloquea): lo que haga falta va en lib/.
const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const raiz = path.join(__dirname, ".."), web = fs.readdirSync(raiz).filter(f => /\.(js|html)$/.test(f)), lee = f => fs.readFileSync(path.join(raiz, f), "utf8");
test("ningún archivo de la web carga un script de otra dirección", () => {
  const mal = []; for (const f of web) { const s = lee(f);
    for (const re of [/<script[^>]*\ssrc=["']?(https?:)?\/\/[^"'\s>]+/gi, /\.src\s*=\s*["'`](https?:)?\/\/[^"'`]+\.m?js\b[^"'`]*/gi, /\bimport(Scripts)?\(\s*["'`](https?:)?\/\/[^"'`]+/gi, /["'`]https?:\/\/[^"'`\s]+\.m?js(\?[^"'`\s]*)?["'`]/gi])
      for (const m of s.match(re) || []) mal.push(f + ": " + m.slice(0, 120)); }
  assert.deepEqual(mal, []);
});
test("cada librería que se usa está en lib/ y tiene su licencia", () => {
  const usa = new Set(web.flatMap(f => lee(f).match(/\blib\/[\w.-]+\.js\b/g) || [])), lic = lee("lib/LICENCIAS.txt");
  assert.ok(usa.size >= 3); for (const f of usa) { assert.ok(fs.existsSync(path.join(raiz, f)), "falta " + f); const v = f.match(/(\d+\.\d+\.\d+)\.js$/); assert.ok(v && lic.includes(v[1]), "sin licencia: " + f); }
});
