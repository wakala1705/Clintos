import test from 'node:test';
import assert from 'node:assert/strict';
import { errorClave, resumenMigracion } from '../migrarSeguridad.js';

test('clave: vacía o en blanco da error; con texto no', () => {
  assert.notEqual(errorClave(''), '');
  assert.notEqual(errorClave('   '), '');
  assert.notEqual(errorClave(undefined), '');
  assert.equal(errorClave('abc'), '');
});

test('resumen: cuenta usuarios y tolera cero', () => {
  assert.equal(resumenMigracion('usuarios', 3), 'Migración completada: 3 usuarios.');
  assert.equal(resumenMigracion('seguridad', 1), 'Migración completada: 1 usuarios con su seguridad.');
  assert.equal(resumenMigracion('usuarios', 0), 'No había usuarios para migrar.');
});
