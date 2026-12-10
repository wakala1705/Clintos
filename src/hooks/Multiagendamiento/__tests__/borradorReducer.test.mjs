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
