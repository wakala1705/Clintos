import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aNumero, aplicarTerceroItem, calcularForm, construirItem, filtrarGastos, formDesdeItem, itemInicial,
  quitarItem, reemplazarItem, retencionesDeTercero, validarItem, itemSiguiente, resumenValores,
  etiquetaNaturaleza, etiquetaContribuyente, etiquetaActividad, etiquetaCategoria, CAT_RETEICA,
} from '../itemDocumento.js';

const valido = () => ({
  ...aplicarTerceroItem(itemInicial({ cCosto: '01' }), '1067947228'),
  codGasto: '1053801', valorNeto: '750000',
});

test('aNumero entiende coma, punto y vacío', () => {
  assert.equal(aNumero('1250,5'), 1250.5);
  assert.equal(aNumero(''), 0);
  assert.equal(aNumero('abc'), 0);
});

test('un ítem completo es válido', () => assert.deepEqual(validarItem(valido()), {}));

test('exige gasto, valor neto y tercero existente', () => {
  const e = validarItem(itemInicial());
  assert.ok(e.cCosto && e.codGasto && e.idTercero && e.valorNeto);
  assert.ok(validarItem({ ...valido(), idTercero: '123' }).idTercero);
});

test('diferido y activo fijo exigen su código solo si están marcados', () => {
  assert.ok(validarItem({ ...valido(), esDiferido: true }).codDiferido);
  assert.ok(validarItem({ ...valido(), manejoActivoFijo: true }).noActivo);
  assert.equal(validarItem({ ...valido(), esDiferido: true, codDiferido: 'DF-12' }).codDiferido, undefined);
});

test('el descuento no puede superar el valor neto', () => {
  assert.ok(validarItem({ ...valido(), descuento: '800000' }).descuento);
});

test('calcula impuestos y total con los tipos elegidos', () => {
  const { valores } = calcularForm({ ...valido(), tipoIva: '02', tipoRtfn: '01' });
  assert.equal(valores.iva, 142500);
  assert.equal(valores.retefuente, 18750);
  assert.equal(valores.total, 873750);
});

test('un tercero autorretenedor no retiene en la fuente', () => {
  const f = { ...aplicarTerceroItem(valido(), '800199436'), tipoRtfn: '01' };
  assert.equal(calcularForm(f).valores.retefuente, 0);
});

test('filtra los gastos por id solo si está activado', () => {
  assert.equal(filtrarGastos(false, '1053').length > 1, true);
  assert.deepEqual(filtrarGastos(true, '1053801').map((g) => g.codGasto), ['1053801']);
});

test('construye el ítem con la forma del catálogo', () => {
  const it = construirItem({ ...valido(), tipoIva: '02' }, 3);
  assert.equal(it.item, 3);
  assert.equal(it.gasto, 'Mantenimiento Construcciones y Edificaciones (compras)');
  assert.equal(it.ivaPct, 19);
  assert.equal(it.valorNeto, 750000);
});

test('formDesdeItem es el inverso de construirItem', () => {
  const item = construirItem(valido(), 3);
  const form = formDesdeItem(item, { cCosto: '01' });
  assert.deepEqual(validarItem(form), {});
  assert.deepEqual(construirItem(form, 3), item);
});

test('descuento y sobretasa editables: restan del total y se conservan al editar', () => {
  const f = { ...valido(), descuento: '50000', sobretasaPct: '1,5' };
  const { valores } = calcularForm(f);
  const sin = calcularForm(valido()).valores;
  assert.equal(valores.sobretasa, 11250);
  assert.equal(valores.total, sin.total - 50000 - 11250);
  const item = construirItem(f, 1);
  assert.equal(item.sobretasaPct, 1.5);
  assert.equal(item.descuento, 50000);
  assert.deepEqual(construirItem(formDesdeItem(item, { cCosto: '01' }), 1), item);
});

test('la sobretasa no puede superar el 100%', () => {
  assert.ok(validarItem({ ...valido(), sobretasaPct: '101' }).sobretasaPct);
  assert.equal(validarItem({ ...valido(), sobretasaPct: '100' }).sobretasaPct, undefined);
});

test('reemplazarItem cambia solo ese número y conserva campos extra', () => {
  const lista = [{ item: 1, a: 1, extra: 'x' }, { item: 2, a: 2 }];
  const r = reemplazarItem(lista, { item: 1, a: 9 });
  assert.deepEqual(r, [{ item: 1, a: 9, extra: 'x' }, { item: 2, a: 2 }]);
  assert.equal(lista[0].a, 1);
});

test('quitarItem renumera desde 1 sin mutar', () => {
  const lista = [{ item: 1 }, { item: 2 }, { item: 3 }];
  assert.deepEqual(quitarItem(lista, 2), [{ item: 1 }, { item: 2 }]);
  assert.equal(lista.length, 3);
});

test('reteica y reteiva se eligen en el ítem (como IVA y retefuente)', () => {
  const { valores, pct } = calcularForm({ ...valido(), tipoReteica: '01', tipoReteiva: '01', tipoIva: '02' });
  assert.equal(pct.reteica, 0.966);
  assert.equal(valores.reteica, 7245);
  assert.equal(pct.reteiva, 15);
  assert.equal(valores.reteiva, 21375);
});

