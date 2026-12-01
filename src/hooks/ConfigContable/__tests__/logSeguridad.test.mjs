import test from 'node:test';
import assert from 'node:assert/strict';
import { claveEntrada, detalleDeTransaccion, filtrarLog } from '../logSeguridad.js';

const e = (idTransaccion, item, extra = {}) => ({
  idTransaccion, item, fecha: '2026-11-10T08:30', campo: 'Estado', tabla: 'Usuarios',
  operacion: 'Modificar', usuario: 'ADMIN', nombreUsuario: 'ADMINISTRADOR', valorAnterior: 'a', valorNuevo: 'b', ...extra,
});
const LOG = [
  e('0001', 1),
  e('0001', 2, { campo: 'Grupo' }),
  e('0002', 1, { tabla: 'Grupos', usuario: 'JPEREZ', nombreUsuario: 'JUAN PEREZ', fecha: '2026-11-20T10:00' }),
];

test('filtrar: sin filtros devuelve todo', () => {
  assert.equal(filtrarLog(LOG, {}).length, 3);
});

test('filtrar: tabla, campo y usuario contienen el texto sin distinguir mayúsculas', () => {
  assert.equal(filtrarLog(LOG, { tabla: 'grup' }).length, 1);
  assert.equal(filtrarLog(LOG, { campo: 'GRUPO' }).length, 1);
  assert.equal(filtrarLog(LOG, { usuario: 'perez' }).length, 1);
});

test('filtrar: la fecha inicial incluye ese día en adelante', () => {
  assert.equal(filtrarLog(LOG, { fechaInicial: '2026-11-10' }).length, 3);
  assert.equal(filtrarLog(LOG, { fechaInicial: '2026-11-11' }).length, 1);
  assert.equal(filtrarLog(LOG, { fechaInicial: '2026-12-01' }).length, 0);
});

test('detalle: ítems de la transacción en orden; sin id, vacío', () => {
  assert.deepEqual(detalleDeTransaccion([...LOG].reverse(), '0001').map((x) => x.item), [1, 2]);
  assert.deepEqual(detalleDeTransaccion(LOG, null), []);
  assert.equal(claveEntrada(LOG[1]), '0001-2');
});
