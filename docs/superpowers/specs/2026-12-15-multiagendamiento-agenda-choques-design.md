# Multiagendamiento — citas en la agenda y choques entre programaciones

Fecha: 2026-12-15 · Estado: aprobado por el usuario (diseño en chat) · Continúa
`2026-12-10-multiagendamiento-design.md`.

## 1. Objetivo y alcance

Hoy una programación crea sus citas en el store de Multiagendamiento, pero:

1. no aparecen en la grilla de `/programar-cita`, y
2. no ocupan agenda: otra programación puede crear citas solapadas para el mismo
   profesional, o duplicadas para el mismo paciente.

Este trabajo resuelve ambos puntos.

- **Choques**: una programación nueva choca **solo con las citas creadas por otras
  programaciones** (store). Las citas de ejemplo de la grilla (`APPOINTMENTS`) y
  las de Nueva cita no cuentan: no tienen fecha real, se ubican por índice de día
  y se repiten todas las semanas.
- **Agenda**: las citas del store se ven en la grilla (vistas Por médico Día/Semana
  y Por especialidad) y en la lista de tablet, con enlace a su programación.
- **Navegación**: botón "Ver en agenda" en el resultado y en Consultar programación.
- **Fuera de alcance**: dar fecha real a `APPOINTMENTS` y a las citas de Nueva
  cita; unificar los catálogos de profesionales de los dos módulos; propagar al
  store los cambios de estado hechos desde la grilla (Confirmar); citas en sábado
  en la grilla.

## 2. Enfoque: adaptador entre módulos

Cada módulo conserva su catálogo. Un único adaptador de lógica pura traduce las
citas del store al formato de la grilla. Se descartó unificar catálogos (reescribe
mocks, tests y escenarios de Multiagendamiento, y la grilla no modela horarios por
profesional) y vincular por nombre (frágil, ya es deuda en Agenda de cirujanos).
Con backend, el adaptador desaparece: la API devolverá citas con fecha e ids únicos.

## 3. Lógica (sin React ni `new Date()`, JSDoc + `// @ts-check`, tests `node --test`)

### 3.1 `src/hooks/ProgramarCita/citasDeProgramaciones.js`

- `PROFESIONAL_A_GRILLA: Record<string, string>` — única tabla de traducción de
  ids: `med-ana → d1`, `med-julian → d2`, `med-andres → d6`, `med-laura → d11`,
  `med-sergio → d12`, `med-mateo → d13`.
- `citasParaGrilla(instantanea, dias)`:
  - `instantanea`: `{ programaciones, citas }` del store.
  - `dias`: los 5 días de la semana visible como fechas ISO `YYYY-MM-DD`
    (lunes a viernes, índice 0–4). El componente convierte `weekDays(viewDate)` a
    ISO; el adaptador no recibe `Date`.
  - Devuelve las citas cuya `fecha` está en `dias` y cuyo profesional tiene
    traducción, con la forma de `APPOINTMENTS`:

    | Campo | Valor |
    |---|---|
    | `id` | id de la cita (`PRG-2026-0001-C03`) |
    | `doctorId` | `PROFESIONAL_A_GRILLA[profesionalId]` |
    | `day` | índice de `fecha` en `dias` |
    | `start` | `hora` |
    | `duration` | `1` (regla de la grilla: una franja por cita) |
    | `duracionMin` | minutos entre `hora` y `horaFin` |
    | `patient` | `pacienteNombre` |
    | `doc` | `programacion.paciente.documento` |
    | `eps` | `'—'` (la programación no guarda EPS) |
    | `tipo` | finalidad → clave de `TIPO_LABEL`, que solo tiene `primera`/`control`/`urgencia`: Primera vez → `primera`, Urgencia → `urgencia`, cualquier otra (Control, Procedimiento, Valoración) → `control` |
    | `estado` | `'agendada'` |
    | `motivo`, `servicio` | `servicioNombre` |
    | `telefonoAviso` | `programacion.informacion.telefono` |
    | `fechaSolicitud` | `programacion.creadoEn` en `D/M/AAAA` |
    | `consecutivo` | id de la cita |
    | `programacionId` | id de la programación |
    | `ordenEnProgramacion` | `{ n, total }` (posición de la cita entre las creadas) |

  - Profesional sin traducción o fecha en sábado/domingo: se omite (no lanza).
