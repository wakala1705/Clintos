// Datos de ejemplo del Catálogo de documentos por pagar (sin backend: en memoria).
// Cada documento trae sus ítems (los impuestos se calculan por porcentaje, ver
// calculos.js), los comprobantes de egreso que lo pagaron y los egresos de caja menor.

// Tres estados (ver estados.js): un borrador se edita o se elimina; con el botón Contabilizar
// pasa a contabilizado y ya no se modifica; una contabilizada sin pagos se puede anular (con
// motivo). Imprimir no cambia el estado. Etiquetas en femenino: la UI dice "factura".
export const ESTADO_LABEL = { borrador: 'Borrador', contabilizado: 'Contabilizada', anulado: 'Anulada' };
export const ESTADO_TONE = { borrador: 'neutral', contabilizado: 'success', anulado: 'danger' };
export const ESTADOS_EDITABLES = ['borrador'];

const item = (n, cod, gasto, detalle, valorNeto, extra = {}) => ({
  item: n,
  codGasto: cod,
  gasto,
  cia: '01',
  diferido: false,
  cCosto: '01',
  egrCont: 'E5105',
  detalle,
  naturaleza: 1,
  valorNeto,
  ivaPct: 0,
  descuento: 0,
  retefuentePct: 0,
  reteicaPct: 0,
  reteivaPct: 0,
  sobretasaPct: 0,
  autRet: false,
  ...extra,
});

const doc = (numero, fecha, estado, tercero, tipoDoc, noDocumento, vence, concepto, items, extra = {}) => ({
  numero,
  fecha,
  cia: '01',
  sede: '01',
  cCosto: '01',
  idTercero: tercero[0],
  razonSocial: tercero[1],
  tipoDoc,
  noDocumento,
  vence,
  concepto,
  estado,
  pagoElectronico: false,
  conDocEquivalente: false,
  items,
  comprobantes: [],
  cajaMenor: [],
  ...extra,
});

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

/** Terceros de ejemplo: [id, razón social]. Los usa el formulario de nuevo documento. */
export const TERCEROS_CATALOGO = Object.values(T);

