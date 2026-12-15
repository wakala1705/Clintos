# Multiagendamiento — citas en la agenda y choques: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que las citas creadas por Multiagendamiento aparezcan en la grilla de `/programar-cita` (con enlace a su programación y botón "Ver en agenda") y que una programación nueva choque con las citas ya creadas por otras programaciones.

**Architecture:** Cada módulo conserva su catálogo. Un adaptador puro (`src/hooks/ProgramarCita/citasDeProgramaciones.js`) traduce las citas del store de Multiagendamiento al formato de `APPOINTMENTS` para la semana visible. El store gana `suscribir`/`instantanea` y la grilla lo lee con `useSyncExternalStore`. Los choques se resuelven en `multiagendamientoService.calcular`, que suma las citas del store a la agenda simulada; `disponibilidad.js` no cambia.

**Tech Stack:** Next.js (App Router, React Compiler), React 19 `useSyncExternalStore`, `node --test`, JSDoc + `// @ts-check` verificado con `tsc`, ESLint, Playwright headless.

**Spec:** `docs/superpowers/specs/2026-12-15-multiagendamiento-agenda-choques-design.md` (leerlo antes de empezar; continúa `docs/superpowers/specs/2026-12-10-multiagendamiento-design.md`).

## Global Constraints

- Leer AGENTS.md antes de tocar código: componentes en `src/Components/<Feature>/<Comp>/<Comp>.jsx + .css`, lógica en `src/hooks/<Feature>/`, imports con `@/`.
- Lógica pura sin React ni `new Date()`; `// @ts-check` + JSDoc; tests `node --test` en `__tests__/*.test.mjs`. Imports relativos con extensión `.js` dentro de `src/hooks/**` (así corren en Node).
- Iconos solo `react-icons/lu`. Botones con `@/Components/Button/Button`. Tipografía solo con tokens `--fs-*`/`--fw-*`; colores con tokens (`--primary`, `--primary-dark`, `--ink-500`…), nunca hex.
- Textos de UI en español. Toasts con `window.ncToast?.(mensaje)`.
- No cambiar `disponibilidad.js`, `APPOINTMENTS` ni los 5 escenarios de demo; con el store vacío deben seguir dando sus resultados actuales.
- Commits directo en `main`, mensajes en español con el formato `tipo(multiagendamiento): …` y la línea final `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Comandos de verificación:
  - Tests: `npm test`
  - Tipos: `npx -y -p typescript tsc --allowJs --noEmit --strict --target es2022 --module esnext --moduleResolution bundler --skipLibCheck --lib es2022,dom src/hooks/Multiagendamiento/fechasISO.js src/hooks/Multiagendamiento/recurrencia.js src/hooks/Multiagendamiento/disponibilidad.js src/hooks/Multiagendamiento/formato.js src/hooks/Multiagendamiento/validaciones.js src/hooks/Multiagendamiento/programacionesStore.js src/hooks/Multiagendamiento/pasos.js src/hooks/Multiagendamiento/pacienteDeBuscador.js src/hooks/ProgramarCita/citasDeProgramaciones.js`
  - Lint: `npx eslint src`

## File Structure

| Archivo | Acción | Responsabilidad |
|---|---|---|
| `src/hooks/Multiagendamiento/programacionesStore.js` | Modificar | `suscribir`, `instantanea`, `idPorClave`; notificar en `crear`/`reiniciar` |
| `src/hooks/Multiagendamiento/multiagendamientoService.js` | Modificar | Agenda efectiva con citas del store; `borrarProgramaciones` |
| `src/hooks/ProgramarCita/agendaMockData.js` | Modificar | Medicina General + 3 médicos; `isoDeFecha`/`fechaDeISO` |
| `src/hooks/ProgramarCita/citasDeProgramaciones.js` | Crear | `PROFESIONAL_A_GRILLA`, `citasParaGrilla`, `primeraCitaParaAgenda` |
| `src/hooks/ProgramarCita/useCitasProgramadas.js` | Crear | Hook `useSyncExternalStore` sobre el store |
| `src/hooks/ProgramarCita/__tests__/citasDeProgramaciones.test.mjs` | Crear | Tests del adaptador |
| `src/hooks/ProgramarCita/__tests__/agendaMockData.test.mjs` | Crear | Tests de `isoDeFecha`/`fechaDeISO` y del mapeo de ids |
| `src/Components/ProgramarCita/ProgramarCita.jsx` | Modificar | Mezcla citas del store, estados locales, `verEnAgenda` |
| `src/Components/ProgramarCita/ScheduleGrid/ScheduleGrid.{jsx,css}` | Modificar | Ícono de programación en la tarjeta |
| `src/Components/ProgramarCita/ScheduleList/ScheduleList.{jsx,css}` | Modificar | Ídem en la lista de tablet |
| `src/Components/ProgramarCita/DetalleCitaModal/DetalleCitaModal.{jsx,css}` | Modificar | Duración real y enlace a la programación |
| `src/Components/Multiagendamiento/PantallaResultado/PantallaResultado.jsx` | Modificar | Botón "Ver en agenda" |
| `src/Components/Multiagendamiento/ConsultarProgramacion/ConsultarProgramacion.jsx` | Modificar | Botón "Ver en agenda" en el pie |
| `src/Components/Multiagendamiento/MultiagendamientoModal/MultiagendamientoModal.jsx` | Modificar | Propaga `onVerEnAgenda`; conecta borrar en la demo |
| `src/Components/Multiagendamiento/DemoPanel/DemoPanel.{jsx,css}` | Modificar | Botón "Borrar programaciones creadas" |
| `AGENTS.md`, spec del 10-dic | Modificar | Documentación |

---

### Task 1: Store observable

**Files:**
- Modify: `src/hooks/Multiagendamiento/programacionesStore.js`
- Test: `src/hooks/Multiagendamiento/__tests__/programacionesStore.test.mjs`

**Interfaces:**
- Produces (métodos nuevos del objeto que devuelve `crearStore` y del singleton `store`):
  - `suscribir(fn: () => void): () => void` — llama `fn` tras cada `crear` que escribe (no en el camino `reutilizada`) y tras `reiniciar`. Devuelve la función para desuscribir. No depende de `this` (se puede pasar suelta).
  - `instantanea(): { secuencia: number, programaciones: Record<string, any>, citas: Record<string, any>, claves: Record<string, string> }` — misma referencia mientras no haya escrituras.
  - `idPorClave(clave: string): string | null`

- [ ] **Step 1: Write the failing tests** (agregar al final de `programacionesStore.test.mjs`; `entrada` ya existe en ese archivo)

```js
test('suscribir notifica en crear y reiniciar, no en crear reutilizada, y se puede desuscribir', () => {
  const s = crearStore();
  let llamadas = 0;
  const desuscribir = s.suscribir(() => { llamadas += 1; });
  s.crear(entrada());
  assert.equal(llamadas, 1);
  s.crear(entrada()); // misma clave → reutilizada, sin escritura
  assert.equal(llamadas, 1);
  s.reiniciar();
  assert.equal(llamadas, 2);
  desuscribir();
  s.crear(entrada());
  assert.equal(llamadas, 2);
});

