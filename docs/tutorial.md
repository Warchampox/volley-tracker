# Tutorial

Leer antes de tocar el tutorial o cualquier botón que el tutorial ilumina.

## Tutorial (2026-11-16)

- Se aprende haciendo: una sesión de práctica de verdad con la "Rutina de
  práctica" (`PRACTICE_ROUTINE`: Sentadilla trasera 2 × 10 × 20 kg y Plancha
  2 × 0:30, descanso 30 s), que vive SOLO en memoria y aparece arriba de
  todo en Rutinas mientras dura el tutorial.
- Cuándo se abre: solo, una vez, si `settings.tutorialDone` no existe y no
  hay sesiones ni rutinas (modal centrado "¿Te muestro cómo se usa?",
  Empezar / Ahora no; "Ahora no" deja `tutorialDone = true`). A mano desde
  Ajustes → Ver tutorial; con una sesión real en curso solo avisa.
- La sesión de práctica (`practice: true`) NUNCA se guarda: ni en `sessions`
  (finishSession muestra el resumen sin PRs, 1RM ni comparación), ni en
  `active-session` (persistActiveSession la salta), ni trofeos en vivo, y
  "Última vez" muestra "Sin registros anteriores". Recargar a mitad la
  pierde y `tutorialDone` no cambia. Terminar o Salir (con askConfirm)
  descartan todo y dejan `tutorialDone = true`.
- Guía: capa `#tutorial-layer` fuera de `$app` (no la rehace render): un
  hueco con `box-shadow` sobre el elemento REAL (que recibe el toque),
  cuatro bloqueadores alrededor y la burbuja (`--surface-2`, flecha de 10px,
  "Paso N de 8", Salir, "Siguiente" en los pasos que solo explican). Se
  recoloca después de cada render, al scrollear y al cambiar el tamaño; se
  esconde mientras hay un diálogo abierto (salvo el resumen del paso 8).
  Escape = Salir. También se recoloca 360 ms después de cada render, cuando
  ya terminó una animación de altura (el colapso del paso 6 sube el botón
  Finalizar). El paso 7 corta el descanso: la barra de descanso tapa el
  botón Finalizar.
- Textos y objetivos: TODOS en `TUTORIAL_STEPS` (app.js), para cambiarlos en
  un solo lugar. Si se agregan features básicas nuevas (por ejemplo "Cómo se
  hace"), evaluar sumarlas como un paso más.
