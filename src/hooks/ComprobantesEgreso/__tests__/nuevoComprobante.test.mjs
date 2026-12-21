import test from 'node:test';
import assert from 'node:assert/strict';
import { COMPROBANTES } from '../mockComprobantes.js';
import { calcularTotales } from '../totales.js';
import {
  aplicarPostfechado, aplicarTercero, aplicarTipoOperacion, tipoOperacionDe, aplicarTerceroContable, construirComprobante, igualarTerceroContable, terceroContableDistinto,
  datosCuenta, formularioDesdeComprobante, formularioInicial, siguienteNumero, validarFormulario,
} from '../nuevoComprobante.js';

const valido = () => ({
  ...formularioInicial('2026-12-02', '09:02'),
  cCosto: '01', ctaDesembolso: '4800024051', concepto: 'Pago honorarios', idTercero: '900123456',
  dependencia: 'Tesorería', tipoOperacion: 'Efectivo',
});

test('el formulario inicial exige lo básico', () => {
  const e = validarFormulario(formularioInicial('2026-12-02', '09:02'));
  assert.deepEqual(Object.keys(e).sort(), ['concepto', 'cCosto', 'ctaDesembolso', 'dependencia', 'idTercero', 'tipoOperacion'].sort());
});

test('un formulario completo es válido', () => {
  assert.deepEqual(validarFormulario(valido()), {});
});

test('tercero inexistente y tercero contable inexistente son error', () => {
  assert.ok(validarFormulario({ ...valido(), idTercero: '1' }).idTercero);
  assert.ok(validarFormulario({ ...valido(), idTerceroContable: '1' }).idTerceroContable);
});

test('aplicarTercero trae la razón social e iguala el tercero contable', () => {
  const f = aplicarTercero(formularioInicial('2026-12-02'), '900123456');
  assert.equal(f.razonSocial, 'DISTRIBUIDORA MEDICA DEL CARIBE S.A.S.');
  assert.equal(f.idTerceroContable, '900123456');
  assert.equal(f.razonSocialContable, f.razonSocial);
});

test('si el contable se cambió a mano, aplicarTercero no lo pisa', () => {
  const f0 = aplicarTerceroContable(aplicarTercero(formularioInicial('2026-12-02'), '900123456'), '800199436');
  const f1 = aplicarTercero(f0, '890204567');
  assert.equal(f1.idTerceroContable, '800199436');
});

test('tercero contable: distinto solo si se cambió; igualarlo vuelve al tercero', () => {
  const f0 = aplicarTercero(formularioInicial('2026-12-02'), '900123456');
  assert.equal(terceroContableDistinto(f0), false);
  const f1 = aplicarTerceroContable(f0, '800199436');
  assert.equal(terceroContableDistinto(f1), true);
  const f2 = igualarTerceroContable(f1);
  assert.equal(terceroContableDistinto(f2), false);
  assert.equal(f2.razonSocialContable, f2.razonSocial);
  assert.equal(aplicarTercero(f2, '800199436').idTerceroContable, '800199436');
});

test('tercero contable inexistente: error solo si es distinto del tercero', () => {
  assert.ok(validarFormulario({ ...valido(), idTerceroContable: '123' }).idTerceroContable);
  const igual = { ...valido(), idTercero: '123', idTerceroContable: '123' };
  assert.equal(validarFormulario(igual).idTerceroContable, undefined);
  assert.ok(validarFormulario(igual).idTercero);
});

test('número de cheque: opcional (vacío = sin cheque), y si viene, solo dígitos', () => {
  assert.ok(validarFormulario({ ...valido(), noCheque: '12a' }).noCheque);
  assert.equal(validarFormulario({ ...valido(), noCheque: '' }).noCheque, undefined);
  assert.equal(formularioInicial('2026-12-02').noCheque, '');
  assert.equal(formularioDesdeComprobante({ noCheque: 0 }, '2026-12-02').noCheque, '');
  assert.equal(formularioDesdeComprobante({ noCheque: 118201 }, '2026-12-02').noCheque, '118201');
});

test('cheque postfechado exige fecha de pago no anterior a la fecha', () => {
  const f = aplicarPostfechado(valido(), true);
  assert.ok(validarFormulario(f).fechaPago);
  assert.ok(validarFormulario({ ...f, fechaPago: '2026-12-01' }).fechaPago);
  assert.equal(validarFormulario({ ...f, fechaPago: '2026-12-15' }).fechaPago, undefined);
  assert.equal(aplicarPostfechado({ ...f, fechaPago: '2026-12-15' }, false).fechaPago, '');
});

