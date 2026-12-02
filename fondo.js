/* Fondo «Malla»: una lámina de puntos en relieve que ondula despacio (dic 2026, lo pidió Marcos).
   - WebGL: cada punto es una pequeña cúpula con un brillo en forma de media luna, como una malla metálica.
   - El movimiento es la suma de varias ondas lentas con frecuencias que no se repiten: parece aleatorio pero es suave.
   - Solo en modo oscuro con el fondo «Malla» (html[data-bgn="malla"]).
   - Quieto si el dispositivo pide reducir el movimiento, si se apaga en Estilo (tk-bgmove = false) o si no hay WebGL.
   - Se pausa con la pestaña oculta y mientras está abierto el gráfico, para no gastar. */
(function () {
  "use strict";
  var root = document.documentElement, cv = null, gl = null, prog = null, buf = null, n = 0, raf = 0, t0 = performance.now(), tPause = 0, paused = false, last = 0, cssW = 0, cssH = 0, dpr = 1, U = {};
  var RM = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  function lsMove() { try { return JSON.parse(localStorage.getItem("tk-bgmove") || "true") !== false; } catch (e) { return true; } }
  function isDark() { var th = root.getAttribute("data-theme"); return th ? th === "dark" : !!(window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches); }
  function wanted() { return root.getAttribute("data-bgn") === "malla" && isDark(); }
  function moving() { return lsMove() && !(RM && RM.matches) && !document.hidden && !document.querySelector(".gx-top"); }

  var VS = [
    "attribute vec2 a;",
    "uniform vec2 res; uniform float t, dpr, sp;",
    "varying float vB; varying vec3 vN;",
    "uniform vec2 res2;",
    "float h(vec2 p){",
    "  float z = 0.42*sin(1.00*p.x + 0.50*p.y + 0.30*t)",
    "          + 0.28*sin(-0.70*p.x + 1.30*p.y + 0.22*t + 1.3)",
    "          + 0.14*sin(1.90*p.x - 0.80*p.y + 0.45*t + 4.0)",
    "          + 0.08*sin(0.40*p.x + 2.60*p.y - 0.36*t + 2.2);",
    "  vec2 P = res2/260.0;",
    "  float c = 0.75*(p.x - P.x*0.72) + 0.28*(p.y - P.y*0.5) - 0.75*sin(0.083*t) - 0.4*sin(0.051*t + 1.7);",
    "  return z + 2.1*exp(-c*c*0.7);",
    "}",
    "void main(){",
    "  vec2 s = a*res;",
    "  vec2 p = s/260.0;",
    "  float z = h(p), e = 0.02;",
    "  float dx = (h(p+vec2(e,0.)) - z)/e, dy = (h(p+vec2(0.,e)) - z)/e;",
    "  vec3 n = normalize(vec3(-dx*1.3, -dy*1.3, 1.0));",
    "  float u = clamp(a.x, 0.0, 1.0);",
    "  vec2 c = res*vec2(0.62, 0.48);",
    "  float ps = 1.0/(1.0 - z*0.15);",
    "  vec2 q = c + (s - c)*ps + vec2(z*72.0*(0.3 + u), z*20.0);",
    "  vec3 L = normalize(vec3(0.85, -0.30, 0.42));",
    "  float dif = max(dot(n, L), 0.0);",
    "  float spe = pow(max(dot(reflect(-L, n), vec3(0.,0.,1.)), 0.0), 7.0);",
    "  float wide = step(700.0, res.x);",
    "  float side = mix(0.30 + 0.70*u, 0.07 + 0.93*pow(smoothstep(0.0, 1.0, u), 1.25), wide);",
    "  float mid = 1.0 - 0.5*wide*smoothstep(0.40, 0.0, abs(u - 0.5))*smoothstep(0.35, 0.62, a.y);",
    "  vec2 hc = (s/res - vec2(0.5, 0.2))*vec2(1.0, 1.7);",
    "  float calm = 1.0 - 0.55*exp(-dot(hc, hc)*6.0);",
    "  vB = (0.20 + 1.15*pow(dif, 1.5) + 1.2*spe) * side * calm * mid * 0.9;",
    "  vN = n;",
    "  gl_Position = vec4(q/res*2.0 - 1.0, 0.0, 1.0); gl_Position.y = -gl_Position.y;",
    "  gl_PointSize = sp*0.56*pow(ps, 1.6) * dpr * (0.85 + 0.3*u);",
    "}"
  ].join("\n");
  var FS = [
    "precision mediump float;",
    "varying float vB; varying vec3 vN;",
    "void main(){",
    "  vec2 c = gl_PointCoord*2.0 - 1.0; c.y = -c.y;",
    "  float r = dot(c, c); if (r > 1.0) discard;",
    "  vec3 sn = normalize(vec3(c, sqrt(1.0 - r)));",
    "  vec3 L = normalize(vec3(0.70 + vN.x*0.5, 0.42 - vN.y*0.5, 0.45));",
    "  float lit = pow(max(dot(sn, L), 0.0), 1.7);",
    "  float a = (0.28 + 0.72*lit) * clamp(vB, 0.0, 1.3) * (1.0 - smoothstep(0.62, 1.0, r));",
    "  vec3 col = mix(vec3(0.30, 0.34, 0.40), vec3(0.95, 0.97, 1.0), clamp(lit*vB, 0.0, 1.0));",
    "  gl_FragColor = vec4(col*min(a, 1.0), min(a, 1.0));",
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
    gl.useProgram(prog); ["res", "res2", "t", "dpr", "sp"].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
    buf = gl.createBuffer(); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); stop(); }, false);
    resize(); return true;
  }
  var SP = 9;
  function resize() {
    if (!cv) return;
    cssW = innerWidth; cssH = innerHeight; dpr = Math.min(window.devicePixelRatio || 1, 2);
    SP = cssW < 700 ? 8.5 : 10;
    cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr); gl.viewport(0, 0, cv.width, cv.height);
    var cols = Math.ceil(cssW * 1.5 / SP) + 2, rows = Math.ceil(cssH * 1.5 / SP) + 2, a = new Float32Array(cols * rows * 2), k = 0;
    for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) { a[k++] = (i * SP - cssW * 0.25) / cssW; a[k++] = (j * SP - cssH * 0.25) / cssH; }
    n = cols * rows; gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, "a"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    draw(curT());
  }
  function curT() { return (paused ? tPause : (performance.now() - t0)) / 1000; }
  function draw(t) {
    if (!gl) return;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.res, cssW, cssH); gl.uniform2f(U.res2, cssW, cssH); gl.uniform1f(U.t, 40 + t); gl.uniform1f(U.dpr, dpr); gl.uniform1f(U.sp, SP);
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
  window.tkBgCheck = check; window.tkBgInfo = function () { return { on: !!cv && cv.style.display !== "none", paused: paused }; };
  if (document.body) check(); else document.addEventListener("DOMContentLoaded", check);
})();
