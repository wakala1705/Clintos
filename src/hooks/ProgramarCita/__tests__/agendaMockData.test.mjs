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
