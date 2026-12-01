import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filtrarAutorizaciones, formatoFechaHora, validarNoAutorizacion,
} from '../correcciones.js';

const lista = [
  { noAutorizacion: '0200000001', idAfiliado: '' },
  { noAutorizacion: '0200000002', idAfiliado: '34984530' },
  { noAutorizacion: '0200000012', idAfiliado: '1102823337' },
];

test('filtrar: sin texto devuelve todas', () => {
  assert.equal(filtrarAutorizaciones(lista, 'noAutorizacion', '  ').length, 3);
});

test('filtrar: por número de autorización y por afiliado', () => {
  assert.deepEqual(filtrarAutorizaciones(lista, 'noAutorizacion', '12').map((a) => a.noAutorizacion), ['0200000012']);
  assert.deepEqual(filtrarAutorizaciones(lista, 'idAfiliado', '3498').map((a) => a.noAutorizacion), ['0200000002']);
});

test('filtrar: un afiliado vacío no rompe la búsqueda', () => {
  assert.deepEqual(filtrarAutorizaciones(lista, 'idAfiliado', 'zzz'), []);
});

test('validar: vacío, inexistente y existente', () => {
  assert.equal(validarNoAutorizacion('  ', lista), 'Campo obligatorio');
  assert.match(validarNoAutorizacion('999', lista), /no existe/);
  assert.equal(validarNoAutorizacion(' 0200000002 ', lista), null);
});

test('formatoFechaHora: DD.MES.AAAA - HH:mm', () => {
  assert.equal(formatoFechaHora(new Date(2026, 7, 21, 7, 0)), '21.AGO.2026 - 07:00');
  assert.equal(formatoFechaHora(new Date(2026, 11, 1, 14, 5)), '01.DIC.2026 - 14:05');
});
