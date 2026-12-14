import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLUMNAS_DEFAULT, lineaDocumento, parseColumnas, toggleColumna,
} from '../columnas.js';
import { diasEntre, venceRelativo } from '../formato.js';

test('sin nada guardado o con JSON corrupto usa los defaults', () => {
  assert.deepEqual(parseColumnas(null), COLUMNAS_DEFAULT);
  assert.deepEqual(parseColumnas('{no es json'), COLUMNAS_DEFAULT);
  assert.deepEqual(parseColumnas('[true]'), COLUMNAS_DEFAULT);
});

test('por defecto las columnas opcionales están ocultas', () => {
  assert.ok(Object.values(COLUMNAS_DEFAULT).every((v) => v === false));
});

test('respeta lo guardado e ignora claves desconocidas o no booleanas', () => {
  const v = parseColumnas(JSON.stringify({ cia: true, sede: 'si', otra: true }));
  assert.equal(v.cia, true);
  assert.equal(v.sede, false);
  assert.equal('otra' in v, false);
});

test('toggle invierte solo la columna pedida sin mutar', () => {
  const v = toggleColumna(COLUMNAS_DEFAULT, 'tipoDoc');
  assert.equal(v.tipoDoc, true);
  assert.equal(COLUMNAS_DEFAULT.tipoDoc, false);
  assert.equal(v.cia, false);
});

test('la línea bajo el número omite el tipo si su columna está visible', () => {
  const d = { tipoDoc: 'Factura', noDocumento: 'FE-48812' };
  assert.equal(lineaDocumento(d, COLUMNAS_DEFAULT), 'Factura · FE-48812');
  assert.equal(lineaDocumento(d, { ...COLUMNAS_DEFAULT, tipoDoc: true }), 'FE-48812');
  assert.equal(lineaDocumento({ tipoDoc: 'Factura', noDocumento: '' }, COLUMNAS_DEFAULT), 'Factura');
});

test('diasEntre cruza meses y años', () => {
  assert.equal(diasEntre('2026-12-14', '2026-12-31'), 17);
  assert.equal(diasEntre('2026-12-14', '2026-11-30'), -14);
  assert.equal(diasEntre('2026-12-31', '2027-01-01'), 1);
});

test('venceRelativo', () => {
  const hoy = '2026-12-14';
  assert.equal(venceRelativo('2026-12-14', hoy), 'Vence hoy');
  assert.equal(venceRelativo('2026-12-15', hoy), 'Vence mañana');
  assert.equal(venceRelativo('2026-12-31', hoy), 'En 17 días');
  assert.equal(venceRelativo('2026-12-13', hoy), 'Venció ayer');
  assert.equal(venceRelativo('2026-12-10', hoy), 'Vencido hace 4 días');
  assert.equal(venceRelativo('', hoy), '');
});
