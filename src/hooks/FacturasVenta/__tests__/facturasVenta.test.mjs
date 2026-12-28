import test from 'node:test';
import assert from 'node:assert/strict';
import { calcularTotales, notasDe, saldoDe, valorTotal, motivoSaldo, remisionUnica, saldoTotal } from '../calculos.js';
import { FILTROS_INICIALES, contarFiltrosPopover, contarPorDian, filtrarDocumentos, hayFiltrosActivos, filtrosActivos, haceCuanto, vecinos } from '../filtros.js';
import { ordenarDocumentos, siguienteOrden } from '../orden.js';
import { COLUMNAS_DEFAULT, parseColumnas } from '../columnas.js';
import { crearFacturasVenta } from '../mockFacturasVenta.js';

const HOY = '2026-12-28';
const DOCS = crearFacturasVenta(HOY);
const de = (numero) => DOCS.find((d) => d.numero === numero);
const filtrar = (f) => filtrarDocumentos(DOCS, { ...FILTROS_INICIALES, ...f }).map((d) => d.numero);

test('totales: la SETT9000451 suma lo mismo que en el visor anterior', () => {
  assert.equal(calcularTotales(de('SETT9000451')).total, 711203);
});

test('totales: neto + IVA − retenciones', () => {
  const d = { ...de('SETT9000447'), items: [{ ...de('SETT9000447').items[0], precio: 100000, iva: 19 }], retefuente: 2000, reteiva: 500 };
  assert.deepEqual(calcularTotales(d), { neto: 100000, iva: 19000, retenciones: 2500, total: 116500 });
});

test('saldo: pagos y notas crédito restan, notas débito suman; una nota no tiene saldo', () => {
  assert.equal(saldoDe(de('SETT9000444'), DOCS).saldo, 0);
  assert.equal(saldoDe(de('SETT9000449'), DOCS).saldo, 251060);
  assert.deepEqual(saldoDe(de('SETT9000451'), DOCS), { notas: -51000, pagado: 0, saldo: 660203 });
  assert.equal(saldoDe(de('SETT9000447'), DOCS).saldo, 171000);
  assert.equal(saldoDe(de('SETT9000446'), DOCS).saldo, 0);
  assert.equal(saldoDe(de('NC0000012'), DOCS), null);
});

test('valor total: la nota crédito resta', () => {
  assert.equal(valorTotal([de('SETT9000446'), de('NC0000012')]), 0);
});

test('búsqueda: por número trae también las notas de esa factura', () => {
  assert.deepEqual(filtrar({ query: 'sett9000451' }), ['NC0000013', 'SETT9000451']);
  assert.equal(filtrar({ query: '800251440' }).length, 0);
  assert.equal(filtrar({ query: '800251440', campoBusqueda: 'cliente' }).length, 5);
  assert.deepEqual(filtrar({ query: de('SETT9000449').cufe, campoBusqueda: 'cufe' }), ['SETT9000449']);
});

test('filtros: DIAN, fechas (inclusive), tipo, radicación y saldo', () => {
  assert.deepEqual(filtrar({ dian: 'sinEnviar' }), ['SETT9000457', 'NC0000013', 'SETT9000445']);
  assert.deepEqual(filtrar({ desde: HOY, hasta: HOY }), ['SETT9000457']);
  assert.deepEqual(filtrar({ tipo: 'notaDebito' }), ['ND0000004']);
  assert.ok(filtrar({ radicacion: 'no' }).every((n) => n.startsWith('SETT')));
  const conSaldo = filtrar({ conSaldo: true });
  assert.ok(conSaldo.includes('SETT9000449') && !conSaldo.includes('SETT9000444') && !conSaldo.includes('NC0000012'));
});

test('conteos de los chips: ignoran el chip activo y respetan el resto', () => {
  assert.deepEqual(contarPorDian(DOCS, { ...FILTROS_INICIALES, dian: 'validados' }), { todos: 15, validados: 12, sinEnviar: 3 });
  assert.deepEqual(contarPorDian(DOCS, { ...FILTROS_INICIALES, tipo: 'notaCredito' }), { todos: 2, validados: 1, sinEnviar: 1 });
});

test('contarFiltrosPopover: el rango de fechas cuenta como uno', () => {
  assert.equal(contarFiltrosPopover(FILTROS_INICIALES), 0);
  assert.equal(contarFiltrosPopover({ ...FILTROS_INICIALES, desde: '2026-12-01', hasta: '2026-12-31' }), 1);
  assert.equal(contarFiltrosPopover({ ...FILTROS_INICIALES, hasta: '2026-12-31', conSaldo: true }), 2);
  assert.equal(hayFiltrosActivos({ ...FILTROS_INICIALES, desde: '2026-12-01' }), true);
});

test('hayFiltrosActivos: los chips no cuentan', () => {
  assert.equal(hayFiltrosActivos({ ...FILTROS_INICIALES, dian: 'validados' }), false);
  assert.equal(hayFiltrosActivos({ ...FILTROS_INICIALES, conSaldo: true }), true);
});

test('columnas: lo inválido cae al default', () => {
  assert.deepEqual(parseColumnas('{x'), { ...COLUMNAS_DEFAULT });
  assert.equal(parseColumnas('{"iva":true,"otra":true}').iva, true);
});

