import test from 'node:test';
import assert from 'node:assert/strict';
import { reiniciarTercerosCreados, tercerosCreados } from '../tercerosStore.js';
import {
  DATOS_TRIBUTARIOS_DEFECTO, PLAZO_DEFECTO, TERCEROS_SELECTOR, buscarTercero, registrarTercerosNuevos, tercerosSelector,
} from '../nuevoDocumento.js';

test('un tercero creado en la sesión se encuentra con datos tributarios por defecto', () => {
  reiniciarTercerosCreados();
  assert.equal(buscarTercero('811009788'), null);
  assert.equal(registrarTercerosNuevos([{ id: ' 811009788 ', razonSocial: 'DISTRACOM S.A.  ' }]), 1);
  const t = buscarTercero('811009788');
  assert.equal(t.razonSocial, 'DISTRACOM S.A.');
  assert.equal(t.plazoDias, PLAZO_DEFECTO);
  assert.equal(t.retefuentePct, DATOS_TRIBUTARIOS_DEFECTO.retefuentePct);
  assert.equal(t.autorretenedor, DATOS_TRIBUTARIOS_DEFECTO.autorretenedor);
});

test('no duplica: ni uno ya creado, ni uno del catálogo, ni repetidos en la lista', () => {
  reiniciarTercerosCreados();
  const n = registrarTercerosNuevos([
    { id: '900123456', razonSocial: 'Ya está en el catálogo' },
    { id: '900219834', razonSocial: 'F2X S.A.S.' },
    { id: '900219834', razonSocial: 'F2X otra vez' },
  ]);
  assert.equal(n, 1);
  assert.equal(registrarTercerosNuevos([{ id: '900219834', razonSocial: 'F2X' }]), 0);
  assert.deepEqual(tercerosCreados(), [{ id: '900219834', razonSocial: 'F2X S.A.S.' }]);
  assert.equal(buscarTercero('900123456').razonSocial, 'DISTRIBUIDORA MEDICA DEL CARIBE S.A.S.');
});

test('el selector de terceros suma los creados al final', () => {
  reiniciarTercerosCreados();
  registrarTercerosNuevos([{ id: '800217250', razonSocial: 'COOPERATIVA LECHERA DE CORDOBA' }]);
  const lista = tercerosSelector();
  assert.equal(lista.length, TERCEROS_SELECTOR.length + 1);
  assert.deepEqual(lista.at(-1), { idTercero: '800217250', razonSocial: 'COOPERATIVA LECHERA DE CORDOBA', idCiudad: '', ciudad: '' });
});
