import test from 'node:test';
import assert from 'node:assert/strict';
import { hayCambiosLicencia, validarLicencia } from '../licencia.js';

const base = { clave1: 'AAA', clave2: 'BBB', clave3: 'CCC' };

test('validar: datos completos no dan errores', () => {
  assert.deepEqual(validarLicencia(base), {});
});

test('validar: los tres campos son obligatorios', () => {
  assert.deepEqual(Object.keys(validarLicencia({ clave1: ' ', clave2: '', clave3: undefined })).sort(), ['clave1', 'clave2', 'clave3']);
});

test('hayCambios: ignora espacios y detecta diferencias', () => {
  assert.equal(hayCambiosLicencia(base, { ...base, clave1: ' AAA ' }), false);
  assert.equal(hayCambiosLicencia(base, { ...base, clave3: 'X' }), true);
});
