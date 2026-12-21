// Formulario "Nuevo comprobante de egreso" — lógica pura (sin React ni Date: la fecha
// y la hora las pasa quien llama), probada en __tests__/nuevoComprobante.test.mjs.
import { buscarTercero } from '../DocumentosPorPagar/nuevoDocumento.js';
import { tieneCheque } from './columnas.js';
import { cuentaDeTercero, cuentaPrincipal, cuentasDeTercero } from './cuentasTerceros.js';

export const SEDE_FORM_OPTIONS = [{ value: '01', label: 'Principal' }];

export const DEPENDENCIA_OPTIONS = ['Citas', 'Facturación', 'Contabilidad', 'Tesorería', 'Administración']
  .map((d) => ({ value: d, label: d }));

export const CONCEPTO_OPTIONS = [
  'Anticipos exámenes apoyo diagnóstico',
  'Cancelación o abono liq. de compras',
  'Pago factura compra de insumos médicos',
  'Pago servicios públicos',
  'Pago honorarios',
].map((c) => ({ value: c, label: c }));

export const TIPO_OPERACION_OPTIONS = ['Transferencia', 'Cheque', 'Consignación', 'Efectivo']
  .map((t) => ({ value: t, label: t }));

// El tipo de operación decide qué campos de pago aplican (el formulario muestra solo esos):
// Cheque → N° cheque y postfechado; Transferencia/Consignación → cuenta destino del tercero;
// Efectivo → apertura de caja. El pago electrónico ya no se marca aparte: es la transferencia.
export const TIPOS_CON_DESTINO = ['Transferencia', 'Consignación'];
export const usaCheque = (tipo) => tipo === 'Cheque';
export const usaDestino = (tipo) => TIPOS_CON_DESTINO.includes(tipo);
export const usaApertura = (tipo) => tipo === 'Efectivo';

export const PAGO_ELECTRONICO_OPTIONS = [{ value: 'No', label: 'No' }, { value: 'Sí', label: 'Sí' }];

// Cada cuenta trae su nombre, tipo de cuenta y tipo de entidad (solo lectura en el formulario).
export const CUENTAS = {
  4800024051: { nombre: 'Crédito Cesantías', tipoCuenta: 'CR', tipoEntidad: 'BNE' },
  4800030122: { nombre: 'Cuenta corriente operativa', tipoCuenta: 'CC', tipoEntidad: 'BNE' },
};
export const CUENTA_OPTIONS = Object.keys(CUENTAS).map((c) => ({ value: c, label: `${c} · ${CUENTAS[c].nombre}` }));

/** Datos de la cuenta elegida ('' en todo si no hay). */
export const datosCuenta = (cuenta) => CUENTAS[cuenta] ?? { nombre: '', tipoCuenta: '', tipoEntidad: '' };

/**
 * @param {string} hoy   'YYYY-MM-DD'
 * @param {string} hora  'HH:mm'
 */
export function formularioInicial(hoy, hora = '') {
  return {
    idSede: '01',
    prefijoTrans: '',
    idTrans: '',
    // Sin valor por defecto: antes arrancaba en "Citas" y se guardaba así sin revisarla.
    dependencia: '',
    cia: '01',
    cCosto: '',
    referencia: '',
    ctaDesembolso: '',
    proChq: '',
    pagoElectronico: 'No',
    // Vacío = sin cheque (antes se digitaba "0 si no aplica"); al guardar se envía 0.
    noCheque: '',
    tipoOperacion: '',
    cntDestino: '',
    idTercero: '',
    razonSocial: '',
    idTerceroContable: '',
    razonSocialContable: '',
    concepto: '',
    fecha: hoy,
    hora,
    chequePostfechado: false,
    fechaPago: '',
    observaciones: '',
  };
}

/**
 * Formulario precargado con los datos de un comprobante existente (modo edición).
 * Lo que el comprobante no trae (p. ej. los de ejemplo) queda con su valor por defecto.
 * @param {string} hoy  'YYYY-MM-DD' (respaldo si el comprobante no trae fecha)
 */
