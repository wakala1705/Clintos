import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FILTROS_INICIALES, REGISTROS_ANTICIPOS, actualizarAnticipo, anticipoAnulable, anticipoEditable, anularAnticipo, detalleAnticipo, calcularDetalle, construirAnticipo, contarPorEstado, filtrarAnticipos,
  filtrarGastosAnticipo, formularioAnticipo, formularioDesdeAnticipo, listarAnticipos, prepararDetalle, siguienteNumeroAnticipo,
  totalesAnticipos, validarAnticipo,
} from '../anticipos.js';
import { anticiposDeTercero } from '../../DocumentosPorPagar/anticipos.js';

test('una fila por anticipo (CE), más recientes primero', () => {
  const filas = listarAnticipos();
  assert.deepEqual(filas.map((f) => f.numero), ['0100000461', '0100000457', '0100000430', '0100000412']);
});

test('aplicado, pendiente y estado salen de los DP que cruzan cada anticipo', () => {
  const por = Object.fromEntries(listarAnticipos().map((f) => [f.numero, f]));
  assert.equal(por['0100000412'].aplicadoTotal, 7500000);
  assert.equal(por['0100000412'].pendiente, 4500000);
  assert.equal(por['0100000412'].estado, 'parcial');
  assert.equal(por['0100000457'].pendiente, 2449999.5);
  assert.equal(por['0100000430'].pendiente, 0);
  assert.equal(por['0100000430'].estado, 'aplicado');
  assert.equal(por['0100000461'].estado, 'sin-aplicar');
  assert.deepEqual(por['0100000412'].aplicaciones.map((a) => a.numero), ['0100000188']);
});

test('el pendiente coincide con el del modal de anticipos del tercero', () => {
  for (const f of listarAnticipos()) {
    const delModal = anticiposDeTercero(f.idTercero).filas.find((x) => x.numero === f.numero);
    assert.equal(f.pendiente, delModal.pendiente);
  }
});

test('filtra por estado y por texto (sin tildes ni mayúsculas, también el N° de la aplicación)', () => {
  const filas = listarAnticipos();
  assert.equal(filtrarAnticipos(filas, { ...FILTROS_INICIALES, estado: 'con-saldo' }).length, 3);
  assert.deepEqual(filtrarAnticipos(filas, { ...FILTROS_INICIALES, estado: 'aplicado' }).map((f) => f.numero), ['0100000430']);
  assert.deepEqual(filtrarAnticipos(filas, { query: 'biomedico', estado: 'todos' }).map((f) => f.numero), ['0100000461']);
  assert.deepEqual(filtrarAnticipos(filas, { query: '0100000203', estado: 'todos' }).map((f) => f.numero), ['0100000457']);
  assert.equal(filtrarAnticipos(filas, { query: 'caribe', estado: 'aplicado' }, 'estado').length, 2);
});

test('conteos y totales', () => {
  const filas = listarAnticipos();
  assert.deepEqual(contarPorEstado(filas), { todos: 4, 'con-saldo': 3, aplicado: 1 });
  assert.deepEqual(totalesAnticipos(filas), {
    cantidad: 4, anticipos: 26500000, aplicados: 16350000.5, saldo: 10149999.5,
  });
});

// Encabezado válido (mismos requisitos que un comprobante de egreso).
const encabezado = () => ({
  ...formularioAnticipo('2026-12-15', '10:00'),
  cCosto: '20', concepto: 'Pago honorarios', ctaDesembolso: '4800030122',
  idTercero: '900123456', razonSocial: 'DISTRIBUIDORA MEDICA DEL CARIBE S.A.S.',
});

test('detalle: arranca en "Anticipo a proveedores" y toma tercero y centro de costo del encabezado', () => {
  const f = prepararDetalle(encabezado());
  assert.equal(f.detalle.codGasto, '133005');
  assert.equal(f.detalle.idTercero, '900123456');
  assert.equal(f.detalle.razonSocial, 'DISTRIBUIDORA MEDICA DEL CARIBE S.A.S.');
  assert.equal(f.detalle.contribuyente, 'GC');
  assert.equal(f.detalle.cCosto, '20');
  // Lo ya digitado en el detalle no se pisa.
  const otro = { ...f, idTercero: '800199436', detalle: { ...f.detalle, cCosto: '30' } };
  assert.equal(prepararDetalle(otro).detalle.idTercero, '900123456');
  assert.equal(prepararDetalle(otro).detalle.cCosto, '30');
});

