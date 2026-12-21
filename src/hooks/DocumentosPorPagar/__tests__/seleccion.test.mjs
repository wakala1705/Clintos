import test from 'node:test';
import assert from 'node:assert/strict';
import { documentosMarcados, resumenSeleccion, fueraDeVista } from '../seleccion.js';

const item = (valorNeto) => ({
  item: 1, valorNeto, ivaPct: 0, retefuentePct: 0, reteicaPct: 0, reteivaPct: 0, sobretasaPct: 0, descuento: 0, autRet: false,
});
const DOCS = [
  { numero: '0000000003', estado: 'contabilizado', items: [item(300)] },
  { numero: '0000000001', estado: 'borrador', items: [item(100)] },
  { numero: '0000000002', estado: 'borrador', items: [] },
  { numero: '0000000004', estado: 'contabilizado', items: [] },
];

test('documentosMarcados devuelve lo marcado de menor a mayor e ignora números que ya no existen', () => {
  const lista = documentosMarcados(DOCS, new Set(['0000000003', '0000000001', '9999999999']));
  assert.deepEqual(lista.map((d) => d.numero), ['0000000001', '0000000003']);
});

test('resumenSeleccion separa lo que se puede contabilizar e imprimir (solo con ítems)', () => {
  const r = resumenSeleccion(DOCS, new Set(DOCS.map((d) => d.numero)));
  assert.equal(r.cantidad, 4);
  assert.equal(r.total, 400);
  assert.deepEqual(r.contabilizables.map((d) => d.numero), ['0000000001']);
  assert.deepEqual(r.imprimibles.map((d) => d.numero), ['0000000003']);
});

test('resumenSeleccion sin nada marcado', () => {
  const r = resumenSeleccion(DOCS, new Set());
  assert.deepEqual(r, { cantidad: 0, total: 0, contabilizables: [], imprimibles: [] });
});

test('cuenta los marcados que no están a la vista', () => {
  const visibles = [{ numero: 'A' }, { numero: 'B' }];
  assert.equal(fueraDeVista(new Set(['A', 'C', 'D']), visibles), 2);
  assert.equal(fueraDeVista(new Set(['A', 'B']), visibles), 0);
  assert.equal(fueraDeVista(new Set(), visibles), 0);
});
