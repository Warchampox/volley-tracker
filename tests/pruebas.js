/* Casos. Cada uno abre la app de cero, hace lo mismo que haría una persona y
   revisa el resultado. Al arreglar una falla, primero se agrega acá la prueba
   que la reproduce (tiene que salir FALLA) y después se corrige. */
"use strict";

/* ---------------- Cálculos ---------------- */
prueba("volumen: peso × reps, y en unilateral suman los dos lados", async () => {
  const a = await abrir();
  igual(a.leer('setVol("weight", { weight: 50, reps: 10 }, false)'), 500);
  igual(a.leer('setVol("weight", { weight: 20, repsL: 8, repsR: 6 }, true)'), 280);
  igual(a.leer('setVol("time", { weight: 10, seconds: 30 }, false)'), 0, "tiempo");
  a.cerrar();
});
prueba("récord: empatar no cuenta; calentamiento, drop y fallida tampoco", async () => {
  const a = await abrir({ sessions: [sesion("a", 3, [{ exerciseId: "sq", sets: [serie(60, 5)] }])] });
  igual(a.leer('prFlags("weight", [{weight:60,reps:5,done:true},{weight:65,reps:3,done:true,setType:"dropset"},{weight:62.5,reps:1,done:true}], priorStats("sq"), false)'), [false, false, true]);
  a.cerrar();
});
prueba("circuito: volumen, saltos y series por vuelta hecha", async () => {
  const pasos = [{ id: "x", exerciseId: "cm", label: "", mode: "reps", reps: 5, seconds: null, eachSide: true, weight: 10 }];
  const a = await abrir({ sessions: [sesion("a", 1, [circuito({ steps: pasos, log: { roundsDone: 2, elapsedSec: 60, completed: true } })])] });
  igual(a.leer("sessionJumps(sessions[0])"), 20, "saltos"); igual(a.leer("sessionVolume(sessions[0], false)"), 200, "volumen");
  a.cerrar();
});

/* ---------------- Sesión ---------------- */
prueba("sesión completa: marcar, finalizar y queda en el historial", async () => {
  const a = await abrir({ routines: [rutina([item("sq")])] });
  await a.tocar("routine-start"); await a.tocar("set-check"); await a.terminar();
  const s = a.guardado("sessions");
  igual(s.length, 1); igual(s[0].exercises[0].sets.length, 1, "solo las marcadas");
  for (const k of ["player", "collapsedIdx", "restInfo", "runningTimerInfo"]) cierto(!(k in s[0]), `quedó ${k} en el historial`);
  a.cerrar();
});
prueba("descanso: cancelado con la ✕ no vuelve al reabrir; los ±15 s se guardan", async () => {
  let a = await abrir({ routines: [rutina([item("sq", { restSeconds: 90, targetSets: 4 })])] });
  await a.tocar("routine-start"); await a.tocar("set-check"); await a.tocar("rest-adjust", '[data-delta="15"]');
  a = await a.reabrir(); cierto(a.leer("Math.ceil((rest.ends - Date.now()) / 1000)") > 100, "se perdieron los +15 s");
  await a.tocar("rest-cancel"); a = await a.reabrir(); igual(a.leer("rest"), null);
  a.cerrar();
});
prueba("cronómetro: sigue si la app se cerró un rato y se detiene si fueron horas", async () => {
  const datos = () => ({ routines: [rutina([{ exerciseId: "pl", targetSets: 2, targetSeconds: 45, restSeconds: 0 }])] });
  let a = await abrir(datos()); await a.tocar("routine-start"); await a.tocar("set-timer"); await a.adelantar(30000); a.leer("render()");
  a = await a.reabrir(60000); cierto(a.leer("runningTimer && runningValue()") >= 90, "tenía que seguir contando"); a.cerrar();
  a = await abrir(datos()); await a.tocar("routine-start"); await a.tocar("set-timer"); await a.adelantar(30000); a.leer("render()");
  a = await a.reabrir(2 * 3600000); igual(a.leer("runningTimer"), null); cierto(Math.abs(a.leer("ui.activeSession.exercises[0].sets[0].seconds") - 30) <= 1, "tenía que quedar en 30 s"); a.cerrar();
});
prueba("valores negativos no se guardan", async () => {
  const a = await abrir({ routines: [rutina([item("sq")])] });
  await a.tocar("routine-start"); await a.escribir('[data-i="set"][data-f="weight"]', "-5");
  igual(a.leer("ui.activeSession.exercises[0].sets[0].weight"), 0); a.cerrar();
});
prueba("corregir una sesión terminada cambia el volumen", async () => {
  const a = await abrir({ sessions: [sesion("a", 1, [{ exerciseId: "sq", sets: [serie(600, 5), serie(60, 5)] }])] });
  await a.tocar("tab", '[data-tab="progreso"]'); await a.tocar("progress-section", '[data-section="historial"]'); await a.tocar("session-detail-open");
  await a.tocar("sheet-open", '[data-kind="session"]'); await a.tocar("session-edit"); await a.escribir('[data-i="sedit"][data-f="weight"]', "60"); await a.tocar("session-edit-save");
  igual(a.leer("sessionVolume(sessions[0], false)"), 600); igual(a.guardado("sessions")[0].exercises[0].sets[0].weight, 60); a.cerrar();
});