export const DOCUMENTOS = [
  doc('0100075929', '2026-12-01', 'contabilizado', T.arroyo, 'Cuenta Cobro', '1111111111', '2026-12-01', 'Servicios Públicos', [
    item(1, '1053503', 'Servicios de Asistencia Técnica', 'prueba', 10000),
  ]),
  doc('0100075930', '2026-12-01', 'borrador', T.distri, 'Factura', 'FE-48812', '2026-12-31', 'Compra de insumos médicos', [
    item(1, '1010201', 'Material médico quirúrgico', 'Guantes y jeringas', 4200000, { ivaPct: 19, retefuentePct: 2.5, reteicaPct: 0.966 }),
    item(2, '1010202', 'Material de curación', 'Gasas y apósitos', 1850000, { ivaPct: 19, retefuentePct: 2.5, reteicaPct: 0.966 }),
  ]),
  doc('0100075931', '2026-11-30', 'contabilizado', T.aseo, 'Factura', 'FV-2210', '2026-12-10', 'Servicio de aseo hospitalario', [
    item(1, '1053101', 'Servicio de aseo', 'Aseo noviembre', 8500000, { ivaPct: 19, retefuentePct: 2, reteicaPct: 0.966, reteivaPct: 15 }),
  ], {
    pagoElectronico: true,
    comprobantes: [{ numero: 'CE-004512', noCheque: '—', idCuenta: '1110050201', elec: true, fecha: '2026-12-02', total: 9215000 }],
  }),
  doc('0100075932', '2026-11-28', 'contabilizado', T.energia, 'Factura', 'EC-998871', '2026-12-05', 'Servicios Públicos', [
    item(1, '1053502', 'Energía eléctrica', 'Consumo sede norte noviembre', 12400000, { reteicaPct: 0.966 }),
  ]),
  doc('0100075933', '2026-11-27', 'borrador', T.papel, 'Factura', 'PS-3321', '2026-12-12', 'Papelería y útiles', [
    item(1, '1020301', 'Papelería y útiles de oficina', 'Resmas y carpetas', 640000, { ivaPct: 19 }),
  ]),
  doc('0100075934', '2026-11-26', 'contabilizado', T.lab, 'Factura', 'LA-77120', '2026-12-08', 'Reactivos de laboratorio', [
    item(1, '1010301', 'Reactivos', 'Reactivos hematología', 5300000, { ivaPct: 19, retefuentePct: 2.5, reteicaPct: 0.966 }),
    item(2, '1010302', 'Reactivos', 'Reactivos química', 3100000, { ivaPct: 19, retefuentePct: 2.5, reteicaPct: 0.966 }),
    item(3, '1010303', 'Material de laboratorio', 'Tubos y puntas', 720000, { ivaPct: 19, descuento: 20000 }),
  ], {
    pagoElectronico: true,
    comprobantes: [
      { numero: 'CE-004498', noCheque: '—', idCuenta: '1110050201', elec: true, fecha: '2026-12-01', total: 5000000 },
      { numero: 'CE-004511', noCheque: '—', idCuenta: '1110050201', elec: true, fecha: '2026-12-02', total: 4143000 },
    ],
  }),
  doc('0100075935', '2026-11-25', 'contabilizado', T.vigi, 'Factura', 'VA-5544', '2026-12-15', 'Servicio de vigilancia', [
    item(1, '1053102', 'Servicio de vigilancia', 'Vigilancia noviembre', 15600000, { ivaPct: 19, retefuentePct: 2, reteicaPct: 0.966, reteivaPct: 15 }),
  ], { conDocEquivalente: true }),
  doc('0100075936', '2026-11-24', 'borrador', T.gas, 'Factura', 'GI-90871', '2026-12-20', 'Gases medicinales', [
    item(1, '1010401', 'Gases medicinales', 'Oxígeno medicinal', 7800000, { ivaPct: 19, retefuentePct: 2.5, reteicaPct: 0.966 }),
  ]),
  doc('0100075937', '2026-11-22', 'contabilizado', T.arroyo, 'Cuenta Cobro', '2222222222', '2026-11-30', 'Honorarios', [
    item(1, '1053503', 'Servicios de Asistencia Técnica', 'Honorarios noviembre', 3200000, { retefuentePct: 10 }),
  ], {
    cajaMenor: [{ numero: 'ECM-000231', valorPago: 2880000 }],
  }),
  doc('0100075938', '2026-11-20', 'contabilizado', T.soft, 'Factura', 'SS-1042', '2026-12-18', 'Licenciamiento y soporte', [
    item(1, '1053601', 'Software y licencias', 'Licencias anuales', 9600000, { ivaPct: 19, retefuentePct: 3.5, reteicaPct: 0.966 }),
    item(2, '1053602', 'Soporte técnico', 'Soporte mensual', 1800000, { ivaPct: 19, retefuentePct: 4, reteicaPct: 0.966 }),
  ], { conDocEquivalente: true }),
  doc('0100075939', '2026-11-18', 'contabilizado', T.mant, 'Factura', 'MB-6610', '2026-12-02', 'Mantenimiento de equipos biomédicos', [
    item(1, '1053701', 'Mantenimiento de equipos', 'Mantenimiento preventivo monitores', 4400000, { ivaPct: 19, retefuentePct: 4, reteicaPct: 0.966 }),
  ], {
    pagoElectronico: true,
    comprobantes: [{ numero: 'CE-004470', noCheque: '—', idCuenta: '1110050201', elec: true, fecha: '2026-11-28', total: 4980000 }],
  }),
  doc('0100075940', '2026-10-30', 'contabilizado', T.aseo, 'Factura', 'FV-2154', '2026-11-14', 'Servicio de aseo hospitalario', [
    item(1, '1053101', 'Servicio de aseo', 'Aseo octubre', 8500000, { ivaPct: 19, retefuentePct: 2, reteicaPct: 0.966, reteivaPct: 15 }),
  ]),
  doc('0100075941', '2026-10-28', 'contabilizado', T.distri, 'Factura', 'FE-47001', '2026-11-27', 'Compra de insumos médicos', [
    item(1, '1010201', 'Material médico quirúrgico', 'Suturas y bisturís', 2750000, { ivaPct: 19, retefuentePct: 2.5, reteicaPct: 0.966 }),
  ], {
    comprobantes: [{ numero: 'CE-004301', noCheque: '88014', idCuenta: '1110050101', elec: false, fecha: '2026-11-20', total: 1970000 }],
  }),
  doc('0100075942', '2025-12-15', 'contabilizado', T.energia, 'Factura', 'EC-880123', '2026-01-05', 'Servicios Públicos', [
    item(1, '1053502', 'Energía eléctrica', 'Consumo diciembre 2025', 11900000, { reteicaPct: 0.966 }),
  ], {
    pagoElectronico: true,
    comprobantes: [{ numero: 'CE-003120', noCheque: '—', idCuenta: '1110050201', elec: true, fecha: '2026-01-03', total: 11785000 }],
  }),
];

export const ANIOS = ['2026', '2025'];
export const C_COSTOS = ['01'];
export const SEDES = ['01'];
