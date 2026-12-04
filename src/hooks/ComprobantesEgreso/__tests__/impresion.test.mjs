import test from 'node:test';
import assert from 'node:assert/strict';
import { comprobantesEnRango, contabilizar, numeroDe, soloDigitos, validarRango } from '../impresion.js';

const lista = ['C0100086132', 'C0100086134', 'C0100086133'].map((numero) => ({ numero }));

test('numeroDe ignora el prefijo del comprobante', () => {
  assert.equal(numeroDe({ numero: 'C0100086134' }), 100086134);
  assert.equal(soloDigitos('01-0a'), '010');
});

test('el rango incluye los extremos y sale ordenado de menor a mayor', () => {
  const r = comprobantesEnRango(lista, '0100086133', '0100086134');
  assert.deepEqual(r.map((c) => c.numero), ['C0100086133', 'C0100086134']);
});

test('un solo número (inicial = final) devuelve ese comprobante', () => {
  assert.deepEqual(comprobantesEnRango(lista, '0100086134', '0100086134').map((c) => c.numero), ['C0100086134']);
});

test('valida campos vacíos, rango invertido y rango sin comprobantes', () => {
  assert.deepEqual(Object.keys(validarRango(lista, '', '')).sort(), ['final', 'inicial']);
  assert.ok(validarRango(lista, '0100086134', '0100086133').final);
  assert.ok(validarRango(lista, '0100099000', '0100099001').rango);
  assert.deepEqual(validarRango(lista, '0100086132', '0100086134'), {});
});

test('no muta la lista original', () => {
  const copia = lista.map((c) => c.numero);
  comprobantesEnRango(lista, '0', '999999999999');
  assert.deepEqual(lista.map((c) => c.numero), copia);
});

test('contabilizar pasa un activo a contabilizado y deja igual anulado o ya contabilizado', () => {
  const activo = { numero: 'C1', estado: 'activo' };
  assert.equal(contabilizar(activo).estado, 'contabilizado');
  assert.equal(activo.estado, 'activo');
  const anulado = { numero: 'C2', estado: 'anulado' };
  assert.equal(contabilizar(anulado), anulado);
  const ya = { numero: 'C3', estado: 'contabilizado' };
  assert.equal(contabilizar(ya), ya);
});
