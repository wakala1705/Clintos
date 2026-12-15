import test from 'node:test';
import assert from 'node:assert/strict';
import { COMPROBANTES } from '../mockComprobantes.js';
import { calcularTotales } from '../totales.js';
import {
  FORMULARIO_VACIO, claveDoc, aNumero, agregarFilaDocPagar, documentosPagables, documentosPagablesDeTercero, buscarDocumento, formularioDesdeDocumento, formularioDesdeFila,
  reemplazarFilaDocPagar, saldosDe, validarDetalle,
} from '../detalleDocPagar.js';

const c133 = COMPROBANTES.find((c) => c.numero === 'C0100086133');
const dp = documentosPagables()[0];

test('solo ofrece documentos contabilizados', () => {
  assert.ok(documentosPagables().length > 0);
  assert.ok(documentosPagables().every((d) => d.estado === 'contabilizado'));
});

test('al elegir el documento se autollena y el pago propone el saldo', () => {
  const f = formularioDesdeDocumento(dp);
  assert.equal(f.docNumero, dp.numero);
  assert.equal(f.razonSocial, dp.razonSocial);
  assert.equal(Number(f.valorPago), saldosDe(f).saldo);
});

test('valida documento, duplicado, pago > saldo y ajuste sin tipo', () => {
  const f = formularioDesdeDocumento(dp);
  assert.deepEqual(validarDetalle(f), {});
  assert.ok(validarDetalle({ ...f, docNumero: '' }).docNumero);
  assert.ok(validarDetalle(f, [claveDoc('DP', dp.numero)]).docNumero);
  assert.ok(validarDetalle({ ...f, valorPago: String(saldosDe(f).saldo + 1) }).valorPago);
  assert.ok(validarDetalle({ ...f, valorPago: '0' }).valorPago);
  assert.ok(validarDetalle({ ...f, valorAjuste: '10' }).idTipoAjuste);
});

test('agregar suma una fila, recalcula totales y no muta', () => {
  const antes = JSON.stringify(c133);
  const f = formularioDesdeDocumento(dp);
  const n = agregarFilaDocPagar(c133, f);
  assert.equal(n.docsPorPagar.length, c133.docsPorPagar.length + 1);
  assert.equal(n.docsPorPagar.at(-1).item, c133.docsPorPagar.length + 1);
  assert.equal(calcularTotales(n).cancelado, calcularTotales(c133).cancelado + Number(f.valorPago));
  assert.equal(JSON.stringify(c133), antes);
});

test('editar reemplaza solo esa fila (pago y ajuste)', () => {
  const fila = c133.docsPorPagar[0];
  const f = { ...formularioDesdeFila(fila), valorPago: '1000', idTipoAjuste: 'AJ-014', valorAjuste: '50' };
  const n = reemplazarFilaDocPagar(c133, fila.item, f);
  assert.equal(n.docsPorPagar[0].pago, 1000);
  assert.equal(n.docsPorPagar[0].idAjuste, 'AJ-014');
  assert.equal(n.docsPorPagar[0].ajuste, 50);
  assert.equal(n.docsPorPagar[1], c133.docsPorPagar[1]);
});

test('documento conocido se encuentra', () => {
  assert.ok(buscarDocumento(dp.numero));
});

test('comprobante contabilizado no admite agregar ni reemplazar filas', () => {
  const contabilizado = { ...c133, estado: 'contabilizado' };
  const f = formularioDesdeDocumento(dp);
  assert.equal(agregarFilaDocPagar(contabilizado, f), contabilizado);
  assert.equal(reemplazarFilaDocPagar(contabilizado, 1, f), contabilizado);
});

test('aNumero entiende el formato de moneda y números planos', () => {
  assert.equal(aNumero('1.234,50'), 1234.5);
  assert.equal(aNumero('534000'), 534000);
  assert.equal(aNumero('1234.5'), 1234.5);
  assert.equal(aNumero(''), 0);
  assert.equal(aNumero('abc'), 0);
});

test('LQ: se digita, valida tercero/duplicado y se guarda en liquidaciones', () => {
  const base = { ...FORMULARIO_VACIO, prefijo: 'LQ', docNumero: 'L0100009999', razonSocial: 'TERCERO X', totalDocumento: '5000', valorPago: '5000' };
  assert.deepEqual(validarDetalle(base), {});
  assert.ok(validarDetalle({ ...base, razonSocial: '' }).razonSocial);
  assert.ok(validarDetalle(base, [claveDoc('LQ', 'L0100009999')]).docNumero);
  assert.deepEqual(validarDetalle(base, [claveDoc('DP', 'L0100009999')]), {});
  const n = agregarFilaDocPagar(c133, base);
  assert.equal(n.liquidaciones.length, c133.liquidaciones.length + 1);
  assert.equal(n.docsPorPagar.length, c133.docsPorPagar.length);
  const fila = n.liquidaciones.at(-1);
  assert.equal(fila.liquidacion, 'L0100009999');
  assert.equal(calcularTotales(n).ingreso, calcularTotales(c133).ingreso + 5000);
  const editado = reemplazarFilaDocPagar(n, fila.item, { ...formularioDesdeFila(fila, 'liquidaciones'), valorPago: '1000' });
  assert.equal(editado.liquidaciones.at(-1).valorPago, 1000);
});

test('documentos pagables de un tercero: solo los suyos, y ninguno sin tercero', () => {
  const id = dp.idTercero;
  const suyos = documentosPagablesDeTercero(id);
  assert.ok(suyos.length > 0);
  assert.ok(suyos.every((d) => d.idTercero === id && d.estado === 'contabilizado'));
  assert.equal(suyos.length, documentosPagables().filter((d) => d.idTercero === id).length);
  assert.equal(documentosPagablesDeTercero(` ${id} `).length, suyos.length);
  assert.deepEqual(documentosPagablesDeTercero(''), []);
  assert.deepEqual(documentosPagablesDeTercero('999'), []);
});
