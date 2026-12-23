# VB Prep — bitácora de sesión

Entradas nuevas al final. No reescribir lo anterior.

Lo anterior al 2026-12-22 está en `docs/bitacora-2026.md`.

## 2026-12-22 — Revisión de la auditoría, circuitos guardados y movimiento
- Revisión independiente de 75904a8…76a84cd en el navegador: 6 cosas habían
  empeorado y 5 estaban a medias; todas corregidas. Un robot que toca la app al
  azar encontró además: borrar una serie y terminar la sesión enseguida fallaba,
  valores negativos, superseries sueltas al actualizar la rutina y duración sin
  tope. También: dos pestañas abiertas perdían una sesión.
- Nuevo: Ejercicios → Circuitos, "Guardar en mis circuitos" en la sesión y al
  terminar, corregir series de una sesión terminada, botón Atrás del teléfono.
- Movimiento entre pantallas, hojas, anillo del reproductor, volumen que cuenta.
- `tests/` (28 pruebas y robot). CLAUDE.md reducido: el detalle pasó a docs/ sin
  perder reglas. Deploy sin tests, docs ni .md. sw.js → vbprep-v47.
- Falta en el teléfono: botón Atrás y animaciones en Android y iPhone; sonido,
  vibración y pantalla encendida del reproductor; arrastre en Organizar.
- Parche v47 aplicado, revisado y publicado: 30 pruebas y robot (1200 toques,
  semilla 5) sin fallas. Falla encontrada: las preguntas y los avisos quedaban
  detrás de "Corregir series" y de la hoja del circuito; ahora se dibujan al
  final de render(), con su prueba.
- Verificado a 390 px: Circuitos (crear, editar, duplicar, eliminar, ▶),
  "Guardar en mis circuitos", Corregir series, movimiento sin bloqueos,
  arrastre en una superserie con toques simulados, y movimiento reducido
  (simulado). En la web: archivos iguales a los del repo, abre sin internet en
  un Chrome limpio, y tests/, docs/ y los .md dan 404.
- Sigue faltando en el teléfono: lo de la lista de arriba y la suavidad de las
  animaciones (el navegador de revisión dibujaba muy pocos cuadros).
- Ojo al probar en localhost: tras abrir la app, su service worker puede darle a
  /tests/ una copia vieja de app.js; hay que borrarlo antes de repetir pruebas.

## 2026-12-22 (página de prueba de cámara)
- `prueba-camara/index.html`: página suelta para medir en el teléfono los
  cuadros por segundo de la cámara, si llega el botón del audífono y si se
  detecta un cruce por la línea. No usa código, estilos ni datos de la app, y
  la app no la enlaza. Por eso no sube `CACHE_NAME`.
- Es temporal: con el resultado se decide si la medición entra a la app, y
  la carpeta se borra.
- El service worker guarda la página al abrirla: para ver un cambio hay que
  tocar "Buscar versión nueva de esta página".
- Probada con una cámara simulada. Falta en el teléfono: cámara, audífonos y
  nivel de verdad.
- Versión 2 de la página: en el teléfono entregó 30 cuadros por segundo sin
  pérdidas y el botón del audífono llegó. Arreglo: aceptaba llegadas
  imposibles (un cruce antes de lo que tarda cualquiera en esa distancia);
  ahora las ignora y sigue mirando (`minMs`).
- Versión 3 de la página: calibración al empezar. Aprende la escena sola 8 s
  (qué colores toma cada punto, así las ramas no cuentan) y después a la
  persona parada en la raya (colores y porte). La llegada exige sus colores,
  su porte y que venga avanzando desde un lado. Ignora los toques repetidos
  del audífono 5 s después de partir. Con ramas simuladas: v2 dio cerca de 40
  llegadas falsas por cada 6 pasadas; v3, ninguna. No distingue a dos personas.

## 2026-12-22 — Sprints y semanas (v48)
- Tipo Sprint y semanas de una rutina, aprobados por Martín en una versión de
  prueba. Detalle en docs/sprints-y-semanas.md. Bloque de sprints en rosado y
  sin repetir el objetivo en una línea aparte (pedido suyo).
- 10 pruebas nuevas; el robot ahora también toca sprints y semanas.
- sw.js → vbprep-v48.
- Falta en el teléfono: escribir el tiempo con el teclado numérico y el
  selector de semanas en una carpeta. Pendiente: sugerencias para la próxima
  sesión, altura de saltos en cm y la medición con cámara.