prueba("borrar dos series seguidas muy rápido borra esas dos, y terminar entremedio no falla", async () => {
  const a = await abrir({ routines: [rutina([item("sq", { targetSets: 4 })])] }); await a.tocar("routine-start");
  a.leer("ui.activeSession.exercises[0].sets.forEach((s, i) => { s.weight = i; }); render(); removeSetAnimated(0, 0); removeSetAnimated(0, 1)"); await espera(500);
  igual(a.leer("ui.activeSession.exercises[0].sets.map((s) => s.weight)"), [2, 3]);
  a.leer("ui.activeSession.exercises[0].sets[0].done = true; removeSetAnimated(0, 1); finishSession()"); await a.tocarSi("confirm-yes"); await espera(300); a.cerrar();
});

/* ---------------- Superseries y Organizar ---------------- */
const trio = () => ({ routines: [rutina([item("sq"), item("pr"), item("re", { linkPrev: true }), item("mi", { linkPrev: true })])] });
const organizar = async (a) => { await a.tocar("sheet-open", '[data-kind="live"]'); await a.tocar("exercise-editmode-toggle"); };
prueba("superserie: eliminar el del medio deja unidos a los otros dos", async () => {
  const a = await abrir(trio()); await a.tocar("routine-start"); await organizar(a);
  await a.tocar("exercise-select-toggle", '[data-idx="2"]'); await a.tocar("organize-delete");
  igual(a.superseries("ui.exerciseEditDraft"), "Sentadilla | A1 Press banca | A2 Press militar"); a.cerrar();
});
prueba("superserie: eliminar el primero no engancha al siguiente con otro ejercicio", async () => {
  const datos = { routines: [rutina([item("sq"), item("pr"), item("re", { linkPrev: true })])] };
  const a = await abrir(datos); await a.eliminarDelCatalogo("pr");
  igual(a.superseries("routines[0].exercises"), "Sentadilla | Remo"); a.cerrar();
});
prueba("superserie: cambiar el orden adentro la mantiene", async () => {
  const a = await abrir(trio());
  igual(a.leer("(() => { const l = routines[0].exercises, g = supersetGroups(l); l.splice(1, 0, l.splice(2, 1)[0]); normalizeLinks(l, g); return l.map((x) => !!x.linkPrev); })()"), [false, false, true, true]); a.cerrar();
});
prueba("Organizar: reemplazar y cancelar no deja rastro en la rutina", async () => {
  const a = await abrir({ routines: [rutina([item("sq"), item("re")])] });
  await a.tocar("routine-start"); await organizar(a); await a.tocar("exercise-select-toggle", '[data-idx="1"]'); await a.tocar("organize-replace");
  await a.tocar("picker-pick", '[data-id="mi"]'); await a.tocar("exercise-editmode-cancel"); await a.tocar("set-check"); await a.terminar();
  igual(a.leer("ui.sessionSummary.routineDiff"), null); a.cerrar();
});
prueba("Organizar: eliminar un circuito en la sesión funciona", async () => {
  const a = await abrir({ routines: [rutina([item("sq"), circuito()])] });
  await a.tocar("routine-start"); await organizar(a); await a.tocar("exercise-select-toggle", '[data-idx="1"]'); await a.tocar("organize-delete"); await a.tocar("exercise-editmode-save");
  igual(a.leer("ui.activeSession.exercises.length"), 1); a.cerrar();
});

