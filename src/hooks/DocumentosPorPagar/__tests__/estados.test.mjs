import test from 'node:test';
import assert from 'node:assert/strict';
import {
  anularDocumento, motivoNoAnulable, puedeAnular, puedeEliminar, tienePagos,
} from '../estados.js';

const base = { estado: 'contabilizado', comprobantes: [], cajaMenor: [], items: [{ item: 1 }] };

test('solo un borrador se elimina', () => {
  assert.equal(puedeEliminar({ estado: 'borrador' }), true);
  assert.equal(puedeEliminar({ estado: 'contabilizado' }), false);
  assert.equal(puedeEliminar({ estado: 'anulado' }), false);
});

test('una contabilizada sin pagos se anula', () => {
  assert.equal(puedeAnular(base), true);
  assert.equal(motivoNoAnulable(base), undefined);
});

test('no se anula con pagos, en borrador ni ya anulada', () => {
  assert.equal(tienePagos({ comprobantes: [{}] }), true);
  assert.equal(tienePagos({ cajaMenor: [{}] }), true);
  assert.equal(tienePagos({}), false);
  assert.match(motivoNoAnulable({ ...base, comprobantes: [{ numero: 'CE-1' }] }), /pagos/);
  assert.match(motivoNoAnulable({ ...base, cajaMenor: [{ numero: 'ECM-1' }] }), /pagos/);
  assert.match(motivoNoAnulable({ ...base, estado: 'borrador' }), /borrador se elimina/);
  assert.match(motivoNoAnulable({ ...base, estado: 'anulado' }), /ya está anulada/);
});

test('anular guarda motivo y fecha sin tocar los ítems', () => {
  const r = anularDocumento(base, '  Factura duplicada del proveedor ', '2026-12-21');
  assert.equal(r.estado, 'anulado');
  assert.deepEqual(r.anulacion, { motivo: 'Factura duplicada del proveedor', fecha: '2026-12-21' });
  assert.equal(r.items, base.items);
  assert.equal(base.estado, 'contabilizado');
});

test('anular exige motivo y una factura anulable', () => {
  assert.throws(() => anularDocumento(base, '   ', '2026-12-21'), /motivo/);
  assert.throws(() => anularDocumento({ ...base, comprobantes: [{}] }, 'x', '2026-12-21'), /pagos/);
});
