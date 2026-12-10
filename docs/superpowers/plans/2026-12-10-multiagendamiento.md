# Multiagendamiento Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prototipo navegable y funcional de Multiagendamiento (9 pasos + resultado + consulta) que genera fechas por recurrencia semanal, valida disponibilidad simulada y crea citas independientes asociadas a una programación.

**Architecture:** Módulo React nuevo en la ruta `/programar-cita/multiagendamiento`, separado del wizard imperativo legacy. Toda la regla de negocio es lógica pura (sin React ni `new Date()` en el render) en `src/hooks/Multiagendamiento/`, probada con `node --test`; la UI solo consume un servicio `async` que se puede reemplazar por un backend real.

**Tech Stack:** Next.js (versión con cambios: leer `node_modules/next/dist/docs/` antes de tocar rutas), React con React Compiler, `react-icons/lu`, `node --test`, ESLint, Playwright headless para verificar.

**Spec:** `docs/superpowers/specs/2026-12-10-multiagendamiento-design.md`

## Global Constraints

- Rutas de componente: `src/Components/Multiagendamiento/<Componente>/<Componente>.jsx` + `<Componente>.css`, **una carpeta por componente**, imports vía alias `@/`. Nunca `.jsx`/`.css` sueltos. Los estilos que repiten 2+ componentes van en `Multiagendamiento/shared/shared.css`, importado **una sola vez** desde `page.jsx`.
- Lógica y hooks solo en `src/hooks/Multiagendamiento/` (nunca junto a la ruta). Tests en `src/hooks/Multiagendamiento/__tests__/*.test.mjs` (el script `npm test` recoge `src/hooks/**/*.test.mjs`).
- Tipografía: stack del sistema (`system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Segoe UI Emoji", "Segoe UI Symbol"`), nunca Manrope. `font-size` solo con `var(--fs-*)`; `font-weight` solo con `var(--fw-*)`; todo título en `--fw-semibold`.
- Iconos: solo `react-icons/lu` (`Lu*`); nunca `<svg>` a mano.
- Reutilizar: `@/Components/Button/Button`, `Badge`, `ChipFilter`, `DatePicker`, `FormSelect`, `SearchField`, `ModalHeader`. Nunca `<select>` nativo ni `<input type="date">`. Todo `onChange` de estos componentes recibe el valor directo, no un evento.
- Fecha con hora se muestra `DD.MES.AAAA - HH:mm` (ej. `21.AGO.2026 - 07:00`). Fecha sola: `DD.MES.AAAA`.
- La feature declara en su propio `:root` los tokens que consumen `ModalHeader`/`Badge`/`ChipFilter`/`Tabs`: `--gray-bg --border --primary --primary-50 --primary-100 --primary-dark --amber --amber-bg --amber-fg --red --red-bg --green --green-bg --ink-400 --ink-500 --ink-700 --ink-900 --surface --surface-modal --bg --status-info-bg --status-info-fg --interactive-selected-*`.
- Override del `.content` global: usar selector compuesto `.content.mag-content` (nunca `.content` solo).
- Los handlers de React deben usar optional chaining sobre estado nulable (bug React Compiler con deps nulas).
- Rutas de día: índice `0 = lunes … 6 = domingo` en toda la lógica. Fechas siempre `'YYYY-MM-DD'`; horas `'HH:mm'`.
- "Hoy" del prototipo es fijo: `HOY_DEMO = '2026-12-10'` (escenarios reproducibles).
- Commits: terminar el mensaje con `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` (segundo `-m`).
- Todo el texto de UI en español.

## File Structure

```
src/app/programar-cita/multiagendamiento/page.jsx
src/hooks/Multiagendamiento/
  fechasISO.js            utilidades de fecha/hora puras
  recurrencia.js          generación de fechas candidatas
  mockMultiagendamiento.js datos simulados + escenarios
  disponibilidad.js       validación determinista + asignación automática
  formato.js              textos (moneda, recurrencia, horarios)
  validaciones.js         validar recurrencia/paciente/servicio/permisos, puedeContinuar, invalidaciones
  borradorReducer.js      borradorInicial, borradorReducer, borradorDeEscenario
  pasos.js                PASOS y BLOQUES
  programacionesStore.js  store inmutable idempotente + sessionStorage
  multiagendamientoService.js  única puerta de la UI (async)
  useCargaAsync.js        carga async con clave
  useMultiagendamiento.js hook del asistente
  __tests__/*.test.mjs
src/Components/Multiagendamiento/
  Multiagendamiento/      shell de ruta (Sidebar, Topbar, switch asistente/consulta)
  Asistente/              orquesta pasos, resultado y demo
  WizardShell/  BuscarPacienteModal/  EstadoExcepcion/  DemoPanel/
  PasoRegimen/ PasoEspecialidad/ PasoMedico/ ModalidadAsignacion/ PasoContratacion/ PasoServicios/
  PasoRecurrencia/ SelectorFrecuencia/ SelectorDias/ SelectorHorarios/ ResumenRecurrencia/
  PasoDisponibilidad/ IndicadoresDisponibilidad/ TablaDisponibilidad/
  PasoInformacion/ PasoResumen/ ResumenProgramacion/ PantallaResultado/ ConsultarProgramacion/
  shared/shared.css
```

---

# FASE 1 — Lógica pura (con tests)

### Task 1: Utilidades de fecha y motor de recurrencia

**Files:**
- Create: `src/hooks/Multiagendamiento/fechasISO.js`
- Create: `src/hooks/Multiagendamiento/recurrencia.js`
- Test: `src/hooks/Multiagendamiento/__tests__/fechasISO.test.mjs`
- Test: `src/hooks/Multiagendamiento/__tests__/recurrencia.test.mjs`

**Interfaces:**
- Produces (`fechasISO.js`): `DIAS_NOMBRE: string[7]`, `DIAS_CORTO: string[7]`, `parseISO(iso): Date(UTC)`, `aISO(date): string`, `sumarDias(iso, n): string`, `diffDias(a, b): number`, `diaSemanaIdx(iso): 0..6 (0=lunes)`, `lunesDe(iso): string`, `esISOValida(s): boolean`, `aMinutos(hhmm): number`, `sumarMinutos(hhmm, n): string`, `fechaLabel(iso): 'DD.MES.AAAA'`, `fechaHoraLabel(iso, hhmm): 'DD.MES.AAAA - HH:mm'`.
- Produces (`recurrencia.js`): `TOPE_CITAS = 200`, `TOPE_DIAS = 730`, `recurrenciaVacia(hoy, duracionMin?) → Recurrencia`, `horaDelDia(horario, diaIdx): string`, `generarFechas(cfg): FechaCandidata[]`, `contarFechas(cfg): number`. Tipos: `Recurrencia = { inicio, intervaloSemanas, dias: number[], horario: {modo:'comun',hora} | {modo:'por-dia',horas: Record<number,string>}, fin: {tipo:'fecha',hasta} | {tipo:'cantidad',n}, duracionMin }`; `FechaCandidata = { fecha, diaIdx, hora, horaFin }`.

- [ ] **Step 1: Escribir los tests de fechasISO**

`src/hooks/Multiagendamiento/__tests__/fechasISO.test.mjs`:
```js
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aMinutos, diaSemanaIdx, diffDias, esISOValida, fechaHoraLabel, fechaLabel,
  lunesDe, sumarDias, sumarMinutos,
} from '../fechasISO.js';

test('sumarDias cruza meses y años', () => {
  assert.equal(sumarDias('2026-12-30', 3), '2027-01-02');
  assert.equal(sumarDias('2027-03-01', -1), '2027-02-28');
});

test('diffDias cuenta días entre dos fechas', () => {
  assert.equal(diffDias('2026-12-15', '2027-03-15'), 90);
});

test('diaSemanaIdx: 0 = lunes … 6 = domingo', () => {
  assert.equal(diaSemanaIdx('2026-12-14'), 0); // lunes
  assert.equal(diaSemanaIdx('2026-12-15'), 1); // martes
  assert.equal(diaSemanaIdx('2026-12-20'), 6); // domingo
});

test('lunesDe devuelve el lunes de la semana', () => {
  assert.equal(lunesDe('2026-12-17'), '2026-12-14');
  assert.equal(lunesDe('2026-12-14'), '2026-12-14');
  assert.equal(lunesDe('2026-12-20'), '2026-12-14');
});

test('esISOValida rechaza fechas imposibles y formatos raros', () => {
  assert.equal(esISOValida('2026-12-15'), true);
  assert.equal(esISOValida('2026-02-30'), false);
  assert.equal(esISOValida('15/12/2026'), false);
  assert.equal(esISOValida(''), false);
});

test('aMinutos y sumarMinutos', () => {
  assert.equal(aMinutos('07:30'), 450);
  assert.equal(sumarMinutos('07:00', 30), '07:30');
  assert.equal(sumarMinutos('11:45', 30), '12:15');
});

test('etiquetas de fecha y fecha+hora', () => {
  assert.equal(fechaLabel('2026-12-15'), '15.DIC.2026');
  assert.equal(fechaHoraLabel('2026-08-21', '07:00'), '21.AGO.2026 - 07:00');
});
```

- [ ] **Step 2: Ejecutar y verificar que falla**

Run: `node --test src/hooks/Multiagendamiento/__tests__/fechasISO.test.mjs`
Expected: FAIL (`Cannot find module '../fechasISO.js'`).

- [ ] **Step 3: Implementar `fechasISO.js`**

```js
// @ts-check
// Utilidades puras de fecha/hora del módulo Multiagendamiento. Todo en UTC
// para que el resultado no dependa de la zona horaria del navegador. Las
// fechas son 'YYYY-MM-DD' y las horas 'HH:mm'. Día de semana: 0 = lunes.

export const DIAS_NOMBRE = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
export const DIAS_CORTO = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

/** @param {string} iso */
export function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** @param {Date} date */
export function aISO(date) {
  return date.toISOString().slice(0, 10);
}

/** @param {string} iso @param {number} n */
export function sumarDias(iso, n) {
  const d = parseISO(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return aISO(d);
}

/** Días desde `a` hasta `b` (positivo si b es posterior). */
export function diffDias(/** @type {string} */ a, /** @type {string} */ b) {
  return Math.round((parseISO(b).getTime() - parseISO(a).getTime()) / 86400000);
}

/** 0 = lunes … 6 = domingo. */
export function diaSemanaIdx(/** @type {string} */ iso) {
  return (parseISO(iso).getUTCDay() + 6) % 7;
}

export function lunesDe(/** @type {string} */ iso) {
  return sumarDias(iso, -diaSemanaIdx(iso));
}

export function esISOValida(/** @type {unknown} */ s) {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && aISO(parseISO(s)) === s;
}

export function aMinutos(/** @type {string} */ hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function sumarMinutos(/** @type {string} */ hhmm, /** @type {number} */ n) {
  const total = aMinutos(hhmm) + n;
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** 'DD.MES.AAAA' (ej. 15.DIC.2026). */
export function fechaLabel(/** @type {string} */ iso) {
  const [y, m, d] = iso.split('-');
  return `${d}.${MESES[Number(m) - 1]}.${y}`;
}

/** 'DD.MES.AAAA - HH:mm' (formato del proyecto para fecha con hora). */
export function fechaHoraLabel(/** @type {string} */ iso, /** @type {string} */ hhmm) {
  return `${fechaLabel(iso)} - ${hhmm}`;
}
```

- [ ] **Step 4: Ejecutar y verificar que pasa**

Run: `node --test src/hooks/Multiagendamiento/__tests__/fechasISO.test.mjs`
Expected: PASS (7 tests).

- [ ] **Step 5: Escribir los tests de recurrencia**

`src/hooks/Multiagendamiento/__tests__/recurrencia.test.mjs`:
```js
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  contarFechas, generarFechas, recurrenciaVacia, TOPE_CITAS,
} from '../recurrencia.js';

const base = {
  inicio: '2026-12-15',
  intervaloSemanas: 1,
  dias: [1, 3], // martes y jueves
  horario: { modo: 'comun', hora: '07:00' },
  fin: { tipo: 'fecha', hasta: '2027-03-15' },
  duracionMin: 30,
};

test('caso de referencia: martes y jueves del 15/12/2026 al 15/03/2027', () => {
  const f = generarFechas(base);
  assert.equal(f.length, 26);
  assert.equal(f[0].fecha, '2026-12-15');
  assert.equal(f.at(-1).fecha, '2027-03-11');
  assert.deepEqual(f[0], { fecha: '2026-12-15', diaIdx: 1, hora: '07:00', horaFin: '07:30' });
  const ordenadas = [...f].sort((a, b) => a.fecha.localeCompare(b.fecha));
  assert.deepEqual(f, ordenadas);
  assert.ok(f.every((x) => x.diaIdx === 1 || x.diaIdx === 3));
});

test('la fecha final es inclusiva', () => {
  const f = generarFechas({ ...base, fin: { tipo: 'fecha', hasta: '2026-12-17' } });
  assert.deepEqual(f.map((x) => x.fecha), ['2026-12-15', '2026-12-17']);
});

test('por cantidad genera exactamente N fechas', () => {
  const f = generarFechas({ ...base, fin: { tipo: 'cantidad', n: 5 } });
  assert.deepEqual(f.map((x) => x.fecha), [
    '2026-12-15', '2026-12-17', '2026-12-22', '2026-12-24', '2026-12-29',
  ]);
});

test('por cantidad no cuenta fechas anteriores al inicio', () => {
  const f = generarFechas({ ...base, inicio: '2026-12-17', fin: { tipo: 'cantidad', n: 2 } });
  assert.deepEqual(f.map((x) => x.fecha), ['2026-12-17', '2026-12-22']);
});

test('intervalo de 2 semanas salta semanas alternas', () => {
  const f = generarFechas({ ...base, intervaloSemanas: 2, fin: { tipo: 'cantidad', n: 4 } });
  assert.deepEqual(f.map((x) => x.fecha), ['2026-12-15', '2026-12-17', '2026-12-29', '2026-12-31']);
});

test('horario por día asigna una hora distinta a cada día', () => {
  const f = generarFechas({
    ...base,
    horario: { modo: 'por-dia', horas: { 1: '07:00', 3: '14:00' } },
    fin: { tipo: 'cantidad', n: 3 },
  });
  assert.deepEqual(f.map((x) => [x.fecha, x.hora, x.horaFin]), [
    ['2026-12-15', '07:00', '07:30'],
    ['2026-12-17', '14:00', '14:30'],
    ['2026-12-22', '07:00', '07:30'],
  ]);
});

test('la duración del servicio define la hora de fin', () => {
  const [c] = generarFechas({ ...base, duracionMin: 45, fin: { tipo: 'cantidad', n: 1 } });
  assert.equal(c.horaFin, '07:45');
});

test('configuración incompleta devuelve lista vacía', () => {
  assert.deepEqual(generarFechas({ ...base, dias: [] }), []);
  assert.deepEqual(generarFechas({ ...base, intervaloSemanas: 0 }), []);
  assert.deepEqual(generarFechas({ ...base, fin: { tipo: 'fecha', hasta: '' } }), []);
  assert.deepEqual(generarFechas({ ...base, fin: { tipo: 'cantidad', n: 0 } }), []);
  assert.deepEqual(generarFechas({ ...base, horario: { modo: 'comun', hora: '' } }), []);
});

test('contarFechas coincide con generarFechas', () => {
  assert.equal(contarFechas(base), 26);
});

test('un periodo enorme se corta por el tope de seguridad', () => {
  const f = generarFechas({
    ...base,
    dias: [0, 1, 2, 3, 4, 5, 6],
    fin: { tipo: 'fecha', hasta: '2030-01-01' },
  });
  assert.equal(f.length, TOPE_CITAS + 1);
});

test('recurrenciaVacia parte sin días ni hora', () => {
  const r = recurrenciaVacia('2026-12-10');
  assert.equal(r.inicio, '2026-12-10');
  assert.deepEqual(r.dias, []);
  assert.equal(r.intervaloSemanas, 1);
  assert.equal(r.duracionMin, 30);
});
```

- [ ] **Step 6: Ejecutar y verificar que falla**

Run: `node --test src/hooks/Multiagendamiento/__tests__/recurrencia.test.mjs`
Expected: FAIL (`Cannot find module '../recurrencia.js'`).

- [ ] **Step 7: Implementar `recurrencia.js`**

```js
// @ts-check
import {
  diaSemanaIdx, diffDias, lunesDe, sumarDias, sumarMinutos,
} from './fechasISO.js';

/** Máximo de citas por programación (validación) + 1 de margen para detectar el exceso. */
export const TOPE_CITAS = 200;
/** Máximo de días que abarca una programación (2 años). */
export const TOPE_DIAS = 730;

/** @typedef {{ modo: 'comun', hora: string } | { modo: 'por-dia', horas: Record<number, string> }} HorarioCfg */
/** @typedef {{ tipo: 'fecha', hasta: string } | { tipo: 'cantidad', n: number }} FinCfg */
/** @typedef {{ inicio: string, intervaloSemanas: number, dias: number[], horario: HorarioCfg, fin: FinCfg, duracionMin: number }} Recurrencia */
/** @typedef {{ fecha: string, diaIdx: number, hora: string, horaFin: string }} FechaCandidata */

/** @param {string} hoy @param {number} [duracionMin] @returns {Recurrencia} */
export function recurrenciaVacia(hoy, duracionMin = 30) {
  return {
    inicio: hoy,
    intervaloSemanas: 1,
    dias: [],
    horario: { modo: 'comun', hora: '' },
    fin: { tipo: 'fecha', hasta: '' },
    duracionMin,
  };
}

/** Hora configurada para un día de la semana ('' si no tiene). */
export function horaDelDia(/** @type {HorarioCfg} */ horario, /** @type {number} */ diaIdx) {
  if (horario.modo === 'comun') return horario.hora || '';
  return horario.horas?.[diaIdx] || '';
}

/**
 * Genera, ordenadas cronológicamente, las fechas candidatas de una
 * recurrencia semanal. Las semanas se cuentan (lunes a domingo) desde la
 * semana de la fecha inicial: con intervalo 2 solo valen las semanas 0, 2, 4…
 * Por cantidad se continúa hasta tener exactamente N; nunca se cuentan fechas
 * anteriores al inicio. Se corta en `TOPE_CITAS + 1` y a `TOPE_DIAS` días
 * (la validación usa ese exceso para avisar). Una configuración incompleta
 * devuelve [].
 * @param {Recurrencia} cfg
 * @returns {FechaCandidata[]}
 */
export function generarFechas(cfg) {
  const {
    inicio, intervaloSemanas, dias, horario, fin, duracionMin,
  } = cfg;
  if (!inicio || !(intervaloSemanas >= 1) || dias.length === 0) return [];

  const limiteDias = sumarDias(inicio, TOPE_DIAS);
  let limite = limiteDias;
  let maximo = TOPE_CITAS + 1;
  if (fin.tipo === 'fecha') {
    if (!fin.hasta) return [];
    limite = fin.hasta < limiteDias ? fin.hasta : limiteDias;
  } else {
    if (!(fin.n >= 1)) return [];
    maximo = Math.min(Math.floor(fin.n), maximo);
  }

  const lunesInicial = lunesDe(inicio);
  /** @type {FechaCandidata[]} */
  const salida = [];
  for (let f = inicio; f <= limite && salida.length < maximo; f = sumarDias(f, 1)) {
    const diaIdx = diaSemanaIdx(f);
    if (!dias.includes(diaIdx)) continue;
    const semana = Math.floor(diffDias(lunesInicial, lunesDe(f)) / 7);
    if (semana % intervaloSemanas !== 0) continue;
    const hora = horaDelDia(horario, diaIdx);
    if (!hora) continue;
    salida.push({
      fecha: f, diaIdx, hora, horaFin: sumarMinutos(hora, duracionMin),
    });
  }
  return salida;
}

/** Cantidad de fechas candidatas (0 si la configuración es incompleta). */
export function contarFechas(/** @type {Recurrencia} */ cfg) {
  return generarFechas(cfg).length;
}
```

- [ ] **Step 8: Ejecutar ambos tests**

Run: `node --test src/hooks/Multiagendamiento/__tests__/fechasISO.test.mjs src/hooks/Multiagendamiento/__tests__/recurrencia.test.mjs`
Expected: PASS (todos).

- [ ] **Step 9: Commit**

```bash
git add src/hooks/Multiagendamiento
git commit -m "feat(multiagendamiento): utilidades de fecha y motor de recurrencia semanal" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Datos simulados y escenarios

**Files:**
- Create: `src/hooks/Multiagendamiento/mockMultiagendamiento.js`

**Interfaces:**
- Produces: `HOY_DEMO`, `CONFIG_INSTITUCIONAL_INICIAL = { asignacion:{fija,automatica}, horario:{comun,porDia} }`, `USUARIO_ACTUAL = {id,nombre,rol,permisos:{multiagendamiento}}`, `PACIENTES`, `REGIMENES`, `ESPECIALIDADES`, `PROFESIONALES` (cada uno: `{id,codigo,nombre,especialidadId,activo,recursoId,consultorio,horarioSemanal: Record<number,{inicio,fin}[]>}`), `CONTRATOS`, `SERVICIOS` (`{codigo,nombre,duracionMin,tarifa,contratoIds,multiagendamiento}`), `FINALIDADES`, `AGENDA` (`{diasHabilitados,festivos,restringidas,ausencias,citasOcupadas,recursosOcupados,citasPaciente}`), `ESCENARIOS`.

Este archivo es datos puros; se valida indirectamente en Task 3 (los escenarios fijan los resultados esperados).

- [ ] **Step 1: Crear el archivo de datos**

```js
// @ts-check
// Datos SIMULADOS del prototipo de Multiagendamiento. Viven aparte de la
// lógica: para integrar un backend se reimplementa multiagendamientoService.js
// y este archivo deja de usarse. Todo es determinista y está diseñado para que
// los 5 escenarios de ESCENARIOS den siempre el mismo resultado.

/** Fecha de referencia fija del prototipo (escenarios reproducibles). */
export const HOY_DEMO = '2026-12-10';

/** Qué modalidades habilita la institución (spec §3). */
export const CONFIG_INSTITUCIONAL_INICIAL = {
  asignacion: { fija: true, automatica: true },
  horario: { comun: true, porDia: true },
};

/** Sin identidad real en la sesión: mock del usuario con permisos. */
export const USUARIO_ACTUAL = {
  id: 'usr-01',
  nombre: 'Camilo Grondona',
  rol: 'programacion',
  permisos: { multiagendamiento: true },
};

export const PACIENTES = [
  {
    id: 'pac-001', tipoDoc: 'CC', documento: '463.651.400', nombre: 'Carlos Eduardo Muñoz Sepúlveda',
    sexo: 'Masculino', edad: 58, aseguradora: 'EPS Contributivo', ciudad: 'Bogotá', celular: '310 842 9173', estado: 'activo',
  },
  {
    id: 'pac-002', tipoDoc: 'CC', documento: '52.874.119', nombre: 'María Fernanda Rojas Beltrán',
    sexo: 'Femenino', edad: 41, aseguradora: 'EPS Contributivo', ciudad: 'Bogotá', celular: '315 220 4481', estado: 'activo',
  },
  {
    id: 'pac-003', tipoDoc: 'CC', documento: '79.320.554', nombre: 'Luis Alberto Gómez Prada',
    sexo: 'Masculino', edad: 67, aseguradora: 'Subsidiado', ciudad: 'Soacha', celular: '320 771 0932', estado: 'inactivo',
  },
];

export const SEDE = '01 — Sede Norte';
export const AREA = 'Consulta Externa';

export const REGIMENES = [
  {
    id: 'CONTRIBUTIVO', nombre: 'Contributivo EPS',
    detalle: [['Administradora', 'EPS Contributivo (900.452.246)'], ['Tipo de afiliación', 'Cotizante'], ['Copago', 'Según categoría']],
  },
  {
    id: 'SUBSIDIADO', nombre: 'Subsidiado',
    detalle: [['Administradora', 'EPS Subsidiado (800.140.949)'], ['Tipo de afiliación', 'Beneficiario'], ['Copago', 'No aplica']],
  },
  {
    id: 'PARTICULAR', nombre: 'Particular',
    detalle: [['Administradora', 'Pago directo'], ['Tarifa', 'Institucional']],
  },
  {
    id: 'PREPAGADA', nombre: 'Medicina prepagada',
    detalle: [['Administradora', 'Plan complementario'], ['Copago', 'Según plan']],
  },
];

export const ESPECIALIDADES = [
  { id: 'MI', codigo: '1010', nombre: 'Medicina Interna' },
  { id: 'MG', codigo: '1001', nombre: 'Medicina General' },
  { id: 'CA', codigo: '1020', nombre: 'Cardiología' },
  { id: 'DE', codigo: '1030', nombre: 'Dermatología' }, // sin profesionales: demuestra el estado vacío
];

const bloque = (/** @type {string} */ inicio, /** @type {string} */ fin) => [{ inicio, fin }];
function semana(/** @type {number[]} */ dias, /** @type {string} */ inicio, /** @type {string} */ fin) {
  /** @type {Record<number, {inicio: string, fin: string}[]>} */
  const s = {};
  for (const d of dias) s[d] = bloque(inicio, fin);
  return s;
}

export const PROFESIONALES = [
  {
    id: 'med-ana', codigo: 'MED-0101', nombre: 'Dra. Ana Ruiz', especialidadId: 'MI', activo: true,
    recursoId: 'cons-1', consultorio: 'Consultorio 1', horarioSemanal: semana([0, 1, 2, 3, 4], '07:00', '12:00'),
  },
  {
    id: 'med-julian', codigo: 'MED-0102', nombre: 'Dr. Julián Torres', especialidadId: 'MI', activo: true,
    recursoId: 'cons-2', consultorio: 'Consultorio 2', horarioSemanal: { 1: bloque('07:00', '13:00'), 3: bloque('07:00', '17:00') },
  },
  {
    id: 'med-andres', codigo: 'MED-0103', nombre: 'Dr. Andrés Mejía', especialidadId: 'MI', activo: true,
    recursoId: 'cons-3', consultorio: 'Consultorio 3', horarioSemanal: semana([0, 2, 4], '13:00', '18:00'),
  },
  {
    id: 'med-laura', codigo: 'MED-0201', nombre: 'Dra. Laura Pineda', especialidadId: 'MG', activo: true,
    recursoId: 'cons-4', consultorio: 'Consultorio 4', horarioSemanal: semana([0, 1, 2, 3, 4], '07:00', '12:00'),
  },
  {
    id: 'med-sergio', codigo: 'MED-0202', nombre: 'Dr. Sergio Ortiz', especialidadId: 'MG', activo: true,
    recursoId: 'cons-5', consultorio: 'Consultorio 5', horarioSemanal: semana([0, 1, 2, 3, 4], '13:00', '18:00'),
  },
  {
    id: 'med-mateo', codigo: 'MED-0301', nombre: 'Dr. Mateo Vargas', especialidadId: 'CA', activo: true,
    recursoId: 'cons-6', consultorio: 'Consultorio 6', horarioSemanal: semana([1, 3], '08:00', '12:00'),
  },
];

export const CONTRATOS = [
  { id: 'CT-0142', numero: '2026-0142', nombre: 'EPS Contributivo · Consulta externa especializada', regimenId: 'CONTRIBUTIVO', vigenciaHasta: '2027-12-31', vigente: true },
  { id: 'CT-0150', numero: '2025-0150', nombre: 'EPS Contributivo · Consulta externa (vencido)', regimenId: 'CONTRIBUTIVO', vigenciaHasta: '2026-06-30', vigente: false },
  { id: 'CT-0201', numero: '2026-0201', nombre: 'Subsidiado · Consulta externa', regimenId: 'SUBSIDIADO', vigenciaHasta: '2027-12-31', vigente: true },
  { id: 'CT-0301', numero: '2026-0301', nombre: 'Particular · Tarifa institucional', regimenId: 'PARTICULAR', vigenciaHasta: '2027-12-31', vigente: true },
  { id: 'CT-0401', numero: '2026-0401', nombre: 'Medicina prepagada · Plan complementario', regimenId: 'PREPAGADA', vigenciaHasta: '2027-12-31', vigente: true },
];

const TODOS_LOS_CONTRATOS = ['CT-0142', 'CT-0201', 'CT-0301', 'CT-0401'];

export const SERVICIOS = [
  { codigo: '890302C', nombre: 'Consulta de control por especialista', duracionMin: 30, tarifa: 68500, contratoIds: TODOS_LOS_CONTRATOS, multiagendamiento: true },
  { codigo: '890402C', nombre: 'Consulta de seguimiento por especialista', duracionMin: 45, tarifa: 74200, contratoIds: TODOS_LOS_CONTRATOS, multiagendamiento: true },
  { codigo: '890202C', nombre: 'Consulta de primera vez por especialista', duracionMin: 30, tarifa: 92000, contratoIds: TODOS_LOS_CONTRATOS, multiagendamiento: false },
  { codigo: '897011', nombre: 'Procedimiento menor ambulatorio', duracionMin: 60, tarifa: 135000, contratoIds: ['CT-0142'], multiagendamiento: false },
];

/** Mismas opciones que el wizard actual de Nueva cita (NC_FINALIDADES). */
export const FINALIDADES = ['Primera vez', 'Control', 'Urgencia', 'Procedimiento', 'Valoración'];

/** Restricciones y ocupación de agenda (spec §5). Índice de día: 0 = lunes. */
export const AGENDA = {
  diasHabilitados: [0, 1, 2, 3, 4, 5],
  festivos: ['2026-12-25', '2027-01-01', '2027-01-11'],
  restringidas: [{ fecha: '2027-01-19', motivo: 'Cierre administrativo de la sede' }],
  ausencias: [
    { profesionalId: 'med-julian', desde: '2026-12-28', hasta: '2027-01-06', motivo: 'Vacaciones' },
  ],
  citasOcupadas: [
    { profesionalId: 'med-ana', fecha: '2026-12-22', hora: '07:00', duracionMin: 30 },
    { profesionalId: 'med-julian', fecha: '2026-12-24', hora: '14:00', duracionMin: 30 },
    { profesionalId: 'med-andres', fecha: '2026-12-16', hora: '15:00', duracionMin: 30 },
  ],
  recursosOcupados: [
    { recursoId: 'cons-2', fecha: '2027-01-14', hora: '14:00', duracionMin: 60 },
  ],
  citasPaciente: [
    { pacienteId: 'pac-001', fecha: '2027-01-12', hora: '07:00', servicioCodigo: '890302C' },
  ],
};

/**
 * Escenarios demostrables (panel "Escenario de demo"). Resultados esperados
 * (verificados en __tests__/disponibilidad.test.mjs):
 *  - fija-comun:        8 de 8 disponibles (completa).
 *  - fija-por-dia:      7 disponibles / 7 conflictos (parcial), con 6 motivos distintos.
 *  - auto-completa:     8 de 8 (el 22/12 la Dra. Ruiz está ocupada y se asigna al Dr. Torres).
 *  - auto-parcial:      6 disponibles / 3 conflictos (festivos y un cupo ocupado).
 *  - sin-disponibilidad: 0 de 4 (el Dr. Mejía no atiende martes ni jueves).
 */
