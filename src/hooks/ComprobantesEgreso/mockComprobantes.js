// Datos de ejemplo de "Pagos cuentas por pagar" (comprobantes de egreso; sin backend: en memoria).
// Cada comprobante trae sus 4 detalles: liquidaciones, documentos por pagar, facturas y
// pagos a terceros. El total del comprobante no se guarda: sale de totales.js.

// Un comprobante activo pasa a "contabilizado" cuando se imprime (ver impresion.js).
// 'activo' se muestra "Borrador", como en Documentos por pagar (la clave no cambia).
export const ESTADO_LABEL = { activo: 'Borrador', contabilizado: 'Contabilizado' };
export const ESTADO_TONE = { activo: 'neutral', contabilizado: 'success' };

const T = {
  arroyo: ['1067947228', 'ARROYO BAQUERO DANYS LUCIA'],
  distri: ['900123456', 'DISTRIBUIDORA MEDICA DEL CARIBE S.A.S.'],
  aseo: ['890204567', 'ASEO TOTAL DEL NORTE LTDA'],
  energia: ['800199436', 'ELECTRICARIBE S.A. E.S.P.'],
  lab: ['901234567', 'LABORATORIOS ANDINOS S.A.S.'],
  vigi: ['900765432', 'VIGILANCIA Y SEGURIDAD ATLAS LTDA'],
  gas: ['860005114', 'GASES INDUSTRIALES DE COLOMBIA S.A.'],
  mant: ['900334455', 'MANTENIMIENTO BIOMEDICO INTEGRAL S.A.S.'],
};

// [item, número de documento, saldo, tercero, referencia, pago, ajuste]
const docPagar = (item, doc, saldo, tercero, referencia, pago, ajuste = 0) => ({
  item, doc, saldo, tercero: tercero[1], referencia, pago, ajuste,
});
// [item, liquidación, saldo, tercero, concepto, referencia, valor pago, id ajuste, valor ajuste]
const liquidacion = (item, liq, saldo, tercero, concepto, referencia, valorPago, idAjuste = '', valorAjuste = 0) => ({
  item, liquidacion: liq, saldo, tercero: tercero[1], concepto, referencia, valorPago, idAjuste, valorAjuste,
});
const detalleDoc = (item, doc, codGasto, gasto, detalle, valor) => ({
  item, doc, codGasto, gasto, detalle, valor,
});
const pagoTercero = (item, tercero, concepto, valor) => ({
  item, idTercero: tercero[0], tercero: tercero[1], concepto, valor,
});

const comprobante = (numero, fecha, estado, tercero, ctaDesembolso, noCheque, concepto, extra = {}) => ({
  numero,
  fecha,
  sede: '01',
  cia: '01',
  cCosto: '01',
  idTercero: tercero[0],
  razonSocial: tercero[1],
  ctaDesembolso,
  noCheque,
  estado,
  concepto,
  chePostf: 0,
  fechaPago: fecha,
  apertura: '0100001160',
  controlCP: 0,
  pagoElectronico: false,
  liquidaciones: [],
  docsPorPagar: [],
  facturas: [],
  detalleDocs: [],
  pagosTerceros: [],
  ...extra,
});

