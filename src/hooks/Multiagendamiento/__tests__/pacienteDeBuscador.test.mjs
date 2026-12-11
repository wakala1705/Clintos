import test from 'node:test';
import assert from 'node:assert/strict';
import { pacienteDeBuscador } from '../pacienteDeBuscador.js';

test('traduce el registro del buscador al paciente del multiagendamiento', () => {
  const p = pacienteDeBuscador({
    nombre: 'Ana Pérez', documento: '1.020.304', sexo: 'Femenino', edad: 34, ciudad: 'Cali',
    telefono: '300 111 2233', eps: 'Sura', estado: 'activo',
  });
  assert.deepEqual(p, {
    id: 'doc-1020304', tipoDoc: 'CC', documento: '1.020.304', nombre: 'Ana Pérez', sexo: 'Femenino',
    edad: 34, aseguradora: 'Sura', ciudad: 'Cali', celular: '300 111 2233', estado: 'activo',
  });
});

test('un paciente recién registrado (teléfono "—") queda sin celular', () => {
  assert.equal(pacienteDeBuscador({ documento: '5', telefono: '—' }).celular, '');
});
