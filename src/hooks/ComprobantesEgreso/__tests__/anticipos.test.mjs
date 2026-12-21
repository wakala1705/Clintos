import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FILTROS_INICIALES, REGISTROS_ANTICIPOS, actualizarAnticipo, agregarItemAnticipo, anticipoAnulable, anticipoEditable, anularAnticipo,
  calcularDetalle, construirAnticipo, contabilizarAnticipo, contarPorEstado, detalleAnticipo, eliminarItemAnticipo, filtrarAnticipos, filtrarGastosAnticipo,
  formularioAnticipo, formularioDesdeAnticipo, formularioDesdeItemAnticipo, itemsAnticipo, listarAnticipos, motivoNoContabilizableAnticipo,
  motivoNoEditableAnticipo, nuevoItemAnticipo,
  reemplazarAnticipo, reemplazarItemAnticipo, siguienteNumeroAnticipo, totalesAnticipos, validarAnticipo, validarDetalle,
} from '../anticipos.js';
import { anticiposDeTercero } from '../../DocumentosPorPagar/anticipos.js';

test('una fila por anticipo (CE), más recientes primero', () => {
  const filas = listarAnticipos();
  assert.deepEqual(filas.map((f) => f.numero), ['0100000461', '0100000457', '0100000430', '0100000412']);
});

test('aplicado y pendiente salen de los DP que cruzan cada anticipo; el estado es el guardado', () => {
  const por = Object.fromEntries(listarAnticipos().map((f) => [f.numero, f]));
  assert.equal(por['0100000412'].aplicadoTotal, 7500000);
  assert.equal(por['0100000412'].pendiente, 4500000);
  assert.equal(por['0100000412'].estado, 'contabilizado');
  assert.equal(por['0100000457'].pendiente, 2449999.5);
  assert.equal(por['0100000430'].pendiente, 0);
  assert.equal(por['0100000430'].estado, 'contabilizado');
  assert.equal(por['0100000461'].estado, 'activo');
  assert.deepEqual(por['0100000412'].aplicaciones.map((a) => a.numero), ['0100000188']);
});

test('el pendiente coincide con el del modal de anticipos del tercero (que solo ofrece los contabilizados)', () => {
  for (const f of listarAnticipos()) {
    const delModal = anticiposDeTercero(f.idTercero).filas.find((x) => x.numero === f.numero);
    if (f.estado === 'activo') assert.equal(delModal, undefined);
    else assert.equal(f.pendiente, delModal.pendiente);
  }
});

const HOY = '2026-12-16';
const F = (patch) => ({ ...FILTROS_INICIALES, ...patch });

test('filtra por estado y por texto en el campo elegido (sin tildes ni mayúsculas)', () => {
  const filas = listarAnticipos();
  const nums = (f) => filtrarAnticipos(filas, f, HOY).map((x) => x.numero);
  assert.deepEqual(nums(F({ estado: 'activo' })), ['0100000461']);
  assert.equal(nums(F({ estado: 'contabilizado' })).length, 3);
  // "Número" también encuentra el anticipo por el N° de su aplicación.
  assert.deepEqual(nums(F({ query: '0100000203' })), ['0100000457']);
  assert.deepEqual(nums(F({ query: 'biomedico' })), []);
  assert.deepEqual(nums(F({ query: 'biomedico', campoBusqueda: 'tercero' })), ['0100000461']);
  assert.deepEqual(nums(F({ query: 'reactivos', campoBusqueda: 'concepto' })), ['0100000430']);
  assert.equal(filtrarAnticipos(filas, F({ query: 'caribe', campoBusqueda: 'tercero', estado: 'activo' }), HOY, 'estado').length, 2);
});

test('filtros avanzados, los mismos de un comprobante de egreso', () => {
  const filas = listarAnticipos();
  const nums = (f, hoy = HOY) => filtrarAnticipos(filas, f, hoy).map((x) => x.numero);
  assert.deepEqual(nums(F({ pagoElectronico: 'si' })), ['0100000461', '0100000430']);
  assert.deepEqual(nums(F({ pagoElectronico: 'no' })), ['0100000457', '0100000412']);
  assert.deepEqual(nums(F({ cCosto: '05' })), ['0100000461', '0100000430']);
  assert.deepEqual(nums(F({ idCuenta: '4800024051' })), ['0100000457', '0100000412']);
  assert.equal(nums(F({ sede: '01' })).length, 4);
  assert.deepEqual(nums(F({ anio: '2025' })), []);
  assert.deepEqual(nums(F({ delDia: true }), '2026-11-04'), ['0100000457']);
});