test('datosCuenta devuelve tipo de cuenta y de entidad', () => {
  assert.equal(datosCuenta('4800024051').tipoCuenta, 'CR');
  assert.equal(datosCuenta('x').tipoEntidad, '');
});

test('siguienteNumero sigue el consecutivo de los existentes', () => {
  assert.equal(siguienteNumero(COMPROBANTES), 'C0100086135');
  assert.equal(siguienteNumero([]), 'C0000000001');
});

test('construirComprobante nace activo, sin detalle y con total cero', () => {
  const c = construirComprobante(aplicarTercero(valido(), '900123456'), 'C0100086135');
  assert.equal(c.estado, 'activo');
  assert.equal(c.noCheque, 0);
  assert.equal(c.fechaPago, '2026-12-02');
  assert.equal(calcularTotales(c).egreso, 0);
});

test('cheque: el número es obligatorio; al cambiar a otro tipo se limpian número y postfechado', () => {
  const f = aplicarTipoOperacion(valido(), 'Cheque');
  assert.ok(validarFormulario(f).noCheque);
  const conCheque = aplicarPostfechado({ ...f, noCheque: '118300', fechaPago: '2026-12-20' }, true);
  assert.equal(validarFormulario({ ...conCheque, fechaPago: '2026-12-20' }).noCheque, undefined);
  const t = aplicarTipoOperacion({ ...conCheque, fechaPago: '2026-12-20' }, 'Efectivo');
  assert.equal(t.noCheque, '');
  assert.equal(t.chequePostfechado, false);
  assert.equal(t.fechaPago, '');
});

test('transferencia: propone la cuenta principal del tercero y marca pago electrónico', () => {
  const f = aplicarTipoOperacion(valido(), 'Transferencia');
  assert.equal(f.cntDestino, 'CT-0201');
  assert.equal(f.pagoElectronico, 'Sí');
  assert.deepEqual(validarFormulario(f), {});
  assert.equal(aplicarTipoOperacion(f, 'Cheque').pagoElectronico, 'No');
  assert.equal(aplicarTipoOperacion(f, 'Efectivo').cntDestino, '');
});

test('cuenta destino: debe ser del tercero, y un tercero sin cuentas no admite transferencia', () => {
  const f = aplicarTipoOperacion(valido(), 'Consignación');
  assert.ok(validarFormulario({ ...f, cntDestino: 'CT-0101' }).cntDestino);
  assert.ok(validarFormulario({ ...f, cntDestino: '' }).cntDestino);
  const sinCuentas = aplicarTercero(f, '830045678');
  assert.equal(sinCuentas.cntDestino, '');
  assert.match(validarFormulario(sinCuentas).cntDestino, /no tiene cuentas/);
});

test('cambiar de tercero cambia la cuenta destino a la principal del nuevo', () => {
  const f = aplicarTercero(aplicarTipoOperacion(valido(), 'Transferencia'), '901998877');
  assert.equal(f.cntDestino, 'CT-0902');
});

test('efectivo: al dejarlo se limpia la apertura de caja', () => {
  const f = { ...valido(), prefijoTrans: 'ACJ', idTrans: '0100011214' };
  const t = aplicarTipoOperacion(f, 'Cheque');
  assert.equal(t.prefijoTrans, '');
  assert.equal(t.idTrans, '');
});

test('tipoOperacionDe deduce el tipo de los comprobantes que no lo guardaban', () => {
  assert.equal(tipoOperacionDe({ tipoOperacion: 'Consignación', noCheque: 5 }), 'Consignación');
  assert.equal(tipoOperacionDe({ noCheque: 118201 }), 'Cheque');
  assert.equal(tipoOperacionDe({ noCheque: 0, pagoElectronico: true }), 'Transferencia');
  assert.equal(tipoOperacionDe({ noCheque: 0, apertura: '0100001158' }), 'Efectivo');
  assert.equal(tipoOperacionDe({ noCheque: 0 }), '');
});

test('la dependencia ya no arranca en "Citas"', () => {
  assert.equal(formularioInicial('2026-12-02').dependencia, '');
});
