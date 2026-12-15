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

test('horario con formato de hora malformado', () => {
  for (const hora of ['7:00', '24:00', '07:60', '0700']) {
    assert.ok(validarRecurrencia({ ...ok, horario: { modo: 'comun', hora } }, HOY).errores.hora, hora);
  }
  const r = validarRecurrencia({ ...ok, horario: { modo: 'por-dia', horas: { 1: '7:00', 3: '14:00' } } }, HOY);
  assert.deepEqual(r.errores.horas, { 1: 'Falta la hora.' });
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

test('la cita no puede cruzar la medianoche (hora común)', () => {
  const r = validarRecurrencia({ ...ok, horario: { modo: 'comun', hora: '23:45' } }, HOY);
  assert.equal(r.ok, false);
  assert.ok(r.errores.hora);
  assert.equal(validarRecurrencia({ ...ok, horario: { modo: 'comun', hora: '23:30' } }, HOY).ok, true);
});

test('la cita no puede cruzar la medianoche (horario por día)', () => {
  const r = validarRecurrencia({ ...ok, horario: { modo: 'por-dia', horas: { 1: '07:00', 3: '23:45' } } }, HOY);
  assert.equal(r.ok, false);
  assert.ok(r.errores.horas?.[3]);
  assert.equal(r.errores.horas?.[1], undefined);
});

test('intervalo por frecuencia: hasta 30 días y 12 meses', () => {
  const diaria = { ...ok, frecuencia: 'diaria', intervaloDias: 31 };
  assert.equal(validarRecurrencia(diaria, HOY).errores.intervalo, 'Indica un intervalo entre 1 y 30 días.');
  assert.equal(validarRecurrencia({ ...diaria, intervaloDias: 30 }, HOY).errores.intervalo, undefined);
  const mensual = { ...ok, frecuencia: 'mensual', intervaloMeses: 13, mensual: { modo: 'dia-mes', dia: 20 } };
  assert.equal(validarRecurrencia(mensual, HOY).errores.intervalo, 'Indica un intervalo entre 1 y 12 meses.');
});

test('mensual no pide días de atención, sí el día del mes y horario común', () => {
  const mensual = { ...ok, frecuencia: 'mensual', intervaloMeses: 1, dias: [], mensual: { modo: 'dia-mes', dia: 20 } };
  assert.deepEqual(validarRecurrencia(mensual, HOY), { ok: true, errores: {} });
  assert.ok(validarRecurrencia({ ...mensual, mensual: { modo: 'dia-mes', dia: 0 } }, HOY).errores.mensual);
  assert.ok(validarRecurrencia({ ...mensual, mensual: { modo: 'dia-semana', ordinal: 5, diaSemana: 1 } }, HOY).errores.mensual);
  assert.equal(validarRecurrencia({ ...mensual, horario: { modo: 'por-dia', horas: {} } }, HOY).errores.hora, 'Indica la hora de inicio.');
});

test('diaria no pide días de atención y exige horario común', () => {
  const diaria = { ...ok, frecuencia: 'diaria', intervaloDias: 1, dias: [], excluirFinDeSemana: true };
  assert.deepEqual(validarRecurrencia(diaria, HOY), { ok: true, errores: {} });
  assert.equal(validarRecurrencia({ ...diaria, horario: { modo: 'por-dia', horas: {} } }, HOY).errores.hora, 'Indica la hora de inicio.');
});
