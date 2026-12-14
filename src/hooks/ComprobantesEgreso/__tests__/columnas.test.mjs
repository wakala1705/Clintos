import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLUMNAS_DEFAULT, lineaUbicacion, mostrarFechaPago, parseColumnas, tieneCheque, toggleColumna,
} from '../columnas.js';

test('sin nada guardado o con JSON corrupto usa los defaults', () => {
  assert.deepEqual(parseColumnas(null), COLUMNAS_DEFAULT);
  assert.deepEqual(parseColumnas('{no es json'), COLUMNAS_DEFAULT);
  assert.deepEqual(parseColumnas('[true]'), COLUMNAS_DEFAULT);
});

test('respeta lo guardado e ignora claves desconocidas o no booleanas', () => {
  const v = parseColumnas(JSON.stringify({ controlCP: true, cCosto: false, sede: 'si', otra: true }));
  assert.equal(v.controlCP, true);
  assert.equal(v.cCosto, false);
  assert.equal(v.sede, COLUMNAS_DEFAULT.sede);
  assert.equal('otra' in v, false);
});

test('por defecto Control CP, Cia y Sede van ocultas', () => {
  assert.equal(COLUMNAS_DEFAULT.controlCP, false);
  assert.equal(COLUMNAS_DEFAULT.cia, false);
  assert.equal(COLUMNAS_DEFAULT.sede, false);
});

test('toggle invierte solo la columna pedida sin mutar', () => {
  const v = toggleColumna(COLUMNAS_DEFAULT, 'controlCP');
  assert.equal(v.controlCP, true);
  assert.equal(COLUMNAS_DEFAULT.controlCP, false);
  assert.equal(v.cCosto, COLUMNAS_DEFAULT.cCosto);
});

test('la línea de ubicación solo lleva las partes visibles', () => {
  const c = { cia: '01', sede: '01', cCosto: '111801' };
  assert.equal(lineaUbicacion(c, COLUMNAS_DEFAULT), 'C. costo 111801');
  assert.equal(lineaUbicacion(c, { ...COLUMNAS_DEFAULT, cia: true, sede: true }), 'Cia 01 · Sede 01 · C. costo 111801');
  assert.equal(lineaUbicacion(c, { ...COLUMNAS_DEFAULT, cCosto: false }), '');
});

test('la fecha de pago solo se muestra si está visible y difiere de la fecha', () => {
  assert.equal(mostrarFechaPago({ fecha: '2026-12-01', fechaPago: '2026-12-01' }, COLUMNAS_DEFAULT), false);
  assert.equal(mostrarFechaPago({ fecha: '2026-12-01', fechaPago: '2026-12-15' }, COLUMNAS_DEFAULT), true);
  assert.equal(mostrarFechaPago({ fecha: '2026-12-01', fechaPago: '2026-12-15' }, { ...COLUMNAS_DEFAULT, fechaPago: false }), false);
});

test('cheque 0 o vacío es "sin cheque"', () => {
  assert.equal(tieneCheque(0), false);
  assert.equal(tieneCheque('0'), false);
  assert.equal(tieneCheque(''), false);
  assert.equal(tieneCheque(null), false);
  assert.equal(tieneCheque('118204'), true);
});
