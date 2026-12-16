// Anticipos a proveedores: registros contabilizados de anticipos entregados a un
// tercero, lo ya aplicado (cruzado) contra sus documentos por pagar y la aplicación
// de anticipos pendientes al documento que se está creando. Lógica pura, probada en
// __tests__/anticipos.test.mjs. Datos en memoria hasta que haya backend.
import { redondear } from './calculos.js';
import { formatMoneda } from './formato.js';

/**
 * @typedef {object} RegistroAnticipo
 * @property {string} trns       Tipo de transacción: CE (comprobante de egreso que entrega
 *                               el anticipo) o DP (documento por pagar que lo aplica).
 * @property {string} numero
 * @property {string} fecha      'YYYY-MM-DD'
 * @property {string} idTercero
 * @property {string} razonSocial
 * @property {string} concepto
 * @property {number} anticipo   Valor entregado (0 si el registro es una aplicación).
 * @property {number} aplicado   Valor aplicado (0 si el registro es la entrega).
 * @property {string} [anticipoRef] En un DP: número del CE cuyo anticipo aplica.
 * @property {string} [docPorPagar] En un DP: número del documento por pagar (de esta app)
 *                               que lo generó al aplicar el anticipo. Los de ejemplo no lo traen.
 * @property {boolean} [anulado] En un CE: anticipo anulado (ya no se puede aplicar).
 * @property {'activo' | 'contabilizado'} [estado] En un CE: como un comprobante de egreso;
 *                               nace activo y al contabilizarse ya no admite cambios.
 */

/**
 * @typedef {object} AnticipoAplicado  Lo que el documento guarda: qué anticipo y cuánto.
 * @property {string} numero  Número del CE.
 * @property {number} valor
 */

const DMC = ['900123456', 'DISTRIBUIDORA MEDICA DEL CARIBE S.A.S.'];
const LAB = ['901234567', 'LABORATORIOS ANDINOS S.A.S.'];
const MANT = ['900334455', 'MANTENIMIENTO BIOMEDICO INTEGRAL S.A.S.'];
// Datos del encabezado de un CE de ejemplo (sede, centro de costo, cuenta, pago electrónico),
// los que usan los filtros de la pantalla Anticipos, como en un comprobante de egreso.
const ENC_BASE = { sede: '01', cCosto: '111801', ctaDesembolso: '4800024051', pagoElectronico: false };
const ENC_ELECTRONICO = { sede: '01', cCosto: '111802', ctaDesembolso: '4800030122', pagoElectronico: true };
const ce = ([idTercero, razonSocial], numero, fecha, concepto, anticipo, estado = 'contabilizado', enc = ENC_BASE) => ({
  trns: 'CE', numero, fecha, idTercero, razonSocial, concepto, anticipo, aplicado: 0, estado, ...enc,
});
const dp = ([idTercero, razonSocial], numero, fecha, concepto, aplicado, anticipoRef) => ({
  trns: 'DP', numero, fecha, idTercero, razonSocial, concepto, anticipo: 0, aplicado, anticipoRef,
});

// Ejemplos: Distribuidora Médica tiene dos anticipos con pendiente (4.500.000 y
// 2.449.999,50); Laboratorios Andinos, uno ya aplicado por completo; Mantenimiento
// Biomédico, uno sin aplicar (3.200.000), el único aún activo (sin contabilizar).
/** @type {RegistroAnticipo[]} */
export const REGISTROS_ANTICIPOS = [
  ce(DMC, '0100000412', '2026-09-15', 'Anticipo compra de insumos médicos', 12000000),
  dp(DMC, '0100000188', '2026-10-02', 'Aplicación factura FV-8812', 7500000, '0100000412'),
  ce(DMC, '0100000457', '2026-11-04', 'Anticipo pedido de guantes y jeringas', 4800000),
  dp(DMC, '0100000203', '2026-11-20', 'Aplicación factura FV-9034', 2350000.5, '0100000457'),
  ce(LAB, '0100000430', '2026-10-10', 'Anticipo reactivos de laboratorio', 6500000, 'contabilizado', ENC_ELECTRONICO),
  dp(LAB, '0100000197', '2026-10-28', 'Aplicación factura LA-2210', 6500000, '0100000430'),
  ce(MANT, '0100000461', '2026-11-12', 'Anticipo mantenimiento preventivo equipos', 3200000, 'activo', ENC_ELECTRONICO),
];

/**
 * Un CE se puede aplicar si está contabilizado y no anulado. Uno activo (aún sin contabilizar,
 * se puede seguir editando) todavía no. Sin `estado` = contabilizado: así llegan los registros
 * que no pasaron por el formulario; los creados en la app siempre lo traen.
 * @param {RegistroAnticipo} r
 */
export const anticipoAplicable = (r) => r.trns === 'CE' && !r.anulado && r.estado !== 'activo';

/**
 * Registros de un tercero (más antiguos primero) y sus totales: saldo = anticipos − aplicados.
 * Cada CE lleva además su `pendiente` (lo que aún se puede aplicar); los DP, 0. Solo cuentan
 * los anticipos aplicables (contabilizados, no anulados) y los DP que los aplican.
 * @param {string} idTercero
 * @param {RegistroAnticipo[]} [registros]
 */
