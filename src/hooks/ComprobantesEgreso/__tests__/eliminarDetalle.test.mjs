import test from 'node:test';
import assert from 'node:assert/strict';
import { COMPROBANTES } from '../mockComprobantes.js';
import { calcularTotales } from '../totales.js';
import { eliminarFilaDetalle, fuenteDeFila } from '../eliminarDetalle.js';

const c133 = COMPROBANTES.find((c) => c.numero === 'C0100086133');

test('elimina una factura, renumera y no muta el original', () => {
  const antes = JSON.stringify(c133);
  const n = eliminarFilaDetalle(c133, 'facturas', { item: 1 });
  assert.equal(n.facturas.length, 1);
  assert.deepEqual(n.facturas.map((f) => [f.item, f.doc]), [[1, 'FE-48990']]);
  assert.equal(JSON.stringify(c133), antes);
  assert.equal(c133.facturas.length, 2);
});

test('en "liquidaciones" usa origen/itemOrigen, no el item visible', () => {
  const fila = { item: 3, origen: 'docsPorPagar', itemOrigen: 2 };
  assert.deepEqual(fuenteDeFila('liquidaciones', fila), { lista: 'docsPorPagar', item: 2 });
  const n = eliminarFilaDetalle(c133, 'liquidaciones', fila);
  assert.deepEqual(n.docsPorPagar.map((d) => d.doc), ['0100075930']);
  assert.equal(n.liquidaciones.length, 1);
});

test('eliminar un documento por pagar actualiza los totales', () => {
  const antes = calcularTotales(c133);
  const n = eliminarFilaDetalle(c133, 'liquidaciones', { item: 3, origen: 'docsPorPagar', itemOrigen: 2 });
  const despues = calcularTotales(n);
  assert.equal(despues.cancelado, antes.cancelado - 1200000);
  assert.equal(despues.egreso, antes.egreso - 1200000);
});

test('eliminar una liquidación baja el total ingreso', () => {
  const n = eliminarFilaDetalle(c133, 'liquidaciones', { item: 1, origen: 'liquidaciones', itemOrigen: 1 });
  assert.equal(calcularTotales(n).ingreso, 0);
});

test('una fila inexistente no cambia nada', () => {
  assert.equal(eliminarFilaDetalle(c133, 'facturas', { item: 99 }), c133);
  assert.equal(eliminarFilaDetalle(c133, 'pagosTerceros', { item: 1 }), c133);
});

test('un comprobante contabilizado no admite eliminar filas', () => {
  const contabilizado = { ...c133, estado: 'contabilizado' };
  assert.equal(eliminarFilaDetalle(contabilizado, 'facturas', { item: 1 }), contabilizado);
});

test('eliminar un documento por pagar se lleva su detalle y renumera el resto', () => {
  const n = eliminarFilaDetalle(c133, 'liquidaciones', { item: 2, origen: 'docsPorPagar', itemOrigen: 1 });
  assert.deepEqual(n.detalleDocs.map((d) => [d.item, d.doc]), [[1, '0100075941']]);
});
