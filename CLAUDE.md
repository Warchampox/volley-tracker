# VB Prep — reglas del proyecto

App de preparación física para voleibolistas (antes GOAT, antes Pesitas).
HTML/CSS/JS plano en GitHub Pages: https://warchampox.github.io/volley-tracker/

## Antes de tocar algo, lee su archivo
Este archivo se carga entero en cada sesión: acá van solo las reglas que valen
siempre. El detalle vive en `docs/` y ES obligatorio leerlo antes de cambiar
esa parte. No leas los demás.

| Si vas a tocar… | Lee |
| --- | --- |
| cualquier cosa que se vea: color, letra, tamaño, espacio, ícono | `docs/estilo.md` |
| una pantalla, fila, menú, hoja, gesto, el editor u Organizar | `docs/componentes.md` |
| datos guardados, exportar, importar, historial, récords, eliminar ejercicios | `docs/datos.md` |
| sprints o semanas de una rutina | `docs/sprints-y-semanas.md` |
| circuitos, su editor, la biblioteca o el reproductor | `docs/circuitos.md` |
| cualquier movimiento o transición | `docs/animaciones.md` |
| mapa muscular, músculos sugeridos, saltos | `docs/mapa-muscular.md` |
| "Cómo se hace", imágenes de ejercicios | `docs/guias-ejercicios.md` |
| el tutorial | `docs/tutorial.md` |
| logo, íconos, nombre, imágenes para compartir | `docs/marca.md` |

Historia: `STATUS.md` (lo reciente) y `docs/bitacora-2026.md` (todo lo
anterior; buscar con grep, nunca leerla entera).

## Reglas que nunca se rompen
- Marca: "VB Prep". No se cambian el repo, la URL, `app: "volley-tracker"` del
  JSON ni las llaves de localStorage. Logo e íconos son PNG de Canva: no se
  dibujan a mano. Sin escudos ni logos de terceros.
- El repo es público: nada de datos personales ni imágenes de bibliotecas
  comerciales.
- El historial no cambia por editar o eliminar algo del catálogo (`histMap`).
- Solo el respaldo completo reemplaza datos; los archivos parciales agregan y
  nunca traen 1RM.
- Todo recorrido de `exercises` contempla los circuitos (`exItems`,
  `isCircuit`, `itemExerciseIds`). El de las rutinas, además, todas sus
  semanas (`routineItems`, `routineLists`, `mapRoutineLists`).
- Al quitar o mover ítems de una lista: `supersetGroups(lista)` ANTES del
  cambio y `normalizeLinks(lista, grupos)` después.
- Todo texto o id que entra al HTML pasa por `esc()`.
- Un efecto con retraso (setTimeout, fin de una animación) vuelve a comprobar
  que la sesión y la serie siguen ahí: el usuario pudo terminar entremedio.
- `CACHE_NAME` de sw.js sube en cada entrega.
- Confirmaciones propias (`askConfirm`), nunca `confirm()` del navegador.
- Textos en español de Chile, simples. Sin "che" ni argentinismos.

## Qué decide Claude y qué se pregunta (Martín, 2026-12-22)
- Claude decide solo: cómo programarlo, el orden del código, las pruebas, los
  arreglos de fallas y los detalles de interfaz que sigan el estilo actual. Lo
  que decida lo dice al final.
- Se pregunta antes de: cambiar cómo se guardan los datos, quitar algo que
  Martín usa, cambiar la navegación o el estilo general, sumar servicios
  externos o algo pagado, y publicar.

## Pruebas (obligatorias)
- `python3 -m http.server 8734` y abrir `http://localhost:8734/tests/`. Tiene
  que terminar con 0 fallas antes de cada commit. `?solo=texto` corre algunas;
  `?robot=1200&semilla=3` toca la app al azar y revisa reglas generales.
- Corren en el navegador, sin instalar nada, con memoria y reloj propios: no
  tocan los datos de la app. No se publican (ver pages.yml).
- Falla nueva: primero la prueba que la reproduce (FALLA), después el arreglo.
- Correr el robot después de tocar gestos, Organizar, el reproductor o render().
- Las pruebas no cubren el arrastre con el dedo, sonido, vibración, pantalla
  encendida ni iPhone: eso queda anotado como pendiente en STATUS.md.

