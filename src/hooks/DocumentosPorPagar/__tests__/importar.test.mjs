import test from 'node:test';
import assert from 'node:assert/strict';
import { DOCUMENTOS } from '../mockCatalogo.js';
import { calcularTotales } from '../calculos.js';
import {
  COLUMNAS_DETALLE, COLUMNAS_ENCABEZADO, analizarImportacion, construirImportados, ordenarParaRevision, parsearFecha,
  erroresACsv, nombreArchivoErrores, parsearNumero, parsearSiNo, totalAImportar,
} from '../importar.js';

// Libro como el que entrega leerXlsx: [{ nombre, filas }]. Las fechas van como número de
// serie de Excel (46357 = 01/12/2026), igual que una celda con formato de fecha.
const SERIE = { '2026-11-01': 46327, '2026-12-01': 46357, '2026-12-31': 46387 };
const encabezado = (patch = {}) => {
  const base = {
    idSede: '01', cCosto: '01', fecha: SERIE['2026-12-01'], inicioDepreciacion: '', concepto: 'Compra de insumos médicos',
    referencia: '', cuenta: '900049238PLUSCO', idTercero: '900123456', retecree: '', tipoDoc: 'Factura',
    noDocumento: 'FE-90001', fechaDoc: SERIE['2026-12-01'], vence: SERIE['2026-12-31'], pagoElectronico: '',
    idTerceroRtn: '', observaciones: '',
  };
  const v = { ...base, ...patch };
  return COLUMNAS_ENCABEZADO.map((c) => v[c.key]);
};
const detalle = (patch = {}) => {
  const base = {
    idTercero: '900123456', noDocumento: 'FE-90001', cCosto: '01', codGasto: '1010201', esDiferido: '', codDiferido: '',
    manejoActivoFijo: '', noActivo: '', noAdicion: '', idTerceroItem: '', idImportacion: '', valorNeto: 1000000,
    descuento: '', ivaPct: 19, retefuentePct: 2.5, reteicaPct: '', reteivaPct: '',
  };
  const v = { ...base, ...patch };
  return COLUMNAS_DETALLE.map((c) => v[c.key]);
};
const libro = (encs, dets) => [
  { nombre: 'Encabezado', filas: [COLUMNAS_ENCABEZADO.map((c) => c.label), ...encs] },
  { nombre: 'Detalle', filas: [COLUMNAS_DETALLE.map((c) => c.label), ...dets] },
  { nombre: 'Instrucciones', filas: [['Plantilla']] },
];
const analizar = (encs, dets) => analizarImportacion(libro(encs, dets), DOCUMENTOS);

test('parsearNumero acepta números de Excel, formato colombiano y punto decimal', () => {
  assert.equal(parsearNumero(1250000.5), 1250000.5);
  assert.equal(parsearNumero('1.250.000,50'), 1250000.5);
  assert.equal(parsearNumero('1250000.50'), 1250000.5);
  assert.equal(parsearNumero('1250000,5'), 1250000.5);
  assert.equal(parsearNumero('1.250.000'), 1250000);
  assert.equal(parsearNumero('2,5'), 2.5);
  assert.equal(parsearNumero('0.966'), 0.966);
  assert.equal(parsearNumero('0,966'), 0.966);
  assert.equal(parsearNumero('19%'), 19);
  assert.equal(parsearNumero('$ 320.000'), 320000);
  assert.equal(parsearNumero('abc'), null);
  assert.equal(parsearNumero(''), null);
});

test('parsearFecha: número de serie de Excel o texto, con días reales', () => {
  assert.equal(parsearFecha(46357), '2026-12-01');
  assert.equal(parsearFecha(46357.75), '2026-12-01');
  assert.equal(parsearFecha(61), '1900-03-01');
  assert.equal(parsearFecha(0), null);
  assert.equal(parsearFecha('01/12/2026'), '2026-12-01');
  assert.equal(parsearFecha('2026-12-01'), '2026-12-01');
  assert.equal(parsearFecha('29/02/2028'), '2028-02-29');
  assert.equal(parsearFecha('29/02/2026'), null);
  assert.equal(parsearFecha('31/04/2026'), null);
  assert.equal(parsearFecha('12-2026'), null);
});

