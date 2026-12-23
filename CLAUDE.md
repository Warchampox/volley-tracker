# VB Prep — reglas del proyecto

App de preparación física para voleibolistas (antes GOAT, antes Pesitas).
HTML/CSS/JS plano en GitHub Pages: https://warchampox.github.io/volley-tracker/

## Antes de tocar algo, lee su archivo
Este archivo se carga entero en cada sesión: acá van solo las reglas que valen
siempre. El detalle vive en `docs/` y ES obligatorio leerlo antes de cambiar
esa parte. No leas los demás.

| Si vas a tocar… | Lee |
| --- | --- |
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
- HTML/CSS/JS plano, sin build ni framework. 3 archivos: index.html,
  estilos.css, app.js. Librerías externas solo por CDN (ej. Chart.js,
  SortableJS), nunca npm/bundler.
- Excepción aprobada (2026-10-27): `bodymap.js`, un cuarto archivo SOLO DE
  DATOS (MUSCLES y BODY_MAP: trazos SVG de react-native-body-highlighter,
  licencia MIT). Se carga con `defer` antes de app.js y está en el precache
  de sw.js. Toda la lógica sigue en app.js. El comentario con el aviso de
  licencia MIT de su encabezado es OBLIGATORIO: no borrarlo. Etiquetas
  visibles: `gluteos` = "Glúteo mayor" y `abductores` = "Glúteo medio" (los
  ids no cambian).
- `inicio.js` (2026-12-23): la animación al abrir la app, aparte de app.js. Sus
  trazos son datos generados: no editarlos a mano. Ver `docs/animaciones.md`.
- sw.js: subir `CACHE_NAME` en cada entrega. La instalación pide cada
  archivo con `cache: "reload"` para no guardar versiones viejas desde la
  caché HTTP del navegador; no quitarlo.
- Persistencia: localStorage (routines, sessions, custom-exercises,
  settings, circuits — los circuitos guardados para reusar, plantillas sin
  `log`; van en el respaldo completo, la importación y Borrar datos). Sin backend. Sync entre dispositivos es manual, vía
  exportar/importar JSON — no proponer alternativas salvo pedido
  explícito.
- Excepción aprobada (2026-11-20): IndexedDB SOLO para las imágenes de las
  guías de ejercicios (base `vbprep-media`, store `media`), porque
  localStorage no aguanta GIFs. Nada más va ahí. Ver "Guías de ejercicios".
- Deploy: GitHub Pages vía GitHub Actions
  (.github/workflows/pages.yml, publica el repo tal cual, sin build).
  No usa el sistema viejo "Deploy from a branch" (Jekyll) — se cambió
  el 2026-08-07 porque ese quedó colgado/fallando sin motivo claro.
- Pestaña "Partidos" (vóleibol, vía la Volleyball API de Highlightly):
  se construyó completa entre el 2026-08-07 y 2026-08-08 y se dejó de
  lado el 2026-08-26 — código removido de app.js/estilos.css, no
  aparece en NAV_ITEMS. No hace falta migrar ni limpiar localStorage
  de quien la haya probado, el código ya no lee ni escribe esas
  llaves. Si se retoma, el diseño completo (equipos favoritos,
  calendario mensual, banderas vs logos, compartir, cuota manual,
  etc.) ya quedó validado — ver STATUS.md de esas fechas antes de
  repartir desde cero.

## Diseño visual (decidido, no reabrir sin pedido explícito)
- Estilo tabla (ref. Hevy): sin tarjetas encajonadas, divisores finos,
  radio de esquina solo en elementos táctiles, acento vertical por
  grupo muscular.
- Paleta: acento de marca azul cobalto #3B6FE0 (`--blue`) SOLO en
  rellenos y bordes (botones primarios, ▶, barras de gráficos,
  interruptores, check de selección, subrayado de foco). Todo texto o
  ícono azul usa `--blue-text` #5A8BEE (el #3B6FE0 como texto no llega a
  4,5:1). Ámbar EXCLUSIVO para
  PR/trofeo, verde EXCLUSIVO para serie completada — no reasignar esos
  colores a nada más. Sin marca de agua. Sin tinte de fondo en bloques, con dos
  excepciones: circuito (azul) y sprints (rosado).
- Tipografía (2026-10-23): UNA familia, la del sistema (SF en iPhone,
  Roboto en Android), en una sola variable `--font`
  (`system-ui, -apple-system, "Roboto", "Segoe UI", sans-serif`). Sin
  fuentes web (ni Google Fonts ni archivos propios). La jerarquía se hace
  con peso y tamaño: título de pestaña 32/700 (`letter-spacing: -0.01em`),
  titular del resumen 32/700, número héroe 88/800 (-0.02em), nombres de
  rutina y ejercicio en bloques 20/600, nombres en filas de lista 15/500,
  valores de series 18/600, botones 600, texto normal 400. Los números en
  columnas (series, reloj, stats, "Última vez", ejes, fechas) llevan
  `font-variant-numeric: tabular-nums` (utilidad `.vt-num`). El canvas de
  compartir y Chart.js usan la misma familia del sistema.
  Barlow Condensed e IBM Plex Sans/Mono se DESCARTARON el 2026-10-23 por
  pedido de Martín ("se ve hecha por IA"; tampoco convencieron Archivo ni
  Saira como familia única): no volver a proponerlas ni proponer otra
  fuente web.
