import test from 'node:test';
import assert from 'node:assert/strict';
import { DOCUMENTOS } from '../mockCatalogo.js';
import { calcularTotales } from '../calculos.js';
import {
  COLUMNAS_IMPORTAR, analizarImportacion, construirImportados, parsearCsv, parsearFecha,
  parsearNumero, plantillaCsv,
} from '../importar.js';

const HOY = '2026-12-14';
const CAB = COLUMNAS_IMPORTAR.map((c) => c.label);
const csv = (filas, sep = ',') => [CAB, ...filas].map((f) => f.map((c) => `"${c}"`).join(sep)).join('\r\n');
const fila = (patch = {}) => {
  const base = {
    idTercero: '900123456', tipoDoc: 'Factura', noDocumento: 'FE-90001', fecha: '01/12/2026', vence: '31/12/2026',
    concepto: 'Compra de insumos médicos', cCosto: '01', codGasto: '1010201', valorNeto: '1.000.000,00',
    ivaPct: '19', descuento: '', retefuentePct: '2,5', reteicaPct: '', reteivaPct: '',
  };
  const v = { ...base, ...patch };
  return COLUMNAS_IMPORTAR.map((c) => v[c.key]);
};

test('parsearCsv: comillas, comillas escapadas, punto y coma y BOM', () => {
  assert.deepEqual(parsearCsv('﻿"a";"b ""x""";c\r\n1;"2;3";4'), [['a', 'b "x"', 'c'], ['1', '2;3', '4']]);
  assert.deepEqual(parsearCsv('a,b\n1,2\n'), [['a', 'b'], ['1', '2']]);
});

test('parsearNumero acepta formato colombiano y punto decimal', () => {
  assert.equal(parsearNumero('1.250.000,50'), 1250000.5);
  assert.equal(parsearNumero('1250000.50'), 1250000.5);
  assert.equal(parsearNumero('1250000,5'), 1250000.5);
  assert.equal(parsearNumero('1.250.000'), 1250000);
  assert.equal(parsearNumero('2,5'), 2.5);
  assert.equal(parsearNumero('0.966'), 0.966);
  assert.equal(parsearNumero('0,966'), 0.966);
  assert.equal(parsearNumero('19%'), 19);
  assert.equal(parsearNumero('$ 320.000'), 320000);
  assert.equal(parsearNumero('abc'), null);
  assert.equal(parsearNumero(''), null);
});

test('parsearFecha valida días reales', () => {
  assert.equal(parsearFecha('01/12/2026'), '2026-12-01');
  assert.equal(parsearFecha('2026-12-01'), '2026-12-01');
  assert.equal(parsearFecha('29/02/2028'), '2028-02-29');
  assert.equal(parsearFecha('29/02/2026'), null);
  assert.equal(parsearFecha('31/04/2026'), null);
  assert.equal(parsearFecha('12-2026'), null);
});

test('agrupa filas del mismo tercero + N° documento y calcula el total con sus impuestos', () => {
  const r = analizarImportacion(csv([fila(), fila({ valorNeto: '500000', descuento: '10.000' })]), DOCUMENTOS);
  assert.equal(r.error, null);
  assert.equal(r.documentos.length, 1);
  const [d] = r.documentos;
  assert.equal(d.estado, 'nuevo');
  assert.equal(d.items.length, 2);
  assert.equal(d.items[0].ivaPct, 19);
  assert.equal(d.items[1].descuento, 10000);
  assert.equal(d.total, calcularTotales(d.items).total);
  assert.equal(d.razonSocial, 'DISTRIBUIDORA MEDICA DEL CARIBE S.A.S.');
});

test('acepta separador punto y coma y columnas en otro orden', () => {
  const cab = [...CAB].reverse();
  const f = [...fila()].reverse();
  const texto = [cab, f].map((x) => x.join(';')).join('\n');
  const r = analizarImportacion(texto, DOCUMENTOS);
  assert.equal(r.error, null);
  assert.equal(r.documentos[0].estado, 'nuevo');
});

test('porcentajes vacíos toman los del tercero', () => {
  const r = analizarImportacion(csv([fila({ idTercero: '1067947228', ivaPct: '', retefuentePct: '' })]), DOCUMENTOS);
  const [it] = r.documentos[0].items;
  assert.equal(it.ivaPct, 19);
  assert.equal(it.retefuentePct, 2.5);
});

test('un documento que ya existe se marca como duplicado con su número', () => {
  const r = analizarImportacion(csv([fila({ noDocumento: 'fe-48812' })]), DOCUMENTOS);
  assert.equal(r.documentos[0].estado, 'duplicado');
  assert.equal(r.documentos[0].numeroExistente, '0100075930');
});

test('reporta errores por fila y no importa ese documento', () => {
  const r = analizarImportacion(csv([
    fila({ idTercero: '123', noDocumento: 'X-1' }),
    fila({ noDocumento: 'X-2', fecha: '31/02/2026', ivaPct: '7', codGasto: '999' }),
    fila({ noDocumento: 'X-3', valorNeto: '0' }),
    fila({ noDocumento: 'X-4', vence: '01/11/2026' }),
  ]), DOCUMENTOS);
  const porDoc = Object.fromEntries(r.documentos.map((d) => [d.noDocumento, d]));
  assert.ok(r.documentos.every((d) => d.estado === 'error'));
  assert.match(porDoc['X-1'].errores[0], /^Fila 2: no existe un tercero/);
  assert.equal(porDoc['X-2'].errores.length, 3);
  assert.match(porDoc['X-3'].errores[0], /Valor neto/);
  assert.match(porDoc['X-4'].errores[0], /Vence no puede ser anterior/);
});

test('encabezado distinto entre filas del mismo documento es error', () => {
  const r = analizarImportacion(csv([fila(), fila({ vence: '30/12/2026' })]), DOCUMENTOS);
  assert.equal(r.documentos[0].estado, 'error');
  assert.match(r.documentos[0].errores[0], /Fila 3: Vence distinto al de la fila 2/);
});

test('cabecera incompleta, archivo vacío o sin datos', () => {
  assert.match(analizarImportacion('"Id tercero","Fecha"\n"1","2"', DOCUMENTOS).error, /Faltan columnas/);
  assert.equal(analizarImportacion('', DOCUMENTOS).error, 'El archivo está vacío.');
  assert.equal(analizarImportacion(csv([]), DOCUMENTOS).error, 'El archivo no tiene filas de datos.');
});

test('construirImportados: solo los nuevos, como borradores con números consecutivos', () => {
  const r = analizarImportacion(csv([
    fila({ noDocumento: 'A-1' }), fila({ noDocumento: 'A-2' }), fila({ noDocumento: 'FE-48812' }),
  ]), DOCUMENTOS);
  const nuevos = construirImportados(r.documentos, DOCUMENTOS);
  const max = Math.max(...DOCUMENTOS.map((d) => Number(d.numero)));
  assert.deepEqual(nuevos.map((d) => d.numero), [max + 1, max + 2].map((n) => String(n).padStart(10, '0')));
  assert.ok(nuevos.every((d) => d.estado === 'borrador' && d.items.length === 1));
});

test('la plantilla se importa sin errores', () => {
  const r = analizarImportacion(plantillaCsv(HOY), DOCUMENTOS);
  assert.equal(r.error, null);
  assert.deepEqual(r.documentos.map((d) => [d.noDocumento, d.estado, d.items.length]), [['FE-50001', 'nuevo', 2], ['PS-3400', 'nuevo', 1]]);
  assert.equal(r.documentos[0].vence, '2027-01-13');
});
