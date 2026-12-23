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

/* ---------------- Sprints ---------------- */
const SPRINT = { id: "sp", name: "Sprint", group: "Piernas", type: "sprint" };
const CON_SPRINT = [...EJERCICIOS, SPRINT];
const sprint = (distance, timeMs, mas = {}) => ({ distance, timeMs, surface: "pista", rpe: null, done: true, ...mas });
const itemSprint = (sprints = [{ sets: 2, distance: 20 }], mas = {}) => ({ exerciseId: "sp", sprints, restSeconds: 0, note: "", ...mas });

prueba("sprint: menos tiempo es récord, y solo contra la misma distancia, superficie y forma de medir", async () => {
  const a = await abrir({ "custom-exercises": CON_SPRINT, sessions: [sesion("a", 3, [{ exerciseId: "sp", sets: [sprint(20, 3200)] }])] });
  const pr = (...s) => { a.w.__s = s; return a.leer('prFlags("sprint", window.__s, priorStats("sp"), false)'); };
  igual(pr(sprint(20, 3120)), [true], "3,12 le gana a 3,20"); igual(pr(sprint(20, 3200)), [false], "empatar no cuenta"); igual(pr(sprint(20, 3300)), [false]);
  igual(pr(sprint(20, 3300, { surface: "tierra" }), sprint(30, 4300), sprint(20, 3300, { method: "camara" })), [true, true, true], "sin marca anterior propia");
  igual(pr(sprint(20, 0), sprint(20, 3000, { setType: "warmup" })), [false, false], "sin medir o calentamiento");
  igual(a.leer('prFlags("time", [{seconds:60,done:true}], { maxS: 45 }, false)'), [true], "la plancha sigue siendo más tiempo es mejor");
  a.cerrar();
});
prueba("sprint: sesión completa, no suma kilos ni saltos y suma metros", async () => {
  const a = await abrir({ "custom-exercises": CON_SPRINT, routines: [rutina([itemSprint([{ sets: 2, distance: 20 }, { sets: 1, distance: 30, effort: 95 }])])] });
  await a.tocar("routine-start");
  igual(a.leer("ui.activeSession.exercises[0].sets.map((s) => [s.distance, s.effort ?? null])"), [[20, null], [20, null], [30, 95]]);
  cierto(a.hay(".vt-block.vt-sprint"), "falta el bloque de otro color"); cierto(a.texto().includes("al 95 %"), "falta el esfuerzo pedido");
  await a.escribir('[data-f="timeMs"][data-set="0"]', "312"); igual(a.w.document.querySelector('[data-f="timeMs"]').value, "3,12");
  await a.tocar("sprint-surface", '[data-surface="tierra"]');
  for (const i of [0, 1, 2]) await a.tocar("set-check", `[data-set="${i}"]`);
  await a.terminar();
  const s = a.guardado("sessions")[0];
  igual(s.exercises[0].sets.map((x) => [x.distance, x.timeMs, x.surface]), [[20, 3120, "tierra"], [20, 0, "tierra"], [30, 0, "tierra"]]);
  igual(a.leer("[sessionVolume(sessions[0], false), sessionJumps(sessions[0]), sessionSprints(sessions[0])]"), [0, 0, { n: 3, m: 70 }]);
  cierto(a.texto().includes("3 sprints, 70 m"), "faltan los metros en el resumen"); a.cerrar();
});
prueba("sprint: muestra \"Última vez\", sin repetir el objetivo en una línea aparte", async () => {
  const a = await abrir({ "custom-exercises": CON_SPRINT, sessions: [sesion("a", 3, [{ exerciseId: "sp", sets: [sprint(20, 3200)] }, { exerciseId: "sq", sets: [serie(60, 5)] }])], routines: [rutina([itemSprint(), item("sq")])] });
  await a.tocar("routine-start"); igual([...a.w.document.querySelectorAll('[data-a="last-open"]')].map((b) => b.dataset.ex), ["0", "1"]); cierto(!a.texto().includes("2 × 20 m"), "sobra la línea del objetivo");
  await a.tocar("last-open"); cierto(a.texto().includes("3,20"), "falta el tiempo de la última vez"); a.cerrar();
});
prueba("sprint: avisa con dos seguidos más de 3 % lentos, no con uno", async () => {
  const a = await abrir({ "custom-exercises": CON_SPRINT });
  const cut = (...t) => { a.w.__s = t.map((x) => sprint(20, x)); return a.leer("sprintDrops(window.__s).cut"); };
  igual(cut(3000, 3100), false, "uno"); igual(cut(3000, 3100, 3120), true, "dos"); igual(cut(3000, 3100, 3050, 3100), false, "no seguidos"); igual(cut(3000, 3080, 3085), false, "bajo 3 %");
  a.cerrar();
});
prueba("sprint: se ve en Progreso, el detalle y el historial, y se corrige", async () => {
  const a = await abrir({ "custom-exercises": CON_SPRINT, sessions: [sesion("b", 0, [{ exerciseId: "sp", sets: [sprint(20, 3100), sprint(30, 4400)] }]), sesion("a", 7, [{ exerciseId: "sp", sets: [sprint(20, 3200)] }])] });
  await a.tocar("tab", '[data-tab="progreso"]'); cierto(a.hay("#sprints-canvas"), "falta la sección Sprints");
  a.leer('ui.progressDetail = "sp"; render()'); cierto(!a.texto().includes("1RM"), "un sprint no tiene 1RM"); for (const m of ["20 m en 3,10 s", "30 m en 4,40 s"]) cierto(a.texto().includes(m), "falta la marca " + m);
  a.leer("ui.progressDetail = null; render()"); await a.tocar("progress-section", '[data-section="historial"]'); await a.tocar("session-detail-open");
  await a.tocar("sheet-open", '[data-kind="session"]'); await a.tocar("session-edit"); await a.escribir('[data-i="sedit"][data-f="timeMs"]', "305"); await a.tocar("session-edit-save");
  igual(a.guardado("sessions")[0].exercises[0].sets[0].timeMs, 3050); a.cerrar();
});
prueba("sprint: el editor guarda las distancias y cambiar de tipo no rompe la rutina", async () => {
  const a = await abrir({ "custom-exercises": CON_SPRINT, routines: [rutina([itemSprint(), item("sq")])] });
  a.leer('openEditor({ ...deepClone(routines[0]), isNew: false }); render()'); await a.tocar("editor-sprint-add"); await a.escribir('[data-field="effort"][data-b="1"]', "95"); await a.tocar("editor-save");
  igual(a.guardado("routines")[0].exercises[0].sprints, [{ sets: 2, distance: 20 }, { sets: 2, distance: 30, effort: 95 }]);
  a.leer('exercises.find((x) => x.id === "sq").type = "sprint"; adaptToTypeChange("sq", "sprint", false)');
  await a.tocar("routine-start"); igual(a.leer("ui.activeSession.exercises[1].sets.map((s) => s.distance)"), [20, 20]); a.cerrar();
});

