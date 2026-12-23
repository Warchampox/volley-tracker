# Animaciones

Leer antes de agregar o cambiar cualquier movimiento.

## Movimiento entre pantallas (2026-12-22, pedido por Martín)
- Cómo funciona: render() reconstruye el DOM. `motionBefore()` guarda lo viejo
  y `motionAfter()` anima la diferencia comparando `screenInfo()` y las capas
  abiertas: no hay que llamar nada en cada botón. Lo que sale es una copia
  inerte (`ghostOut`, `.vt-ghost`, fuera de `#app`, sin ids ni `data-a`); lo
  nuevo ya está puesto y se puede tocar desde el primer cuadro.
- Por eso los diálogos se buscan SIEMPRE dentro de `$app` (`topDialog`): si se
  buscan en `document`, la copia que sale deja la app bloqueada.
- 8. Pantallas: entrar a un detalle desde la derecha 36 px, volver desde la
     izquierda, la sesión sube 48 px y al minimizar baja; 260 ms (sale en 180).
  9. Título que viaja: el nombre de la fila tocada va hasta el título de la
     pantalla que se abre, 320 ms.
  10. Hojas: suben en 300 ms y bajan en 200; el modal centrado crece de .95.
      Una hoja que solo se redibuja o que se cerró arrastrando no se anima.
  11. Reproductor: anillo de tiempo (azul en trabajo, gris en descanso), el paso
      nuevo entra 28 px desde el lado al que se avanza, latido en 3-2-1.
  12. Volumen de la sesión: cuenta desde el valor anterior al marcar, 420 ms.
  13. Carpetas y grupos: abren y cierran su altura en 240 ms (`data-fold`).
- `skipScreenMotion` apaga la 8 cuando el dedo ya movió la pantalla (deslizar
  entre pestañas). Durante el tutorial no hay movimiento de pantallas: mide la
  posición de los botones.
- Todo respeta "reducir movimiento" (`motionBefore` devuelve null).

## Animación de inicio (`inicio.js`, 2026-12-23, pedida y aprobada por Martín)
- Al abrir la app, el jugador del logo salta desde atrás de las letras, pasa por la
  pose exacta del logo (cuadro 65 de 108) y remata; el golpe abre un círculo que
  deja ver la app, ya lista atrás. 1,26 s. Un toque o una tecla la salta.
- No aparece con una sesión en curso (el teléfono cierra la app entre series, y ahí
  tiene que abrir al tiro) ni con "reducir movimiento".
- `inicio.js` es independiente: no usa nada de app.js ni sus datos, salvo mirar si
  existe `active-session`. Es el primer script de index.html, pero parte recién con
  `window.introAppReady()`, que app.js llama al terminar de cargar: antes de eso el
  dibujo se trabaría. Si la app se demora, espera en la pose del logo; a los 6 s se
  quita pase lo que pase.
- Se salta con `click`, no con `pointerdown`: si el lienzo se quita al bajar el dedo,
  el mismo toque aprieta el botón de abajo.
- Los trazos salen de `icons/vbprep-logo.png` (Canva) y los cuadros, del cuerpo base
  de MakeHuman (CC0, con su crédito en Ajustes), esculpido hasta calzar con el
  jugador. Son datos generados: NO se editan a mano. El programa que los genera no
  está en el repo; lo tiene Martín (`inicio-fuentes.zip`). Si cambia el logo, hay que
  generarlos de nuevo.

## Animaciones de detalle (2026-10-24)

- Curva ÚNICA: token `--ease` = cubic-bezier(.2, .8, .2, 1). Solo CSS más
  JS mínimo para disparar clases; sin librerías.
- Regla `ui.anim`: render() reconstruye el DOM en cada acción, así que una
  animación NUNCA se ata solo a una clase de estado (`.is-done`, `.is-pr`):
  se repetiría al escribir o al redibujar. La acción fija
  `ui.anim = { kind, key }` justo antes de su render(); solo el elemento
  con esa key recibe la clase `.anim-*`, y `runAnimHooks()` suelta
  ui.anim al cuadro siguiente (o a los 100 ms si no hay cuadros).
- Alturas (filas que entran o salen, colapso): FLIP con
  `animateHeight(el, from, to, ms)` (height + overflow hidden).
- Las 7 animaciones:
  1. Marcar serie (solo al marcar): pop del check 220 ms (.86 → 1,06 → 1),
     visto dibujado 180 ms (+60), tinte verde y borde 240 ms, vibración 12 ms.
  2. Récord en vivo: destello ámbar de la fila 900 ms y trofeo .4 → 1,2 → 1
     con giro leve, 360 ms (+80); vibración [12, 60, 24].
  3. Agregar serie: abre su altura 220 ms con opacidad. Borrar (swipe o
     menú): se desliza 24 px desde donde quedó el dedo mientras se cierra,
     200 ms, y recién ahí sale del modelo (`removeSetAnimated`). El aviso
     de deshacer va abajo y sube en 240 ms; deshacer vuelve a entrar.
  4. Ejercicio completado: espera 350 ms, el bloque se cierra con FLIP en
     320 ms y la fila resumida aparece (220 ms, +160). Expandir: 280 ms.
     Colapsar a mano: igual, sin espera (`toggleBlock`).
  5. Resumen de fin de sesión (solo al abrirse): el número héroe cuenta
     desde 0 en 700 ms con ease-out cúbico (kilos, o la duración); el
     círculo de hoy se llena con rebote 420 ms (+500); los récords suben 8
     px en 280 ms, escalonados 80 ms desde 700 ms.
  6. Menú flotante: entra 140 ms desde el botón, sale en 100 ms.
  7. Final del descanso: en los últimos 3 s el número late una vez por
     segundo (1 → 1,08 → 1 en 150 ms); al llegar a 0 la barra destella en
     azul 700 ms antes de ocultarse.
- Todas respetan `prefers-reduced-motion: reduce`: el estado final aparece
  sin movimiento (reglas en estilos.css y `reducedMotion()` en app.js).
- Fuera de la de inicio, no se agregan animaciones a la carga de listas o pantallas, ni confeti,
  ni rebotes en otras partes. El rebote viejo del trofeo (`vt-pop-in`) se
  quitó.
