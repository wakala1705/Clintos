import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FILTROS_INICIALES, REGISTROS_ANTICIPOS, actualizarAnticipo, agregarItemAnticipo, anticipoAnulable, anticipoEditable, anularAnticipo,
  calcularDetalle, construirAnticipo, contarPorEstado, detalleAnticipo, eliminarItemAnticipo, filtrarAnticipos, filtrarGastosAnticipo,
  formularioAnticipo, formularioDesdeAnticipo, formularioDesdeItemAnticipo, itemsAnticipo, listarAnticipos, nuevoItemAnticipo,
  reemplazarAnticipo, reemplazarItemAnticipo, siguienteNumeroAnticipo, totalesAnticipos, validarAnticipo, validarDetalle,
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

// Anticipo recién creado (solo encabezado) y el formulario de un ítem nuevo con su valor.
const creado = () => construirAnticipo(encabezado(), '0100000462');
const item = (r, patch) => ({ ...nuevoItemAnticipo(r), ...patch });

test('detalle: un ítem nuevo arranca en "Anticipo a proveedores" con el tercero y el centro de costo del encabezado', () => {
  const d = nuevoItemAnticipo(creado());
  assert.equal(d.codGasto, '133005');
  assert.equal(d.idTercero, '900123456');
  assert.equal(d.razonSocial, 'DISTRIBUIDORA MEDICA DEL CARIBE S.A.S.');
  assert.equal(d.contribuyente, 'GC');
  assert.equal(d.cCosto, '20');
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
  const c = calcularDetalle(item(creado(), { valorNeto: '1000000', tipoIva: '02', tipoRtfn: '01' }));
  assert.equal(c.iva, 190000);
  assert.equal(c.retefuente, 25000);
  assert.equal(c.netoMasIva, 1190000);
  assert.equal(c.total, 1165000);
});

test('detalle: el ítem pide centro de costo, gasto, tercero y valor', () => {
  const e = validarDetalle(nuevoItemAnticipo({ idTercero: '' }));
  assert.ok(e['det.cCosto']);
  assert.ok(e['det.idTercero']);
  assert.equal(e['det.valorNeto'], 'El valor neto debe ser mayor que cero.');
  assert.deepEqual(validarDetalle(item(creado(), { valorNeto: '1500000' })), {});
});

test('nuevo anticipo: el wizard solo pide el encabezado, como un comprobante de egreso', () => {
  const e = validarAnticipo(formularioAnticipo('2026-12-15'));
  assert.ok(e.idTercero);
  assert.equal(Object.keys(e).some((k) => k.startsWith('det.')), false);
  assert.deepEqual(validarAnticipo(encabezado()), {});
});

test('nuevo anticipo: número consecutivo y registro CE sin detalle (valor 0, sin aplicar)', () => {
  const numero = siguienteNumeroAnticipo(REGISTROS_ANTICIPOS);
  assert.equal(numero, '0100000462');
  const r = construirAnticipo(encabezado(), numero);
  assert.equal(r.trns, 'CE');
  assert.equal(r.anticipo, 0);
  assert.equal(r.aplicado, 0);
  assert.deepEqual(itemsAnticipo(r), []);
  const primera = listarAnticipos([...REGISTROS_ANTICIPOS, r])[0];
  assert.equal(primera.numero, numero);
  assert.equal(primera.estado, 'sin-aplicar');
  assert.equal(primera.pendiente, 0);
});

test('detalle: agregar, editar y eliminar ítems recalcula el valor del anticipo', () => {
  const r0 = creado();
  const r1 = agregarItemAnticipo(r0, item(r0, { valorNeto: '1500000,5' }));
  assert.equal(r1.anticipo, 1500000.5);
  assert.equal(r1.detalles[0].gasto, 'Anticipo a proveedores');
  assert.equal(r1.detalles[0].egrCont, 'E1330');
  const r2 = agregarItemAnticipo(r1, item(r1, { codGasto: '133096', cCosto: '30', valorNeto: '1000000', tipoIva: '02' }));
  assert.deepEqual(r2.detalles.map((it) => it.item), [1, 2]);
  assert.equal(r2.anticipo, 2690000.5);
  // Editar el ítem 1 (mismo número de ítem).
  const r3 = reemplazarItemAnticipo(r2, 1, { ...formularioDesdeItemAnticipo(r2.detalles[0]), valorNeto: '500000' });
  assert.equal(r3.detalles[0].item, 1);
  assert.equal(r3.detalles[0].valorNeto, 500000);
  assert.equal(r3.anticipo, 1690000);
  // Eliminar el 1: el 2 pasa a ser el 1.
  const r4 = eliminarItemAnticipo(r3, 1);
  assert.deepEqual(r4.detalles.map((it) => [it.item, it.codGasto]), [[1, '133096']]);
  assert.equal(r4.anticipo, 1190000);
  assert.equal(r0.anticipo, 0); // no muta
  // En la lista: con saldo por el valor de su detalle.
  const fila = listarAnticipos(reemplazarAnticipo([...REGISTROS_ANTICIPOS, r0], r4)).find((x) => x.numero === '0100000462');
  assert.equal(fila.pendiente, 1190000);
});