/* ---------------- Circuitos ---------------- */
prueba("circuito: se guarda desde la sesión, aparece en Ejercicios y no ensucia la rutina", async () => {
  const a = await abrir({ routines: [rutina([item("sq"), circuito()])] });
  await a.tocar("routine-start"); await a.tocar("circuit-save-template"); igual(a.guardado("circuits").length, 1);
  cierto(!a.hay(".vt-cir-save"), "ya guardado, no debería ofrecerlo de nuevo");
  await a.tocar("set-check"); await a.terminar(); igual(a.leer("ui.sessionSummary.routineDiff"), null, "cambios en la rutina");
  await a.tocar("summary-close"); await a.tocar("tab", '[data-tab="ejercicios"]'); await a.tocar("exercises-section", '[data-section="circuits"]');
  cierto(a.hay(".vt-lib-row"), "no aparece en la biblioteca"); a.cerrar();
});
prueba("circuito: crear dos seguidos sin ponerles nombre guarda los dos", async () => {
  const a = await abrir(); await a.tocar("tab", '[data-tab="ejercicios"]'); await a.tocar("exercises-section", '[data-section="circuits"]');
  for (let i = 0; i < 2; i++) { await a.tocar("library-new", ".vt-btn-icon"); await a.tocar("cir-empty"); await a.tocar("cir-step-add"); await a.tocar("cir-step-back"); await a.tocar("cir-done"); }
  igual(a.guardado("circuits").map((c) => c.name), ["Circuito", "Circuito 2"]); a.cerrar();
});
prueba("circuito: empezar uno guardado abre una sesión con él", async () => {
  const a = await abrir({ circuits: [circuito({ id: "t1" })] }); await a.tocar("tab", '[data-tab="ejercicios"]'); await a.tocar("exercises-section", '[data-section="circuits"]'); await a.tocar("library-start");
  igual(a.leer("[ui.tab, ui.activeSession.exercises[0].name]"), ["rutinas", "Core"]); a.cerrar();
});
prueba("circuito: una vuelta con un paso saltado no cuenta, y cambiar el nombre no lo reabre", async () => {
  const a = await abrir({ routines: [rutina([circuito()])] }); await a.tocar("routine-start"); await a.tocar("circuit-play");
  await a.tocar("player-next"); await a.tocar("player-next"); await a.tocar("player-done"); await a.adelantar(21000); await a.tocar("player-done"); await a.tocar("player-close");
  igual(a.leer("ui.activeSession.exercises[0].log.roundsDone"), 1);
  await a.tocar("ex-toggle-collapse"); await a.tocar("sheet-open", '[data-kind="circuit"]'); await a.tocar("circuit-edit"); await a.escribir('[data-i="cir-name"]', "Otro"); await a.tocar("cir-done");
  igual(a.leer("ui.activeSession.exercises[0].log.completed"), true); a.cerrar();
});
prueba("circuito: el tiempo no cuenta las horas con la app cerrada", async () => {
  let a = await abrir({ routines: [rutina([circuito()])] }); await a.tocar("routine-start"); await a.tocar("circuit-play"); await a.adelantar(10000);
  a = await a.reabrir(2 * 3600000); await a.tocar("player-exit"); await a.tocar("confirm-yes");
  const s = a.leer("ui.activeSession.exercises[0].log.elapsedSec"); cierto(s >= 7 && s <= 12, `salió ${s} s`); a.cerrar();
});

