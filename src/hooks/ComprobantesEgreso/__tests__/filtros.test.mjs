import test from 'node:test';
import assert from 'node:assert/strict';
import { COMPROBANTES } from '../mockComprobantes.js';
import {
  FILTROS_INICIALES, contarFiltrosAvanzados, filtrarComprobantes, hayFiltrosActivos,
} from '../filtros.js';
import { calcularTotales } from '../totales.js';

const HOY = '2026-12-02';
const f = (patch) => ({ ...FILTROS_INICIALES, ...patch });

test('sin filtros devuelve todo', () => {
  assert.equal(filtrarComprobantes(COMPROBANTES, FILTROS_INICIALES, HOY).length, COMPROBANTES.length);
});

test('busca por número, tercero, cheque y factura de proveedor', () => {
  assert.equal(filtrarComprobantes(COMPROBANTES, f({ query: '86134' }), HOY).length, 1);
  assert.ok(filtrarComprobantes(COMPROBANTES, f({ campoBusqueda: 'tercero', query: 'arroyo' }), HOY).length >= 1);
  assert.equal(filtrarComprobantes(COMPROBANTES, f({ campoBusqueda: 'noCheque', query: '118204' }), HOY).length, 1);
  assert.equal(filtrarComprobantes(COMPROBANTES, f({ campoBusqueda: 'noFacProve', query: 'FE-48990' }), HOY).length, 1);
});

test('filtra por estado, año y pago electrónico', () => {
  assert.ok(filtrarComprobantes(COMPROBANTES, f({ estado: 'contabilizado' }), HOY).every((c) => c.estado === 'contabilizado'));
  assert.ok(filtrarComprobantes(COMPROBANTES, f({ anio: '2025' }), HOY).every((c) => c.fecha.startsWith('2025')));
  assert.ok(filtrarComprobantes(COMPROBANTES, f({ pagoElectronico: 'si' }), HOY).every((c) => c.pagoElectronico));
});

test('"del día" deja solo los de hoy', () => {
  const r = filtrarComprobantes(COMPROBANTES, f({ delDia: true }), HOY);
  assert.ok(r.length >= 1 && r.every((c) => c.fecha === HOY));
});

test('ignorar "estado" sirve para los conteos de los chips', () => {
  const base = filtrarComprobantes(COMPROBANTES, f({ estado: 'contabilizado' }), HOY, 'estado');
  assert.equal(base.length, COMPROBANTES.length);
});

test('contadores de filtros', () => {
  assert.equal(hayFiltrosActivos(FILTROS_INICIALES), false);
  assert.equal(hayFiltrosActivos(f({ campoBusqueda: 'tercero' })), false);
  assert.equal(hayFiltrosActivos(f({ estado: 'activo' })), true);
  assert.equal(contarFiltrosAvanzados(f({ anio: '2026', delDia: true })), 2);
});

test('totales: egreso = pagos − ajustes + terceros', () => {
  const c = COMPROBANTES.find((x) => x.numero === 'C0100086131');
  assert.deepEqual(calcularTotales(c), {
    cancelado: 3000000, ajustes: 200000, ingreso: 3000000, egreso: 2800000,
  });
  const vacio = COMPROBANTES.find((x) => x.numero === 'C0100086134');
  assert.equal(calcularTotales(vacio).egreso, 0);
  const conTerceros = COMPROBANTES.find((x) => x.numero === 'C0100086129');
  assert.equal(calcularTotales(conTerceros).egreso, 14500000 + 362500);
});
