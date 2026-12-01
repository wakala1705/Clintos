import test from 'node:test';
import assert from 'node:assert/strict';
import { filtrarTablas, porcentaje, TABLAS_ESTRUCTURA } from '../validarEstructuras.js';

test('filtrarTablas: sin texto devuelve todas', () => {
  assert.deepEqual(filtrarTablas(TABLAS_ESTRUCTURA, '  '), TABLAS_ESTRUCTURA);
});

test('filtrarTablas: ignora mayúsculas y filtra por contenido', () => {
  assert.deepEqual(filtrarTablas(TABLAS_ESTRUCTURA, 'afid'), ['AFIDOC', 'AFIDOCHC']);
});

test('filtrarTablas: sin coincidencias devuelve vacío', () => {
  assert.deepEqual(filtrarTablas(TABLAS_ESTRUCTURA, 'zzz'), []);
});

test('porcentaje: redondea y tolera total 0', () => {
  assert.equal(porcentaje(0, 0), 0);
  assert.equal(porcentaje(1, 3), 33);
  assert.equal(porcentaje(14, 14), 100);
});