- `primeraCitaParaAgenda(instantanea, programacionId)` → `{ fecha, doctorId,
  especialidadId } | null`: datos para "Ver en agenda" (primera cita creada con
  profesional traducible). `especialidadId` sale de `DOCTORS`.

### 3.2 Datos de la grilla (`src/hooks/ProgramarCita/agendaMockData.js`)

- `SPECIALTIES` suma `{ id: 'medgen', codigo: '100', nombre: 'Medicina General' }`
  (código libre en el catálogo actual).
- `DOCTORS` suma `d11` Dra. Laura Pineda y `d12` Dr. Sergio Ortiz (`medgen`), y
  `d13` Dr. Mateo Vargas (`cardiologia`), con consultorio y `citasDisponibles`.
- Ninguna cita nueva en `APPOINTMENTS`.

### 3.3 Store (`src/hooks/Multiagendamiento/programacionesStore.js`)

- `suscribir(fn) → () => void`: notifica tras `crear` y `reiniciar`.
- `instantanea()`: devuelve el objeto de estado actual (inmutable, misma referencia
  mientras no haya escritura → apto para `useSyncExternalStore`).
- `idPorClave(clave) → string | null`.

### 3.4 Hook `src/hooks/ProgramarCita/useCitasProgramadas.js`

`useSyncExternalStore(store.suscribir, store.instantanea, () => VACIO)`. `VACIO` es
una constante de módulo (snapshot estable en SSR). No lleva `@ts-check` ni tests
propios (es React); se cubre en el recorrido de Playwright.

### 3.5 Choques (`src/hooks/Multiagendamiento/multiagendamientoService.js`)

`calcular(borrador, clave?)` arma la agenda efectiva antes de `validarDisponibilidad`:

```js
const propia = clave ? store.idPorClave(clave) : null;
const existentes = Object.values(store.instantanea().citas)
  .filter((c) => c.programacionId !== propia);
const agenda = {
  ...AGENDA,
  citasOcupadas: [...AGENDA.citasOcupadas, ...existentes
    .filter((c) => c.profesionalId)
    .map((c) => ({ profesionalId: c.profesionalId, fecha: c.fecha, hora: c.hora, duracionMin: minutos(c.hora, c.horaFin) }))],
  citasPaciente: [...AGENDA.citasPaciente, ...existentes
    .map((c) => ({ pacienteId: c.pacienteId, fecha: c.fecha, hora: c.hora, servicioCodigo: c.servicioCodigo }))],
};
```

- `disponibilidad.js` no cambia: ya aplica "Cita duplicada" (mismo paciente,
  fecha y servicio) antes que "Profesional ocupado" (mismo profesional, fecha y
  solape de horario).
- `confirmarProgramacion` pasa la `clave` a `calcular`. Se excluyen las citas de
  la programación de esa clave para que un reintento posterior a la creación no
  choque contra sí mismo y siga devolviendo la misma programación (`reutilizada`).
- `validarDisponibilidadServicio` (paso Disponibilidad) usa la misma agenda
  efectiva, así la tabla y la confirmación coinciden.
- Nuevo `borrarProgramaciones()`: `store.reiniciar()` + `fallosAplicados.clear()`
  (lo que hoy hace `reiniciarServicio`, que queda como alias para los tests).

## 4. Interfaz

### 4.1 `ProgramarCita.jsx`

- `const instantanea = useCitasProgramadas()`; en cada render se calcula
  `citasParaGrilla(instantanea, diasISO)` y se concatena a `appointmentsList`
  **solo para pintar** (no entra al estado; así Confirmar sobre una cita del store
  se guarda en un mapa local de overrides de estado, ver 4.3).
- Vista Por especialidad: mismo resultado filtrado a `day === ESPECIALIDAD_DAY_ID`.
- `verEnAgenda(programacionId)`: cierra el modal de Multiagendamiento o la
  consulta (limpia `?programacion=`), y con `primeraCitaParaAgenda` fija
  `vista='medico'`, `rango='semana'`, `especialidadId`, `doctorId` y `viewDate` a
  la fecha de la primera cita. Toast: "Mostrando la primera cita de PRG-…". Si
  devuelve `null`: toast "Las citas de esta programación no se pueden mostrar en
  la agenda".

### 4.2 Tarjeta (`ScheduleGrid`, `ScheduleList`)

- Si `a.programacionId`, ícono `LuRepeat` (clase `icon`, `aria-hidden`) junto a la
  hora, y el `title` suma la línea `Programación PRG-…`. El nombre accesible del
  botón incluye "parte de la programación PRG-…".
