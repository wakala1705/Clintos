import test from 'node:test';
import assert from 'node:assert/strict';
import { conPagos, pagosDeFactura, problemasDePago, sinPagosDerivados } from '../pagosFacturas.js';
import { estadoPago } from '../../DocumentosPorPagar/estadoPago.js';
import { motivoNoAnulable } from '../../DocumentosPorPagar/estados.js';
import { crearDocumentos } from '../../DocumentosPorPagar/mockCatalogo.js';
import { COMPROBANTES } from '../../ComprobantesEgreso/mockComprobantes.js';
import { agregarDocumentos } from '../../ComprobantesEgreso/detalleDocPagar.js';

const FACTURAS = crearDocumentos('2026-12-28');
// Contabilizada y sin pagos: total 10.000.
const factura = FACTURAS.find((d) => d.numero === '0100075929');
const comprobante = (numero, pago, extra = {}) => ({
  numero, estado: 'contabilizado', noCheque: 0, ctaDesembolso: '4800024051', pagoElectronico: true,
  fecha: '2026-12-28', fechaPago: '2026-12-30',
  docsPorPagar: [{ item: 1, doc: factura.numero, pago, ajuste: 0 }], ...extra,
});
const vigente = (comprobantes) => conPagos(FACTURAS, comprobantes).find((d) => d.numero === factura.numero);

test('un comprobante contabilizado paga; uno en borrador, no', () => {
  assert.equal(estadoPago(vigente([comprobante('C1', 4000, { estado: 'activo' })])).tipo, 'sin');
  const parcial = vigente([comprobante('C1', 4000)]);
  assert.equal(estadoPago(parcial).tipo, 'parcial');
  assert.equal(estadoPago(parcial).saldo, 6000);
  assert.equal(estadoPago(vigente([comprobante('C1', 4000), comprobante('C2', 6000)])).tipo, 'pagado');
});

test('la fila del pago trae los datos del comprobante', () => {
  assert.deepEqual(pagosDeFactura(factura.numero, [comprobante('C1', 4000), comprobante('C2', 1000, { noCheque: 88, pagoElectronico: false, fechaPago: '' })]), [
    { numero: 'C1', noCheque: '—', idCuenta: '4800024051', elec: true, fecha: '2026-12-30', total: 4000, derivado: true },
    { numero: 'C2', noCheque: '88', idCuenta: '4800024051', elec: false, fecha: '2026-12-28', total: 1000, derivado: true },
  ]);
});

test('el ajuste no baja el saldo', () => {
  const c = comprobante('C1', 4000);
  c.docsPorPagar[0].ajuste = 6000;
  assert.equal(estadoPago(vigente([c])).saldo, 6000);
});

test('una factura sin pagos derivados queda igual; los de ejemplo se conservan y nada se repite', () => {
  const r = conPagos(FACTURAS, []);
  assert.ok(r.every((d, i) => d === FACTURAS[i]));
  const conCE = FACTURAS.find((d) => d.numero === '0100075939');
  const c = comprobante('C1', 100, { docsPorPagar: [{ item: 1, doc: conCE.numero, pago: 100 }] });
  const una = conPagos([conCE], [c]);
  assert.deepEqual(una[0].comprobantes.map((x) => x.numero), ['CE-004470', 'C1']);
  assert.deepEqual(conPagos(una, [c])[0].comprobantes.length, 2);
  assert.deepEqual(sinPagosDerivados(una[0]), conCE);
  assert.equal(sinPagosDerivados(conCE), conCE);
});

test('una factura pagada desde un comprobante ya no se puede anular', () => {
  assert.equal(motivoNoAnulable(factura), undefined);
  assert.ok(motivoNoAnulable(vigente([comprobante('C1', 1)])));
});

test('problemasDePago: válido, saldo superado, borrador, anulada e inexistente', () => {
  const activo = (pago, doc = factura.numero) => comprobante('C9', pago, { estado: 'activo', docsPorPagar: [{ item: 1, doc, pago }] });
  assert.deepEqual(problemasDePago(activo(10000), FACTURAS), []);
  assert.deepEqual(problemasDePago(activo(10001), FACTURAS), [{ numero: factura.numero, motivo: 'El pago (10.001,00) supera el saldo (10.000,00).' }]);
  const con = (estado) => FACTURAS.map((d) => (d === factura ? { ...d, estado } : d));
  assert.match(problemasDePago(activo(1), con('borrador'))[0].motivo, /borrador/);
  assert.match(problemasDePago(activo(1), con('anulado'))[0].motivo, /anulada/);
  assert.deepEqual(problemasDePago(activo(1, 'NO-EXISTE'), FACTURAS), []);
});

test('la misma factura en dos comprobantes: contabilizado uno, el otro queda bloqueado', () => {
  const vacio = { ...COMPROBANTES[0], numero: 'CA' };
  const a = agregarDocumentos(vacio, [factura]);
  const b = { ...a, numero: 'CB' };
  assert.deepEqual(problemasDePago(b, conPagos(FACTURAS, [a, b])), []);
  const facturas = conPagos(FACTURAS, [{ ...a, estado: 'contabilizado' }, b]);
  assert.equal(problemasDePago(b, facturas)[0].numero, factura.numero);
});
