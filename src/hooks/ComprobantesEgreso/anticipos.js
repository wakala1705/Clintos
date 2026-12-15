// Pantalla Comprobantes de egreso → Anticipos: los anticipos entregados (CE) de todos
// los terceros, con lo ya aplicado (DP que los cruzan) y su saldo. Mismos datos que el
// modal "Anticipos a proveedores" de Documentos por pagar (REGISTROS_ANTICIPOS): esta
// pantalla no tiene datos propios. Lógica pura, probada en __tests__/anticipos.test.mjs.
import { REGISTROS_ANTICIPOS } from '../DocumentosPorPagar/anticipos.js';
import { redondear } from '../DocumentosPorPagar/calculos.js';
import {
  construirComprobante, formularioDesdeComprobante, formularioInicial, validarFormulario,
} from './nuevoComprobante.js';
import {
  aNumero, aplicarTerceroItem, calcularForm, datosTercero, formDesdeItem, impuestosDeTercero, retencionesDeTercero,
} from '../DocumentosPorPagar/itemDocumento.js';
import { buscarTercero } from '../DocumentosPorPagar/nuevoDocumento.js';

export { REGISTROS_ANTICIPOS };

/**
 * @typedef {import('../DocumentosPorPagar/anticipos.js').RegistroAnticipo} RegistroAnticipo
 * @typedef {'sin-aplicar' | 'parcial' | 'aplicado' | 'anulado'} EstadoAnticipo
 * @typedef {RegistroAnticipo & {
 *   aplicaciones: RegistroAnticipo[], aplicadoTotal: number, pendiente: number, estado: EstadoAnticipo,
 * }} FilaAnticipo
 */

export const ESTADO_LABEL = { 'sin-aplicar': 'Sin aplicar', parcial: 'Aplicado parcial', aplicado: 'Aplicado', anulado: 'Anulado' };
export const ESTADO_TONE = { 'sin-aplicar': 'info', parcial: 'warn', aplicado: 'success', anulado: 'danger' };

export const ESTADO_FILTER_OPTIONS = [
  { value: 'todos', label: 'Todos' },
  { value: 'con-saldo', label: 'Con saldo' },
  { value: 'aplicado', label: 'Aplicados' },
];

export const FILTROS_INICIALES = { query: '', estado: 'todos' };

/**
 * Una fila por anticipo (CE), con sus aplicaciones (DP) y el saldo. Más recientes primero.
 * @param {RegistroAnticipo[]} [registros]
 * @returns {FilaAnticipo[]}
 */
export function listarAnticipos(registros = REGISTROS_ANTICIPOS) {
  return registros
    .filter((r) => r.trns === 'CE')
    .map((r) => {
      const aplicaciones = registros
        .filter((x) => x.trns === 'DP' && x.anticipoRef === r.numero && x.idTercero === r.idTercero)
        .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.numero.localeCompare(b.numero));
      const aplicadoTotal = redondear(aplicaciones.reduce((s, x) => s + x.aplicado, 0));
      // Un anticipo anulado no deja saldo por aplicar.
      const pendiente = r.anulado ? 0 : redondear(r.anticipo - aplicadoTotal);
      /** @type {EstadoAnticipo} */
      const estado = r.anulado ? 'anulado' : pendiente <= 0 ? 'aplicado' : aplicadoTotal > 0 ? 'parcial' : 'sin-aplicar';
      return { ...r, aplicaciones, aplicadoTotal, pendiente, estado };
    })
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.numero.localeCompare(a.numero));
}

const normalizar = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/**
 * Filtra por texto (número del anticipo o de sus aplicaciones, tercero, Id o concepto) y
 * por estado. `omitir: 'estado'` ignora el estado (para contar los chips).
 * @param {FilaAnticipo[]} filas
 * @param {{ query: string, estado: string }} filtros
 * @param {'estado'} [omitir]
 */
export function filtrarAnticipos(filas, filtros, omitir) {
  const q = normalizar(filtros.query.trim());
  return filas.filter((f) => {
    if (omitir !== 'estado') {
      if (filtros.estado === 'con-saldo' && f.pendiente <= 0) return false;
      if (filtros.estado === 'aplicado' && f.estado !== 'aplicado') return false;
    }
    if (!q) return true;
    const texto = [f.numero, f.razonSocial, f.idTercero, f.concepto, ...f.aplicaciones.map((a) => a.numero)].join(' ');
    return normalizar(texto).includes(q);
  });
}

