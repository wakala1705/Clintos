// Genera public/plantillas/plantilla-documentos-por-pagar.xlsx (la que descarga el modal
// Importar del Catálogo de documentos por pagar). Nombres, orden y obligatoriedad de las
// columnas salen de importar.js; acá solo van el ancho, el formato, las listas y la ayuda.
// exceljs no es dependencia del proyecto:
//   npm i --no-save exceljs && node scripts/plantilla-documentos-por-pagar.mjs
// __tests__/leerXlsx.test.mjs falla si la plantilla publicada no coincide con importar.js.
import { fileURLToPath } from 'node:url';
import ExcelJS from 'exceljs';
const H = new URL('../src/hooks/DocumentosPorPagar/', import.meta.url).href;
const I = await import(H + 'itemDocumento.js');
const N = await import(H + 'nuevoDocumento.js');
const M = await import(H + 'importar.js');
const OUT = process.argv[2] ?? fileURLToPath(new URL('../public/plantillas/plantilla-documentos-por-pagar.xlsx', import.meta.url));
const FONT = { name: 'Arial', size: 10 };
const pcts = (t) => [...new Set(Object.values(t))];
const lst = (o) => o.map((x) => x.value);
const SINO = ['Sí', 'No'];
const FECHA = { fmt: 'dd/mm/yyyy', fecha: true, w: 13 };

const ENC_META = [
  { l: 'Id sede', req: 1, w: 9, lista: lst(N.SEDE_FORM_OPTIONS), a: 'Sede del documento (01 = Principal).' },
  { l: 'Centro de costo', req: 1, w: 14, a: 'Centro de costo del documento (ej. 01).' },
  { l: 'Fecha', req: 1, ...FECHA, a: 'Fecha de registro, DD/MM/AAAA.' },
  { l: 'Inicio depreciación', req: 0, ...FECHA, w: 17, a: 'Solo si aplica. No puede ser anterior a Fecha.' },
  { l: 'Concepto', req: 1, w: 28, lista: lst(N.CONCEPTO_OPTIONS), a: `Uno de: ${lst(N.CONCEPTO_OPTIONS).join(', ')}.` },
  { l: 'Referencia', req: 0, w: 16, a: 'Referencia interna, texto libre.' },
  { l: 'Cuenta', req: 1, w: 18, lista: lst(N.CUENTA_OPTIONS), a: 'Cuenta bancaria o de caja de pago. El tipo de cuenta y de entidad se completan solos.' },
  { l: 'Id tercero', req: 1, w: 14, a: 'NIT o cédula del emisor, sin dígito de verificación. Razón social y datos tributarios se traen del catálogo de terceros.' },
  { l: '% retecree', req: 0, w: 11, fmt: '0.###', a: 'Entre 0 y 100. Vacío = 0.' },
  { l: 'Tipo de documento', req: 1, w: 18, lista: lst(N.TIPO_DOC_OPTIONS), a: `Uno de: ${lst(N.TIPO_DOC_OPTIONS).join(', ')}.` },
  { l: 'N° documento', req: 1, w: 15, a: 'Número del documento del proveedor (ej. FE-50001). Junto con Id tercero identifica el documento en la hoja Detalle.' },
  { l: 'Fecha doc.', req: 1, ...FECHA, a: 'Fecha del documento del proveedor, DD/MM/AAAA.' },
  { l: 'Fecha vence', req: 1, ...FECHA, a: 'Vencimiento, DD/MM/AAAA. No puede ser anterior a Fecha doc.' },
  { l: 'Pago electrónico', req: 0, w: 15, lista: SINO, a: 'Sí o No. Vacío = No.' },
  { l: 'Id tercero Rtn.', req: 0, w: 15, a: 'Tercero al que se le practica la retención, si es distinto del emisor.' },
  { l: 'Observaciones', req: 0, w: 36, a: 'Notas del documento, texto libre.' },
];
const DET_META = [
  { l: 'Id tercero', req: 1, w: 14, llave: 1, a: 'Mismo Id tercero del documento en la hoja Encabezado.' },
  { l: 'N° documento', req: 1, w: 15, llave: 1, a: 'Mismo N° documento de la hoja Encabezado. Una fila por ítem: repítelo en cada ítem del documento.' },
  { l: 'Centro de costo', req: 1, w: 14, a: 'Centro de costo del ítem (ej. 01).' },
  { l: 'Código gasto', req: 1, w: 13, lista: I.GASTOS.map((g) => g.codGasto), a: `Código de gasto: ${I.GASTOS.map((g) => `${g.codGasto} (${g.gasto})`).join('; ')}. Cuenta de egreso, cuenta del gasto y naturaleza se completan solas.` },
  { l: 'Es diferido', req: 0, w: 11, lista: SINO, a: 'Sí o No. Vacío = No.' },
  { l: 'Código diferido', req: 0, w: 14, lista: lst(I.CODIGOS_DIFERIDO), a: `Obligatorio si Es diferido = Sí. Uno de: ${I.CODIGOS_DIFERIDO.map((o) => o.label).join(', ')}.` },
  { l: 'Manejo activo fijo', req: 0, w: 17, lista: SINO, a: 'Sí o No. Vacío = No.' },
  { l: 'No. activo', req: 0, w: 11, lista: lst(I.ACTIVOS), a: 'Obligatorio si Manejo activo fijo = Sí.' },
  { l: 'No. adición', req: 0, w: 11, lista: lst(I.ADICIONES), a: 'Opcional, solo con activo fijo.' },
  { l: 'Id tercero ítem', req: 0, w: 15, a: 'Tercero del ítem. Vacío = el del documento. Sus datos tributarios definen los % por defecto.' },
  { l: 'Id importación', req: 0, w: 14, lista: lst(I.IMPORTACIONES), a: 'NA = No aplica. Vacío = NA.' },
  { l: 'Valor neto', req: 1, w: 16, fmt: '#,##0.00', a: 'Valor antes de impuestos, en pesos. Mayor que cero.' },
  { l: 'Descuento', req: 0, w: 14, fmt: '#,##0.00', a: 'En pesos (no porcentaje). No puede superar el valor neto.' },
  { l: '% IVA', req: 0, w: 9, fmt: '0.###', lista: pcts(I.TIPOS_IVA), a: `${pcts(I.TIPOS_IVA).join(', ')}. Vacío = el del tercero.` },
  { l: '% Retefuente', req: 0, w: 13, fmt: '0.###', lista: pcts(I.TIPOS_RETEFUENTE), a: `${pcts(I.TIPOS_RETEFUENTE).join(', ')}. Vacío = el del tercero. Si el tercero es autorretenedor no se aplica.` },
  { l: '% Reteica', req: 0, w: 11, fmt: '0.###', lista: pcts(I.CAT_RETEICA), a: `${pcts(I.CAT_RETEICA).join(', ')}. Vacío = la categoría del tercero.` },
  { l: '% Reteiva', req: 0, w: 11, fmt: '0.###', lista: pcts(I.CAT_RETEIVA), a: `${pcts(I.CAT_RETEIVA).join(', ')} (sobre el IVA). Vacío = la categoría del tercero.` },
];