test('parsearSiNo', () => {
  assert.equal(parsearSiNo(''), false);
  assert.equal(parsearSiNo('No'), false);
  assert.equal(parsearSiNo('Sí'), true);
  assert.equal(parsearSiNo('si'), true);
  assert.equal(parsearSiNo(true), true);
  assert.equal(parsearSiNo('tal vez'), null);
});

test('une los ítems de Detalle con su documento y calcula el total con sus impuestos', () => {
  const r = analizar([encabezado()], [detalle(), detalle({ valorNeto: '500.000', descuento: 10000 })]);
  assert.equal(r.error, null);
  assert.equal(r.documentos.length, 1);
  const [d] = r.documentos;
  assert.deepEqual(d.errores, []);
  assert.equal(d.estado, 'nuevo');
  assert.equal(d.items.length, 2);
  assert.equal(d.items[0].ivaPct, 19);
  assert.equal(d.items[0].retefuentePct, 2.5);
  assert.equal(d.items[1].descuento, 10000);
  assert.equal(d.total, calcularTotales(d.items).total);
  assert.equal(d.razonSocial, 'DISTRIBUIDORA MEDICA DEL CARIBE S.A.S.');
  assert.equal(d.fecha, '2026-12-01');
  assert.equal(d.vence, '2026-12-31');
});

test('total calculado a mano: 1.000.000 + 19% IVA − 2,5% retefuente − 0,966% reteica', () => {
  const r = analizar([encabezado()], [detalle({ reteicaPct: 0.966 })]);
  assert.equal(r.documentos[0].total, 1000000 + 190000 - 25000 - 9660);
});

test('columnas en otro orden y fechas como texto', () => {
  const cabE = COLUMNAS_ENCABEZADO.map((c) => c.label).reverse();
  const cabD = COLUMNAS_DETALLE.map((c) => c.label).reverse();
  const r = analizarImportacion([
    { nombre: 'encabezado', filas: [cabE, encabezado({ fecha: '01/12/2026', fechaDoc: '01/12/2026', vence: '31/12/2026' }).reverse()] },
    { nombre: 'DETALLE', filas: [cabD, detalle().reverse()] },
  ], DOCUMENTOS);
  assert.equal(r.error, null);
  assert.equal(r.documentos[0].estado, 'nuevo');
});

test('porcentajes vacíos toman los del tercero; Id tercero ítem cambia el tercero del ítem', () => {
  const r = analizar([encabezado({ idTercero: '1067947228' })], [
    detalle({ idTercero: '1067947228', ivaPct: '', retefuentePct: '' }),
    detalle({ idTercero: '1067947228', idTerceroItem: '900123456', ivaPct: '', retefuentePct: '' }),
  ]);
  const [a, b] = r.documentos[0].items;
  assert.equal(a.ivaPct, 19);
  assert.equal(a.retefuentePct, 2.5);
  assert.equal(b.idTercero, '900123456');
  assert.equal(b.ivaPct, 0);
});

test('diferido y activo fijo', () => {
  const r = analizar([encabezado()], [
    detalle({ esDiferido: 'Sí', codDiferido: 'DF-12' }),
    detalle({ manejoActivoFijo: 'Sí', noActivo: 'AF-00002', noAdicion: '01' }),
  ]);
  const [a, b] = r.documentos[0].items;
  assert.equal(a.diferido, true);
  assert.equal(a.codDiferido, 'DF-12');
  assert.equal(b.noActivo, 'AF-00002');
  assert.equal(b.noAdicion, '01');

  const mal = analizar([encabezado()], [detalle({ esDiferido: 'Sí' }), detalle({ manejoActivoFijo: 'x' })]);
  assert.deepEqual(mal.documentos[0].errores, [
    'Detalle, fila 2: falta Código diferido (Es diferido = Sí).',
    'Detalle, fila 3: falta No. activo (Manejo activo fijo = Sí).',
  ]);
});

