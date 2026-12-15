import test from 'node:test';
import assert from 'node:assert/strict';
import { simularLatencia } from '../simularLatencia.js';

test('resuelve con el valor tras la demora', async () => {
  assert.equal(await simularLatencia(42, 1), 42);
});

test('con una función, resuelve con lo que devuelve (evaluada al terminar la demora)', async () => {
  let llamadas = 0;
  const p = simularLatencia(() => { llamadas += 1; return 'ok'; }, 1);
  assert.equal(llamadas, 0);
  assert.equal(await p, 'ok');
  assert.equal(llamadas, 1);
});

test('si la función lanza, la promesa se rechaza con ese error', async () => {
  await assert.rejects(simularLatencia(() => { throw new Error('Servidor no disponible'); }, 1), /Servidor no disponible/);
});