/* ---------------- Catálogo ---------------- */
prueba("eliminar un ejercicio no cambia el historial", async () => {
  const a = await abrir({ sessions: [sesion("a", 0, [{ exerciseId: "bu", sets: [{ weight: 20, repsL: 8, repsR: 6, done: true }] }, { exerciseId: "cm", sets: [serie(0, 10)] }])] });
  const foto = () => a.leer("[sessionVolume(sessions[0], false), sessionJumps(sessions[0]), computeAllPRs().map((h) => h.exerciseName).sort().join()]");
  const antes = foto(); await a.eliminarDelCatalogo("bu"); await a.eliminarDelCatalogo("cm"); igual(foto(), antes);
  await a.tocar("tab", '[data-tab="progreso"]'); cierto(!/eliminado/.test(a.texto()), "aparece (eliminado)"); cierto(/10\s*esta semana/.test(a.texto()), "Saltos en gimnasio no dice 10"); a.cerrar();
});
prueba("editar un ejercicio que ya tenía un gemelo de nombre", async () => {
  const a = await abrir({ "custom-exercises": [...EJERCICIOS, { id: "x1", name: "Hip thrust", group: "Piernas", type: "weight" }, { id: "x2", name: "Hip Thrust", group: "Core", type: "weight" }] });
  a.leer('ui.exerciseModal = { ...exercises.find((x) => x.id === "x1") }; render()'); a.w.document.getElementById("exm-group").value = "Core"; await a.tocar("ex-modal-save");
  igual(a.leer('exercises.find((x) => x.id === "x1").group'), "Core"); a.cerrar();
});
prueba("buscar sin tildes en la pestaña Ejercicios", async () => {
  const a = await abrir(); await a.tocar("tab", '[data-tab="ejercicios"]'); await a.escribir('[data-i="exercises-q"]', "bulgara");
  cierto(a.texto().includes("Búlgara"), "no la encontró"); a.cerrar();
});

/* ---------------- Datos ---------------- */
prueba("respaldo completo: ida y vuelta idéntico", async () => {
  const a = await abrir({ circuits: [circuito({ id: "t1", name: "Guardado" })], "routine-folders": [{ id: "f1", name: "Mes" }], routines: [rutina([item("sq"), item("re", { linkPrev: true }), circuito({ templateId: "t1" })], { folderId: "f1" })],
    sessions: [sesion("b", 1, [{ exerciseId: "bu", sets: [{ weight: 20, repsL: 8, repsR: 6, done: true, setType: "dropset", rpe: 8 }] }], { rpe: 7 })] });
  const exp = () => { const { exportedAt, settings, ...d } = JSON.parse(a2.leer('JSON.stringify(buildExportData("full"))')); return d; };
  let a2 = a; const antes = exp(); a.cerrar(); a2 = await abrir(); await a2.importar({ app: "volley-tracker", kind: "full", ...antes }); igual(exp(), antes); a2.cerrar();
});
prueba("importar: acepta ids con tilde o ñ, y descarta los que traen código", async () => {
  const a = await abrir();
  await a.importar({ app: "volley-tracker", kind: "routines", "custom-exercises": [{ id: "ex_elevación", name: "Elevación", group: "Core", type: "weight" }],
    routines: [rutina([item("ex_elevación")], { id: "año-1", name: "Con tilde" }), rutina([], { id: 'x"><img src=x onerror=alert(1)>', name: "Mala" })] });
  igual(a.leer("routines.map((r) => [r.name, r.exercises.length])"), [["Con tilde", 1]]); a.cerrar();
});
prueba("importar: un archivo roto avisa y no daña nada", async () => {
  const a = await abrir({ routines: [rutina([item("sq")])] });
  for (const malo of [null, [], { sessions: [{ exercises: null }] }, { kind: "sessions", sessions: [{ id: "a", date: 5, exercises: [] }] }]) { await a.importar(malo); a.leer("ui.infoDialog = ui.confirmDialog = null; render()"); }
  igual(a.guardado("routines")?.length ?? a.leer("routines.length"), 1); await a.tocar("tab", '[data-tab="progreso"]'); a.cerrar();
});
prueba("dos pestañas: la segunda no borra lo que guardó la primera", async () => {
  const a = await abrir({ routines: [rutina([item("sq")])] }); const b = await abrir(a.memoria);
  await a.tocar("routine-start"); await a.tocar("set-check"); await a.terminar();
  b.w.dispatchEvent(new b.w.StorageEvent("storage", { key: "sessions" })); await espera(30);
  await b.tocar("routine-start"); await b.tocar("set-check"); await b.terminar();
  igual(b.guardado("sessions").length, 2); a.cerrar(); b.cerrar();
});