prueba("sprint: tiene su propia sección en Ejercicios y en el selector, fuera de los grupos", async () => {
  const a = await abrir({ "custom-exercises": CON_SPRINT, routines: [rutina([item("sq")])] });
  await a.tocar("tab", '[data-tab="ejercicios"]');
  const bloque = (t) => [...a.w.document.querySelectorAll(".vt-group-block")].find((b) => b.querySelector(".vt-group-title").textContent === t);
  cierto(bloque("Sprints"), "falta la sección Sprints"); igual(bloque("Piernas").querySelector(".vt-group-count").textContent, "2", "Piernas cuenta solo sus ejercicios");
  bloque("Sprints").querySelector('[data-a="exgroup-toggle"]').click(); await espera(30); cierto(bloque("Sprints").querySelector('[data-id="sp"]'), "el sprint va adentro");
  a.leer("settings.openExerciseGroups = groupNames(); render()"); cierto(!bloque("Piernas").querySelector('[data-id="sp"]'), "el sprint sigue en Piernas");
  a.leer('ui.progressDetail = "sp"; render()'); igual(a.w.document.querySelector(".vt-detail-title .vt-eyebrow").textContent, "Sprints");
  a.leer("ui.progressDetail = null; render()"); await a.tocar("tab", '[data-tab="rutinas"]'); await a.tocar("routine-start"); await a.tocar("picker-open");
  const sec = (t) => [...a.w.document.querySelectorAll("#picker-list section")].find((x) => x.querySelector(".vt-picker-sec").textContent.trim() === t);
  cierto(sec("Sprints")?.querySelector('[data-id="sp"]'), "falta la sección Sprints en el selector"); cierto(!sec("Piernas").querySelector('[data-id="sp"]') && !sec("Otros"), "el sprint se repite en otra sección");
  const chip = [...a.w.document.querySelectorAll("#picker-chips .vt-chip")].find((c) => c.textContent.trim() === "Sprints"); cierto(chip, "falta el filtro Sprints");
  chip.click(); await espera(30); igual([...a.w.document.querySelectorAll('#picker-list [data-a="picker-pick"]')].map((b) => b.dataset.id), ["sp"]);
  await a.escribir('[data-i="picker-q"]', "Sprint cuesta"); await a.tocar("picker-create"); igual(a.w.document.getElementById("exm-type").value, "sprint", "desde ese filtro, el ejercicio nuevo parte como sprint");
  await a.tocar("ex-modal-save"); igual(a.guardado("custom-exercises").pop(), { id: a.guardado("custom-exercises").pop().id, name: "Sprint cuesta", group: "Custom", type: "sprint" }); a.cerrar();
});
prueba("sprint: el formulario no pide grupo ni músculos, y lo que ya estaba guardado no se pierde", async () => {
  const viejo = { ...SPRINT, muscles: { primary: ["isquios"], secondary: [] } }, a = await abrir({ "custom-exercises": [...EJERCICIOS, viejo] });
  const abrirForm = async (id) => { a.leer(`ui.tab = "ejercicios"; ui.progressDetail = "${id}"; render()`); await a.tocar("sheet-open", '[data-kind="exercise"]'); await a.tocar("ex-edit"); };
  const ve = (id) => a.w.document.getElementById(id).offsetHeight > 0, tipo = async (v) => { const el = a.w.document.getElementById("exm-type"); el.value = v; el.dispatchEvent(new a.w.Event("change", { bubbles: true })); await espera(20); };
  await abrirForm("sp"); igual([ve("exm-group"), ve("exm-muscles-row")], [false, false], "un sprint no pide grupo ni músculos");
  await tipo("weight"); igual([ve("exm-group"), ve("exm-muscles-row"), a.w.document.getElementById("exm-group").value], [true, true, "Piernas"], "al cambiar de tipo vuelven, con lo guardado");
  await tipo("sprint"); await a.escribir("#exm-name", "Sprint pista"); await a.tocar("ex-modal-save");
  igual(a.guardado("custom-exercises").find((e) => e.id === "sp"), { ...viejo, name: "Sprint pista" });
  await abrirForm("cm"); await tipo("sprint"); igual([ve("exm-group"), ve("exm-muscles-row"), ve("exm-muscles-jumps")], [false, false, false]); a.cerrar();
});
prueba("sprint: en el mapa cuentan siempre los músculos del sprint, y en el reparto van aparte", async () => {
  const a = await abrir({ "custom-exercises": CON_SPRINT, sessions: [sesion("a", 0, [{ exerciseId: "sp", sets: [sprint(20, 3200), sprint(20, 0)] }, { exerciseId: "sq", sets: [serie(60, 5)] }])] });
  igual(a.leer("muscleSets(sessions)"), { isquios: 2, gluteos: 2, cuadriceps: 2, gemelos: 1 }); igual(a.leer("muscleSets(sessions).unassigned"), 0);
  igual(a.leer("groupSetCounts(sessions[0].exercises)"), [["Sprints", 2], ["Piernas", 1]]);
  a.leer('ui.tab = "ejercicios"; ui.progressDetail = "sp"; render()'); cierto(!a.texto().includes("Sin músculos asignados"), "el detalle pide asignar músculos");
  a.leer("ui.progressDetail = null; render()"); await a.eliminarDelCatalogo("sp"); igual(a.leer("groupSetCounts(sessions[0].exercises)[0]"), ["Sprints", 2], "eliminado del catálogo sigue siendo sprint"); a.cerrar();
});