test('detalle: filtrar por id. de gasto', () => {
  assert.equal(filtrarGastosAnticipo(false, '133010').length, 10);
  assert.deepEqual(filtrarGastosAnticipo(true, '133010').map((g) => g.gasto), ['Anticipo a contratistas']);
  // También por la cuenta del gasto (columna "Gasto" del selector).
  assert.deepEqual(filtrarGastosAnticipo(true, '13309504').map((g) => g.gasto), ['A empleados para gastos de viaje']);
  // En orden alfabético, como el selector del sistema anterior.
  const nombres = filtrarGastosAnticipo(false, '').map((g) => g.gasto);
  assert.deepEqual(nombres, [...nombres].sort((a, b) => a.localeCompare(b, 'es')));
});

test('detalle: valores e impuestos (total neto y neto más IVA)', () => {
  const d = { ...prepararDetalle(encabezado()).detalle, valorNeto: '1000000', tipoIva: '02', tipoRtfn: '01' };
  const c = calcularDetalle(d);
  assert.equal(c.iva, 190000);
  assert.equal(c.retefuente, 25000);
  assert.equal(c.netoMasIva, 1190000);
  assert.equal(c.total, 1165000);
});

test('nuevo anticipo: pide el detalle completo además del encabezado', () => {
  const e = validarAnticipo(formularioAnticipo('2026-12-15'));
  assert.ok(e.idTercero);
  assert.ok(e['det.cCosto']);
  assert.ok(e['det.idTercero']);
  assert.equal(e['det.valorNeto'], 'El valor neto debe ser mayor que cero.');
  const f = prepararDetalle(encabezado());
  assert.deepEqual(validarAnticipo({ ...f, detalle: { ...f.detalle, valorNeto: '1500000' } }), {});
});

test('nuevo anticipo: número consecutivo y registro CE por el total neto del detalle', () => {
  const numero = siguienteNumeroAnticipo(REGISTROS_ANTICIPOS);
  assert.equal(numero, '0100000462');
  const f = prepararDetalle(encabezado());
  const r = construirAnticipo({ ...f, detalle: { ...f.detalle, valorNeto: '1500000,5' } }, numero);
  assert.equal(r.trns, 'CE');
  assert.equal(r.anticipo, 1500000.5);
  assert.equal(r.aplicado, 0);
  assert.equal(r.detalle.gasto, 'Anticipo a proveedores');
  assert.equal(r.detalle.egrCont, 'E1330');
  assert.equal(r.detalle.totalNeto, 1500000.5);
  const primera = listarAnticipos([...REGISTROS_ANTICIPOS, r])[0];
  assert.equal(primera.numero, numero);
  assert.equal(primera.estado, 'sin-aplicar');
  assert.equal(primera.pendiente, 1500000.5);
});

test('editar: solo los anticipos sin aplicaciones', () => {
  const por = Object.fromEntries(listarAnticipos().map((f) => [f.numero, f]));
  assert.equal(anticipoEditable(por['0100000461']), true);
  assert.equal(anticipoEditable(por['0100000457']), false);
});

test('editar: un anticipo de ejemplo abre con su valor como valor neto, sin impuestos', () => {
  const r = REGISTROS_ANTICIPOS.find((x) => x.numero === '0100000461');
  const f = formularioDesdeAnticipo(r, '2026-12-15');
  assert.equal(f.idTercero, '900334455');
  assert.equal(f.concepto, 'Anticipo mantenimiento preventivo equipos');
  assert.equal(f.fecha, '2026-11-12');
  assert.equal(f.detalle.idTercero, '900334455');
  assert.equal(calcularDetalle(f.detalle).total, 3200000);
});

