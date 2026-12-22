import test from 'node:test';
import assert from 'node:assert/strict';
import { crearDocumentos } from '../mockCatalogo.js';
import { estaVencido } from '../filtros.js';
import { diasEntre } from '../formato.js';

test('las facturas de ejemplo se arman relativas a hoy, con vencidas y por vencer', () => {
  for (const hoy of ['2026-12-22', '2027-03-01', '2030-07-15']) {
    const docs = crearDocumentos(hoy);
    assert.ok(docs.some((d) => estaVencido(d, hoy)), `${hoy}: hay vencidas`);
    assert.ok(docs.some((d) => d.vence === hoy), `${hoy}: una vence hoy`);
    assert.ok(docs.some((d) => diasEntre(hoy, d.vence) > 0 && d.estado === 'contabilizado'), `${hoy}: contabilizadas por vencer`);
    assert.ok(docs.some((d) => d.fecha === hoy), `${hoy}: una del día`);
    assert.ok(docs.some((d) => d.fecha.slice(0, 4) !== hoy.slice(0, 4)), `${hoy}: una de otro año`);
    for (const d of docs) {
      assert.ok(d.vence >= d.fecha, `${d.numero}: vence no es anterior a la fecha`);
      for (const c of d.comprobantes) assert.ok(c.fecha >= d.fecha && c.fecha <= hoy, `${d.numero}: pago entre la fecha y hoy`);
    }
  }
});

test('cada factura de ejemplo vence con el plazo de crédito de su tercero', async () => {
  const { buscarTercero } = await import('../nuevoDocumento.js');
  for (const d of crearDocumentos('2026-12-22')) {
    assert.equal(diasEntre(d.fecha, d.vence), buscarTercero(d.idTercero).plazoDias, d.numero);
  }
});