export const ESCENARIOS = [
  {
    id: 'fija-comun',
    titulo: 'Profesional fijo · horario común',
    descripcion: 'Dra. Ana Ruiz, martes y jueves a las 08:00, 8 citas. Disponibilidad completa.',
    asignacion: 'fija',
    profesionalId: 'med-ana',
    recurrencia: {
      inicio: '2026-12-15', intervaloSemanas: 1, dias: [1, 3],
      horario: { modo: 'comun', hora: '08:00' }, fin: { tipo: 'cantidad', n: 8 },
    },
  },
  {
    id: 'fija-por-dia',
    titulo: 'Profesional fijo · horario por día',
    descripcion: 'Dr. Julián Torres: martes 07:00 y jueves 14:00 hasta el 28.ENE.2027. Disponibilidad parcial.',
    asignacion: 'fija',
    profesionalId: 'med-julian',
    recurrencia: {
      inicio: '2026-12-15', intervaloSemanas: 1, dias: [1, 3],
      horario: { modo: 'por-dia', horas: { 1: '07:00', 3: '14:00' } }, fin: { tipo: 'fecha', hasta: '2027-01-28' },
    },
  },
  {
    id: 'auto-completa',
    titulo: 'Asignación automática · completa',
    descripcion: 'Martes y jueves a las 07:00, 8 citas. El sistema reparte entre los profesionales libres.',
    asignacion: 'automatica',
    profesionalId: null,
    recurrencia: {
      inicio: '2026-12-15', intervaloSemanas: 1, dias: [1, 3],
      horario: { modo: 'comun', hora: '07:00' }, fin: { tipo: 'cantidad', n: 8 },
    },
  },
  {
    id: 'auto-parcial',
    titulo: 'Asignación automática · parcial',
    descripcion: 'Lunes, miércoles y viernes a las 15:00, 9 citas. Hay festivos y un cupo ocupado.',
    asignacion: 'automatica',
    profesionalId: null,
    recurrencia: {
      inicio: '2026-12-14', intervaloSemanas: 1, dias: [0, 2, 4],
      horario: { modo: 'comun', hora: '15:00' }, fin: { tipo: 'cantidad', n: 9 },
    },
  },
  {
    id: 'sin-disponibilidad',
    titulo: 'Sin disponibilidad',
    descripcion: 'Dr. Andrés Mejía, martes y jueves 07:00: no atiende esos días. Ninguna fecha disponible.',
    asignacion: 'fija',
    profesionalId: 'med-andres',
    recurrencia: {
      inicio: '2026-12-15', intervaloSemanas: 1, dias: [1, 3],
      horario: { modo: 'comun', hora: '07:00' }, fin: { tipo: 'cantidad', n: 4 },
    },
  },
];
```

- [ ] **Step 2: Verificar que importa sin error**

Run: `node --input-type=module -e "import('./src/hooks/Multiagendamiento/mockMultiagendamiento.js').then(m=>console.log(m.ESCENARIOS.length, m.PROFESIONALES.length))"`
Expected: `5 6`

- [ ] **Step 3: Commit**

```bash
git add src/hooks/Multiagendamiento/mockMultiagendamiento.js
git commit -m "feat(multiagendamiento): datos simulados y 5 escenarios demostrables" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Motor de disponibilidad determinista

**Files:**
- Create: `src/hooks/Multiagendamiento/disponibilidad.js`
- Test: `src/hooks/Multiagendamiento/__tests__/disponibilidad.test.mjs`

**Interfaces:**
- Consumes: `generarFechas`/`FechaCandidata` (Task 1), `aMinutos`/`diaSemanaIdx` (Task 1), datos de Task 2.
- Produces:
  - `MOTIVOS: Record<Motivo,string>` con claves `'dia-no-habilitado'|'fecha-restringida'|'cita-duplicada'|'fuera-horario'|'profesional-ocupado'|'profesional-no-disponible'|'recurso-ocupado'`.
  - `profesionalesElegibles(asignacion, especialidadId, catalogo): Profesional[]`
  - `validarDisponibilidad({ candidatas, modo, profesionales, agenda, servicioCodigo, pacienteId }): { resultados: ResultadoFecha[], resumen: Resumen }`
  - `resultadosPendientes(candidatas): ResultadoFecha[]`
  - `resumir(resultados): { solicitadas, disponibles, conflictos, estado: 'completa'|'parcial'|'ninguna' }`
  - `hashTexto(s): number`, `aplicarCambioSimulado(resultados, semilla): ResultadoFecha[]`, `compararResultados(a, b): boolean` (true si son iguales).
  - `ResultadoFecha = { fecha, diaIdx, hora, horaFin, estado: 'disponible'|'conflicto'|'pendiente', profesional: {id,nombre}|null, motivo: Motivo|null }`.

- [ ] **Step 1: Escribir los tests**

`src/hooks/Multiagendamiento/__tests__/disponibilidad.test.mjs`:
```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { generarFechas } from '../recurrencia.js';
import {
  aplicarCambioSimulado, compararResultados, MOTIVOS, profesionalesElegibles,
  resultadosPendientes, resumir, validarDisponibilidad,
} from '../disponibilidad.js';
import { AGENDA, ESCENARIOS, PROFESIONALES } from '../mockMultiagendamiento.js';

function correr(id, duracionMin = 30) {
  const e = ESCENARIOS.find((x) => x.id === id);
  const asignacion = e.asignacion === 'fija'
    ? { modo: 'fija', profesional: { id: e.profesionalId } }
    : { modo: 'automatica', profesional: null };
  const candidatas = generarFechas({ ...e.recurrencia, duracionMin });
  return validarDisponibilidad({
    candidatas,
    modo: asignacion.modo,
    profesionales: profesionalesElegibles(asignacion, 'MI', PROFESIONALES),
    agenda: AGENDA,
    servicioCodigo: '890302C',
    pacienteId: 'pac-001',
  });
}

const porFecha = (r) => Object.fromEntries(r.resultados.map((x) => [x.fecha, x]));

test('fija-comun: disponibilidad completa 8/8 con la Dra. Ruiz', () => {
  const r = correr('fija-comun');
  assert.deepEqual(r.resumen, { solicitadas: 8, disponibles: 8, conflictos: 0, estado: 'completa' });
  assert.ok(r.resultados.every((x) => x.profesional.nombre === 'Dra. Ana Ruiz'));
});

test('fija-por-dia: parcial 7/7 con los motivos esperados', () => {
  const r = correr('fija-por-dia');
  assert.deepEqual(r.resumen, { solicitadas: 14, disponibles: 7, conflictos: 7, estado: 'parcial' });
  const f = porFecha(r);
  assert.equal(f['2026-12-24'].motivo, 'profesional-ocupado');
  assert.equal(f['2026-12-29'].motivo, 'profesional-no-disponible');
  assert.equal(f['2026-12-31'].motivo, 'profesional-no-disponible');
  assert.equal(f['2027-01-05'].motivo, 'profesional-no-disponible');
  assert.equal(f['2027-01-12'].motivo, 'cita-duplicada');
  assert.equal(f['2027-01-14'].motivo, 'recurso-ocupado');
  assert.equal(f['2027-01-19'].motivo, 'fecha-restringida');
  assert.equal(f['2026-12-15'].estado, 'disponible');
  // en asignación fija las filas con conflicto conservan el profesional elegido
  assert.equal(f['2026-12-24'].profesional.nombre, 'Dr. Julián Torres');
});

test('auto-completa: 8/8 y el 22/12 se reasigna al Dr. Torres', () => {
  const r = correr('auto-completa');
  assert.deepEqual(r.resumen, { solicitadas: 8, disponibles: 8, conflictos: 0, estado: 'completa' });
  const f = porFecha(r);
  assert.equal(f['2026-12-22'].profesional.nombre, 'Dr. Julián Torres');
  assert.equal(f['2026-12-15'].profesional.nombre, 'Dra. Ana Ruiz');
});

test('auto-parcial: 6 disponibles y 3 conflictos', () => {
  const r = correr('auto-parcial');
  assert.deepEqual(r.resumen, { solicitadas: 9, disponibles: 6, conflictos: 3, estado: 'parcial' });
  const f = porFecha(r);
  assert.equal(f['2026-12-16'].motivo, 'profesional-ocupado');
  assert.equal(f['2026-12-25'].motivo, 'dia-no-habilitado');
  assert.equal(f['2027-01-01'].motivo, 'dia-no-habilitado');
  assert.equal(f['2026-12-25'].profesional, null);
  assert.equal(f['2026-12-14'].profesional.nombre, 'Dr. Andrés Mejía');
});

test('sin-disponibilidad: 0 de 4, todas fuera de horario', () => {
  const r = correr('sin-disponibilidad');
  assert.deepEqual(r.resumen, { solicitadas: 4, disponibles: 0, conflictos: 4, estado: 'ninguna' });
  assert.ok(r.resultados.every((x) => x.motivo === 'fuera-horario'));
});

test('un domingo no es día habilitado', () => {
  const candidatas = [{ fecha: '2026-12-20', diaIdx: 6, hora: '08:00', horaFin: '08:30' }];
  const r = validarDisponibilidad({
    candidatas, modo: 'automatica',
    profesionales: profesionalesElegibles({ modo: 'automatica', profesional: null }, 'MI', PROFESIONALES),
    agenda: AGENDA, servicioCodigo: '890302C', pacienteId: 'pac-001',
  });
  assert.equal(r.resultados[0].motivo, 'dia-no-habilitado');
});

test('es determinista: la misma entrada da el mismo resultado', () => {
  assert.deepEqual(correr('fija-por-dia'), correr('fija-por-dia'));
});

test('automática sin profesionales elegibles: todo con conflicto', () => {
  const candidatas = [{ fecha: '2026-12-15', diaIdx: 1, hora: '08:00', horaFin: '08:30' }];
  const r = validarDisponibilidad({
    candidatas, modo: 'automatica', profesionales: [],
    agenda: AGENDA, servicioCodigo: '890302C', pacienteId: 'pac-001',
  });
  assert.equal(r.resultados[0].estado, 'conflicto');
  assert.equal(r.resultados[0].motivo, 'profesional-no-disponible');
});

test('profesionalesElegibles: fija devuelve solo el elegido; automática por especialidad', () => {
  assert.deepEqual(
    profesionalesElegibles({ modo: 'fija', profesional: { id: 'med-ana' } }, 'MI', PROFESIONALES).map((p) => p.id),
    ['med-ana'],
  );
  assert.deepEqual(
    profesionalesElegibles({ modo: 'automatica', profesional: null }, 'MI', PROFESIONALES).map((p) => p.id),
    ['med-ana', 'med-julian', 'med-andres'],
  );
});

test('resultadosPendientes marca todas las fechas como pendientes', () => {
  const candidatas = generarFechas(ESCENARIOS[0].recurrencia);
  const p = resultadosPendientes(candidatas);
  assert.equal(p.length, 8);
  assert.ok(p.every((x) => x.estado === 'pendiente' && x.motivo === null && x.profesional === null));
});

test('resumir: estados completa/parcial/ninguna y vacío', () => {
  const d = { estado: 'disponible' };
  const c = { estado: 'conflicto' };
  assert.equal(resumir([d, d]).estado, 'completa');
  assert.equal(resumir([d, c]).estado, 'parcial');
  assert.equal(resumir([c, c]).estado, 'ninguna');
  assert.equal(resumir([]).estado, 'ninguna');
});

test('aplicarCambioSimulado convierte exactamente una fecha disponible en conflicto, de forma determinista', () => {
  const base = correr('fija-comun').resultados;
  const a = aplicarCambioSimulado(base, 'semilla-1');
  const b = aplicarCambioSimulado(base, 'semilla-1');
  assert.deepEqual(a, b);
  assert.equal(resumir(a).disponibles, 7);
  assert.equal(a.filter((x) => x.estado === 'conflicto').length, 1);
  assert.equal(a.find((x) => x.estado === 'conflicto').motivo, 'profesional-ocupado');
  assert.equal(compararResultados(base, a), false);
  assert.equal(compararResultados(base, base), true);
});

test('MOTIVOS tiene texto en español para cada código', () => {
  assert.equal(MOTIVOS['profesional-ocupado'], 'Profesional ocupado');
  assert.equal(Object.keys(MOTIVOS).length, 7);
});
```

- [ ] **Step 2: Ejecutar y verificar que falla**

Run: `node --test src/hooks/Multiagendamiento/__tests__/disponibilidad.test.mjs`
Expected: FAIL (`Cannot find module '../disponibilidad.js'`).

- [ ] **Step 3: Implementar `disponibilidad.js`**

```js
// @ts-check
// Validación de disponibilidad SIMULADA y determinista (spec §5): mismo
// escenario, mismo resultado. Ninguna función lee la hora actual ni usa azar.
import { aMinutos } from './fechasISO.js';

/** @typedef {'dia-no-habilitado'|'fecha-restringida'|'cita-duplicada'|'fuera-horario'|'profesional-ocupado'|'profesional-no-disponible'|'recurso-ocupado'} Motivo */
/** @typedef {{ id: string, nombre: string }} ProfesionalRef */
/** @typedef {{ fecha: string, diaIdx: number, hora: string, horaFin: string, estado: 'disponible'|'conflicto'|'pendiente', profesional: ProfesionalRef|null, motivo: Motivo|null }} ResultadoFecha */

/** @type {Record<Motivo, string>} */
export const MOTIVOS = {
  'dia-no-habilitado': 'Día no habilitado',
  'fecha-restringida': 'Fecha restringida',
  'cita-duplicada': 'Cita duplicada',
  'fuera-horario': 'Fuera de horario',
  'profesional-ocupado': 'Profesional ocupado',
  'profesional-no-disponible': 'Profesional no disponible',
  'recurso-ocupado': 'Recurso ocupado',
};

function solapa(/** @type {string} */ horaA, /** @type {number} */ durA, /** @type {string} */ horaB, /** @type {number} */ durB) {
  const a = aMinutos(horaA);
  const b = aMinutos(horaB);
  return a < b + durB && b < a + durA;
}

/** Reglas que no dependen del profesional. @returns {Motivo|null} */
function motivoGlobal(c, agenda, servicioCodigo, pacienteId) {
  if (agenda.festivos.includes(c.fecha) || !agenda.diasHabilitados.includes(c.diaIdx)) return 'dia-no-habilitado';
  if (agenda.restringidas.some((r) => r.fecha === c.fecha)) return 'fecha-restringida';
  if (agenda.citasPaciente.some((x) => x.pacienteId === pacienteId && x.fecha === c.fecha && x.servicioCodigo === servicioCodigo)) {
    return 'cita-duplicada';
  }
  return null;
}

/** Reglas por profesional, en el orden del spec. @returns {Motivo|null} */
function motivoProfesional(c, p, agenda) {
  const dur = aMinutos(c.horaFin) - aMinutos(c.hora);
  const bloques = p.horarioSemanal[c.diaIdx] ?? [];
  const dentro = bloques.some((b) => aMinutos(c.hora) >= aMinutos(b.inicio) && aMinutos(c.horaFin) <= aMinutos(b.fin));
  if (!dentro) return 'fuera-horario';
  if (agenda.citasOcupadas.some((o) => o.profesionalId === p.id && o.fecha === c.fecha && solapa(c.hora, dur, o.hora, o.duracionMin))) {
    return 'profesional-ocupado';
  }
  if (agenda.ausencias.some((a) => a.profesionalId === p.id && c.fecha >= a.desde && c.fecha <= a.hasta)) {
    return 'profesional-no-disponible';
  }
  if (agenda.recursosOcupados.some((r) => r.recursoId === p.recursoId && r.fecha === c.fecha && solapa(c.hora, dur, r.hora, r.duracionMin))) {
    return 'recurso-ocupado';
  }
  return null;
}

/**
 * Profesionales a consultar: en asignación fija solo el elegido; en
 * automática todos los activos de la especialidad (orden estable del catálogo).
 */
export function profesionalesElegibles(asignacion, especialidadId, catalogo) {
  if (asignacion.modo === 'fija') return catalogo.filter((p) => p.id === asignacion.profesional?.id);
  return catalogo.filter((p) => p.especialidadId === especialidadId && p.activo);
}

/** @returns {ResultadoFecha[]} todas las fechas como "pendiente de validación" */
export function resultadosPendientes(candidatas) {
  return candidatas.map((c) => ({
    fecha: c.fecha, diaIdx: c.diaIdx, hora: c.hora, horaFin: c.horaFin, estado: 'pendiente', profesional: null, motivo: null,
  }));
}

export function resumir(/** @type {{estado: string}[]} */ resultados) {
  const solicitadas = resultados.length;
  const disponibles = resultados.filter((r) => r.estado === 'disponible').length;
  const conflictos = resultados.filter((r) => r.estado === 'conflicto').length;
  /** @type {'completa'|'parcial'|'ninguna'} */
  let estado = 'parcial';
  if (disponibles === 0) estado = 'ninguna';
  else if (conflictos === 0) estado = 'completa';
  return { solicitadas, disponibles, conflictos, estado };
}

/**
 * Valida cada fecha candidata. En asignación fija consulta siempre al
 * profesional elegido; en automática recorre los elegibles y asigna el
 * primero libre (si ninguno, el motivo es el del último descartado).
 */
export function validarDisponibilidad({
  candidatas, modo, profesionales, agenda, servicioCodigo, pacienteId,
}) {
  /** @type {ResultadoFecha[]} */
  const resultados = candidatas.map((c) => {
    const base = { fecha: c.fecha, diaIdx: c.diaIdx, hora: c.hora, horaFin: c.horaFin };
    const refFija = modo === 'fija' && profesionales[0]
      ? { id: profesionales[0].id, nombre: profesionales[0].nombre }
      : null;
    const global = motivoGlobal(c, agenda, servicioCodigo, pacienteId);
    if (global) return { ...base, estado: 'conflicto', profesional: refFija, motivo: global };
    /** @type {Motivo|null} */
    let ultimo = null;
    for (const p of profesionales) {
      const m = motivoProfesional(c, p, agenda);
      if (!m) return { ...base, estado: 'disponible', profesional: { id: p.id, nombre: p.nombre }, motivo: null };
      ultimo = m;
    }
    return { ...base, estado: 'conflicto', profesional: refFija, motivo: ultimo ?? 'profesional-no-disponible' };
  });
  return { resultados, resumen: resumir(resultados) };
}

/** Hash determinista (djb2) para la "deriva" simulada. */
export function hashTexto(/** @type {string} */ s) {
  let h = 5381;
  for (let i = 0; i < s.length; i += 1) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h;
}

/**
 * SIMULACIÓN de un cambio de disponibilidad entre la validación y la
 * confirmación (otro usuario tomó un cupo): una fecha disponible, elegida de
 * forma determinista por la semilla, pasa a "profesional ocupado".
 * @param {ResultadoFecha[]} resultados @param {string} semilla
 */
export function aplicarCambioSimulado(resultados, semilla) {
  const indices = resultados.map((r, i) => (r.estado === 'disponible' ? i : -1)).filter((i) => i >= 0);
  if (indices.length === 0) return resultados;
  const objetivo = indices[hashTexto(semilla) % indices.length];
  return resultados.map((r, i) => (i === objetivo ? { ...r, estado: 'conflicto', motivo: 'profesional-ocupado' } : r));
}

/** true si ambas listas representan exactamente lo mismo. */
export function compararResultados(/** @type {ResultadoFecha[]} */ a, /** @type {ResultadoFecha[]} */ b) {
  return a.length === b.length && a.every((r, i) => (
    r.fecha === b[i].fecha && r.hora === b[i].hora && r.estado === b[i].estado
    && r.motivo === b[i].motivo && r.profesional?.id === b[i].profesional?.id
  ));
}
```

- [ ] **Step 4: Ejecutar y verificar que pasa**

Run: `node --test src/hooks/Multiagendamiento/__tests__/disponibilidad.test.mjs`
Expected: PASS (13 tests). Si un escenario no da los números esperados, ajustar **los datos de `mockMultiagendamiento.js`**, no las expectativas (son parte del contrato demostrable).

- [ ] **Step 5: Commit**

```bash
git add src/hooks/Multiagendamiento
git commit -m "feat(multiagendamiento): motor de disponibilidad determinista con asignación automática" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Formato y validaciones

**Files:**
- Create: `src/hooks/Multiagendamiento/formato.js`
- Create: `src/hooks/Multiagendamiento/validaciones.js`
- Create: `src/hooks/Multiagendamiento/pasos.js`
- Test: `src/hooks/Multiagendamiento/__tests__/formato.test.mjs`
- Test: `src/hooks/Multiagendamiento/__tests__/validaciones.test.mjs`

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces (`formato.js`): `moneda(n)`, `listaDias(dias)`, `textoFrecuencia(n)`, `textoHorario(cfg)`, `textoPeriodo(cfg)`, `rangoDias(idxs)`, `disponibilidadReferencial(profesional)`.
- Produces (`pasos.js`): `PASOS: {id,label,titulo,subtitulo,bloque}[]` con ids `'regimen'|'especialidad'|'medico'|'contratacion'|'servicios'|'recurrencia'|'disponibilidad'|'informacion'|'resumen'`; `BLOQUES: {id,label,sub}[]`.
- Produces (`validaciones.js`): `validarRecurrencia(cfg, hoy) → {ok, errores}` (`errores`: `inicio, intervalo, dias, hora, horas: Record<number,string>, hasta, cantidad` — todas opcionales, strings), `validarPaciente(p) → {ok:true}|{ok:false,codigo:'no-encontrado'|'inactivo'}`, `validarPermisos(usuario) → boolean`, `validarServicio(s) → boolean`, `firmaDisponibilidad(borrador): string`, `disponibilidadVigente(borrador): boolean`, `puedeContinuar(pasoId, borrador, {hoy}): boolean`, `camposInvalidados(antes, despues): string[]`, `textoInvalidacion(antes, despues): string|null`.
- El **borrador** (usado por todo lo posterior): `{ paciente, regimen:{id,nombre}|null, especialidad:{id,codigo,nombre}|null, asignacion:{modo:'fija'|'automatica'|null, profesional:{id,nombre}|null}, contrato:{id,numero,nombre}|null, servicio:{codigo,nombre,duracionMin,tarifa,multiagendamiento}|null, recurrencia: Recurrencia, disponibilidad: {firma, resultados, resumen}|null, informacion:{finalidad, telefono}, demo:{errorCreacion, cambioDisponibilidad} }`.

- [ ] **Step 1: Tests de formato**

`src/hooks/Multiagendamiento/__tests__/formato.test.mjs`:
```js
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  disponibilidadReferencial, listaDias, moneda, rangoDias, textoFrecuencia, textoHorario, textoPeriodo,
} from '../formato.js';
import { PROFESIONALES } from '../mockMultiagendamiento.js';

const prof = (id) => PROFESIONALES.find((p) => p.id === id);

test('moneda separa miles con punto', () => {
  assert.equal(moneda(68500), '$ 68.500');
  assert.equal(moneda(1250000), '$ 1.250.000');
});

test('listaDias en lenguaje natural', () => {
  assert.equal(listaDias([3, 1]), 'martes y jueves');
  assert.equal(listaDias([0, 2, 4]), 'lunes, miércoles y viernes');
  assert.equal(listaDias([5]), 'sábado');
  assert.equal(listaDias([]), '');
});

test('textoFrecuencia', () => {
  assert.equal(textoFrecuencia(1), 'Cada semana');
  assert.equal(textoFrecuencia(2), 'Cada 2 semanas');
});

test('textoHorario común y por día', () => {
  const comun = { dias: [1, 3], horario: { modo: 'comun', hora: '07:00' }, duracionMin: 30 };
  assert.equal(textoHorario(comun), '07:00 – 07:30');
  const porDia = { dias: [3, 1], horario: { modo: 'por-dia', horas: { 1: '07:00', 3: '14:00' } }, duracionMin: 30 };
  assert.equal(textoHorario(porDia), 'Mar 07:00 · Jue 14:00');
});

test('textoPeriodo por fecha y por cantidad', () => {
  assert.equal(
    textoPeriodo({ inicio: '2026-12-15', fin: { tipo: 'fecha', hasta: '2027-03-15' } }),
    'del 15.DIC.2026 al 15.MAR.2027',
  );
  assert.equal(
    textoPeriodo({ inicio: '2026-12-15', fin: { tipo: 'cantidad', n: 8 } }),
    'desde el 15.DIC.2026 · 8 citas',
  );
});

test('rangoDias agrupa días consecutivos', () => {
  assert.equal(rangoDias([0, 1, 2, 3, 4]), 'Lun–Vie');
  assert.equal(rangoDias([0, 2, 4]), 'Lun, Mié, Vie');
  assert.equal(rangoDias([1]), 'Mar');
});

test('disponibilidadReferencial resume el horario semanal', () => {
  assert.equal(disponibilidadReferencial(prof('med-ana')), 'Lun–Vie 07:00–12:00');
  assert.equal(disponibilidadReferencial(prof('med-julian')), 'Mar 07:00–13:00 · Jue 07:00–17:00');
  assert.equal(disponibilidadReferencial(prof('med-andres')), 'Lun, Mié, Vie 13:00–18:00');
});
```

- [ ] **Step 2: Ejecutar y verificar que falla**

Run: `node --test src/hooks/Multiagendamiento/__tests__/formato.test.mjs`
Expected: FAIL (módulo inexistente).

- [ ] **Step 3: Implementar `formato.js`**

```js
// @ts-check
import { DIAS_CORTO, DIAS_NOMBRE, fechaLabel, sumarMinutos } from './fechasISO.js';

