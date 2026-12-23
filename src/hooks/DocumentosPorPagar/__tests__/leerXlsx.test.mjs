import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DOCUMENTOS } from '../mockCatalogo.js';
import { leerXlsx } from '../leerXlsx.js';
import { zipSinComprimir } from './fixtures/zipMinimo.mjs';
import { COLUMNAS_DETALLE, COLUMNAS_ENCABEZADO, analizarImportacion } from '../importar.js';

const leer = (url) => readFileSync(new URL(url, import.meta.url));

test('la plantilla publicada tiene las hojas y columnas que espera el importador, sin datos', async () => {
  const hojas = await leerXlsx(leer('../../../../public/plantillas/plantilla-documentos-por-pagar.xlsx'));
  assert.deepEqual(hojas.map((h) => h.nombre), ['Encabezado', 'Detalle', 'Instrucciones']);
  assert.deepEqual(hojas[0].filas[0], COLUMNAS_ENCABEZADO.map((c) => c.label));
  assert.deepEqual(hojas[1].filas[0], COLUMNAS_DETALLE.map((c) => c.label));
  for (const h of hojas.slice(0, 2)) assert.ok(h.filas.slice(1).every((f) => f.every((c) => c === '')));
  assert.match(analizarImportacion(hojas, DOCUMENTOS).error, /no tiene facturas/);
});

test('lee una plantilla llena: textos compartidos, números y fechas como serie de Excel', async () => {
  const hojas = await leerXlsx(leer('./fixtures/importacion.xlsx'));
  const [enc, det] = hojas;
  assert.deepEqual(enc.filas[1].slice(0, 5), ['01', '01', 46357, '', 'Compra de insumos médicos']);
  assert.deepEqual(det.filas[1].slice(11, 16), [1000000, '', 19, 2.5, 0.966]);

  const r = analizarImportacion(hojas, DOCUMENTOS);
  assert.equal(r.error, null);
  assert.deepEqual(
    r.documentos.map((d) => [d.noDocumento, d.estado, d.items.length, d.fecha, d.vence, d.total]),
    [
      // 1.000.000 + 19% − 2,5% − 0,966%  y  480.000 + 19% − 20.000 − 2,5%
      ['FE-90001', 'nuevo', 2, '2026-12-01', '2026-12-31', 1155340 + 539200],
      ['CC-77', 'nuevo', 1, '2026-12-02', '2026-12-20', 320000],
    ],
  );
  assert.equal(r.documentos[1].items[0].codDiferido, 'DF-12');
});

test('rechaza un archivo que no es .xlsx', async () => {
  await assert.rejects(leerXlsx(new TextEncoder().encode('"Id tercero","Fecha"')), /no es un archivo \.xlsx válido/);
});

// Como lo exporta la DIAN (OpenXML SDK): todo con prefijo x:, rutas absolutas en los rels y BOM.
test('lee un libro con prefijo de namespace (x:sheet, x:row, x:c, x:si)', async () => {
  const NS = 'xmlns:x="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
  const bytes = zipSinComprimir({
    'xl/workbook.xml': `<?xml version="1.0"?><x:workbook xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ${NS}><x:sheets><x:sheet name="Rp_Doc_1" sheetId="1" r:id="rId2" /></x:sheets></x:workbook>`,
    'xl/_rels/workbook.xml.rels': '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Type="worksheet" Target="/xl/worksheets/sheet1.xml" Id="rId2" /></Relationships>',
    'xl/sharedStrings.xml': `<?xml version="1.0"?><x:sst ${NS}><x:si><x:t>NIT Emisor</x:t></x:si><x:si><x:t>Total</x:t></x:si><x:si><x:t>900219834</x:t></x:si></x:sst>`,
    'xl/worksheets/sheet1.xml': `\uFEFF<?xml version="1.0"?><x:worksheet ${NS}><x:cols><x:col min="1" max="1" width="9" /></x:cols><x:sheetData>`
      + '<x:row r="1"><x:c r="A1" t="s"><x:v>0</x:v></x:c><x:c r="B1" t="s"><x:v>1</x:v></x:c></x:row>'
      + '<x:row r="2"><x:c r="A2" t="s"><x:v>2</x:v></x:c><x:c r="B2"><x:v>148750.5</x:v></x:c></x:row>'
      + '</x:sheetData></x:worksheet>',
  });
  const hojas = await leerXlsx(bytes);
  assert.deepEqual(hojas, [{ nombre: 'Rp_Doc_1', filas: [['NIT Emisor', 'Total'], ['900219834', 148750.5]] }]);
});
