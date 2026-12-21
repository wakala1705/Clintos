import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CUENTAS_TERCEROS, cuentaDeTercero, cuentaPrincipal, cuentasDeTercero, etiquetaCuentaTercero,
} from '../cuentasTerceros.js';
import { TERCEROS_CATALOGO } from '../../DocumentosPorPagar/mockCatalogo.js';

test('la cuenta principal va primero', () => {
  assert.deepEqual(cuentasDeTercero('901998877').map((c) => c.id), ['CT-0902', 'CT-0901']);
  assert.equal(cuentaPrincipal('901998877'), 'CT-0902');
});

test('un tercero sin cuentas devuelve lista vacía y principal vacía', () => {
  assert.deepEqual(cuentasDeTercero('830045678'), []);
  assert.equal(cuentaPrincipal('830045678'), '');
  assert.deepEqual(cuentasDeTercero(''), []);
});

test('cuentaDeTercero solo encuentra cuentas del mismo tercero', () => {
  assert.equal(cuentaDeTercero('900123456', 'CT-0202')?.banco, 'Davivienda');
  assert.equal(cuentaDeTercero('900123456', 'CT-0101'), null);
});

test('etiqueta legible: banco · tipo · número', () => {
  assert.equal(etiquetaCuentaTercero(cuentasDeTercero('1067947228')[0]), 'Bancolombia · Ahorros · 03012458796');
});

test('cada tercero con cuentas existe en el catálogo y tiene exactamente una principal', () => {
  const ids = new Set(TERCEROS_CATALOGO.map(([id]) => id));
  for (const [id, cuentas] of Object.entries(CUENTAS_TERCEROS)) {
    assert.ok(ids.has(id), `tercero ${id} no está en el catálogo`);
    assert.equal(cuentas.filter((c) => c.principal).length, 1, `tercero ${id}`);
  }
});

test('los ids de cuenta no se repiten entre terceros', () => {
  const todos = Object.values(CUENTAS_TERCEROS).flat().map((c) => c.id);
  assert.equal(new Set(todos).size, todos.length);
});
