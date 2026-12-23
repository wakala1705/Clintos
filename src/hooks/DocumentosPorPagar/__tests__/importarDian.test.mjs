import test from 'node:test';
import assert from 'node:assert/strict';
import { DOCUMENTOS } from '../mockCatalogo.js';
import { calcularTotales } from '../calculos.js';
import { construirImportados } from '../importar.js';
import { PLAZO_DEFECTO } from '../nuevoDocumento.js';
import {
  COLUMNAS_DIAN, LOTE_VACIO, analizarDian, esReporteDian, loteCompleto,
} from '../importarDian.js';

// Reporte como lo entrega leerXlsx: una hoja, la 1.ª fila son los títulos (con columnas
// que el importador no usa, como en el real). Filas sintéticas, no datos de la muestra.
const HOJA = 'Rp_Doc_20261201_1910';
const TITULOS = [
  'Tipo de documento', 'CUFE/CUDE', 'Folio', 'Prefijo', 'Divisa', 'Forma de Pago', 'Medio de Pago',
  'Fecha Emisión', 'Fecha Recepción', 'NIT Emisor', 'Nombre Emisor', 'NIT Receptor', 'Nombre Receptor',
  'IVA', 'ICA', 'INC', 'Rete IVA', 'Total', 'Estado', 'Grupo',
];
const fila = (p = {}) => {
  const v = {
    'Tipo de documento': 'Factura electrónica', 'CUFE/CUDE': 'cufe-1', Folio: '205122', Prefijo: 'SCP',
    Divisa: 'COP', 'Forma de Pago': '2', 'Medio de Pago': 'ZZZ', 'Fecha Emisión': '15-11-2026',
    'Fecha Recepción': '2026-11-15T10:00:00', 'NIT Emisor': '811009788', 'Nombre Emisor': 'PROVEEDOR UNO S.A.S.  ',
    'NIT Receptor': '901000000', 'Nombre Receptor': 'EMPRESA', IVA: 0, ICA: 0, INC: 0, 'Rete IVA': 0,
    Total: 100000, Estado: 'Aprobado con notificación', Grupo: 'Recibido', ...p,
  };
  return TITULOS.map((t) => v[t]);
};
const reporte = (filas) => [{ nombre: HOJA, filas: [TITULOS, ...filas] }];
const LOTE = { idSede: '01', cCosto: '01', concepto: 'Honorarios', cuenta: '900049238PLUSCO', codGasto: '1053503' };
const analizar = (filas, lote = LOTE, existentes = DOCUMENTOS) => analizarDian(reporte(filas), existentes, lote);
// 811009788 tiene predeterminados (predeterminadosTercero.js) y no está en el catálogo de terceros.
const SIN_PRED = '700000001';

test('esReporteDian reconoce el reporte por sus columnas y no la plantilla', () => {
  assert.equal(esReporteDian(reporte([])), true);
  assert.equal(esReporteDian([{ nombre: 'Encabezado', filas: [['Id sede', 'Fecha']] }]), false);
  assert.equal(esReporteDian([{ nombre: 'Hoja1', filas: [] }]), false);
});

test('COLUMNAS_DIAN nombra las columnas obligatorias que faltan', () => {
  const sinTotal = [{ nombre: HOJA, filas: [TITULOS.filter((t) => t !== 'Estado')] }];
  assert.equal(esReporteDian(sinTotal), true);
  assert.match(analizarDian(sinTotal, [], LOTE).error, /Faltan columnas.*Estado/);
  assert.ok(COLUMNAS_DIAN.some((c) => c.key === 'cufe' && c.req));
});

test('solo las facturas recibidas son candidatas; las demás se cuentan o se muestran', () => {
  const r = analizar([
    fila(),
    fila({ 'CUFE/CUDE': 'c2', Grupo: 'Emitido', 'Tipo de documento': 'Documento soporte con no obligados' }),
    fila({ 'CUFE/CUDE': 'c3', Grupo: 'Emitido' }),
    fila({ 'CUFE/CUDE': 'c4', 'Tipo de documento': 'Application response', Prefijo: '', Folio: 'RB018602', Total: 0, Estado: 'Aprobado' }),
    fila({ 'CUFE/CUDE': 'c5', 'Tipo de documento': 'Nota de crédito electrónica', Prefijo: '', Folio: 'NC22', Total: 29100 }),
    fila({ 'CUFE/CUDE': 'c6', 'Tipo de documento': 'Nota débito electrónica' }),
    TITULOS.map(() => ''),
  ]);
  assert.equal(r.error, null);
  assert.deepEqual(r.ignoradas, { emitidas: 2, eventos: 1, otros: 1, total: 4 });
  assert.deepEqual(r.documentos.map((d) => [d.estado, d.noDocumento]), [['nuevo', 'SCP205122'], ['nota-credito', 'NC22']]);
  const nc = r.documentos[1];
  assert.equal(nc.total, 29100);
  assert.equal(nc.tipoDoc, 'Nota crédito');
  assert.equal(r.hojaPrincipal, HOJA);
});