/**
 * Conteo de cada chip de estado sobre filas ya filtradas por texto.
 * @param {FilaAnticipo[]} filas
 */
export const contarPorEstado = (filas) => ({
  todos: filas.length,
  'con-saldo': filas.filter((f) => f.pendiente > 0).length,
  aplicado: filas.filter((f) => f.estado === 'aplicado').length,
});

/**
 * Totales de las filas: entregado, aplicado y saldo (= entregado − aplicado).
 * @param {FilaAnticipo[]} filas
 */
export function totalesAnticipos(filas) {
  const vigentes = filas.filter((f) => f.estado !== 'anulado');
  const anticipos = redondear(vigentes.reduce((s, f) => s + f.anticipo, 0));
  const aplicados = redondear(vigentes.reduce((s, f) => s + f.aplicadoTotal, 0));
  return { cantidad: vigentes.length, anticipos, aplicados, saldo: redondear(anticipos - aplicados) };
}

// ── Nuevo anticipo ──────────────────────────────────────────────────────────────────
// Usa el formulario de "Nuevo comprobante de egreso" (un anticipo es un CE) más su detalle:
// el registro "Adicionando nuevo registro" del sistema anterior (gasto, tercero, valor neto e
// impuestos). El valor del anticipo es el Total neto del detalle. Los impuestos se calculan
// con la misma lógica que el ítem de Documentos por pagar (itemDocumento.js).

// Códigos de gasto del detalle del anticipo (ejemplo, sin backend), tomados del selector del
// sistema anterior: los de anticipos y avances (E1330) y otros conceptos de egreso. En orden
// alfabético por descripción, como allá. `cuentaGasto` es la columna "Gasto" del selector.
export const GASTOS_ANTICIPO = [
  { codGasto: '133096', gasto: 'A empleados para gastos de viaje', egrCont: 'E1330', cuentaGasto: '13309504', naturaleza: 1 },
  { codGasto: '212020', gasto: 'Abono capital D.U.', egrCont: 'E2105', cuentaGasto: '21202002', naturaleza: 1 },
  { codGasto: '429565', gasto: 'Ajuste al peso -', egrCont: 'E2365', cuentaGasto: '42956501', naturaleza: 2 },
  { codGasto: '530550', gasto: 'Ajuste al peso +', egrCont: 'E5305', cuentaGasto: '53055001', naturaleza: 1 },
  { codGasto: '510565', gasto: 'Amortizaciones intangibles', egrCont: 'E5065', cuentaGasto: '51056501', naturaleza: 1 },
  { codGasto: '133010', gasto: 'Anticipo a contratistas', egrCont: 'E1330', cuentaGasto: '13301001', naturaleza: 1 },
  { codGasto: '133045', gasto: 'Anticipo a médicos', egrCont: 'E1330', cuentaGasto: '13304501', naturaleza: 1 },
  { codGasto: '133005', gasto: 'Anticipo a proveedores', egrCont: 'E1330', cuentaGasto: '13300501', naturaleza: 1 },
  { codGasto: '133015', gasto: 'Anticipo a trabajadores', egrCont: 'E1330', cuentaGasto: '13301501', naturaleza: 1 },
  { codGasto: '133095', gasto: 'Anticipos otros', egrCont: 'E1330', cuentaGasto: '13309501', naturaleza: 1 },
];

/** El detalle arranca en "Anticipo a proveedores", el caso más común. */
export const GASTO_ANTICIPO_DEFECTO = '133005';

export const gastoAnticipo = (cod) => GASTOS_ANTICIPO.find((g) => g.codGasto === cod) ?? null;

/** Gastos del selector: con "Filtrar por concepto" y un id, solo los que lo contengan (en el código o en la cuenta del gasto). */
export function filtrarGastosAnticipo(filtrar, porId) {
  const q = porId.trim();
  return filtrar && q ? GASTOS_ANTICIPO.filter((g) => g.codGasto.includes(q) || g.cuentaGasto.includes(q)) : GASTOS_ANTICIPO;
}

/**
 * Detalle vacío: arranca en "Anticipo a proveedores" y con el tercero (y sus impuestos) indicado.
 * @param {{ idSede?: string, cCosto?: string, idTercero?: string }} [base]
 */