const wb = new ExcelJS.Workbook();
wb.creator = 'Clintos';
function hoja(nombre, cols) {
  const ws = wb.addWorksheet(nombre, { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = cols.map((c) => ({ header: c.l, width: c.w, style: { font: FONT, numFmt: c.fmt ?? '@' } }));
  const h = ws.getRow(1); h.height = 20;
  cols.forEach((c, i) => {
    const cell = h.getCell(i + 1);
    cell.font = { ...FONT, bold: true, color: { argb: c.req ? 'FFFFFFFF' : 'FF1F2937' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.req ? 'FF0065CD' : 'FFDBE8FE' } };
    cell.alignment = { vertical: 'middle' }; cell.numFmt = '@';
    cell.note = `${c.req ? 'Obligatorio. ' : 'Opcional. '}${c.a}`;
    const col = ws.getColumn(i + 1).letter;
    for (let r = 2; r <= 1000; r += 1) {
      const v = ws.getCell(`${col}${r}`);
      if (c.lista) v.dataValidation = { type: 'list', allowBlank: true, showErrorMessage: true, formulae: [`"${c.lista.join(',')}"`], errorTitle: c.l, error: c.a };
      else if (c.fecha) v.dataValidation = { type: 'date', operator: 'greaterThan', allowBlank: true, showErrorMessage: true, formulae: [new Date(Date.UTC(2000, 0, 1))], errorTitle: c.l, error: 'Escribe una fecha DD/MM/AAAA.' };
    }
  });
}
const unir = (cols, meta) => cols.map((c) => { const m = meta.find((x) => x.l === c.label); if (!m) throw new Error('sin meta: ' + c.label); return { ...m, l: c.label, req: c.req ? 1 : 0 }; });
const ENC = unir(M.COLUMNAS_ENCABEZADO, ENC_META);
const DET = unir(M.COLUMNAS_DETALLE, DET_META);
hoja('Encabezado', ENC);
hoja('Detalle', DET);

const ins = wb.addWorksheet('Instrucciones');
ins.columns = [{ width: 14 }, { width: 22 }, { width: 12 }, { width: 100 }];
const add = (vals, o = {}) => { const r = ins.addRow(vals); r.eachCell((c) => { c.font = { ...FONT, ...o.font }; c.alignment = { wrapText: true, vertical: 'top' }; if (o.fill) c.fill = o.fill; }); return r; };
add(['Plantilla de documentos por pagar'], { font: { bold: true, size: 12 } });
add([]);
[
  'Hoja "Encabezado": una fila por documento (datos del documento y del emisor).',
  'Hoja "Detalle": una fila por ítem. Cada ítem se une a su documento por Id tercero + N° documento, que deben coincidir con una fila de Encabezado.',
  'Encabezados en azul: obligatorios. En azul claro: opcionales. Pasa el mouse sobre cada encabezado para ver qué va en la columna.',
  'Los campos que el sistema completa solo (razón social, datos tributarios, tipo de cuenta y entidad, cuenta de egreso, naturaleza, estado) no van en la plantilla.',
  'Los documentos se crean como borrador, con los impuestos calculados por el sistema.',
  'Para importar: guarda el archivo como Excel (.xlsx) y en Catálogo de documentos → Importar selecciónalo. Verás una vista previa antes de confirmar; los documentos que ya existen o tienen errores se omiten.',
  'No cambies los nombres de las hojas ni de los encabezados. El orden de las columnas sí puede cambiar.',
].forEach((t, i) => { const r = add([`${i + 1}.`, t]); ins.mergeCells(`B${r.number}:D${r.number}`); });
const tabla = (titulo, cols) => {
  add([]);
  add([titulo], { font: { bold: true, size: 11 } });
  add(['Hoja', 'Columna', 'Obligatoria', 'Qué va'], { font: { bold: true, color: { argb: 'FFFFFFFF' } }, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0065CD' } } });
  cols.forEach((c) => add([titulo, c.l, c.req ? 'Sí' : 'No', c.a]));
};
tabla('Encabezado', ENC);
tabla('Detalle', DET);
await wb.xlsx.writeFile(OUT);
console.log('ok');