## Arquitectura (2026-12-22: abierta a cambios justificados)
- Las restricciones de antes ya no son un muro (Martín, 2026-12-22): si algo
  hace la app más completa u orgánica se propone, con su costo. Lo de abajo es
  el punto de partida porque hoy funciona, no porque esté prohibido cambiarlo.
  Se mantienen: sin cuentas ni backend, sin feed social, sin voz en circuitos.
- `tests/` es parte del repo (aprobado 2026-12-22).
- HTML/CSS/JS plano, sin build ni framework: index.html, estilos.css y app.js
  (toda la lógica), más `bodymap.js` e `inicio.js`. Librerías externas por CDN
  (Chart.js, SortableJS), sin npm ni bundler.
- `bodymap.js` (2026-10-27): solo datos (MUSCLES y BODY_MAP: trazos SVG de
  react-native-body-highlighter, licencia MIT). Se carga con `defer` antes de
  app.js. El aviso de licencia de su encabezado es obligatorio: no borrarlo.
  Etiquetas visibles: `gluteos` = "Glúteo mayor" y `abductores` = "Glúteo
  medio" (los ids no cambian).
- `inicio.js` (2026-12-23): la animación al abrir la app, aparte de app.js. Sus
  trazos son datos generados: no editarlos a mano. Ver `docs/animaciones.md`.
- sw.js: la instalación pide cada archivo con `cache: "reload"` para no
  guardar versiones viejas desde la caché HTTP del navegador; no quitarlo.
- Persistencia: localStorage (`routines`, `sessions`, `custom-exercises`,
  `exercise-groups`, `routine-folders`, `circuits`, `settings`,
  `deleted-exercises` y `active-session`, la sesión en curso). Detalle en
  `docs/datos.md`. Sin backend: entre dispositivos se pasa a mano, exportando e
  importando el JSON; no proponer alternativas salvo pedido explícito.
- Excepción aprobada (2026-11-20): IndexedDB SOLO para las imágenes de las
  guías de ejercicios (base `vbprep-media`, store `media`), porque
  localStorage no aguanta GIFs. Nada más va ahí. Ver `docs/guias-ejercicios.md`.
- Deploy: GitHub Pages con GitHub Actions (`.github/workflows/pages.yml`) en cada
  push a `main`. Publica solo la app: `tests/`, `docs/`, `.claude/` y los `.md`
  quedan fuera. No volver a "Deploy from a branch" (se quedaba colgado).
- La pestaña "Partidos" se hizo y se sacó en agosto de 2026. Si se retoma, el diseño
  está en `docs/bitacora-2026.md` (buscar 2026-08-07 a 2026-08-26).

## Diseño (decidido, no reabrir sin pedido explícito)
El detalle, con todos los valores, está en `docs/estilo.md`. Lo esencial:
- Tabla (ref. Hevy), sin tarjetas, fondo negro, fuente del sistema. Sin fuentes web.
- Colores con un solo uso: azul = marca, ámbar = PR, verde = serie completada,
  morado = superserie, naranja = drop set, rosado = sprints, rojo = eliminar o fallida.
- Tamaños, espacios, radios y colores salen siempre de los tokens de `:root`.
- Números con `fmtNum()` y espacio antes de la unidad: `52,5 kg`.
- La skill `impeccable` es material de consulta: si choca con `docs/estilo.md`,
  gana `docs/estilo.md`. Está sin sus programas (carpeta `scripts/`): saltarse esos
  pasos y mirar capturas a 390 y 360 px. No crear PRODUCT.md ni DESIGN.md.

## Al compactar
Este archivo se vuelve a leer solo. Del resto, conservar: qué se está haciendo y qué
falta, los archivos en edición, lo que Martín decidió y las fallas sin resolver.

## Bitácora de sesión
Antes de terminar cada sesión, agrega una entrada al final de STATUS.md (12 líneas
como máximo, sin reescribir lo anterior) con:
- Qué se implementó
- Qué quedó pendiente de probar
- Decisiones que no estén ya en `docs/`
Una decisión duradera va además en su archivo de `docs/`; acá, solo si vale para
toda la app. Si STATUS.md pasa de 250 líneas, mueve sus entradas más antiguas al
final de `docs/bitacora-2026.md`.
