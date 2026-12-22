import test from 'node:test';
import assert from 'node:assert/strict';
import { DOCUMENTOS } from '../mockCatalogo.js';
import {
  PLAZO_DEFECTO, aplicarTercero, buscarTercero, cambiarFechaDoc, cambiarVence, construirDocumento, datosCuenta,
  documentoDuplicado, formularioDesdeDocumento, formularioInicial, plazoDelTercero, siguienteNumero, usarVenceSugerido,
  validarFormulario, venceSugerido,
} from '../nuevoDocumento.js';

const HOY = '2026-12-02';
const valido = () => {
  const f = aplicarTercero(formularioInicial(HOY), '1067947228');
  return {
    ...f, cCosto: '41', concepto: 'Diversos Administrativos', cuenta: '900049238PLUSCO',
    tipoDoc: 'Factura', noDocumento: '1253', vence: '2026-12-30',
  };
};

test('el formulario inicial toma hoy como fecha y fecha del documento', () => {
  const f = formularioInicial(HOY);
  assert.equal(f.fecha, HOY);
  assert.equal(f.fechaDoc, HOY);
  assert.equal(f.idSede, '01');
});

test('un formulario vacío reporta todos los obligatorios', () => {
  const e = validarFormulario(formularioInicial(HOY));
  for (const k of ['cCosto', 'concepto', 'cuenta', 'idTercero', 'tipoDoc', 'noDocumento', 'vence']) {
    assert.ok(e[k], k);
  }
  assert.equal(e.fecha, undefined);
});

test('un formulario completo es válido', () => {
  assert.deepEqual(validarFormulario(valido()), {});
});

test('el tercero debe existir', () => {
  const e = validarFormulario(aplicarTercero(valido(), '000'));
  assert.match(e.idTercero, /No existe/);
});

test('digitar un tercero trae su razón social y datos tributarios', () => {
  const f = aplicarTercero(formularioInicial(HOY), '900123456');
  assert.equal(f.razonSocial, 'DISTRIBUIDORA MEDICA DEL CARIBE S.A.S.');
  assert.equal(f.contribuyente, 'GC');
  assert.equal(f.autorretenedor, 'No');
});

test('un tercero desconocido limpia los datos que había traído', () => {
  const f = aplicarTercero(aplicarTercero(formularioInicial(HOY), '900123456'), '1');
  assert.equal(f.razonSocial, '');
  assert.equal(f.contribuyente, '');
});

test('el tercero Rtn. es siempre el mismo Id. tercero', () => {
  let f = aplicarTercero(formularioInicial(HOY), '900123456');
  assert.equal(f.idTerceroRtn, '900123456');
  assert.equal(f.razonSocialRtn, 'DISTRIBUIDORA MEDICA DEL CARIBE S.A.S.');
  f = aplicarTercero(f, '800199436');
  assert.equal(f.idTerceroRtn, '800199436');
  assert.equal(f.razonSocialRtn, 'ELECTRICARIBE S.A. E.S.P.');
});

test('al editar un documento con Rtn. distinto, se guarda igual al Id. tercero', async () => {
  const { formularioDesdeDocumento } = await import('../nuevoDocumento.js');
  const doc = {
    ...construirDocumento(aplicarTercero(formularioInicial(HOY), '900123456'), '0000000001'),
    idTerceroRtn: '800199436', razonSocialRtn: 'ELECTRICARIBE S.A. E.S.P.',
  };
  const f = formularioDesdeDocumento(doc, HOY);
  assert.equal(f.idTerceroRtn, '900123456');
  const d = construirDocumento(aplicarTercero(f, '890204567'), doc.numero);
  assert.equal(d.idTerceroRtn, '890204567');
  assert.equal(d.razonSocialRtn, d.razonSocial);
});

test('la fecha de vencimiento no puede ser anterior a la del documento', () => {
  const e = validarFormulario({ ...valido(), fechaDoc: '2026-12-10', vence: '2026-12-01' });
  assert.ok(e.vence);
});

test('el % retecree debe estar entre 0 y 100', () => {
  assert.ok(validarFormulario({ ...valido(), retecree: '150' }).retecree);
  assert.ok(validarFormulario({ ...valido(), retecree: 'abc' }).retecree);
  assert.equal(validarFormulario({ ...valido(), retecree: '0,5' }).retecree, undefined);
});

test('la cuenta define tipo de cuenta y de entidad', () => {
  assert.deepEqual(datosCuenta('900049238PLUSCO'), { tipoCuenta: 'CJG', tipoEntidad: 'CJA' });
  assert.deepEqual(datosCuenta(''), { tipoCuenta: '', tipoEntidad: '' });
});

test('el siguiente número continúa el consecutivo más alto', () => {
  const max = Math.max(...DOCUMENTOS.map((d) => Number(d.numero)));
  assert.equal(siguienteNumero(DOCUMENTOS), String(max + 1).padStart(10, '0'));
  assert.equal(siguienteNumero([]), '0000000001');
});

test('construye un borrador sin ítems con los datos del formulario', () => {
  const d = construirDocumento(valido(), '0100075999');
  assert.equal(d.estado, 'borrador');
  assert.deepEqual(d.items, []);
  assert.equal(d.numero, '0100075999');
  assert.equal(d.idTercero, '1067947228');
  assert.equal(d.noDocumento, '1253');
  assert.ok(buscarTercero(d.idTercero));
});

