# Estilo visual

Leer antes de cambiar cualquier cosa que se vea: color, letra, tamaño, espacio, ícono
o texto. Reglas movidas tal cual desde CLAUDE.md el 2026-12-23.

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
  Piernas #3FB0A6 · Pliometría #F5B8AB · Empuje #A9C54A · Tracción
  #4FB7E3 · Hombro #C26AD8 · Core #A89F91 · Custom #6E7681; el
  selector (`GROUP_PALETTE`) suma #E3C94F y #7FA7FF. Un
  grupo que todavía tiene un color de fábrica antiguo se pasa solo al nuevo
  (`migrateGroupColors`, al abrir y al importar); uno recoloreado a mano no se
  toca. Pliometría dejó el rosado #D86A9C en la v50: era casi igual al de los
  sprints.
- Unidades de volumen: el de UNA sesión va siempre en kg (`3.636 kg`:
  resumen, fila y detalle de sesión, barra minimizada); las toneladas
  (`7,3 t`) son solo para totales de semana o mes (`fmtVolume`).
- Notas (del entrenador, de sesión, de serie): texto normal en
  `--text-dim`, nunca en cursiva.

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
