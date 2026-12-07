import test from 'node:test';
import assert from 'node:assert/strict';
import { generarCoberturas } from '../serviciosMultiplesPlanes.js';

const planes = [
  { idPlan: 'A', coberturas: [{ item: 1, idAreaFuncional: '01', idServicio: 'S1' }] },
  { idPlan: 'B' },
  { idPlan: 'C', coberturas: [] },
];

test('crea la cobertura en cada plan × área y omite las que ya existen', () => {
  const r = generarCoberturas({ planes, idsPlanes: ['A', 'B'], idsAreas: ['01', '02'], idServicio: 'S1' });
  assert.equal(r.creadas, 3);
  assert.equal(r.existentes, 1);
  assert.equal(r.cambios.length, 2);
  const a = r.cambios.find((c) => c.original.idPlan === 'A').nuevo;
  assert.deepEqual(a.coberturas.map((c) => [c.item, c.idAreaFuncional]), [[1, '01'], [2, '02']]);
});

test('no toca los planes no elegidos ni los que no cambian', () => {
  const r = generarCoberturas({ planes, idsPlanes: ['A'], idsAreas: ['01'], idServicio: 'S1' });
  assert.equal(r.cambios.length, 0);
  assert.equal(r.existentes, 1);
});
