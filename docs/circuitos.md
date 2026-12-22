# Circuitos y reproductor

Leer antes de tocar circuitos, su editor, la biblioteca o el reproductor.

## Circuitos (2026-12-10)

- Modelo: un circuito es un ítem más de `routine.exercises` y
  `session.exercises`, en orden: `{ kind: "circuit", id, name, rounds (1–20),
  restBetweenRounds (0–600 s), restBetweenSteps (0–120 s), steps: [{ id,
  exerciseId | null, label, mode: "time" | "reps", seconds, reps, eachSide,
  weight }] }`; en la sesión además `log: { roundsDone, elapsedSec,
  completed, startedAt }` (y `pos`/`left` mientras quedó a medias). Un solo
  nivel de repetición (modelo Garmin / Apple Watch), sin voz.
- REGLA: todo recorrido de `exercises` que suponga `exerciseId` o `sets` lo
  salta (`exItems`) o lo trata aparte (`isCircuit`). Los ids del catálogo de
  una lista salen de `itemExerciseIds` (incluye los pasos). Un paso con
  `exerciseId` muestra el nombre del catálogo; si ese ejercicio se elimina,
  pasa a nombre libre con el nombre que tenía.
- Diseño: fondo `rgba(90,139,238,.12)` + acento `--blue` de 3 px: ÚNICA
  excepción a "sin tinte de fondo en bloques". Label "CIRCUITO" arriba del
  nombre (`--fs-xs` 600, mayúscula, `--track`, `--blue-text`). Texto "cada
  lado" (no "por lado", ni tags ni cadenas con "·"): debajo del valor en la
  lista, "Cada lado" en el editor, "Lado derecho/izquierdo" en el
  reproductor. Resumen en una frase: "2 vueltas, 1 min de descanso entre
  vueltas. Unos 7 min." (3 s por repetición para estimar).
- Editor del circuito (hoja alta): nombre, vueltas, descansos, pasos con
  arrastre, "+ Agregar paso" / "+ Descanso"; atajo "Intervalos" (trabajo,
  descanso, vueltas → un paso y el descanso entre vueltas). "+ Agregar
  circuito" es la fila fija de arriba del selector. Agregar uno guardado
  inserta una copia con ids nuevos.
- Biblioteca (2026-12-22): Ejercicios → pestaña "Circuitos" (`circuitsLibraryHTML`):
  tocar edita el guardado (`ctx: "library"` de la hoja), ▶ empieza una sesión
  con él o lo suma a la que está en curso, ⋯ duplica, renombra o elimina.
- "Guardar en mis circuitos" (`circuitSaveBtnHTML`) aparece bajo el circuito en
  la sesión y al completarlo, solo si no está guardado igual
  (`circuitSavedState`). Si viene de un guardado y cambió, dice "Actualizar el
  circuito guardado". `templateId` no cuenta como cambio de la rutina.
- Nunca se pierde un guardado por el nombre: los nuevos nacen como "Circuito 2"
  (`freeCircuitName`) y, si hay choque, la otra opción es "Guardar aparte".
- Reproductor: pantalla completa; los pasos de TIEMPO avanzan solos, los de
  REPETICIONES esperan "Listo". El reloj se calcula con `Date.now()` contra el
  inicio del paso (nunca contando ticks): con la pantalla bloqueada, al volver
  se pone al día. Wake lock mientras corre. Estado en
  `active-session.player`; al recargar vuelve en pausa. Mientras está abierto
  no se ve `#restbar`.
- Conteo: Series = 1 por vuelta hecha. Volumen = solo pasos de repeticiones
  con peso, reps × peso × vueltas (× 2 cada lado). Mapa: cada paso con
  ejercicio suma 1 serie por vuelta a sus principales y 0,5 a los
  secundarios (cada lado no duplica; nombre libre no suma). Saltos: pasos de
  repeticiones con un ejercicio que cuenta, reps × vueltas (× 2 cada lado).
  Sin PRs ni "Última vez". Un circuito sin iniciar no se guarda en el
  historial. Diff con la rutina por `id` (agregar, quitar, "Actualizar el
  circuito en la rutina"). La importación valida con `cleanCircuit`.
