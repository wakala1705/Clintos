import test from 'node:test';
import assert from 'node:assert/strict';
import { admiteCambios, motivoSinCambios } from '../estados.js';

test('solo un comprobante activo admite cambios', () => {
  assert.equal(admiteCambios({ estado: 'activo' }), true);
  assert.equal(admiteCambios({ estado: 'contabilizado' }), false);
});

test('el motivo explica por qué no admite cambios', () => {
  assert.equal(motivoSinCambios({ estado: 'activo' }), undefined);
  assert.match(motivoSinCambios({ estado: 'contabilizado' }), /contabilizado/);
});
