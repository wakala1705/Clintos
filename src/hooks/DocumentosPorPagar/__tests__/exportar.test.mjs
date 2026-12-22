import test from 'node:test';
import assert from 'node:assert/strict';
import { crearDocumentos } from '../mockCatalogo.js';
import { CABECERA_CSV, documentosACsv, nombreArchivoCsv } from '../exportar.js';

const HOY = '2026-12-14';
const DOCUMENTOS = crearDocumentos(HOY);
const lineas = (csv) => csv.replace(/^﻿/, '').split('\r\n');

test('empieza con BOM y trae una fila por documento más la cabecera', () => {
  const csv = documentosACsv(DOCUMENTOS, HOY);
  assert.ok(csv.startsWith('﻿'));
  const l = lineas(csv);
  assert.equal(l.length, DOCUMENTOS.length + 1);
  assert.equal(l[0], CABECERA_CSV.map((c) => `"${c}"`).join(','));
});

test('cada fila tiene tantas columnas como la cabecera y los datos formateados', () => {
  const d = DOCUMENTOS[0];
  const [, fila] = lineas(documentosACsv([d], HOY));
  const celdas = fila.slice(1, -1).split('","');
  assert.equal(celdas.length, CABECERA_CSV.length);
  assert.equal(celdas[0], d.numero);
  assert.match(celdas[9], /^\d{2}\/\d{2}\/\d{4}$/);
  assert.ok(['Sí', 'No'].includes(celdas[11]));
  assert.ok(['Sin pago', 'Parcial', 'Pagado'].includes(celdas[13]));
});

test('escapa comillas dobles', () => {
  const d = { ...DOCUMENTOS[0], concepto: 'Pago "urgente"' };
  assert.ok(documentosACsv([d], HOY).includes('"Pago ""urgente"""'));
});

test('sin documentos queda solo la cabecera', () => {
  assert.equal(lineas(documentosACsv([], HOY)).length, 1);
});

test('nombre del archivo con la fecha', () => {
  assert.equal(nombreArchivoCsv(HOY), 'documentos-por-pagar-2026-12-14.csv');
});