export function detalleInicial({ idSede = '01', cCosto = '', idTercero = '' } = {}) {
  const tercero = datosTercero(idTercero);
  return {
    idSede,
    cCosto,
    filtrarConcepto: false,
    porIdGasto: '',
    codGasto: GASTO_ANTICIPO_DEFECTO,
    idTercero,
    ...tercero,
    idImportacion: 'NA',
    valorNeto: '',
    ...impuestosDeTercero(idTercero),
    ...retencionesDeTercero(tercero),
    descuento: '',
  };
}

/** Cambia el tercero del detalle: trae sus datos tributarios e impuestos por defecto. */
export const aplicarTerceroDetalle = aplicarTerceroItem;

/**
 * Al entrar al paso Detalle: lo que el detalle aún no tiene (tercero, centro de costo, sede)
 * se toma del encabezado del comprobante. Lo ya digitado en el detalle no se pisa.
 */
export function prepararDetalle(f) {
  let d = f.detalle;
  if (!d.idTercero.trim() && f.idTercero.trim()) d = aplicarTerceroDetalle(d, f.idTercero.trim());
  if (!d.cCosto.trim() && f.cCosto.trim()) d = { ...d, cCosto: f.cCosto.trim() };
  return d === f.detalle ? f : { ...f, detalle: d };
}

/** Valores del detalle: IVA, retenciones, Total neto (= valor del anticipo) y Neto más IVA. */
export function calcularDetalle(d) {
  const { pct, valores, autRet } = calcularForm(d);
  return { pct, autRet, ...valores, netoMasIva: redondear(valores.neto + valores.iva) };
}

/** Errores del detalle, con clave "det.<campo>" para no chocar con los del encabezado. */
export function validarDetalle(d) {
  const e = {};
  if (!d.cCosto.trim()) e['det.cCosto'] = 'Selecciona el centro de costo.';
  if (!gastoAnticipo(d.codGasto)) e['det.codGasto'] = 'Selecciona el código de gasto.';
  if (!d.idTercero.trim()) e['det.idTercero'] = 'Ingresa el id. del tercero.';
  else if (!buscarTercero(d.idTercero)) e['det.idTercero'] = 'No existe un tercero con ese id.';
  if (aNumero(d.valorNeto) <= 0) e['det.valorNeto'] = 'El valor neto debe ser mayor que cero.';
  return e;
}

/** Formulario vacío: el del comprobante con el detalle del anticipo. */
export const formularioAnticipo = (hoy, hora = '') => ({ ...formularioInicial(hoy, hora), detalle: detalleInicial() });

/** Errores del comprobante más los del detalle. */
export const validarAnticipo = (f) => ({ ...validarFormulario(f), ...validarDetalle(f.detalle) });

/**
 * Siguiente número de CE (10 dígitos) a partir de los registros existentes.
 * @param {RegistroAnticipo[]} registros
 */
export function siguienteNumeroAnticipo(registros) {
  const max = registros.filter((r) => r.trns === 'CE').reduce((m, r) => Math.max(m, Number(r.numero) || 0), 0);
  return String(max + 1).padStart(10, '0');
}

/**
 * Registro CE del anticipo a partir del formulario ya validado. Nace sin aplicar; el valor
 * entregado es el Total neto del detalle, que se guarda junto al registro. Lleva además todos
 * los campos del comprobante (los de construirComprobante), para poder editarlo después.
 */
export function construirAnticipo(f, numero) {
  const d = f.detalle;
  const g = gastoAnticipo(d.codGasto);
  const c = calcularDetalle(d);
  return {
    ...construirComprobante(f, numero),
    trns: 'CE',
    observaciones: f.observaciones,
    prefijoTrans: f.prefijoTrans,
    idTrans: f.idTrans,
    anticipo: c.total,
    aplicado: 0,
    detalle: {
      item: 1,
      idSede: d.idSede,
      cCosto: d.cCosto.trim(),
      codGasto: g.codGasto,
      gasto: g.gasto,
      egrCont: g.egrCont,
      naturaleza: g.naturaleza,
      idTercero: d.idTercero.trim(),
      idImportacion: d.idImportacion,
      valorNeto: c.neto,
      ivaPct: c.pct.iva,
      retefuentePct: c.pct.retefuente,
      reteicaPct: c.pct.reteica,
      reteivaPct: c.pct.reteiva,
      autRet: c.autRet,
      totalNeto: c.total,
    },
  };
}

