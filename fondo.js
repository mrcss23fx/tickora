/* Fondo «Malla» (dic 2026, lo pidió Marcos con una foto de referencia).
   - Una superficie de puntos vista en perspectiva: abajo los puntos son más grandes y arriba se pierden en la oscuridad.
   - Ocupa toda la pantalla detrás de todo. Muy oscura y sutil: cada punto es una pequeña cúpula con un brillo fino en forma de media luna.
   - La superficie cambia de forma despacio: suma de ondas lentas cuyas fases y alturas varían sin repetirse, así parece aleatorio pero no salta.
   - Solo en modo oscuro con el fondo «Malla» (html[data-bgn="malla"]).
   - Quieta si el dispositivo pide reducir el movimiento, si se apaga en Estilo (tk-bgmove = false) o si no hay WebGL.
   - Se pausa con la pestaña oculta y mientras está abierto el gráfico, para no gastar. */
(function () {
  "use strict";
  var root = document.documentElement, cv = null, gl = null, prog = null, buf = null, n = 0, raf = 0, t0 = performance.now(), tPause = 0, paused = false, last = 0, cssW = 0, cssH = 0, dpr = 1, F = 800, S = 0.015, U = {};
  var RM = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  // Cámara: a 1 unidad de altura, mirando hacia abajo 46°. Así el horizonte queda por encima de la pantalla y la superficie la llena entera.
  var TH = 46 * Math.PI / 180, SN = Math.sin(TH), CS = Math.cos(TH);
  function lsMove() { try { return JSON.parse(localStorage.getItem("tk-bgmove") || "true") !== false; } catch (e) { return true; } }
  function isDark() { var th = root.getAttribute("data-theme"); return th ? th === "dark" : !!(window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches); }
  function wanted() { return root.getAttribute("data-bgn") === "malla" && isDark(); }
  function moving() { return lsMove() && !(RM && RM.matches) && !document.hidden && !document.querySelector(".gx-top"); }
  var VS = [
    "attribute vec2 a;",
    "uniform vec2 res; uniform float t, dpr, F, S;",
    "varying float vI; varying vec2 vL; varying float vF; varying float vS;",
    "const float SN = " + SN.toFixed(6) + ", CS = " + CS.toFixed(6) + ";",
    // Altura de la superficie: ondas largas que se cruzan; sus fases y alturas cambian a ritmos distintos.
    "float h(vec2 p){",
    "  float x = p.x, z = p.y;",
    "  float w = 0.200*sin(0.90*x + 1.10*z + 0.12*t + 1.2*sin(0.029*t))",
    "          + 0.120*sin(-0.60*x + 1.60*z - 0.09*t + 1.0 + 0.9*sin(0.021*t + 2.0))",
    "          + 0.050*sin(1.70*x + 0.80*z + 0.15*t + 4.0)*(0.6 + 0.4*sin(0.037*t + 4.0))",
    "          + 0.100*sin(0.35*x - 0.50*z + 0.05*t + 2.0*sin(0.016*t + 0.5));",
    "  return w;",
    "}",
    "void main(){",
    "  vec2 g = a;",
    "  float y = h(g);",
    "  float e = 0.03;",
    "  float dx = (h(g + vec2(e, 0.)) - y)/e, dz = (h(g + vec2(0., e)) - y)/e;",
    "  vec3 nr = normalize(vec3(-dx, 1.0, -dz));",
    "  vec3 d = vec3(g.x, y - 1.0, g.y);",                       // del ojo al punto
    "  float dep = -d.y*SN + d.z*CS, up = d.y*CS + d.z*SN;",
    "  if (dep < 0.08) { gl_Position = vec4(2.0, 2.0, 0.0, 1.0); gl_PointSize = 0.0; vI = 0.0; vF = 1.0; vS = 0.0; return; }",
    "  vec2 sc = vec2(d.x, up)*F/dep;",
    "  gl_Position = vec4(sc.x/(res.x*0.5), sc.y/(res.y*0.5), 0.0, 1.0);",
    "  float sp = F*S/dep;",                                     // separación en pantalla (px)
    // Luz que viene del fondo, arriba y algo a la derecha; brillo suave donde la superficie la refleja hacia ti.
    "  vec3 L = normalize(vec3(0.30, 0.38, 0.88));",
    "  vec3 V = normalize(-d);",
    "  float dif = max(dot(nr, L), 0.0);",
    "  float spe = pow(max(dot(nr, normalize(L + V)), 0.0), 40.0);",
    "  vec2 u = sc/res + 0.5;",                                  // 0..1 en pantalla (y hacia arriba)
    "  float pool = (0.55 + 0.45*smoothstep(0.1, 1.0, 0.55*u.x + 0.45*u.y))*(0.40 + 0.60*smoothstep(-0.05, 0.55, u.y));",
    "  float far = 0.70 + 0.30*smoothstep(2.5, 7.0, sp);",       // lo lejano se apaga un poco
    "  float tilt = dot(nr.xz, normalize(vec2(0.30, 0.95)));",          // cuánto mira la ladera hacia la luz
    "  float sh = 0.5 + 0.5*clamp(tilt*3.2, -1.0, 1.0);",
    "  float graz = smoothstep(0.25, 0.60, abs(dot(nr, V))/max(V.y, 0.05));",           // laderas vistas de canto: no amontonar brillo
    "  vI = (0.45 + 0.60*sh*sh + 0.25*spe)*pool*far*graz;",
    "  vS = smoothstep(5.0, 10.0, sp);",                          // 1 = media luna nítida; 0 = punto suave (evita el muaré)
    "  vF = clamp(abs(dot(nr, V)), 0.45, 1.0);",                // achatado por la perspectiva
    "  vL = normalize(vec2(0.15 + nr.x*1.2, 1.0));",  // de qué lado brilla cada punto
    "  gl_PointSize = max(sp*0.78*dpr, 2.5);",
    "}"
  ].join("\n");
  var FS = [
    "precision mediump float;",
    "uniform float K;",
    "varying float vI; varying vec2 vL; varying float vF; varying float vS;",
    "void main(){",
    "  vec2 c = gl_PointCoord*2.0 - 1.0; c.y = -c.y/vF;",                       // elipse: más ancha que alta
    "  float r = length(c); if (r > 1.0) discard;",
    "  float rim = smoothstep(0.60, 0.82, r)*(1.0 - smoothstep(0.87, 1.0, r));",   // arco fino en el borde
    "  float side = max(dot(c/max(r, 0.001), vL), 0.0);",
    "  float cres = rim*pow(side, 2.5);",                                        // media luna arriba
    "  float soft = 0.80*exp(-r*r*3.5);",
    "  float body = 0.05*(1.0 - smoothstep(0.4, 1.0, r));",                     // cuerpo casi invisible
    "  float i = clamp(vI*mix(soft, body + 1.6*cres, vS)*K, 0.0, 1.0);",
    "  vec3 col = mix(vec3(0.62, 0.67, 0.74), vec3(0.96, 0.97, 1.0), cres*vS);",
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
    gl.useProgram(prog); ["res", "t", "dpr", "F", "S", "K"].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
    buf = gl.createBuffer(); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); stop(); }, false);
    resize(); return true;
  }
  // Rejilla al tresbolillo sobre el suelo, solo la parte que se ve (un trapecio), con margen para las ondas.
  function resize() {
    if (!cv) return;
    cssW = innerWidth; cssH = innerHeight; dpr = Math.min(window.devicePixelRatio || 1, 2);
    F = cssH * 0.9;
    var rb = -0.5 * cssH / F, rt = 0.5 * cssH / F;
    var tb = 1 / (SN - rb * CS), tt = 1 / (SN - rt * CS);
    var depB = tb, zB = tb * (CS + rb * SN), zT = tt * (CS + rt * SN);
    var px = cssW < 700 ? 12 : 18;                        // separación de los puntos de abajo, en px
    S = px * depB / F;
    var z0 = zB - 0.5, z1 = Math.min(zT * 1.18 + 0.3, (F * S / 2.1 - SN) / CS), dz = S * 0.866, ratio = (cssW * 0.5) / F;
    var pts = [], row = 0;
    for (var z = z0; z <= z1; z += dz, row++) {
      var dep = SN + z * CS, xh = dep * ratio * 1.1 + S * 3, off = (row & 1) ? S * 0.5 : 0;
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
    gl.uniform2f(U.res, cssW, cssH); gl.uniform1f(U.t, 60 + t * 0.55); gl.uniform1f(U.dpr, dpr); gl.uniform1f(U.F, F); gl.uniform1f(U.S, S); gl.uniform1f(U.K, 0.42);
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
  function check() { if (wanted()) start(); else stop(); }
  new MutationObserver(check).observe(root, { attributes: true, attributeFilter: ["data-bgn", "data-theme"] });
  if (window.matchMedia) matchMedia("(prefers-color-scheme: dark)").addEventListener("change", check);
  var rt = 0; addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(resize, 150); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden && cv && !raf) raf = requestAnimationFrame(loop); });
  window.tkBgCheck = check; window.tkBgInfo = function () { return { on: !!cv && cv.style.display !== "none", paused: paused, points: n }; };
  // Para afinar a mano desde la consola: tkBgAt(segundos) dibuja un instante concreto.
  window.tkBgAt = function (s) { tPause = s * 1000; paused = true; draw(s); };
  if (document.body) check(); else document.addEventListener("DOMContentLoaded", check);
})();
