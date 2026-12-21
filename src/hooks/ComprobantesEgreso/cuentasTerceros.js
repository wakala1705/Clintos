// @ts-check
// Cuentas bancarias de los terceros (mock) — el destino de un pago por transferencia o
// consignación. Lógica pura (sin React ni Date), probada en __tests__/cuentasTerceros.test.mjs.
// No son las cuentas de la empresa (`CUENTAS` de nuevoComprobante.js, de donde sale el dinero):
// antes "Cuenta destino" ofrecía esas mismas, y se podía pagar de una cuenta a sí misma.
// Con backend, este archivo se reemplaza por la consulta de cuentas del tercero.

/**
 * @typedef {object} CuentaTercero
 * @property {string} id          id interno de la cuenta (lo que guarda el comprobante en cntDestino)
 * @property {string} banco
 * @property {'Ahorros' | 'Corriente'} tipo
 * @property {string} numero
 * @property {boolean} principal  la que se propone por defecto
 */

/** @type {Record<string, CuentaTercero[]>} idTercero → cuentas */
export const CUENTAS_TERCEROS = {
  // ARROYO BAQUERO DANYS LUCIA (persona natural)
  1067947228: [
    { id: 'CT-0101', banco: 'Bancolombia', tipo: 'Ahorros', numero: '03012458796', principal: true },
  ],
  // DISTRIBUIDORA MEDICA DEL CARIBE S.A.S.
  900123456: [
    { id: 'CT-0201', banco: 'Banco de Bogotá', tipo: 'Corriente', numero: '450123987', principal: true },
    { id: 'CT-0202', banco: 'Davivienda', tipo: 'Ahorros', numero: '008800451236', principal: false },
  ],
  // ASEO TOTAL DEL NORTE LTDA
  890204567: [
    { id: 'CT-0301', banco: 'BBVA', tipo: 'Corriente', numero: '0013009876543', principal: true },
  ],
  // ELECTRICARIBE S.A. E.S.P. (recaudo de servicios públicos)
  800199436: [
    { id: 'CT-0401', banco: 'Banco de Occidente', tipo: 'Corriente', numero: '820045671', principal: true },
    { id: 'CT-0402', banco: 'Bancolombia', tipo: 'Corriente', numero: '18700012345', principal: false },
  ],
  // LABORATORIOS ANDINOS S.A.S.
  901234567: [
    { id: 'CT-0501', banco: 'Banco Popular', tipo: 'Corriente', numero: '110450987', principal: true },
  ],
  // PAPELERIA Y SUMINISTROS EL SOL (830045678): sin cuentas registradas, a propósito, para
  // ver el caso "el tercero no tiene cuentas" en la demo.
  // VIGILANCIA Y SEGURIDAD ATLAS LTDA
  900765432: [
    { id: 'CT-0701', banco: 'Davivienda', tipo: 'Corriente', numero: '476900123458', principal: true },
  ],
  // GASES INDUSTRIALES DE COLOMBIA S.A.
  860005114: [
    { id: 'CT-0801', banco: 'Itaú', tipo: 'Corriente', numero: '209876543', principal: true },
  ],
  // SOFTWARE Y SOPORTE CLINICO S.A.S.
  901998877: [
    { id: 'CT-0901', banco: 'Bancolombia', tipo: 'Ahorros', numero: '52600098712', principal: false },
    { id: 'CT-0902', banco: 'Banco AV Villas', tipo: 'Corriente', numero: '065012398', principal: true },
  ],
  // MANTENIMIENTO BIOMEDICO INTEGRAL S.A.S.
  900334455: [
    { id: 'CT-1001', banco: 'Banco Caja Social', tipo: 'Ahorros', numero: '24500987123', principal: true },
  ],
};

/**
 * Cuentas del tercero, la principal primero.
 * @param {string} idTercero
 * @returns {CuentaTercero[]}
 */
export function cuentasDeTercero(idTercero) {
  const lista = CUENTAS_TERCEROS[String(idTercero ?? '').trim()] ?? [];
  return [...lista].sort((a, b) => Number(b.principal) - Number(a.principal));
}

/**
 * Cuenta `idCuenta` del tercero, o null si no es suya.
 * @param {string} idTercero
 * @param {string} idCuenta
 */
export function cuentaDeTercero(idTercero, idCuenta) {
  return cuentasDeTercero(idTercero).find((c) => c.id === idCuenta) ?? null;
}

/**
 * Id de la cuenta que se propone por defecto ('' si el tercero no tiene).
 * @param {string} idTercero
 */
export const cuentaPrincipal = (idTercero) => cuentasDeTercero(idTercero)[0]?.id ?? '';

/**
 * "Bancolombia · Ahorros · 03012458796"
 * @param {CuentaTercero} c
 */
export const etiquetaCuentaTercero = (c) => `${c.banco} · ${c.tipo} · ${c.numero}`;
