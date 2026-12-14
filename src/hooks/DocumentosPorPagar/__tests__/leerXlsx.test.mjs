import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DOCUMENTOS } from '../mockCatalogo.js';
import { leerXlsx } from '../leerXlsx.js';
import { COLUMNAS_DETALLE, COLUMNAS_ENCABEZADO, analizarImportacion } from '../importar.js';

const leer = (url) => readFileSync(new URL(url, import.meta.url));

test('la plantilla publicada tiene las hojas y columnas que espera el importador, sin datos', async () => {
  const hojas = await leerXlsx(leer('../../../../public/plantillas/plantilla-documentos-por-pagar.xlsx'));
  assert.deepEqual(hojas.map((h) => h.nombre), ['Encabezado', 'Detalle', 'Instrucciones']);
  assert.deepEqual(hojas[0].filas[0], COLUMNAS_ENCABEZADO.map((c) => c.label));
  assert.deepEqual(hojas[1].filas[0], COLUMNAS_DETALLE.map((c) => c.label));
  for (const h of hojas.slice(0, 2)) assert.ok(h.filas.slice(1).every((f) => f.every((c) => c === '')));
  assert.match(analizarImportacion(hojas, DOCUMENTOS).error, /no tiene documentos/);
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
