import test from 'node:test';
import assert from 'node:assert/strict';
import { DOCUMENTOS } from '../mockCatalogo.js';
import {
  FILTROS_INICIALES, contarFiltrosAvanzados, estaVencido, filtrarDocumentos, hayFiltrosActivos,
} from '../filtros.js';

const HOY = '2026-12-01';
const f = (patch) => ({ ...FILTROS_INICIALES, ...patch });

test('sin filtros devuelve todo', () => {
  assert.equal(filtrarDocumentos(DOCUMENTOS, FILTROS_INICIALES, HOY).length, DOCUMENTOS.length);
});

test('busca por número (campo por defecto)', () => {
  const r = filtrarDocumentos(DOCUMENTOS, f({ query: '01000759' }), HOY);
  assert.ok(r.length >= 1);
  assert.ok(r.every((d) => d.numero.includes('01000759')));
});

test('busca por id de tercero', () => {
  const r = filtrarDocumentos(DOCUMENTOS, f({ campoBusqueda: 'idTercero', query: '1067947228' }), HOY);
  assert.ok(r.length >= 1);
  assert.ok(r.every((d) => d.idTercero.includes('1067947228')));
});

test('busca por concepto sin importar tildes ni mayúsculas', () => {
  const r = filtrarDocumentos(DOCUMENTOS, f({ campoBusqueda: 'concepto', query: 'SERVICIOS publicos' }), HOY);
  assert.ok(r.length >= 1);
  assert.ok(r.every((d) => d.concepto.includes('Servicios Públicos')));
});

test('busca por sede', () => {
  const sede = DOCUMENTOS[0].sede;
  const r = filtrarDocumentos(DOCUMENTOS, f({ campoBusqueda: 'sede', query: sede }), HOY);
  assert.ok(r.length >= 1);
  assert.ok(r.every((d) => d.sede.includes(sede)));
});

test('el campo de búsqueda solo no cuenta como filtro activo', () => {
  assert.equal(hayFiltrosActivos(f({ campoBusqueda: 'sede' })), false);
});

test('el chip de estado solo no cuenta como filtro activo', () => {
  assert.equal(hayFiltrosActivos(f({ estado: 'contabilizado' })), false);
});

test('filtra por estado', () => {
  const r = filtrarDocumentos(DOCUMENTOS, f({ estado: 'borrador' }), HOY);
  assert.ok(r.length > 0 && r.every((d) => d.estado === 'borrador'));
});

test('el conteo de chips ignora el filtro de estado pero respeta el resto', () => {
  const base = filtrarDocumentos(DOCUMENTOS, f({ estado: 'borrador', anio: '2025' }), HOY, 'estado');
  assert.ok(base.every((d) => d.fecha.startsWith('2025')));
  assert.ok(base.some((d) => d.estado === 'contabilizado'));
});

test('filtra por año, pago electrónico y "del día"', () => {
  assert.ok(filtrarDocumentos(DOCUMENTOS, f({ anio: '2025' }), HOY).every((d) => d.fecha.startsWith('2025')));
  assert.ok(filtrarDocumentos(DOCUMENTOS, f({ pagoElectronico: 'si' }), HOY).every((d) => d.pagoElectronico));
  assert.ok(filtrarDocumentos(DOCUMENTOS, f({ pagoElectronico: 'no' }), HOY).every((d) => !d.pagoElectronico));
  assert.ok(filtrarDocumentos(DOCUMENTOS, f({ delDia: true }), HOY).every((d) => d.fecha === HOY));
});

test('cuenta filtros avanzados y detecta filtros activos', () => {
  assert.equal(contarFiltrosAvanzados(FILTROS_INICIALES), 0);
  assert.equal(contarFiltrosAvanzados(f({ anio: '2026', delDia: true })), 2);
  assert.equal(hayFiltrosActivos(FILTROS_INICIALES), false);
  assert.equal(hayFiltrosActivos(f({ query: 'x' })), true);
});

test('un documento vence según su fecha de vencimiento', () => {
  assert.equal(estaVencido({ vence: '2026-11-01', estado: 'contabilizado' }, HOY), true);
  assert.equal(estaVencido({ vence: '2026-11-01', estado: 'borrador' }, HOY), true);
  assert.equal(estaVencido({ vence: '2026-12-01', estado: 'contabilizado' }, HOY), false);
});