test('editar: guardar, volver a abrir y reemplazar en la lista conservando el número', () => {
  const f = prepararDetalle(encabezado());
  const r = construirAnticipo({ ...f, observaciones: 'Nota', detalle: { ...f.detalle, valorNeto: '1000000', tipoIva: '02' } }, '0100000462');
  // Reabrir: el formulario vuelve con lo guardado (encabezado y detalle).
  const g = formularioDesdeAnticipo(r, '2026-12-20');
  assert.equal(g.cCosto, '20');
  assert.equal(g.ctaDesembolso, '4800030122');
  assert.equal(g.observaciones, 'Nota');
  assert.equal(g.detalle.tipoIva, '02');
  assert.equal(calcularDetalle(g.detalle).total, 1190000);
  // Editar el valor: mismo número, nuevo total, misma posición.
  const lista = [...REGISTROS_ANTICIPOS, r];
  const nueva = actualizarAnticipo(lista, '0100000462', { ...g, detalle: { ...g.detalle, valorNeto: '2000000' } });
  assert.equal(nueva.length, lista.length);
  const editado = nueva.find((x) => x.numero === '0100000462');
  assert.equal(editado.anticipo, 2380000);
  assert.equal(lista.find((x) => x.numero === '0100000462').anticipo, 1190000); // no muta
});

test('anular: solo un anticipo vigente sin aplicaciones, y con motivo', () => {
  const por = Object.fromEntries(listarAnticipos().map((f) => [f.numero, f]));
  assert.equal(anticipoAnulable(por['0100000461']), true);
  assert.equal(anticipoAnulable(por['0100000412']), false);
  // Sin motivo o con aplicaciones: la lista no cambia.
  assert.equal(anularAnticipo(REGISTROS_ANTICIPOS, '0100000461', { motivo: '  ', fecha: '2026-12-15' }), REGISTROS_ANTICIPOS);
  assert.equal(anularAnticipo(REGISTROS_ANTICIPOS, '0100000412', { motivo: 'Error', fecha: '2026-12-15' }), REGISTROS_ANTICIPOS);
});

test('anular: queda en la lista como anulado, sin saldo, y fuera de los totales', () => {
  const nueva = anularAnticipo(REGISTROS_ANTICIPOS, '0100000461', { motivo: ' Valor errado ', fecha: '2026-12-15' });
  const r = nueva.find((x) => x.numero === '0100000461');
  assert.equal(r.anulado, true);
  assert.equal(r.motivoAnulacion, 'Valor errado');
  assert.equal(r.fechaAnulacion, '2026-12-15');
  assert.equal(REGISTROS_ANTICIPOS.find((x) => x.numero === '0100000461').anulado, undefined); // no muta
  const filas = listarAnticipos(nueva);
  const f = filas.find((x) => x.numero === '0100000461');
  assert.equal(f.estado, 'anulado');
  assert.equal(f.pendiente, 0);
  assert.equal(anticipoEditable(f), false);
  assert.equal(anticipoAnulable(f), false);
  assert.deepEqual(contarPorEstado(filas), { todos: 4, 'con-saldo': 2, aplicado: 1 });
  assert.deepEqual(filtrarAnticipos(filas, { ...FILTROS_INICIALES, estado: 'aplicado' }).map((x) => x.numero), ['0100000430']);
  assert.equal(totalesAnticipos(filas).cantidad, 3);
  // Anularlo de nuevo no cambia nada.
  assert.equal(anularAnticipo(nueva, '0100000461', { motivo: 'Otra vez', fecha: '2026-12-16' }), nueva);
});

test('ver detalle: fila del detalle, aplicaciones y totales', () => {
  const por = Object.fromEntries(listarAnticipos().map((f) => [f.numero, f]));
  const v = detalleAnticipo(por['0100000412']);
  assert.equal(v.detalle.length, 1);
  assert.equal(v.detalle[0].codGasto, '133005');
  assert.equal(v.detalle[0].gasto, 'Anticipo a proveedores');
  assert.equal(v.detalle[0].totalNeto, 12000000);
  assert.deepEqual(v.aplicaciones.map((a) => [a.numero, a.aplicado]), [['0100000188', 7500000]]);
  assert.deepEqual(v.totales, { anticipo: 12000000, aplicado: 7500000, pendiente: 4500000 });
  // Un anticipo guardado con impuestos muestra su detalle real.
  const f = prepararDetalle(encabezado());
  const r = construirAnticipo({ ...f, detalle: { ...f.detalle, valorNeto: '1000000', tipoIva: '02', tipoRtfn: '01' } }, '0100000462');
  const nuevo = listarAnticipos([...REGISTROS_ANTICIPOS, r]).find((x) => x.numero === '0100000462');
  const w = detalleAnticipo(nuevo).detalle[0];
  assert.deepEqual([w.valorNeto, w.iva, w.retenciones, w.totalNeto], [1000000, 190000, 25000, 1165000]);
});
