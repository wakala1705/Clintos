import test from 'node:test';
import assert from 'node:assert/strict';
import { COMPROBANTES } from '../mockComprobantes.js';
import { calcularTotales } from '../totales.js';
import {
  FORMULARIO_VACIO, claveDoc, aNumero, agregarFilaDocPagar, documentosPagables, documentosPagablesDeTercero, buscarDocumento, formularioDesdeDocumento, formularioDesdeFila,
  reemplazarFilaDocPagar, saldosDe, validarDetalle, saldoDocumento, numeroEnGrilla, agregarDocumentos, sumaSaldos,
} from '../detalleDocPagar.js';
import { DOCUMENTOS } from '../../DocumentosPorPagar/mockCatalogo.js';
import { estadoPago } from '../../DocumentosPorPagar/estadoPago.js';

const c133 = COMPROBANTES.find((c) => c.numero === 'C0100086133');
const dp = documentosPagables(DOCUMENTOS)[0];

test('solo ofrece documentos contabilizados', () => {
  assert.ok(documentosPagables(DOCUMENTOS).length > 0);
  assert.ok(documentosPagables(DOCUMENTOS).every((d) => d.estado === 'contabilizado'));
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
  const f = { ...formularioDesdeFila(fila, 'docsPorPagar', DOCUMENTOS), valorPago: '1000', idTipoAjuste: 'AJ-014', valorAjuste: '50' };
  const n = reemplazarFilaDocPagar(c133, fila.item, f);
  assert.equal(n.docsPorPagar[0].pago, 1000);
  assert.equal(n.docsPorPagar[0].idAjuste, 'AJ-014');
  assert.equal(n.docsPorPagar[0].ajuste, 50);
  assert.equal(n.docsPorPagar[1], c133.docsPorPagar[1]);
});

test('documento conocido se encuentra', () => {
  assert.ok(buscarDocumento(dp.numero, DOCUMENTOS));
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
  const suyos = documentosPagablesDeTercero(id, DOCUMENTOS);
  assert.ok(suyos.length > 0);
  assert.ok(suyos.every((d) => d.idTercero === id && d.estado === 'contabilizado'));
  assert.equal(suyos.length, documentosPagables(DOCUMENTOS).filter((d) => d.idTercero === id).length);
  assert.equal(documentosPagablesDeTercero(` ${id} `, DOCUMENTOS).length, suyos.length);
  assert.deepEqual(documentosPagablesDeTercero('', DOCUMENTOS), []);
  assert.deepEqual(documentosPagablesDeTercero('999', DOCUMENTOS), []);
});

// Una factura pagada en parte con otro comprobante (CE-004470).
const parcial = DOCUMENTOS.find((d) => d.numero === '0100075939');

test('el saldo descuenta lo ya pagado: es el mismo de Documentos por pagar', () => {
  const ep = estadoPago(parcial);
  assert.ok(ep.pagado > 0 && ep.saldo > 0);
  assert.equal(saldoDocumento(parcial), ep.saldo);
  const f = formularioDesdeDocumento(parcial);
  assert.equal(saldosDe(f).saldo, ep.saldo);
  assert.equal(Number(f.valorPago), ep.saldo);
  assert.equal(aNumero(f.pagadoAntes), ep.pagado);
});

test('no deja pagar más que el saldo de una factura pagada en parte', () => {
  const f = formularioDesdeDocumento(parcial);
  assert.deepEqual(validarDetalle(f), {});
  assert.ok(validarDetalle({ ...f, valorPago: String(estadoPago(parcial).total) }).valorPago);
  assert.ok(validarDetalle({ ...f, valorPago: String(saldoDocumento(parcial) + 1) }).valorPago);
});

test('una factura sin saldo no se ofrece para pagar', () => {
  const pagada = { ...parcial, numero: 'X-PAGADA', comprobantes: [{ numero: 'CE-1', total: estadoPago(parcial).total }] };
  assert.equal(saldoDocumento(pagada), 0);
  assert.deepEqual(documentosPagables([pagada, parcial]).map((d) => d.numero), [parcial.numero]);
});

test('editar una fila sin documento en el catálogo usa el saldo que guardó la fila', () => {
  const lq = c133.liquidaciones[0];
  const f = formularioDesdeFila(lq, 'liquidaciones');
  assert.equal(saldosDe(f).saldo, lq.saldo);
  assert.equal(validarDetalle(f).valorPago, undefined);
});

test('número en la grilla: liquidaciones primero, después documentos', () => {
  const c = { liquidaciones: [{}, {}], docsPorPagar: [{}, {}, {}] };
  assert.equal(numeroEnGrilla(c, 'LQ', 1), 1);
  assert.equal(numeroEnGrilla(c, 'DP', 1), 3);
  assert.equal(numeroEnGrilla(c, 'DP'), 6);
  assert.equal(numeroEnGrilla(c, 'LQ'), 3);
});

test('agregar varios documentos: cada uno por su saldo, sin repetir y sin mutar', () => {
  const antes = JSON.stringify(c133);
  const yaEsta = DOCUMENTOS.find((d) => d.numero === c133.docsPorPagar[0].doc);
  const nuevos = documentosPagables(DOCUMENTOS).filter((d) => !c133.docsPorPagar.some((f) => f.doc === d.numero)).slice(0, 3);
  const n = agregarDocumentos(c133, [...nuevos, ...(yaEsta ? [yaEsta] : [])]);
  assert.equal(n.docsPorPagar.length, c133.docsPorPagar.length + nuevos.length);
  nuevos.forEach((d, i) => {
    const fila = n.docsPorPagar[c133.docsPorPagar.length + i];
    assert.equal(fila.doc, d.numero);
    assert.equal(fila.pago, saldoDocumento(d));
    assert.equal(fila.item, c133.docsPorPagar.length + i + 1);
  });
  assert.equal(calcularTotales(n).cancelado, calcularTotales(c133).cancelado + sumaSaldos(nuevos));
  assert.equal(JSON.stringify(c133), antes);
  const contabilizado = { ...c133, estado: 'contabilizado' };
  assert.equal(agregarDocumentos(contabilizado, nuevos), contabilizado);
});

test('editar una fila usa el saldo vigente de la factura, no el que tenía al agregarla', () => {
  const c = agregarDocumentos({ ...c133, docsPorPagar: [] }, [parcial]);
  const fila = c.docsPorPagar[0];
  const otroPago = { ...parcial, comprobantes: [...parcial.comprobantes, { numero: 'C1', total: 50000 }] };
  const f = formularioDesdeFila({ ...fila, referencia: 'R-1' }, 'docsPorPagar', [otroPago]);
  assert.equal(saldosDe(f).saldo, saldoDocumento(otroPago));
  assert.equal(f.referencia, 'R-1');
  assert.equal(aNumero(f.valorPago), fila.pago);
  assert.ok(validarDetalle(f).valorPago);
});
