import test from 'node:test';
import assert from 'node:assert/strict';
import { calcularItem, calcularTotales, redondear } from '../calculos.js';

const base = {
  valorNeto: 0, ivaPct: 0, descuento: 0, retefuentePct: 0, reteicaPct: 0, reteivaPct: 0, sobretasaPct: 0, autRet: false,
};

test('sin porcentajes el total es el neto', () => {
  const c = calcularItem({ ...base, valorNeto: 10000 });
  assert.equal(c.total, 10000);
  assert.equal(c.iva, 0);
});

test('IVA 19% suma al total', () => {
  const c = calcularItem({ ...base, valorNeto: 100000, ivaPct: 19 });
  assert.equal(c.iva, 19000);
  assert.equal(c.total, 119000);
});

test('retefuente y reteica restan sobre el neto', () => {
  const c = calcularItem({ ...base, valorNeto: 100000, retefuentePct: 4, reteicaPct: 0.966 });
  assert.equal(c.retefuente, 4000);
  assert.equal(c.reteica, 966);
  assert.equal(c.total, 95034);
});

test('reteiva se calcula sobre el IVA, no sobre el neto', () => {
  const c = calcularItem({ ...base, valorNeto: 100000, ivaPct: 19, reteivaPct: 15 });
  assert.equal(c.reteiva, 2850);
  assert.equal(c.total, 100000 + 19000 - 2850);
});

test('un autorretenedor no tiene retefuente', () => {
  const c = calcularItem({ ...base, valorNeto: 100000, retefuentePct: 4, autRet: true });
  assert.equal(c.retefuente, 0);
  assert.equal(c.total, 100000);
});

test('sobretasa y descuento restan', () => {
  const c = calcularItem({ ...base, valorNeto: 100000, sobretasaPct: 1, descuento: 500 });
  assert.equal(c.sobretasa, 1000);
  assert.equal(c.total, 98500);
});

test('redondea a centavos', () => {
  assert.equal(redondear(0.1 + 0.2), 0.3);
  assert.equal(calcularItem({ ...base, valorNeto: 333.33, ivaPct: 19 }).iva, 63.33);
});

test('totales suman cada concepto de todos los ítems', () => {
  const t = calcularTotales([
    { ...base, valorNeto: 100000, ivaPct: 19 },
    { ...base, valorNeto: 50000, retefuentePct: 4 },
  ]);
  assert.deepEqual(t, {
    neto: 150000, iva: 19000, retefuente: 2000, retecree: 0, reteica: 0, reteiva: 0, sobretasa: 0, descuento: 0, total: 167000,
  });
});

test('sin ítems todo es cero', () => {
  assert.equal(calcularTotales([]).total, 0);
});

test('retecree resta del total y es opcional', () => {
  const c = calcularItem({ ...base, valorNeto: 100000, retecreePct: 0.4 });
  assert.equal(c.retecree, 400);
  assert.equal(c.total, 99600);
  assert.equal(calcularItem({ ...base, valorNeto: 100000 }).retecree, 0);
});

test('retencionesDe suma retenciones y sobretasa (no el descuento): neto + IVA − descuento − retenciones = total', async () => {
  const { retencionesDe } = await import('../calculos.js');
  const c = calcularItem({ ...base, valorNeto: 100000, ivaPct: 19, descuento: 500, retefuentePct: 2.5, reteicaPct: 0.966, reteivaPct: 15, sobretasaPct: 1 });
  assert.equal(redondear(c.neto + c.iva - c.descuento - retencionesDe(c)), c.total);
});
