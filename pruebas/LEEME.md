# Pruebas de Tickora (Playwright)

1. Instala, una vez, dentro de esta carpeta:
   ```
   npm i playwright
   npx playwright install chromium
   ```
2. Arranca la web en local desde la raíz del repositorio. Se para entre respuestas, así que arráncala en la misma orden que la prueba:
   ```
   (python3 -m http.server 8123 >/tmp/srv.log 2>&1 &)
   ```
3. Ejecuta una prueba: `node t-cuentas.js`. Con `MOB=1` se ejecuta en el móvil, y con `W=` y `H=` cambias el tamaño de pantalla en las que lo admiten.

## Qué hay
- `harness.js`: `open({ mobile, w, h, hash, ls, init })` abre la app en http://localhost:8123.
  - Simula Supabase.
  - La función `velas` devuelve velas sintéticas, siempre con `deep: true`.
- `mockcuentas.js`: datos de ejemplo de cuentas de verdad, práctica en directo, un reto en directo, un reto con datos pasados y backtesting.
- `t-dedo.js`: backtesting en el móvil con toques de verdad. Para probar algo del dedo sobre las velas usa `page.touchscreen.tap`, no `page.mouse`.
- `t-carga.js`: más de 1.000 operaciones (carga y descarga completas) y el saldo dentro de su tarjeta.
- `t-mejorar.js`: «Mejorar» de principio a fin (propuesta, ejercicio, regla, aviso, Hoy, comprobación). En móvil, con `MOB=1`; con `SHOT=carpeta` guarda capturas.
- `t-mejorar2.js`: «Mejorar», Salida, Entrada y Análisis (velas, «si las hubieras dejado» y sus ejercicios). Con `PARTE=1`, `2` o `3` se lanza por trozos.
- `t-progreso.js`: las 3 páginas de Progreso (secciones, direcciones antiguas, un solo periodo y los extras de Backtesting). En móvil, con `MOB=1`.
- `t-hoja.js`: la hoja libre del cuaderno (lápiz, goma, texto, elementos, gráfico de una operación, deshacer, guardar, imagen y volver a abrir). En móvil, con `MOB=1`; con `SHOT=carpeta` guarda capturas.
- `t-basica.js`: lo básico de la hoja en blanco: teclear, corregir, elegir, borrar y que todo quepa. `MOB=1`, `SHOT=carpeta`.
- `t-herramientas.js`: las herramientas del gráfico dentro de la hoja (se pintan todas), ajustes, texto, guías, imán, alinear, bloquear y copiar. `MOB=1`, `SHOT=carpeta`.
- `t-notas.js`: la lista de hojas de Diario › Notas, sus opciones y lo de antes. `MOB=1`, `THEME=light`, `SHOT=carpeta`.
- `t-manual.js`: «Tu manual» vacío, lleno, la respuesta de cada momento, la imagen y qué pasa si no carga.
- `t-*.js`: cada una escribe OK o NO, y muchas acaban con «TODO BIEN» o «HAY FALLOS».
  - Algunas son de diagnóstico: solo escriben datos y «errores: []».
  - `t-seldel` da 2 avisos que ya estaban: tridente de Schiff y VWAP anclado.
- `proxytest.ts` y `proxy-e2e.ts`: pruebas de Deno del servidor de velas (`supabase/functions/velas/servidor.ts`), con `deno run -A`.

- `t-precios.js`: los precios al instante con fuentes falsas (rellena lo que falta, mueve la vela, la mecha, futuros, lista y qué pasa si se caen). `MOB=1`. En las demás pruebas `harness.js` quita `precios.js`; para usarlo, `open({ precios: true })`.

Los datos de ejemplo son inventados: no pongas aquí datos reales, porque el repositorio es público.
- `t-ajustes.js`: el fondo y los ajustes viajan con la cuenta a otra dirección de la web, y no se pisan en un navegador que ya se usaba.
- `t-seguridad.js`: un enlace con la sesión de otra persona no cambia de cuenta, la web no carga código de fuera y el precio en vivo va por un canal privado.
- `t-excel.js`: subir el informe de MetaTrader en Excel (.xlsx y .xls) y descargar el Excel del backtesting (`MOB=1` en el móvil).
- `t-orden.js` (`m` para el móvil): los ajustes por partes, el buscador, «Dejar como venía», Cancelar y las ventanas de cada dibujo.
- `t-gesto.js`: dibujar apretando, estirando y soltando, con el dedo y con el ratón, y a toques sueltos.
- `t-texto.js` (`m` para el móvil): el texto de un cuadrado o una línea no se queda solo en un marco donde el dibujo ya no se ve, y los dibujos siguen en sus precios y horas.
- `t-noticias.js`: la página Noticias (periodos, calendario, filtros, buscador, días pasados y «ver en el gráfico»). `MOB=1`, `THEME=light`, `SHOT=carpeta`.
- `t-noticias2.js`: el desplegable «Noticias» del gráfico (elegir día, ir a la vela y reproducir desde antes). `MOB=1`, `THEME=light`, `SHOT=carpeta`.
- `t-conectar.js`: «Conectar MetaTrader» de principio a fin (pasos, código, aviso solo de «Conectado», sin señal, solo móvil) y la pregunta de las cuentas de fondeo. `MOB=1`, `THEME=light`, `SHOT=carpeta`.
- `t-centimos.js`: una cuenta de céntimos junto a otra en dólares (totales, saldo, límites, lote y crear la cuenta). `MOB=1`, `THEME=light`, `SHOT=carpeta`.
- `t-sinstop.js`: una operación cerrada sin stop enseña su dinero en Calendario, Operaciones, Inicio y su ficha.
- `t-entradas.js`: abrir y cerrar entradas de práctica (la de otro mercado usa su precio, no se repiten, mover el stop, precios con punto o coma y la ventana de la orden). `MOB=1`, `SHOT=carpeta`.
- `t-codigo.js`: indicadores con código (crear, fallo con su línea, ajustes, mismos valores que los de Tickora, guardar, cambiar y borrar). `MOB=1`, `THEME=light`, `SHOT=carpeta`.
- `t-objetivos.js`: «Tus objetivos» con varios en cada plazo (añadir, editar, quitar, guardar y empezar otra vez). `MOB=1`, `THEME=light`, `SHOT=carpeta`.
- `t-segundos.js`: velas de 15 y 30 segundos, a la vista en el menú y también en futuros (MNQ). `MOB=1`, `SHOT=carpeta`.
- `t-abrir.js`: preparar la entrada con sus líneas, confirmar, cerrar la mitad, stop a la entrada, dar la vuelta, cerrar, y el stop que salta aunque se mire otro mercado. `MOB=1`, `SHOT=carpeta`. En otras pruebas, para abrir una entrada: pulsa Comprar y luego `[data-en="ok"]`.
- `t-operar.js`: que los datos cuadren al operar: la orden va a la cuenta elegida, límites de la de fondeo, riesgo con el lote de verdad, y la práctica igual en dos aparatos. `PARTE=mt5` o `PARTE=practica` hacen la mitad; también con `MOB=1`.
- `t-foto.js`: la foto de cada operación con el gráfico de Tickora (colores de cada uno, indicadores, dibujos, otro precio en el bróker, sin velas y «Ver en el gráfico»). `MOB=1`, `THEME=light`, `SHOT=carpeta`.