// ── Editar anticipo ─────────────────────────────────────────────────────────────────

/** Un anticipo se puede editar mientras no esté anulado y ningún documento por pagar lo haya aplicado. */
export const anticipoEditable = (fila) => fila.aplicaciones.length === 0 && fila.estado !== 'anulado';

/**
 * Formulario precargado con un anticipo (modo edición). Los de ejemplo no traen detalle: se
 * arma uno con el valor del anticipo como valor neto y sin impuestos, así el Total neto
 * coincide con lo entregado. Lo que el registro no trae queda vacío y se pide al guardar.
 * @param {RegistroAnticipo & { detalle?: object }} r
 * @param {string} hoy 'YYYY-MM-DD'
 */
export function formularioDesdeAnticipo(r, hoy, hora = '') {
  const f = formularioDesdeComprobante(r, hoy, hora);
  const detalle = r.detalle
    ? formDesdeItem(r.detalle, { sede: r.detalle.idSede })
    : {
      ...detalleInicial({ cCosto: r.cCosto ?? '', idTercero: r.idTercero }),
      valorNeto: String(r.anticipo),
      tipoIva: '00', tipoRtfn: '00', tipoReteica: '00', tipoReteiva: '00',
    };
  return { ...f, detalle };
}

/**
 * Lista nueva con el anticipo editado en su lugar (conserva número y lo ya aplicado).
 * @param {RegistroAnticipo[]} registros
 */
export function actualizarAnticipo(registros, numero, f) {
  return registros.map((r) => (r.trns === 'CE' && r.numero === numero
    ? { ...construirAnticipo(f, numero), aplicado: r.aplicado }
    : r));
}

// ── Anular anticipo ─────────────────────────────────────────────────────────────────

/** Mismo criterio que editar: solo se anula un anticipo vigente que nadie ha aplicado. */
export const anticipoAnulable = anticipoEditable;

/**
 * Lista nueva con el anticipo marcado como anulado (no se borra: queda en la lista con su
 * motivo, para auditoría). Exige motivo; un anticipo ya anulado o aplicado no cambia.
 * @param {RegistroAnticipo[]} registros
 * @param {string} numero
 * @param {{ motivo: string, fecha: string }} anulacion fecha 'YYYY-MM-DD'
 */
export function anularAnticipo(registros, numero, { motivo, fecha }) {
  const texto = String(motivo ?? '').trim();
  if (!texto) return registros;
  const fila = listarAnticipos(registros).find((f) => f.numero === numero);
  if (!fila || !anticipoAnulable(fila)) return registros;
  return registros.map((r) => (r.trns === 'CE' && r.numero === numero
    ? { ...r, anulado: true, motivoAnulacion: texto, fechaAnulacion: fecha }
    : r));
}

// ── Ver detalle ─────────────────────────────────────────────────────────────────────

/**
 * Lo que muestra el modal "Ver detalle" de un anticipo: la fila de su detalle (gasto, valor
 * neto, IVA, retenciones y total neto), sus aplicaciones y los totales (anticipo, aplicado,
 * pendiente). Los anticipos de ejemplo no traen detalle: se muestra el mismo que abre Editar
 * (su valor como valor neto, sin impuestos).
 * @param {FilaAnticipo & { detalle?: object }} fila
 */
export function detalleAnticipo(fila) {
  const d = formularioDesdeAnticipo(fila, fila.fecha).detalle;
  const c = calcularDetalle(d);
  const g = gastoAnticipo(d.codGasto);
  const detalle = [{
    item: 1,
    codGasto: d.codGasto,
    gasto: g?.gasto ?? '',
    cCosto: d.cCosto,
    valorNeto: c.neto,
    iva: c.iva,
    retenciones: redondear(c.retefuente + c.reteica + c.reteiva),
    totalNeto: c.total,
  }];
  const aplicaciones = fila.aplicaciones.map((a, i) => ({
    item: i + 1, numero: a.numero, fecha: a.fecha, concepto: a.concepto, aplicado: a.aplicado,
  }));
  return {
    detalle,
    aplicaciones,
    totales: { anticipo: fila.anticipo, aplicado: fila.aplicadoTotal, pendiente: fila.pendiente },
  };
}