- Estado y color: los de "Agendada" (o "Confirmada" tras confirmar).
- Franja: la que contiene `start` (comportamiento actual de `slotIndex`); la
  tarjeta muestra la hora real.

### 4.3 `DetalleCitaModal`

- **Horario**: `appointment.duracionMin ?? duration × slotMinutes` min.
- Si `programacionId`: campo de ancho completo "Programación" con un botón tipo
  enlace `PRG-2026-0001 · cita 3 de 8` (de `ordenEnProgramacion`). Llama a
  `onVerProgramacion(id)`: cierra el detalle y navega a `?programacion=<id>`.
- **Confirmar** sobre una cita del store: `ProgramarCita` guarda
  `{ [citaId]: 'confirmada' }` en un estado local de overrides que se aplica al
  pintar. No escribe en el store: Consultar programación la sigue mostrando como
  "Programada" (límite conocido).
- Cancelar / Reprogramar / No asistió: sin cambios (toasts de demo).

### 4.4 "Ver en agenda"

- `PantallaResultado` (éxito completo y parcial): botón primario "Ver en agenda"
  antes de "Consultar programación"; nueva prop `onVerEnAgenda(id)`, propagada por
  `MultiagendamientoModal`.
- `ConsultarProgramacion`: "Ver en agenda" en el pie, nueva prop `onVerEnAgenda`.
- Usar `Button` con ícono `LuCalendarDays`.

### 4.5 Panel "Escenario de demo"

Botón `Button variant="danger-outline" size="sm"` **"Borrar programaciones
creadas"** al pie del panel: llama a `borrarProgramaciones()`, toast
"Programaciones de demo borradas". La grilla se actualiza por la suscripción.

## 5. Estados y casos borde

| Caso | Resultado |
|---|---|
| Segunda programación igual para el mismo paciente | Todas las fechas en conflicto "Cita duplicada" → estado "Ninguna fecha disponible" |
| Otro paciente, mismo profesional y hora | Conflicto "Profesional ocupado" en las fechas que solapan |
| Reintento tras crear (misma clave) | Devuelve la misma programación, sin conflictos nuevos |
| Cita en sábado | No se pinta en la grilla; sí aparece en Consultar programación |
| Profesional sin traducción | No se pinta; "Ver en agenda" muestra el toast de "no se puede mostrar" si ninguna cita es traducible |
| F5 en `/programar-cita` | Las citas siguen en la grilla (sessionStorage) |
| Borrar programaciones | La grilla vuelve a mostrar solo las citas de ejemplo |

## 6. Verificación

- `node --test`:
  - `citasDeProgramaciones.test.mjs`: traducción de ids, filtro por semana, índice
    de día, fin de semana omitido, profesional sin traducción omitido, finalidad →
    tipo, `primeraCitaParaAgenda`.
  - `programacionesStore.test.mjs`: `suscribir` notifica en `crear`/`reiniciar` y
    deja de hacerlo tras desuscribir; `instantanea` estable sin escrituras;
    `idPorClave`.
  - `servicio.test.mjs`: duplicada para el mismo paciente; profesional ocupado
    para otro paciente; reintento con la misma clave sin choques propios; los 5
    escenarios siguen dando sus resultados con el store vacío.
  - `agendaMockData`: los ids destino de `PROFESIONAL_A_GRILLA` existen en `DOCTORS`.
- `tsc --strict` (comando de AGENTS.md "Multiagendamiento", sumando
  `src/hooks/ProgramarCita/citasDeProgramaciones.js`).
- ESLint sobre todo el árbol.
- Playwright headless: crear fija-comun → "Ver en agenda" → tarjetas con ícono en
  la semana → detalle con duración real y enlace → Consultar programación → crear
  de nuevo el mismo escenario → "Ninguna fecha disponible" → "Borrar
  programaciones creadas" → grilla sin las tarjetas.

## 7. Documentación

Actualizar AGENTS.md "Multiagendamiento": quitar "las citas creadas aún no
aparecen en la grilla" y "no hay chequeo de duplicado ni de profesional ocupado";
documentar el adaptador, `PROFESIONAL_A_GRILLA`, "Ver en agenda", el botón de
borrar en la demo y los límites nuevos (sábados fuera de la grilla, Confirmar solo
en la grilla, citas de ejemplo/Nueva cita sin fecha y fuera de los choques).
Actualizar también §2 del spec del 10-dic (ruta propia → modal) con una nota que
remita a AGENTS.md.
