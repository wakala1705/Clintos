import test from 'node:test';
import assert from 'node:assert/strict';
import { PREDETERMINADOS_TERCERO, predeterminadosDe } from '../predeterminadosTercero.js';
import { CONCEPTO_OPTIONS, CUENTA_OPTIONS, SEDE_FORM_OPTIONS } from '../nuevoDocumento.js';
import { GASTOS } from '../itemDocumento.js';
import { C_COSTOS } from '../mockCatalogo.js';

test('cada valor predeterminado existe en su catálogo', () => {
  for (const [nit, p] of Object.entries(PREDETERMINADOS_TERCERO)) {
    assert.ok(SEDE_FORM_OPTIONS.some((o) => o.value === p.idSede), `${nit} sede`);
    assert.ok(C_COSTOS.includes(p.cCosto), `${nit} centro de costo`);
    assert.ok(CONCEPTO_OPTIONS.some((o) => o.value === p.concepto), `${nit} concepto`);
    assert.ok(CUENTA_OPTIONS.some((o) => o.value === p.cuenta), `${nit} cuenta`);
    assert.ok(GASTOS.some((g) => g.codGasto === p.codGasto), `${nit} gasto`);
  }
});

test('predeterminadosDe busca por NIT sin espacios y devuelve null si no hay', () => {
  assert.equal(predeterminadosDe(' 811009788 ').concepto, 'Diversos Administrativos');
  assert.equal(predeterminadosDe('999'), null);
  assert.equal(predeterminadosDe(''), null);
});