/* ---------------- Semanas ---------------- */
const conSemanas = (id, folderId = null) => rutina([item("sq", { targetReps: 1 })], { id, name: id, folderId, week: 0, weeks: [{ exercises: null }, { exercises: [item("sq", { targetReps: 2 })] }, { exercises: [item("sq", { targetReps: 3 }), item("pr")], deload: true }] });
prueba("semanas: el selector cambia toda la carpeta y no toca el historial", async () => {
  const a = await abrir({ "routine-folders": [{ id: "f1", name: "Ciclo" }], settings: { tutorialDone: true, sound: false, vibrate: false, openFolders: ["f1"] }, routines: [conSemanas("d1", "f1"), conSemanas("d2", "f1"), rutina([item("re")], { id: "x", folderId: "f1" })] });
  await a.tocar("routine-start"); await a.tocar("set-check"); await a.terminar(); a.leer("ui.sessionSummary = null; render()");
  const historial = a.memoria.get("sessions"); igual(JSON.parse(historial)[0].week, 1);
  await a.tocar("week-step", '[data-d="1"]'); await a.tocar("week-step", '[data-d="1"]');
  igual(a.guardado("routines").map((r) => [r.week, r.exercises.length]), [[2, 2], [2, 2], [null, 1]]); cierto(a.texto().includes("Semana 3 de 3, descarga"), "falta la semana");
  await a.tocar("week-step", '[data-d="-1"]'); await a.tocar("week-step", '[data-d="-1"]');
  igual(a.guardado("routines")[0], conSemanas("d1", "f1"), "ir y volver deja todo igual"); igual(a.memoria.get("sessions"), historial, "historial"); a.cerrar();
});
prueba("semanas: editar otra semana no cambia en la que vas, y cancelar no deja rastro", async () => {
  const a = await abrir({ routines: [conSemanas("d1")] }), antes = a.memoria.get("routines");
  const editar = () => a.leer('openEditor({ ...deepClone(routines[0]), isNew: false }); render()');
  editar(); await a.tocar("editor-week", '[data-n="1"]'); igual(a.leer("editorState() === ui.editorSnapshot"), true, "mirar no es cambiar");
  await a.escribir('[data-field="targetReps"]', "9"); a.leer("ui.editingRoutine = null; render()"); igual(JSON.stringify(a.leer("routines")), antes, "cancelar");
  editar(); await a.tocar("editor-week", '[data-n="1"]'); await a.escribir('[data-field="targetReps"]', "9"); await a.tocar("editor-week-add"); await a.tocar("editor-save");
  const r = a.guardado("routines")[0]; igual([r.week, r.exercises[0].targetReps, r.weeks.length, r.weeks[1].exercises[0].targetReps, r.weeks[3].exercises[0].targetReps], [0, 1, 4, 9, 9]);
  editar(); await a.tocar("editor-week-del"); await a.tocar("confirm-yes"); await a.tocar("editor-save"); igual([a.guardado("routines")[0].weeks.length, a.guardado("routines")[0].exercises[0].targetReps], [3, 9], "quitar la semana en que vas");
  a.cerrar();
});
prueba("semanas: respaldo, duplicar y eliminar un ejercicio cuentan todas las semanas", async () => {
  const datos = () => ({ "custom-exercises": CON_SPRINT, sessions: [sesion("a", 1, [{ exerciseId: "sp", sets: [sprint(20, 3120)] }])], routines: [conSemanas("d1"), rutina([itemSprint()], { id: "s1" })] });
  let a = await abrir(datos()); const json = JSON.stringify(a.leer('buildExportData("backup")')); a.cerrar();
  a = await abrir({}); await a.importar(JSON.parse(json)); igual(a.guardado("routines"), JSON.parse(json).routines); igual(a.guardado("sessions"), JSON.parse(json).sessions);
  a.leer('ui.sheet = null; render()'); cierto(a.leer('buildRoutineShare("d1")')["custom-exercises"].some((x) => x.id === "pr"), "compartir incluye los ejercicios de otras semanas");
  await a.eliminarDelCatalogo("pr"); igual(a.guardado("routines").find((r) => r.id === "d1").weeks[2].exercises.map((x) => x.exerciseId), ["sq"]); a.cerrar();
});
prueba("semanas: un archivo con semanas dañadas se repara", async () => {
  const a = await abrir({});
  await a.importar({ app: "volley-tracker", version: 1, kind: "routines", routines: [{ ...conSemanas("d1"), week: 40, weeks: [null, { exercises: "x" }, { exercises: [item("sq")] }] }, { ...rutina([item("sq")]), weeks: "hola", week: 2 }], "custom-exercises": EJERCICIOS });
  const r = a.guardado("routines"); igual([r[0].week, r[0].weeks], [1, [{ exercises: [] }, { exercises: null }]]); igual("weeks" in r[1], false); a.cerrar();
});
const semanas = (id, listas, mas = {}) => rutina(listas[0], { id, name: id, week: 0, weeks: listas.map((l, i) => ({ exercises: i ? l : null })), ...mas });
prueba("semanas: marcar \"Descarga\" en el editor se guarda", async () => {
  const a = await abrir({ routines: [semanas("d1", [[item("sq")], [item("sq")]])] });
  a.leer('openEditor({ ...deepClone(routines[0]), isNew: false }); render()'); await a.tocar("editor-week", '[data-n="1"]');
  a.w.document.querySelector('[data-c="editor-week-deload"]').click(); await espera(30); igual(a.leer("editorIsDirty()"), true, "cuenta como cambio");
  await a.tocar("editor-save"); igual(a.guardado("routines")[0].weeks.map((w) => !!w.deload), [false, true]); await a.tocar("week-step", '[data-d="1"]'); cierto(a.texto().includes("Semana 2 de 2, descarga"), "falta en el selector");
  a.leer('openEditor({ ...deepClone(routines[0]), isNew: false }); render()'); a.w.document.querySelector('[data-c="editor-week-deload"]').click(); await a.tocar("editor-save"); igual("deload" in a.guardado("routines")[0].weeks[1], false, "desmarcar"); a.cerrar();
});
prueba("semanas: en una carpeta, la rutina con menos semanas no traba a las demás", async () => {
  const a = await abrir({ "routine-folders": [{ id: "f1", name: "Ciclo" }], settings: { tutorialDone: true, sound: false, vibrate: false, openFolders: ["f1"] },
    routines: [semanas("corta", [[item("sq")], [item("sq")]], { folderId: "f1" }), semanas("larga", [[item("pr")], [item("pr")], [item("pr")], [item("pr")]], { folderId: "f1" })] });
  const van = () => a.leer("routines.map((r) => r.week)");
  for (const esperado of [[1, 1], [1, 2], [1, 3]]) { await a.tocar("week-step", '[data-d="1"]'); igual(van(), esperado); }
  cierto(a.texto().includes("Semana 4 de 4"), "falta la semana"); for (const esperado of [[1, 2], [1, 1], [0, 0]]) { await a.tocar("week-step", '[data-d="-1"]'); igual(van(), esperado, "de vuelta"); } a.cerrar();
});
prueba("semanas: cambiar de semana con la sesión abierta no mezcla las semanas al terminar", async () => {
  const a = await abrir({ routines: [semanas("d1", [[item("sq")], [item("pr")]])] });
  await a.tocar("routine-start"); await a.tocar("set-check"); await a.tocar("session-minimize"); await a.tocar("week-step", '[data-d="1"]'); a.leer("ui.sessionMinimized = false; render()");
  a.leer('ui.picker = "session"; addExerciseFromPicker("mi"); ui.picker = null; render()'); await a.tocar("set-check", '[data-ex="1"]'); await a.terminar();
  igual(a.leer("ui.sessionSummary.routineDiff.added.map((x) => x.id)"), ["mi"], "solo lo agregado hoy"); await a.tocar("summary-sync-routine");
  const r = a.guardado("routines")[0]; igual([r.week, r.exercises.map((x) => x.exerciseId), r.weeks[0].exercises.map((x) => x.exerciseId)], [1, ["pr"], ["sq", "mi"]], "se agrega a la semana de la sesión"); a.cerrar();
});
prueba("semanas: eliminar un ejercicio con el editor abierto lo suelta de los circuitos de todas las semanas", async () => {
  const a = await abrir({ routines: [semanas("d1", [[item("sq")], [circuito()]])] });
  a.leer('openEditor({ ...deepClone(routines[0]), isNew: false }); ui.progressDetail = "pl"; ui.detailOverRoutines = true; render()');
  await a.tocar("sheet-open", '[data-kind="exercise"]'); await a.tocar("ex-del"); await a.tocar("confirm-yes");
  igual(a.leer("ui.editingRoutine.weeks[1].exercises[0].steps[0]").exerciseId, null); a.cerrar();
});

