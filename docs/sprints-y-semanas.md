# Sprints y semanas

Leer antes de tocar el tipo `sprint` o las semanas de una rutina. Aprobado por
Martín el 2026-12-22 (datos y diseño).

## Sprint (`type: "sprint"`)
- Una fila por sprint. Serie: `distance` (m), `timeMs` (entero; 0 = sin medir,
  el sprint igual cuenta), `surface` ("pista", "tierra", "cancha"; la misma
  para todo el bloque), `effort` (% pedido, opcional), `rpe`, `setType`, `done`.
  `method: "camara"` queda reservado para la medición con cámara; sin el campo,
  el tiempo es manual.
- Ítem de rutina: `sprints: [{ sets, distance, effort }]`, un bloque por
  distancia. No usa `targetSets`, kg ni %1RM.
- No va en un grupo muscular (Martín, 2026-12-22): en Ejercicios y en el selector
  tiene su propia sección, "Sprints" (`SPRINT_KEY`), al final y con el fondo del
  bloque; en Reparto, su propia fila. El formulario no pide grupo ni músculos.
  Todo lo que agrupa usa `exGroupKey` / `exGroupLabel` / `exGroupColor`, nunca
  `ex.group` directo.
- El `group` y los `muscles` que un sprint ya tenía guardados NO se borran: solo
  no se muestran, y vuelven si cambia de tipo. Uno nuevo se guarda con
  `group: "Custom"`, para que una versión anterior lo pueda abrir.
- En el mapa cuentan siempre los mismos músculos (`SPRINT_MUSCLES`, vía
  `musclesOf`): isquiotibiales y glúteo mayor de principales; cuádriceps y
  gemelos de secundarios.
- Récord = MENOR tiempo, solo contra la misma distancia, superficie y forma de
  medir (`sprintKey`). El calentamiento no cuenta. Pueden salir varios récords
  en una sesión, uno por distancia.
- No suma kilos ni saltos, no tiene 1RM ni unilateral (`noLoad(type)` junta
  tiempo y sprint). Suma metros (`sessionSprints`): resumen, detalle de sesión
  y sección "Sprints" de Progreso, que aparece solo si hay alguno.
- El tiempo se escribe con dígitos: `312` → 3,12 (`reformatSecsInputLive`).
  Nunca se hereda de otra serie ni de la última vez.
- Cada fila muestra cuánto más lento fue que el mejor DE HOY a esa distancia.
  Dos seguidos sobre `SPRINT_DROP` (3 %) muestran el aviso para cortar. Ese 3 %
  es una propuesta, no sale de un estudio; vive en esa sola constante.
- Gráfico del detalle: una métrica por distancia, con el eje al revés para que
  mejorar sea subir.
- Bloque: tintado en `--sprint` / `--sprint-bg`, porque se hace en la pista y
  no en el gimnasio. El objetivo NO se repite en una línea aparte ("3 × 20 m al
  95 %"; Martín la sacó): las filas ya lo dicen, y el esfuerzo pedido va en cada
  una hasta marcarla.

## Semanas de una rutina
- `routine.weeks = [{ exercises, deload }]` y `routine.week` (desde 0).
  `routine.exercises` es SIEMPRE la semana elegida y su lugar en `weeks` queda
  en `null`. Así lo que lee `routine.exercises` no necesita saber de semanas, y
  una versión anterior de la app abre la rutina igual.
- La semana cambia SOLO cuando la persona la toca (`setRoutineWeek`). En una
  carpeta, el selector mueve juntas sus rutinas con semanas; ninguna pasa de su
  última: la más corta espera ahí mientras las otras siguen (`weekPos`).
- En el editor, mirar otra semana no es un cambio y guardar no mueve la semana
  en que se va (`ui.editorHomeWeek`). "+" copia la que se ve. Hasta 26.
- La sesión guarda `week` (desde 1), para mostrarla y para que "Cambios en tu
  rutina" compare y actualice esa semana, aunque después se haya elegido otra
  (`routineAtWeek`).
- `cleanWeeks` repara lo que venga de un archivo.