test('detalle: un anticipo de ejemplo (sin detalle guardado) muestra un ítem por su valor, sin impuestos', () => {
  const r = REGISTROS_ANTICIPOS.find((x) => x.numero === '0100000461');
  const [it] = itemsAnticipo(r);
  assert.equal(it.idTercero, '900334455');
  assert.equal(it.totalNeto, 3200000);
  // Agregarle un ítem suma al que ya tenía.
  assert.equal(agregarItemAnticipo(r, item(r, { cCosto: '20', valorNeto: '100000', tipoIva: '00', tipoRtfn: '00', tipoReteica: '00', tipoReteiva: '00' })).anticipo, 3300000);
});

test('editar: solo los anticipos sin aplicaciones', () => {
  const por = Object.fromEntries(listarAnticipos().map((f) => [f.numero, f]));
  assert.equal(anticipoEditable(por['0100000461']), true);
  assert.equal(anticipoEditable(por['0100000457']), false);
});

test('editar: el encabezado abre con lo guardado', () => {
  const r = REGISTROS_ANTICIPOS.find((x) => x.numero === '0100000461');
  const f = formularioDesdeAnticipo(r, '2026-12-15');
  assert.equal(f.idTercero, '900334455');
  assert.equal(f.concepto, 'Anticipo mantenimiento preventivo equipos');
  assert.equal(f.fecha, '2026-11-12');
});

test('editar: cambiar el encabezado conserva número, detalle y valor', () => {
  const r0 = construirAnticipo({ ...encabezado(), observaciones: 'Nota' }, '0100000462');
  const r = agregarItemAnticipo(r0, item(r0, { valorNeto: '1000000', tipoIva: '02' }));
  const g = formularioDesdeAnticipo(r, '2026-12-20');
  assert.equal(g.cCosto, '20');
  assert.equal(g.ctaDesembolso, '4800030122');
  assert.equal(g.observaciones, 'Nota');
  const lista = [...REGISTROS_ANTICIPOS, r];
  const nueva = actualizarAnticipo(lista, '0100000462', { ...g, observaciones: 'Otra nota' });
  assert.equal(nueva.length, lista.length);
  const editado = nueva.find((x) => x.numero === '0100000462');
  assert.equal(editado.observaciones, 'Otra nota');
  assert.equal(editado.anticipo, 1190000);
  assert.equal(editado.detalles.length, 1);
  assert.equal(lista.find((x) => x.numero === '0100000462').observaciones, 'Nota'); // no muta
});
test('anular: solo un anticipo vigente sin aplicaciones, y con motivo', () => {
  const por = Object.fromEntries(listarAnticipos().map((f) => [f.numero, f]));
  assert.equal(anticipoAnulable(por['0100000461']), true);
  assert.equal(anticipoAnulable(por['0100000412']), false);
  // Sin motivo o con aplicaciones: la lista no cambia.
  assert.equal(anularAnticipo(REGISTROS_ANTICIPOS, '0100000461', { motivo: '  ', fecha: '2026-12-15' }), REGISTROS_ANTICIPOS);
  assert.equal(anularAnticipo(REGISTROS_ANTICIPOS, '0100000412', { motivo: 'Error', fecha: '2026-12-15' }), REGISTROS_ANTICIPOS);
});

test('anular: el registro queda con su motivo pero sale de la lista, los chips y los totales', () => {
  const nueva = anularAnticipo(REGISTROS_ANTICIPOS, '0100000461', { motivo: ' Valor errado ', fecha: '2026-12-15' });
  const r = nueva.find((x) => x.numero === '0100000461');
  assert.equal(r.anulado, true);
  assert.equal(r.motivoAnulacion, 'Valor errado');
  assert.equal(r.fechaAnulacion, '2026-12-15');
  assert.equal(REGISTROS_ANTICIPOS.find((x) => x.numero === '0100000461').anulado, undefined); // no muta
  const filas = listarAnticipos(nueva);
  assert.equal(filas.find((x) => x.numero === '0100000461'), undefined);
  assert.deepEqual(contarPorEstado(filas), { todos: 3, 'con-saldo': 2, aplicado: 1 });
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
  // Un anticipo con ítems guardados muestra su detalle real, uno por fila.
  const r0 = creado();
  const r1 = agregarItemAnticipo(r0, item(r0, { valorNeto: '1000000', tipoIva: '02', tipoRtfn: '01' }));
  const r = agregarItemAnticipo(r1, item(r1, { valorNeto: '200000', tipoIva: '00', tipoRtfn: '00', tipoReteica: '00', tipoReteiva: '00' }));
  const nuevo = listarAnticipos([...REGISTROS_ANTICIPOS, r]).find((x) => x.numero === '0100000462');
  const v2 = detalleAnticipo(nuevo);
  assert.deepEqual(v2.detalle.map((w) => [w.item, w.valorNeto, w.iva, w.retenciones, w.totalNeto]), [
    [1, 1000000, 190000, 25000, 1165000], [2, 200000, 0, 0, 200000],
  ]);
  assert.equal(v2.totales.anticipo, 1365000);
  // Sin ítems: el detalle queda vacío.
  assert.deepEqual(detalleAnticipo(listarAnticipos([...REGISTROS_ANTICIPOS, r0]).find((x) => x.numero === '0100000462')).detalle, []);
});