test('conteos y totales', () => {
  const filas = listarAnticipos();
  assert.deepEqual(contarPorEstado(filas), { todos: 4, activo: 1, contabilizado: 3 });
  assert.deepEqual(totalesAnticipos(filas), {
    cantidad: 4, anticipos: 26500000, aplicados: 16350000.5, saldo: 10149999.5,
  });
});

// Encabezado válido (mismos requisitos que un comprobante de egreso).
const encabezado = () => ({
  ...formularioAnticipo('2026-12-15', '10:00'),
  cCosto: '20', concepto: 'Pago honorarios', ctaDesembolso: '4800030122',
  idTercero: '900123456', razonSocial: 'DISTRIBUIDORA MEDICA DEL CARIBE S.A.S.',
  dependencia: 'Tesorería', tipoOperacion: 'Efectivo',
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
  assert.equal(primera.estado, 'activo');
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

test('editar: solo los anticipos activos y sin aplicaciones', () => {
  const por = Object.fromEntries(listarAnticipos().map((f) => [f.numero, f]));
  assert.equal(anticipoEditable(por['0100000461']), true);
  assert.equal(anticipoEditable(por['0100000457']), false);
  assert.equal(motivoNoEditableAnticipo(por['0100000457']), 'Un anticipo contabilizado no admite cambios');
  // Activo pero ya aplicado por un DP: tampoco.
  const activoAplicado = { ...por['0100000412'], estado: 'activo' };
  assert.equal(motivoNoEditableAnticipo(activoAplicado), 'El anticipo ya tiene aplicaciones');
});

test('contabilizar: activo y con detalle; después ya no admite cambios', () => {
  const r0 = creado();
  const fila = (r) => listarAnticipos([...REGISTROS_ANTICIPOS, r]).find((x) => x.numero === r.numero);
  assert.equal(motivoNoContabilizableAnticipo(fila(r0)), 'Agrega al menos un detalle para contabilizar');
  const r1 = agregarItemAnticipo(r0, item(r0, { valorNeto: '1000000' }));
  assert.equal(motivoNoContabilizableAnticipo(fila(r1)), undefined);
  const r2 = contabilizarAnticipo(r1);
  assert.equal(r2.estado, 'contabilizado');
  assert.equal(r1.estado, 'activo'); // no muta
  assert.equal(contabilizarAnticipo(r2), r2);
  assert.equal(motivoNoContabilizableAnticipo(fila(r2)), 'El anticipo ya está contabilizado');
  assert.equal(anticipoEditable(fila(r2)), false);
  // Editar el encabezado de un activo no le cambia el estado.
  const editado = actualizarAnticipo([r2], r2.numero, formularioDesdeAnticipo(r2, '2026-12-20'))[0];
  assert.equal(editado.estado, 'contabilizado');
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
  assert.deepEqual(contarPorEstado(filas), { todos: 3, activo: 0, contabilizado: 3 });
  assert.deepEqual(filtrarAnticipos(filas, { ...FILTROS_INICIALES, estado: 'activo' }, '2026-12-16'), []);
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

test('el concepto de un anticipo solo ofrece conceptos de anticipo', async () => {
  const { CONCEPTO_ANTICIPO_OPTIONS } = await import('../anticipos.js');
  assert.ok(CONCEPTO_ANTICIPO_OPTIONS.length > 0);
  assert.ok(CONCEPTO_ANTICIPO_OPTIONS.every((o) => /^anticipo/i.test(o.value) && o.label === o.value));
});

test('estadoAplicacion: sin detalle, sin aplicaciones, parcial y aplicado', async () => {
  const { estadoAplicacion } = await import('../anticipos.js');
  const item = { valor: 100 };
  const base = { detalles: [item], aplicaciones: [], pendiente: 100 };
  assert.equal(estadoAplicacion({ ...base, detalles: [] }), 'sin-detalle');
  assert.equal(estadoAplicacion(base), 'sin');
  assert.equal(estadoAplicacion({ ...base, aplicaciones: [{}], pendiente: 40 }), 'parcial');
  assert.equal(estadoAplicacion({ ...base, aplicaciones: [{}], pendiente: 0 }), 'aplicado');
  const por = Object.fromEntries(listarAnticipos().map((f) => [f.numero, estadoAplicacion(f)]));
  assert.equal(por['0100000412'], 'parcial');
  assert.equal(por['0100000430'], 'aplicado');
});

test('solo un anticipo contabilizado se puede imprimir', async () => {
  const { motivoNoImprimibleAnticipo } = await import('../anticipos.js');
  assert.equal(motivoNoImprimibleAnticipo({ estado: 'activo' }), 'Contabiliza el anticipo para poder imprimirlo');
  assert.equal(motivoNoImprimibleAnticipo({ estado: 'contabilizado' }), undefined);
});
