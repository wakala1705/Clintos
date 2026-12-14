import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLUMNAS_DEFAULT, lineaUbicacion, parseColumnas, tieneCheque, toggleColumna,
} from '../columnas.js';

test('sin nada guardado o con JSON corrupto usa los defaults', () => {
  assert.deepEqual(parseColumnas(null), COLUMNAS_DEFAULT);
  assert.deepEqual(parseColumnas('{no es json'), COLUMNAS_DEFAULT);
  assert.deepEqual(parseColumnas('[true]'), COLUMNAS_DEFAULT);
});

test('respeta lo guardado e ignora claves desconocidas o no booleanas', () => {
  const v = parseColumnas(JSON.stringify({ controlCP: false, cCosto: false, sede: 'si', otra: true }));
  assert.equal(v.controlCP, false);
  assert.equal(v.cCosto, false);
  assert.equal(v.sede, COLUMNAS_DEFAULT.sede);
  assert.equal('otra' in v, false);
});

test('por defecto todas las columnas opcionales están visibles', () => {
  assert.ok(Object.values(COLUMNAS_DEFAULT).every(Boolean));
});

test('toggle invierte solo la columna pedida sin mutar', () => {
  const v = toggleColumna(COLUMNAS_DEFAULT, 'controlCP');
  assert.equal(v.controlCP, false);
  assert.equal(COLUMNAS_DEFAULT.controlCP, true);
  assert.equal(v.cCosto, COLUMNAS_DEFAULT.cCosto);
});

test('la línea de ubicación solo lleva las partes visibles', () => {
  const c = { cia: '01', sede: '01', cCosto: '111801' };
  assert.equal(lineaUbicacion(c, COLUMNAS_DEFAULT), 'Cia 01 · Sede 01 · C. costo 111801');
  assert.equal(lineaUbicacion(c, { ...COLUMNAS_DEFAULT, cia: false, sede: false }), 'C. costo 111801');
  assert.equal(lineaUbicacion(c, { ...COLUMNAS_DEFAULT, cia: false, sede: false, cCosto: false }), '');
});

test('cheque 0 o vacío es "sin cheque"', () => {
  assert.equal(tieneCheque(0), false);
  assert.equal(tieneCheque('0'), false);
  assert.equal(tieneCheque(''), false);
  assert.equal(tieneCheque(null), false);
  assert.equal(tieneCheque('118204'), true);
});
