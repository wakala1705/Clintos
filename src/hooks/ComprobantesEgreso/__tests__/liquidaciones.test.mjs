import test from 'node:test';
import assert from 'node:assert/strict';
import { COMPROBANTES } from '../mockComprobantes.js';
import { crearLiquidaciones } from '../mockLiquidaciones.js';
import { filasLiquidacionesYDocs } from '../detalleComprobante.js';
import { agregarDocumentos, documentosPagablesDeTercero, formularioDesdeFila, saldoDocumento } from '../detalleDocPagar.js';
import { TERCEROS_CATALOGO } from '../../DocumentosPorPagar/mockCatalogo.js';
import { conPagos, problemasDePago } from '../../ContabilidadPagos/pagosFacturas.js';

const LIQ = crearLiquidaciones('2026-12-28');
const vacio = COMPROBANTES.find((c) => c.numero === 'C0100086134');
const deElectricaribe = documentosPagablesDeTercero('800199436', LIQ);

test('todos los terceros de ejemplo tienen liquidaciones, con su misma razón social', () => {
  for (const [id, razon] of TERCEROS_CATALOGO) {
    const suyas = documentosPagablesDeTercero(id, LIQ);
    assert.ok(suyas.length > 0, id);
    assert.ok(suyas.every((l) => l.razonSocial === razon), id);
  }
});

test('agregar liquidaciones: van a su lista, cada una por su saldo y sin repetir', () => {
  const n = agregarDocumentos(vacio, deElectricaribe);
  assert.deepEqual(n.liquidaciones.map((l) => [l.item, l.liquidacion, l.valorPago]), [[1, 'L0100002212', 4350000], [2, 'L0100002213', 865000]]);
  assert.equal(n.docsPorPagar.length, 0);
  assert.equal(agregarDocumentos(n, deElectricaribe).liquidaciones.length, 2);
  const [f] = filasLiquidacionesYDocs(n, LIQ);
  assert.deepEqual([f.tipo, f.docProveedor, f.saldo, f.queda], ['LQ', 'Factura N° EC-997410', 4350000, 0]);
  assert.equal(f.factura.vence, f.vence); // la columna Vence lee el documento de la fila
  assert.equal(formularioDesdeFila(n.liquidaciones[0], 'liquidaciones', LIQ).prefijo, 'LQ');
});

test('pagada con un comprobante contabilizado: baja el saldo, deja de ofrecerse y bloquea a otro', () => {
  const pagado = { ...agregarDocumentos(vacio, [deElectricaribe[0]]), estado: 'contabilizado' };
  const otro = { ...agregarDocumentos(vacio, [deElectricaribe[0]]), numero: 'C2' };
  assert.deepEqual(problemasDePago(otro, [], conPagos(LIQ, [otro], 'liquidaciones')), []);
  const vigentes = conPagos(LIQ, [pagado, otro], 'liquidaciones');
  assert.equal(saldoDocumento(vigentes.find((l) => l.numero === 'L0100002212')), 0);
  assert.deepEqual(documentosPagablesDeTercero('800199436', vigentes).map((l) => l.numero), ['L0100002213']);
  const [p] = problemasDePago(otro, [], vigentes);
  assert.equal(p.numero, 'L0100002212');
  assert.equal(p.liquidacion, true);
});
