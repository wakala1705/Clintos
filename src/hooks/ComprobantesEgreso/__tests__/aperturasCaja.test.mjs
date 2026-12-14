import test from 'node:test';
import assert from 'node:assert/strict';
import { APERTURAS_CAJA, fechaHoraApertura, filtrarAperturas, transaccionDeApertura } from '../aperturasCaja.js';

test('sin filtros devuelve todas, la más reciente primero', () => {
  const r = filtrarAperturas(APERTURAS_CAJA, {});
  assert.equal(r.length, APERTURAS_CAJA.length);
  assert.equal(r[0].apertura, '100011214');
});

test('filtra por fecha exacta y por caja/cajero sin distinguir mayúsculas', () => {
  assert.ok(filtrarAperturas(APERTURAS_CAJA, { fecha: '2025-02-08' }).every((a) => a.fecha === '2025-02-08'));
  assert.deepEqual(
    filtrarAperturas(APERTURAS_CAJA, { fecha: '2025-02-08', caja: 'cj03' }).map((a) => a.apertura),
    ['100011214', '100011213'],
  );
  assert.ok(filtrarAperturas(APERTURAS_CAJA, { cajero: 'cce' }).every((a) => a.cajero === 'CCE2'));
  assert.deepEqual(filtrarAperturas(APERTURAS_CAJA, { apertura: '11206' }).map((a) => a.apertura), ['100011206']);
  assert.equal(filtrarAperturas(APERTURAS_CAJA, { caja: 'CJ99' }).length, 0);
});

test('fecha y hora en formato DD.MES.AAAA - HH:mm', () => {
  assert.equal(fechaHoraApertura(APERTURAS_CAJA[0]), '08.FEB.2025 - 06:58');
});

test('la transacción es ACJ + consecutivo a 10 dígitos', () => {
  assert.deepEqual(transaccionDeApertura(APERTURAS_CAJA[0]), { prefijoTrans: 'ACJ', idTrans: '0100011214' });
});
