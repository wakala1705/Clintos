// Liquidaciones de ejemplo que se pueden pagar con un comprobante de egreso (sin backend). Tienen la
// misma forma que una factura de Documentos por pagar (ítems, tercero, vencimiento), así el catálogo,
// el saldo y el formulario son los mismos; `clase: 'LQ'` las distingue. Con backend, reemplazar este archivo.
import { hoyISO, sumarDias } from '../DocumentosPorPagar/formato.js';

const T = {
  arroyo: ['1067947228', 'ARROYO BAQUERO DANYS LUCIA'],
  distri: ['900123456', 'DISTRIBUIDORA MEDICA DEL CARIBE S.A.S.'],
  aseo: ['890204567', 'ASEO TOTAL DEL NORTE LTDA'],
  energia: ['800199436', 'ELECTRICARIBE S.A. E.S.P.'],
  lab: ['901234567', 'LABORATORIOS ANDINOS S.A.S.'],
  papel: ['830045678', 'PAPELERIA Y SUMINISTROS EL SOL'],
  vigi: ['900765432', 'VIGILANCIA Y SEGURIDAD ATLAS LTDA'],
  gas: ['860005114', 'GASES INDUSTRIALES DE COLOMBIA S.A.'],
  soft: ['901998877', 'SOFTWARE Y SOPORTE CLINICO S.A.S.'],
  mant: ['900334455', 'MANTENIMIENTO BIOMEDICO INTEGRAL S.A.S.'],
};

const liquidacion = (numero, fecha, tercero, noDocumento, vence, concepto, valor, comprobantes = []) => ({
  clase: 'LQ',
  numero,
  fecha,
  sede: '01',
  idTercero: tercero[0],
  razonSocial: tercero[1],
  tipoDoc: tercero === T.arroyo ? 'Cuenta Cobro' : 'Factura',
  noDocumento,
  vence,
  concepto,
  estado: 'contabilizado',
  // El valor ya viene liquidado: sin impuestos ni retenciones por calcular.
  items: [{
    item: 1, gasto: concepto, detalle: concepto, valorNeto: valor,
    ivaPct: 0, descuento: 0, retefuentePct: 0, reteicaPct: 0, reteivaPct: 0, sobretasaPct: 0, autRet: false,
  }],
  comprobantes,
  cajaMenor: [],
});

/**
 * Liquidaciones de ejemplo con fechas relativas a `hoy` ('YYYY-MM-DD'). L0100002198 y L0100002210
 * son las que ya traen los comprobantes de ejemplo.
 * @param {string} hoy
 */
export function crearLiquidaciones(hoy) {
  const d = (n) => sumarDias(hoy, n);
  return [
    liquidacion('L0100002198', d(-30), T.aseo, 'AS-2201', d(-5), 'Servicio de aseo', 3200000),
    liquidacion('L0100002210', d(-26), T.distri, 'FE-48812', d(4), 'Compra de insumos médicos', 6200000),
    liquidacion('L0100002211', d(-20), T.distri, 'FE-48905', d(10), 'Compra de material de curación', 1480000),
    liquidacion('L0100002212', d(-18), T.energia, 'EC-997410', d(-3), 'Energía eléctrica sede sur', 4350000),
    liquidacion('L0100002213', d(-9), T.energia, 'EC-999102', d(6), 'Alumbrado y áreas comunes', 865000),
    liquidacion('L0100002214', d(-8), T.arroyo, '3333333333', d(0), 'Honorarios de asistencia técnica', 1200000),
    liquidacion('L0100002215', d(-15), T.lab, 'LA-77340', d(15), 'Reactivos de laboratorio', 2640000),
    liquidacion('L0100002216', d(-12), T.papel, 'PS-3298', d(18), 'Papelería y útiles', 312000),
    // Pagada en parte: se ofrece por lo que falta (6.000.000).
    liquidacion('L0100002217', d(-25), T.vigi, 'VA-5501', d(-10), 'Turnos adicionales de vigilancia', 9000000, [
      { numero: 'CE-004505', noCheque: '—', idCuenta: '1110050201', elec: true, fecha: d(-11), total: 3000000 },
    ]),
    liquidacion('L0100002218', d(-10), T.gas, 'GI-91004', d(20), 'Alquiler de cilindros', 740000),
    liquidacion('L0100002219', d(-7), T.soft, 'SS-1077', d(23), 'Soporte técnico', 1800000),
    liquidacion('L0100002220', d(-6), T.mant, 'MB-6688', d(24), 'Repuestos de equipos biomédicos', 2150000),
    liquidacion('L0100002221', d(-4), T.aseo, 'AS-2288', d(11), 'Aseo y desinfección de quirófanos', 1950000),
  ];
}

export const LIQUIDACIONES = crearLiquidaciones(hoyISO());
