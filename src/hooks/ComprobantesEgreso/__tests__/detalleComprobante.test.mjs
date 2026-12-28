import test from 'node:test';
import assert from 'node:assert/strict';
import { datosPago, filasLiquidacionesYDocs, itemsDeDocumento } from '../detalleComprobante.js';

const base = {
  numero: 'C1', estado: 'activo', idTercero: '900123456', ctaDesembolso: '4800024051', noCheque: 0, chePostf: 0,
  apertura: '', cntDestino: '', liquidaciones: [], docsPorPagar: [], detalleDocs: [],
};
const valor = (c, label) => datosPago({ ...base, ...c }).find((d) => d.label === label);
const factura = {
  numero: '01', estado: 'contabilizado', tipoDoc: 'Factura', noDocumento: 'FE-9', concepto: 'Insumos', vence: '2026-12-30',
  items: [], comprobantes: [], cajaMenor: [], anticipos: [],
};
const docPagar = (pago, saldo) => ({ item: 1, doc: '01', saldo, tercero: 'X', referencia: '', pago, ajuste: 0 });

test('datosPago: transferencia muestra cuenta de origen con nombre y cuenta destino del tercero', () => {
  const c = { tipoOperacion: 'Transferencia', cntDestino: 'CT-0201' };
  assert.equal(valor(c, 'Cuenta de desembolso').valor, '4800024051 · Crédito Cesantías');
  assert.equal(valor(c, 'Cuenta destino').valor, 'Banco de Bogotá · Corriente · 450123987');
  assert.equal(valor(c, 'Cuenta destino').falta, false);
  assert.equal(valor(c, 'Cheque'), undefined);
});

test('datosPago: avisa la cuenta destino que falta o que es de otro tercero', () => {
  assert.equal(valor({ tipoOperacion: 'Transferencia' }, 'Cuenta destino').falta, true);
  assert.equal(valor({ tipoOperacion: 'Consignación', cntDestino: 'CT-0101' }, 'Cuenta destino').falta, true);
});

test('datosPago: cheque postfechado sin cuenta destino; efectivo con su apertura', () => {
  const cheque = { tipoOperacion: 'Cheque', noCheque: 118204, chePostf: 1 };
  assert.equal(valor(cheque, 'Cheque').valor, '118204 · postfechado');
  assert.equal(valor(cheque, 'Cuenta destino'), undefined);
  assert.equal(valor({ tipoOperacion: 'Efectivo', prefijoTrans: 'AP', idTrans: '7' }, 'Apertura de caja').valor, 'AP - 7');
});

test('filas: toma de la factura el documento del proveedor, el concepto y el vencimiento', () => {
  const [f] = filasLiquidacionesYDocs({ ...base, docsPorPagar: [docPagar(40, 100)] }, [factura]);
  assert.equal(f.docProveedor, 'Factura N° FE-9');
  assert.equal(f.concepto, 'Insumos');
  assert.equal(f.vence, '2026-12-30');
});

test('filas: en borrador usa el saldo vigente; contabilizado, el que tenía antes del pago', () => {
  const docsPorPagar = [docPagar(40, 100)];
  // La factura de prueba no tiene ítems: su saldo vigente es 0.
  const [b] = filasLiquidacionesYDocs({ ...base, docsPorPagar }, [factura]);
  assert.deepEqual([b.saldo, b.queda], [0, -40]);
  const [k] = filasLiquidacionesYDocs({ ...base, estado: 'contabilizado', docsPorPagar }, [factura]);
  assert.deepEqual([k.saldo, k.queda], [100, 60]);
});

test('filas: sin factura en el catálogo conserva lo guardado; LQ y DP se numeran seguidas', () => {
  const liquidaciones = [{ item: 1, liquidacion: 'L1', saldo: 50, tercero: 'X', concepto: 'Liq', referencia: '', valorPago: 50, idAjuste: '', valorAjuste: 0 }];
  const filas = filasLiquidacionesYDocs({ ...base, liquidaciones, docsPorPagar: [docPagar(100, 100)] }, []);
  assert.deepEqual(filas.map((f) => [f.item, f.tipo, f.queda, f.docProveedor]), [[1, 'LQ', 0, ''], [2, 'DP', 0, '']]);
});

test('ítems: de la factura con sus impuestos; sin factura, del detalle guardado', () => {
  const item = {
    item: 1, gasto: 'Aseo', codGasto: '205', detalle: 'Mensual', cCosto: '01', valorNeto: 1000, ivaPct: 19, retefuentePct: 4,
    reteicaPct: 0, reteivaPct: 0, sobretasaPct: 0, descuento: 0, autRet: false,
  };
  const c = { ...base, detalleDocs: [{ item: 3, doc: '01', codGasto: '9', gasto: 'G', detalle: 'D', valor: 70 }, { item: 4, doc: '02', valor: 1 }] };
  const [f] = itemsDeDocumento(c, '01', { ...factura, items: [item] });
  assert.deepEqual([f.neto, f.iva, f.deducciones, f.total], [1000, 190, 40, 1150]);
  const guardado = itemsDeDocumento(c, '01', null);
  assert.deepEqual(guardado.map((i) => [i.gasto, i.total, i.neto]), [['G', 70, undefined]]);
});