test('un reporte sin facturas ni notas recibidas es un error', () => {
  assert.match(analizar([fila({ Grupo: 'Emitido' })]).error, /no tiene facturas recibidas/);
});

test('encabezado: tercero, N° documento, fechas y vencimiento', () => {
  const [credito, contado] = analizar([
    fila({ 'NIT Emisor': SIN_PRED, 'Nombre Emisor': ' PROVEEDOR DOS  ' }),
    fila({ 'CUFE/CUDE': 'c2', Folio: '9', 'Forma de Pago': '1' }),
  ]).documentos;
  assert.equal(credito.idTercero, SIN_PRED);
  assert.equal(credito.razonSocial, 'PROVEEDOR DOS');
  assert.equal(credito.noDocumento, 'SCP205122');
  assert.equal(credito.fecha, '2026-11-15');
  assert.equal(credito.form.fecha, '2026-11-15');
  assert.equal(credito.form.tipoDoc, 'Factura');
  assert.equal(credito.vence, PLAZO_DEFECTO === 30 ? '2026-12-15' : credito.vence);
  assert.equal(contado.vence, '2026-11-15');
});

test('el vencimiento a crédito usa el plazo del tercero del catálogo', () => {
  // 860005114 (Gases industriales) tiene 45 días en nuevoDocumento.js.
  const [d] = analizar([fila({ 'NIT Emisor': '860005114' })]).documentos;
  assert.equal(d.vence, '2026-12-30');
  assert.equal(d.razonSocial, 'GASES INDUSTRIALES DE COLOMBIA S.A.');
  assert.equal(d.terceroNuevo, false);
});

test('errores de la fila: forma de pago, estado, divisa, fecha, total, IVA', () => {
  const r = analizar([
    fila({ 'Forma de Pago': '3' }),
    fila({ 'CUFE/CUDE': 'c2', Estado: 'Rechazado' }),
    fila({ 'CUFE/CUDE': 'c3', Divisa: 'USD' }),
    fila({ 'CUFE/CUDE': 'c4', 'Fecha Emisión': '31-02-2026' }),
    fila({ 'CUFE/CUDE': 'c5', Total: 0 }),
    fila({ 'CUFE/CUDE': 'c6', IVA: -5 }),
    fila({ 'CUFE/CUDE': 'c7', 'NIT Emisor': '', Folio: '' }),
  ]);
  const errs = r.documentos.map((d) => [d.estado, d.errores.join(' | ')]);
  assert.ok(errs.every(([e]) => e === 'error'));
  assert.match(errs[0][1], new RegExp(`^${HOJA}, fila 2: Forma de Pago "3" no válida`));
  assert.match(errs[1][1], /Estado "Rechazado" no aceptado/);
  assert.match(errs[2][1], /Divisa "USD" no soportada/);
  assert.match(errs[3][1], /Fecha Emisión "31-02-2026" no es una fecha válida/);
  assert.match(errs[4][1], /Total "0" debe ser un número mayor que cero/);
  assert.match(errs[5][1], /IVA "-5" no es un valor válido/);
  assert.match(errs[6][1], /falta NIT Emisor.*falta Folio/);
  assert.ok(r.documentos.every((d) => d.items.length === 0 && d.form === null));
});

test('ítems: solo gravado, solo no gravado y mixto; IVA y total cuadran con la DIAN', () => {
  const [gravado, noGravado, mixto, conInc] = analizar([
    fila({ IVA: 23750, Total: 148750 }),
    fila({ 'CUFE/CUDE': 'c2', Folio: '2', IVA: 0, Total: 34600 }),
    fila({ 'CUFE/CUDE': 'c3', Folio: '3', IVA: 8054.86, Total: 271746 }),
    fila({ 'CUFE/CUDE': 'c4', Folio: '4', IVA: 0, INC: 79.1, Total: 1067.1 }),
  ]).documentos;

  assert.deepEqual(gravado.items.map((i) => [i.valorNeto, i.ivaPct]), [[125000, 19]]);
  assert.deepEqual(noGravado.items.map((i) => [i.valorNeto, i.ivaPct]), [[34600, 0]]);
  assert.deepEqual(mixto.items.map((i) => [i.valorNeto, i.ivaPct]), [[42394, 19], [221297.14, 0]]);
  assert.deepEqual(conInc.items.map((i) => [i.valorNeto, i.ivaPct]), [[1067.1, 0]]);

  for (const [d, iva, total] of [[gravado, 23750, 148750], [mixto, 8054.86, 271746]]) {
    const t = calcularTotales(d.items);
    assert.equal(t.iva, iva);
    assert.equal(Math.round((t.neto + t.iva) * 100) / 100, total);
  }
  assert.equal(mixto.nItems, 2);
  assert.equal(mixto.items[0].detalle, 'Según factura DIAN SCP3 (gravado 19 %)');
  assert.equal(mixto.items[1].detalle, 'Según factura DIAN SCP3 (no gravado)');
  assert.equal(mixto.items[0].codGasto, '1053503');
  assert.equal(mixto.totalDian, 271746);
  assert.equal(mixto.total, calcularTotales(mixto.items).total);
});