/* ---------------- Colores de grupo ---------------- */
prueba("grupos: Pliometría deja el rosado, que es de los sprints; un color elegido a mano no se toca", async () => {
  const grupos = [{ name: "Piernas", color: "#3FB0A6" }, { name: "Pliometría", color: "#D86A9C" }, { name: "Mío", color: "#7FA7FF" }], nuevo = "#F5B8AB";
  const color = (g, n = "Pliometría") => g.find((x) => x.name === n).color;
  let a = await abrir({ "exercise-groups": grupos, settings: { tutorialDone: true, groupPaletteV2: true } }); // como queda en un teléfono con la v49
  igual(a.guardado("exercise-groups"), [grupos[0], { name: "Pliometría", color: nuevo }, grupos[2]]);
  a.leer(`processImportedData(${JSON.stringify({ kind: "full", sessions: [], routines: [], "custom-exercises": EJERCICIOS, "exercise-groups": grupos })})`); await a.tocar("confirm-yes");
  igual(color(a.guardado("exercise-groups")), nuevo, "un respaldo de la v49 vuelve a traer el rosado"); igual(color(a.guardado("exercise-groups"), "Mío"), "#7FA7FF"); a.cerrar();
  a = await abrir({ "exercise-groups": [{ name: "Pliometría", color: "#7FA7FF" }] }); igual(color(a.guardado("exercise-groups")), "#7FA7FF", "lo había elegido él"); a.cerrar();
  a = await abrir({}); igual(a.leer("GROUP_PALETTE.filter((c) => RESERVED_COLORS.includes(c))"), []); igual(a.leer("isSafeColor(getComputedStyle(document.documentElement).getPropertyValue('--sprint').trim())"), false, "un grupo puede usar el rosado de los sprints");
  igual(color(a.guardado("exercise-groups")), nuevo); a.cerrar();
});