export function moneda(/** @type {number} */ n) {
  return `$ ${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

/** [3,1] → 'martes y jueves' */
export function listaDias(/** @type {number[]} */ dias) {
  const nombres = [...dias].sort((a, b) => a - b).map((d) => DIAS_NOMBRE[d].toLowerCase());
  if (nombres.length <= 1) return nombres.join('');
  return `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`;
}

export function textoFrecuencia(/** @type {number} */ n) {
  return n === 1 ? 'Cada semana' : `Cada ${n} semanas`;
}

/** '07:00 – 07:30' (común) o 'Mar 07:00 · Jue 14:00' (por día). */
export function textoHorario(cfg) {
  if (cfg.horario.modo === 'comun') {
    return cfg.horario.hora ? `${cfg.horario.hora} – ${sumarMinutos(cfg.horario.hora, cfg.duracionMin)}` : 'Sin hora';
  }
  return [...cfg.dias].sort((a, b) => a - b)
    .map((d) => `${DIAS_CORTO[d]} ${cfg.horario.horas?.[d] || '—'}`).join(' · ');
}

export function textoPeriodo(cfg) {
  if (cfg.fin.tipo === 'fecha') {
    return cfg.fin.hasta ? `del ${fechaLabel(cfg.inicio)} al ${fechaLabel(cfg.fin.hasta)}` : `desde el ${fechaLabel(cfg.inicio)}`;
  }
  return `desde el ${fechaLabel(cfg.inicio)} · ${cfg.fin.n} ${cfg.fin.n === 1 ? 'cita' : 'citas'}`;
}

/** [0,1,2,3,4] → 'Lun–Vie'; [0,2,4] → 'Lun, Mié, Vie'. */
export function rangoDias(/** @type {number[]} */ idxs) {
  const d = [...idxs].sort((a, b) => a - b);
  const consecutivos = d.every((x, i) => i === 0 || x === d[i - 1] + 1);
  if (d.length >= 3 && consecutivos) return `${DIAS_CORTO[d[0]]}–${DIAS_CORTO[d[d.length - 1]]}`;
  return d.map((x) => DIAS_CORTO[x]).join(', ');
}

/** Resumen del horario semanal de un profesional ("disponibilidad referencial"). */
export function disponibilidadReferencial(profesional) {
  /** @type {Map<string, number[]>} */
  const grupos = new Map();
  for (let d = 0; d < 7; d += 1) {
    const bloques = profesional.horarioSemanal[d];
    if (!bloques?.length) continue;
    const clave = bloques.map((b) => `${b.inicio}–${b.fin}`).join(', ');
    grupos.set(clave, [...(grupos.get(clave) ?? []), d]);
  }
  return [...grupos].map(([clave, dias]) => `${rangoDias(dias)} ${clave}`).join(' · ');
}
```

- [ ] **Step 4: Ejecutar y verificar que pasa**

Run: `node --test src/hooks/Multiagendamiento/__tests__/formato.test.mjs`
Expected: PASS (7 tests).

- [ ] **Step 5: Implementar `pasos.js`**

```js
// @ts-check
// Pasos del asistente (spec §3). `bloque` agrupa en el riel lateral.

export const BLOQUES = [
  { id: 1, label: 'Cobertura', sub: 'Régimen, especialidad, médico, contrato y servicio' },
  { id: 2, label: 'Programación', sub: 'Frecuencia, días, horarios y periodo' },
  { id: 3, label: 'Disponibilidad', sub: 'Validación de las fechas' },
  { id: 4, label: 'Confirmación', sub: 'Información de cita y resumen' },
];

export const PASOS = [
  { id: 'regimen', label: 'Régimen', titulo: 'Selecciona el régimen', subtitulo: 'Cobertura con la que se atenderá al paciente.', bloque: 1 },
  { id: 'especialidad', label: 'Especialidad', titulo: 'Selecciona la especialidad', subtitulo: 'Especialidades disponibles para el régimen elegido.', bloque: 1 },
  { id: 'medico', label: 'Médico', titulo: 'Asignación del profesional', subtitulo: 'Un profesional para todas las citas o asignación automática por fecha.', bloque: 1 },
  { id: 'contratacion', label: 'Contratación', titulo: 'Selecciona el contrato', subtitulo: 'Verifica el contexto y elige el contrato vigente.', bloque: 1 },
  { id: 'servicios', label: 'Servicio', titulo: 'Selecciona el servicio', subtitulo: 'Una programación admite un único servicio.', bloque: 1 },
  { id: 'recurrencia', label: 'Recurrencia', titulo: 'Configura la recurrencia', subtitulo: 'Define cuándo se repiten las citas.', bloque: 2 },
  { id: 'disponibilidad', label: 'Disponibilidad', titulo: 'Disponibilidad de las fechas', subtitulo: 'Revisa qué citas se pueden programar.', bloque: 3 },
  { id: 'informacion', label: 'Información de cita', titulo: 'Finalidad y teléfono de aviso', subtitulo: 'Se aplican a todas las citas de la programación.', bloque: 4 },
  { id: 'resumen', label: 'Resumen', titulo: 'Resumen de la programación', subtitulo: 'Revisa los datos antes de crear las citas.', bloque: 4 },
];
```

- [ ] **Step 6: Tests de validaciones**

`src/hooks/Multiagendamiento/__tests__/validaciones.test.mjs`:
```js
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  camposInvalidados, disponibilidadVigente, firmaDisponibilidad, puedeContinuar, textoInvalidacion,
  validarPaciente, validarPermisos, validarRecurrencia, validarServicio,
} from '../validaciones.js';

const HOY = '2026-12-10';
const ok = {
  inicio: '2026-12-15', intervaloSemanas: 1, dias: [1, 3],
  horario: { modo: 'comun', hora: '07:00' }, fin: { tipo: 'fecha', hasta: '2027-03-15' }, duracionMin: 30,
};

test('recurrencia válida', () => {
  assert.deepEqual(validarRecurrencia(ok, HOY), { ok: true, errores: {} });
});

test('sin días seleccionados', () => {
  assert.equal(validarRecurrencia({ ...ok, dias: [] }, HOY).errores.dias, 'Selecciona al menos un día de atención.');
});

test('fecha inicial anterior a hoy o vacía', () => {
  assert.ok(validarRecurrencia({ ...ok, inicio: '2026-12-01' }, HOY).errores.inicio);
  assert.ok(validarRecurrencia({ ...ok, inicio: '' }, HOY).errores.inicio);
});

test('fecha final inválida: anterior a la inicial, vacía o mayor a 2 años', () => {
  assert.ok(validarRecurrencia({ ...ok, fin: { tipo: 'fecha', hasta: '2026-12-14' } }, HOY).errores.hasta);
  assert.ok(validarRecurrencia({ ...ok, fin: { tipo: 'fecha', hasta: '' } }, HOY).errores.hasta);
  assert.ok(validarRecurrencia({ ...ok, fin: { tipo: 'fecha', hasta: '2029-01-01' } }, HOY).errores.hasta);
});

test('fecha final que no contiene ningún día elegido', () => {
  // 15/12/2026 es martes; con solo jueves y fin el mismo martes no hay fechas.
  const r = validarRecurrencia({ ...ok, dias: [3], fin: { tipo: 'fecha', hasta: '2026-12-15' } }, HOY);
  assert.ok(r.errores.hasta);
});

test('periodo que genera más de 200 citas', () => {
  const r = validarRecurrencia({
    ...ok, dias: [0, 1, 2, 3, 4, 5, 6], fin: { tipo: 'fecha', hasta: '2027-12-31' },
  }, HOY);
  assert.match(r.errores.hasta, /200/);
});

test('cantidad de citas inválida', () => {
  for (const n of [0, -1, 2.5, 201, Number.NaN]) {
    assert.ok(validarRecurrencia({ ...ok, fin: { tipo: 'cantidad', n } }, HOY).errores.cantidad, `n=${n}`);
  }
  assert.equal(validarRecurrencia({ ...ok, fin: { tipo: 'cantidad', n: 12 } }, HOY).ok, true);
});

test('cantidad que no cabe en el máximo de 2 años', () => {
  const r = validarRecurrencia({ ...ok, intervaloSemanas: 8, dias: [1], fin: { tipo: 'cantidad', n: 50 } }, HOY);
  assert.ok(r.errores.cantidad);
});

test('intervalo fuera de 1 a 8', () => {
  assert.ok(validarRecurrencia({ ...ok, intervaloSemanas: 0 }, HOY).errores.intervalo);
  assert.ok(validarRecurrencia({ ...ok, intervaloSemanas: 9 }, HOY).errores.intervalo);
});

test('horario común sin hora', () => {
  assert.ok(validarRecurrencia({ ...ok, horario: { modo: 'comun', hora: '' } }, HOY).errores.hora);
});

test('horario por día: señala el día sin hora', () => {
  const r = validarRecurrencia({ ...ok, horario: { modo: 'por-dia', horas: { 1: '07:00' } } }, HOY);
  assert.deepEqual(r.errores.horas, { 3: 'Falta la hora.' });
});

test('paciente: no encontrado, inactivo y activo', () => {
  assert.deepEqual(validarPaciente(null), { ok: false, codigo: 'no-encontrado' });
  assert.deepEqual(validarPaciente({ estado: 'inactivo' }), { ok: false, codigo: 'inactivo' });
  assert.deepEqual(validarPaciente({ estado: 'activo' }), { ok: true });
});

test('permisos y servicio habilitado', () => {
  assert.equal(validarPermisos({ permisos: { multiagendamiento: true } }), true);
  assert.equal(validarPermisos({ permisos: { multiagendamiento: false } }), false);
  assert.equal(validarPermisos(null), false);
  assert.equal(validarServicio({ multiagendamiento: true }), true);
  assert.equal(validarServicio({ multiagendamiento: false }), false);
  assert.equal(validarServicio(null), false);
});

const borrador = (parche = {}) => ({
  paciente: { id: 'pac-001', estado: 'activo' },
  regimen: { id: 'CONTRIBUTIVO' },
  especialidad: { id: 'MI' },
  asignacion: { modo: 'fija', profesional: { id: 'med-ana', nombre: 'Dra. Ana Ruiz' } },
  contrato: { id: 'CT-0142' },
  servicio: { codigo: '890302C', duracionMin: 30, multiagendamiento: true },
  recurrencia: ok,
  disponibilidad: null,
  informacion: { finalidad: 'Control', telefono: '3108429173' },
  demo: { errorCreacion: false, cambioDisponibilidad: false },
  ...parche,
});

test('disponibilidad vigente depende de la firma de los parámetros', () => {
  const b = borrador();
  const conDisp = { ...b, disponibilidad: { firma: firmaDisponibilidad(b), resultados: [], resumen: {} } };
  assert.equal(disponibilidadVigente(b), false);
  assert.equal(disponibilidadVigente(conDisp), true);
  const cambiado = { ...conDisp, recurrencia: { ...ok, dias: [1] } };
  assert.equal(disponibilidadVigente(cambiado), false);
});

test('la información de cita no invalida la disponibilidad', () => {
  const b = borrador();
  assert.equal(
    firmaDisponibilidad(b),
    firmaDisponibilidad({ ...b, informacion: { finalidad: 'Urgencia', telefono: '' } }),
  );
});

test('puedeContinuar por paso', () => {
  const ctx = { hoy: HOY };
  assert.equal(puedeContinuar('regimen', borrador({ regimen: null }), ctx), false);
  assert.equal(puedeContinuar('regimen', borrador(), ctx), true);
  assert.equal(puedeContinuar('medico', borrador({ asignacion: { modo: null, profesional: null } }), ctx), false);
  assert.equal(puedeContinuar('medico', borrador({ asignacion: { modo: 'fija', profesional: null } }), ctx), false);
  assert.equal(puedeContinuar('medico', borrador({ asignacion: { modo: 'automatica', profesional: null } }), ctx), true);
  assert.equal(puedeContinuar('servicios', borrador({ servicio: { codigo: 'X', multiagendamiento: false } }), ctx), false);
  assert.equal(puedeContinuar('servicios', borrador(), ctx), true);
  assert.equal(puedeContinuar('recurrencia', borrador({ recurrencia: { ...ok, dias: [] } }), ctx), false);
  assert.equal(puedeContinuar('recurrencia', borrador(), ctx), true);
  assert.equal(puedeContinuar('disponibilidad', borrador(), ctx), false);
});

test('disponibilidad: exige vigencia y al menos una fecha disponible', () => {
  const b = borrador();
  const firma = firmaDisponibilidad(b);
  const con = (resumen) => ({ ...b, disponibilidad: { firma, resultados: [], resumen } });
  assert.equal(puedeContinuar('disponibilidad', con({ disponibles: 3 }), { hoy: HOY }), true);
  assert.equal(puedeContinuar('disponibilidad', con({ disponibles: 0 }), { hoy: HOY }), false);
});

test('información: finalidad y teléfono de 7 a 10 dígitos', () => {
  const ctx = { hoy: HOY };
  assert.equal(puedeContinuar('informacion', borrador(), ctx), true);
  assert.equal(puedeContinuar('informacion', borrador({ informacion: { finalidad: '', telefono: '3108429173' } }), ctx), false);
  assert.equal(puedeContinuar('informacion', borrador({ informacion: { finalidad: 'Control', telefono: '123' } }), ctx), false);
  assert.equal(puedeContinuar('informacion', borrador({ informacion: { finalidad: 'Control', telefono: '310 842 9173' } }), ctx), true);
});

test('camposInvalidados y texto del aviso', () => {
  const antes = borrador();
  const despues = borrador({ especialidad: null, asignacion: { modo: null, profesional: null }, contrato: null, servicio: null });
  assert.deepEqual(camposInvalidados(antes, despues), ['especialidad', 'asignacion', 'contrato', 'servicio']);
  assert.equal(
    textoInvalidacion(antes, despues),
    'Se restablecieron: la especialidad, el profesional, el contrato y el servicio.',
  );
  assert.equal(textoInvalidacion(antes, antes), null);
});
```

- [ ] **Step 7: Ejecutar y verificar que falla**

Run: `node --test src/hooks/Multiagendamiento/__tests__/validaciones.test.mjs`
Expected: FAIL (módulo inexistente).

- [ ] **Step 8: Implementar `validaciones.js`**

```js
// @ts-check
import { esISOValida, diffDias } from './fechasISO.js';
import { generarFechas, TOPE_CITAS, TOPE_DIAS } from './recurrencia.js';

const HORA_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Valida la configuración de recurrencia (spec §3 paso 6 y §7).
 * `errores.horas` mapea índice de día → mensaje (horario por día).
 * @param {import('./recurrencia.js').Recurrencia} cfg @param {string} hoy
 */
export function validarRecurrencia(cfg, hoy) {
  /** @type {{ inicio?: string, intervalo?: string, dias?: string, hora?: string, horas?: Record<number,string>, hasta?: string, cantidad?: string }} */
  const errores = {};

  if (!esISOValida(cfg.inicio)) errores.inicio = 'Selecciona la fecha inicial.';
  else if (cfg.inicio < hoy) errores.inicio = 'La fecha inicial no puede ser anterior a hoy.';

  if (!Number.isInteger(cfg.intervaloSemanas) || cfg.intervaloSemanas < 1 || cfg.intervaloSemanas > 8) {
    errores.intervalo = 'Indica un intervalo entre 1 y 8 semanas.';
  }
  if (cfg.dias.length === 0) errores.dias = 'Selecciona al menos un día de atención.';

  if (cfg.horario.modo === 'comun') {
    if (!HORA_RE.test(cfg.horario.hora)) errores.hora = 'Indica la hora de inicio.';
  } else {
    /** @type {Record<number,string>} */
    const faltan = {};
    for (const d of cfg.dias) {
      if (!HORA_RE.test(cfg.horario.horas?.[d] ?? '')) faltan[d] = 'Falta la hora.';
    }
    if (Object.keys(faltan).length > 0) errores.horas = faltan;
  }

  if (cfg.fin.tipo === 'fecha') {
    if (!esISOValida(cfg.fin.hasta)) errores.hasta = 'Selecciona la fecha final.';
    else if (esISOValida(cfg.inicio) && cfg.fin.hasta < cfg.inicio) {
      errores.hasta = 'La fecha final debe ser igual o posterior a la inicial.';
    } else if (esISOValida(cfg.inicio) && diffDias(cfg.inicio, cfg.fin.hasta) > TOPE_DIAS) {
      errores.hasta = 'El periodo no puede superar 2 años.';
    }
  } else if (!Number.isInteger(cfg.fin.n) || cfg.fin.n < 1 || cfg.fin.n > TOPE_CITAS) {
    errores.cantidad = `Indica una cantidad entera entre 1 y ${TOPE_CITAS}.`;
  }

  if (Object.keys(errores).length === 0) {
    const generadas = generarFechas(cfg).length;
    if (cfg.fin.tipo === 'fecha') {
      if (generadas === 0) errores.hasta = 'El periodo no contiene ninguna fecha para los días elegidos.';
      else if (generadas > TOPE_CITAS) errores.hasta = `El periodo genera más de ${TOPE_CITAS} citas; acórtalo.`;
    } else if (generadas < cfg.fin.n) {
      errores.cantidad = `Dentro del máximo de 2 años solo se alcanzan ${generadas} citas.`;
    }
  }
  return { ok: Object.keys(errores).length === 0, errores };
}

export function validarPaciente(/** @type {{estado?: string}|null|undefined} */ p) {
  if (!p) return { ok: false, codigo: /** @type {const} */ ('no-encontrado') };
  if (p.estado !== 'activo') return { ok: false, codigo: /** @type {const} */ ('inactivo') };
  return { ok: true };
}

export function validarPermisos(/** @type {{permisos?: {multiagendamiento?: boolean}}|null|undefined} */ usuario) {
  return usuario?.permisos?.multiagendamiento === true;
}

export function validarServicio(/** @type {{multiagendamiento?: boolean}|null|undefined} */ servicio) {
  return servicio?.multiagendamiento === true;
}

/** Parámetros que afectan la disponibilidad: si cambia alguno, la validación previa deja de valer. */
export function firmaDisponibilidad(borrador) {
  return JSON.stringify([
    borrador.paciente?.id ?? null,
    borrador.especialidad?.id ?? null,
    borrador.asignacion.modo,
    borrador.asignacion.profesional?.id ?? null,
    borrador.servicio?.codigo ?? null,
    borrador.recurrencia,
  ]);
}

export function disponibilidadVigente(borrador) {
  return !!borrador.disponibilidad && borrador.disponibilidad.firma === firmaDisponibilidad(borrador);
}

/** ¿Está completo el paso para avanzar? (también define qué pasos del riel son alcanzables) */
export function puedeContinuar(/** @type {string} */ pasoId, borrador, /** @type {{hoy: string}} */ ctx) {
  switch (pasoId) {
    case 'regimen': return !!borrador.regimen;
    case 'especialidad': return !!borrador.especialidad;
    case 'medico': return borrador.asignacion.modo === 'automatica'
      || (borrador.asignacion.modo === 'fija' && !!borrador.asignacion.profesional);
    case 'contratacion': return !!borrador.contrato;
    case 'servicios': return validarServicio(borrador.servicio);
    case 'recurrencia': return validarRecurrencia(borrador.recurrencia, ctx.hoy).ok;
    case 'disponibilidad': return disponibilidadVigente(borrador) && borrador.disponibilidad.resumen.disponibles > 0;
    case 'informacion': {
      const tel = (borrador.informacion.telefono ?? '').replace(/\s/g, '');
      return !!borrador.informacion.finalidad && /^\d{7,10}$/.test(tel);
    }
    case 'resumen': return true;
    default: return false;
  }
}

/** Campos que pasaron de tener valor a estar vacíos entre dos borradores. */
export function camposInvalidados(antes, despues) {
  /** @type {string[]} */
  const campos = [];
  if (antes.especialidad && !despues.especialidad) campos.push('especialidad');
  if (antes.asignacion.modo && !despues.asignacion.modo) campos.push('asignacion');
  if (antes.contrato && !despues.contrato) campos.push('contrato');
  if (antes.servicio && !despues.servicio) campos.push('servicio');
  if (antes.disponibilidad && !despues.disponibilidad) campos.push('disponibilidad');
  return campos;
}

const NOMBRE_CAMPO = {
  especialidad: 'la especialidad',
  asignacion: 'el profesional',
  contrato: 'el contrato',
  servicio: 'el servicio',
  disponibilidad: 'la validación de disponibilidad',
};

/** Aviso para el usuario cuando un cambio restablece selecciones dependientes (o null). */
export function textoInvalidacion(antes, despues) {
  const campos = camposInvalidados(antes, despues);
  if (campos.length === 0) return null;
  const nombres = campos.map((c) => NOMBRE_CAMPO[/** @type {keyof typeof NOMBRE_CAMPO} */ (c)]);
  const lista = nombres.length === 1
    ? nombres[0]
    : `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`;
  return `Se restablecieron: ${lista}.`;
}
```

- [ ] **Step 9: Ejecutar ambos tests**

Run: `node --test src/hooks/Multiagendamiento/__tests__/formato.test.mjs src/hooks/Multiagendamiento/__tests__/validaciones.test.mjs`
Expected: PASS.

- [ ] **Step 10: Commit**

```bash
git add src/hooks/Multiagendamiento
git commit -m "feat(multiagendamiento): formato, pasos y validaciones de recurrencia/pasos" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Reducer del borrador

**Files:**
- Create: `src/hooks/Multiagendamiento/borradorReducer.js`
- Test: `src/hooks/Multiagendamiento/__tests__/borradorReducer.test.mjs`

**Interfaces:**
- Consumes: `recurrenciaVacia` (Task 1), `PACIENTES/REGIMENES/ESPECIALIDADES/PROFESIONALES/CONTRATOS/SERVICIOS/ESCENARIOS` (Task 2).
- Produces: `SIN_ASIGNACION = {modo:null, profesional:null}`, `borradorInicial(hoy)`, `borradorReducer(borrador, accion)`, `borradorDeEscenario(id)`. Acciones `{type, valor}` con `type` ∈ `'paciente'|'regimen'|'especialidad'|'asignacion'|'contrato'|'servicio'|'recurrencia'|'disponibilidad'|'informacion'|'demo'|'reemplazar'`. `'recurrencia'` hace merge superficial de `valor` sobre `recurrencia`.

- [ ] **Step 1: Tests**

`src/hooks/Multiagendamiento/__tests__/borradorReducer.test.mjs`:
```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { borradorDeEscenario, borradorInicial, borradorReducer, SIN_ASIGNACION } from '../borradorReducer.js';
import { firmaDisponibilidad, puedeContinuar } from '../validaciones.js';

const completo = () => borradorDeEscenario('fija-comun');
const conDisp = (b) => ({ ...b, disponibilidad: { firma: firmaDisponibilidad(b), resultados: [], resumen: { disponibles: 8 } } });

test('borradorInicial parte vacío', () => {
  const b = borradorInicial('2026-12-10');
  assert.equal(b.paciente, null);
  assert.deepEqual(b.asignacion, SIN_ASIGNACION);
  assert.equal(b.recurrencia.inicio, '2026-12-10');
  assert.deepEqual(b.demo, { errorCreacion: false, cambioDisponibilidad: false });
});

test('elegir paciente precarga el teléfono de aviso solo si está vacío', () => {
  const b = borradorReducer(borradorInicial('2026-12-10'), { type: 'paciente', valor: { id: 'p', celular: '310 842 9173' } });
  assert.equal(b.informacion.telefono, '3108429173');
  const editado = borradorReducer({ ...b, informacion: { ...b.informacion, telefono: '3000000000' } }, { type: 'paciente', valor: { id: 'q', celular: '315 000 0000' } });
  assert.equal(editado.informacion.telefono, '3000000000');
});

test('cambiar el régimen restablece todo lo dependiente', () => {
  const b = conDisp(completo());
  const n = borradorReducer(b, { type: 'regimen', valor: { id: 'SUBSIDIADO', nombre: 'Subsidiado' } });
  assert.equal(n.especialidad, null);
  assert.deepEqual(n.asignacion, SIN_ASIGNACION);
  assert.equal(n.contrato, null);
  assert.equal(n.servicio, null);
  assert.equal(n.disponibilidad, null);
  assert.deepEqual(n.recurrencia.dias, b.recurrencia.dias); // la recurrencia se conserva
});

test('elegir el mismo régimen no restablece nada', () => {
  const b = conDisp(completo());
  assert.equal(borradorReducer(b, { type: 'regimen', valor: b.regimen }), b);
});

test('cambiar la especialidad restablece profesional, contrato, servicio y validación', () => {
  const n = borradorReducer(conDisp(completo()), { type: 'especialidad', valor: { id: 'MG', nombre: 'Medicina General' } });
  assert.deepEqual(n.asignacion, SIN_ASIGNACION);
  assert.equal(n.contrato, null);
  assert.equal(n.servicio, null);
  assert.equal(n.disponibilidad, null);
  assert.ok(n.regimen);
});

test('cambiar de profesional solo invalida la validación', () => {
  const b = conDisp(completo());
  const n = borradorReducer(b, { type: 'asignacion', valor: { modo: 'automatica', profesional: null } });
  assert.equal(n.disponibilidad, null);
  assert.ok(n.contrato && n.servicio);
});

test('cambiar de contrato restablece el servicio', () => {
  const n = borradorReducer(conDisp(completo()), { type: 'contrato', valor: { id: 'CT-0201', numero: '2026-0201', nombre: 'x' } });
  assert.equal(n.servicio, null);
  assert.equal(n.disponibilidad, null);
});

test('elegir servicio ajusta la duración y invalida la validación', () => {
  const n = borradorReducer(conDisp(completo()), { type: 'servicio', valor: { codigo: '890402C', duracionMin: 45, multiagendamiento: true } });
  assert.equal(n.recurrencia.duracionMin, 45);
  assert.equal(n.disponibilidad, null);
});

test('cualquier cambio de recurrencia invalida la validación', () => {
  const b = conDisp(completo());
  assert.ok(puedeContinuar('disponibilidad', b, { hoy: '2026-12-10' }));
  const n = borradorReducer(b, { type: 'recurrencia', valor: { dias: [1] } });
  assert.deepEqual(n.recurrencia.dias, [1]);
  assert.equal(n.disponibilidad, null);
});

test('información y demo no invalidan la validación', () => {
  const b = conDisp(completo());
  const n = borradorReducer(borradorReducer(b, { type: 'informacion', valor: { finalidad: 'Control' } }), { type: 'demo', valor: { errorCreacion: true } });
  assert.ok(n.disponibilidad);
  assert.equal(n.informacion.finalidad, 'Control');
  assert.equal(n.demo.errorCreacion, true);
});

test('borradorDeEscenario arma un borrador completo hasta recurrencia', () => {
  for (const id of ['fija-comun', 'fija-por-dia', 'auto-completa', 'auto-parcial', 'sin-disponibilidad']) {
    const b = borradorDeEscenario(id);
    for (const paso of ['regimen', 'especialidad', 'medico', 'contratacion', 'servicios', 'recurrencia']) {
      assert.equal(puedeContinuar(paso, b, { hoy: '2026-12-10' }), true, `${id}/${paso}`);
    }
  }
  assert.equal(borradorDeEscenario('no-existe'), null);
  assert.equal(borradorDeEscenario('fija-comun').asignacion.profesional.nombre, 'Dra. Ana Ruiz');
  assert.equal(borradorDeEscenario('auto-completa').asignacion.modo, 'automatica');
});
```

- [ ] **Step 2: Ejecutar y verificar que falla**

Run: `node --test src/hooks/Multiagendamiento/__tests__/borradorReducer.test.mjs`
Expected: FAIL (módulo inexistente).

- [ ] **Step 3: Implementar `borradorReducer.js`**

```js
// @ts-check
import { recurrenciaVacia } from './recurrencia.js';
import {
  CONTRATOS, ESCENARIOS, ESPECIALIDADES, HOY_DEMO, PACIENTES, PROFESIONALES, REGIMENES, SERVICIOS,
} from './mockMultiagendamiento.js';

export const SIN_ASIGNACION = { modo: null, profesional: null };

/** @param {string} hoy */
export function borradorInicial(hoy) {
  return {
    paciente: null,
    regimen: null,
    especialidad: null,
    asignacion: SIN_ASIGNACION,
    contrato: null,
    servicio: null,
    recurrencia: recurrenciaVacia(hoy),
    disponibilidad: null,
    informacion: { finalidad: '', telefono: '' },
    demo: { errorCreacion: false, cambioDisponibilidad: false },
  };
}

/**
 * Reducer puro del borrador. Cada selección que cambia restablece las
 * dependientes (cadena régimen → especialidad → profesional/contrato →
 * servicio) y cualquier cambio que afecte las fechas descarta la validación
 * de disponibilidad. Elegir el mismo valor es un no-op.
 * @param {ReturnType<typeof borradorInicial>} b @param {{ type: string, valor?: any }} a
 */
export function borradorReducer(b, a) {
  switch (a.type) {
    case 'paciente':
      return {
        ...b,
        paciente: a.valor,
        informacion: {
          ...b.informacion,
          telefono: b.informacion.telefono || String(a.valor?.celular ?? '').replace(/\D/g, ''),
        },
      };
    case 'regimen':
      if (b.regimen?.id === a.valor?.id) return b;
      return {
        ...b, regimen: a.valor, especialidad: null, asignacion: SIN_ASIGNACION, contrato: null, servicio: null, disponibilidad: null,
      };
    case 'especialidad':
      if (b.especialidad?.id === a.valor?.id) return b;
      return {
        ...b, especialidad: a.valor, asignacion: SIN_ASIGNACION, contrato: null, servicio: null, disponibilidad: null,
      };
    case 'asignacion':
      return { ...b, asignacion: a.valor, disponibilidad: null };
    case 'contrato':
      if (b.contrato?.id === a.valor?.id) return b;
      return { ...b, contrato: a.valor, servicio: null, disponibilidad: null };
    case 'servicio':
      if (b.servicio?.codigo === a.valor?.codigo) return b;
      return {
        ...b,
        servicio: a.valor,
        recurrencia: { ...b.recurrencia, duracionMin: a.valor?.duracionMin ?? 30 },
        disponibilidad: null,
      };
    case 'recurrencia':
      return { ...b, recurrencia: { ...b.recurrencia, ...a.valor }, disponibilidad: null };
    case 'disponibilidad':
      return { ...b, disponibilidad: a.valor };
    case 'informacion':
      return { ...b, informacion: { ...b.informacion, ...a.valor } };
    case 'demo':
      return { ...b, demo: { ...b.demo, ...a.valor } };
    case 'reemplazar':
      return a.valor;
    default:
      return b;
  }
}

/**
 * Borrador completo hasta el paso de recurrencia para un escenario de demo
 * (paciente Carlos Muñoz, Contributivo, Medicina Interna, contrato CT-0142,
 * servicio 890302C). null si el id no existe.
 */
export function borradorDeEscenario(/** @type {string} */ id) {
  const e = ESCENARIOS.find((x) => x.id === id);
  if (!e) return null;
  const servicio = SERVICIOS.find((s) => s.codigo === '890302C');
  const profesional = e.profesionalId ? PROFESIONALES.find((p) => p.id === e.profesionalId) : null;
  const regimen = REGIMENES.find((r) => r.id === 'CONTRIBUTIVO');
  const especialidad = ESPECIALIDADES.find((x) => x.id === 'MI');
  const contrato = CONTRATOS.find((c) => c.id === 'CT-0142');
  const base = borradorReducer(borradorInicial(HOY_DEMO), { type: 'paciente', valor: PACIENTES[0] });
  return {
    ...base,
    regimen: regimen ? { id: regimen.id, nombre: regimen.nombre } : null,
    especialidad,
    asignacion: e.asignacion === 'fija' && profesional
      ? { modo: /** @type {'fija'} */ ('fija'), profesional: { id: profesional.id, nombre: profesional.nombre } }
      : { modo: /** @type {'automatica'} */ ('automatica'), profesional: null },
    contrato: contrato ? { id: contrato.id, numero: contrato.numero, nombre: contrato.nombre } : null,
    servicio,
    recurrencia: { ...e.recurrencia, duracionMin: servicio?.duracionMin ?? 30 },
  };
}
```

- [ ] **Step 4: Ejecutar y verificar que pasa**

Run: `node --test src/hooks/Multiagendamiento/__tests__/borradorReducer.test.mjs`
Expected: PASS (10 tests). Nota: el tipo literal `'fija'`/`'automatica'` con JSDoc es solo para `tsc`; si `tsc` se queja en Task 19, relajar con `/** @type {any} */`.

- [ ] **Step 5: Commit**

```bash
git add src/hooks/Multiagendamiento
git commit -m "feat(multiagendamiento): reducer del borrador con invalidación de dependientes" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Store de programaciones (idempotente)

**Files:**
- Create: `src/hooks/Multiagendamiento/programacionesStore.js`
- Test: `src/hooks/Multiagendamiento/__tests__/programacionesStore.test.mjs`

**Interfaces:**
- Consumes: `ResultadoFecha` (Task 3).
- Produces: `crearStore(storage?): Store` y el singleton `store`. `Store = { crear(entrada): {programacion, citas, reutilizada}, obtener(id): Programacion|null, citasDe(id): Cita[], listar(): Programacion[], reiniciar(): void }`.
  - `entrada = { clave, paciente:{id,nombre,documento}, servicio:{codigo,nombre}, asignacion:{modo,profesional}, recurrencia, informacion:{finalidad,telefono}, resultados: ResultadoFecha[], creadoEn: 'YYYY-MM-DD', anio: string }`.
  - `Programacion = { id, clave, paciente, servicio, asignacion, recurrencia, informacion, solicitadas, creadas, omitidas, citaIds: string[], conflictos: {fecha,hora,motivo}[], primeraFecha, ultimaFecha, creadoEn }`.
  - `Cita = { id, programacionId, pacienteId, pacienteNombre, servicioCodigo, servicioNombre, profesionalId, profesionalNombre, fecha, hora, horaFin, estado: 'Programada' }`.
  - Id de programación `PRG-${anio}-${NNNN}`; id de cita `${progId}-C${NN}`.
  - Lanza `Error('No hay citas disponibles para crear.')` si ningún resultado es `disponible`.
  - Persistencia: `storage.getItem/setItem('mag-programaciones')` si se pasa `storage`.

- [ ] **Step 1: Tests**

`src/hooks/Multiagendamiento/__tests__/programacionesStore.test.mjs`:
```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearStore } from '../programacionesStore.js';

const r = (fecha, estado, motivo = null, prof = { id: 'med-ana', nombre: 'Dra. Ana Ruiz' }) => ({
  fecha, diaIdx: 1, hora: '07:00', horaFin: '07:30', estado, profesional: estado === 'disponible' ? prof : null, motivo,
});

const entrada = (parche = {}) => ({
  clave: 'borr-1',
  paciente: { id: 'pac-001', nombre: 'Carlos Eduardo Muñoz Sepúlveda', documento: 'CC 463.651.400' },
  servicio: { codigo: '890302C', nombre: 'Consulta de control por especialista' },
  asignacion: { modo: 'fija', profesional: { id: 'med-ana', nombre: 'Dra. Ana Ruiz' } },
  recurrencia: { inicio: '2026-12-15' },
  informacion: { finalidad: 'Control', telefono: '3108429173' },
  resultados: [r('2026-12-15', 'disponible'), r('2026-12-17', 'conflicto', 'fuera-horario'), r('2026-12-22', 'disponible')],
  creadoEn: '2026-12-10',
  anio: '2026',
  ...parche,
});

test('crea una cita independiente por cada fecha disponible y conserva los conflictos', () => {
  const s = crearStore();
  const { programacion, citas, reutilizada } = s.crear(entrada());
  assert.equal(reutilizada, false);
  assert.equal(programacion.id, 'PRG-2026-0001');
  assert.equal(programacion.solicitadas, 3);
  assert.equal(programacion.creadas, 2);
  assert.equal(programacion.omitidas, 1);
  assert.equal(programacion.primeraFecha, '2026-12-15');
  assert.equal(programacion.ultimaFecha, '2026-12-22');
  assert.deepEqual(programacion.conflictos, [{ fecha: '2026-12-17', hora: '07:00', motivo: 'fuera-horario' }]);
  assert.deepEqual(citas.map((c) => c.id), ['PRG-2026-0001-C01', 'PRG-2026-0001-C02']);
  assert.ok(citas.every((c) => c.programacionId === 'PRG-2026-0001' && c.estado === 'Programada'));
  assert.equal(citas[0].profesionalNombre, 'Dra. Ana Ruiz');
  assert.equal(citas[0].pacienteId, 'pac-001');
  assert.equal(citas[0].servicioCodigo, '890302C');
});

test('reintentar con la misma clave no duplica registros', () => {
  const s = crearStore();
  const a = s.crear(entrada());
  const b = s.crear(entrada());
  assert.equal(b.reutilizada, true);
  assert.equal(b.programacion.id, a.programacion.id);
  assert.equal(s.listar().length, 1);
  assert.equal(s.citasDe(a.programacion.id).length, 2);
});

test('claves distintas generan programaciones con consecutivos distintos', () => {
  const s = crearStore();
  s.crear(entrada());
  const { programacion } = s.crear(entrada({ clave: 'borr-2' }));
  assert.equal(programacion.id, 'PRG-2026-0002');
  assert.equal(s.listar().length, 2);
});

test('sin fechas disponibles no se crea nada', () => {
  const s = crearStore();
  assert.throws(() => s.crear(entrada({ resultados: [r('2026-12-15', 'conflicto', 'fuera-horario')] })), /No hay citas disponibles/);
  assert.equal(s.listar().length, 0);
});

test('obtener devuelve la programación y null si no existe', () => {
  const s = crearStore();
  const { programacion } = s.crear(entrada());
  assert.equal(s.obtener(programacion.id).id, programacion.id);
  assert.equal(s.obtener('PRG-0000'), null);
});

test('persiste en el storage y se rehidrata', () => {
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const a = crearStore(storage);
  a.crear(entrada());
  const b = crearStore(storage);
  assert.equal(b.listar().length, 1);
  assert.equal(b.citasDe('PRG-2026-0001').length, 2);
  assert.equal(b.crear(entrada()).reutilizada, true);
});

test('reiniciar vacía el store', () => {
  const s = crearStore();
  s.crear(entrada());
  s.reiniciar();
  assert.equal(s.listar().length, 0);
});

test('un storage con contenido corrupto se ignora', () => {
  const storage = { getItem: () => '{no-json', setItem: () => {} };
  assert.equal(crearStore(storage).listar().length, 0);
});
```

- [ ] **Step 2: Ejecutar y verificar que falla**

Run: `node --test src/hooks/Multiagendamiento/__tests__/programacionesStore.test.mjs`
Expected: FAIL (módulo inexistente).

- [ ] **Step 3: Implementar `programacionesStore.js`**

```js
// @ts-check
// Store en memoria de programaciones y citas (SIMULA la persistencia de un
// backend). Inmutable: cada escritura reemplaza el estado. `crear` es
// idempotente por `clave`: reintentar nunca duplica registros. El espejo en
// sessionStorage mantiene los datos durante la navegación del prototipo.

const CLAVE_STORAGE = 'mag-programaciones';

function estadoVacio() {
  return { secuencia: 0, programaciones: {}, citas: {}, claves: {} };
}

/** @param {{getItem:(k:string)=>string|null,setItem:(k:string,v:string)=>void}|null} [storage] */
export function crearStore(storage = null) {
  let estado = cargar();

  function cargar() {
    if (!storage) return estadoVacio();
    try {
      const crudo = storage.getItem(CLAVE_STORAGE);
      return crudo ? { ...estadoVacio(), ...JSON.parse(crudo) } : estadoVacio();
    } catch {
      return estadoVacio();
    }
  }

  function guardar() {
    try {
      storage?.setItem(CLAVE_STORAGE, JSON.stringify(estado));
    } catch {
      // storage lleno o no disponible: el store sigue funcionando en memoria.
    }
  }

  const citasDe = (/** @type {string} */ id) => (estado.programaciones[id]?.citaIds ?? []).map((cid) => estado.citas[cid]);

  return {
    crear(entrada) {
      const existente = estado.claves[entrada.clave];
      if (existente) {
        return { programacion: estado.programaciones[existente], citas: citasDe(existente), reutilizada: true };
      }
      const disponibles = entrada.resultados.filter((x) => x.estado === 'disponible');
      if (disponibles.length === 0) throw new Error('No hay citas disponibles para crear.');

      const secuencia = estado.secuencia + 1;
      const id = `PRG-${entrada.anio}-${String(secuencia).padStart(4, '0')}`;
      const citas = disponibles.map((x, i) => ({
        id: `${id}-C${String(i + 1).padStart(2, '0')}`,
        programacionId: id,
        pacienteId: entrada.paciente.id,
        pacienteNombre: entrada.paciente.nombre,
        servicioCodigo: entrada.servicio.codigo,
        servicioNombre: entrada.servicio.nombre,
        profesionalId: x.profesional?.id ?? null,
        profesionalNombre: x.profesional?.nombre ?? null,
        fecha: x.fecha,
        hora: x.hora,
        horaFin: x.horaFin,
        estado: /** @type {const} */ ('Programada'),
      }));
      const conflictos = entrada.resultados
        .filter((x) => x.estado === 'conflicto')
        .map((x) => ({ fecha: x.fecha, hora: x.hora, motivo: x.motivo }));
      const programacion = {
        id,
        clave: entrada.clave,
        paciente: entrada.paciente,
        servicio: entrada.servicio,
        asignacion: entrada.asignacion,
        recurrencia: entrada.recurrencia,
        informacion: entrada.informacion,
        solicitadas: entrada.resultados.length,
        creadas: citas.length,
        omitidas: conflictos.length,
        citaIds: citas.map((c) => c.id),
        conflictos,
        primeraFecha: citas[0].fecha,
        ultimaFecha: citas[citas.length - 1].fecha,
        creadoEn: entrada.creadoEn,
      };
      estado = {
        secuencia,
        programaciones: { ...estado.programaciones, [id]: programacion },
        citas: { ...estado.citas, ...Object.fromEntries(citas.map((c) => [c.id, c])) },
        claves: { ...estado.claves, [entrada.clave]: id },
      };
      guardar();
      return { programacion, citas, reutilizada: false };
    },
    obtener: (/** @type {string} */ id) => estado.programaciones[id] ?? null,
    citasDe,
    listar: () => Object.values(estado.programaciones),
    reiniciar() {
      estado = estadoVacio();
      guardar();
    },
  };
}

/** Singleton de la app; en el servidor (SSR) no hay sessionStorage y queda en memoria. */
export const store = crearStore(typeof sessionStorage !== 'undefined' ? sessionStorage : null);
```

- [ ] **Step 4: Ejecutar y verificar que pasa**

Run: `node --test src/hooks/Multiagendamiento/__tests__/programacionesStore.test.mjs`
Expected: PASS (8 tests).

- [ ] **Step 5: Commit**

```bash
git add src/hooks/Multiagendamiento
git commit -m "feat(multiagendamiento): store de programaciones idempotente con sessionStorage" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Servicio (única puerta de la UI)

**Files:**
- Create: `src/hooks/Multiagendamiento/multiagendamientoService.js`
- Test: `src/hooks/Multiagendamiento/__tests__/servicio.test.mjs`

**Interfaces:**
- Consumes: Tasks 1–6.
- Produces (todas `async` salvo indicación):
  - `configurarServicio({ latenciaMs }): void` (síncrona; los tests usan `0`), `hoyISO(): string` (síncrona, devuelve `HOY_DEMO`), `claveBorrador(borrador): string` (síncrona), `reiniciarServicio(): void` (síncrona; vacía store y memoria de demo).
  - `obtenerConfigInstitucional(): {asignacion,horario}`, `obtenerUsuarioActual()`.
  - `buscarPacientes(texto): Paciente[]` (por documento o nombre, sin distinguir mayúsculas/puntos).
  - `listarRegimenes()`, `listarEspecialidades(regimenId): (Especialidad & {profesionales:number})[]`, `listarProfesionales(especialidadId): (Profesional & {disponibilidad:string})[]`, `listarContratos({regimenId}): Contrato[]` (solo vigentes), `listarServicios(contratoId): Servicio[]`, `listarFinalidades(): string[]`.
  - `validarDisponibilidadServicio(borrador): {resultados, resumen}`.
  - `confirmarProgramacion(borrador, { clave }): Promise<{tipo:'creada', programacion, citas, resultado:'completo'|'parcial', reutilizada} | {tipo:'cambio', resultados, resumen} | {tipo:'error', mensaje, reintentable:true}>`.
  - `obtenerProgramacion(id): Programacion|null`, `listarCitasDeProgramacion(id): Cita[]`.
- Reglas de `confirmarProgramacion`: (1) re-valida; si `borrador.demo.cambioDisponibilidad` y esa `clave` aún no consumió el cambio → aplica `aplicarCambioSimulado(resultados, clave)` y marca la clave; (2) si el resultado difiere de `borrador.disponibilidad.resultados` → `{tipo:'cambio'}`; (3) si `borrador.demo.errorCreacion` y esa clave no falló aún → marca y devuelve `{tipo:'error'}`; (4) crea con `store.crear` (idempotente) y devuelve `creada` (`resultado:'completo'` si `omitidas === 0`).

- [ ] **Step 1: Tests**

`src/hooks/Multiagendamiento/__tests__/servicio.test.mjs`:
```js
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { borradorDeEscenario, borradorReducer } from '../borradorReducer.js';
import { firmaDisponibilidad } from '../validaciones.js';
import {
  buscarPacientes, claveBorrador, configurarServicio, confirmarProgramacion, listarCitasDeProgramacion,
  listarContratos, listarEspecialidades, listarProfesionales, listarServicios, obtenerProgramacion,
  reiniciarServicio, validarDisponibilidadServicio,
} from '../multiagendamientoService.js';

beforeEach(() => {
  configurarServicio({ latenciaMs: 0 });
  reiniciarServicio();
});

async function validado(id, parche = {}) {
  let b = borradorDeEscenario(id);
  b = { ...b, ...parche, demo: { ...b.demo, ...(parche.demo ?? {}) } };
  const { resultados, resumen } = await validarDisponibilidadServicio(b);
  return { ...b, disponibilidad: { firma: firmaDisponibilidad(b), resultados, resumen } };
}

test('buscarPacientes por documento y por nombre', async () => {
  assert.equal((await buscarPacientes('463651400')).length, 1);
  assert.equal((await buscarPacientes('463.651.400'))[0].id, 'pac-001');
  assert.equal((await buscarPacientes('rojas'))[0].id, 'pac-002');
  assert.deepEqual(await buscarPacientes('zzzz'), []);
});

test('catálogos: especialidades con conteo, profesionales, contratos vigentes y servicios', async () => {
  const esp = await listarEspecialidades('CONTRIBUTIVO');
  assert.equal(esp.find((e) => e.id === 'MI').profesionales, 3);
  assert.equal(esp.find((e) => e.id === 'DE').profesionales, 0);
  const profs = await listarProfesionales('MI');
  assert.deepEqual(profs.map((p) => p.nombre), ['Dra. Ana Ruiz', 'Dr. Julián Torres', 'Dr. Andrés Mejía']);
  assert.match(profs[0].disponibilidad, /Lun–Vie 07:00–12:00/);
  const contratos = await listarContratos({ regimenId: 'CONTRIBUTIVO' });
  assert.deepEqual(contratos.map((c) => c.id), ['CT-0142']); // CT-0150 está vencido
  const servicios = await listarServicios('CT-0142');
  assert.equal(servicios.length, 4);
  assert.equal(servicios[0].codigo, '890302C');
});

test('claveBorrador es estable para el mismo borrador y cambia si cambian los parámetros', () => {
  const b = borradorDeEscenario('fija-comun');
  assert.equal(claveBorrador(b), claveBorrador({ ...b, disponibilidad: null }));
  assert.notEqual(claveBorrador(b), claveBorrador(borradorReducer(b, { type: 'recurrencia', valor: { dias: [1] } })));
});

test('éxito completo: crea 8 citas y devuelve resultado "completo"', async () => {
  const b = await validado('fija-comun');
  const r = await confirmarProgramacion(b, { clave: claveBorrador(b) });
  assert.equal(r.tipo, 'creada');
  assert.equal(r.resultado, 'completo');
  assert.equal(r.programacion.id, 'PRG-2026-0001');
  assert.equal(r.programacion.creadas, 8);
  assert.equal(r.programacion.omitidas, 0);
  assert.equal(r.programacion.primeraFecha, '2026-12-15');
  assert.equal(r.programacion.ultimaFecha, '2027-01-07');
});

test('éxito parcial: crea 7 y omite 7 con su motivo', async () => {
  const b = await validado('fija-por-dia');
  const r = await confirmarProgramacion(b, { clave: claveBorrador(b) });
  assert.equal(r.tipo, 'creada');
  assert.equal(r.resultado, 'parcial');
  assert.equal(r.programacion.creadas, 7);
  assert.equal(r.programacion.omitidas, 7);
  assert.equal((await listarCitasDeProgramacion(r.programacion.id)).length, 7);
  assert.equal((await obtenerProgramacion(r.programacion.id)).conflictos.length, 7);
});

test('reintentar la misma programación no duplica citas', async () => {
  const b = await validado('fija-comun');
  const clave = claveBorrador(b);
  const a = await confirmarProgramacion(b, { clave });
  const c = await confirmarProgramacion(b, { clave });
  assert.equal(c.programacion.id, a.programacion.id);
  assert.equal(c.reutilizada, true);
  assert.equal((await listarCitasDeProgramacion(a.programacion.id)).length, 8);
});

test('cambio de disponibilidad: primero pide reconfirmar, luego crea con el resultado actualizado', async () => {
  const b = await validado('fija-comun', { demo: { cambioDisponibilidad: true } });
  const clave = claveBorrador(b);
  const r1 = await confirmarProgramacion(b, { clave });
  assert.equal(r1.tipo, 'cambio');
  assert.equal(r1.resumen.disponibles, 7);
  const b2 = { ...b, disponibilidad: { ...b.disponibilidad, resultados: r1.resultados, resumen: r1.resumen } };
  const r2 = await confirmarProgramacion(b2, { clave });
  assert.equal(r2.tipo, 'creada');
  assert.equal(r2.programacion.creadas, 7);
});

test('error de creación: no crea nada y el reintento sí crea', async () => {
  const b = await validado('fija-comun', { demo: { errorCreacion: true } });
  const clave = claveBorrador(b);
  const r1 = await confirmarProgramacion(b, { clave });
  assert.equal(r1.tipo, 'error');
  assert.equal(r1.reintentable, true);
  assert.equal(await obtenerProgramacion('PRG-2026-0001'), null);
  const r2 = await confirmarProgramacion(b, { clave });
  assert.equal(r2.tipo, 'creada');
});

test('sin disponibilidad no se puede crear', async () => {
  const b = await validado('sin-disponibilidad');
  const r = await confirmarProgramacion(b, { clave: claveBorrador(b) });
  assert.equal(r.tipo, 'cambio'); // la revalidación no coincide con lo esperado por la UI (0 disponibles)
});
```

> Nota del último test: con 0 disponibles, `resultados` revalidados **coinciden** con los previos (todos conflicto), así que la regla (2) no aplica y el servicio debe rechazarlo igualmente. Por eso la implementación incluye una guarda: si `disponibles === 0` devuelve `{tipo:'cambio', resultados, resumen}` (la UI ya bloquea este caso; es defensa del servicio). El test lo fija.

- [ ] **Step 2: Ejecutar y verificar que falla**

Run: `node --test src/hooks/Multiagendamiento/__tests__/servicio.test.mjs`
Expected: FAIL (módulo inexistente).

- [ ] **Step 3: Implementar `multiagendamientoService.js`**

```js
// @ts-check
// Única puerta de la UI hacia los datos y las reglas del Multiagendamiento.
// TODO el prototipo es SIMULADO: para conectar un backend real basta
// reimplementar este archivo con la misma firma; la UI no cambia.
import {
  aplicarCambioSimulado, compararResultados, hashTexto, profesionalesElegibles, resumir, validarDisponibilidad,
} from './disponibilidad.js';
import { generarFechas } from './recurrencia.js';
import { disponibilidadReferencial } from './formato.js';
import {
  AGENDA, CONFIG_INSTITUCIONAL_INICIAL, CONTRATOS, ESPECIALIDADES, FINALIDADES, HOY_DEMO,
  PACIENTES, PROFESIONALES, REGIMENES, SERVICIOS, USUARIO_ACTUAL,
} from './mockMultiagendamiento.js';
import { store } from './programacionesStore.js';
import { firmaDisponibilidad } from './validaciones.js';

let latenciaMs = 250;
/** Claves cuyo cambio de disponibilidad / error de creación ya se simuló una vez. */
const cambiosAplicados = new Set();
const fallosAplicados = new Set();

export function configurarServicio(/** @type {{latenciaMs?: number}} */ opciones) {
  if (typeof opciones.latenciaMs === 'number') latenciaMs = opciones.latenciaMs;
}

/** Para pruebas: vacía el store y la memoria de la simulación. */
export function reiniciarServicio() {
  store.reiniciar();
  cambiosAplicados.clear();
  fallosAplicados.clear();
}

const esperar = () => new Promise((resolver) => { setTimeout(resolver, latenciaMs); });

/** "Hoy" fijo del prototipo, para que los escenarios sean reproducibles. */
export function hoyISO() {
  return HOY_DEMO;
}

export function claveBorrador(borrador) {
  return `borr-${hashTexto(firmaDisponibilidad(borrador) + JSON.stringify(borrador.informacion)).toString(36)}`;
}

export async function obtenerConfigInstitucional() {
  await esperar();
  return CONFIG_INSTITUCIONAL_INICIAL;
}

export async function obtenerUsuarioActual() {
  await esperar();
  return USUARIO_ACTUAL;
}

const normalizar = (/** @type {string} */ s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[.\s-]/g, '');

export async function buscarPacientes(/** @type {string} */ texto) {
  await esperar();
  const q = normalizar(texto);
  if (!q) return PACIENTES;
  return PACIENTES.filter((p) => normalizar(p.documento).includes(q) || normalizar(p.nombre).includes(q));
}

export async function listarRegimenes() {
  await esperar();
  return REGIMENES;
}

export async function listarEspecialidades(/** @type {string} */ _regimenId) {
  await esperar();
  return ESPECIALIDADES.map((e) => ({
    ...e,
    profesionales: PROFESIONALES.filter((p) => p.especialidadId === e.id && p.activo).length,
  }));
}

export async function listarProfesionales(/** @type {string} */ especialidadId) {
  await esperar();
  return PROFESIONALES
    .filter((p) => p.especialidadId === especialidadId && p.activo)
    .map((p) => ({ ...p, disponibilidad: disponibilidadReferencial(p) }));
}

export async function listarContratos(/** @type {{regimenId: string}} */ { regimenId }) {
  await esperar();
  return CONTRATOS.filter((c) => c.regimenId === regimenId && c.vigente);
}

export async function listarServicios(/** @type {string} */ contratoId) {
  await esperar();
  return SERVICIOS.filter((s) => s.contratoIds.includes(contratoId));
}

export async function listarFinalidades() {
  await esperar();
  return FINALIDADES;
}

function calcular(borrador) {
  const candidatas = generarFechas(borrador.recurrencia);
  return validarDisponibilidad({
    candidatas,
    modo: borrador.asignacion.modo,
    profesionales: profesionalesElegibles(borrador.asignacion, borrador.especialidad?.id, PROFESIONALES),
    agenda: AGENDA,
    servicioCodigo: borrador.servicio?.codigo,
    pacienteId: borrador.paciente?.id,
  });
}

export async function validarDisponibilidadServicio(borrador) {
  await esperar();
  return calcular(borrador);
}

/**
 * Revalida y crea las citas. Ver el plan (Task 7) para las 4 reglas.
 * @returns {Promise<any>}
 */
export async function confirmarProgramacion(borrador, /** @type {{clave: string}} */ { clave }) {
  await esperar();
  let { resultados } = calcular(borrador);
  if (borrador.demo?.cambioDisponibilidad && !cambiosAplicados.has(clave)) {
    cambiosAplicados.add(clave);
    resultados = aplicarCambioSimulado(resultados, clave);
  }
  const resumen = resumir(resultados);
  const previos = borrador.disponibilidad?.resultados ?? [];
  if (resumen.disponibles === 0 || !compararResultados(previos, resultados)) {
    return { tipo: 'cambio', resultados, resumen };
  }
  if (borrador.demo?.errorCreacion && !fallosAplicados.has(clave)) {
    fallosAplicados.add(clave);
    return {
      tipo: 'error',
      mensaje: 'El servicio de agenda no respondió. No se creó ninguna cita.',
      reintentable: true,
    };
  }
  const { programacion, citas, reutilizada } = store.crear({
    clave,
    paciente: { id: borrador.paciente.id, nombre: borrador.paciente.nombre, documento: `${borrador.paciente.tipoDoc} ${borrador.paciente.documento}` },
    servicio: { codigo: borrador.servicio.codigo, nombre: borrador.servicio.nombre },
    asignacion: borrador.asignacion,
    recurrencia: borrador.recurrencia,
    informacion: borrador.informacion,
    resultados,
    creadoEn: hoyISO(),
    anio: hoyISO().slice(0, 4),
  });
  return {
    tipo: 'creada', programacion, citas, reutilizada, resultado: programacion.omitidas === 0 ? 'completo' : 'parcial',
  };
}

export async function obtenerProgramacion(/** @type {string} */ id) {
  await esperar();
  return store.obtener(id);
}

export async function listarCitasDeProgramacion(/** @type {string} */ id) {
  await esperar();
  return store.citasDe(id);
}
```

- [ ] **Step 4: Ejecutar y verificar que pasa**

Run: `node --test src/hooks/Multiagendamiento/__tests__/servicio.test.mjs`
Expected: PASS (9 tests).

- [ ] **Step 5: Correr la suite completa de la feature y el chequeo de tipos**

Run: `node --test "src/hooks/Multiagendamiento/**/*.test.mjs"`
Expected: todos PASS.

Run (desde la raíz; ajusta si algún `tsc` se queja solo por los tipos literales de JSDoc, usando `/** @type {any} */` puntual):
`npx -y -p typescript tsc --allowJs --noEmit --strict --target es2022 --module esnext --moduleResolution bundler --skipLibCheck --lib es2022,dom src/hooks/Multiagendamiento/fechasISO.js src/hooks/Multiagendamiento/recurrencia.js src/hooks/Multiagendamiento/disponibilidad.js src/hooks/Multiagendamiento/formato.js src/hooks/Multiagendamiento/validaciones.js src/hooks/Multiagendamiento/programacionesStore.js`
Expected: sin errores (corregir anotaciones si los hay; no cambiar comportamiento).

- [ ] **Step 6: Commit**

```bash
git add src/hooks/Multiagendamiento
git commit -m "feat(multiagendamiento): servicio async con revalidación, idempotencia y errores simulados" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

# FASE 2 — Ruta, shell del asistente y cobertura

> Antes de empezar la Fase 2, leer `node_modules/next/dist/docs/` la sección de App Router/`useSearchParams` (AGENTS.md: esta versión de Next tiene cambios). Los componentes cliente llevan `'use client'`.

### Task 8: Hook del asistente + carga async

**Files:**
- Create: `src/hooks/Multiagendamiento/useCargaAsync.js`
- Create: `src/hooks/Multiagendamiento/useMultiagendamiento.js`

**Interfaces:**
- Consumes: Tasks 4–7.
- Produces `useCargaAsync(cargar: () => Promise<T>, clave: string): { datos: T|null, cargando: boolean, error: unknown }`.
- Produces `useMultiagendamiento({ hoy }): Asistente` con
  `Asistente = { borrador, pasoIdx, paso (PASOS[pasoIdx]), aviso: string|null, resultado: null | {tipo:'exito'|'parcial'|'error', programacion?, citas?, mensaje?}, enviando: boolean, cambio: null | {antes: Resumen, despues: Resumen}, actualizar(accion), irA(idx), alcanzable(idx): boolean, puede: boolean, continuar(), atras(), aplicarEscenario(id), confirmar(): Promise<void>, volverAModificar(), reiniciar(), cerrarAviso() }`.
  - `actualizar(accion)` aplica `borradorReducer` y, si el cambio restablece selecciones, fija `aviso = textoInvalidacion(...)`.
  - `alcanzable(i)` = todos los pasos anteriores cumplen `puedeContinuar`.
  - `confirmar()` llama `confirmarProgramacion(borrador, {clave: claveBorrador(borrador)})`: `creada` → `resultado {tipo: 'exito'|'parcial'}`; `cambio` → actualiza `borrador.disponibilidad` (nueva firma igual) y `cambio = {antes, despues}` (se queda en Resumen); `error` → `resultado {tipo:'error', mensaje}`.

- [ ] **Step 1: Implementar `useCargaAsync.js`**

```js
'use client';

import { useEffect, useState } from 'react';

/**
 * Carga asíncrona identificada por `clave`: al cambiar la clave vuelve a
 * cargar y mientras tanto `datos` es null. Descarta respuestas de claves viejas.
 * `cargar` suele ser un closure nuevo en cada render: por eso la dependencia
 * del efecto es solo `clave`.
 */
export function useCargaAsync(cargar, clave) {
  const [estado, setEstado] = useState({ clave: null, datos: null, error: null });

  useEffect(() => {
    let cancelado = false;
    cargar()
      .then((datos) => { if (!cancelado) setEstado({ clave, datos, error: null }); })
      .catch((error) => { if (!cancelado) setEstado({ clave, datos: null, error }); });
    return () => { cancelado = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  const vigente = estado.clave === clave;
  return {
    datos: vigente ? estado.datos : null,
    cargando: !vigente,
    error: vigente ? estado.error : null,
  };
}
```

- [ ] **Step 2: Implementar `useMultiagendamiento.js`**

```js
'use client';

import { useCallback, useState } from 'react';
import { borradorDeEscenario, borradorInicial, borradorReducer } from './borradorReducer';
import { claveBorrador, confirmarProgramacion } from './multiagendamientoService';
import { PASOS } from './pasos';
import { puedeContinuar, textoInvalidacion } from './validaciones';

function estadoInicial(hoy) {
  return {
    borrador: borradorInicial(hoy), pasoIdx: 0, aviso: null, resultado: null, enviando: false, cambio: null,
  };
}

// Estado del asistente. El borrador se actualiza con el reducer puro
// (borradorReducer) dentro de un único setState funcional, para que el aviso
// de "se restablecieron…" se calcule con el estado más reciente sin efectos.
export function useMultiagendamiento({ hoy }) {
  const [estado, setEstado] = useState(() => estadoInicial(hoy));
  const { borrador, pasoIdx } = estado;
  const ctx = { hoy };

  const actualizar = useCallback((accion) => {
    setEstado((prev) => {
      const siguiente = borradorReducer(prev.borrador, accion);
      if (siguiente === prev.borrador) return prev;
      const aviso = textoInvalidacion(prev.borrador, siguiente);
      return { ...prev, borrador: siguiente, aviso: aviso ?? prev.aviso, cambio: null };
    });
  }, []);

  const alcanzable = (idx) => PASOS.slice(0, idx).every((p) => puedeContinuar(p.id, borrador, ctx));
  const puede = puedeContinuar(PASOS[pasoIdx].id, borrador, ctx);

  const irA = (idx) => {
    if (idx < 0 || idx >= PASOS.length || !alcanzable(idx)) return;
    setEstado((prev) => ({ ...prev, pasoIdx: idx, aviso: null }));
  };
  const continuar = () => { if (puede) irA(pasoIdx + 1); };
  const atras = () => irA(pasoIdx - 1);

  const aplicarEscenario = (id) => {
    const b = borradorDeEscenario(id);
    if (!b) return;
    setEstado((prev) => ({
      ...prev,
      borrador: { ...b, demo: prev.borrador.demo },
      pasoIdx: PASOS.findIndex((p) => p.id === 'recurrencia'),
      aviso: null,
      resultado: null,
      cambio: null,
    }));
  };

  const confirmar = async () => {
    setEstado((prev) => ({ ...prev, enviando: true }));
    try {
      const r = await confirmarProgramacion(borrador, { clave: claveBorrador(borrador) });
      setEstado((prev) => {
        if (r.tipo === 'creada') {
          return {
            ...prev,
            enviando: false,
            cambio: null,
            resultado: { tipo: r.resultado === 'completo' ? 'exito' : 'parcial', programacion: r.programacion, citas: r.citas },
          };
        }
        if (r.tipo === 'cambio') {
          return {
            ...prev,
            enviando: false,
            cambio: { antes: prev.borrador.disponibilidad.resumen, despues: r.resumen },
            borrador: { ...prev.borrador, disponibilidad: { ...prev.borrador.disponibilidad, resultados: r.resultados, resumen: r.resumen } },
          };
        }
        return { ...prev, enviando: false, resultado: { tipo: 'error', mensaje: r.mensaje } };
      });
    } catch {
      setEstado((prev) => ({
        ...prev,
        enviando: false,
        resultado: { tipo: 'error', mensaje: 'Ocurrió un error inesperado. No se creó ninguna cita.' },
      }));
    }
  };

  const volverAModificar = () => setEstado((prev) => ({
    ...prev,
    resultado: null,
    cambio: null,
    pasoIdx: PASOS.findIndex((p) => p.id === 'recurrencia'),
  }));
  const reiniciar = () => setEstado(estadoInicial(hoy));
  const cerrarAviso = () => setEstado((prev) => ({ ...prev, aviso: null }));

  return {
    borrador,
    pasoIdx,
    paso: PASOS[pasoIdx],
    aviso: estado.aviso,
    resultado: estado.resultado,
    enviando: estado.enviando,
    cambio: estado.cambio,
    actualizar,
    irA,
    alcanzable,
    puede,
    continuar,
    atras,
    aplicarEscenario,
    confirmar,
    volverAModificar,
    reiniciar,
    cerrarAviso,
  };
}
```

> Imports sin extensión (`./borradorReducer`) porque estos dos archivos los consume el bundler de Next; los módulos de lógica usan `.js` explícito para que `node --test` los resuelva.

- [ ] **Step 3: Lint**

Run: `npx eslint src/hooks/Multiagendamiento`
Expected: sin errores (los tests `.mjs` y `.js` de lógica deben pasar; si el lint marca `@ts-check` o variables sin uso, corregir).

- [ ] **Step 4: Commit**

```bash
git add src/hooks/Multiagendamiento
git commit -m "feat(multiagendamiento): hook del asistente y carga asíncrona" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 9: Ruta, shell de página, estilos base y punto de entrada

**Files:**
- Create: `src/app/programar-cita/multiagendamiento/page.jsx`
- Create: `src/Components/Multiagendamiento/Multiagendamiento/Multiagendamiento.jsx`
- Create: `src/Components/Multiagendamiento/Multiagendamiento/Multiagendamiento.css`
- Create: `src/Components/Multiagendamiento/shared/shared.css`
- Create: `src/Components/Multiagendamiento/Asistente/Asistente.jsx` (stub mínimo en esta tarea)
- Create: `src/Components/Multiagendamiento/Asistente/Asistente.css`
- Modify: `src/Components/ProgramarCita/NuevaCitaDropdown/NuevaCitaDropdown.jsx`

**Interfaces:**
- Produces: `<Asistente />` (sin props; usa `useMultiagendamiento`), el contenedor de ruta `<Multiagendamiento />` que decide entre `<Asistente />` y `<ConsultarProgramacion id=… />` (este último se crea en Task 17; hasta entonces el import se agrega allí).
- `shared.css` define: tokens `:root` de la feature (copiados), reset del shell (`.app`, `.main`, `.content.mag-content`), toast, y las clases compartidas `.mag-card`, `.mag-table`, `.mag-field`, `.mag-section`, `.mag-chips`, `.mag-banner`, `.mag-estado`, `.mag-modal-overlay`, `.mag-modal`.

- [ ] **Step 1: Crear `Multiagendamiento.css`** (tokens + shell)

Copiar **textualmente** de `src/Components/ProgramarCita/ProgramarCita.css` los bloques: `:root{…}`, `html[data-theme="dark"]{…}`, `html[data-contrast="high"]{…}`, `html[data-theme="dark"][data-contrast="high"]{…}` (líneas 1–~95, hasta antes de `*{box-sizing…}`), añadiendo al `:root` estos tokens que ese archivo no trae y que consumen `Tabs`/`ModalHeader`:

```css
  --primary-100:#dbe8fe;
  --status-info-bg:var(--primary-50);
  --status-info-fg:var(--primary-dark);
```
(si ya están, no duplicar). Luego añadir debajo:

```css
*{box-sizing:border-box;}
html,body{margin:0;padding:0;}
body{
  font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";
  background:var(--bg);
  color:var(--ink-900);
  font-size:var(--fs-base);
  -webkit-font-smoothing:antialiased;
}
html[data-theme="dark"] body{background:var(--bg);}
.icon{width:20px;height:20px;display:inline-block;vertical-align:middle;flex-shrink:0;stroke:currentColor;}

.app{display:flex;height:100vh;min-width:768px;overflow:hidden;}
.main{flex:1;display:flex;flex-direction:column;min-width:0;height:100%;overflow:hidden;}
/* Selector compuesto: un .content global suelto pierde contra el de otra
   feature según el orden de carga (ver AGENTS.md / bug de .content). */
.content.mag-content{flex:1;min-height:0;display:flex;padding:16px 24px;overflow:hidden;background:var(--bg);}

/* Toast (mismo patrón que .pc-toast de ProgramarCita) */
.mag-toast{
  position:fixed;left:50%;bottom:24px;transform:translate(-50%,12px);opacity:0;pointer-events:none;
  background:var(--ink-900);color:var(--surface);padding:10px 16px;border-radius:var(--radius);
  display:flex;align-items:center;gap:8px;font-size:var(--fs-base);z-index:var(--z-modal,1000);
  transition:opacity .15s,transform .15s;
}
.mag-toast.show{opacity:1;transform:translate(-50%,0);}
.mag-toast-dot{width:8px;height:8px;border-radius:50%;background:var(--green);}
```
Verificar con `grep -n "z-modal" src/app/globals.css` que el token existe (si no, usar `z-index:1000`).

- [ ] **Step 2: Crear `shared/shared.css`** (reglas reutilizadas por 2+ componentes)

```css
/* Estilos compartidos de Multiagendamiento: una sola vez, importado desde page.jsx. */
.mag-card{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-lg);padding:20px 24px;}
.mag-section{display:flex;flex-direction:column;gap:12px;}
.mag-section + .mag-section{margin-top:20px;}
.mag-section-title{margin:0;font-size:var(--fs-base);font-weight:var(--fw-semibold);color:var(--ink-900);}
.mag-section-sub{margin:0;font-size:var(--fs-sm);color:var(--ink-500);}
.mag-field{display:flex;flex-direction:column;gap:6px;min-width:0;}
.mag-field > label,.mag-label{font-size:var(--fs-base);font-weight:var(--fw-semibold);color:var(--ink-700);}
.mag-req{color:var(--red);margin-left:2px;}
.mag-input{
  height:var(--input-md);padding:0 12px;border:1px solid var(--border);border-radius:var(--radius);
  background:var(--surface);color:var(--ink-900);font:inherit;font-size:var(--fs-base);
}
.mag-input:focus-visible{outline:2px solid var(--primary);outline-offset:1px;}
.mag-input[aria-invalid="true"]{border-color:var(--red);}
.mag-error{font-size:var(--fs-sm);color:var(--red);margin:0;}
.mag-hint{font-size:var(--fs-sm);color:var(--ink-500);margin:0;}
.mag-row{display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start;}
.mag-chips{display:flex;gap:8px;flex-wrap:wrap;}