test('instantanea es estable sin escrituras y cambia tras crear', () => {
  const s = crearStore();
  const a = s.instantanea();
  assert.equal(s.instantanea(), a);
  s.crear(entrada());
  const b = s.instantanea();
  assert.notEqual(b, a);
  assert.equal(Object.keys(b.citas).length, 2);
  assert.equal(s.instantanea(), b);
});

test('idPorClave devuelve el id de la programación creada con esa clave', () => {
  const s = crearStore();
  assert.equal(s.idPorClave('borr-1'), null);
  const { programacion } = s.crear(entrada());
  assert.equal(s.idPorClave('borr-1'), programacion.id);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — `s.suscribir is not a function` (y similares para `instantanea`, `idPorClave`).

- [ ] **Step 3: Implement**

En `crearStore`, después de `let estado = cargar();`:

```js
  /** @type {Set<() => void>} */
  const oyentes = new Set();
  function notificar() {
    for (const fn of oyentes) fn();
  }
```

En `crear`, reemplazar el final:

```js
      guardar();
      notificar();
      return { programacion, citas, reutilizada: false };
```

Reemplazar `reiniciar` y agregar los métodos nuevos en el objeto devuelto:

```js
    obtener: (/** @type {string} */ id) => estado.programaciones[id] ?? null,
    citasDe,
    listar: () => Object.values(estado.programaciones),
    /** Estado completo, inmutable: misma referencia hasta la próxima escritura. */
    instantanea: () => estado,
    /** @param {string} clave */
    idPorClave: (clave) => estado.claves[clave] ?? null,
    /** @param {() => void} fn @returns {() => void} */
    suscribir(fn) {
      oyentes.add(fn);
      return () => { oyentes.delete(fn); };
    },
    reiniciar() {
      estado = estadoVacio();
      guardar();
      notificar();
    },
```

- [ ] **Step 4: Run tests and type check**

Run: `npm test` → Expected: PASS (todos).
Run: el comando de tipos de "Global Constraints" sin el último archivo (`citasDeProgramaciones.js` aún no existe) → Expected: sin errores.

- [ ] **Step 5: Commit**

```bash
git add src/hooks/Multiagendamiento/programacionesStore.js src/hooks/Multiagendamiento/__tests__/programacionesStore.test.mjs
git commit -m "feat(multiagendamiento): store observable con suscribir, instantanea e idPorClave

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Choques entre programaciones en el servicio

**Files:**
- Modify: `src/hooks/Multiagendamiento/multiagendamientoService.js`
- Test: `src/hooks/Multiagendamiento/__tests__/servicio.test.mjs`

**Interfaces:**
- Consumes: `store.instantanea()`, `store.idPorClave(clave)` (Task 1); `aMinutos(hhmm)` de `./fechasISO.js`.
- Produces:
  - `borrarProgramaciones(): void` — vacía el store y la memoria de fallos simulados. `reiniciarServicio` queda como alias (`export const reiniciarServicio = borrarProgramaciones;`).
  - `validarDisponibilidadServicio(borrador)`: ahora choca con **todas** las citas del store.
  - `confirmarProgramacion(borrador, { clave })`: choca con las citas del store **excepto** las de la programación ya creada con esa `clave`.

- [ ] **Step 1: Write the failing tests** (agregar al final de `servicio.test.mjs`; agregar `PACIENTES` al import: `import { PACIENTES } from '../mockMultiagendamiento.js';`)

```js
test('una segunda programación del mismo paciente, fechas y servicio choca por cita duplicada', async () => {
  const b = await validado('fija-comun');
  const r = await confirmarProgramacion(b, { clave: claveBorrador(b) });
  assert.equal(r.tipo, 'creada');
  // Misma recurrencia a otra hora: otra clave, mismas fechas y servicio.
  let b2 = borradorDeEscenario('fija-comun');
  b2 = { ...b2, recurrencia: { ...b2.recurrencia, horario: { modo: 'comun', hora: '09:00' } } };
  const { resumen, resultados } = await validarDisponibilidadServicio(b2);
  assert.equal(resumen.disponibles, 0);
  assert.ok(resultados.every((x) => x.motivo === 'cita-duplicada'));
});

test('otro paciente con el mismo profesional y hora choca por profesional ocupado', async () => {
  const b = await validado('fija-comun');
  await confirmarProgramacion(b, { clave: claveBorrador(b) });
  const otro = { ...borradorDeEscenario('fija-comun'), paciente: PACIENTES[1] };
  const { resumen, resultados } = await validarDisponibilidadServicio(otro);
  assert.equal(resumen.disponibles, 0);
  assert.ok(resultados.every((x) => x.motivo === 'profesional-ocupado'));
});

test('reintentar con la misma clave tras crear no choca contra sus propias citas', async () => {
  const b = await validado('fija-comun');
  const clave = claveBorrador(b);
  const a = await confirmarProgramacion(b, { clave });
  const c = await confirmarProgramacion(b, { clave });
  assert.equal(c.tipo, 'creada');
  assert.equal(c.reutilizada, true);
  assert.equal(c.programacion.id, a.programacion.id);
});

test('borrarProgramaciones libera la agenda', async () => {
  const b = await validado('fija-comun');
  await confirmarProgramacion(b, { clave: claveBorrador(b) });
  borrarProgramaciones();
  const { resumen } = await validarDisponibilidadServicio(borradorDeEscenario('fija-comun'));
  assert.equal(resumen.disponibles, 8);
});
```

Agregar `borrarProgramaciones` al import de `../multiagendamientoService.js`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — los dos primeros con `disponibles` 8 en vez de 0; el último con `borrarProgramaciones is not a function`. (El de reintento ya pasa hoy; se agrega como guarda de regresión.)

- [ ] **Step 3: Implement**

En `multiagendamientoService.js`, agregar `aMinutos` al import de `./fechasISO.js` (crear el import si no existe: `import { aMinutos } from './fechasISO.js';`) y reemplazar `calcular`:

```js
/**
 * Agenda simulada + citas ya creadas por otras programaciones (spec
 * 2026-12-15 §3.5). `excluirId`: programación cuyas citas no cuentan (la de
 * esta misma confirmación, para que un reintento no choque contra sí mismo).
 * @param {string|null} excluirId
 */
function agendaEfectiva(excluirId) {
  const existentes = Object.values(store.instantanea().citas)
    .filter((/** @type {any} */ c) => c.programacionId !== excluirId);
  return {
    ...AGENDA,
    citasOcupadas: [
      ...AGENDA.citasOcupadas,
      ...existentes
        .filter((/** @type {any} */ c) => c.profesionalId)
        .map((/** @type {any} */ c) => ({
          profesionalId: c.profesionalId, fecha: c.fecha, hora: c.hora, duracionMin: aMinutos(c.horaFin) - aMinutos(c.hora),
        })),
    ],
    citasPaciente: [
      ...AGENDA.citasPaciente,
      ...existentes.map((/** @type {any} */ c) => ({
        pacienteId: c.pacienteId, fecha: c.fecha, hora: c.hora, servicioCodigo: c.servicioCodigo,
      })),
    ],
  };
}

/** @param {any} borrador @param {string} [clave] */
function calcular(borrador, clave) {
  const candidatas = generarFechas(borrador.recurrencia);
  return validarDisponibilidad({
    candidatas,
    modo: borrador.asignacion.modo,
    profesionales: profesionalesElegibles(borrador.asignacion, borrador.especialidad?.id, PROFESIONALES),
    agenda: agendaEfectiva(clave ? store.idPorClave(clave) : null),
    servicioCodigo: borrador.servicio?.codigo,
    pacienteId: borrador.paciente?.id,
  });
}
```

En `confirmarProgramacion`, cambiar `let { resultados } = calcular(borrador);` por `let { resultados } = calcular(borrador, clave);`.

Reemplazar `reiniciarServicio`:

```js
/** Vacía las programaciones creadas y la memoria de la simulación (panel de demo y tests). */
export function borrarProgramaciones() {
  store.reiniciar();
  fallosAplicados.clear();
}

/** Alias histórico usado por los tests. */
export const reiniciarServicio = borrarProgramaciones;
```

(`fallosAplicados` se declara más arriba en el archivo; si está declarado después de `reiniciarServicio`, dejar `borrarProgramaciones` en el mismo lugar que ocupaba `reiniciarServicio`: solo se ejecuta en tiempo de llamada.)

- [ ] **Step 4: Run tests**

Run: `npm test` → Expected: PASS, incluidos los tests existentes de los 5 escenarios (el `beforeEach` vacía el store).

- [ ] **Step 5: Commit**

```bash
git add src/hooks/Multiagendamiento/multiagendamientoService.js src/hooks/Multiagendamiento/__tests__/servicio.test.mjs
git commit -m "feat(multiagendamiento): una programación choca con las citas de otras programaciones

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Datos de la grilla y adaptador de citas

**Files:**
- Modify: `src/hooks/ProgramarCita/agendaMockData.js`
- Create: `src/hooks/ProgramarCita/citasDeProgramaciones.js`
- Test: `src/hooks/ProgramarCita/__tests__/citasDeProgramaciones.test.mjs`, `src/hooks/ProgramarCita/__tests__/agendaMockData.test.mjs`

**Interfaces:**
- Consumes: forma de `store.instantanea()` (Task 1): `programaciones[id] = { id, paciente: { documento }, informacion: { finalidad, telefono }, creadoEn: 'YYYY-MM-DD', citaIds: string[] }`; `citas[id] = { id, programacionId, pacienteNombre, servicioNombre, profesionalId, fecha, hora, horaFin }`.
- Produces:
  - `agendaMockData.js`: `isoDeFecha(date: Date): string` (fecha **local** `YYYY-MM-DD`) y `fechaDeISO(iso: string): Date` (medianoche local). Especialidad `medgen`; médicos `d11`, `d12`, `d13`.
  - `citasDeProgramaciones.js`:
    - `PROFESIONAL_A_GRILLA: Readonly<Record<string, string>>`
    - `citasParaGrilla(inst, dias: string[]): Cita[]` — `Cita` con las claves de `APPOINTMENTS` más `duracionMin: number`, `programacionId: string`, `ordenEnProgramacion: { n: number, total: number }`.
    - `primeraCitaParaAgenda(inst, programacionId: string): { fecha: string, doctorId: string, especialidadId: string } | null`

- [ ] **Step 1: Write the failing tests**

`src/hooks/ProgramarCita/__tests__/agendaMockData.test.mjs`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { DOCTORS, SPECIALTIES, fechaDeISO, isoDeFecha } from '../agendaMockData.js';
import { PROFESIONAL_A_GRILLA } from '../citasDeProgramaciones.js';

test('isoDeFecha usa la fecha local y fechaDeISO la invierte', () => {
  assert.equal(isoDeFecha(new Date(2026, 11, 15, 23, 30)), '2026-12-15');
  const d = fechaDeISO('2027-01-05');
  assert.deepEqual([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()], [2027, 0, 5, 0]);
  assert.equal(isoDeFecha(fechaDeISO('2026-02-28')), '2026-02-28');
});

test('todo profesional traducido existe en DOCTORS y su especialidad en SPECIALTIES', () => {
  for (const doctorId of Object.values(PROFESIONAL_A_GRILLA)) {
    const doc = DOCTORS.find((d) => d.id === doctorId);
    assert.ok(doc, `falta ${doctorId} en DOCTORS`);
    assert.ok(SPECIALTIES.some((s) => s.id === doc.especialidadId), `falta ${doc.especialidadId}`);
  }
  assert.equal(new Set(SPECIALTIES.map((s) => s.codigo)).size, SPECIALTIES.length);
});
```

`src/hooks/ProgramarCita/__tests__/citasDeProgramaciones.test.mjs`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { citasParaGrilla, primeraCitaParaAgenda } from '../citasDeProgramaciones.js';

const cita = (n, fecha, profesionalId = 'med-ana', hora = '08:00', horaFin = '08:30') => ({
  id: `PRG-2026-0001-C0${n}`, programacionId: 'PRG-2026-0001', pacienteId: 'pac-001',
  pacienteNombre: 'Carlos Eduardo Muñoz Sepúlveda', servicioCodigo: '890302C',
  servicioNombre: 'Consulta de control por especialista', profesionalId, profesionalNombre: 'x',
  fecha, hora, horaFin, estado: 'Programada',
});

function instantanea(citas, finalidad = 'Control') {
  return {
    secuencia: 1,
    claves: {},
    programaciones: {
      'PRG-2026-0001': {
        id: 'PRG-2026-0001', paciente: { id: 'pac-001', nombre: 'Carlos', documento: 'CC 463.651.400' },
        informacion: { finalidad, telefono: '3108429173' }, creadoEn: '2026-12-10',
        citaIds: citas.map((c) => c.id),
      },
    },
    citas: Object.fromEntries(citas.map((c) => [c.id, c])),
  };
}

// Semana del lunes 14 al viernes 18 de diciembre de 2026.
const SEMANA = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18'];

test('traduce las citas de la semana visible al formato de la grilla', () => {
  const inst = instantanea([cita(1, '2026-12-15'), cita(2, '2026-12-17', 'med-ana', '08:00', '08:45'), cita(3, '2026-12-22')]);
  const r = citasParaGrilla(inst, SEMANA);
  assert.equal(r.length, 2);
  assert.deepEqual(r[0], {
    id: 'PRG-2026-0001-C01', doctorId: 'd1', day: 1, start: '08:00', duration: 1, duracionMin: 30,
    patient: 'Carlos Eduardo Muñoz Sepúlveda', doc: 'CC 463.651.400', eps: '—', tipo: 'control',
    estado: 'agendada', motivo: 'Consulta de control por especialista',
    servicio: 'Consulta de control por especialista', telefonoAviso: '3108429173',
    fechaSolicitud: '10/12/2026', consecutivo: 'PRG-2026-0001-C01', programacionId: 'PRG-2026-0001',
    ordenEnProgramacion: { n: 1, total: 3 },
  });
  assert.equal(r[1].day, 3);
  assert.equal(r[1].duracionMin, 45);
  assert.deepEqual(r[1].ordenEnProgramacion, { n: 2, total: 3 });
});

test('omite sábados y profesionales sin traducción', () => {
  const inst = instantanea([cita(1, '2026-12-19'), cita(2, '2026-12-15', 'med-inexistente')]);
  assert.deepEqual(citasParaGrilla(inst, SEMANA), []);
});

test('finalidad → tipo de la grilla', () => {
  const tipo = (f) => citasParaGrilla(instantanea([cita(1, '2026-12-15')], f), SEMANA)[0].tipo;
  assert.equal(tipo('Primera vez'), 'primera');
  assert.equal(tipo('Urgencia'), 'urgencia');
  assert.equal(tipo('Control'), 'control');
  assert.equal(tipo('Procedimiento'), 'control');
  assert.equal(tipo(''), 'control');
});

test('traduce los 6 profesionales de Multiagendamiento', () => {
  const ids = ['med-ana', 'med-julian', 'med-andres', 'med-laura', 'med-sergio', 'med-mateo'];
  const inst = instantanea(ids.map((p, i) => cita(i + 1, '2026-12-15', p)));
  assert.deepEqual(citasParaGrilla(inst, SEMANA).map((a) => a.doctorId), ['d1', 'd2', 'd6', 'd11', 'd12', 'd13']);
});

test('primeraCitaParaAgenda: primera cita traducible, con su especialidad', () => {
  const inst = instantanea([cita(1, '2026-12-15', 'med-inexistente'), cita(2, '2026-12-17', 'med-laura')]);
  assert.deepEqual(primeraCitaParaAgenda(inst, 'PRG-2026-0001'), { fecha: '2026-12-17', doctorId: 'd11', especialidadId: 'medgen' });
  assert.equal(primeraCitaParaAgenda(inst, 'PRG-9999-0001'), null);
  assert.equal(primeraCitaParaAgenda(instantanea([cita(1, '2026-12-15', 'med-inexistente')]), 'PRG-2026-0001'), null);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL — `Cannot find module '…/citasDeProgramaciones.js'` y `isoDeFecha` no exportado.

- [ ] **Step 3: Implement datos de la grilla**

En `agendaMockData.js`:

1. En `SPECIALTIES`, después de `{ id: 'medint', … }`:

```js
  { id: 'medgen', codigo: '100', nombre: 'Medicina General' },
```

2. En `DOCTORS`, después de `d9` (antes del comentario de `d10`):

```js
  // Médicos de Multiagendamiento sin equivalente previo en esta grilla (ver
  // PROFESIONAL_A_GRILLA en citasDeProgramaciones.js).
  { id: 'd11', codigo: '1020456781', nombre: 'Dra. Laura Pineda', especialidadId: 'medgen', consultorio: 'Consultorio 104', citasDisponibles: 10 },
  { id: 'd12', codigo: '80123457', nombre: 'Dr. Sergio Ortiz', especialidadId: 'medgen', consultorio: 'Consultorio 105', citasDisponibles: 7 },
  { id: 'd13', codigo: '79881234', nombre: 'Dr. Mateo Vargas', especialidadId: 'cardiologia', consultorio: 'Consultorio 601', citasDisponibles: 6 },
```

3. Después de `isSameDate`:

```js
// Fecha LOCAL 'YYYY-MM-DD' de un Date de la grilla (no toISOString, que es UTC
// y puede caer en el día anterior/siguiente según la zona horaria).
export function isoDeFecha(date) {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}

// Inversa de isoDeFecha: medianoche local del día 'YYYY-MM-DD'.
export function fechaDeISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}
```

- [ ] **Step 4: Implement el adaptador**

Crear `src/hooks/ProgramarCita/citasDeProgramaciones.js`:

```js
// @ts-check
// Adaptador entre Multiagendamiento y la grilla de Programar cita (spec
// 2026-12-15-multiagendamiento-agenda-choques §3.1). Cada módulo conserva su
// catálogo de profesionales; este es el ÚNICO lugar donde se cruzan sus ids.
// Lógica pura: no usa Date ni React. Con backend real desaparece (la API
// devolverá citas con fecha e ids únicos).
import { DOCTORS } from './agendaMockData.js';
import { aMinutos } from '../Multiagendamiento/fechasISO.js';

/** @typedef {{ programaciones: Record<string, any>, citas: Record<string, any> }} Instantanea */

/** id de profesional de Multiagendamiento → id de DOCTORS. */
export const PROFESIONAL_A_GRILLA = Object.freeze(/** @type {Record<string, string>} */ ({
  'med-ana': 'd1',
  'med-julian': 'd2',
  'med-andres': 'd6',
  'med-laura': 'd11',
  'med-sergio': 'd12',
  'med-mateo': 'd13',
}));

/** Finalidad de la programación → clave de TIPO_LABEL (solo primera/control/urgencia). */
/** @type {Record<string, string>} */
const FINALIDAD_A_TIPO = { 'Primera vez': 'primera', Urgencia: 'urgencia' };

/** 'YYYY-MM-DD' → 'D/M/AAAA' (formato de fechaSolicitud en APPOINTMENTS). */
function fechaSolicitud(/** @type {string} */ iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d}/${m}/${y}`;
}

/**
 * Citas del store que caen en la semana visible, con la forma de APPOINTMENTS.
 * @param {Instantanea} inst
 * @param {string[]} dias Lunes a viernes visibles, 'YYYY-MM-DD' (índice = `day`)
 */
export function citasParaGrilla(inst, dias) {
  /** @type {any[]} */
  const salida = [];
  for (const c of Object.values(inst.citas)) {
    const day = dias.indexOf(c.fecha);
    const doctorId = PROFESIONAL_A_GRILLA[c.profesionalId];
    if (day < 0 || !doctorId) continue;
    const prog = inst.programaciones[c.programacionId];
    /** @type {string[]} */
    const ids = prog?.citaIds ?? [];
    salida.push({
      id: c.id,
      doctorId,
      day,
      start: c.hora,
      duration: 1,
      duracionMin: aMinutos(c.horaFin) - aMinutos(c.hora),
      patient: c.pacienteNombre,
      doc: prog?.paciente?.documento ?? '—',
      eps: '—',
      tipo: FINALIDAD_A_TIPO[prog?.informacion?.finalidad] ?? 'control',
      estado: 'agendada',
      motivo: c.servicioNombre,
      servicio: c.servicioNombre,
      telefonoAviso: prog?.informacion?.telefono || '—',
      fechaSolicitud: prog?.creadoEn ? fechaSolicitud(prog.creadoEn) : '—',
      consecutivo: c.id,
      programacionId: c.programacionId,
      ordenEnProgramacion: { n: ids.indexOf(c.id) + 1, total: ids.length },
    });
  }
  return salida;
}

/**
 * Destino de "Ver en agenda": la primera cita de la programación que se puede
 * pintar en la grilla.
 * @param {Instantanea} inst @param {string} programacionId
 * @returns {{ fecha: string, doctorId: string, especialidadId: string } | null}
 */
export function primeraCitaParaAgenda(inst, programacionId) {
  /** @type {string[]} */
  const ids = inst.programaciones[programacionId]?.citaIds ?? [];
  for (const cid of ids) {
    const c = inst.citas[cid];
    const doctorId = c && PROFESIONAL_A_GRILLA[c.profesionalId];
    const doctor = doctorId ? DOCTORS.find((d) => d.id === doctorId) : null;
    if (c && doctorId && doctor) return { fecha: c.fecha, doctorId, especialidadId: doctor.especialidadId };
  }
  return null;
}
```

- [ ] **Step 5: Run tests, types and lint**

Run: `npm test` → Expected: PASS.
Run: comando de tipos completo de "Global Constraints" → Expected: sin errores. (Si `tsc` se queja de los tipos inferidos de `agendaMockData.js`, que no lleva `@ts-check`, anotar el valor importado con un cast JSDoc `/** @type {any[]} */ (DOCTORS)` en vez de tocar `agendaMockData.js`.)
Run: `npx eslint src/hooks/ProgramarCita` → Expected: sin errores.

- [ ] **Step 6: Commit**

```bash
git add src/hooks/ProgramarCita
git commit -m "feat(multiagendamiento): adaptador de citas de programaciones a la grilla de Programar cita

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Citas de programaciones en la grilla

**Files:**
- Create: `src/hooks/ProgramarCita/useCitasProgramadas.js`
- Modify: `src/Components/ProgramarCita/ProgramarCita.jsx`, `src/Components/ProgramarCita/ScheduleGrid/ScheduleGrid.{jsx,css}`, `src/Components/ProgramarCita/ScheduleList/ScheduleList.{jsx,css}`

**Interfaces:**
- Consumes: `store.suscribir`/`store.instantanea` (Task 1); `citasParaGrilla`, `isoDeFecha` (Task 3).
- Produces: `useCitasProgramadas(): Instantanea`; en `ProgramarCita`, la variable `instantanea` (usada en Tasks 5 y 6) y `todasLasCitas`.

- [ ] **Step 1: Crear el hook**

`src/hooks/ProgramarCita/useCitasProgramadas.js`:

```js
'use client';

import { useSyncExternalStore } from 'react';
import { store } from '@/hooks/Multiagendamiento/programacionesStore';

// En el servidor no hay sessionStorage: snapshot vacío y estable.
const VACIO = Object.freeze({ secuencia: 0, programaciones: {}, citas: {}, claves: {} });

// Contenido del store de Multiagendamiento; re-renderiza al crear o borrar
// programaciones (y tras F5, porque el store se carga de sessionStorage).
export function useCitasProgramadas() {
  return useSyncExternalStore(store.suscribir, store.instantanea, () => VACIO);
}
```

- [ ] **Step 2: Mezclar las citas en `ProgramarCita.jsx`**

1. Imports: agregar `isoDeFecha` al import de `@/hooks/ProgramarCita/agendaMockData`, y:

```js
import { useCitasProgramadas } from '@/hooks/ProgramarCita/useCitasProgramadas';
import { citasParaGrilla } from '@/hooks/ProgramarCita/citasDeProgramaciones';
```

2. Debajo de `const [appointmentsList, setAppointmentsList] = useState(APPOINTMENTS);`:

```js
  // Citas creadas por Multiagendamiento (store en sessionStorage). No entran a
  // appointmentsList: se traducen en cada render para la semana visible (ver
  // citasParaGrilla) y se suman solo para pintar.
  const instantanea = useCitasProgramadas();
```

3. Debajo de `const days = weekDays(viewDate);`:

```js
  const citasProgramadas = citasParaGrilla(instantanea, days.map((d) => isoDeFecha(d.date)));
  const todasLasCitas = [...appointmentsList, ...citasProgramadas];
```

4. En el bloque que arma `appointments`, reemplazar las 3 apariciones de `appointmentsList.filter(` por `todasLasCitas.filter(`.

- [ ] **Step 3: Ícono en la tarjeta de `ScheduleGrid`**

En `ScheduleGrid.jsx`, importar `import { LuRepeat } from 'react-icons/lu';` y cambiar el `<button>` de la tarjeta:

```jsx
            <button
              type="button"
              key={a.id}
              className={`pc-appt-card ${a.estado.replace('_', '-')}`}
              style={{ gridColumn: colIdx + 2, gridRow: startIdx + 2 }}
              title={`${a.patient}\n${STATE_LABEL[a.estado]} · ${TIPO_LABEL[a.tipo]}\n${a.motivo}${a.programacionId ? `\nProgramación ${a.programacionId}` : ''}`}
              aria-label={a.programacionId ? `${a.start} ${a.patient}, parte de la programación ${a.programacionId}` : undefined}
              onClick={() => onSelectAppointment(a)}
            >
              <span className="pc-appt-time">{a.start}</span>
              {a.programacionId && <LuRepeat className="icon pc-appt-prog" aria-hidden="true" />}
              <span className="pc-appt-patient">{a.patient}</span>
            </button>
```

En `ScheduleGrid.css`, después de `.pc-appt-time{…}`:

```css
/* Cita creada por una programación de Multiagendamiento. */
.pc-appt-card .pc-appt-prog{width:12px;height:12px;color:var(--ink-500);}
```

- [ ] **Step 4: Ícono en `ScheduleList`**

En `ScheduleList.jsx`, agregar `LuRepeat` al import de `react-icons/lu` y cambiar el span de hora:

```jsx
                      <span className="pc-list-item-time">
                        <LuClock className="icon" aria-hidden="true" />{a.start}
                        {a.programacionId && <LuRepeat className="icon pc-list-item-prog" aria-label={`Programación ${a.programacionId}`} />}
                      </span>
```

En `ScheduleList.css`, después de `.pc-list-item-time .icon{…}`:

```css
.pc-list-item-time .pc-list-item-prog{width:12px;height:12px;color:var(--ink-500);}
```

- [ ] **Step 5: Lint y prueba manual rápida**

Run: `npx eslint src/Components/ProgramarCita src/hooks/ProgramarCita` → Expected: sin errores.
Run: `npm test` → Expected: PASS.

Con el dev server (`npm run dev`), en `/programar-cita`: Agendar cita ▾ → Multiagendamiento → elegir paciente → "Escenario de demo" → "Profesional fijo · horario común" → avanzar hasta "Confirmar y crear citas" → cerrar. Elegir Medicina Interna → Dra. Ana Ruiz: en la semana actual (14–18 dic 2026) aparecen las tarjetas de martes y jueves 08:00 con el ícono de repetición. F5 → siguen ahí.

- [ ] **Step 6: Commit**

```bash
git add src/hooks/ProgramarCita/useCitasProgramadas.js src/Components/ProgramarCita
git commit -m "feat(multiagendamiento): las citas de una programación se ven en la agenda de Programar cita

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Detalle de la cita — duración real, enlace a la programación y Confirmar

**Files:**
- Modify: `src/Components/ProgramarCita/DetalleCitaModal/DetalleCitaModal.{jsx,css}`, `src/Components/ProgramarCita/ProgramarCita.jsx`

**Interfaces:**
- Consumes: `instantanea`, `citasProgramadas`, `consultarProgramacion(id)` en `ProgramarCita.jsx` (Task 4 y código existente); campos `duracionMin`, `programacionId`, `ordenEnProgramacion` (Task 3).
- Produces: prop nueva `onVerProgramacion(id: string)` en `DetalleCitaModal`.

- [ ] **Step 1: `DetalleCitaModal.jsx`**

1. Pasar la prop por el wrapper:

```jsx
export default function DetalleCitaModal({ appointment, onClose, onConfirmar, onVerProgramacion }) {
  if (!appointment) return null;
  // (comentario existente sin cambios)
  return <DetalleCitaModalContent key={appointment.id} appointment={appointment} onClose={onClose} onConfirmar={onConfirmar} onVerProgramacion={onVerProgramacion} />;
}

function DetalleCitaModalContent({ appointment, onClose, onConfirmar, onVerProgramacion }) {
```

2. Campo Horario (duración real si viene de una programación):

```jsx
                  <div className="pc-detail-field"><span className="k">Horario</span><span className="v">{appointment.start} · {appointment.duracionMin ?? appointment.duration * (doctor?.slotMinutes || SLOT_MINUTES)} min</span></div>
```

3. Después del campo Servicio (`pc-detail-field full`), dentro del mismo `pc-detail-grid`:

```jsx
                  {appointment.programacionId && (
                    <div className="pc-detail-field full">
                      <span className="k">Programación</span>
                      <span className="v">
                        <button type="button" className="pc-detail-link" onClick={() => onVerProgramacion?.(appointment.programacionId)}>
                          {appointment.programacionId}
                          {appointment.ordenEnProgramacion && ` · cita ${appointment.ordenEnProgramacion.n} de ${appointment.ordenEnProgramacion.total}`}
                        </button>
                      </span>
                    </div>
                  )}
```

- [ ] **Step 2: `DetalleCitaModal.css`** (al final)

```css
/* Enlace a la programación de Multiagendamiento de la que salió la cita. */
.pc-detail-link{background:none;border:0;padding:0;font:inherit;color:var(--primary-dark);text-decoration:underline;text-underline-offset:2px;cursor:pointer;border-radius:4px;}
.pc-detail-link:hover{color:var(--primary);}
.pc-detail-link:focus-visible{outline:2px solid var(--primary);outline-offset:2px;}
```

- [ ] **Step 3: `ProgramarCita.jsx` — Confirmar y enlace**

1. Debajo de `const instantanea = useCitasProgramadas();`:

```js
  // Confirmar sobre una cita de programación solo cambia la grilla: el store
  // no se toca, así Consultar programación la sigue mostrando "Programada"
  // (límite conocido del prototipo, ver AGENTS.md "Multiagendamiento").
  const [estadosLocales, setEstadosLocales] = useState({});
```

2. Reemplazar `handleConfirmarCita`:

```js
  function handleConfirmarCita(id) {
    if (instantanea.citas[id]) {
      setEstadosLocales((prev) => ({ ...prev, [id]: 'confirmada' }));
      return;
    }
    setAppointmentsList((prev) => prev.map((a) => (a.id === id ? { ...a, estado: 'confirmada' } : a)));
  }
```

3. Cambiar la línea de `citasProgramadas` (Task 4) para aplicar los estados locales:

```js
  const citasProgramadas = citasParaGrilla(instantanea, days.map((d) => isoDeFecha(d.date)))
    .map((a) => (estadosLocales[a.id] ? { ...a, estado: estadosLocales[a.id] } : a));
```

4. En el render, `DetalleCitaModal`:

```jsx
      <DetalleCitaModal
        appointment={selectedAppointment}
        onClose={() => setSelectedAppointment(null)}
        onConfirmar={handleConfirmarCita}
        onVerProgramacion={(id) => { setSelectedAppointment(null); consultarProgramacion(id); }}
      />
```

- [ ] **Step 4: Lint y prueba manual**

Run: `npx eslint src/Components/ProgramarCita` → Expected: sin errores.
En el navegador (con una programación fija-comun creada): clic en una tarjeta → Horario "08:00 · 30 min" y campo "Programación PRG-2026-0001 · cita 1 de 8" → clic → se cierra el detalle y abre Consultar programación. Volver, abrir otra tarjeta → Confirmar → la tarjeta pasa a verde (Confirmada).

- [ ] **Step 5: Commit**

```bash
git add src/Components/ProgramarCita
git commit -m "feat(multiagendamiento): detalle de cita con duración real y enlace a su programación

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: "Ver en agenda" y borrar programaciones de la demo

**Files:**
- Modify: `src/Components/Multiagendamiento/PantallaResultado/PantallaResultado.jsx`, `src/Components/Multiagendamiento/ConsultarProgramacion/ConsultarProgramacion.jsx`, `src/Components/Multiagendamiento/MultiagendamientoModal/MultiagendamientoModal.jsx`, `src/Components/Multiagendamiento/DemoPanel/DemoPanel.{jsx,css}`, `src/Components/ProgramarCita/ProgramarCita.jsx`

**Interfaces:**
- Consumes: `primeraCitaParaAgenda`, `fechaDeISO` (Task 3); `instantanea` (Task 4); `borrarProgramaciones` (Task 2).
- Produces: prop `onVerEnAgenda(id: string)` en `PantallaResultado`, `ConsultarProgramacion` y `MultiagendamientoModal`; prop `onBorrarProgramaciones()` en `DemoPanel`.

- [ ] **Step 1: `PantallaResultado.jsx`**

Agregar `LuCalendarDays` al import de `react-icons/lu`, `onVerEnAgenda` a las props, y reemplazar `acciones` del caso éxito/parcial:

```jsx
      acciones={[
        { label: 'Ver en agenda', icon: LuCalendarDays, onClick: () => onVerEnAgenda?.(p?.id) },
        { label: 'Consultar programación', variant: 'outline', onClick: () => onConsultar?.(p?.id) },
        { label: 'Nueva programación', variant: 'outline', onClick: onNueva },
      ]}
```

- [ ] **Step 2: `ConsultarProgramacion.jsx`**

Agregar `LuCalendarDays` al import de `react-icons/lu` (`import { LuCalendarDays, LuCalendarSearch } from 'react-icons/lu';`), `onVerEnAgenda` a las props (`{ id, onCerrar, onNueva, onVerEnAgenda }`), y en el pie:

```jsx
        <div className="pc-modal-footer">
          {prog?.creadas > 0 && (
            <Button variant="outline" icon={LuCalendarDays} onClick={() => onVerEnAgenda?.(id)}>Ver en agenda</Button>
          )}
          <Button variant="outline" onClick={onNueva}>Nueva programación</Button>
          <Button onClick={onCerrar}>Cerrar</Button>
        </div>
```

- [ ] **Step 3: `DemoPanel.jsx` y `.css`**

Agregar `LuTrash2` al import de `react-icons/lu`, `onBorrarProgramaciones` a las props, y al final del panel (después de `</ul>` de los interruptores, dentro de `.mag-demo-panel`):

```jsx
          <h4 className="mag-section-title">Datos de la demo</h4>
          <Button variant="danger-outline" size="sm" icon={LuTrash2} className="mag-demo-borrar" onClick={onBorrarProgramaciones}>
            Borrar programaciones creadas
          </Button>
```

En `DemoPanel.css` (al final):

```css
.mag-demo-borrar{align-self:flex-start;}
```

(Si `.mag-demo-panel` no es `display:flex; flex-direction:column`, la regla no hace nada y se puede omitir: revisar `DemoPanel.css` antes.)

- [ ] **Step 4: `MultiagendamientoModal.jsx`**

1. Importar `borrarProgramaciones` desde `@/hooks/Multiagendamiento/multiagendamientoService` (sumarlo al import existente de ese módulo, que ya trae `hoyISO`).
2. Props: `export default function MultiagendamientoModal({ paciente, onCerrar, onConsultar, onVerEnAgenda }) {`
3. En `<PantallaResultado …>` agregar `onVerEnAgenda={onVerEnAgenda}`.
4. En `<DemoPanel …>` agregar:

```jsx
          onBorrarProgramaciones={() => {
            borrarProgramaciones();
            window.ncToast?.('Programaciones de demo borradas.');
          }}
```

- [ ] **Step 5: `ProgramarCita.jsx` — `verEnAgenda`**

1. Agregar `fechaDeISO` al import de `agendaMockData` y `primeraCitaParaAgenda` al de `citasDeProgramaciones`.
2. Después de `const [viewDate, setViewDate] = useState(() => new Date());`:

```js
  // "Ver en agenda" (resultado de Multiagendamiento y Consultar programación):
  // cierra el modal y lleva la grilla a la semana y al médico de la primera
  // cita de la programación.
  function verEnAgenda(id) {
    const destino = primeraCitaParaAgenda(instantanea, id);
    setMultiPaciente(null);
    if (idProgramacion) cerrarConsulta();
    if (!destino) {
      window.ncToast?.('Las citas de esta programación no se pueden mostrar en la agenda.');
      return;
    }
    setVista('medico');
    setRango('semana');
    setEspecialidadId(destino.especialidadId);
    setDoctorId(destino.doctorId);
    setViewDate(fechaDeISO(destino.fecha));
    window.ncToast?.(`Mostrando la primera cita de ${id}.`);
  }
```

3. En el render:

```jsx
        <MultiagendamientoModal
          key={multiPaciente.id}
          paciente={multiPaciente}
          onCerrar={() => setMultiPaciente(null)}
          onConsultar={consultarProgramacion}
          onVerEnAgenda={verEnAgenda}
        />
```

```jsx
        <ConsultarProgramacion
          key={idProgramacion}
          id={idProgramacion}
          onCerrar={cerrarConsulta}
          onNueva={() => { cerrarConsulta(); abrirMultiagendamiento(); }}
          onVerEnAgenda={verEnAgenda}
        />
```

- [ ] **Step 6: Lint y prueba manual**

Run: `npx eslint src/Components` → Expected: sin errores.
En el navegador, desde una agenda vacía (sin especialidad elegida): crear fija-comun → "Ver en agenda" → el modal se cierra, la grilla muestra Por médico · Semana 14–18 dic con Dra. Ana Ruiz y las tarjetas; toast "Mostrando la primera cita de PRG-2026-0001.". Abrir Multiagendamiento de nuevo → "Escenario de demo" → "Borrar programaciones creadas" → cerrar el wizard → la grilla ya no muestra las tarjetas.

- [ ] **Step 7: Commit**

```bash
git add src/Components
git commit -m "feat(multiagendamiento): Ver en agenda y borrar programaciones desde el panel de demo

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Verificación de punta a punta y documentación

**Files:**
- Create (temporal, fuera del repo): script de Playwright en el scratchpad de la sesión
- Modify: `AGENTS.md` (sección "Multiagendamiento"), `docs/superpowers/specs/2026-12-10-multiagendamiento-design.md`

**Interfaces:**
- Consumes: todo lo anterior.

- [ ] **Step 1: Verificación estática completa**

Run: `npm test` → Expected: PASS (todos).
Run: comando de tipos de "Global Constraints" → Expected: sin errores.
Run: `npx eslint src` → Expected: sin errores.

- [ ] **Step 2: Recorrido en Playwright headless**

Con `npm run dev` corriendo en background. Si `playwright` no está instalado: `npm i --no-save playwright` (los navegadores ya están en `%LOCALAPPDATA%\ms-playwright`). Escribir el script en el scratchpad de la sesión (no en el repo) y correrlo con `node <ruta-del-script>` desde la raíz del repo. Debe:

1. Abrir `http://localhost:3000/programar-cita`, esperar la página sin errores en consola (`page.on('pageerror')` debe quedar vacío: el bug del React Compiler con estado nulable solo aparece en el navegador).
2. Abrir el split button "Agendar cita" ▾ → "Multiagendamiento", elegir el primer paciente activo en el buscador.
3. "Escenario de demo" → "Profesional fijo · horario común" → navegar con "Continuar" hasta el resumen → "Confirmar y crear citas" → ver "Programación creada".
4. "Ver en agenda" → comprobar 2 tarjetas `.pc-appt-card` con `.pc-appt-prog` en la semana visible.
5. Clic en la primera → el detalle muestra "30 min" y "PRG-2026-0001 · cita 1 de 8" → clic en el enlace → aparece "Consultar programación".
6. Cerrar → abrir Multiagendamiento otra vez con el mismo paciente → mismo escenario → en Disponibilidad aparece "Ninguna fecha disponible" con motivo "Cita duplicada".
7. "Escenario de demo" → "Borrar programaciones creadas" → cerrar el wizard (confirmar descarte) → la grilla no tiene `.pc-appt-prog`.

Expected: el script termina sin excepciones y sin `pageerror`. Guardar una captura del paso 4 en el scratchpad y revisarla.

- [ ] **Step 3: AGENTS.md**

En la sección "# Multiagendamiento":

1. En "**Límites conocidos**", quitar "las citas creadas aún no aparecen en la grilla de `/programar-cita` (ahora es la misma página: es el siguiente paso natural);" y la oración "Las citas creadas por una programación no ocupan la agenda: no hay chequeo de duplicado ni de profesional ocupado contra el store, así que otra programación puede crear citas solapadas."
2. Agregar antes de "**Límites conocidos**":

```markdown
- **Citas en la agenda**: las citas del store se pintan en la grilla de
  `/programar-cita` (vistas Por médico Día/Semana, Por especialidad y la lista
  de tablet) con un ícono `LuRepeat`. Las traduce
  `@/hooks/ProgramarCita/citasDeProgramaciones.js` (`citasParaGrilla`), el
  **único** lugar que cruza ids entre módulos: `PROFESIONAL_A_GRILLA`
  (`med-ana` → `d1`…). Un profesional nuevo en Multiagendamiento necesita su
  entrada ahí y su médico en `DOCTORS`, o sus citas no se ven. La grilla lee
  el store con `useCitasProgramadas` (`useSyncExternalStore` sobre
  `store.suscribir`/`store.instantanea`). Las fechas de la grilla se pasan con
  `isoDeFecha` (fecha local), nunca con `toISOString` (UTC).
- **Ver en agenda** (resultado y Consultar programación): lleva la grilla a la
  semana y al médico de la primera cita. El detalle de la cita enlaza a su
  programación.
- **Choques**: `multiagendamientoService` suma las citas del store a la agenda
  simulada ("Cita duplicada" si mismo paciente/fecha/servicio, "Profesional
  ocupado" si solapa). `confirmarProgramacion` excluye las citas de la
  programación de su misma clave, para que reintentar siga siendo idempotente.
  El panel de demo tiene "Borrar programaciones creadas" para volver a correr
  los escenarios (repetir uno sin borrar da "Cita duplicada").
```

3. Agregar a "**Límites conocidos**": "Las citas de ejemplo de la grilla (`APPOINTMENTS`) y las de Nueva cita no tienen fecha real (se repiten cada semana) y no cuentan para los choques. Las citas en sábado no se ven en la grilla (lunes a viernes). Confirmar una cita de programación solo cambia la grilla: el store la sigue mostrando "Programada"."

- [ ] **Step 4: Nota en el spec del 10-dic**

En `docs/superpowers/specs/2026-12-10-multiagendamiento-design.md`, justo debajo de la línea `Fecha: 2026-12-10 · Estado: …`:

```markdown

> **Actualización (2026-12-11/15):** la ruta propia de §1/§2 se reemplazó por un
> wizard en modal sobre `/programar-cita` (`MultiagendamientoModal`), y las
> citas creadas ya se ven en la agenda y chocan entre programaciones (ver
> `2026-12-15-multiagendamiento-agenda-choques-design.md`). La referencia
> vigente es AGENTS.md "Multiagendamiento".
```

- [ ] **Step 5: Commit**

```bash
git add AGENTS.md docs/superpowers/specs/2026-12-10-multiagendamiento-design.md
git commit -m "docs(multiagendamiento): citas en la agenda, choques y Ver en agenda

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```
