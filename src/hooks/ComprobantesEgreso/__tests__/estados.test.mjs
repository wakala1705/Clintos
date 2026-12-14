import test from 'node:test';
import assert from 'node:assert/strict';
import { admiteCambios, cantidadDetalles, motivoNoContabilizable, motivoSinCambios } from '../estados.js';

test('solo un comprobante activo admite cambios', () => {
  assert.equal(admiteCambios({ estado: 'activo' }), true);
  assert.equal(admiteCambios({ estado: 'contabilizado' }), false);
});

test('el motivo explica por qué no admite cambios', () => {
  assert.equal(motivoSinCambios({ estado: 'activo' }), undefined);
  assert.match(motivoSinCambios({ estado: 'contabilizado' }), /contabilizado/);
});

const vacio = { liquidaciones: [], docsPorPagar: [], facturas: [], detalleDocs: [], pagosTerceros: [] };

test('cuenta los detalles de todas las pestañas', () => {
  assert.equal(cantidadDetalles(vacio), 0);
  assert.equal(cantidadDetalles({ ...vacio, facturas: [{}], pagosTerceros: [{}, {}] }), 3);
});

test('solo se contabiliza un activo con al menos un detalle', () => {
  assert.equal(motivoNoContabilizable({ ...vacio, estado: 'activo', docsPorPagar: [{}] }), undefined);
  assert.match(motivoNoContabilizable({ ...vacio, estado: 'activo' }), /al menos un detalle/);
  assert.match(motivoNoContabilizable({ ...vacio, estado: 'contabilizado', docsPorPagar: [{}] }), /contabilizado/);
});
