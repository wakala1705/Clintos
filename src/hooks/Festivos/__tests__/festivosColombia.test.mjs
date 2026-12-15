import { test } from 'node:test';
import assert from 'node:assert/strict';
import { festivosDelAnio, festivoDe, fechasFestivas } from '../festivosColombia.js';

// Calendario oficial de festivos nacionales de Colombia.
const OFICIAL_2026 = [
  '2026-01-01', '2026-01-12', '2026-03-23', '2026-04-02', '2026-04-03', '2026-05-01',
  '2026-05-18', '2026-06-08', '2026-06-15', '2026-06-29', '2026-07-20', '2026-08-07',
  '2026-08-17', '2026-10-12', '2026-11-02', '2026-11-16', '2026-12-08', '2026-12-25',
];
const OFICIAL_2027 = [
  '2027-01-01', '2027-01-11', '2027-03-22', '2027-03-25', '2027-03-26', '2027-05-01',
  '2027-05-10', '2027-05-31', '2027-06-07', '2027-07-05', '2027-07-20', '2027-08-07',
  '2027-08-16', '2027-10-18', '2027-11-01', '2027-11-15', '2027-12-08', '2027-12-25',
];

test('2026 coincide con el calendario oficial (18 festivos)', () => {
  assert.deepEqual(festivosDelAnio(2026).map((f) => f.fecha), OFICIAL_2026);
});

test('2027 coincide con el calendario oficial (18 festivos)', () => {
  assert.deepEqual(festivosDelAnio(2027).map((f) => f.fecha), OFICIAL_2027);
});

test('Ley Emiliani: un festivo que ya cae en lunes no se mueve', () => {
  // 29 jun 2026 es lunes.
  assert.equal(festivoDe('2026-06-29'), 'San Pedro y San Pablo');
});

test('festivoDe da el nombre o null', () => {
  assert.equal(festivoDe('2026-12-25'), 'Navidad');
  assert.equal(festivoDe('2027-01-11'), 'Día de los Reyes Magos');
  assert.equal(festivoDe('2027-01-06'), null);
  assert.equal(festivoDe('2026-12-15'), null);
});

test('festivoDe tolera entradas inválidas', () => {
  assert.equal(festivoDe(''), null);
  assert.equal(festivoDe(undefined), null);
  assert.equal(festivoDe('no-es-fecha'), null);
});

test('fechasFestivas junta varios años en orden', () => {
  const fechas = fechasFestivas(2026, 2027);
  assert.equal(fechas.length, 36);
  assert.equal(fechas[0], '2026-01-01');
  assert.equal(fechas[35], '2027-12-25');
});

test('cada año tiene 18 festivos con nombre', () => {
  for (const anio of [2025, 2028, 2030]) {
    const lista = festivosDelAnio(anio);
    assert.equal(lista.length, 18);
    assert.ok(lista.every((f) => f.nombre.length > 0));
  }
});

test('dos festivos el mismo lunes: festivoDe da los dos nombres', () => {
  // 30 jun 2025: San Pedro y San Pablo y Sagrado Corazón se trasladaron al mismo lunes.
  assert.equal(festivoDe('2025-06-30'), 'San Pedro y San Pablo · Sagrado Corazón de Jesús');
  // fechasFestivas no repite la fecha.
  assert.equal(fechasFestivas(2025, 2025).length, 17);
});