- Revisión antes de publicar: 44 pruebas y robot (1200 toques, semilla 5) sin
  fallas. Cuatro fallas encontradas y arregladas, cada una con su prueba:
  "Descarga" en el editor no se guardaba; en una carpeta, la rutina con menos
  semanas trababa el selector; al cambiar de semana con la sesión abierta, el
  resumen comparaba con otra semana; y eliminar un ejercicio con el editor
  abierto no lo soltaba de los circuitos de las otras semanas.
- Verificado a 390 y 360 px: crear el ejercicio, dos distancias, 312 → 3,12,
  aviso con dos lentos y no con uno, "Última vez", semanas y descarga. Un
  respaldo de la versión anterior y uno nuevo con sprints y semanas se importan
  idénticos.

## 2026-12-22 — Página de cámara, versión 4
- Falla vista en las fotos de la prueba en casa: te detectaba tarde. La página
  seguía aprendiendo el fondo con la persona todavía en la imagen y la iba
  tomando como fondo. Ahora no aprende mientras hay alguien con sus colores, ni
  hasta 0,7 s después.
- También: descuenta el cambio de exposición como proporción (no como suma), no
  toma la sombra como parte de la persona y anota el nivel al calibrar.
- Simulación con pasadas seguidas (144): la v3 perdía 41 y se atrasaba cada vez
  más; la v4 no pierde ninguna. No toca la app: `CACHE_NAME` no cambia.

## 2026-12-22 — Página de cámara, versión 5
- La v4 seguía aprendiendo a la persona como fondo, más lento. Comprobado con las
  fotos de una prueba en casa: la parte reconocida de la polera bajó de 95 % en
  la calibración a 16 % en la última pasada; el mismo detector sin seguir
  aprendiendo reconoce 69 a 100 %. Ahora lo calibrado no cambia nunca. Si la luz
  cambia mucho, se calibra de nuevo.
- Si el celular se inclina más de 3° o cambia casi toda la imagen, avisa y pide
  calibrar. Antes seguía diciendo "Listo".
- No toca la app: `CACHE_NAME` no cambia.

## 2026-12-23 — Animación de inicio y sprints fuera de los grupos (v49)
- Animación de inicio (`inicio.js`), aprobada por Martín en una muestra. Detalle en
  docs/animaciones.md. No aparece con una sesión en curso.
- Sprint deja de pedir grupo y músculos, y tiene su propia sección en Ejercicios, el
  selector y Reparto. No cambia cómo se guardan los datos: el grupo que ya tenían
  queda guardado. En el formulario, "Tipo de registro" va ahora antes que "Grupo
  muscular".
- Va también la versión 5 de la página de prueba de cámara (entrada de arriba).
- 6 pruebas nuevas. sw.js → vbprep-v49.
- Verificado a 390 y 360 px, sin conexión, con la app lenta para cargar, al
  actualizar desde v48 y con un respaldo de v48.
- Falta en el teléfono: que la animación se vea fluida al abrir la app instalada.

## 2026-12-23 — Limpieza de las instrucciones
- CLAUDE.md baja de 260 a unas 120 líneas. El detalle visual pasa tal cual a
  `docs/estilo.md`. Se corrige lo que ya no era cierto: cantidad de archivos, llaves
  guardadas, qué se publica y dónde está la historia de "Partidos".
- `docs/componentes.md`: se aclaran dos reglas que se contradecían (columna del
  trofeo y chips deslizables).
- Se saca la skill `taste` (Martín, 2026-12-23): es sobre todo para páginas web.
- Las entradas del 10 y del 16 de diciembre pasan a `docs/bitacora-2026.md`.
- No toca la app: `CACHE_NAME` no cambia.

## 2026-12-23 — Pliometría cambia de color (v50)
- De rosado #D86A9C a durazno #F5B8AB (pedido por Martín): se confundía con los
  sprints. Cambia solo si el grupo tenía el color de fábrica, también al importar un
  respaldo anterior.
- El rosado de los sprints faltaba en `RESERVED_COLORS`: un grupo importado podía
  usarlo. `settings.groupPaletteV2` ya no se usa ni se borra.
- 1 prueba nueva. sw.js → vbprep-v50. Falta verlo en el teléfono.