/* ---------------- Animación de inicio ---------------- */
prueba("inicio: la animación se quita sola y deja la app lista", async () => {
  const a = await abrir({ routines: [rutina([item("sq")])] }, { inicio: true });
  cierto(a.hay("#intro"), "no partió la animación"); cierto(a.hay('[data-a="routine-start"]'), "la app tiene que estar lista atrás desde el principio");
  for (let i = 0; i < 40 && a.hay("#intro"); i++) await espera(100);
  cierto(!a.hay("#intro"), "la animación no se quitó"); await a.tocar("routine-start"); cierto(a.leer("!!ui.activeSession"), "la app no responde"); a.cerrar();
});
prueba("inicio: un toque la salta, sin apretar lo que hay atrás", async () => {
  const a = await abrir({ routines: [rutina([item("sq")])] }, { inicio: true });
  const el = a.w.document.elementFromPoint(195, 400); igual(el.id, "intro", "tapa toda la pantalla"); el.click(); await espera(30);
  cierto(!a.hay("#intro"), "no se saltó"); cierto(a.leer("!ui.activeSession && ui.tab === 'rutinas' && !ui.editingRoutine"), "el toque llegó a la app"); a.cerrar();
});
prueba("inicio: con una sesión en curso no aparece", async () => {
  let a = await abrir({ routines: [rutina([item("sq")])] }); await a.tocar("routine-start"); await a.tocar("set-check"); const m = a.memoria; a.cerrar();
  a = await abrir(m, { inicio: true }); cierto(!a.hay("#intro"), "hace esperar en medio del entrenamiento"); cierto(a.leer("!!ui.activeSession"), "se perdió la sesión"); a.cerrar();
});