- Reglas de mayúsculas (2026-10-23). En MAYÚSCULA solo: encabezados de
  columna (KG, REPS, SERIES, TIEMPO, DESC., también KG / %1RM del editor)
  en `--fs-xs` 600, y labels de sección (ESTA SEMANA, RÉCORDS, LO QUE
  HICISTE, nombres de grupo y de carpeta) en `--fs-sm` 600; los dos con
  `--track` 0.02em. Todo lo demás en formato normal: títulos de pestaña,
  botones, títulos de hojas, nav, labels de stats y formularios, el
  encabezado de Organizar. Nombres de ejercicio, de rutina y notas libres
  nunca en mayúscula.
- Neutros de plataforma (2026-10-23, modelo de etiquetas de iOS en modo
  oscuro: el gris es el mismo blanco con opacidad). `--bg` #000 (tiene que
  ser IDÉNTICO a `background_color` / `theme_color` de manifest.json, al
  meta theme-color y al fondo del ícono maskable, o la splash muestra un
  marco), `--surface` #1C1C1E, `--surface-2` #2C2C2E, `--surface-3`
  #3A3A3C (botones dentro de un menú flotante), `--line`
  rgba(84,84,88,.55). Texto: `--text` #FFF (tinta principal),
  `--text-dim` rgba(235,235,245,.60) (secundario, ≥ 5,3:1 sobre los tres
  fondos), `--text-faint` rgba(235,235,245,.30) (terciario). NUNCA un gris
  hexadecimal propio, en CSS ni en JS: Chart.js y el canvas leen los
  tokens con `cssVar()`.
- Regla de tinta: en `--text` va lo que se lee como dato o identidad
  (nombres de rutina, ejercicio y sesión; valores de series y objetivos;
  los valores de "Última vez"; mejor marca y números de stats; texto de
  botones). En `--text-dim`: etiquetas, unidades, fechas, subtítulos, la
  lista de ejercicios bajo cada rutina, labels de sección y encabezados de
  columna. En `--text-faint`: placeholders, el "×" entre kg y reps, los
  "·" separadores (`sepJoin`), el RPE vacío ("—") de la tabla de Última
  vez y controles deshabilitados (en vez de bajar la opacidad).
- Eyebrows: solo los que informan (fecha de sesión, grupo en el detalle de
  ejercicio, "Sesión nº N · fecha", "Editar rutina / Nueva rutina"), en
  `--fs-xs`, sin mayúscula forzada, en `--blue-text`. Los encabezados
  de pestaña van solo con el título (sin "SET 0X · …").
- Ícono-acción SIN recuadro: un ícono que es una acción (volver,
  nuevo, exportar, ⋯, cronometrar, etc.) va sin fondo ni borde, con
  área táctil de 44×44 e ícono de 24px (`.vt-btn-icon`); el fondo
  aparece solo al presionar. Excepciones — los únicos con forma
  propia: el check de serie, el círculo azul ▶ de Iniciar, los
  botones primarios y los selectores con opción activa (píldoras,
  interruptor, RPE 1–10).