/* Tabla de selección (pasos de cobertura, profesionales, contratos, servicios) */
.mag-table-wrap{border:1px solid var(--border);border-radius:var(--radius);overflow:auto;background:var(--surface);}
.mag-table{width:100%;border-collapse:collapse;font-size:var(--fs-base);}
.mag-table th{
  position:sticky;top:0;z-index:var(--z-sticky,1);background:var(--table-header-bg);text-align:left;
  padding:10px 14px;font-size:var(--th-fs);font-weight:var(--th-fw);color:var(--th-color);border-bottom:1px solid var(--border);
}
.mag-table td{padding:10px 14px;border-bottom:1px solid var(--border);color:var(--ink-900);vertical-align:middle;}
.mag-table tbody tr:last-child td{border-bottom:0;}
.mag-table .mag-num{text-align:right;}
.mag-table tr.mag-sel{cursor:pointer;}
.mag-table tr.mag-sel:hover td{background:var(--bg);}
.mag-table tr.mag-sel.on td{background:var(--primary-50);}
.mag-table tr.mag-sel:focus-visible{outline:2px solid var(--primary);outline-offset:-2px;}
.mag-radio{accent-color:var(--primary);width:16px;height:16px;margin:0;}
.mag-muted{color:var(--ink-500);}
.mag-strong{font-weight:var(--fw-medium);}

