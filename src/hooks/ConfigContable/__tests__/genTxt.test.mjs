import test from 'node:test';
import assert from 'node:assert/strict';
import { errorGenTxt, generarTexto, lineasDe } from '../genTxt.js';

test('líneas: ignora vacías y recorta espacios (CRLF incluido)', () => {
  assert.deepEqual(lineasDe(' a \r\n\r\n b\n   \nc'), ['a', 'b', 'c']);
  assert.deepEqual(lineasDe(undefined), []);
});

test('generar: une con el texto 2 tal cual', () => {
  assert.equal(generarTexto('a\nb\nc', "','"), "a','b','c");
  assert.equal(generarTexto('a\nb', ''), 'ab');
  assert.equal(generarTexto('solo', ', '), 'solo');
});

test('error: texto 1 vacío o en blanco', () => {
  assert.notEqual(errorGenTxt(' \n '), '');
  assert.equal(errorGenTxt('a'), '');
});
