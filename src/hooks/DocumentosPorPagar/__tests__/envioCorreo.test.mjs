import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONTACTOS_INTERNOS, esCorreoValido, separarCorreos, destinatariosDe, asuntoPropuesto,
  nombreAdjunto, validarEnvio, mensajeEnviado, enviarFacturasPorCorreo,
} from '../envioCorreo.js';

const tesoreria = CONTACTOS_INTERNOS.find((c) => c.id === 'tesoreria').correo;

test('esCorreoValido acepta correos normales y rechaza los mal formados', () => {
  assert.equal(esCorreoValido('ana.perez@empresa.co'), true);
  assert.equal(esCorreoValido('  ana@empresa.com  '), true);
  for (const malo of ['', 'ana', 'ana@', '@empresa.co', 'ana@empresa', 'ana @empresa.co', 'a@b.c']) {
    assert.equal(esCorreoValido(malo), false, malo);
  }
});

test('separarCorreos parte por coma, punto y coma y espacios', () => {
  assert.deepEqual(separarCorreos('a@x.co, b@x.co;c@x.co  d@x.co'), ['a@x.co', 'b@x.co', 'c@x.co', 'd@x.co']);
  assert.deepEqual(separarCorreos('  '), []);
});

test('destinatariosDe une internos y otros sin repetir', () => {
  assert.deepEqual(
    destinatariosDe(['tesoreria'], ['ana@x.co', tesoreria.toUpperCase(), 'ANA@x.co']),
    [tesoreria, 'ana@x.co'],
  );
  assert.deepEqual(destinatariosDe([], []), []);
});

test('asuntoPropuesto y nombreAdjunto: una o varias facturas', () => {
  assert.equal(asuntoPropuesto([{ numero: 'FPP-1', razonSocial: 'PROVEEDOR X' }]), 'Factura FPP-1 · PROVEEDOR X');
  assert.equal(asuntoPropuesto([{ numero: 'FPP-1' }]), 'Factura FPP-1');
  assert.equal(asuntoPropuesto([{ numero: '1' }, { numero: '2' }, { numero: '3' }]), '3 facturas por pagar');
  assert.equal(nombreAdjunto([{ numero: 'FPP-1' }]), 'Factura FPP-1.pdf');
  assert.equal(nombreAdjunto([{ numero: '1' }, { numero: '2' }]), 'Facturas por pagar (2).pdf');
});

test('validarEnvio pide destinatario, correos válidos y asunto', () => {
  assert.deepEqual(validarEnvio({ internosIds: ['auditoria'], otros: [], asunto: 'Hola' }), {});
  assert.deepEqual(validarEnvio({ internosIds: [], otros: ['ana@x.co'], asunto: 'Hola' }), {});
  // Lo que quedó escrito sin confirmar con Enter también cuenta.
  assert.deepEqual(validarEnvio({ internosIds: [], otros: [], pendiente: 'ana@x.co', asunto: 'Hola' }), {});
  const e = validarEnvio({ internosIds: [], otros: [], asunto: '  ' });
  assert.equal(e.destinatarios, 'Elige al menos un destinatario.');
  assert.equal(e.asunto, 'Escribe el asunto.');
  assert.match(validarEnvio({ internosIds: ['tesoreria'], otros: ['ana'], asunto: 'x' }).otros, /"ana" no es un correo válido/);
  assert.match(validarEnvio({ internosIds: ['tesoreria'], otros: ['a', 'b'], asunto: 'x' }).otros, /no son válidos: a, b/);
});

test('mensajeEnviado: una factura a un destinatario, varias a varios', () => {
  assert.equal(mensajeEnviado([{ numero: 'FPP-1' }], ['a@x.co']), 'Factura FPP-1 enviada a a@x.co.');
  assert.equal(mensajeEnviado([{ numero: '1' }, { numero: '2' }], ['a@x.co', 'b@x.co']), '2 facturas enviadas a 2 destinatarios.');
});

test('enviarFacturasPorCorreo resuelve con los destinatarios y rechaza si falta algo', async () => {
  const r = await enviarFacturasPorCorreo({ documentos: [{ numero: '1' }], destinatarios: ['a@x.co'], asunto: 'x' }, 0);
  assert.deepEqual(r, { destinatarios: ['a@x.co'] });
  await assert.rejects(enviarFacturasPorCorreo({ documentos: [], destinatarios: ['a@x.co'], asunto: 'x' }, 0));
  await assert.rejects(enviarFacturasPorCorreo({ documentos: [{ numero: '1' }], destinatarios: [], asunto: 'x' }, 0));
});