test('reteica y reteiva arrancan en la categoría del tercero y vuelven a ella al cambiarlo', () => {
  assert.deepEqual(retencionesDeTercero({ catReteica: '01', catReteiva: '00' }), { tipoReteica: '01', tipoReteiva: '00' });
  assert.deepEqual(retencionesDeTercero({ catReteica: '', catReteiva: '99' }), { tipoReteica: '00', tipoReteiva: '00' });
  const f = aplicarTerceroItem({ ...valido(), tipoReteica: '01', tipoReteiva: '01' }, '900123456');
  assert.deepEqual([f.tipoReteica, f.tipoReteiva], ['00', '00']);
});

test('el ítem ya no lleva retecree; editar uno que lo tenía lo deja en 0', () => {
  assert.equal(construirItem(valido(), 1).retecreePct, 0);
  const viejo = { ...construirItem({ ...valido(), tipoReteica: '01' }, 2), retecreePct: 0.4 };
  const form = formDesdeItem(viejo, { cCosto: '01' });
  assert.equal(form.tipoReteica, '01');
  assert.equal('tipoRtcree' in form, false);
  assert.equal(calcularForm(form).valores.retecree, 0);
  assert.equal(construirItem(form, 2).retecreePct, 0);
});

test('impuestos asociados al tercero: el detalle de 1067947228 arranca en IVA 19% y retefuente 2,5% y los calcula al poner el neto', () => {
  const f = itemInicial({ idTercero: '1067947228', cCosto: '01' });
  assert.equal(f.tipoIva, '02');
  assert.equal(f.tipoRtfn, '01');
  const { valores } = calcularForm({ ...f, valorNeto: '1000000' });
  assert.equal(valores.iva, 190000);
  assert.equal(valores.retefuente, 25000);
});

test('impuestos asociados al tercero: sin impuestos asociados arranca en 0%; cambiar de tercero los actualiza', () => {
  const f = itemInicial({ idTercero: '900123456', cCosto: '01' });
  assert.equal(f.tipoIva, '00');
  assert.equal(f.tipoRtfn, '00');
  const g = aplicarTerceroItem(f, '1067947228');
  assert.deepEqual([g.tipoIva, g.tipoRtfn], ['02', '01']);
  const h = aplicarTerceroItem(g, '900123456');
  assert.deepEqual([h.tipoIva, h.tipoRtfn], ['00', '00']);
});

test('impuestos asociados al tercero: editar un ítem conserva su propio IVA y retefuente', () => {
  const f = formDesdeItem({ item: 1, idTercero: '1067947228', ivaPct: 5, retefuentePct: 6 }, { idTercero: '1067947228' });
  assert.deepEqual([f.tipoIva, f.tipoRtfn], ['01', '02']);
});

test('opciones de impuestos: el porcentaje se muestra con coma decimal', async () => {
  const { RETEFUENTE_OPTIONS, RETEICA_OPTIONS } = await import('../itemDocumento.js');
  assert.deepEqual(RETEFUENTE_OPTIONS.map((o) => o.label), ['0%', '2,5%', '6%', '11%']);
  assert.deepEqual(RETEICA_OPTIONS.map((o) => o.label), ['0%', '0,966%']);
});

test('el ítem guarda la sede elegida y al editarlo vuelve a ella', () => {
  const item = construirItem({ ...valido(), idSede: '01' }, 1);
  assert.equal(item.idSede, '01');
  assert.equal(formDesdeItem(item, { sede: '99' }).idSede, '01');
  assert.equal(formDesdeItem({ ...item, idSede: undefined }, { sede: '01' }).idSede, '01', 'ítems viejos: la de la factura');
});

test('el ítem siguiente arranca vacío pero conserva sede, centro de costo, importación y tercero', () => {
  const doc = { idTercero: '900123456', cCosto: '01' };
  const anterior = {
    ...aplicarTerceroItem(itemInicial(doc), '1067947228'),
    cCosto: '12', idImportacion: 'IMP-001', codGasto: '1053801', valorNeto: '750000', descuento: '100',
  };
  const sig = itemSiguiente(doc, anterior);
  assert.equal(sig.cCosto, '12');
  assert.equal(sig.idImportacion, 'IMP-001');
  assert.equal(sig.idTercero, '1067947228');
  assert.equal(sig.tipoIva, anterior.tipoIva);
  assert.equal(sig.codGasto, '');
  assert.equal(sig.valorNeto, '');
  assert.equal(sig.descuento, '');
});

test('subtotal − deducciones = total', () => {
  const { valores } = calcularForm({ ...valido(), descuento: '1000', sobretasaPct: '1' });
  const { subtotal, deducciones } = resumenValores(valores);
  assert.equal(subtotal, valores.neto + valores.iva);
  assert.equal(Math.round((subtotal - deducciones) * 100) / 100, valores.total);
});

test('los códigos de solo lectura se muestran con su significado', () => {
  assert.equal(etiquetaNaturaleza(1), 'Débito');
  assert.equal(etiquetaContribuyente('GC'), 'Gran contribuyente');
  assert.equal(etiquetaContribuyente('XX'), 'XX');
  assert.equal(etiquetaActividad('NA'), 'No aplica');
  assert.equal(etiquetaCategoria(CAT_RETEICA, '00'), 'No aplica');
  assert.equal(etiquetaCategoria(CAT_RETEICA, '01'), '0,966%');
});
