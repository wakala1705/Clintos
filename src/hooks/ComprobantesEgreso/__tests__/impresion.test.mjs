import test from 'node:test';
import assert from 'node:assert/strict';
import { contabilizar, numeroDe, soloDigitos } from '../impresion.js';

test('numeroDe ignora el prefijo del comprobante', () => {
  assert.equal(numeroDe({ numero: 'C0100086134' }), 100086134);
  assert.equal(soloDigitos('01-0a'), '010');
});

test('contabilizar pasa un activo a contabilizado y deja igual uno ya contabilizado', () => {
  const activo = { numero: 'C1', estado: 'activo' };
  assert.equal(contabilizar(activo).estado, 'contabilizado');
  assert.equal(activo.estado, 'activo');
  const ya = { numero: 'C3', estado: 'contabilizado' };
  assert.equal(contabilizar(ya), ya);
});