- Colores reservados: ámbar = PR, verde = serie completada, azul
  #3B6FE0 = marca, morado = superserie, naranja = drop set, rosado
  `--sprint` #E0609F = sprints (bloque y sección propia: se hacen en la pista, no
  en el gimnasio), rojo =
  eliminar/fallida (`--red-fill` #B24A40 para rellenos con texto blanco,
  `--red-text` #D46A60 para texto e íconos). Los grupos musculares NUNCA usan uno de esos ni
  repiten color entre sí. Paleta por defecto (`DEFAULT_GROUPS`):
  Piernas #3FB0A6 · Pliometría #D86A9C · Empuje #A9C54A · Tracción
  #4FB7E3 · Hombro #C26AD8 · Core #A89F91 · Custom #6E7681; el
  selector (`GROUP_PALETTE`) suma #E3C94F y #7FA7FF. Los grupos
  viejos se migraron una vez (`settings.groupPaletteV2`,
  `migrateGroupColors`); uno recoloreado a mano no se toca.
- Unidades de volumen: el de UNA sesión va siempre en kg (`3.636 kg`:
  resumen, fila y detalle de sesión, barra minimizada); las toneladas
  (`7,3 t`) son solo para totales de semana o mes (`fmtVolume`).
- Notas (del entrenador, de sesión, de serie): texto normal en
  `--text-dim`, nunca en cursiva.
- No reproducir escudos/logos de clubes o marcas registradas. Dejar
  placeholders de imagen con fallback para que el usuario los agregue.

## Escala de diseño (2026-10-01, no reabrir sin pedido explícito)
Regla: **nunca valores sueltos de font-size / spacing / radius /
tracking; siempre tokens** (definidos en `:root` de estilos.css). Vale
también para los `style=""` inline de app.js. Se quedan en px solo 0,
1px y 2px (ajustes ópticos), los `calc()`, el 100px de holgura de la
nav y los anchos/altos de elementos (columnas, botones, círculos).
- Tamaños: `--fs-xs` 11px (encabezados de columna) · `--fs-sm` 13px
  (texto secundario) · `--fs-md` 15px (texto base) · `--fs-lg` 18px
  (valores) · `--fs-xl` 20px (títulos de bloque/rutina/modal) ·
  `--fs-2xl` 24px (header chico, nombre de sesión) · `--fs-3xl` 32px
  (título de pestaña, descanso, titular del resumen) · `--fs-hero`
  88px (SOLO el número héroe del resumen de sesión) · `--fs-menu` 16px
  (SOLO menús flotantes: filas, título y valores de la tabla) ·
  `--fs-guide` 17px (SOLO el texto de la burbuja del tutorial) · reproductor
  de circuitos: `--fs-player-name` 28px, `--fs-player-listo` 22px,
  `--fs-player-big` clamp(72px, 26vw, 104px), `--fs-player-fin` 72px.
- Otros tokens (2026-12-16): `--r-bar` 3px (barras finas y leyendas),
  `--gap-info` 6px (cuerpo → línea de info), `--touch` 44px (los márgenes
  negativos que compensan un área táctil salen de él), `--line-soft`
  (divisores dentro del bloque tintado del circuito).
- Contraste en superficies elevadas (2026-12-16): sobre `--surface-2` /
  `--surface-3` el texto azul va en `--blue-text-elev` #7CA5F4 (4,6:1 o más)
  y el rojo en `--red-text-elev` #E88A80 (4,5:1 o más): menú flotante,
  tutorial, "Deshacer", "Recargar", barra minimizada, "C" del menú de serie.
- Espaciado (grilla de 4): `--sp-1` 4px · `--sp-2` 8px · `--sp-3` 12px
  · `--sp-4` 16px · `--sp-6` 24px · `--sp-8` 32px · `--sp-12` 48px ·
  `--sp-16` 64px.
- Radios: `--r-sm` 8px (controles chicos) · `--r-md` 12px (botones,
  barras, hoja de modal) · `--r-lg` 14px (menú flotante) · `--r-full`
  999px (píldoras). `50%` solo para círculos.
- Tracking: `--track` 0.02em para lo que va en mayúscula (el 0.06em de
  antes era para la mono, que ya no existe).
- Colores de contraste (2026-10-22, medidos contra WCAG AA): `--blue-text`
  #5A8BEE (texto azul, 6:1 sobre `--bg`), `--red-fill` #B24A40 (blanco
  encima 5,3:1), `--red-text` #D46A60 (5,3:1 sobre `--surface`),
  `--line-strong` #68687A (borde de controles vacíos y subrayado de
  editables, 3,6:1 sobre `--bg`).
- Números: siempre con `fmtNum()` (coma decimal chilena) y espacio
  antes de la unidad: `52,5 kg`, nunca `52.5kg`.
- Espacios (2026-10-27): **≥ 12px entre un ícono y un control táctil**
  (trofeo ↔ check, ícono ↔ botón) y **≤ 4px entre un valor y su unidad**
  ("60 s" del descanso, número → kg). Se mide con `getBoundingClientRect`
  y no se mide a mitad de una animación. El trofeo de PR mide 16px y va
  centrado en todas las filas de serie: en kg × reps y peso corporal, flota
  en el aire libre antes del check; en unilaterales y de tiempo tiene su
  columna fija (`{pr: true}` en `setColumns`, `.vt-col-pr`, también en el
  encabezado). Nunca más chico ni en una esquina (2026-11-17: se veía mal).

## Reglas de compactación
Al compactar (automático o manual), preserva siempre:
- Las rutas de archivo que se estén editando
- Cualquier decisión de arquitectura o diseño tomada en la sesión
- El estado actual: qué feature se está implementando y qué falta
- Mensajes de error o fallos de verificación pendientes
Nunca resumas ni parafrasees: valores hexadecimales, nombres de
variables CSS, y las reglas de esta sección. Descarta en cambio
la exploración/debugging intermedio que ya no aporta.

## Bitácora de sesión
Antes de terminar cada sesión, agrega 2-3 líneas a STATUS.md (al
final, no reescribas lo anterior) con:
- Qué se implementó
- Qué quedó pendiente de probar
- Cualquier decisión tomada que no esté ya en este archivo
Si una decisión es duradera (afecta arquitectura o diseño futuro),
además de anotarla en STATUS.md, súbela a la sección correspondiente
de este archivo.