export const COMPROBANTES = [
  // El de la pantalla de referencia: sin detalle, total $0,00.
  comprobante('C0100086134', '2026-12-02', 'activo', T.arroyo, '4800024051', 0, 'Cancelación o abono liq. de compras'),
  comprobante('C0100086133', '2026-12-02', 'activo', T.distri, '4800024051', 118204, 'Pago factura compra de insumos médicos', {
    apertura: '0100001159',
    docsPorPagar: [docPagar(1, '0100075930', 6050000, T.distri, 'FE-48812', 5000000), docPagar(2, '0100075941', 1200000, T.distri, 'FE-48990', 1200000)],
    facturas: [docPagar(1, 'FE-48812', 6050000, T.distri, 'Compra insumos', 5000000), docPagar(2, 'FE-48990', 1200000, T.distri, 'Compra insumos', 1200000)],
    liquidaciones: [liquidacion(1, 'L0100002210', 6200000, T.distri, 'Compra de insumos médicos', 'FE-48812', 6200000)],
    detalleDocs: [
      detalleDoc(1, '0100075930', '1010201', 'Material médico quirúrgico', 'Guantes y jeringas', 4200000),
      detalleDoc(2, '0100075930', '1010202', 'Material de curación', 'Gasas y apósitos', 1850000),
      detalleDoc(3, '0100075941', '1010201', 'Material médico quirúrgico', 'Sondas', 1200000),
    ],
  }),
  comprobante('C0100086132', '2026-12-01', 'activo', T.energia, '4800024051', 118203, 'Pago servicio de energía noviembre', {
    apertura: '0100001158', pagoElectronico: true,
    docsPorPagar: [docPagar(1, '0100075902', 9480000, T.energia, 'FACT-NOV-2026', 9480000)],
    facturas: [docPagar(1, 'FACT-NOV-2026', 9480000, T.energia, 'Energía noviembre', 9480000)],
    detalleDocs: [detalleDoc(1, '0100075902', '2050101', 'Servicios públicos', 'Energía eléctrica', 9480000)],
  }),
  comprobante('C0100086131', '2026-12-01', 'activo', T.aseo, '4800024051', 118202, 'Pago servicio de aseo y desinfección', {
    apertura: '0100001157', chePostf: 1, fechaPago: '2026-12-15',
    docsPorPagar: [docPagar(1, '0100075890', 3200000, T.aseo, 'AS-2201', 3000000, 200000)],
    facturas: [docPagar(1, 'AS-2201', 3200000, T.aseo, 'Aseo noviembre', 3000000, 200000)],
    detalleDocs: [detalleDoc(1, '0100075890', '2050102', 'Aseo y vigilancia', 'Aseo hospitalario', 3200000)],
    liquidaciones: [liquidacion(1, 'L0100002198', 3200000, T.aseo, 'Servicio de aseo', 'AS-2201', 3000000, 'AJ-014', 200000)],
  }),
  comprobante('C0100086130', '2026-11-28', 'contabilizado', T.lab, '4800024051', 118201, 'Pago reactivos de laboratorio', {
    apertura: '0100001156',
    docsPorPagar: [docPagar(1, '0100075871', 2750000, T.lab, 'LA-9087', 2750000)],
    facturas: [docPagar(1, 'LA-9087', 2750000, T.lab, 'Reactivos', 2750000)],
    detalleDocs: [detalleDoc(1, '0100075871', '1010301', 'Reactivos de laboratorio', 'Reactivos hematología', 2750000)],
  }),
  comprobante('C0100086129', '2026-11-27', 'activo', T.vigi, '4800030122', 0, 'Pago servicio de vigilancia noviembre', {
    apertura: '0100001155', pagoElectronico: true, cCosto: '05',
    docsPorPagar: [docPagar(1, '0100075860', 14500000, T.vigi, 'VG-3320', 14500000)],
    facturas: [docPagar(1, 'VG-3320', 14500000, T.vigi, 'Vigilancia noviembre', 14500000)],
    detalleDocs: [detalleDoc(1, '0100075860', '2050102', 'Aseo y vigilancia', 'Vigilancia 24h', 14500000)],
    pagosTerceros: [pagoTercero(1, T.vigi, 'Retención en la fuente aplicada', 362500)],
  }),
  comprobante('C0100086128', '2026-11-26', 'activo', T.gas, '4800030122', 0, 'Pago gases medicinales', {
    apertura: '0100001154', pagoElectronico: true,
    docsPorPagar: [docPagar(1, '0100075851', 5320000, T.gas, 'GI-77120', 5320000), docPagar(2, '0100075852', 880000, T.gas, 'GI-77121', 880000)],
    facturas: [docPagar(1, 'GI-77120', 5320000, T.gas, 'Oxígeno', 5320000), docPagar(2, 'GI-77121', 880000, T.gas, 'Aire medicinal', 880000)],
    detalleDocs: [
      detalleDoc(1, '0100075851', '1010401', 'Gases medicinales', 'Oxígeno medicinal', 5320000),
      detalleDoc(2, '0100075852', '1010401', 'Gases medicinales', 'Aire medicinal', 880000),
    ],
  }),
  comprobante('C0100086127', '2025-12-18', 'activo', T.mant, '4800024051', 117980, 'Pago mantenimiento equipos biomédicos', {
    apertura: '0100001102', fechaPago: '2025-12-20',
    docsPorPagar: [docPagar(1, '0100074402', 8900000, T.mant, 'MB-1204', 8900000)],
    facturas: [docPagar(1, 'MB-1204', 8900000, T.mant, 'Mantenimiento', 8900000)],
    detalleDocs: [detalleDoc(1, '0100074402', '2060101', 'Mantenimiento de equipos', 'Mantenimiento preventivo', 8900000)],
    pagosTerceros: [pagoTercero(1, T.mant, 'Anticipo aplicado', 400000)],
  }),
];

export const ANIOS = ['2026', '2025'];
export const SEDES = ['01'];
export const C_COSTOS = ['01', '05'];
export const CUENTAS = ['4800024051', '4800030122'];