/* ---------------- Pantallas ---------------- */
prueba("lo que sale animado no bloquea la app", async () => {
  const a = await abrir(); await a.tocar("tab", '[data-tab="ejercicios"]'); await a.tocar("ex-new"); await a.tocar("ex-modal-cancel"); a.leer("render()");
  igual(a.leer('document.querySelector(".vt-frame").inert'), false); await espera(500); igual(a.leer('document.querySelectorAll(".vt-ghost").length'), 0, "copias sin borrar"); a.cerrar();
});
prueba("las preguntas y los avisos salen encima de la hoja abierta", async () => {
  const a = await abrir({ sessions: [sesion("a", 1, [{ exerciseId: "sq", sets: [serie(60, 5)] }])] });
  const seToca = (accion) => a.leer(`(() => { const b = document.querySelector('#app button[data-a="${accion}"]'); return !!b && !b.closest("[inert]"); })()`);
  await a.tocar("tab", '[data-tab="progreso"]'); await a.tocar("progress-section", '[data-section="historial"]'); await a.tocar("session-detail-open");
  await a.tocar("sheet-open", '[data-kind="session"]'); await a.tocar("session-edit"); await a.escribir('[data-i="sedit"][data-f="weight"]', "70"); await a.tocar("session-edit-cancel");
  igual(seToca("confirm-yes"), true, "pregunta de Corregir series"); await a.tocar("confirm-yes"); igual(a.leer("!!ui.sessionEdit"), false);
  await a.tocar("session-detail-close"); await a.tocar("tab", '[data-tab="ejercicios"]'); await a.tocar("exercises-section", '[data-section="circuits"]');
  await a.tocar("library-new"); await a.tocar("cir-empty"); await a.tocar("cir-done"); igual(seToca("info-dialog-close"), true, "aviso de circuito sin pasos"); a.cerrar();
});
prueba("Atrás: cierra lo de más arriba, de a un paso", async () => {
  const a = await abrir(); const atras = async () => { a.leer("backTarget()?.()"); await espera(200); };
  await a.tocar("tab", '[data-tab="ejercicios"]'); a.leer("settings.openExerciseGroups = groupNames(); render()"); await a.tocar("prog-detail-open"); await a.tocar("sheet-open", '[data-kind="exercise"]');
  await atras(); igual(a.leer("[!!ui.popover, !!ui.progressDetail]"), [false, true], "primero el menú"); await atras(); igual(a.leer("[!!ui.progressDetail, ui.tab]"), [false, "ejercicios"], "después el detalle");
  await atras(); igual(a.leer("ui.tab"), "rutinas"); igual(a.leer("backTarget()"), null, "en Entrenar ya no queda nada que cerrar"); a.cerrar();
});