export function formularioDesdeComprobante(c, hoy, hora = '') {
  const base = formularioInicial(c.fecha || hoy, c.hora || hora);
  const postfechado = c.chePostf === 1;
  return {
    ...base,
    idSede: c.sede ?? base.idSede,
    dependencia: c.dependencia || base.dependencia,
    cia: c.cia ?? base.cia,
    cCosto: c.cCosto ?? '',
    referencia: c.referencia ?? '',
    ctaDesembolso: String(c.ctaDesembolso ?? ''),
    proChq: c.proChq ?? '',
    pagoElectronico: c.pagoElectronico ? 'Sí' : 'No',
    noCheque: tieneCheque(c.noCheque) ? String(c.noCheque) : '',
    tipoOperacion: tipoOperacionDe(c),
    cntDestino: c.cntDestino ?? '',
    idTercero: String(c.idTercero ?? ''),
    razonSocial: c.razonSocial ?? '',
    idTerceroContable: String(c.idTerceroContable || c.idTercero || ''),
    razonSocialContable: c.razonSocialContable || c.razonSocial || '',
    concepto: c.concepto ?? '',
    chequePostfechado: postfechado,
    fechaPago: postfechado ? (c.fechaPago ?? '') : '',
    prefijoTrans: c.prefijoTrans ?? '',
    idTrans: c.idTrans ?? '',
    observaciones: c.observaciones ?? '',
  };
}

/**
 * Tipo de operación de un comprobante guardado. Los de ejemplo (y los anteriores a este campo
 * obligatorio) no lo traen: se deduce del cheque, del pago electrónico o de la apertura de caja.
 */
export function tipoOperacionDe(c) {
  if (c.tipoOperacion) return c.tipoOperacion;
  if (tieneCheque(c.noCheque)) return 'Cheque';
  if (c.pagoElectronico) return 'Transferencia';
  if (c.idTrans || c.apertura) return 'Efectivo';
  return '';
}

/**
 * Cambia el tipo de operación y limpia lo que deja de aplicar (un cheque en una transferencia,
 * una apertura de caja en un cheque…). Con destino, propone la cuenta principal del tercero.
 */
export function aplicarTipoOperacion(f, tipoOperacion) {
  const next = { ...f, tipoOperacion, pagoElectronico: tipoOperacion === 'Transferencia' ? 'Sí' : 'No' };
  if (!usaCheque(tipoOperacion)) Object.assign(next, { noCheque: '', chequePostfechado: false, fechaPago: '' });
  if (!usaApertura(tipoOperacion)) Object.assign(next, { prefijoTrans: '', idTrans: '' });
  if (!usaDestino(tipoOperacion)) next.cntDestino = '';
  else if (!cuentaDeTercero(f.idTercero, f.cntDestino)) next.cntDestino = cuentaPrincipal(f.idTercero);
  return next;
}

/** Comprobante existente con los campos del formulario ya validado; conserva número, estado y detalle. */
export function actualizarComprobante(c, f) {
  const { numero, estado, liquidaciones, docsPorPagar, facturas, detalleDocs, pagosTerceros, apertura, controlCP } = c;
  return {
    ...construirComprobante(f, numero),
    estado, liquidaciones, docsPorPagar, facturas, detalleDocs, pagosTerceros, apertura, controlCP,
  };
}

/**
 * Aplica el id de tercero digitado: trae su razón social y deja el tercero contable
 * igualado mientras el usuario no lo haya cambiado a mano.
 */
export function aplicarTercero(f, idTercero) {
  const t = buscarTercero(idTercero);
  const sigueIgual = f.idTerceroContable === '' || f.idTerceroContable === f.idTercero;
  const next = { ...f, idTercero, razonSocial: t?.razonSocial ?? '' };
  // La cuenta destino es del tercero: al cambiarlo, la anterior deja de servir.
  if (usaDestino(f.tipoOperacion) && !cuentaDeTercero(idTercero, f.cntDestino)) next.cntDestino = cuentaPrincipal(idTercero);
  if (sigueIgual) {
    next.idTerceroContable = idTercero;
    next.razonSocialContable = t?.razonSocial ?? '';
  }
  return next;
}

/** Id del tercero contable digitado: autocompleta su razón social si existe. */
export function aplicarTerceroContable(f, idTerceroContable) {
  const t = buscarTercero(idTerceroContable);
  return { ...f, idTerceroContable, razonSocialContable: t ? t.razonSocial : f.razonSocialContable };
}

/** El tercero contable difiere del tercero (en el paso 3 se muestra solo en ese caso). */
export function terceroContableDistinto(f) {
  const contable = f.idTerceroContable.trim();
  return contable !== '' && contable !== f.idTercero.trim();
}

/** "El tercero contable es otro" desmarcado: vuelve a ser el tercero (y lo sigue al cambiarlo). */
export function igualarTerceroContable(f) {
  return { ...f, idTerceroContable: f.idTercero, razonSocialContable: f.razonSocial };
}