test('un documento que ya existe se marca como duplicado con su número', () => {
  const r = analizar([encabezado({ noDocumento: 'fe-48812' })], [detalle({ noDocumento: 'FE-48812' })]);
  assert.equal(r.documentos[0].estado, 'duplicado');
  assert.equal(r.documentos[0].numeroExistente, '0100075930');
});

test('errores del encabezado, con hoja y fila', () => {
  const r = analizar([
    encabezado({ idTercero: '123', noDocumento: 'X-1' }),
    encabezado({ noDocumento: 'X-2', fecha: '31/02/2026', concepto: 'Otro', cuenta: '' }),
    encabezado({ noDocumento: 'X-3', vence: SERIE['2026-11-01'] }),
  ], [
    detalle({ idTercero: '123', noDocumento: 'X-1' }), detalle({ noDocumento: 'X-2' }), detalle({ noDocumento: 'X-3' }),
  ]);
  const porDoc = Object.fromEntries(r.documentos.map((d) => [d.noDocumento, d]));
  assert.ok(r.documentos.every((d) => d.estado === 'error'));
  assert.match(porDoc['X-1'].errores[0], /^Encabezado, fila 2: no existe un tercero con id 123/);
  assert.deepEqual(porDoc['X-2'].errores.map((e) => e.replace(/ \(.*/, '')), [
    'Encabezado, fila 3: falta Cuenta.',
    'Encabezado, fila 3: Fecha "31/02/2026" no es una fecha válida',
    'Encabezado, fila 3: Concepto "Otro" no válido',
  ]);
  assert.match(porDoc['X-3'].errores[0], /Fecha vence no puede ser anterior a Fecha doc\./);
});

test('errores del detalle, con hoja y fila', () => {
  const r = analizar([encabezado()], [
    detalle({ codGasto: '999', ivaPct: 7 }),
    detalle({ valorNeto: 0 }),
    detalle({ valorNeto: 100, descuento: 200 }),
  ]);
  const [d] = r.documentos;
  assert.equal(d.estado, 'error');
  assert.equal(d.items.length, 0);
  assert.equal(d.nItems, 3);
  assert.match(d.errores[0], /^Detalle, fila 2: no existe el Código gasto 999/);
  assert.match(d.errores[1], /^Detalle, fila 2: % IVA "7" no válido/);
  assert.match(d.errores[2], /^Detalle, fila 3: Valor neto "0" debe ser un número mayor que cero\./);
  assert.match(d.errores[3], /^Detalle, fila 4: el Descuento no puede superar el Valor neto\./);
});

test('documento sin ítems, ítem sin documento y documento repetido', () => {
  const r = analizar(
    [encabezado({ noDocumento: 'A-1' }), encabezado({ noDocumento: 'A-2' }), encabezado({ noDocumento: 'A-2' })],
    [detalle({ noDocumento: 'A-2' }), detalle({ noDocumento: 'B-9' })],
  );
  const porDoc = Object.fromEntries(r.documentos.map((d) => [d.noDocumento, d]));
  assert.deepEqual(porDoc['A-1'].errores, ['Encabezado, fila 2: la factura no tiene ítems en la hoja Detalle.']);
  assert.deepEqual(porDoc['A-2'].errores, ['Encabezado, fila 4: la factura A-2 de este tercero ya está en la fila 3.']);
  assert.deepEqual(porDoc['B-9'].errores, ['Detalle, fila 3: no hay una factura con Id tercero 900123456 y N° documento B-9 en la hoja Encabezado.']);
  assert.ok(r.documentos.every((d) => d.estado === 'error'));
});

test('hojas o columnas faltantes, o sin documentos', () => {
  assert.match(analizarImportacion([{ nombre: 'Hoja1', filas: [] }], DOCUMENTOS).error, /no tiene la hoja "Encabezado"/);
  assert.match(analizarImportacion(libro([], []).slice(0, 1), DOCUMENTOS).error, /no tiene la hoja "Detalle"/);
  const sinCuenta = libro([], []);
  sinCuenta[0].filas[0] = sinCuenta[0].filas[0].filter((h) => h !== 'Cuenta');
  assert.match(analizarImportacion(sinCuenta, DOCUMENTOS).error, /Faltan columnas en la hoja "Encabezado": Cuenta\./);
  assert.equal(analizar([['', '']], []).error, 'La hoja "Encabezado" no tiene facturas.');
});

test('construirImportados: solo los nuevos, como borradores con el encabezado completo', () => {
  const r = analizar(
    [
      encabezado({ noDocumento: 'A-1', referencia: 'REF-9', pagoElectronico: 'Sí', observaciones: 'Desde Excel', retecree: '1,5' }),
      encabezado({ noDocumento: 'A-2' }),
      encabezado({ noDocumento: 'FE-48812' }),
    ],
    [detalle({ noDocumento: 'A-1' }), detalle({ noDocumento: 'A-2' }), detalle({ noDocumento: 'FE-48812' })],
  );
  const nuevos = construirImportados(r.documentos, DOCUMENTOS);
  const max = Math.max(...DOCUMENTOS.map((d) => Number(d.numero)));
  assert.deepEqual(nuevos.map((d) => d.numero), [max + 1, max + 2].map((n) => String(n).padStart(10, '0')));
  assert.ok(nuevos.every((d) => d.estado === 'borrador' && d.items.length === 1));
  const [a] = nuevos;
  assert.equal(a.cuenta, '900049238PLUSCO');
  assert.equal(a.referencia, 'REF-9');
  assert.equal(a.pagoElectronico, true);
  assert.equal(a.observaciones, 'Desde Excel');
  assert.equal(a.retecree, '1.5');
  assert.equal(a.idTerceroRtn, '900123456');
  assert.equal(a.razonSocialRtn, 'DISTRIBUIDORA MEDICA DEL CARIBE S.A.S.');
});

test('ordenarParaRevision: errores, luego los que ya existen, luego los que se importan; estable y sin mutar', () => {
  const docs = [
    { clave: 'a', estado: 'nuevo' },
    { clave: 'b', estado: 'duplicado' },
    { clave: 'c', estado: 'nuevo' },
    { clave: 'd', estado: 'error' },
    { clave: 'e', estado: 'duplicado' },
    { clave: 'f', estado: 'error' },
  ];
  const copia = docs.map((d) => d.clave);
  assert.deepEqual(ordenarParaRevision(docs).map((d) => d.clave), ['d', 'f', 'b', 'e', 'a', 'c']);
  assert.deepEqual(docs.map((d) => d.clave), copia);
});

test('totalAImportar: suma solo los que se importan, redondeado a centavos', () => {
  const docs = [
    { estado: 'nuevo', total: 0.1 },
    { estado: 'nuevo', total: 0.2 },
    { estado: 'duplicado', total: 1000 },
    { estado: 'error', total: 500 },
  ];
  assert.equal(totalAImportar(docs), 0.3);
  assert.equal(totalAImportar([]), 0);
});

test('pctsDelTercero: por ítem, los % que vinieron vacíos en el archivo y se tomaron del tercero', () => {
  const { documentos } = analizar([encabezado()], [
    detalle(),
    detalle({ ivaPct: '', reteicaPct: 0.966 }),
  ]);
  const [d] = documentos;
  assert.equal(d.estado, 'nuevo');
  assert.deepEqual(d.pctsDelTercero, [
    ['Reteica', 'Reteiva'],
    ['IVA', 'Reteiva'],
  ]);
  assert.equal(d.pctsDelTercero.length, d.items.length);
});

test('pctsDelTercero: un documento con errores no lista ítems', () => {
  const { documentos } = analizar([encabezado()], [detalle({ codGasto: '999', ivaPct: '' })]);
  assert.equal(documentos[0].estado, 'error');
  assert.deepEqual(documentos[0].pctsDelTercero, []);
});

test('erroresACsv: una fila por error con hoja, fila, factura y motivo; ordenado por hoja y fila', () => {
  const { documentos } = analizar(
    [encabezado(), encabezado({ noDocumento: 'FE-90002', vence: SERIE['2026-11-01'] })],
    [detalle(), detalle({ noDocumento: 'FE-90002', codGasto: '999' }), detalle({ noDocumento: 'NO-EXISTE' })],
  );
  const csv = erroresACsv(documentos);
  assert.ok(csv.startsWith('\uFEFF'), 'con BOM para Excel');
  const filas = csv.slice(1).split('\r\n');
  assert.equal(filas[0], '"Hoja","Fila","Id tercero","N° documento","Tercero","Error"');
  const cuerpo = filas.slice(1).map((l) => l.slice(1, -1).split('","'));
  assert.deepEqual(cuerpo.map((c) => [c[0], c[1], c[3]]), [
    ['Encabezado', '3', 'FE-90002'],
    ['Detalle', '3', 'FE-90002'],
    ['Detalle', '4', 'NO-EXISTE'],
  ]);
  // El motivo va sin el prefijo "Hoja, fila N:" (ya está en sus columnas) y con mayúscula inicial.
  assert.match(cuerpo[1][5], /^No existe el Código gasto 999/);
  assert.equal(cuerpo[0][4], 'DISTRIBUIDORA MEDICA DEL CARIBE S.A.S.');
  // Las facturas sin errores (nuevas o que ya existen) no aparecen.
  assert.ok(!csv.includes('FE-90001'));
});

test('erroresACsv: escapa comillas', () => {
  const csv = erroresACsv([{ estado: 'error', idTercero: '1', noDocumento: 'A"1', razonSocial: '', errores: ['Encabezado, fila 2: falta "algo".'] }]);
  assert.ok(csv.includes('"A""1"'));
  assert.ok(csv.includes('"Falta ""algo""."'));
});

test('nombreArchivoErrores: errores-<archivo>.csv', () => {
  assert.equal(nombreArchivoErrores('facturas diciembre.xlsx'), 'errores-facturas diciembre.csv');
  assert.equal(nombreArchivoErrores('sin-extension'), 'errores-sin-extension.csv');
});

test('fila: cada documento dice de qué hoja y fila del Excel sale', () => {
  const { documentos } = analizar(
    [encabezado(), encabezado({ noDocumento: 'FE-90002' })],
    [detalle(), detalle({ noDocumento: 'FE-90002' }), detalle({ noDocumento: 'NO-EXISTE' }), detalle({ noDocumento: 'NO-EXISTE' })],
  );
  const fila = (no) => documentos.find((d) => d.noDocumento === no).fila;
  assert.deepEqual(fila('FE-90001'), { hoja: 'Encabezado', n: 2 });
  assert.deepEqual(fila('FE-90002'), { hoja: 'Encabezado', n: 3 });
  // Ítems sin factura: la primera fila de Detalle donde aparece.
  assert.deepEqual(fila('NO-EXISTE'), { hoja: 'Detalle', n: 4 });
});

test('ordenarParaRevision deja las notas crédito al final', () => {
  const docs = [
    { clave: 'a', estado: 'nota-credito' }, { clave: 'b', estado: 'nuevo' },
    { clave: 'c', estado: 'error' }, { clave: 'd', estado: 'duplicado' },
  ];
  assert.deepEqual(ordenarParaRevision(docs).map((d) => d.clave), ['c', 'd', 'b', 'a']);
});

test('construirImportados conserva el CUFE y marca el origen DIAN', () => {
  const { documentos } = analizar([encabezado()], [detalle()]);
  const conCufe = { ...documentos[0], cufe: 'abc123' };
  const [sinMarca] = construirImportados(documentos, DOCUMENTOS);
  const [conMarca] = construirImportados([conCufe], DOCUMENTOS);
  assert.equal(sinMarca.cufe, undefined);
  assert.equal(sinMarca.origen, undefined);
  assert.equal(conMarca.cufe, 'abc123');
  assert.equal(conMarca.origen, 'dian');
});