/* Banner informativo / de aviso */
.mag-banner{display:flex;gap:10px;align-items:flex-start;padding:12px 14px;border-radius:var(--radius);font-size:var(--fs-base);border:1px solid var(--border);background:var(--surface);}
.mag-banner .icon{margin-top:1px;}
.mag-banner.info{background:var(--primary-50);border-color:var(--primary-100);color:var(--primary-dark);}
.mag-banner.warn{background:var(--amber-bg);border-color:var(--amber-bg);color:var(--amber-fg);}
.mag-banner.danger{background:var(--red-bg);border-color:var(--red-bg);color:var(--red);}
.mag-banner.success{background:var(--green-bg);border-color:var(--green-bg);color:#0d7a3d;}
.mag-banner-body{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;}
.mag-banner-title{font-weight:var(--fw-semibold);}

/* Estado de pantalla completa (excepciones / resultado) */
.mag-estado{display:flex;flex-direction:column;align-items:center;text-align:center;gap:12px;padding:40px 24px;max-width:560px;margin:0 auto;}
.mag-estado-icon{width:56px;height:56px;border-radius:50%;display:grid;place-items:center;background:var(--gray-bg);color:var(--ink-500);}
.mag-estado-icon .icon{width:28px;height:28px;}
.mag-estado-icon.success{background:var(--green-bg);color:#0d7a3d;}
.mag-estado-icon.warn{background:var(--amber-bg);color:var(--amber-fg);}
.mag-estado-icon.danger{background:var(--red-bg);color:var(--red);}
.mag-estado h3{margin:0;font-size:var(--fs-xl);font-weight:var(--fw-semibold);color:var(--ink-900);}
.mag-estado p{margin:0;color:var(--ink-700);}
.mag-estado-acciones{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:8px;}

/* Modal (búsqueda de paciente) */
.mag-modal-overlay{position:fixed;inset:0;background:rgba(16,24,39,.45);display:grid;place-items:center;z-index:var(--z-modal,1000);padding:24px;}
.mag-modal{background:var(--surface-modal);border-radius:var(--radius-lg);width:min(880px,100%);max-height:calc(100vh - 48px);display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 48px rgba(16,24,39,.28);}
.mag-modal-body{padding:16px 24px 24px;display:flex;flex-direction:column;gap:12px;overflow:auto;min-height:0;}

/* Pares clave–valor de solo lectura */
.mag-ro{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 24px;margin:0;}
.mag-ro > div{display:flex;flex-direction:column;gap:2px;}
.mag-ro dt{font-size:var(--fs-sm);color:var(--ink-500);}
.mag-ro dd{margin:0;font-weight:var(--fw-medium);color:var(--ink-900);}

@media (prefers-reduced-motion: reduce){ .mag-toast{transition:none;} }
```

- [ ] **Step 3: Crear `Asistente.jsx` (stub) y `Asistente.css`**

`Asistente.jsx` en esta tarea solo debe montar el hook y renderizar el título del paso (se completa en Tasks 10–18):
```jsx
'use client';

import './Asistente.css';
import { useMultiagendamiento } from '@/hooks/Multiagendamiento/useMultiagendamiento';
import { hoyISO } from '@/hooks/Multiagendamiento/multiagendamientoService';

export default function Asistente() {
  const asistente = useMultiagendamiento({ hoy: hoyISO() });
  return <div className="mag-card">{asistente.paso.titulo}</div>;
}
```
`Asistente.css`: `.mag-asistente{display:flex;flex:1;min-width:0;min-height:0;gap:16px;}` (se usa desde Task 10).

- [ ] **Step 4: Crear `Multiagendamiento.jsx`**

```jsx
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import './Multiagendamiento.css';
import { initShellChrome } from '@/hooks/Shell/legacy-shell-chrome';
import Sidebar from '@/Components/Sidebar/Sidebar';
import Topbar from '@/Components/Topbar/Topbar';
import Asistente from '../Asistente/Asistente';

const RUTA_AGENDA = '/programar-cita';

// Shell de la ruta /programar-cita/multiagendamiento (spec 2026-12-10):
// Sidebar + Topbar y, en el área de contenido, el asistente de 9 pasos.
// (La pantalla "Consultar programación" se suma en la Task 17.)
export default function Multiagendamiento() {
  const router = useRouter();

  useEffect(() => {
    const limpiar = initShellChrome({ startCollapsed: true });
    return () => limpiar?.();
  }, []);

  return (
    <div className="app">
      <Sidebar />
      <div className="main">
        <Topbar
          section={['Gestión de agenda', { label: 'Programar cita', href: RUTA_AGENDA, onClick: () => router.push(RUTA_AGENDA) }]}
          page="Multiagendamiento"
          user={{ name: 'Camilo Grondona', role: 'Administrador', initials: 'CG' }}
        />
        <div className="content mag-content">
          <Asistente />
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Crear `page.jsx`**

```jsx
import { Suspense } from 'react';
import Multiagendamiento from '@/Components/Multiagendamiento/Multiagendamiento/Multiagendamiento';
import '@/Components/Multiagendamiento/shared/shared.css';

export default function MultiagendamientoPage() {
  // Suspense: la pantalla lee ?programacion= (useSearchParams) en la Task 17.
  return (
    <Suspense fallback={null}>
      <Multiagendamiento />
    </Suspense>
  );
}
```

- [ ] **Step 6: Conectar el ítem del menú split**

En `NuevaCitaDropdown.jsx`: importar `import { useRouter } from 'next/navigation';`, dentro del componente `const router = useRouter();` y reemplazar el `onClick` del ítem Multiagendamiento por:
```jsx
onClick={() => { setOpen(false); router.push('/programar-cita/multiagendamiento'); }}
```
Actualizar el comentario del encabezado: "Multiagendamiento" navega a su propia ruta (ya no es un placeholder).

- [ ] **Step 7: Lint y verificación en el navegador**

Run: `npx eslint src/app/programar-cita src/Components/Multiagendamiento src/Components/ProgramarCita/NuevaCitaDropdown`
Expected: sin errores.

Run: `npm run dev` y abrir `http://localhost:3000/programar-cita`: el chevron de "Agendar cita" → "Multiagendamiento" navega a `/programar-cita/multiagendamiento` y se ve el shell (Sidebar colapsado, Topbar "Gestión de agenda › Programar cita › Multiagendamiento") con la tarjeta "Selecciona el régimen". Si el puerto 3000 está ocupado, usar el que indique la consola.

- [ ] **Step 8: Commit**

```bash
git add src/app/programar-cita src/Components/Multiagendamiento src/Components/ProgramarCita/NuevaCitaDropdown
git commit -m "feat(multiagendamiento): ruta, shell de página y entrada desde Programar cita" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 10: WizardShell, EstadoExcepcion y búsqueda de paciente

**Files:**
- Create: `src/Components/Multiagendamiento/WizardShell/WizardShell.jsx` + `.css`
- Create: `src/Components/Multiagendamiento/EstadoExcepcion/EstadoExcepcion.jsx` + `.css`
- Create: `src/Components/Multiagendamiento/BuscarPacienteModal/BuscarPacienteModal.jsx` + `.css`
- Modify: `src/Components/Multiagendamiento/Asistente/Asistente.jsx`, `Asistente.css`

**Interfaces:**
- Consumes: `useMultiagendamiento` (Task 8), `PASOS`/`BLOQUES`, `validarPaciente`, `buscarPacientes`, `Button`, `Badge`, `ModalHeader`, `SearchField`.
- Produces:
  - `<EstadoExcepcion icono={LuIcon} tono="neutral|warn|danger|success" titulo="…" acciones={[{label, onClick, variant?}]}>{texto}</EstadoExcepcion>` (usa `.mag-estado*`).
  - `<WizardShell paciente pasoIdx alcanzable={(i)=>bool} onIrA={(i)=>void} paso={PASOS[i]} aviso onCerrarAviso footer={{ onAtras, onContinuar, puede, textoContinuar, ocultarAtras, cargando }}>{contenido}</WizardShell>`: riel izquierdo (paciente + bloques/pasos con estado hecho/activo/bloqueado), encabezado con "Paso X de 9" + barra de progreso, cuerpo con scroll, pie fijo Atrás/Continuar.
  - `<BuscarPacienteModal onSeleccionar={(p)=>void} onCerrar={()=>void} />`.

- [ ] **Step 1: `EstadoExcepcion`**

`EstadoExcepcion.jsx`:
```jsx
'use client';

import './EstadoExcepcion.css';
import Button from '@/Components/Button/Button';

// Estado de pantalla (excepción o resultado) con una acción posible.
// Estilos base en Multiagendamiento/shared/shared.css (.mag-estado*).
export default function EstadoExcepcion({
  icono: Icono, tono = 'neutral', titulo, acciones = [], role = 'alert', children,
}) {
  return (
    <div className="mag-estado" role={role}>
      {Icono && (
        <span className={`mag-estado-icon ${tono}`} aria-hidden="true"><Icono className="icon" /></span>
      )}
      <h3>{titulo}</h3>
      {children && <p>{children}</p>}
      {acciones.length > 0 && (
        <div className="mag-estado-acciones">
          {acciones.map((a) => (
            <Button key={a.label} variant={a.variant ?? 'primary'} icon={a.icon} onClick={a.onClick}>{a.label}</Button>
          ))}
        </div>
      )}
    </div>
  );
}
```
`EstadoExcepcion.css`: `/* Todo el estilo vive en shared/shared.css (.mag-estado*). */` más `.mag-estado{flex:1;justify-content:center;}` solo si hace falta centrarlo verticalmente en su contenedor.

- [ ] **Step 2: `WizardShell`**

`WizardShell.jsx`:
```jsx
'use client';

import './WizardShell.css';
import { LuCheck, LuChevronLeft, LuChevronRight, LuLock, LuX } from 'react-icons/lu';
import Button from '@/Components/Button/Button';
import { BLOQUES, PASOS } from '@/hooks/Multiagendamiento/pasos';

function iniciales(nombre = '') {
  return nombre.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
}

// Panel lateral (paciente + navegación por pasos) + área central con encabezado
// de progreso, cuerpo con scroll y pie fijo Atrás/Continuar. Reproduce la
// arquitectura del wizard actual de Nueva cita (NuevaCitaFlow.css).
export default function WizardShell({
  paciente, pasoIdx, alcanzable, onIrA, aviso, onCerrarAviso, footer, children,
}) {
  const paso = PASOS[pasoIdx];
  const progreso = Math.round(((pasoIdx + 1) / PASOS.length) * 100);

  return (
    <div className="mag-wizard">
      <aside className="mag-rail" aria-label="Pasos del asistente">
        {paciente && (
          <div className="mag-rail-paciente">
            <span className="mag-rail-avatar" aria-hidden="true">{iniciales(paciente.nombre)}</span>
            <div className="mag-rail-paciente-txt">
              <strong>{paciente.nombre}</strong>
              <span>{paciente.tipoDoc} {paciente.documento}</span>
              <span>{paciente.aseguradora}</span>
            </div>
          </div>
        )}
        <nav className="mag-rail-nav">
          {BLOQUES.map((b) => (
            <div key={b.id} className="mag-rail-bloque">
              <div className="mag-rail-bloque-t">{b.id}. {b.label}</div>
              <ol className="mag-rail-pasos">
                {PASOS.map((p, i) => {
                  if (p.bloque !== b.id) return null;
                  const activo = i === pasoIdx;
                  const hecho = i < pasoIdx;
                  const habilitado = alcanzable(i);
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        className={`mag-rail-paso${activo ? ' activo' : ''}${hecho ? ' hecho' : ''}`}
                        disabled={!habilitado}
                        aria-current={activo ? 'step' : undefined}
                        onClick={() => onIrA?.(i)}
                      >
                        <span className="mag-rail-dot" aria-hidden="true">
                          {hecho ? <LuCheck className="icon" /> : !habilitado ? <LuLock className="icon" /> : i + 1}
                        </span>
                        {p.label}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </nav>
      </aside>

      <section className="mag-main">
        <header className="mag-main-header">
          <div>
            <h2 className="mag-main-titulo">{paso.titulo}</h2>
            <p className="mag-main-sub">{paso.subtitulo}</p>
          </div>
          <div className="mag-progreso">
            <span className="mag-progreso-txt">Paso {pasoIdx + 1} de {PASOS.length}</span>
            <div className="mag-progreso-barra" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progreso}>
              <span style={{ width: `${progreso}%` }} />
            </div>
          </div>
        </header>

        {aviso && (
          <div className="mag-banner info mag-main-aviso" role="status">
            <div className="mag-banner-body">{aviso}</div>
            <button type="button" className="mag-aviso-x" onClick={onCerrarAviso} aria-label="Cerrar aviso"><LuX className="icon" /></button>
          </div>
        )}

        <div className="mag-main-body">{children}</div>

        <footer className="mag-footer">
          <Button variant="outline" icon={LuChevronLeft} onClick={footer.onAtras} disabled={footer.ocultarAtras || pasoIdx === 0}>
            Atrás
          </Button>
          <Button onClick={footer.onContinuar} disabled={!footer.puede || footer.cargando}>
            {footer.textoContinuar ?? 'Continuar'}
            {!footer.textoContinuar && <LuChevronRight className="icon" aria-hidden="true" />}
          </Button>
        </footer>
      </section>
    </div>
  );
}
```
`WizardShell.css`:
```css
.mag-wizard{display:flex;flex:1;min-width:0;min-height:0;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-lg);overflow:hidden;}
.mag-rail{width:280px;flex-shrink:0;border-right:1px solid var(--border);background:var(--bg);padding:20px 16px;overflow:auto;display:flex;flex-direction:column;gap:20px;}
.mag-rail-paciente{display:flex;gap:12px;align-items:center;padding:12px;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);}
.mag-rail-avatar{width:40px;height:40px;border-radius:50%;background:var(--primary-50);color:var(--primary-dark);display:grid;place-items:center;font-weight:var(--fw-semibold);flex-shrink:0;}
.mag-rail-paciente-txt{display:flex;flex-direction:column;min-width:0;font-size:var(--fs-sm);color:var(--ink-500);}
.mag-rail-paciente-txt strong{font-size:var(--fs-base);font-weight:var(--fw-semibold);color:var(--ink-900);}
.mag-rail-bloque + .mag-rail-bloque{margin-top:12px;}
.mag-rail-bloque-t{font-size:var(--th-secondary-fs);font-weight:var(--th-secondary-fw);color:var(--th-secondary-color);text-transform:var(--th-secondary-tt);letter-spacing:var(--th-secondary-ls);margin-bottom:6px;}
.mag-rail-pasos{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px;}
.mag-rail-paso{display:flex;align-items:center;gap:10px;width:100%;text-align:left;border:0;background:none;padding:7px 8px;border-radius:var(--radius);font:inherit;font-size:var(--fs-base);color:var(--ink-700);cursor:pointer;}
.mag-rail-paso:hover:not(:disabled){background:var(--gray-bg);}
.mag-rail-paso:disabled{color:var(--ink-400);cursor:not-allowed;}
.mag-rail-paso:focus-visible{outline:2px solid var(--primary);outline-offset:1px;}
.mag-rail-paso.activo{background:var(--primary-50);color:var(--primary-dark);font-weight:var(--fw-semibold);}
.mag-rail-dot{width:22px;height:22px;border-radius:50%;border:1px solid var(--border);display:grid;place-items:center;font-size:var(--fs-xs);flex-shrink:0;background:var(--surface);}
.mag-rail-dot .icon{width:12px;height:12px;}
.mag-rail-paso.activo .mag-rail-dot{background:var(--primary);border-color:var(--primary);color:#fff;}
.mag-rail-paso.hecho .mag-rail-dot{background:var(--green-bg);border-color:var(--green-bg);color:#0d7a3d;}

.mag-main{flex:1;min-width:0;display:flex;flex-direction:column;}
.mag-main-header{display:flex;justify-content:space-between;gap:24px;align-items:flex-start;padding:20px 24px 16px;border-bottom:1px solid var(--border);}
.mag-main-titulo{margin:0;font-size:var(--fs-xl);font-weight:var(--fw-semibold);color:var(--ink-900);}
.mag-main-sub{margin:2px 0 0;color:var(--ink-500);}
.mag-progreso{display:flex;flex-direction:column;gap:6px;min-width:180px;align-items:flex-end;}
.mag-progreso-txt{font-size:var(--fs-sm);color:var(--ink-500);}
.mag-progreso-barra{width:180px;height:6px;background:var(--gray-bg);border-radius:6px;overflow:hidden;}
.mag-progreso-barra span{display:block;height:100%;background:var(--primary);border-radius:6px;transition:width .2s;}
.mag-main-aviso{margin:12px 24px 0;align-items:center;}
.mag-aviso-x{border:0;background:none;color:inherit;cursor:pointer;border-radius:8px;padding:2px;display:grid;}
.mag-main-body{flex:1;min-height:0;overflow:auto;padding:20px 24px;display:flex;flex-direction:column;gap:16px;}
.mag-footer{display:flex;justify-content:space-between;gap:12px;padding:12px 24px;border-top:1px solid var(--border);background:var(--surface);}
@media (max-width:1024px){ .mag-rail{width:220px;} .mag-progreso{display:none;} }
@media (prefers-reduced-motion: reduce){ .mag-progreso-barra span{transition:none;} }
```
(Los tokens `--th-secondary-*` ya existen globalmente en `globals.css`.)

- [ ] **Step 3: `BuscarPacienteModal`**

```jsx
'use client';

import { useState } from 'react';
import './BuscarPacienteModal.css';
import { LuSearchX, LuUserX } from 'react-icons/lu';
import Badge from '@/Components/Badge/Badge';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import SearchField from '@/Components/SearchField/SearchField';
import EstadoExcepcion from '../EstadoExcepcion/EstadoExcepcion';
import { buscarPacientes } from '@/hooks/Multiagendamiento/multiagendamientoService';
import { useCargaAsync } from '@/hooks/Multiagendamiento/useCargaAsync';
import { validarPaciente } from '@/hooks/Multiagendamiento/validaciones';

// Búsqueda del paciente por documento o nombre. Maneja los estados
// "paciente no encontrado" y "paciente inactivo" con una acción cada uno.
export default function BuscarPacienteModal({ onSeleccionar, onCerrar }) {
  const [query, setQuery] = useState('');
  const [inactivo, setInactivo] = useState(null);
  const { datos: pacientes, cargando } = useCargaAsync(() => buscarPacientes(query), query);

  function elegir(p) {
    const v = validarPaciente(p);
    if (v.ok) onSeleccionar?.(p);
    else setInactivo(p);
  }

  return (
    <div className="mag-modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onCerrar?.(); }}>
      <div className="mag-modal" role="dialog" aria-modal="true" aria-labelledby="mag-buscar-titulo">
        <ModalHeader title="Buscar afiliado" titleId="mag-buscar-titulo" onClose={onCerrar} closeLabel="Cerrar búsqueda" autoFocusClose />
        <div className="mag-modal-body">
          {inactivo ? (
            <EstadoExcepcion
              icono={LuUserX}
              tono="warn"
              titulo="Paciente inactivo"
              acciones={[{ label: 'Elegir otro paciente', variant: 'outline', onClick: () => setInactivo(null) }]}
            >
              {inactivo.nombre} está inactivo en el sistema y no se le pueden programar citas. Actualiza su estado de afiliación o elige otro paciente.
            </EstadoExcepcion>
          ) : (
            <>
              <SearchField
                value={query}
                onChange={setQuery}
                placeholder="Buscar por número de documento o nombre"
                ariaLabel="Buscar paciente"
                className="mag-buscar-campo"
                autoFocus
              />
              {!cargando && pacientes?.length === 0 ? (
                <EstadoExcepcion
                  icono={LuSearchX}
                  titulo="Paciente no encontrado"
                  acciones={[{ label: 'Limpiar búsqueda', variant: 'outline', onClick: () => setQuery('') }]}
                >
                  No hay afiliados que coincidan con “{query}”. Revisa el documento o prueba con el nombre.
                </EstadoExcepcion>
              ) : (
                <div className="mag-table-wrap">
                  <table className="mag-table">
                    <thead><tr><th>Documento</th><th>Paciente</th><th>Sexo</th><th>Aseguradora</th><th>Estado</th><th aria-label="Acción" /></tr></thead>
                    <tbody>
                      {(pacientes ?? []).map((p) => (
                        <tr key={p.id}>
                          <td>{p.tipoDoc} {p.documento}</td>
                          <td className="mag-strong">{p.nombre}</td>
                          <td>{p.sexo}</td>
                          <td>{p.aseguradora}</td>
                          <td><Badge dot tone={p.estado === 'activo' ? 'success' : 'neutral'}>{p.estado === 'activo' ? 'Activo' : 'Inactivo'}</Badge></td>
                          <td><Button size="sm" variant="outline" onClick={() => elegir(p)}>Seleccionar</Button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
```
`BuscarPacienteModal.css`: `.mag-buscar-campo{width:100%;}`.

- [ ] **Step 4: Completar `Asistente.jsx` con paciente y permisos**

Estados del asistente: sin permisos (bloqueo), sin paciente (tarjeta + modal abierto), asistente. Reemplazar el stub por:
```jsx
'use client';

import { useState } from 'react';
import './Asistente.css';
import { LuLock, LuUserSearch } from 'react-icons/lu';
import { useMultiagendamiento } from '@/hooks/Multiagendamiento/useMultiagendamiento';
import { hoyISO } from '@/hooks/Multiagendamiento/multiagendamientoService';
import { USUARIO_ACTUAL } from '@/hooks/Multiagendamiento/mockMultiagendamiento';
import { validarPermisos } from '@/hooks/Multiagendamiento/validaciones';
import BuscarPacienteModal from '../BuscarPacienteModal/BuscarPacienteModal';
import EstadoExcepcion from '../EstadoExcepcion/EstadoExcepcion';
import WizardShell from '../WizardShell/WizardShell';

export default function Asistente() {
  const a = useMultiagendamiento({ hoy: hoyISO() });
  const [usuario] = useState(USUARIO_ACTUAL);
  const [buscando, setBuscando] = useState(true);

  if (!validarPermisos(usuario)) {
    return (
      <div className="mag-card mag-asistente-estado">
        <EstadoExcepcion icono={LuLock} tono="danger" titulo="Sin permisos para multiagendar" acciones={[{ label: 'Volver a Programar cita', variant: 'outline', onClick: () => { window.location.assign('/programar-cita'); } }]}>
          Tu rol no tiene habilitado el multiagendamiento. Solicita el permiso al administrador de la agenda.
        </EstadoExcepcion>
      </div>
    );
  }

  if (!a.borrador.paciente) {
    return (
      <div className="mag-card mag-asistente-estado">
        <EstadoExcepcion
          icono={LuUserSearch}
          tono="neutral"
          role="status"
          titulo="Selecciona un paciente para comenzar"
          acciones={[{ label: 'Buscar paciente', onClick: () => setBuscando(true) }]}
        >
          El multiagendamiento programa varias citas de un mismo paciente a partir de una recurrencia.
        </EstadoExcepcion>
        {buscando && (
          <BuscarPacienteModal
            onSeleccionar={(p) => { a.actualizar({ type: 'paciente', valor: p }); setBuscando(false); }}
            onCerrar={() => setBuscando(false)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="mag-asistente">
      <WizardShell
        paciente={a.borrador.paciente}
        pasoIdx={a.pasoIdx}
        alcanzable={a.alcanzable}
        onIrA={a.irA}
        aviso={a.aviso}
        onCerrarAviso={a.cerrarAviso}
        footer={{ onAtras: a.atras, onContinuar: a.continuar, puede: a.puede }}
      >
        <div className="mag-card">{a.paso.titulo}</div>
      </WizardShell>
    </div>
  );
}
```
> El permiso se evalúa sobre `USUARIO_ACTUAL`; el `DemoPanel` (Task 18) lo reemplaza por un estado alternable. `Asistente.css`: `.mag-asistente{display:flex;flex:1;min-width:0;min-height:0;} .mag-asistente-estado{flex:1;display:flex;align-items:center;justify-content:center;}`.

- [ ] **Step 5: Lint + verificación en navegador**

Run: `npx eslint src/Components/Multiagendamiento`
Expected: sin errores.

Verificar en `/programar-cita/multiagendamiento`: se abre el modal "Buscar afiliado"; buscar `zzzz` muestra "Paciente no encontrado"; seleccionar Luis Alberto Gómez Prada muestra "Paciente inactivo" con "Elegir otro paciente"; seleccionar Carlos Eduardo Muñoz abre el shell con el riel, "Paso 1 de 9" y los pasos 2–9 bloqueados (candado).

- [ ] **Step 6: Commit**

```bash
git add src/Components/Multiagendamiento
git commit -m "feat(multiagendamiento): shell del asistente, estados de excepción y búsqueda de paciente" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 11: Pasos de cobertura (Régimen, Especialidad, Médico, Contratación, Servicios)

**Files (cada uno con su `.css`, que solo lleva reglas exclusivas):**
- Create: `PasoRegimen/PasoRegimen.jsx`, `PasoEspecialidad/PasoEspecialidad.jsx`, `ModalidadAsignacion/ModalidadAsignacion.jsx`, `PasoMedico/PasoMedico.jsx`, `PasoContratacion/PasoContratacion.jsx`, `PasoServicios/PasoServicios.jsx` (todos bajo `src/Components/Multiagendamiento/`)
- Modify: `Asistente/Asistente.jsx` (renderizar el paso actual)

**Interfaces:** todos los pasos reciben `{ borrador, actualizar, irA }` (+ `config` en `PasoMedico`). Consumen `useCargaAsync` y el servicio. Selección = `actualizar({type, valor})` con estos valores: régimen `{id,nombre}`; especialidad `{id,codigo,nombre}`; asignación `{modo, profesional:{id,nombre}|null}`; contrato `{id,numero,nombre}`; servicio el objeto completo del catálogo.
- `ModalidadAsignacion({ config, valor, onChange })`: con ambas modalidades habilitadas muestra 2 tarjetas radio; con una sola, no muestra decisión (el padre fija el modo).

- [ ] **Step 1: `PasoRegimen`** (tabla con fila expandible)

```jsx
'use client';

import { useState } from 'react';
import './PasoRegimen.css';
import { LuChevronDown, LuChevronRight } from 'react-icons/lu';
import { listarRegimenes } from '@/hooks/Multiagendamiento/multiagendamientoService';
import { useCargaAsync } from '@/hooks/Multiagendamiento/useCargaAsync';

export default function PasoRegimen({ borrador, actualizar }) {
  const { datos } = useCargaAsync(listarRegimenes, 'regimenes');
  const [abierto, setAbierto] = useState(null);
  const elegido = borrador.regimen?.id;

  return (
    <div className="mag-table-wrap">
      <table className="mag-table" aria-label="Regímenes">
        <thead><tr><th style={{ width: 44 }} aria-label="Elegir" /><th style={{ width: 160 }}>Código</th><th>Régimen</th><th style={{ width: 56 }} aria-label="Detalle" /></tr></thead>
        <tbody>
          {(datos ?? []).map((r) => (
            <RegimenFila
              key={r.id}
              r={r}
              seleccionado={elegido === r.id}
              abierto={abierto === r.id}
              onElegir={() => actualizar({ type: 'regimen', valor: { id: r.id, nombre: r.nombre } })}
              onAbrir={() => setAbierto((v) => (v === r.id ? null : r.id))}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RegimenFila({ r, seleccionado, abierto, onElegir, onAbrir }) {
  const Chev = abierto ? LuChevronDown : LuChevronRight;
  return (
    <>
      <tr className={`mag-sel${seleccionado ? ' on' : ''}`} onClick={onElegir}>
        <td><input type="radio" className="mag-radio" name="regimen" checked={seleccionado} onChange={onElegir} aria-label={`Elegir ${r.nombre}`} /></td>
        <td className="mag-muted">{r.id}</td>
        <td className="mag-strong">{r.nombre}</td>
        <td>
          <button
            type="button"
            className="mag-expand"
            aria-expanded={abierto}
            aria-label={`${abierto ? 'Ocultar' : 'Ver'} detalle de ${r.nombre}`}
            onClick={(e) => { e.stopPropagation(); onAbrir(); }}
          ><Chev className="icon" /></button>
        </td>
      </tr>
      {abierto && (
        <tr className="mag-detalle">
          <td />
          <td colSpan={3}>
            <dl className="mag-ro">
              {r.detalle.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
            </dl>
          </td>
        </tr>
      )}
    </>
  );
}
```
`PasoRegimen.css`: `.mag-expand{border:0;background:none;border-radius:8px;width:30px;height:30px;display:grid;place-items:center;color:var(--ink-500);cursor:pointer;} .mag-expand:hover{background:var(--gray-bg);} .mag-expand:focus-visible{outline:2px solid var(--primary);} .mag-detalle td{background:var(--bg);}`

- [ ] **Step 2: `PasoEspecialidad`**

```jsx
'use client';

import { useState } from 'react';
import './PasoEspecialidad.css';
import Badge from '@/Components/Badge/Badge';
import SearchField from '@/Components/SearchField/SearchField';
import { listarEspecialidades } from '@/hooks/Multiagendamiento/multiagendamientoService';
import { useCargaAsync } from '@/hooks/Multiagendamiento/useCargaAsync';

export default function PasoEspecialidad({ borrador, actualizar }) {
  const regimenId = borrador.regimen?.id ?? '';
  const { datos } = useCargaAsync(() => listarEspecialidades(regimenId), `esp-${regimenId}`);
  const [q, setQ] = useState('');
  const texto = q.trim().toLowerCase();
  const filas = (datos ?? []).filter((e) => !texto || e.nombre.toLowerCase().includes(texto) || e.codigo.includes(texto));

  return (
    <>
      <SearchField value={q} onChange={setQ} placeholder="Buscar por nombre o identificador" ariaLabel="Buscar especialidad" className="mag-esp-buscar" />
      <div className="mag-table-wrap">
        <table className="mag-table" aria-label="Especialidades">
          <thead><tr><th style={{ width: 44 }} aria-label="Elegir" /><th style={{ width: 130 }}>ID</th><th>Especialidad</th><th className="mag-num" style={{ width: 200 }}>Profesionales disponibles</th></tr></thead>
          <tbody>
            {filas.map((e) => {
              const on = borrador.especialidad?.id === e.id;
              const elegir = () => actualizar({ type: 'especialidad', valor: { id: e.id, codigo: e.codigo, nombre: e.nombre } });
              return (
                <tr key={e.id} className={`mag-sel${on ? ' on' : ''}`} onClick={elegir}>
                  <td><input type="radio" className="mag-radio" name="especialidad" checked={on} onChange={elegir} aria-label={`Elegir ${e.nombre}`} /></td>
                  <td className="mag-muted">{e.codigo}</td>
                  <td className="mag-strong">{e.nombre}</td>
                  <td className="mag-num"><Badge tone={e.profesionales > 0 ? 'info' : 'neutral'}>{e.profesionales}</Badge></td>
                </tr>
              );
            })}
            {datos && filas.length === 0 && (<tr><td colSpan={4} className="mag-muted">Ninguna especialidad coincide con “{q}”.</td></tr>)}
          </tbody>
        </table>
      </div>
    </>
  );
}
```
`PasoEspecialidad.css`: `.mag-esp-buscar{max-width:420px;}`

- [ ] **Step 3: `ModalidadAsignacion`**

```jsx
'use client';

import './ModalidadAsignacion.css';
import { LuUserRound, LuUsersRound } from 'react-icons/lu';

const OPCIONES = [
  { modo: 'fija', icono: LuUserRound, titulo: 'Profesional específico', texto: 'Todas las citas se asignan al mismo profesional.', clave: 'fija' },
  { modo: 'automatica', icono: LuUsersRound, titulo: 'Asignación automática', texto: 'El sistema elige un profesional elegible según la disponibilidad de cada fecha.', clave: 'automatica' },
];

// Modalidad de asignación del profesional. Las modalidades salen de la
// configuración institucional; con una sola habilitada no se pide decisión
// (el paso la fija) y este control no se muestra.
export default function ModalidadAsignacion({ config, valor, onChange }) {
  const habilitadas = OPCIONES.filter((o) => config.asignacion[o.clave]);
  if (habilitadas.length <= 1) return null;
  return (
    <div className="mag-modalidad" role="radiogroup" aria-label="Modalidad de asignación">
      {habilitadas.map((o) => {
        const Icono = o.icono;
        const on = valor === o.modo;
        return (
          <button
            key={o.modo}
            type="button"
            role="radio"
            aria-checked={on}
            className={`mag-modalidad-op${on ? ' on' : ''}`}
            onClick={() => onChange?.(o.modo)}
          >
            <Icono className="icon" aria-hidden="true" />
            <span className="mag-modalidad-txt"><strong>{o.titulo}</strong><span>{o.texto}</span></span>
          </button>
        );
      })}
    </div>
  );
}
```
`ModalidadAsignacion.css`:
```css
.mag-modalidad{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;}
.mag-modalidad-op{display:flex;gap:12px;align-items:flex-start;text-align:left;padding:14px 16px;border:1px solid var(--border);border-radius:var(--radius-lg);background:var(--surface);cursor:pointer;font:inherit;color:var(--ink-700);}
.mag-modalidad-op:hover{background:var(--bg);}
.mag-modalidad-op:focus-visible{outline:2px solid var(--primary);outline-offset:2px;}
.mag-modalidad-op.on{border-color:var(--primary);background:var(--primary-50);color:var(--primary-dark);}
.mag-modalidad-txt{display:flex;flex-direction:column;gap:2px;}
.mag-modalidad-txt strong{font-weight:var(--fw-semibold);color:var(--ink-900);}
.mag-modalidad-txt span{font-size:var(--fs-sm);color:var(--ink-500);}
```

- [ ] **Step 4: `PasoMedico`**

Reglas: el modo se fija solo si hay una única modalidad habilitada (con handler al montar **no**: usar derivación — el modo efectivo es `config` único si solo hay una; al elegir/continuar se guarda). Implementación sin efectos: el padre calcula `modoEfectivo` y, si `borrador.asignacion.modo` es null y solo hay una modalidad, la tabla/lista mostrada es la de esa modalidad y al interactuar se guarda `modo`. Para la modalidad automática única, se registra al renderizar con un botón "Usar asignación automática" no necesario: se guarda con un `useEffect` que dispara `actualizar` **solo** cuando `modo === null && unica` (no es setState síncrono del propio componente: llama a `actualizar` del hook).

```jsx
'use client';

import { useEffect, useState } from 'react';
import './PasoMedico.css';
import { LuUserX } from 'react-icons/lu';
import SearchField from '@/Components/SearchField/SearchField';
import { listarProfesionales } from '@/hooks/Multiagendamiento/multiagendamientoService';
import { useCargaAsync } from '@/hooks/Multiagendamiento/useCargaAsync';
import EstadoExcepcion from '../EstadoExcepcion/EstadoExcepcion';
import ModalidadAsignacion from '../ModalidadAsignacion/ModalidadAsignacion';

export default function PasoMedico({ borrador, actualizar, config, irA }) {
  const especialidadId = borrador.especialidad?.id ?? '';
  const { datos, cargando } = useCargaAsync(() => listarProfesionales(especialidadId), `prof-${especialidadId}`);
  const [q, setQ] = useState('');

  const habilitadas = ['fija', 'automatica'].filter((m) => config.asignacion[m]);
  const unica = habilitadas.length === 1 ? habilitadas[0] : null;
  const modo = borrador.asignacion.modo ?? unica;

  useEffect(() => {
    if (unica && borrador.asignacion.modo !== unica) {
      actualizar?.({ type: 'asignacion', valor: { modo: unica, profesional: null } });
    }
  }, [unica, borrador.asignacion.modo, actualizar]);

  if (!cargando && datos?.length === 0) {
    return (
      <EstadoExcepcion
        icono={LuUserX}
        tono="warn"
        titulo="Sin profesionales disponibles"
        acciones={[{ label: 'Cambiar especialidad', variant: 'outline', onClick: () => irA?.(1) }]}
      >
        {borrador.especialidad?.nombre} no tiene profesionales disponibles en esta sede. Elige otra especialidad para continuar.
      </EstadoExcepcion>
    );
  }

  const texto = q.trim().toLowerCase();
  const filas = (datos ?? []).filter((p) => !texto || p.nombre.toLowerCase().includes(texto) || p.codigo.toLowerCase().includes(texto));

  return (
    <>
      <ModalidadAsignacion
        config={config}
        valor={modo}
        onChange={(m) => actualizar({ type: 'asignacion', valor: { modo: m, profesional: m === 'fija' ? borrador.asignacion.profesional : null } })}
      />

      {modo === 'automatica' && (
        <div className="mag-banner info" role="note">
          <div className="mag-banner-body">
            <span className="mag-banner-title">El profesional se asigna por fecha</span>
            <span>
              Se elegirá entre {(datos ?? []).map((p) => p.nombre).join(', ')} según su disponibilidad en cada fecha, respetando especialidad, sede y servicio.
              La asignación definitiva se muestra en el resultado de disponibilidad.
            </span>
          </div>
        </div>
      )}

      {modo === 'fija' && (
        <>
          <SearchField value={q} onChange={setQ} placeholder="Buscar por nombre o identificador" ariaLabel="Buscar profesional" className="mag-med-buscar" />
          <div className="mag-table-wrap">
            <table className="mag-table" aria-label="Profesionales">
              <thead><tr><th style={{ width: 44 }} aria-label="Elegir" /><th style={{ width: 120 }}>ID</th><th>Profesional</th><th>Especialidad</th><th>Disponibilidad referencial</th></tr></thead>
              <tbody>
                {filas.map((p) => {
                  const on = borrador.asignacion.profesional?.id === p.id;
                  const elegir = () => actualizar({ type: 'asignacion', valor: { modo: 'fija', profesional: { id: p.id, nombre: p.nombre } } });
                  return (
                    <tr key={p.id} className={`mag-sel${on ? ' on' : ''}`} onClick={elegir}>
                      <td><input type="radio" className="mag-radio" name="profesional" checked={on} onChange={elegir} aria-label={`Elegir ${p.nombre}`} /></td>
                      <td className="mag-muted">{p.codigo}</td>
                      <td className="mag-strong">{p.nombre}</td>
                      <td>{borrador.especialidad?.nombre}</td>
                      <td className="mag-muted">{p.disponibilidad}</td>
                    </tr>
                  );
                })}
                {datos && filas.length === 0 && (<tr><td colSpan={5} className="mag-muted">Ningún profesional coincide con “{q}”.</td></tr>)}
              </tbody>
            </table>
          </div>
          <p className="mag-hint">La disponibilidad es referencial: en este paso no se elige fecha ni hora.</p>
        </>
      )}
    </>
  );
}
```
`PasoMedico.css`: `.mag-med-buscar{max-width:420px;}`

- [ ] **Step 5: `PasoContratacion`**

```jsx
'use client';

import './PasoContratacion.css';
import { fechaLabel } from '@/hooks/Multiagendamiento/fechasISO';
import { AREA, SEDE } from '@/hooks/Multiagendamiento/mockMultiagendamiento';
import { listarContratos } from '@/hooks/Multiagendamiento/multiagendamientoService';
import { useCargaAsync } from '@/hooks/Multiagendamiento/useCargaAsync';

export default function PasoContratacion({ borrador, actualizar }) {
  const regimenId = borrador.regimen?.id ?? '';
  const { datos } = useCargaAsync(() => listarContratos({ regimenId }), `ct-${regimenId}`);
  const p = borrador.paciente;

  return (
    <>
      <dl className="mag-ro mag-card">
        <div><dt>Sede</dt><dd>{SEDE}</dd></div>
        <div><dt>Administradora</dt><dd>{borrador.regimen?.id}</dd></div>
        <div><dt>ID. Afiliado</dt><dd>{p?.documento}</dd></div>
        <div><dt>Área</dt><dd>{AREA}</dd></div>
        <div><dt>Especialidad</dt><dd>{borrador.especialidad?.nombre}</dd></div>
        <div><dt>Régimen</dt><dd>{borrador.regimen?.nombre}</dd></div>
      </dl>
      <div className="mag-table-wrap">
        <table className="mag-table" aria-label="Contratos vigentes">
          <thead><tr><th style={{ width: 44 }} aria-label="Elegir" /><th style={{ width: 100 }}>ID</th><th style={{ width: 120 }}>N° contrato</th><th>Contrato</th><th style={{ width: 160 }}>Vigente hasta</th></tr></thead>
          <tbody>
            {(datos ?? []).map((c) => {
              const on = borrador.contrato?.id === c.id;
              const elegir = () => actualizar({ type: 'contrato', valor: { id: c.id, numero: c.numero, nombre: c.nombre } });
              return (
                <tr key={c.id} className={`mag-sel${on ? ' on' : ''}`} onClick={elegir}>
                  <td><input type="radio" className="mag-radio" name="contrato" checked={on} onChange={elegir} aria-label={`Elegir contrato ${c.numero}`} /></td>
                  <td className="mag-muted">{c.id}</td>
                  <td>{c.numero}</td>
                  <td className="mag-strong">{c.nombre}</td>
                  <td>{fechaLabel(c.vigenciaHasta)}</td>
                </tr>
              );
            })}
            {datos?.length === 0 && (<tr><td colSpan={5} className="mag-muted">No hay contratos vigentes para este régimen.</td></tr>)}
          </tbody>
        </table>
      </div>
    </>
  );
}
```
`PasoContratacion.css`: `.mag-ro.mag-card{padding:16px 20px;}`

- [ ] **Step 6: `PasoServicios`** (selección única + servicio no habilitado)

```jsx
'use client';

import { useState } from 'react';
import './PasoServicios.css';
import { LuTriangleAlert } from 'react-icons/lu';
import Badge from '@/Components/Badge/Badge';
import SearchField from '@/Components/SearchField/SearchField';
import { moneda } from '@/hooks/Multiagendamiento/formato';
import { listarServicios } from '@/hooks/Multiagendamiento/multiagendamientoService';
import { useCargaAsync } from '@/hooks/Multiagendamiento/useCargaAsync';
import { validarServicio } from '@/hooks/Multiagendamiento/validaciones';

export default function PasoServicios({ borrador, actualizar }) {
  const contratoId = borrador.contrato?.id ?? '';
  const { datos } = useCargaAsync(() => listarServicios(contratoId), `sv-${contratoId}`);
  const [q, setQ] = useState('');
  const texto = q.trim().toLowerCase();
  const filas = (datos ?? []).filter((s) => !texto || s.nombre.toLowerCase().includes(texto) || s.codigo.toLowerCase().includes(texto));
  const noHabilitado = borrador.servicio && !validarServicio(borrador.servicio);

  return (
    <>
      <SearchField value={q} onChange={setQ} placeholder="Buscar por nombre o código" ariaLabel="Buscar servicio" className="mag-sv-buscar" />
      <div className="mag-table-wrap">
        <table className="mag-table" aria-label="Servicios contratados">
          <thead><tr><th style={{ width: 44 }} aria-label="Elegir" /><th style={{ width: 130 }}>Código</th><th>Servicio</th><th style={{ width: 110 }}>Duración</th><th className="mag-num" style={{ width: 130 }}>Tarifa</th></tr></thead>
          <tbody>
            {filas.map((s) => {
              const on = borrador.servicio?.codigo === s.codigo;
              const elegir = () => actualizar({ type: 'servicio', valor: s });
              return (
                <tr key={s.codigo} className={`mag-sel${on ? ' on' : ''}`} onClick={elegir}>
                  <td><input type="radio" className="mag-radio" name="servicio" checked={on} onChange={elegir} aria-label={`Elegir ${s.nombre}`} /></td>
                  <td className="mag-muted">{s.codigo}</td>
                  <td className="mag-strong">
                    {s.nombre}{' '}
                    {!s.multiagendamiento && <Badge tone="warn">No habilitado para multiagendamiento</Badge>}
                  </td>
                  <td>{s.duracionMin} min</td>
                  <td className="mag-num">{moneda(s.tarifa)}</td>
                </tr>
              );
            })}
            {datos && filas.length === 0 && (<tr><td colSpan={5} className="mag-muted">Ningún servicio coincide con “{q}”.</td></tr>)}
          </tbody>
        </table>
      </div>
      {noHabilitado && (
        <div className="mag-banner warn" role="alert">
          <LuTriangleAlert className="icon" aria-hidden="true" />
          <div className="mag-banner-body">
            <span className="mag-banner-title">Servicio no habilitado para multiagendamiento</span>
            <span>“{borrador.servicio.nombre}” solo se puede agendar de forma individual. Elige otro servicio para continuar.</span>
          </div>
        </div>
      )}
      <p className="mag-hint">Una programación admite un único servicio.</p>
    </>
  );
}
```
`PasoServicios.css`: `.mag-sv-buscar{max-width:420px;}`

- [ ] **Step 7: Renderizar los pasos desde `Asistente.jsx`**

Añadir imports de los 5 pasos, `CONFIG_INSTITUCIONAL_INICIAL`, y un mapa (con `config` en estado: `const [config] = useState(CONFIG_INSTITUCIONAL_INICIAL);` — el DemoPanel lo vuelve alternable en Task 18):
```jsx
function contenidoPaso(a, config) {
  const props = { borrador: a.borrador, actualizar: a.actualizar, irA: a.irA, config };
  switch (a.paso.id) {
    case 'regimen': return <PasoRegimen {...props} />;
    case 'especialidad': return <PasoEspecialidad {...props} />;
    case 'medico': return <PasoMedico {...props} />;
    case 'contratacion': return <PasoContratacion {...props} />;
    case 'servicios': return <PasoServicios {...props} />;
    default: return <div className="mag-card">{a.paso.titulo}</div>;
  }
}
```
y usar `{contenidoPaso(a, config)}` como hijo de `<WizardShell>`.

- [ ] **Step 8: Lint y recorrido manual**

Run: `npx eslint src/Components/Multiagendamiento`
Expected: sin errores.

Recorrer en el navegador: elegir Contributivo (expandir fila de detalle) → Medicina Interna (3 profesionales; buscar `cardio` filtra) → Médico: alternar entre específico y automático (el banner lista a los 3); con Dermatología aparece "Sin profesionales disponibles" y "Cambiar especialidad" vuelve al paso 2 → Contratación (CT-0142; el vencido CT-0150 no aparece) → Servicios: elegir `897011` muestra el banner de "no habilitado" y bloquea Continuar; `890302C` habilita Continuar. Volver al paso 1 y cambiar de régimen: aparece el aviso "Se restablecieron: la especialidad, el profesional, el contrato y el servicio." y los pasos siguientes vuelven a bloquearse.

- [ ] **Step 9: Commit**

```bash
git add src/Components/Multiagendamiento
git commit -m "feat(multiagendamiento): pasos de cobertura (régimen, especialidad, médico, contrato, servicio)" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

# FASE 3 — Recurrencia y disponibilidad

### Task 12: Componentes de recurrencia y paso Recurrencia

**Files:**
- Create: `SelectorFrecuencia/`, `SelectorDias/`, `SelectorHorarios/`, `ResumenRecurrencia/`, `PasoRecurrencia/` (cada uno `.jsx` + `.css`, bajo `src/Components/Multiagendamiento/`)
- Modify: `Asistente/Asistente.jsx`

**Interfaces:**
- `SelectorFrecuencia({ intervalo, onChange, error })`: tarjetas de frecuencia (solo "Semanal" activa; "Diaria"/"Mensual" deshabilitadas con texto "Próximamente") + campo "Repetir cada [n] semana(s)" (`input type="number" min=1 max=8`, `onChange(n)` con número o `NaN`).
- `SelectorDias({ dias, onChange, error })`: 7 botones `aria-pressed` con nombre completo; `onChange(nuevoArray ordenado)`.
- `SelectorHorarios({ horario, dias, duracionMin, config, onChange, errores })`: si ambas modalidades habilitadas → `ChipFilter variant="segmented"` "Horario común"/"Horario por día"; con una sola, esa directo. `comun`: un `<input type="time" step="300">`. `por-dia`: un campo por cada día seleccionado (si no hay días: mensaje "Selecciona primero los días de atención"). Siempre muestra "Duración del servicio: N min (hora de fin: HH:mm)". `onChange(nuevoHorarioCfg)`.
- `ResumenRecurrencia({ recurrencia, servicio })`: frase del resumen compacto (`textoFrecuencia · listaDias · textoHorario · textoPeriodo`) y `Badge` "≈ N fechas candidatas" calculado con `contarFechas` (actualización en vivo); si la configuración es incompleta muestra "Completa la configuración para estimar las fechas".
- `PasoRecurrencia({ borrador, actualizar, config, hoy })`: 4 secciones A Frecuencia, B Días, C Horarios, D Periodo (`ChipFilter` segmented "Por fecha"/"Por cantidad de citas", `DatePicker` para inicial y final, `input number` para cantidad) + `ResumenRecurrencia`. Usa `validarRecurrencia(borrador.recurrencia, hoy)` para mostrar errores **solo en campos tocados** (estado local `tocado`, objeto de booleans; `onBlur`/cambio lo marca) — pero Continuar queda deshabilitado por `puedeContinuar` desde el inicio.

- [ ] **Step 1: `SelectorDias`**

```jsx
'use client';

import './SelectorDias.css';
import { DIAS_CORTO, DIAS_NOMBRE } from '@/hooks/Multiagendamiento/fechasISO';

export default function SelectorDias({ dias, onChange, error }) {
  function alternar(i) {
    const siguiente = dias.includes(i) ? dias.filter((d) => d !== i) : [...dias, i].sort((a, b) => a - b);
    onChange?.(siguiente);
  }
  return (
    <div className="mag-field">
      <div className="mag-dias" role="group" aria-label="Días de atención">
        {DIAS_NOMBRE.map((nombre, i) => (
          <button
            key={nombre}
            type="button"
            className={`mag-dia${dias.includes(i) ? ' on' : ''}`}
            aria-pressed={dias.includes(i)}
            aria-label={nombre}
            onClick={() => alternar(i)}
          >
            <span className="mag-dia-corto">{DIAS_CORTO[i]}</span>
            <span className="mag-dia-largo">{nombre}</span>
          </button>
        ))}
      </div>
      {error && <p className="mag-error" role="alert">{error}</p>}
    </div>
  );
}
```
`SelectorDias.css`:
```css
.mag-dias{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px;}
.mag-dia{display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 4px;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);color:var(--ink-700);cursor:pointer;font:inherit;}
.mag-dia:hover{background:var(--bg);}
.mag-dia:focus-visible{outline:2px solid var(--primary);outline-offset:2px;}
.mag-dia.on{background:var(--primary);border-color:var(--primary);color:#fff;}
.mag-dia-corto{font-weight:var(--fw-semibold);}
.mag-dia-largo{font-size:var(--fs-xs);opacity:.8;}
```

- [ ] **Step 2: `SelectorFrecuencia`**

```jsx
'use client';

import './SelectorFrecuencia.css';
import { LuCalendarDays } from 'react-icons/lu';

const FRECUENCIAS = [
  { id: 'semanal', label: 'Semanal', activa: true },
  { id: 'diaria', label: 'Diaria', activa: false },
  { id: 'mensual', label: 'Mensual', activa: false },
];

// MVP: solo frecuencia semanal; las demás se muestran deshabilitadas.
export default function SelectorFrecuencia({ intervalo, onChange, error }) {
  return (
    <div className="mag-frecuencia">
      <div className="mag-frec-opciones" role="radiogroup" aria-label="Frecuencia de repetición">
        {FRECUENCIAS.map((f) => (
          <button key={f.id} type="button" role="radio" aria-checked={f.activa} disabled={!f.activa} className={`mag-frec-op${f.activa ? ' on' : ''}`}>
            <LuCalendarDays className="icon" aria-hidden="true" />
            {f.label}
            {!f.activa && <span className="mag-frec-pronto">Próximamente</span>}
          </button>
        ))}
      </div>
      <div className="mag-field mag-frec-intervalo">
        <label htmlFor="mag-intervalo">Repetir cada (semanas)</label>
        <input
          id="mag-intervalo"
          className="mag-input"
          type="number"
          min={1}
          max={8}
          step={1}
          value={Number.isNaN(intervalo) ? '' : intervalo}
          aria-invalid={!!error}
          onChange={(e) => onChange?.(e.target.value === '' ? Number.NaN : Number(e.target.value))}
        />
        {error ? <p className="mag-error" role="alert">{error}</p> : <p className="mag-hint">1 = cada semana, 2 = cada dos semanas…</p>}
      </div>
    </div>
  );
}
```
`SelectorFrecuencia.css`:
```css
.mag-frecuencia{display:flex;gap:24px;flex-wrap:wrap;align-items:flex-start;}
.mag-frec-opciones{display:flex;gap:8px;flex-wrap:wrap;}
.mag-frec-op{display:flex;align-items:center;gap:8px;padding:9px 14px;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);font:inherit;color:var(--ink-700);}
.mag-frec-op.on{border-color:var(--primary);background:var(--primary-50);color:var(--primary-dark);font-weight:var(--fw-semibold);}
.mag-frec-op:disabled{color:var(--ink-400);cursor:not-allowed;}
.mag-frec-pronto{font-size:var(--fs-xs);color:var(--ink-400);}
.mag-frec-intervalo{width:200px;}
```

- [ ] **Step 3: `SelectorHorarios`**

```jsx
'use client';

import './SelectorHorarios.css';
import ChipFilter from '@/Components/ChipFilter/ChipFilter';
import { DIAS_NOMBRE, sumarMinutos } from '@/hooks/Multiagendamiento/fechasISO';

// Horario común (misma hora para todas las fechas) u horario por día. Las
// modalidades salen de la configuración institucional; con una sola
// habilitada se muestra directa, sin pedir decisión.
export default function SelectorHorarios({ horario, dias, duracionMin, config, onChange, errores = {} }) {
  const habilitadas = ['comun', 'por-dia'].filter((m) => (m === 'comun' ? config.horario.comun : config.horario.porDia));
  const modo = habilitadas.includes(horario.modo) ? horario.modo : habilitadas[0];

  function cambiarModo(m) {
    if (m === 'comun') onChange?.({ modo: 'comun', hora: horario.modo === 'comun' ? horario.hora : '' });
    else onChange?.({ modo: 'por-dia', horas: horario.modo === 'por-dia' ? horario.horas : {} });
  }
  const fin = (hora) => (hora ? sumarMinutos(hora, duracionMin) : '—');

  return (
    <div className="mag-horarios">
      {habilitadas.length > 1 && (
        <div className="chip-group segmented" role="group" aria-label="Modalidad de horario">
          <ChipFilter variant="segmented" active={modo === 'comun'} aria-pressed={modo === 'comun'} onClick={() => cambiarModo('comun')}>Horario común</ChipFilter>
          <ChipFilter variant="segmented" active={modo === 'por-dia'} aria-pressed={modo === 'por-dia'} onClick={() => cambiarModo('por-dia')}>Horario por día</ChipFilter>
        </div>
      )}

      {modo === 'comun' ? (
        <div className="mag-field mag-hora-campo">
          <label htmlFor="mag-hora-comun">Hora de inicio<span className="mag-req">*</span></label>
          <input
            id="mag-hora-comun"
            className="mag-input"
            type="time"
            step={300}
            value={horario.modo === 'comun' ? horario.hora : ''}
            aria-invalid={!!errores.hora}
            onChange={(e) => onChange?.({ modo: 'comun', hora: e.target.value })}
          />
          {errores.hora && <p className="mag-error" role="alert">{errores.hora}</p>}
          <p className="mag-hint">Termina a las {fin(horario.modo === 'comun' ? horario.hora : '')}</p>
        </div>
      ) : (
        <div className="mag-horas-dia">
          {dias.length === 0 && <p className="mag-hint">Selecciona primero los días de atención.</p>}
          {dias.map((d) => {
            const hora = horario.modo === 'por-dia' ? (horario.horas?.[d] ?? '') : '';
            return (
              <div key={d} className="mag-field mag-hora-campo">
                <label htmlFor={`mag-hora-${d}`}>{DIAS_NOMBRE[d]}<span className="mag-req">*</span></label>
                <input
                  id={`mag-hora-${d}`}
                  className="mag-input"
                  type="time"
                  step={300}
                  value={hora}
                  aria-invalid={!!errores.horas?.[d]}
                  onChange={(e) => onChange?.({ modo: 'por-dia', horas: { ...(horario.modo === 'por-dia' ? horario.horas : {}), [d]: e.target.value } })}
                />
                {errores.horas?.[d] ? <p className="mag-error" role="alert">{errores.horas[d]}</p> : <p className="mag-hint">Termina a las {fin(hora)}</p>}
              </div>
            );
          })}
        </div>
      )}
      <p className="mag-hint">Duración del servicio: {duracionMin} min (la define el servicio elegido).</p>
    </div>
  );
}
```
`SelectorHorarios.css`:
```css
.mag-horarios{display:flex;flex-direction:column;gap:12px;}
.mag-horas-dia{display:flex;gap:16px;flex-wrap:wrap;}
.mag-hora-campo{width:180px;}
```
(El contenedor `.chip-group.segmented` no es parte del componente `ChipFilter`; ver AGENTS.md "Chips de filtro": declarar su estilo en `shared.css`.) Añadir a `shared/shared.css`:
```css
.chip-group{display:inline-flex;gap:8px;flex-wrap:wrap;}
.chip-group.segmented{gap:2px;padding:3px;background:var(--gray-bg);border:1px solid var(--border);border-radius:24px;align-self:flex-start;}
```

- [ ] **Step 4: `ResumenRecurrencia`**

```jsx
'use client';

import './ResumenRecurrencia.css';
import { LuListChecks } from 'react-icons/lu';
import Badge from '@/Components/Badge/Badge';
import { listaDias, textoFrecuencia, textoHorario, textoPeriodo } from '@/hooks/Multiagendamiento/formato';
import { contarFechas } from '@/hooks/Multiagendamiento/recurrencia';

// Resumen compacto de la recurrencia + conteo en vivo de fechas candidatas.
export default function ResumenRecurrencia({ recurrencia, servicio }) {
  const n = contarFechas(recurrencia);
  const completa = n > 0;
  return (
    <div className="mag-resumen-rec" aria-live="polite">
      <LuListChecks className="icon" aria-hidden="true" />
      <div className="mag-resumen-rec-txt">
        {completa ? (
          <>
            <strong>{textoFrecuencia(recurrencia.intervaloSemanas)} · {listaDias(recurrencia.dias)}</strong>
            <span>{textoHorario(recurrencia)} · {textoPeriodo(recurrencia)}</span>
            {servicio && <span className="mag-muted">{servicio.nombre} · {servicio.duracionMin} min</span>}
          </>
        ) : (
          <span>Completa la configuración para estimar las fechas.</span>
        )}
      </div>
      <Badge tone={completa ? 'info' : 'neutral'}>≈ {n} {n === 1 ? 'fecha candidata' : 'fechas candidatas'}</Badge>
    </div>
  );
}
```
`ResumenRecurrencia.css`: `.mag-resumen-rec{display:flex;align-items:center;gap:12px;padding:12px 16px;background:var(--primary-50);border:1px solid var(--primary-100);border-radius:var(--radius-lg);color:var(--primary-dark);} .mag-resumen-rec-txt{flex:1;display:flex;flex-direction:column;min-width:0;}`

- [ ] **Step 5: `PasoRecurrencia`**

```jsx
'use client';

import { useState } from 'react';
import './PasoRecurrencia.css';
import ChipFilter from '@/Components/ChipFilter/ChipFilter';
import DatePicker from '@/Components/DatePicker/DatePicker';
import { fechaLabel } from '@/hooks/Multiagendamiento/fechasISO';
import { validarRecurrencia } from '@/hooks/Multiagendamiento/validaciones';
import ResumenRecurrencia from '../ResumenRecurrencia/ResumenRecurrencia';
import SelectorDias from '../SelectorDias/SelectorDias';
import SelectorFrecuencia from '../SelectorFrecuencia/SelectorFrecuencia';
import SelectorHorarios from '../SelectorHorarios/SelectorHorarios';

export default function PasoRecurrencia({ borrador, actualizar, config, hoy }) {
  const r = borrador.recurrencia;
  const [tocado, setTocado] = useState({});
  const { errores } = validarRecurrencia(r, hoy);
  const set = (valor, campo) => { setTocado((t) => ({ ...t, [campo]: true })); actualizar?.({ type: 'recurrencia', valor }); };
  const ver = (campo, mensaje) => (tocado[campo] ? mensaje : undefined);

  return (
    <>
      <section className="mag-card mag-section" aria-labelledby="mag-rec-a">
        <h3 id="mag-rec-a" className="mag-section-title">A. Frecuencia</h3>
        <SelectorFrecuencia intervalo={r.intervaloSemanas} error={ver('intervalo', errores.intervalo)} onChange={(n) => set({ intervaloSemanas: n }, 'intervalo')} />
      </section>

      <section className="mag-card mag-section" aria-labelledby="mag-rec-b">
        <h3 id="mag-rec-b" className="mag-section-title">B. Días de atención</h3>
        <SelectorDias dias={r.dias} error={ver('dias', errores.dias)} onChange={(dias) => set({ dias }, 'dias')} />
      </section>

      <section className="mag-card mag-section" aria-labelledby="mag-rec-c">
        <h3 id="mag-rec-c" className="mag-section-title">C. Horarios</h3>
        <SelectorHorarios
          horario={r.horario}
          dias={r.dias}
          duracionMin={r.duracionMin}
          config={config}
          errores={{ hora: ver('horario', errores.hora), horas: tocado.horario ? errores.horas : undefined }}
          onChange={(horario) => set({ horario }, 'horario')}
        />
      </section>

      <section className="mag-card mag-section" aria-labelledby="mag-rec-d">
        <h3 id="mag-rec-d" className="mag-section-title">D. Periodo de programación</h3>
        <div className="chip-group segmented" role="group" aria-label="Finalización del periodo">
          <ChipFilter variant="segmented" active={r.fin.tipo === 'fecha'} aria-pressed={r.fin.tipo === 'fecha'} onClick={() => set({ fin: { tipo: 'fecha', hasta: r.fin.tipo === 'fecha' ? r.fin.hasta : '' } }, 'fin')}>Por fecha</ChipFilter>
          <ChipFilter variant="segmented" active={r.fin.tipo === 'cantidad'} aria-pressed={r.fin.tipo === 'cantidad'} onClick={() => set({ fin: { tipo: 'cantidad', n: r.fin.tipo === 'cantidad' ? r.fin.n : 8 } }, 'fin')}>Por cantidad de citas</ChipFilter>
        </div>
        <div className="mag-row">
          <div className="mag-field mag-rec-fecha">
            <label htmlFor="mag-fecha-inicio">Fecha inicial<span className="mag-req">*</span></label>
            <DatePicker value={r.inicio} min={hoy} ariaLabel="Fecha inicial" invalid={!!ver('inicio', errores.inicio)} onChange={(inicio) => set({ inicio }, 'inicio')}>
              {r.inicio ? fechaLabel(r.inicio) : 'Seleccionar'}
            </DatePicker>
            {ver('inicio', errores.inicio) && <p className="mag-error" role="alert">{errores.inicio}</p>}
          </div>
          {r.fin.tipo === 'fecha' ? (
            <div className="mag-field mag-rec-fecha">
              <label htmlFor="mag-fecha-fin">Fecha final<span className="mag-req">*</span></label>
              <DatePicker value={r.fin.hasta} min={r.inicio || hoy} ariaLabel="Fecha final" invalid={!!ver('fin', errores.hasta)} onChange={(hasta) => set({ fin: { tipo: 'fecha', hasta } }, 'fin')}>
                {r.fin.hasta ? fechaLabel(r.fin.hasta) : 'Seleccionar'}
              </DatePicker>
              {ver('fin', errores.hasta) && <p className="mag-error" role="alert">{errores.hasta}</p>}
            </div>
          ) : (
            <div className="mag-field mag-rec-fecha">
              <label htmlFor="mag-cantidad">Cantidad de citas<span className="mag-req">*</span></label>
              <input
                id="mag-cantidad"
                className="mag-input"
                type="number"
                min={1}
                max={200}
                step={1}
                value={Number.isNaN(r.fin.n) ? '' : r.fin.n}
                aria-invalid={!!ver('fin', errores.cantidad)}
                onChange={(e) => set({ fin: { tipo: 'cantidad', n: e.target.value === '' ? Number.NaN : Number(e.target.value) } }, 'fin')}
              />
              {ver('fin', errores.cantidad) ? <p className="mag-error" role="alert">{errores.cantidad}</p> : <p className="mag-hint">Entre 1 y 200 citas.</p>}
            </div>
          )}
        </div>
      </section>

      <ResumenRecurrencia recurrencia={r} servicio={borrador.servicio} />
    </>
  );
}
```
`PasoRecurrencia.css`: `.mag-rec-fecha{width:220px;}`

> `DatePicker` muestra su contenido hijo como texto del disparador; el `label htmlFor` no apunta a un input real, por lo que si el linter de accesibilidad se queja cambiar esas dos `<label>` por `<span className="mag-label">` y mantener `ariaLabel` en el `DatePicker`.

- [ ] **Step 6: Conectar en `Asistente.jsx`**

Importar `PasoRecurrencia`; añadir `case 'recurrencia': return <PasoRecurrencia {...props} hoy={hoyISO()} />;` a `contenidoPaso`.

- [ ] **Step 7: Lint y recorrido manual**

Run: `npx eslint src/Components/Multiagendamiento`
Expected: sin errores.

Verificar en el navegador (paso 6): sin días → mensaje de error tras tocar el campo y Continuar deshabilitado; elegir Mar y Jue + hora 07:00 + fecha final 15.MAR.2027 (inicial 15.DIC.2026) → el resumen dice "Cada semana · martes y jueves · 07:00 – 07:30 · del 15.DIC.2026 al 15.MAR.2027" con "≈ 26 fechas candidatas"; cambiar a "Por cantidad" con 8 → "≈ 8"; cambiar intervalo a 2 actualiza el conteo en vivo; "Horario por día" muestra un campo por cada día seleccionado y exige ambas horas; fecha final anterior a la inicial → error; cantidad 0 → error.

- [ ] **Step 8: Commit**

```bash
git add src/Components/Multiagendamiento
git commit -m "feat(multiagendamiento): paso de recurrencia semanal con resumen en vivo" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 13: Paso Disponibilidad (indicadores, tabla, filtros)

**Files:**
- Create: `IndicadoresDisponibilidad/`, `TablaDisponibilidad/`, `PasoDisponibilidad/` (`.jsx` + `.css`)
- Modify: `Asistente/Asistente.jsx`

**Interfaces:**
- `IndicadoresDisponibilidad({ resumen })`: 3 indicadores (Citas solicitadas / Disponibles / Con conflictos) + banner de estado global (`completa` → success "Todas las fechas se pueden programar"; `parcial` → warn "Disponibilidad parcial: N fechas con conflicto no se crearán ni se reasignarán"; `ninguna` → danger "Ninguna fecha disponible").
- `TablaDisponibilidad({ resultados, filtro, onFiltro })`: chips Todas/Disponibles/Conflictos con contadores; tabla con columnas Fecha (`fechaLabel`), Día, Hora, Profesional asignado (`—` si null), Estado (`Badge dot`: disponible=success, conflicto=danger, pendiente=neutral), Motivo del conflicto (`MOTIVOS[motivo]` o `—`). Scroll vertical con `max-height`.
- `PasoDisponibilidad({ borrador, actualizar, irA, hoy })`: si `!disponibilidadVigente(borrador)` lanza la validación (efecto con `cancelado`) y mientras tanto muestra la tabla con todas las filas `pendiente` (`resultadosPendientes(generarFechas(...))`); al terminar, `actualizar({type:'disponibilidad', valor:{firma, resultados, resumen}})`. Acción "Modificar recurrencia" (Button outline → `irA(PASOS index 'recurrencia')`). Con `ninguna` muestra `EstadoExcepcion` "Ninguna fecha disponible" con la acción "Modificar recurrencia" (reemplaza la tabla). Con `parcial` el banner informa que Continuar creará solo las disponibles.

- [ ] **Step 1: `IndicadoresDisponibilidad`**

```jsx
'use client';

import './IndicadoresDisponibilidad.css';
import { LuCircleAlert, LuCircleCheck, LuCircleX } from 'react-icons/lu';

const ESTADO = {
  completa: { clase: 'success', icono: LuCircleCheck, titulo: 'Disponibilidad completa', texto: () => 'Todas las fechas se pueden programar.' },
  parcial: { clase: 'warn', icono: LuCircleAlert, titulo: 'Disponibilidad parcial', texto: (r) => `Las ${r.conflictos} fechas con conflicto no se crearán ni se reasignarán a otro horario. Se programarán las ${r.disponibles} disponibles.` },
  ninguna: { clase: 'danger', icono: LuCircleX, titulo: 'Sin disponibilidad', texto: () => 'Ninguna fecha se puede programar con esta configuración.' },
};

export default function IndicadoresDisponibilidad({ resumen }) {
  const e = ESTADO[resumen.estado];
  const Icono = e.icono;
  return (
    <>
      <div className="mag-indicadores">
        <div className="mag-indicador"><span className="mag-indicador-n">{resumen.solicitadas}</span><span className="mag-indicador-l">Citas solicitadas</span></div>
        <div className="mag-indicador ok"><span className="mag-indicador-n">{resumen.disponibles}</span><span className="mag-indicador-l">Disponibles</span></div>
        <div className="mag-indicador mal"><span className="mag-indicador-n">{resumen.conflictos}</span><span className="mag-indicador-l">Con conflictos</span></div>
      </div>
      <div className={`mag-banner ${e.clase}`} role="status">
        <Icono className="icon" aria-hidden="true" />
        <div className="mag-banner-body"><span className="mag-banner-title">{e.titulo}</span><span>{e.texto(resumen)}</span></div>
      </div>
    </>
  );
}
```
`IndicadoresDisponibilidad.css`:
```css
.mag-indicadores{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;}
.mag-indicador{display:flex;flex-direction:column;gap:2px;padding:14px 16px;border:1px solid var(--border);border-radius:var(--radius-lg);background:var(--surface);}
.mag-indicador-n{font-size:var(--fs-3xl);font-weight:var(--fw-bold);color:var(--ink-900);}
.mag-indicador-l{font-size:var(--fs-sm);color:var(--ink-500);}
.mag-indicador.ok .mag-indicador-n{color:#0d7a3d;}
.mag-indicador.mal .mag-indicador-n{color:var(--red);}
```

- [ ] **Step 2: `TablaDisponibilidad`**

```jsx
'use client';

import './TablaDisponibilidad.css';
import Badge from '@/Components/Badge/Badge';
import ChipFilter from '@/Components/ChipFilter/ChipFilter';
import { MOTIVOS } from '@/hooks/Multiagendamiento/disponibilidad';
import { DIAS_NOMBRE, fechaLabel } from '@/hooks/Multiagendamiento/fechasISO';

const TONO = { disponible: 'success', conflicto: 'danger', pendiente: 'neutral' };
const TEXTO = { disponible: 'Disponible', conflicto: 'Conflicto', pendiente: 'Pendiente de validación' };

export default function TablaDisponibilidad({ resultados, filtro, onFiltro }) {
  const total = resultados.length;
  const disp = resultados.filter((r) => r.estado === 'disponible').length;
  const conf = resultados.filter((r) => r.estado === 'conflicto').length;
  const filas = resultados.filter((r) => filtro === 'todas' || (filtro === 'disponibles' ? r.estado === 'disponible' : r.estado === 'conflicto'));
  const opciones = [['todas', 'Todas', total], ['disponibles', 'Disponibles', disp], ['conflictos', 'Conflictos', conf]];

  return (
    <div className="mag-disp-tabla">
      <div className="chip-group segmented" role="group" aria-label="Filtrar fechas">
        {opciones.map(([id, label, n]) => (
          <ChipFilter key={id} variant="segmented" active={filtro === id} count={n} aria-pressed={filtro === id} onClick={() => onFiltro?.(id)}>{label}</ChipFilter>
        ))}
      </div>
      <div className="mag-table-wrap mag-disp-scroll">
        <table className="mag-table" aria-label="Disponibilidad por fecha">
          <thead><tr><th>Fecha</th><th>Día</th><th>Hora</th><th>Profesional asignado</th><th>Estado</th><th>Motivo del conflicto</th></tr></thead>
          <tbody>
            {filas.map((r) => (
              <tr key={r.fecha} className={r.estado === 'conflicto' ? 'mag-fila-conflicto' : undefined}>
                <td>{fechaLabel(r.fecha)}</td>
                <td>{DIAS_NOMBRE[r.diaIdx]}</td>
                <td>{r.hora} – {r.horaFin}</td>
                <td>{r.profesional?.nombre ?? <span className="mag-muted">—</span>}</td>
                <td><Badge dot tone={TONO[r.estado]}>{TEXTO[r.estado]}</Badge></td>
                <td>{r.motivo ? MOTIVOS[r.motivo] : <span className="mag-muted">—</span>}</td>
              </tr>
            ))}
            {filas.length === 0 && (<tr><td colSpan={6} className="mag-muted">No hay fechas en este filtro.</td></tr>)}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```
`TablaDisponibilidad.css`: `.mag-disp-tabla{display:flex;flex-direction:column;gap:12px;} .mag-disp-scroll{max-height:380px;} .mag-fila-conflicto td{background:var(--red-bg);}`

- [ ] **Step 3: `PasoDisponibilidad`**

```jsx
'use client';

import { useEffect, useState } from 'react';
import './PasoDisponibilidad.css';
import { LuCalendarX, LuPencil } from 'react-icons/lu';
import Button from '@/Components/Button/Button';
import { resultadosPendientes, resumir } from '@/hooks/Multiagendamiento/disponibilidad';
import { validarDisponibilidadServicio } from '@/hooks/Multiagendamiento/multiagendamientoService';
import { PASOS } from '@/hooks/Multiagendamiento/pasos';
import { generarFechas } from '@/hooks/Multiagendamiento/recurrencia';
import { disponibilidadVigente, firmaDisponibilidad } from '@/hooks/Multiagendamiento/validaciones';
import EstadoExcepcion from '../EstadoExcepcion/EstadoExcepcion';
import IndicadoresDisponibilidad from '../IndicadoresDisponibilidad/IndicadoresDisponibilidad';
import TablaDisponibilidad from '../TablaDisponibilidad/TablaDisponibilidad';

const IDX_RECURRENCIA = PASOS.findIndex((p) => p.id === 'recurrencia');

// Valida la disponibilidad al entrar y cada vez que cambia un parámetro que
// la afecta (la firma ya no coincide). Mientras calcula muestra las fechas
// candidatas como "pendiente de validación".
export default function PasoDisponibilidad({ borrador, actualizar, irA }) {
  const [filtro, setFiltro] = useState('todas');
  const vigente = disponibilidadVigente(borrador);
  const firma = firmaDisponibilidad(borrador);

  useEffect(() => {
    if (vigente) return undefined;
    let cancelado = false;
    validarDisponibilidadServicio(borrador).then(({ resultados, resumen }) => {
      if (!cancelado) actualizar?.({ type: 'disponibilidad', valor: { firma, resultados, resumen } });
    });
    return () => { cancelado = true; };
  }, [vigente, firma, borrador, actualizar]);

  const modificar = () => irA?.(IDX_RECURRENCIA);

  if (!vigente) {
    const pendientes = resultadosPendientes(generarFechas(borrador.recurrencia));
    return (
      <>
        <IndicadoresDisponibilidad resumen={{ ...resumir(pendientes), estado: 'parcial', disponibles: 0, conflictos: 0 }} />
        <p className="mag-hint" role="status">Validando disponibilidad de {pendientes.length} fechas…</p>
        <TablaDisponibilidad resultados={pendientes} filtro="todas" />
      </>
    );
  }

  const { resultados, resumen } = borrador.disponibilidad;
  if (resumen.estado === 'ninguna') {
    return (
      <>
        <IndicadoresDisponibilidad resumen={resumen} />
        <EstadoExcepcion
          icono={LuCalendarX}
          tono="danger"
          titulo="Ninguna fecha disponible"
          acciones={[{ label: 'Modificar recurrencia', icon: LuPencil, onClick: modificar }]}
        >
          Ninguna de las {resumen.solicitadas} fechas se puede programar. Cambia el profesional, los días, el horario o el periodo.
        </EstadoExcepcion>
        <TablaDisponibilidad resultados={resultados} filtro={filtro} onFiltro={setFiltro} />
      </>
    );
  }

  return (
    <>
      <IndicadoresDisponibilidad resumen={resumen} />
      <TablaDisponibilidad resultados={resultados} filtro={filtro} onFiltro={setFiltro} />
      <div>
        <Button variant="outline" icon={LuPencil} onClick={modificar}>Modificar recurrencia</Button>
      </div>
    </>
  );
}
```
Notas: el indicador de estado "pendiente" reutiliza `IndicadoresDisponibilidad` con `solicitadas = N` y 0/0; el banner dirá "Disponibilidad parcial…" lo cual confunde. Para evitarlo, pasar `estado: 'validando'` y añadir esa clave a `ESTADO` en `IndicadoresDisponibilidad`: `validando: { clase: 'info', icono: LuLoader, titulo: 'Validando…', texto: () => 'Consultando la agenda de los profesionales.' }` (importar `LuLoader`), y cambiar la llamada a `resumen={{ solicitadas: pendientes.length, disponibles: 0, conflictos: 0, estado: 'validando' }}` (y borrar el import de `resumir` de `PasoDisponibilidad`).

`PasoDisponibilidad.css`: `/* Sin reglas propias: usa shared.css y los componentes hijos. */`

- [ ] **Step 4: Conectar en `Asistente.jsx`**

`case 'disponibilidad': return <PasoDisponibilidad {...props} />;` (importar el componente).

- [ ] **Step 5: Lint y recorrido de los 4 escenarios**

Run: `npx eslint src/Components/Multiagendamiento`
Expected: sin errores.

Para cada escenario (usar el panel de demo de la Task 18; hasta entonces, recorrer a mano los pasos 1–6 con los datos de `ESCENARIOS`): llegar a Disponibilidad y verificar `8/8/0` (fija-comun), `14/7/7` con los 6 motivos (fija-por-dia), `8/8/0` con "Dr. Julián Torres" el 22.DIC.2026 (auto-completa), `9/6/3` (auto-parcial), `4/0/4` con "Ninguna fecha disponible" y Continuar deshabilitado (sin-disponibilidad). El filtro Conflictos muestra solo filas rojas; "Modificar recurrencia" vuelve al paso 6 conservando lo ingresado; cambiar un día y volver a Disponibilidad recalcula.

- [ ] **Step 6: Commit**

```bash
git add src/Components/Multiagendamiento
git commit -m "feat(multiagendamiento): paso de disponibilidad con indicadores, tabla y filtros" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

# FASE 4 — Información, resumen y resultado

### Task 14: Paso Información de cita

**Files:**
- Create: `PasoInformacion/PasoInformacion.jsx` + `.css`
- Modify: `Asistente/Asistente.jsx`

**Interfaces:** `PasoInformacion({ borrador, actualizar })`: campo **Finalidad** (`FormSelect`, opciones de `listarFinalidades()`, `onChange(v)` → `actualizar({type:'informacion', valor:{finalidad:v}})`) y **Teléfono de aviso** (`input type="tel"`, mismo rule que el wizard actual: 7–10 dígitos; hint "10 dígitos, sin indicativo (ej: 310 842 9173)"; error tras `onBlur` si inválido). Banner informativo: "Estos datos se aplican a las N citas disponibles; cada cita se crea como un registro independiente." con N = `borrador.disponibilidad.resumen.disponibles`.

- [ ] **Step 1: Implementar**

```jsx
'use client';

import { useState } from 'react';
import './PasoInformacion.css';
import { LuInfo } from 'react-icons/lu';
import FormSelect from '@/Components/FormSelect/FormSelect';
import { listarFinalidades } from '@/hooks/Multiagendamiento/multiagendamientoService';
import { useCargaAsync } from '@/hooks/Multiagendamiento/useCargaAsync';

export default function PasoInformacion({ borrador, actualizar }) {
  const { datos } = useCargaAsync(listarFinalidades, 'finalidades');
  const [tocado, setTocado] = useState(false);
  const { finalidad, telefono } = borrador.informacion;
  const digitos = (telefono ?? '').replace(/\s/g, '');
  const telefonoInvalido = tocado && !/^\d{7,10}$/.test(digitos);
  const n = borrador.disponibilidad?.resumen?.disponibles ?? 0;

  return (
    <>
      <div className="mag-card mag-info-form">
        <div className="form-field mag-field">
          <label htmlFor="mag-finalidad" className="fp-section-title">Finalidad<span className="mag-req">*</span></label>
          <FormSelect
            id="mag-finalidad"
            value={finalidad}
            onChange={(v) => actualizar?.({ type: 'informacion', valor: { finalidad: v } })}
            options={(datos ?? []).map((f) => ({ value: f, label: f }))}
            placeholder="-- Seleccionar finalidad --"
          />
        </div>
        <div className="mag-field">
          <label htmlFor="mag-telefono">Teléfono de aviso<span className="mag-req">*</span></label>
          <input
            id="mag-telefono"
            className="mag-input"
            type="tel"
            inputMode="numeric"
            placeholder="Ej: 310 842 9173"
            value={telefono}
            aria-invalid={telefonoInvalido}
            aria-describedby="mag-telefono-hint"
            onBlur={() => setTocado(true)}
            onChange={(e) => actualizar?.({ type: 'informacion', valor: { telefono: e.target.value } })}
          />
          {telefonoInvalido
            ? <p className="mag-error" id="mag-telefono-hint" role="alert">Ingresa entre 7 y 10 dígitos.</p>
            : <p className="mag-hint" id="mag-telefono-hint">10 dígitos, sin indicativo (ej: 310 842 9173)</p>}
        </div>
      </div>
      <div className="mag-banner info" role="note">
        <LuInfo className="icon" aria-hidden="true" />
        <div className="mag-banner-body">
          Estos datos se aplican a las {n} citas disponibles de la programación. Cada cita se crea como un registro independiente.
        </div>
      </div>
    </>
  );
}
```
`PasoInformacion.css`: `.mag-info-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 24px;}` y `.mag-info-form .form-field{display:flex;flex-direction:column;gap:6px;}`.

> `FormSelect` pone `.form-select` con estilos propios; no necesita CSS de `.form-field` de feature. Si el trigger se ve sin ancho, agregar `.mag-info-form .form-select{width:100%;}`.

- [ ] **Step 2: Conectar y verificar**

`Asistente.jsx`: `case 'informacion': return <PasoInformacion {...props} />;`

Run: `npx eslint src/Components/Multiagendamiento` → sin errores. En el navegador: finalidad vacía o teléfono `123` → Continuar deshabilitado; el teléfono viene precargado desde el celular del paciente; con "Control" + teléfono válido se habilita.

- [ ] **Step 3: Commit**

```bash
git add src/Components/Multiagendamiento
git commit -m "feat(multiagendamiento): paso de información de cita (finalidad y teléfono)" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 15: Resumen de programación y confirmación con revalidación

**Files:**
- Create: `ResumenProgramacion/ResumenProgramacion.jsx` + `.css`, `PasoResumen/PasoResumen.jsx` + `.css`
- Modify: `Asistente/Asistente.jsx`

**Interfaces:**
- `ResumenProgramacion({ borrador, onEditar })`: 4 grupos (cards con botón "Editar" que llama `onEditar(pasoId)`): **Paciente** (nombre, documento); **Atención** (régimen, especialidad, profesional o modalidad — fija: nombre; automática: "Asignación automática por disponibilidad" —, contratación `numero · nombre`, servicio `código · nombre`); **Recurrencia** (frecuencia, días, horarios, fecha inicial, fecha final o cantidad solicitada, información finalidad/teléfono); **Disponibilidad** (citas solicitadas / disponibles / con conflictos y nota de que las fechas con conflicto no se crearán).
- `PasoResumen({ borrador, cambio, onEditar })`: `ResumenProgramacion` + si `cambio` ≠ null un banner `warn`: "La disponibilidad cambió antes de confirmar" con "Antes: N disponibles · Ahora: M disponibles. Revisa la tabla actualizada y vuelve a confirmar." + botón "Ver tabla de disponibilidad" (`onEditar('disponibilidad')`). Si `borrador.disponibilidad.resumen.conflictos > 0` banner info indicando cuántas fechas no se crearán.
- El botón principal vive en el pie del shell: `textoContinuar: 'Confirmar y crear citas'`, `puede` = `!enviando`, `cargando` = `enviando` (muestra "Creando citas…" cuando `enviando`), `onContinuar` = `a.confirmar`.

- [ ] **Step 1: `ResumenProgramacion`**

```jsx
'use client';

import './ResumenProgramacion.css';
import { LuPencil } from 'react-icons/lu';
import Button from '@/Components/Button/Button';
import { fechaLabel } from '@/hooks/Multiagendamiento/fechasISO';
import { listaDias, moneda, textoFrecuencia, textoHorario } from '@/hooks/Multiagendamiento/formato';

function Grupo({ titulo, editar, onEditar, children }) {
  return (
    <section className="mag-card mag-resumen-grupo">
      <header className="mag-resumen-grupo-h">
        <h3 className="mag-section-title">{titulo}</h3>
        {onEditar && <Button size="sm" variant="outline" icon={LuPencil} onClick={() => onEditar(editar)}>Editar</Button>}
      </header>
      <dl className="mag-ro">{children}</dl>
    </section>
  );
}
const Par = ({ k, children }) => (<div><dt>{k}</dt><dd>{children}</dd></div>);

// Resumen de lo que se va a crear. Se usa en el paso Resumen y en la
// pantalla "Consultar programación" (sin `onEditar`, solo lectura).
export default function ResumenProgramacion({ borrador, onEditar }) {
  const { paciente, regimen, especialidad, asignacion, contrato, servicio, recurrencia: r, informacion, disponibilidad } = borrador;
  const resumen = disponibilidad?.resumen;
  return (
    <div className="mag-resumen">
      <Grupo titulo="Información del paciente" editar="regimen" onEditar={undefined}>
        <Par k="Nombre">{paciente?.nombre}</Par>
        <Par k="Documento">{paciente?.tipoDoc} {paciente?.documento}</Par>
      </Grupo>
      <Grupo titulo="Información de atención" editar="regimen" onEditar={onEditar}>
        <Par k="Régimen">{regimen?.nombre}</Par>
        <Par k="Especialidad">{especialidad?.nombre}</Par>
        <Par k="Profesional">{asignacion.modo === 'fija' ? asignacion.profesional?.nombre : 'Asignación automática por disponibilidad'}</Par>
        <Par k="Contratación">{contrato?.numero} · {contrato?.nombre}</Par>
        <Par k="Servicio">{servicio?.codigo} · {servicio?.nombre}</Par>
        <Par k="Tarifa">{servicio ? moneda(servicio.tarifa) : ''}</Par>
      </Grupo>
      <Grupo titulo="Configuración de recurrencia" editar="recurrencia" onEditar={onEditar}>
        <Par k="Frecuencia">{textoFrecuencia(r.intervaloSemanas)} (semanal)</Par>
        <Par k="Días">{listaDias(r.dias)}</Par>
        <Par k="Horarios">{textoHorario(r)}</Par>
        <Par k="Fecha inicial">{fechaLabel(r.inicio)}</Par>
        {r.fin.tipo === 'fecha'
          ? <Par k="Fecha final">{fechaLabel(r.fin.hasta)}</Par>
          : <Par k="Cantidad solicitada">{r.fin.n} citas</Par>}
        <Par k="Finalidad · Teléfono">{informacion.finalidad} · {informacion.telefono}</Par>
      </Grupo>
      {resumen && (
        <Grupo titulo="Disponibilidad" editar="disponibilidad" onEditar={onEditar}>
          <Par k="Citas solicitadas">{resumen.solicitadas}</Par>
          <Par k="Citas disponibles">{resumen.disponibles}</Par>
          <Par k="Citas con conflictos">{resumen.conflictos}</Par>
        </Grupo>
      )}
    </div>
  );
}
```
`ResumenProgramacion.css`: `.mag-resumen{display:flex;flex-direction:column;gap:12px;} .mag-resumen-grupo{padding:16px 20px;display:flex;flex-direction:column;gap:12px;} .mag-resumen-grupo-h{display:flex;justify-content:space-between;align-items:center;}`

- [ ] **Step 2: `PasoResumen`**

```jsx
'use client';

import './PasoResumen.css';
import { LuInfo, LuRefreshCw } from 'react-icons/lu';
import Button from '@/Components/Button/Button';
import ResumenProgramacion from '../ResumenProgramacion/ResumenProgramacion';

export default function PasoResumen({ borrador, cambio, onEditar }) {
  const conflictos = borrador.disponibilidad?.resumen?.conflictos ?? 0;
  return (
    <>
      {cambio && (
        <div className="mag-banner warn" role="alert">
          <LuRefreshCw className="icon" aria-hidden="true" />
          <div className="mag-banner-body">
            <span className="mag-banner-title">La disponibilidad cambió antes de confirmar</span>
            <span>Antes: {cambio.antes.disponibles} disponibles · Ahora: {cambio.despues.disponibles} disponibles. Revisa la tabla actualizada y vuelve a confirmar.</span>
          </div>
          <Button size="sm" variant="outline" onClick={() => onEditar?.('disponibilidad')}>Ver tabla de disponibilidad</Button>
        </div>
      )}
      {!cambio && conflictos > 0 && (
        <div className="mag-banner info" role="note">
          <LuInfo className="icon" aria-hidden="true" />
          <div className="mag-banner-body">{conflictos} fechas con conflicto no se crearán. Las demás citas se crean al confirmar.</div>
        </div>
      )}
      <ResumenProgramacion borrador={borrador} onEditar={onEditar} />
    </>
  );
}
```
`PasoResumen.css`: `/* Sin reglas propias. */`

- [ ] **Step 3: Conectar en `Asistente.jsx`**

- `case 'resumen': return <PasoResumen borrador={a.borrador} cambio={a.cambio} onEditar={(id) => a.irA(PASOS.findIndex((p) => p.id === id))} />;` (importar `PASOS`).
- El `footer` del `WizardShell` pasa a depender del paso:
```jsx
const esResumen = a.paso.id === 'resumen';
footer={{
  onAtras: a.atras,
  onContinuar: esResumen ? a.confirmar : a.continuar,
  puede: esResumen ? !a.enviando : a.puede,
  cargando: esResumen && a.enviando,
  textoContinuar: esResumen ? (a.enviando ? 'Creando citas…' : 'Confirmar y crear citas') : undefined,
}}
```
- Cuando `a.cambio` está presente y el usuario pulsa "Ver tabla de disponibilidad", `irA('disponibilidad')` funciona porque `alcanzable` sigue verdadero (la firma no cambió y `a.confirmar` ya dejó `disponibilidad` actualizada).

- [ ] **Step 4: Lint y recorrido manual**

Run: `npx eslint src/Components/Multiagendamiento` → sin errores. Verificar que el resumen coincide dato por dato con lo ingresado en los pasos anteriores y que cada "Editar" navega al paso correspondiente conservando datos.

- [ ] **Step 5: Commit**

```bash
git add src/Components/Multiagendamiento
git commit -m "feat(multiagendamiento): resumen de programación y confirmación con revalidación" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 16: Pantalla de resultado (3 escenarios)

**Files:**
- Create: `PantallaResultado/PantallaResultado.jsx` + `.css`
- Modify: `Asistente/Asistente.jsx`

**Interfaces:** `PantallaResultado({ resultado, onConsultar, onReintentar, onModificar, onNueva })` con `resultado = {tipo:'exito'|'parcial'|'error', programacion?, mensaje?}`:
- **exito**: `EstadoExcepcion`-estilo `success`: "Programación creada", "N citas creadas", `Programación PRG-…`, primera y última fecha (`fechaLabel`), botón principal "Consultar programación" (`onConsultar(programacion.id)`), botón secundario "Nueva programación" (`onNueva`).
- **parcial**: tono `warn`: "Programación creada parcialmente", "N creadas · M omitidas", lista de conflictos (tabla: Fecha, Hora, Motivo con `MOTIVOS`) en un bloque desplegable ("Ver detalle de conflictos", `<details>`), botón "Consultar programación".
- **error**: tono `danger`: "No se pudo crear la programación", "No se creó ninguna cita", `resultado.mensaje`, texto "Puedes reintentar de forma segura: no se duplicarán citas.", botones "Reintentar" (`onReintentar`) y "Modificar programación" (`onModificar`).

- [ ] **Step 1: Implementar**

```jsx
'use client';

import './PantallaResultado.css';
import { LuCircleAlert, LuCircleCheck, LuCircleX, LuRefreshCw } from 'react-icons/lu';
import Button from '@/Components/Button/Button';
import { MOTIVOS } from '@/hooks/Multiagendamiento/disponibilidad';
import { fechaHoraLabel, fechaLabel } from '@/hooks/Multiagendamiento/fechasISO';
import EstadoExcepcion from '../EstadoExcepcion/EstadoExcepcion';

export default function PantallaResultado({
  resultado, onConsultar, onReintentar, onModificar, onNueva,
}) {
  const p = resultado.programacion;

  if (resultado.tipo === 'error') {
    return (
      <EstadoExcepcion
        icono={LuCircleX}
        tono="danger"
        titulo="No se pudo crear la programación"
        acciones={[
          { label: 'Reintentar', icon: LuRefreshCw, onClick: onReintentar },
          { label: 'Modificar programación', variant: 'outline', onClick: onModificar },
        ]}
      >
        No se creó ninguna cita. {resultado.mensaje} Puedes reintentar de forma segura: no se duplicarán citas.
      </EstadoExcepcion>
    );
  }

  const parcial = resultado.tipo === 'parcial';
  return (
    <EstadoExcepcion
      icono={parcial ? LuCircleAlert : LuCircleCheck}
      tono={parcial ? 'warn' : 'success'}
      role="status"
      titulo={parcial ? 'Programación creada parcialmente' : 'Programación creada'}
      acciones={[
        { label: 'Consultar programación', onClick: () => onConsultar?.(p.id) },
        { label: 'Nueva programación', variant: 'outline', onClick: onNueva },
      ]}
    >
      {parcial
        ? `Se crearon ${p.creadas} citas y se omitieron ${p.omitidas} por conflictos de disponibilidad.`
        : `Se crearon ${p.creadas} citas para ${p.paciente.nombre}.`}
      {' '}
      <span className="mag-res-meta">
        <strong>{p.id}</strong> · Primera cita: {fechaHoraLabel(resultado.citas[0].fecha, resultado.citas[0].hora)}
        {' '}· Última cita: {fechaHoraLabel(resultado.citas.at(-1).fecha, resultado.citas.at(-1).hora)}
      </span>
      {parcial && (
        <details className="mag-res-detalle">
          <summary>Ver detalle de conflictos ({p.omitidas})</summary>
          <table className="mag-table" aria-label="Fechas omitidas">
            <thead><tr><th>Fecha</th><th>Hora</th><th>Motivo</th></tr></thead>
            <tbody>
              {p.conflictos.map((c) => (
                <tr key={c.fecha}><td>{fechaLabel(c.fecha)}</td><td>{c.hora}</td><td>{MOTIVOS[c.motivo]}</td></tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </EstadoExcepcion>
  );
}
```
`resultado.citas` lo guarda el hook al crear (Task 8); la primera y la última cita se muestran con el formato fecha+hora del proyecto. `fechaLabel` se sigue usando en el detalle de conflictos.

`PantallaResultado.css`:
```css
.mag-res-meta{display:block;margin-top:6px;color:var(--ink-500);font-size:var(--fs-sm);}
.mag-res-detalle{margin-top:12px;text-align:left;width:100%;}
.mag-res-detalle summary{cursor:pointer;color:var(--primary-dark);font-weight:var(--fw-medium);}
.mag-res-detalle .mag-table{margin-top:8px;}
```

- [ ] **Step 2: Conectar en `Asistente.jsx`**

Cuando `a.resultado` no es null, renderizar (en lugar del `WizardShell`) una tarjeta con `PantallaResultado`:
```jsx
if (a.resultado) {
  return (
    <div className="mag-card mag-asistente-estado">
      <PantallaResultado
        resultado={a.resultado}
        onConsultar={(id) => router.push(`/programar-cita/multiagendamiento?programacion=${encodeURIComponent(id)}`)}
        onReintentar={a.confirmar}
        onModificar={a.volverAModificar}
        onNueva={a.reiniciar}
      />
    </div>
  );
}
```
(`const router = useRouter();` de `next/navigation` en `Asistente`.) Poner este bloque **después** de la validación de permisos/paciente y **antes** del `WizardShell`. Mientras `a.enviando` durante un reintento, mostrar en la pantalla de error el botón "Reintentar" deshabilitado: pasar `enviando={a.enviando}` y en `PantallaResultado` `disabled` al botón (agregar `disabled` a la acción: `{ label:'Reintentar', icon, onClick, disabled: enviando }` y propagar `disabled` en `EstadoExcepcion` → `<Button disabled={a.disabled}>`).

- [ ] **Step 3: Lint y recorrido de los 3 escenarios**

Run: `npx eslint src/Components/Multiagendamiento` → sin errores.

Verificar: A) escenario fija-comun → confirmar → "Programación creada", 8 citas, `PRG-2026-0001`, primera `15.DIC.2026 - 08:00`, última `07.ENE.2027 - 08:00`. B) fija-por-dia → "creada parcialmente", 7 creadas / 7 omitidas, el detalle lista los 7 conflictos con su motivo. C) activar en el DemoPanel (Task 18) "Simular error de creación" → "No se pudo crear…", "No se creó ninguna cita"; Reintentar crea la programación una sola vez (sin duplicar).

- [ ] **Step 4: Commit**

```bash
git add src/Components/Multiagendamiento
git commit -m "feat(multiagendamiento): pantalla de resultado (éxito, parcial y error)" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

# FASE 5 — Consulta, demo y verificación

### Task 17: Consultar programación

**Files:**
- Create: `ConsultarProgramacion/ConsultarProgramacion.jsx` + `.css`
- Modify: `Multiagendamiento/Multiagendamiento.jsx`

**Interfaces:** `ConsultarProgramacion({ id, onVolver })`: carga `obtenerProgramacion(id)` y `listarCitasDeProgramacion(id)` (con `useCargaAsync`). Si no existe → `EstadoExcepcion` "Programación no encontrada" con acción "Volver al asistente". Si existe: encabezado con `Programación {id}` + `Badge` ("Completa"/"Parcial"), grid de datos (paciente, servicio, profesional/modalidad, creada el `fechaLabel(creadoEn)`), `Tabs` (`@/Components/Tabs/Tabs`) con pestañas "Citas creadas (N)" y "Fechas omitidas (M)" (esta última solo si M>0): tabla de citas (ID cita, Fecha y hora con `fechaHoraLabel`, Profesional, Servicio, Estado `Badge`), tabla de omitidas (Fecha, Hora, Motivo). Botón "Nueva programación" y "Volver a Programar cita" (`router.push('/programar-cita')`).

- [ ] **Step 1: Implementar**

```jsx
'use client';

import { useState } from 'react';
import './ConsultarProgramacion.css';
import { LuCalendarSearch } from 'react-icons/lu';
import Badge from '@/Components/Badge/Badge';
import Button from '@/Components/Button/Button';
import Tabs from '@/Components/Tabs/Tabs';
import { MOTIVOS } from '@/hooks/Multiagendamiento/disponibilidad';
import { fechaHoraLabel, fechaLabel } from '@/hooks/Multiagendamiento/fechasISO';
import { listarCitasDeProgramacion, obtenerProgramacion } from '@/hooks/Multiagendamiento/multiagendamientoService';
import { useCargaAsync } from '@/hooks/Multiagendamiento/useCargaAsync';
import EstadoExcepcion from '../EstadoExcepcion/EstadoExcepcion';

export default function ConsultarProgramacion({ id, onVolverAsistente, onVolverAgenda }) {
  const { datos: prog, cargando } = useCargaAsync(() => obtenerProgramacion(id), `prog-${id}`);
  const { datos: citas } = useCargaAsync(() => listarCitasDeProgramacion(id), `citas-${id}`);
  const [tab, setTab] = useState('citas');

  if (cargando) return <div className="mag-card" role="status">Cargando programación…</div>;
  if (!prog) {
    return (
      <div className="mag-card mag-asistente-estado">
        <EstadoExcepcion icono={LuCalendarSearch} titulo="Programación no encontrada" acciones={[{ label: 'Volver al asistente', onClick: onVolverAsistente }]}>
          No hay una programación con el identificador {id}. Las programaciones del prototipo se conservan solo durante la sesión del navegador.
        </EstadoExcepcion>
      </div>
    );
  }

  const tabs = [{ value: 'citas', label: 'Citas creadas', count: prog.creadas }];
  if (prog.omitidas > 0) tabs.push({ value: 'omitidas', label: 'Fechas omitidas', count: prog.omitidas });
  const profesional = prog.asignacion.modo === 'fija' ? prog.asignacion.profesional?.nombre : 'Asignación automática';

  return (
    <div className="mag-card mag-consulta">
      <header className="mag-consulta-h">
        <div>
          <h2 className="mag-main-titulo">Programación {prog.id}</h2>
          <p className="mag-main-sub">Creada el {fechaLabel(prog.creadoEn)}</p>
        </div>
        <Badge dot tone={prog.omitidas === 0 ? 'success' : 'warn'}>{prog.omitidas === 0 ? 'Completa' : 'Parcial'}</Badge>
      </header>
      <dl className="mag-ro">
        <div><dt>Paciente</dt><dd>{prog.paciente.nombre}</dd></div>
        <div><dt>Documento</dt><dd>{prog.paciente.documento}</dd></div>
        <div><dt>Servicio</dt><dd>{prog.servicio.codigo} · {prog.servicio.nombre}</dd></div>
        <div><dt>Profesional</dt><dd>{profesional}</dd></div>
        <div><dt>Solicitadas</dt><dd>{prog.solicitadas}</dd></div>
        <div><dt>Creadas · omitidas</dt><dd>{prog.creadas} · {prog.omitidas}</dd></div>
      </dl>
      <Tabs tabs={tabs} value={tab} onChange={setTab} ariaLabel="Detalle de la programación" />
      <div role="tabpanel" className="mag-table-wrap mag-consulta-tabla">
        {tab === 'citas' ? (
          <table className="mag-table" aria-label="Citas creadas">
            <thead><tr><th>ID cita</th><th>Fecha y hora</th><th>Profesional</th><th>Servicio</th><th>Estado</th></tr></thead>
            <tbody>
              {(citas ?? []).map((c) => (
                <tr key={c.id}>
                  <td className="mag-muted">{c.id}</td>
                  <td>{fechaHoraLabel(c.fecha, c.hora)}</td>
                  <td>{c.profesionalNombre}</td>
                  <td>{c.servicioNombre}</td>
                  <td><Badge dot tone="success">{c.estado}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="mag-table" aria-label="Fechas omitidas">
            <thead><tr><th>Fecha</th><th>Hora</th><th>Motivo</th></tr></thead>
            <tbody>
              {prog.conflictos.map((c) => (<tr key={c.fecha}><td>{fechaLabel(c.fecha)}</td><td>{c.hora}</td><td>{MOTIVOS[c.motivo]}</td></tr>))}
            </tbody>
          </table>
        )}
      </div>
      <div className="mag-estado-acciones">
        <Button onClick={onVolverAsistente}>Nueva programación</Button>
        <Button variant="outline" onClick={onVolverAgenda}>Volver a Programar cita</Button>
      </div>
    </div>
  );
}
```
`ConsultarProgramacion.css`: `.mag-consulta{flex:1;display:flex;flex-direction:column;gap:16px;overflow:auto;} .mag-consulta-h{display:flex;justify-content:space-between;align-items:flex-start;} .mag-consulta-tabla{max-height:360px;} .mag-consulta .mag-estado-acciones{justify-content:flex-start;}`

- [ ] **Step 2: Conectar en `Multiagendamiento.jsx`**

```jsx
import { useRouter, useSearchParams } from 'next/navigation';
import ConsultarProgramacion from '../ConsultarProgramacion/ConsultarProgramacion';
// …
const idProgramacion = useSearchParams().get('programacion');
// …
<div className="content mag-content">
  {idProgramacion ? (
    <ConsultarProgramacion
      id={idProgramacion}
      onVolverAsistente={() => router.push('/programar-cita/multiagendamiento')}
      onVolverAgenda={() => router.push(RUTA_AGENDA)}
    />
  ) : (
    <Asistente />
  )}
</div>
```
y `page={idProgramacion ? 'Consultar programación' : 'Multiagendamiento'}`.

- [ ] **Step 3: Lint y verificación**

Run: `npx eslint src/Components/Multiagendamiento` → sin errores. Tras crear una programación, "Consultar programación" navega a `?programacion=PRG-2026-0001`, muestra las citas con `DD.MES.AAAA - HH:mm`, la pestaña "Fechas omitidas" (si hubo parcial) y sobrevive a un F5 (sessionStorage). Un id inexistente (`?programacion=PRG-9999`) muestra "Programación no encontrada".

- [ ] **Step 4: Commit**

```bash
git add src/Components/Multiagendamiento
git commit -m "feat(multiagendamiento): pantalla Consultar programación con citas creadas y omitidas" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 18: Panel de escenarios de demo

**Files:**
- Create: `DemoPanel/DemoPanel.jsx` + `.css`
- Modify: `Asistente/Asistente.jsx`

**Interfaces:** `DemoPanel({ escenarios, onEscenario, demo, onDemo, config, onConfig, permisos, onPermisos })` — popover discreto (botón flotante "Escenario de demo" abajo a la derecha del contenido, cierra con Escape/click afuera) con:
1. Lista de los 5 `ESCENARIOS` (título + descripción): `onEscenario(id)` carga el borrador completo y salta al paso Recurrencia.
2. Interruptores (`ToggleSwitch` de `@/Components/ToggleSwitch/ToggleSwitch`; revisar su API leyendo el archivo antes de usarlo): "Simular error de creación" → `demo.errorCreacion`; "Simular cambio de disponibilidad al confirmar" → `demo.cambioDisponibilidad`; "Habilitar asignación automática" y "Habilitar asignación fija" → `config.asignacion.*`; "Habilitar horario común" y "Habilitar horario por día" → `config.horario.*`; "Usuario con permiso de multiagendamiento" → `permisos`.
3. Texto de ayuda: "Solo para demostración del prototipo; no forma parte del producto."

El estado `config` y `usuario.permisos` pasan de constantes a `useState` en `Asistente.jsx`; el reducer ya guarda `demo`. Si se deshabilita una modalidad que estaba elegida (ej. `asignacion.modo === 'fija'` y `config.asignacion.fija` pasa a false), el handler limpia la selección dispatchando `actualizar({type:'asignacion', valor:{modo:null, profesional:null}})` (y para horario: `recurrencia.horario` pasa a la modalidad restante con `{modo:'comun', hora:''}`/`{modo:'por-dia', horas:{}}`).

- [ ] **Step 1: Leer `ToggleSwitch`**

Run: `sed -n 1,40p src/Components/ToggleSwitch/ToggleSwitch.jsx` (o abrir el archivo) y anotar sus props reales (`checked`, `onChange`, `label`/`ariaLabel`) para usarlas tal cual.

- [ ] **Step 2: Implementar `DemoPanel`**

```jsx
'use client';

import { useEffect, useRef, useState } from 'react';
import './DemoPanel.css';
import { LuFlaskConical } from 'react-icons/lu';
import Button from '@/Components/Button/Button';
import ToggleSwitch from '@/Components/ToggleSwitch/ToggleSwitch';

// Panel de apoyo para DEMOSTRAR los escenarios del prototipo (no es parte
// del producto): carga escenarios completos y activa los casos de excepción.
export default function DemoPanel({
  escenarios, onEscenario, demo, onDemo, config, onConfig, permisos, onPermisos,
}) {
  const [abierto, setAbierto] = useState(false);
  const raiz = useRef(null);

  useEffect(() => {
    if (!abierto) return undefined;
    const fuera = (e) => { if (raiz.current && !raiz.current.contains(e.target)) setAbierto(false); };
    const tecla = (e) => { if (e.key === 'Escape') setAbierto(false); };
    document.addEventListener('mousedown', fuera);
    document.addEventListener('keydown', tecla);
    return () => { document.removeEventListener('mousedown', fuera); document.removeEventListener('keydown', tecla); };
  }, [abierto]);

  const interruptores = [
    ['Simular error de creación', demo.errorCreacion, (v) => onDemo({ errorCreacion: v })],
    ['Simular cambio de disponibilidad al confirmar', demo.cambioDisponibilidad, (v) => onDemo({ cambioDisponibilidad: v })],
    ['Asignación: profesional específico', config.asignacion.fija, (v) => onConfig({ asignacion: { ...config.asignacion, fija: v } })],
    ['Asignación: automática', config.asignacion.automatica, (v) => onConfig({ asignacion: { ...config.asignacion, automatica: v } })],
    ['Horario común', config.horario.comun, (v) => onConfig({ horario: { ...config.horario, comun: v } })],
    ['Horario por día', config.horario.porDia, (v) => onConfig({ horario: { ...config.horario, porDia: v } })],
    ['Usuario con permiso de multiagendamiento', permisos, onPermisos],
  ];

  return (
    <div className="mag-demo" ref={raiz}>
      <Button variant="outline" size="sm" icon={LuFlaskConical} aria-expanded={abierto} onClick={() => setAbierto((v) => !v)}>
        Escenario de demo
      </Button>
      {abierto && (
        <div className="mag-demo-panel" role="dialog" aria-label="Escenario de demo">
          <p className="mag-hint">Solo para demostración del prototipo; no forma parte del producto.</p>
          <h4 className="mag-section-title">Escenarios</h4>
          <ul className="mag-demo-lista">
            {escenarios.map((e) => (
              <li key={e.id}>
                <button type="button" className="mag-demo-esc" onClick={() => { onEscenario(e.id); setAbierto(false); }}>
                  <strong>{e.titulo}</strong><span>{e.descripcion}</span>
                </button>
              </li>
            ))}
          </ul>
          <h4 className="mag-section-title">Casos de excepción y configuración</h4>
          <ul className="mag-demo-toggles">
            {interruptores.map(([texto, valor, cambiar]) => (
              <li key={texto}>
                <span>{texto}</span>
                <ToggleSwitch checked={!!valor} onChange={cambiar} ariaLabel={texto} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
```
> Ajustar los nombres de props de `ToggleSwitch` a los reales leídos en el Step 1 (si `onChange` recibe un evento en lugar del valor, adaptar el handler).

`DemoPanel.css`:
```css
.mag-demo{position:fixed;right:24px;bottom:24px;z-index:var(--z-popover,900);}
.mag-demo-panel{position:absolute;right:0;bottom:calc(100% + 8px);width:380px;max-height:70vh;overflow:auto;background:var(--surface-modal);border:1px solid var(--border);border-radius:var(--radius-lg);box-shadow:var(--dropdown-shadow);padding:16px;display:flex;flex-direction:column;gap:10px;}
.mag-demo-lista,.mag-demo-toggles{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;}
.mag-demo-esc{width:100%;text-align:left;display:flex;flex-direction:column;gap:2px;padding:8px 10px;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);font:inherit;cursor:pointer;color:var(--ink-700);}
.mag-demo-esc:hover{background:var(--bg);}
.mag-demo-esc:focus-visible{outline:2px solid var(--primary);outline-offset:1px;}
.mag-demo-esc strong{font-weight:var(--fw-semibold);color:var(--ink-900);}
.mag-demo-esc span{font-size:var(--fs-sm);color:var(--ink-500);}
.mag-demo-toggles li{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:var(--fs-base);}
```

- [ ] **Step 3: Integrar en `Asistente.jsx`**

- Estados: `const [config, setConfig] = useState(CONFIG_INSTITUCIONAL_INICIAL)` y `const [usuario, setUsuario] = useState(USUARIO_ACTUAL)`.
- `onConfig(parche)`: `setConfig((c) => ({ ...c, ...parche }))`; tras cambiar, si el modo elegido quedó deshabilitado, limpiar con `a.actualizar(...)` como se describe arriba (calcular el siguiente `config` primero, luego aplicar ambos).
- `onPermisos(v)`: `setUsuario((u) => ({ ...u, permisos: { ...u.permisos, multiagendamiento: v } }))`.
- `onEscenario(id)`: `a.aplicarEscenario(id)` (el hook ya conserva `demo` y salta a Recurrencia; si el usuario aún no tenía paciente, `borradorDeEscenario` ya trae a Carlos Muñoz).
- Montar `<DemoPanel … />` siempre (también en los estados sin paciente / sin permisos / resultado), para poder reactivar el permiso.

- [ ] **Step 4: Lint y verificación**

Run: `npx eslint src/Components/Multiagendamiento` → sin errores. Verificar: desactivar "Usuario con permiso" muestra "Sin permisos para multiagendar" y reactivarlo lo restablece; desactivar "Asignación: automática" oculta la elección en el paso Médico (queda solo profesional específico, sin tarjetas de decisión); desactivar "Horario común" deja solo "por día" sin chips; cada uno de los 5 escenarios carga y salta a Recurrencia.

- [ ] **Step 5: Commit**

```bash
git add src/Components/Multiagendamiento
git commit -m "feat(multiagendamiento): panel de escenarios de demo y casos de excepción" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 19: Verificación integral y documentación

**Files:**
- Modify: `AGENTS.md` (nueva sección "Multiagendamiento")
- (Temporal, fuera del repo) script de Playwright en el scratchpad.

- [ ] **Step 1: Suite completa, lint y tipos**

Run: `npm test`
Expected: todos los tests del repo PASS (incluidos los de Multiagendamiento).

Run: `npx eslint`
Expected: sin errores en todo el árbol (corregir lo introducido por esta feature; no tocar warnings ajenos).

Run: `npx -y -p typescript tsc --allowJs --noEmit --strict --target es2022 --module esnext --moduleResolution bundler --skipLibCheck --lib es2022,dom src/hooks/Multiagendamiento/fechasISO.js src/hooks/Multiagendamiento/recurrencia.js src/hooks/Multiagendamiento/disponibilidad.js src/hooks/Multiagendamiento/formato.js src/hooks/Multiagendamiento/validaciones.js src/hooks/Multiagendamiento/programacionesStore.js`
Expected: sin errores.

- [ ] **Step 2: Recorrido headless de los 4 escenarios + error total + persistencia**

Con `npm run dev` corriendo, escribir en el scratchpad (`C:\Users\cjgg_\AppData\Local\Temp\claude\s\936878416266\scratchpad\mag-e2e.mjs`) un script de Playwright (usar la instalación que ya tenga el proyecto; si no hay, `npx playwright install chromium` en el scratchpad) que, para cada escenario, abra `/programar-cita/multiagendamiento`, seleccione a Carlos Muñoz, abra "Escenario de demo", cargue el escenario, avance con "Continuar" y verifique:

| Escenario | Texto esperado en Disponibilidad | Resultado tras confirmar |
|---|---|---|
| fija-comun | indicadores `8 · 8 · 0`, "Disponibilidad completa" | "Programación creada", 8 citas |
| fija-por-dia | `14 · 7 · 7`, "Disponibilidad parcial" | "creada parcialmente", 7 creadas / 7 omitidas |
| auto-completa | `8 · 8 · 0`, fila 22.DIC.2026 con "Dr. Julián Torres" | "Programación creada" |
| auto-parcial | `9 · 6 · 3` | "creada parcialmente" |
| sin-disponibilidad | "Ninguna fecha disponible" y Continuar deshabilitado | — |

Casos adicionales: (a) con "Simular error de creación" → "No se pudo crear la programación"; "Reintentar" crea y en "Consultar programación" hay exactamente 8 citas (no 16). (b) con "Simular cambio de disponibilidad" → al confirmar aparece "La disponibilidad cambió antes de confirmar" y la siguiente confirmación crea 7. (c) tras crear, `?programacion=PRG-2026-0001` y recargar con F5 sigue mostrando la programación. (d) en el navegador no hay errores en consola (`page.on('console')`/`pageerror` vacíos). Cualquier fallo se corrige en el componente/servicio correspondiente y se vuelve a correr todo el recorrido.

> Un `curl` con 200 no es verificación suficiente (bug del React Compiler con deps nulas): el recorrido debe ser en navegador.

- [ ] **Step 3: Revisión de consistencia entre pantallas**

Para el escenario fija-por-dia comprobar manualmente que las cifras coinciden en las 4 pantallas: Disponibilidad (14/7/7) = Resumen (solicitadas 14, disponibles 7, conflictos 7) = Resultado (7 creadas, 7 omitidas) = Consultar programación (7 citas, 7 omitidas con los mismos motivos). Verificar también modo oscuro (`html[data-theme="dark"]`) en Disponibilidad y Resumen: filas de conflicto, indicadores y banners legibles.

- [ ] **Step 4: Documentar en `AGENTS.md`**

Agregar al final una sección `# Multiagendamiento` (mismo estilo que "Agenda de cirujanos"): ruta y entrada (`NuevaCitaDropdown` → `/programar-cita/multiagendamiento`, `?programacion=<id>` para consultar), módulos de lógica y tests (`npm test`, comando `tsc` con la lista de archivos de la Task 19 Step 1), servicio como única puerta (`multiagendamientoService.js`; para backend real basta reimplementarlo), `HOY_DEMO = '2026-12-10'` fijo, los 5 escenarios y sus cifras esperadas (tabla de la Task 19 Step 2), store en `sessionStorage` con idempotencia por clave, `DemoPanel` (no es producto), y **límites conocidos**: solo frecuencia semanal; sin edición/cancelación masiva de una programación; la deriva de revalidación es simulada; las citas creadas no aparecen todavía en la grilla de `/programar-cita`; `USUARIO_ACTUAL` es un mock; el wizard legacy de Nueva cita sigue siendo imperativo y no comparte código con este módulo. Mantener la sección corta y sin duplicar lo que ya dice el spec.

- [ ] **Step 5: Commit final**

```bash
git add AGENTS.md
git commit -m "docs: sección Multiagendamiento en AGENTS.md" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

## Self-Review (spec → tareas)

| Requisito del spec | Tarea |
|---|---|
| §1 ruta propia, entrada desde "Multiagendamiento" | 9 |
| §2 módulos de lógica + tests | 1–7 |
| §2 componentes reutilizables (SelectorDias, SelectorFrecuencia, SelectorHorarios, ModalidadAsignacion, IndicadoresDisponibilidad, TablaDisponibilidad, ResumenRecurrencia, ResumenProgramacion, EstadoResultado) | 11 (ModalidadAsignacion), 12, 13, 15, 16 (`PantallaResultado` + `EstadoExcepcion` cubren "estados de resultado") |
| §3 flujo, invalidación de dependientes, config institucional, modalidad única sin decisión | 5, 8, 11, 12 |
| §3 Médico sin fecha/hora, Servicio único | 11 |
| §4 recurrencia (semanas ISO, por fecha/cantidad, tope, caso de referencia) | 1, 4 |
| §5 disponibilidad determinista, 7 reglas en orden, fija/automática, 4 escenarios, revalidación simulada | 2, 3, 7 |
| §6 pantallas Recurrencia/Disponibilidad/Información/Resumen | 12–15 |
| §7 id `PRG-AAAA-NNNN`, idempotencia, citas independientes, conflictos conservados, sessionStorage, A/B/C, Consultar | 6, 7, 16, 17 |
| §8 los 14 estados/excepciones | paciente no encontrado/inactivo (10); sin permisos (10, 18); servicio no habilitado (11); sin profesionales (11); recurrencia incompleta, fecha final, cantidad, día sin horario (4, 12); ninguna fecha (13); parcial (13); cambio de disponibilidad (7, 15); error de creación y creación parcial (7, 16) |
| §9 verificación (tests, tipos, eslint, Playwright) | 19 |
| §10 fases | Fases 1–5 de este plan |

**Pendiente consciente (YAGNI, dentro del spec):** "Estados de resultado" como componente reutilizable se resolvió con `EstadoExcepcion` + `PantallaResultado` (un solo componente de estado en vez de uno por tipo).
