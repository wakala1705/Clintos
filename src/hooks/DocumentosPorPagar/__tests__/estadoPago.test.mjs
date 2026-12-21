import test from 'node:test';
import assert from 'node:assert/strict';
import { estadoPago } from '../estadoPago.js';

const item = (valorNeto) => ({
  valorNeto, ivaPct: 0, descuento: 0, retefuentePct: 0, reteicaPct: 0, reteivaPct: 0, sobretasaPct: 0, autRet: false,
});
const doc = (extra) => ({ items: [item(1000)], comprobantes: [], cajaMenor: [], ...extra });

test('sin comprobantes ni caja menor = sin pago', () => {
  const e = estadoPago(doc());
  assert.equal(e.tipo, 'sin');
  assert.equal(e.pagado, 0);
  assert.equal(e.saldo, 1000);
  assert.deepEqual(e.referencias, []);
});

test('pagos por debajo del total = parcial, con su saldo', () => {
  const e = estadoPago(doc({ comprobantes: [{ numero: 'CE-1', total: 400.5 }] }));
  assert.equal(e.tipo, 'parcial');
  assert.equal(e.saldo, 599.5);
});

test('suma comprobantes y caja menor; si cubren el total = pagado', () => {
  const e = estadoPago(doc({
    comprobantes: [{ numero: 'CE-1', total: 600 }],
    cajaMenor: [{ numero: 'ECM-1', valorPago: 400 }],
  }));
  assert.equal(e.tipo, 'pagado');
  assert.equal(e.pagado, 1000);
  assert.equal(e.saldo, 0);
  assert.deepEqual(e.referencias, ['CE-1', 'ECM-1']);
});

test('un pago mayor al total cuenta como pagado (saldo 0)', () => {
  assert.equal(estadoPago(doc({ cajaMenor: [{ numero: 'ECM-1', valorPago: 1200 }] })).saldo, 0);
});

test('tolera documentos sin listas de pagos', () => {
  assert.equal(estadoPago({ items: [item(10)] }).tipo, 'sin');
});

test('los anticipos aplicados descuentan del saldo', () => {
  const e = estadoPago(doc({ anticipos: [{ numero: 'AN-1', valor: 300 }] }));
  assert.equal(e.tipo, 'parcial');
  assert.equal(e.anticipos, 300);
  assert.equal(e.saldo, 700);
});

test('anticipos + pagos que cubren el total = pagado', () => {
  const e = estadoPago(doc({
    anticipos: [{ numero: 'AN-1', valor: 300 }],
    comprobantes: [{ numero: 'CE-1', total: 700 }],
  }));
  assert.equal(e.tipo, 'pagado');
  assert.equal(e.saldo, 0);
});
