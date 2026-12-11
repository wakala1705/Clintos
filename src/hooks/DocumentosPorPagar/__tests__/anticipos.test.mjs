import test from 'node:test';
import assert from 'node:assert/strict';
import {
  anticiposDeTercero, parseMoneda, seleccionDesdeAplicados, totalAplicado, validarAplicacion,
} from '../anticipos.js';

const reg = (o) => ({
  trns: 'CE', numero: '1', fecha: '2026-01-01', idTercero: '1', razonSocial: 'X', concepto: 'c', anticipo: 0, aplicado: 0, ...o,
});

test('sin tercero no hay registros y todo queda en cero', () => {
  const r = anticiposDeTercero('   ');
  assert.deepEqual(r.filas, []);
  assert.deepEqual(r.totales, { anticipos: 0, aplicados: 0, saldo: 0 });
});

test('solo trae los registros del tercero, ordenados por fecha', () => {
  const registros = [
    reg({ numero: 'b', fecha: '2026-03-01', anticipo: 100 }),
    reg({ numero: 'x', idTercero: '2', anticipo: 999 }),
    reg({ numero: 'a', fecha: '2026-02-01', anticipo: 50 }),
  ];
  const r = anticiposDeTercero(' 1 ', registros);
  assert.deepEqual(r.filas.map((f) => f.numero), ['a', 'b']);
});

test('saldo = anticipos − aplicados, redondeado a centavos', () => {
  const registros = [
    reg({ anticipo: 1000.1 }),
    reg({ trns: 'DP', numero: 'd1', aplicado: 400.2, anticipoRef: '1' }),
    reg({ trns: 'DP', numero: 'd2', aplicado: 0.3, anticipoRef: '1' }),
  ];
  assert.deepEqual(anticiposDeTercero('1', registros).totales, { anticipos: 1000.1, aplicados: 400.5, saldo: 599.6 });
});

test('el pendiente de cada CE descuenta solo los DP que lo aplican', () => {
  const registros = [
    reg({ numero: 'c1', anticipo: 1000 }),
    reg({ numero: 'c2', anticipo: 500 }),
    reg({ trns: 'DP', numero: 'd1', aplicado: 300, anticipoRef: 'c1' }),
  ];
  const { filas } = anticiposDeTercero('1', registros);
  const pend = Object.fromEntries(filas.map((f) => [f.numero, f.pendiente]));
  assert.deepEqual(pend, { c1: 700, c2: 500, d1: 0 });
});

test('ejemplo: Distribuidora Médica tiene dos anticipos con pendiente', () => {
  const r = anticiposDeTercero('900123456');
  assert.equal(r.filas.length, 4);
  assert.deepEqual(r.totales, { anticipos: 16800000, aplicados: 9850000.5, saldo: 6949999.5 });
  assert.deepEqual(r.filas.filter((f) => f.pendiente > 0).map((f) => [f.numero, f.pendiente]), [
    ['0100000412', 4500000], ['0100000457', 2449999.5],
  ]);
});

test('parseMoneda entiende el formato colombiano', () => {
  assert.equal(parseMoneda('4.500.000,50'), 4500000.5);
  assert.equal(parseMoneda('4500000,5'), 4500000.5);
  assert.equal(parseMoneda('4500000.5'), 4500000.5);
  assert.equal(parseMoneda(' 1200 '), 1200);
  assert.ok(Number.isNaN(parseMoneda('')));
  assert.ok(Number.isNaN(parseMoneda('abc')));
  assert.ok(Number.isNaN(parseMoneda('1,2,3')));
});

const FILAS = [
  { numero: 'c1', trns: 'CE', pendiente: 1000 },
  { numero: 'c2', trns: 'CE', pendiente: 250.5 },
  { numero: 'd1', trns: 'DP', pendiente: 0 },
];

test('validarAplicacion arma la lista y el total con importes válidos', () => {
  const r = validarAplicacion({ c1: '400', c2: '250,50' }, FILAS);
  assert.deepEqual(r.errores, {});
  assert.deepEqual(r.lista, [{ numero: 'c1', valor: 400 }, { numero: 'c2', valor: 250.5 }]);
  assert.equal(r.total, 650.5);
});

test('validarAplicacion rechaza vacío, cero, texto, más que el pendiente y un DP', () => {
  const r = validarAplicacion({ c1: '', c2: '300', d1: '10' }, FILAS);
  assert.equal(r.errores.c1, 'Indica el valor.');
  assert.match(r.errores.c2, /^Máximo 250,50/);
  assert.equal(r.errores.d1, 'El anticipo ya no existe.');
  assert.deepEqual(r.lista, []);
  assert.equal(validarAplicacion({ c1: '0' }, FILAS).errores.c1, 'Debe ser mayor que 0.');
  assert.equal(validarAplicacion({ c1: 'x' }, FILAS).errores.c1, 'Valor no válido.');
});

test('selección vacía es válida (quita las aplicaciones)', () => {
  assert.deepEqual(validarAplicacion({}, FILAS), { errores: {}, lista: [], total: 0 });
});

test('totalAplicado y seleccionDesdeAplicados', () => {
  const lista = [{ numero: 'c1', valor: 0.1 }, { numero: 'c2', valor: 0.2 }];
  assert.equal(totalAplicado(lista), 0.3);
  assert.equal(totalAplicado(undefined), 0);
  assert.deepEqual(seleccionDesdeAplicados([{ numero: 'c1', valor: 4500000 }]), { c1: '4.500.000,00' });
});
