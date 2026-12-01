import test from 'node:test';
import assert from 'node:assert/strict';
import { hayCambios, validarDatosPropietario } from '../datosPropietario.js';

const base = {
  direccion: 'CR 6 # 72-34', telefonos: '604786233', idSgsss: '230010094901', ubicaLogo: '', idTercero: '',
};

test('validar: datos correctos no dan errores', () => {
  assert.deepEqual(validarDatosPropietario(base), {});
});

test('validar: dirección, teléfonos e id SGSSS son obligatorios', () => {
  const e = validarDatosPropietario({ ...base, direccion: ' ', telefonos: '', idSgsss: '' });
  assert.deepEqual(Object.keys(e).sort(), ['direccion', 'idSgsss', 'telefonos']);
});

test('validar: formato de teléfonos e id SGSSS', () => {
  const e = validarDatosPropietario({ ...base, telefonos: 'abc1234', idSgsss: '23-001' });
  assert.ok(e.telefonos);
  assert.ok(e.idSgsss);
  assert.deepEqual(validarDatosPropietario({ ...base, telefonos: '+57 (604) 786-233' }), {});
});

test('hayCambios: ignora espacios y detecta diferencias', () => {
  assert.equal(hayCambios(base, { ...base, direccion: ' CR 6 # 72-34 ' }), false);
  assert.equal(hayCambios(base, { ...base, idTercero: '9' }), true);
});
