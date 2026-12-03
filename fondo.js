/* Fondo «Malla» (dic 2026, calcado de la foto de referencia que mandó Marcos, «5.jpg»).
   - Una superficie de puntos vista casi a ras, como un suelo que se aleja hasta una neblina arriba.
   - La luz está al fondo, arriba y algo a la derecha: brillan los puntos lejanos y la cresta de la ola;
     abajo y a la izquierda queda negro, sin nada. Cada punto es una cúpula de la que solo se ve una media luna fina.
   - La superficie cambia de forma despacio: ondas largas que se mecen adelante y atrás a ritmos distintos,
     así parece aleatorio pero no salta.
   - Solo en modo oscuro con el fondo «Malla» (html[data-bgn="malla"]).
   - Quieta si el dispositivo pide reducir el movimiento, si se apaga en Estilo (tk-bgmove = false) o si no hay WebGL.
   - Se pausa con la pestaña oculta y mientras está abierto el gráfico, para no gastar. */
(function () {
  "use strict";
  var root = document.documentElement, cv = null, gl = null, prog = null, buf = null, n = 0, raf = 0, t0 = performance.now(), tPause = 0, paused = false, last = 0, cssW = 0, cssH = 0, dpr = 1, F = 800, S = 0.08, XL = 4, U = {};
  var RM = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  // Cámara a 1 de altura mirando 20° hacia abajo; el horizonte queda por encima del borde de arriba, como en la foto.
  var TH = 20 * Math.PI / 180, SN = Math.sin(TH), CS = Math.cos(TH), ZL = 34;
  // Intensidad elegida en Estilo (tk-bgint): «sutil» por defecto, para que el texto mande.
  var KS = { sutil: 0.48, media: 0.95, marcada: 1.9 }, KK = KS.sutil;
  function lsInt() { try { var v = JSON.parse(localStorage.getItem("tk-bgint") || '"sutil"'); return KS[v] ? v : "sutil"; } catch (e) { return "sutil"; } }
  function lsMove() { try { return JSON.parse(localStorage.getItem("tk-bgmove") || "true") !== false; } catch (e) { return true; } }
  function isDark() { var th = root.getAttribute("data-theme"); return th ? th === "dark" : !!(window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches); }
  function wanted() { return root.getAttribute("data-bgn") === "malla" && isDark(); }
  function moving() { return lsMove() && !(RM && RM.matches) && !document.hidden && !document.querySelector(".gx-top"); }
  var VS = [
    "attribute vec2 a;",
    "uniform vec2 res; uniform float t, dpr, F, S, XL, K;",
    "varying float vI; varying vec2 vL; varying float vF; varying float vS;",
    "const float SN = " + SN.toFixed(6) + ", CS = " + CS.toFixed(6) + ", ZL = " + ZL.toFixed(1) + ";",
    // Altura: ondas largas que se mecen (la fase va y vuelve despacio) y cambian de altura; cerca de la cámara, casi plano.
    "float h(vec2 p){",
    "  float x = p.x, z = p.y;",
    "  float w = 0.50*sin(0.50*x - 0.36*z + 1.4*sin(0.050*t) + 0.020*t + 1.4)*(0.8 + 0.2*sin(0.037*t + 1.0))",
    "          + 0.16*sin(0.22*x + 0.50*z + 1.2*sin(0.041*t + 2.0) - 0.015*t + 1.0)",
    "          + 0.06*sin(0.90*x + 0.60*z + 1.0*sin(0.067*t + 4.0) + 4.0)*(0.6 + 0.4*sin(0.029*t + 4.0))",
    "          + 0.12*sin(-0.15*x + 0.25*z + 1.6*sin(0.023*t + 0.5) + 2.0);",
    "  return w*smoothstep(0.5, 2.5, z)*(1.0 - 0.75*smoothstep(9.0, 22.0, z));",
    "}",
    "void main(){",
    "  vec2 g = a;",
    "  float y = h(g);",
    "  float e = 0.06;",
    "  float dx = (h(g + vec2(e, 0.)) - y)/e, dz = (h(g + vec2(0., e)) - y)/e;",
    "  vec3 nr = normalize(vec3(-dx, 1.0, -dz));",
    "  vec3 P = vec3(g.x, y, g.y), d = P - vec3(0.0, 1.0, 0.0);",
    "  float dep = -d.y*SN + d.z*CS, up = d.y*CS + d.z*SN;",
    "  vI = 0.0; vF = 1.0; vS = 0.0; vL = vec2(0.0, 1.0);",
    "  if (dep < 0.15) { gl_Position = vec4(2.0, 2.0, 0.0, 1.0); gl_PointSize = 0.0; return; }",
    "  vec2 sc = vec2(d.x, up)*F/dep;",
    "  float sp = F*S/dep;",                                       // separación en pantalla (px)
    // Luz al fondo, arriba y algo a la derecha: da en las laderas que la miran. Abajo (cerca) y en los bordes se apaga.
    "  vec3 L = normalize(vec3(0.22, 0.42, 1.0));",
    "  vec3 V = normalize(-d);",
    "  vec2 u = sc/res + 0.5;",                                     // 0..1 en pantalla (y hacia arriba)
    "  float fall = smoothstep(1.0, 4.4, g.y)*mix(1.0, 0.8, smoothstep(14.0, 30.0, g.y));",
    "  fall *= 1.0 - 0.75*smoothstep(0.30, 0.62, abs(u.x - 0.50)*(1.0 + 0.9*smoothstep(0.55, 0.95, u.y)));",
    "  float dif = max(dot(nr, L), 0.0);",
    "  float spe = pow(max(dot(nr, normalize(L + V)), 0.0), 50.0);",
    "  float nv = dot(nr, V);",                                       // laderas vistas de canto o de espaldas: ocultas tras la cresta
    "  float I = fall*(0.20 + 2.6*dif*dif + 1.2*spe*smoothstep(6.0, 12.0, sp))*smoothstep(0.03, 0.20, nv)*K;",
    "  if (I < 0.004) { gl_Position = vec4(2.0, 2.0, 0.0, 1.0); gl_PointSize = 0.0; return; }",  // lo que no se ve, ni se dibuja
    "  vI = I*smoothstep(2.8, 6.5, sp);",                           // lo más lejano se funde en la neblina
    "  vF = clamp(abs(dot(nr, V))*1.15, 0.22, 1.0);",               // achatado por la perspectiva
    "  vS = smoothstep(5.0, 10.0, sp*min(1.0, vF*2.2));",                             // 1 = media luna nítida; 0 = punto suave (sin muaré)
    "  vL = normalize(vec2((0.62 - u.x)*0.6 + nr.x*0.8, 1.0));",
    "  gl_Position = vec4(sc.x/(res.x*0.5), sc.y/(res.y*0.5), 0.0, 1.0);",
    "  gl_PointSize = max(sp*0.96*dpr, 2.0);",
    "}"
  ].join("\n");
  var FS = [
    "precision mediump float;",
    "varying float vI; varying vec2 vL; varying float vF; varying float vS;",
    "void main(){",
    "  vec2 c = gl_PointCoord*2.0 - 1.0; c.y = -c.y/vF;",           // elipse: más ancha que alta
    "  float r = length(c); if (r > 1.0) discard;",
    "  float rim = smoothstep(0.56, 0.80, r)*(1.0 - smoothstep(0.86, 1.0, r));",   // arco fino en el borde
    "  float side = max(dot(c/max(r, 0.001), vL), 0.0);",
    "  float cres = rim*pow(side, 2.6);",                            // media luna arriba
    "  float soft = 0.55*exp(-r*r*3.0);",
    "  float body = 0.04*(1.0 - smoothstep(0.3, 1.0, r));",
    "  float i = clamp(vI*mix(soft, body + 1.7*cres, vS), 0.0, 1.0);",
    "  vec3 col = mix(vec3(0.60, 0.64, 0.70), vec3(0.93, 0.95, 0.98), cres*vS);",
    "  gl_FragColor = vec4(col*i, i);",
    "}"
  ].join("\n");
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function init() {
    cv = document.createElement("canvas"); cv.id = "tkBg"; cv.setAttribute("aria-hidden", "true");
    cv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;z-index:-1;pointer-events:none;display:block";
    document.body.insertBefore(cv, document.body.firstChild);
    gl = cv.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "low-power" });
    if (!gl) { cv.remove(); cv = null; root.classList.add("tkbg-off"); return false; }
    try {
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    } catch (e) { console.warn("[fondo]", e); cv.remove(); cv = null; root.classList.add("tkbg-off"); return false; }
    gl.useProgram(prog); ["res", "t", "dpr", "F", "S", "XL", "K"].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
    buf = gl.createBuffer(); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); stop(); }, false);
    resize(); return true;
  }
  // Rejilla al tresbolillo sobre el suelo, solo en la parte que se ve (un trapecio), con margen para las ondas.
  function resize() {
    if (!cv) return;
    cssW = innerWidth; cssH = innerHeight; dpr = Math.min(window.devicePixelRatio || 1, 2);
    F = cssH * 1.4;
    // Tamaño de los puntos como en la foto (1272×736). En pantallas estrechas (móvil) se hacen más pequeños para que quepan.
    S = 0.075 * Math.max(0.42, Math.min(1, (cssW / cssH) / 1.73));
    XL = 0.12 * cssW * ZL / F;
    var rb = -0.5 * cssH / F, tb = 1 / (SN - rb * CS), zB = tb * (CS + rb * SN);
    var z0 = Math.max(0.6, zB - 0.4), z1 = (F * S / 3.5) / CS, dz = S * 0.866, ratio = (cssW * 0.5) / F;
    var pts = [], row = 0;
    for (var z = z0; z <= z1; z += dz, row++) {
      var dep = SN + z * CS, xh = dep * ratio * 1.12 + S * 3, off = (row & 1) ? S * 0.5 : 0;
      var k0 = Math.ceil((-xh - off) / S), k1 = Math.floor((xh - off) / S);
      for (var k = k0; k <= k1; k++) pts.push(k * S + off, z);
    }
    var arr = new Float32Array(pts); n = arr.length / 2;
    cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr); gl.viewport(0, 0, cv.width, cv.height);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, "a"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    draw(curT());
  }
  function curT() { return (paused ? tPause : (performance.now() - t0)) / 1000; }
  function draw(t) {
    if (!gl) return;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.res, cssW, cssH); gl.uniform1f(U.t, 40 + t * 0.6); gl.uniform1f(U.dpr, dpr); gl.uniform1f(U.F, F); gl.uniform1f(U.S, S); gl.uniform1f(U.XL, XL); gl.uniform1f(U.K, KK);
    gl.drawArrays(gl.POINTS, 0, n);
  }
  function loop(now) {
    raf = 0; if (!cv) return;
    var mv = moving();
    if (mv) {
      if (paused) { t0 = now - tPause; paused = false; }
      if (now - last > 1000 / 61) { last = now; draw((now - t0) / 1000); }
      raf = requestAnimationFrame(loop);
    } else {
      if (!paused) { tPause = now - t0; paused = true; draw(tPause / 1000); }
      setTimeout(function () { if (cv && !raf) raf = requestAnimationFrame(loop); }, 800);
    }
  }
  function start() { if (!cv && !init()) return; cv.style.display = "block"; if (!raf) raf = requestAnimationFrame(loop); }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; if (cv) cv.style.display = "none"; }
  function check() {
    var iv = lsInt(); KK = KS[iv]; if (root.getAttribute("data-bgint") !== iv) root.setAttribute("data-bgint", iv);
    if (wanted()) { start(); if (cv) draw(curT()); } else stop();
  }
  new MutationObserver(check).observe(root, { attributes: true, attributeFilter: ["data-bgn", "data-theme"] });
  if (window.matchMedia) matchMedia("(prefers-color-scheme: dark)").addEventListener("change", check);
  var rt = 0; addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(resize, 150); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden && cv && !raf) raf = requestAnimationFrame(loop); });
  window.tkBgCheck = check; window.tkBgInfo = function () { return { on: !!cv && cv.style.display !== "none", paused: paused, points: n }; };
  // Para afinar a mano desde la consola: tkBgAt(segundos) dibuja un instante concreto.
  window.tkBgAt = function (s) { tPause = s * 1000; paused = true; draw(s); };
  if (document.body) check(); else document.addEventListener("DOMContentLoaded", check);
})();