/** Marcar/desmarcar el cheque postfechado: sin él no hay fecha de pago aparte. */
export function aplicarPostfechado(f, chequePostfechado) {
  return { ...f, chequePostfechado, fechaPago: chequePostfechado ? f.fechaPago : '' };
}

const REQUERIDOS = {
  idSede: 'Elige la sede.',
  dependencia: 'Elige la dependencia.',
  cCosto: 'Indica el centro de costo.',
  fecha: 'Indica la fecha.',
  concepto: 'Elige el concepto.',
  ctaDesembolso: 'Elige la cuenta de desembolso.',
  tipoOperacion: 'Elige el tipo de operación.',
  idTercero: 'Indica el tercero.',
};

/**
 * @param {ReturnType<typeof formularioInicial>} f
 * @returns {Record<string,string>} errores por campo (vacío = válido)
 */
export function validarFormulario(f) {
  const errores = {};
  for (const [k, msg] of Object.entries(REQUERIDOS)) {
    if (!String(f[k]).trim()) errores[k] = msg;
  }
  if (f.idTercero.trim() && !buscarTercero(f.idTercero)) errores.idTercero = 'No existe un tercero con ese id.';
  // Solo si es otro: igual al tercero, el error ya lo marca idTercero (y el campo está oculto).
  if (terceroContableDistinto(f) && !buscarTercero(f.idTerceroContable)) {
    errores.idTerceroContable = 'No existe un tercero con ese id.';
  }
  if (usaCheque(f.tipoOperacion) && !f.noCheque.trim()) errores.noCheque = 'Indica el número del cheque.';
  else if (f.noCheque.trim() && !/^\d+$/.test(f.noCheque.trim())) errores.noCheque = 'Solo dígitos.';
  if (usaDestino(f.tipoOperacion) && f.idTercero.trim() && buscarTercero(f.idTercero)) {
    if (cuentasDeTercero(f.idTercero).length === 0) errores.cntDestino = 'El tercero no tiene cuentas registradas: elige otro tipo de operación.';
    else if (!f.cntDestino) errores.cntDestino = 'Elige la cuenta destino.';
    else if (!cuentaDeTercero(f.idTercero, f.cntDestino)) errores.cntDestino = 'La cuenta no es del tercero.';
  }
  if (f.chequePostfechado) {
    if (!f.fechaPago) errores.fechaPago = 'Indica la fecha de pago del cheque postfechado.';
    else if (f.fecha && f.fechaPago < f.fecha) errores.fechaPago = 'No puede ser anterior a la fecha del comprobante.';
  }
  return errores;
}

/** Siguiente número consecutivo ('C' + 10 dígitos) a partir de los comprobantes existentes. */
export function siguienteNumero(comprobantes) {
  const max = comprobantes.reduce((m, c) => Math.max(m, Number(String(c.numero).slice(1)) || 0), 0);
  return `C${String(max + 1).padStart(10, '0')}`;
}

/** Comprobante activo a partir del formulario ya validado. Nace sin detalle: total en cero. */
export function construirComprobante(f, numero) {
  return {
    numero,
    fecha: f.fecha,
    sede: f.idSede,
    cia: f.cia,
    cCosto: f.cCosto.trim(),
    idTercero: f.idTercero.trim(),
    razonSocial: f.razonSocial,
    ctaDesembolso: f.ctaDesembolso,
    noCheque: Number(f.noCheque.trim() || 0),
    estado: 'activo',
    concepto: f.concepto,
    chePostf: f.chequePostfechado ? 1 : 0,
    fechaPago: f.chequePostfechado ? f.fechaPago : f.fecha,
    apertura: '',
    controlCP: 0,
    pagoElectronico: f.pagoElectronico === 'Sí',
    liquidaciones: [],
    docsPorPagar: [],
    facturas: [],
    detalleDocs: [],
    pagosTerceros: [],
    dependencia: f.dependencia,
    referencia: f.referencia.trim(),
    proChq: f.proChq.trim(),
    tipoOperacion: f.tipoOperacion,
    cntDestino: f.cntDestino,
    idTerceroContable: f.idTerceroContable.trim(),
    razonSocialContable: f.razonSocialContable.trim(),
    hora: f.hora,
    prefijoTrans: f.prefijoTrans.trim(),
    idTrans: f.idTrans.trim(),
    observaciones: f.observaciones.trim(),
  };
}