test('datos: números únicos, de más reciente a más antiguo, y cada nota apunta a una factura del mismo cliente', () => {
  assert.equal(new Set(DOCS.map((d) => d.numero)).size, DOCS.length);
  assert.ok(DOCS.every((d, i) => i === 0 || DOCS[i - 1].fecha >= d.fecha));
  for (const n of DOCS.filter((d) => d.tipo !== 'factura')) {
    assert.equal(de(n.facturaRef).idTercero, n.idTercero);
    assert.ok(notasDe(de(n.facturaRef), DOCS).includes(n));
  }
});

test('remisionUnica: solo si todos los ítems comparten la misma', () => {
  const con = (...rs) => remisionUnica({ ...DOCS[0], items: rs.map((remision) => ({ ...DOCS[0].items[0], remision })) });
  assert.equal(con('A', 'A'), 'A');
  assert.equal(con('A', 'B'), null);
  assert.equal(con(''), null);
  assert.equal(con(), null);
});

test('vecinos: siguen la lista filtrada; null si el documento no está en ella', () => {
  const [a, b, c] = DOCS;
  assert.deepEqual(vecinos([a, b, c], b.numero), { posicion: 2, total: 3, anterior: a.numero, siguiente: c.numero });
  assert.equal(vecinos([a, b], a.numero).anterior, null);
  assert.equal(vecinos([a, b], b.numero).siguiente, null);
  assert.equal(vecinos([a, b], c.numero), null);
});

test('haceCuanto: hoy, 1 día y varios días', () => {
  assert.equal(haceCuanto(HOY, HOY), 'hoy');
  assert.equal(haceCuanto('2026-12-27', HOY), 'hace 1 día');
  assert.equal(haceCuanto('2026-11-28', HOY), 'hace 30 días');
});

test('motivoSaldo: explica por qué el saldo no es el total', () => {
  const m = (numero) => motivoSaldo(de(numero), DOCS);
  assert.deepEqual(m('SETT9000444'), { tipo: 'pagada', valor: 134024 });
  assert.deepEqual(m('SETT9000446'), { tipo: 'anulada', valor: 134024 });
  assert.deepEqual(m('SETT9000449'), { tipo: 'abono', valor: 300000 });
  assert.deepEqual(m('SETT9000451'), { tipo: 'notas', valor: -51000 });
  assert.deepEqual(m('SETT9000447'), { tipo: 'notas', valor: 12000 });
  assert.equal(m('SETT9000455'), null);
  assert.equal(m('NC0000013'), null);
  const pagadaDeMas = { ...de('SETT9000455'), pagos: [{ fecha: HOY, comprobante: 'X', medio: '', valor: 140000 }] };
  assert.deepEqual(motivoSaldo(pagadaDeMas, DOCS), { tipo: 'aFavor', valor: 5976 });
});

test('saldoTotal: suma saldos; con toda la lista = valor total − pagos', () => {
  assert.equal(saldoTotal(DOCS, DOCS), valorTotal(DOCS) - 300000 - 134024);
  assert.equal(saldoTotal([de('SETT9000451')], DOCS), 660203); // la nota cuenta aunque no esté listada
});

test('orden: ciclo de tres clics, y las notas al final por saldo', () => {
  const o1 = siguienteOrden(null, 'saldo');
  assert.deepEqual(o1, { campo: 'saldo', dir: 'desc' });
  const o2 = siguienteOrden(o1, 'saldo');
  assert.deepEqual(o2, { campo: 'saldo', dir: 'asc' });
  assert.equal(siguienteOrden(o2, 'saldo'), null);
  assert.deepEqual(siguienteOrden(o2, 'fecha'), { campo: 'fecha', dir: 'asc' });
  for (const o of [o1, o2]) {
    assert.ok(ordenarDocumentos(DOCS, o, DOCS).slice(-3).every((d) => d.tipo !== 'factura'));
  }
  assert.equal(ordenarDocumentos(DOCS, o1, DOCS)[0].numero, 'SETT9000451');
  assert.equal(ordenarDocumentos(DOCS, { campo: 'fecha', dir: 'asc' }, DOCS)[0].numero, 'SETT9000444');
  assert.equal(ordenarDocumentos(DOCS, { campo: 'total', dir: 'asc' }, DOCS)[0].numero, 'NC0000012');
  assert.equal(ordenarDocumentos(DOCS, null, DOCS), DOCS);
});

test('filtrosActivos: uno por filtro del popover, y `quitar` lo limpia', () => {
  const f = { ...FILTROS_INICIALES, desde: '2026-12-01', hasta: '2026-12-15', tipo: 'factura', radicacion: 'no', conSaldo: true };
  const chips = filtrosActivos(f);
  assert.deepEqual(chips.map((c) => c.label), ['01/12/2026 – 15/12/2026', 'Facturas', 'Sin radicar', 'Solo con saldo']);
  assert.deepEqual(chips.reduce((acc, c) => ({ ...acc, ...c.quitar }), f), FILTROS_INICIALES);
  assert.equal(filtrosActivos({ ...FILTROS_INICIALES, desde: '2026-12-01' })[0].label, 'Desde 01/12/2026');
  assert.deepEqual(filtrosActivos({ ...FILTROS_INICIALES, query: 'x', dian: 'validados' }), []);
});
