import test from 'node:test';
import assert from 'node:assert/strict';
import { NC_SERVICIOS, serviciosDeEspecialidad } from '../serviciosNuevaCita.js';
import { SPECIALTIES } from '../../ProgramarCita/agendaMockData.js';

const codigo = (/** @type {string} */ id) => SPECIALTIES.find((s) => s.id === id)?.codigo ?? '';
const ids = (/** @type {string} */ id) => serviciosDeEspecialidad(codigo(id)).map((s) => s.id);

test('Fisioterapia solo ve servicios de fisioterapia', () => {
  assert.deepEqual(ids('fisioterapia'), ['890211C', '931000C']);
});

test('Medicina General solo ve la consulta de medicina general', () => {
  assert.deepEqual(ids('medgen'), ['810100C']);
});

test('Cardiología ve las consultas de especialista y sus exámenes', () => {
  assert.deepEqual(ids('cardiologia'), ['890302-98C', '890302-99C', '881202C', '895100C', '890228C', '890328C', '895101C']);
});

test('otra especialidad ve solo las consultas de especialista', () => {
  assert.deepEqual(ids('pedia'), ['890302-98C', '890302-99C', '890228C', '890328C']);
});

test('sin especialidad o con un código desconocido no hay servicios', () => {
  assert.deepEqual(serviciosDeEspecialidad(null), []);
  assert.deepEqual(serviciosDeEspecialidad('zzz'), []);
});

test('ids de servicio únicos y especialidades de soloPara existentes', () => {
  assert.equal(new Set(NC_SERVICIOS.map((s) => s.id)).size, NC_SERVICIOS.length);
  for (const s of NC_SERVICIOS) {
    for (const id of s.soloPara ?? []) assert.ok(SPECIALTIES.some((e) => e.id === id), `${s.id} -> ${id}`);
  }
});
