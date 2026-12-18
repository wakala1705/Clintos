import test from 'node:test';
import assert from 'node:assert/strict';
import {
  alternar, alternarTodos, comprobantesMarcados, estadoTodos, resumenSeleccion,
} from '../seleccion.js';

const vacio = { liquidaciones: [], docsPorPagar: [], facturas: [], detalleDocs: [], pagosTerceros: [] };
const comp = (numero, pago, ajuste = 0) => ({ ...vacio, numero, docsPorPagar: [{ pago, ajuste }] });

const A = comp('C0100000003', 1000.1);
const B = comp('C0100000001', 500, 100);
const C = comp('C0100000002', 250.25);
const todos = [A, B, C];

test('alternar marca y desmarca sin mutar', () => {
  const vacioSet = new Set();
  const uno = alternar(vacioSet, 'X');
  assert.deepEqual([...uno], ['X']);
  assert.equal(vacioSet.size, 0);
  assert.equal(alternar(uno, 'X').size, 0);
});

test('estadoTodos según lo marcado en los visibles', () => {
  assert.equal(estadoTodos(new Set(), []), 'ninguno');
  assert.equal(estadoTodos(new Set(), todos), 'ninguno');
  assert.equal(estadoTodos(new Set([A.numero]), todos), 'algunos');
  assert.equal(estadoTodos(new Set(todos.map((c) => c.numero)), todos), 'todos');
});

test('alternarTodos marca los visibles y conserva lo de otras páginas', () => {
  const s = alternarTodos(new Set(['OTRA', A.numero]), todos);
  assert.deepEqual([...s].sort(), ['OTRA', A.numero, B.numero, C.numero].sort());
  const d = alternarTodos(s, todos);
  assert.deepEqual([...d], ['OTRA']);
});

test('comprobantesMarcados ordena por número e ignora los que no existen', () => {
  const lista = comprobantesMarcados(todos, new Set([A.numero, B.numero, 'NO-EXISTE']));
  assert.deepEqual(lista.map((c) => c.numero), [B.numero, A.numero]);
});

test('resumenSeleccion suma el total egreso de lo marcado', () => {
  assert.deepEqual(resumenSeleccion(todos, new Set()), { items: 0, total: 0 });
  // A = 1000.10, B = 500 − 100 = 400, C = 250.25
  assert.deepEqual(resumenSeleccion(todos, new Set([A.numero, B.numero, C.numero])), { items: 3, total: 1650.35 });
});