test('IVA mayor que el 19 % del resto es un error', () => {
  const [d] = analizar([fila({ IVA: 50000, Total: 100000 })]).documentos;
  assert.equal(d.estado, 'error');
  assert.match(d.errores[0], /el IVA no corresponde a una tarifa del 19 % o menor/);
});

test('valores: predeterminados del tercero o del lote; lote incompleto deja sin ítems', () => {
  const filas = [fila(), fila({ 'CUFE/CUDE': 'c2', 'NIT Emisor': SIN_PRED })];
  const [conPred, conLote] = analizar(filas).documentos;
  assert.equal(conPred.origenValores, 'tercero');
  assert.equal(conPred.form.concepto, 'Diversos Administrativos');
  assert.equal(conLote.origenValores, 'lote');
  assert.equal(conLote.form.concepto, 'Honorarios');
  assert.equal(conLote.form.cuenta, '900049238PLUSCO');
  assert.equal(conLote.items[0].cCosto, '01');

  const sinLote = analizar(filas, LOTE_VACIO);
  assert.equal(sinLote.necesitanLote, 1);
  assert.equal(sinLote.documentos[0].items.length, 1);
  assert.equal(sinLote.documentos[1].estado, 'nuevo');
  assert.equal(sinLote.documentos[1].items.length, 0);
  assert.equal(analizar(filas).necesitanLote, 1);
  assert.equal(loteCompleto(LOTE), true);
  assert.equal(loteCompleto({ ...LOTE, cuenta: '' }), false);
});

test('duplicados: por CUFE, por tercero + N° documento y CUFE repetido en el archivo', () => {
  const existentes = [
    { numero: '0000000100', idTercero: '811009788', noDocumento: 'SCP205122' },
    { numero: '0000000101', idTercero: '1', noDocumento: 'X', cufe: 'CUFE-YA' },
  ];
  const r = analizar([
    fila(),
    fila({ 'CUFE/CUDE': 'cufe-ya', Folio: '77' }),
    fila({ 'CUFE/CUDE': 'nuevo-1', Folio: '78' }),
    fila({ 'CUFE/CUDE': 'nuevo-1', Folio: '79' }),
  ], LOTE, existentes);
  assert.deepEqual(r.documentos.map((d) => [d.estado, d.numeroExistente]), [
    ['duplicado', '0000000100'], ['duplicado', '0000000101'], ['nuevo', null], ['error', null],
  ]);
  assert.match(r.documentos[3].errores[0], /fila 5: el CUFE ya está en la fila 4/);
});

test('terceros nuevos: se marcan, se listan sin repetir y llevan su nota', () => {
  const r = analizar([
    fila({ 'NIT Emisor': SIN_PRED, 'Nombre Emisor': 'PROVEEDOR DOS ' }),
    fila({ 'CUFE/CUDE': 'c2', Folio: '2', 'NIT Emisor': SIN_PRED, 'Nombre Emisor': 'PROVEEDOR DOS' }),
    fila({ 'CUFE/CUDE': 'c3', Folio: '3', 'NIT Emisor': '860005114' }),
  ]);
  assert.deepEqual(r.documentos.map((d) => d.terceroNuevo), [true, true, false]);
  assert.deepEqual(r.tercerosNuevos, [{ id: SIN_PRED, razonSocial: 'PROVEEDOR DOS' }]);
  assert.ok(r.documentos[0].notas.some((n) => /Se crea el tercero/.test(n)));
  assert.ok(r.documentos[0].notas.some((n) => /valores del lote/.test(n)));
  assert.ok(!r.documentos[2].notas.some((n) => /Se crea el tercero/.test(n)));
});

test('los "nuevo" se construyen como borradores con CUFE', () => {
  const r = analizar([fila({ IVA: 23750, Total: 148750 })]);
  const [b] = construirImportados(r.documentos, DOCUMENTOS);
  assert.equal(b.estado, 'borrador');
  assert.equal(b.cufe, 'cufe-1');
  assert.equal(b.origen, 'dian');
  assert.equal(b.noDocumento, 'SCP205122');
  assert.equal(b.items.length, 1);
  assert.equal(b.razonSocial, 'PROVEEDOR UNO S.A.S.');
});

