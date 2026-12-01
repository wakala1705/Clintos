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

test('busca por razón social sin importar tildes ni mayúsculas', () => {
  const r = filtrarDocumentos(DOCUMENTOS, f({ query: 'distribuidora medica' }), HOY);
  assert.ok(r.length >= 2);
  assert.ok(r.every((d) => d.razonSocial.includes('DISTRIBUIDORA')));
});

test('busca por número de documento y por id de tercero', () => {
  assert.equal(filtrarDocumentos(DOCUMENTOS, f({ query: 'FE-48812' }), HOY).length, 1);
  assert.ok(filtrarDocumentos(DOCUMENTOS, f({ query: '1067947228' }), HOY).length >= 1);
});

test('filtra por estado', () => {
  const r = filtrarDocumentos(DOCUMENTOS, f({ estado: 'anulado' }), HOY);
  assert.ok(r.length > 0 && r.every((d) => d.estado === 'anulado'));
});

test('el conteo de chips ignora el filtro de estado pero respeta el resto', () => {
  const base = filtrarDocumentos(DOCUMENTOS, f({ estado: 'pagado', anio: '2025' }), HOY, 'estado');
  assert.ok(base.every((d) => d.fecha.startsWith('2025')));
  assert.ok(base.some((d) => d.estado === 'pagado'));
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

test('solo borrador e impreso pueden estar vencidos', () => {
  assert.equal(estaVencido({ vence: '2026-11-01', estado: 'impreso' }, HOY), true);
  assert.equal(estaVencido({ vence: '2026-11-01', estado: 'pagado' }, HOY), false);
  assert.equal(estaVencido({ vence: '2026-12-01', estado: 'impreso' }, HOY), false);
});