test('editar: el formulario sale del documento y al guardar conserva número, estado e ítems', async () => {
  const { formularioDesdeDocumento, actualizarDocumento } = await import('../nuevoDocumento.js');
  const original = { ...construirDocumento(valido(), '0100075999'), items: [{ item: 1 }] };
  const f = formularioDesdeDocumento(original, HOY);
  assert.equal(f.noDocumento, '1253');
  assert.equal(f.idTercero, '1067947228');
  assert.deepEqual(validarFormulario(f), {});
  const nuevo = actualizarDocumento(original, { ...f, noDocumento: '9999' });
  assert.equal(nuevo.noDocumento, '9999');
  assert.equal(nuevo.numero, '0100075999');
  assert.equal(nuevo.estado, 'borrador');
  assert.deepEqual(nuevo.items, [{ item: 1 }]);
});

test('anticipos: se conservan con el mismo tercero y se limpian al cambiarlo', () => {
  const f = { ...valido(), anticipos: [{ numero: '0100000412', valor: 1000 }] };
  assert.deepEqual(aplicarTercero(f, ' 1067947228 ').anticipos, f.anticipos);
  assert.deepEqual(aplicarTercero(f, '900123456').anticipos, []);
});

test('anticipos: el documento los guarda y el formulario de edición los recupera', async () => {
  const { formularioDesdeDocumento } = await import('../nuevoDocumento.js');
  const anticipos = [{ numero: '0100000412', valor: 4500000 }];
  const doc = construirDocumento({ ...valido(), anticipos }, '0100075999');
  assert.deepEqual(doc.anticipos, anticipos);
  assert.deepEqual(formularioDesdeDocumento(doc, HOY).anticipos, anticipos);
  assert.deepEqual(formularioDesdeDocumento({ ...doc, anticipos: undefined }, HOY).anticipos, []);
});

test('selector de terceros: incluye proveedores (con anticipos) y aseguradoras, sin repetidos', async () => {
  const { TERCEROS_SELECTOR } = await import('../nuevoDocumento.js');
  const ids = TERCEROS_SELECTOR.map((t) => t.idTercero);
  for (const id of ['900123456', '900334455', '901234567']) assert.ok(ids.includes(id), id);
  assert.equal(new Set(ids).size, ids.length);
  // Todo id elegido en la lupa trae sus datos al formulario.
  for (const id of ids) assert.ok(buscarTercero(id), id);
});

test('documentoDuplicado encuentra el mismo tercero y N° de documento, sin distinguir mayúsculas ni espacios', () => {
  const docs = [{ numero: '0000000001', idTercero: '1067947228', noDocumento: 'FE-1253' }];
  const f = { idTercero: ' 1067947228 ', noDocumento: 'fe-1253 ' };
  assert.equal(documentoDuplicado(f, docs), '0000000001');
  assert.equal(documentoDuplicado({ ...f, noDocumento: 'FE-1254' }, docs), null);
  assert.equal(documentoDuplicado({ ...f, idTercero: '900' }, docs), null);
});

test('documentoDuplicado no choca con el documento que se edita ni con campos vacíos', () => {
  const docs = [{ numero: '0000000001', idTercero: '1067947228', noDocumento: '1253' }];
  assert.equal(documentoDuplicado({ idTercero: '1067947228', noDocumento: '1253' }, docs, '0000000001'), null);
  assert.equal(documentoDuplicado({ idTercero: '1067947228', noDocumento: '' }, docs), null);
});

test('vencimiento sugerido: fecha del documento + plazo de crédito del tercero', () => {
  const f = aplicarTercero(formularioInicial(HOY), '900123456');
  assert.equal(plazoDelTercero(f), PLAZO_DEFECTO);
  assert.equal(f.vence, '2027-01-01');
  assert.equal(venceSugerido(f), '2027-01-01');
  // De contado: vence el mismo día del documento.
  const contado = aplicarTercero(formularioInicial(HOY), '1067947228');
  assert.equal(plazoDelTercero(contado), 0);
  assert.equal(contado.vence, HOY);
  // Sin tercero conocido no hay sugerido.
  assert.equal(venceSugerido(formularioInicial(HOY)), '');
  assert.equal(plazoDelTercero(aplicarTercero(formularioInicial(HOY), '123')), null);
});

test('el vencimiento sigue a la fecha del documento y al tercero hasta que el usuario lo elige', () => {
  let f = aplicarTercero(formularioInicial(HOY), '890204567');
  assert.equal(f.vence, '2026-12-17');
  f = cambiarFechaDoc(f, '2026-12-10');
  assert.equal(f.vence, '2026-12-25');
  f = cambiarVence(f, '2026-12-31');
  assert.equal(f.venceManual, true);
  f = cambiarFechaDoc(f, '2026-12-12');
  f = aplicarTercero(f, '900123456');
  assert.equal(f.vence, '2026-12-31', 'una fecha elegida no se pisa');
  f = usarVenceSugerido(f);
  assert.equal(f.vence, '2027-01-11');
  assert.equal(f.venceManual, false);
  // Elegir justo la sugerida vuelve a seguirla.
  f = cambiarVence(cambiarVence(f, '2027-01-20'), '2027-01-11');
  assert.equal(f.venceManual, false);
});

test('al editar se respeta el vencimiento guardado', () => {
  const d = DOCUMENTOS.find((x) => x.estado === 'borrador');
  const f = formularioDesdeDocumento({ ...d, vence: '2030-01-01' }, HOY);
  assert.equal(f.vence, '2030-01-01');
  assert.equal(cambiarFechaDoc(f, HOY).vence, '2030-01-01');
});