test('redondeo del IVA de la DIAN: factura 100 % gravada con IVA a centavos', () => {
  // 519000 − 82865.55 = 436134.45 de base; 436134.45 × 19 % = 82865.5455 → 82865.55 (cuadra).
  const [d] = analizar([fila({ IVA: 82865.55, Total: 519000 })]).documentos;
  assert.equal(d.estado, 'nuevo');
  assert.deepEqual(d.items.map((i) => [i.valorNeto, i.ivaPct]), [[436134.45, 19]]);
  const t = calcularTotales(d.items);
  assert.equal(t.iva, 82865.55);
  assert.equal(Math.round((t.neto + t.iva) * 100) / 100, 519000);
  assert.ok(!d.notas.some((n) => /diferencia de redondeo/.test(n)));
});

test('residuo entre −1 y 0: base = Total − IVA y se avisa la diferencia de redondeo', () => {
  // IVA 100 → 100 ÷ 0,19 = 526,32; residuo = 625,82 − 100 − 526,32 = −0,50 (dentro de la tolerancia).
  // Base topada = 625,82 − 100 = 525,82 → IVA calculado 525,82 × 19 % = 99,91 ≠ 100.
  const [d] = analizar([fila({ IVA: 100, Total: 625.82 })]).documentos;
  assert.equal(d.estado, 'nuevo');
  assert.equal(d.items.length, 1);
  assert.equal(d.items[0].valorNeto, 525.82);
  assert.equal(calcularTotales(d.items).iva, 99.91);
  assert.ok(d.notas.some((n) => /diferencia de redondeo/.test(n)));
});

test('residuo por debajo de −1 sigue siendo error', () => {
  const [d] = analizar([fila({ IVA: 100, Total: 624 })]).documentos; // residuo −2,32
  assert.equal(d.estado, 'error');
});

test('residuo positivo pequeño sin INC es redondeo: un solo ítem gravado', () => {
  // IVA 100 → base 526,32; Total 626,35 → residuo +0,03. Base = 626,35 − 100 = 526,35 (neto + IVA = Total).
  const [d] = analizar([fila({ IVA: 100, Total: 626.35 })]).documentos;
  assert.equal(d.estado, 'nuevo');
  assert.deepEqual(d.items.map((i) => [i.valorNeto, i.ivaPct]), [[526.35, 19]]);
  assert.equal(Math.round((d.items[0].valorNeto + 100) * 100) / 100, 626.35);
  // residuo de exactamente +0,01 tampoco se descarta en silencio
  const [u] = analizar([fila({ IVA: 100, Total: 626.33 })]).documentos;
  assert.deepEqual(u.items.map((i) => i.valorNeto), [526.33]);
});

test('residuo positivo con INC es no gravado de verdad', () => {
  // IVA 100 → base 526,32; INC 0,03; Total 626,35 → residuo +0,03 queda como ítem no gravado.
  const [d] = analizar([fila({ IVA: 100, INC: 0.03, Total: 626.35 })]).documentos;
  assert.deepEqual(d.items.map((i) => [i.valorNeto, i.ivaPct]), [[526.32, 19], [0.03, 0]]);
});

test('frontera de la tolerancia: −1,00 se acepta y −1,01 es error', () => {
  // IVA 100 → base 526,32. Total 625,32 → residuo −1,00; Total 625,31 → −1,01.
  assert.equal(analizar([fila({ IVA: 100, Total: 625.32 })]).documentos[0].estado, 'nuevo');
  assert.equal(analizar([fila({ IVA: 100, Total: 625.31 })]).documentos[0].estado, 'error');
});

test('mismo tercero y N° documento repetido en el archivo (otro CUFE): el 2.º es error', () => {
  const r = analizar([fila({ 'CUFE/CUDE': 'ca' }), fila({ 'CUFE/CUDE': 'cb' })]);
  assert.deepEqual(r.documentos.map((d) => d.estado), ['nuevo', 'error']);
  assert.match(r.documentos[1].errores[0], /ya está en la fila 2/);
});

test('total, IVA e INC se redondean a centavos al leerlos', () => {
  const r = analizar([fila({ IVA: 190.005, Total: 1190.005 })]);
  const d = r.documentos[0];
  assert.equal(d.totalDian, 1190.01);
  assert.equal(d.estado, 'nuevo');
  assert.ok(d.notas.some((n) => /la DIAN reporta 190,01/.test(n)), d.notas.join(' | '));
});

test('INC que no cupo como ítem (residuo negativo dentro de la tolerancia) lo dice la nota', () => {
  const d = analizar([fila({ IVA: 100, INC: 5, Total: 625.82 })]).documentos[0];
  assert.equal(d.estado, 'nuevo');
  assert.ok(d.notas.some((n) => /IVA calculado.*El INC \(.*5.*\) no quedó como ítem\./.test(n)), d.notas.join(' | '));
});