export function anticiposDeTercero(idTercero, registros = REGISTROS_ANTICIPOS) {
  const id = idTercero.trim();
  const delTercero = id ? registros.filter((r) => r.idTercero === id) : [];
  // Un anticipo anulado o sin contabilizar no tiene nada que aplicar: no se muestra ni suma al
  // saldo, y tampoco las aplicaciones que tuviera.
  const aplicables = new Set(delTercero.filter(anticipoAplicable).map((r) => r.numero));
  const propios = delTercero.filter((r) => (r.trns === 'CE' ? aplicables.has(r.numero) : !r.anticipoRef || aplicables.has(r.anticipoRef)));
  const filas = propios
    .map((r) => ({
      ...r,
      pendiente: r.trns === 'CE'
        ? redondear(r.anticipo - propios.filter((x) => x.anticipoRef === r.numero).reduce((s, x) => s + x.aplicado, 0))
        : 0,
    }))
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.numero.localeCompare(b.numero));
  const anticipos = redondear(filas.reduce((s, r) => s + r.anticipo, 0));
  const aplicados = redondear(filas.reduce((s, r) => s + r.aplicado, 0));
  return { filas, totales: { anticipos, aplicados, saldo: redondear(anticipos - aplicados) } };
}

/**
 * Importe digitado en formato colombiano → número. '4.500.000,50' / '4500000,5' /
 * '4500000.5' → 4500000.5. NaN si no es un número.
 * @param {string} s
 */
export function parseMoneda(s) {
  const t = String(s).replace(/\s/g, '');
  if (!t) return NaN;
  // Con coma: los puntos son de miles. Sin coma: un solo punto es decimal.
  const normal = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t;
  return /^\d+(\.\d+)?$/.test(normal) ? Number(normal) : NaN;
}

/** @param {AnticipoAplicado[]} lista */
export const totalAplicado = (lista) => redondear((lista ?? []).reduce((s, a) => s + a.valor, 0));

/**
 * Selección inicial del modal a partir de lo ya aplicado al documento: número → importe
 * con formato de moneda.
 * @param {AnticipoAplicado[]} lista
 * @returns {Record<string, string>}
 */
export const seleccionDesdeAplicados = (lista) => Object.fromEntries((lista ?? []).map((a) => [a.numero, formatMoneda(a.valor)]));

/**
 * Valida la selección (número de CE → importe digitado) contra el pendiente de cada
 * anticipo. Devuelve los errores por número y, si no hay, la lista lista para guardar.
 * @param {Record<string, string>} seleccion
 * @param {{ numero: string, trns: string, pendiente: number }[]} filas
 */
export function validarAplicacion(seleccion, filas) {
  /** @type {Record<string, string>} */
  const errores = {};
  /** @type {AnticipoAplicado[]} */
  const lista = [];
  for (const [numero, texto] of Object.entries(seleccion)) {
    const fila = filas.find((f) => f.numero === numero && f.trns === 'CE');
    const valor = parseMoneda(texto);
    if (!fila) errores[numero] = 'El anticipo ya no existe.';
    else if (!texto.trim()) errores[numero] = 'Indica el valor.';
    else if (Number.isNaN(valor)) errores[numero] = 'Valor no válido.';
    else if (valor <= 0) errores[numero] = 'Debe ser mayor que 0.';
    else if (redondear(valor) > fila.pendiente) errores[numero] = `Máximo ${formatMoneda(fila.pendiente)}.`;
    else lista.push({ numero, valor: redondear(valor) });
  }
  return { errores, lista: Object.keys(errores).length ? [] : lista, total: totalAplicado(lista) };
}

/**
 * Registros sin las aplicaciones de un documento: al editarlo, lo que él mismo ya aplicó
 * vuelve a estar disponible (el formulario lo muestra como seleccionado).
 * @param {RegistroAnticipo[]} registros
 * @param {string} [numeroDoc]
 */
export const registrosSinDocumento = (registros, numeroDoc) => (numeroDoc
  ? registros.filter((r) => r.docPorPagar !== numeroDoc)
  : registros);

/**
 * Registros con las aplicaciones (DP) de los documentos por pagar al día. `documentos` es la
 * lista completa de documentos de la app: se quitan todas las aplicaciones que generó algún
 * documento y se agrega una por cada anticipo que aplica cada uno de la lista (un documento
 * anulado no aplica nada). Así, un documento que ya no existe deja de aplicar. Los registros
 * de ejemplo y los CE no cambian. Si nada cambió devuelve la misma lista.
 * @param {RegistroAnticipo[]} registros
 * @param {{ numero: string, fecha: string, idTercero: string, razonSocial: string, concepto?: string,
 *   noDocumento?: string, estado?: string, anticipos?: AnticipoAplicado[] }[]} documentos
 */
export function sincronizarAplicacionesDocumentos(registros, documentos) {
  const deDocumento = (r) => r.trns === 'DP' && Boolean(r.docPorPagar);
  const nuevos = documentos
    .filter((d) => d.estado !== 'anulado')
    .flatMap((d) => (d.anticipos ?? []).map((a) => ({
      trns: 'DP',
      numero: d.numero,
      fecha: d.fecha,
      idTercero: d.idTercero,
      razonSocial: d.razonSocial,
      concepto: d.noDocumento ? `Aplicación documento ${d.noDocumento}` : (d.concepto || 'Aplicación de anticipo'),
      anticipo: 0,
      aplicado: a.valor,
      anticipoRef: a.numero,
      docPorPagar: d.numero,
    })));
  const actuales = registros.filter(deDocumento);
  const igual = actuales.length === nuevos.length
    && actuales.every((r, i) => JSON.stringify(r) === JSON.stringify(nuevos[i]));
  return igual ? registros : [...registros.filter((r) => !deDocumento(r)), ...nuevos];
}
