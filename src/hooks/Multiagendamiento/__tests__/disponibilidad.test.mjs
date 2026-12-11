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

test('una candidata que cruza la medianoche no queda disponible', () => {
  const asignacion = { modo: 'automatica', profesional: null };
  const r = validarDisponibilidad({
    candidatas: [{ fecha: '2026-12-15', diaIdx: 1, hora: '23:45', horaFin: '00:15' }],
    modo: 'automatica',
    profesionales: profesionalesElegibles(asignacion, 'MI', PROFESIONALES),
    agenda: AGENDA,
    servicioCodigo: '890302C',
    pacienteId: 'pac-001',
  });
  assert.equal(r.resumen.disponibles, 0);
});
