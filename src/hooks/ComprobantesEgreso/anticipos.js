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
import { ESTADO_LABEL, ESTADO_TONE } from './mockComprobantes.js';
import { FILTROS_INICIALES as FILTROS_COMPROBANTES } from './filtros.js';

export { REGISTROS_ANTICIPOS, ESTADO_LABEL, ESTADO_TONE };

/**
 * @typedef {import('../DocumentosPorPagar/anticipos.js').RegistroAnticipo} RegistroAnticipo
 * @typedef {'activo' | 'contabilizado'} EstadoAnticipo
 * @typedef {RegistroAnticipo & {
 *   aplicaciones: RegistroAnticipo[], aplicadoTotal: number, pendiente: number, estado: EstadoAnticipo,
 * }} FilaAnticipo
 */

// Un anticipo tiene los mismos dos estados que un comprobante de egreso (activo y
// contabilizado, con sus mismas etiquetas y tonos). Lo aplicado y el saldo no son un estado:
// salen de los DP que lo cruzan (columnas Aplicado / Pendiente).
export const ESTADO_FILTER_OPTIONS = [
  { value: 'todos', label: 'Todos' },
  ...Object.entries(ESTADO_LABEL).map(([value, label]) => ({ value, label })),
];

// Bandera de aplicación de un anticipo (columna "Aplicación" de la tabla, mismo criterio
// que la bandera "Pago" de Documentos por pagar):
//   - sin-detalle: el anticipo no tiene ítems (vale 0), no hay nada que aplicar. Ámbar: es algo
//                  por resolver (sin ítems no se puede contabilizar).
//   - sin:         tiene detalle pero ningún DP lo ha cruzado.
//   - parcial:     hay aplicaciones, pero queda saldo pendiente.
//   - aplicado:    las aplicaciones cubren el anticipo.
export const APLICACION_LABEL = { 'sin-detalle': 'Sin detalle', sin: 'Sin aplicaciones', parcial: 'Parcial', aplicado: 'Aplicado' };
export const APLICACION_TONE = { 'sin-detalle': 'warn', sin: 'neutral', parcial: 'warn', aplicado: 'success' };

/** @param {FilaAnticipo} fila @returns {'sin-detalle'|'sin'|'parcial'|'aplicado'} */
export function estadoAplicacion(fila) {
  if (itemsAnticipo(fila).length === 0) return 'sin-detalle';
  if (fila.aplicaciones.length === 0) return 'sin';
  return fila.pendiente > 0 ? 'parcial' : 'aplicado';
}

// Mismos filtros que Comprobantes de egreso (búsqueda por campo, chips de estado y el popover
// "Filtros": año, sede, centro de costo, cuenta, pago electrónico y "Solo del día"), así la
// barra reutiliza ComprobantesMasFiltros y contarFiltrosAvanzados/hayFiltrosActivos.
export const FILTROS_INICIALES = FILTROS_COMPROBANTES;

// Campos del buscador: los de un comprobante, sin N° factura proveedor (un anticipo no
// paga facturas). "Número" también encuentra el anticipo por el N° de sus aplicaciones (DP).
export const CAMPO_BUSQUEDA_OPTIONS = [
  { value: 'numero', label: 'Número' },
  { value: 'tercero', label: 'Tercero' },
  { value: 'noCheque', label: 'N° cheque' },
  { value: 'concepto', label: 'Concepto' },
];

/**
 * Una fila por anticipo (CE), con sus aplicaciones (DP) y el saldo. Más recientes primero.
 * Los anulados no se listan: el registro queda (con su motivo, para auditoría) pero no se ve.
 * @param {RegistroAnticipo[]} [registros]
 * @returns {FilaAnticipo[]}
 */
export function listarAnticipos(registros = REGISTROS_ANTICIPOS) {
  return registros
    .filter((r) => r.trns === 'CE' && !r.anulado)
    .map((r) => {
      const aplicaciones = registros
        .filter((x) => x.trns === 'DP' && x.anticipoRef === r.numero && x.idTercero === r.idTercero)
        .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.numero.localeCompare(b.numero));
      const aplicadoTotal = redondear(aplicaciones.reduce((s, x) => s + x.aplicado, 0));
      const pendiente = redondear(r.anticipo - aplicadoTotal);
      // Sin estado guardado = contabilizado, igual que en Documentos por pagar (anticipoAplicable):
      // los creados en la app nacen con estado 'activo' (construirComprobante).
      /** @type {EstadoAnticipo} */
      const estado = r.estado === 'activo' ? 'activo' : 'contabilizado';
      return { ...r, aplicaciones, aplicadoTotal, pendiente, estado };
    })
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.numero.localeCompare(a.numero));
}

const normalizar = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function textoDelCampo(f, campo) {
  switch (campo) {
    case 'tercero': return `${f.idTercero} ${f.razonSocial}`;
    case 'noCheque': return String(f.noCheque ?? '');
    case 'concepto': return f.concepto;
    default: return [f.numero, ...f.aplicaciones.map((a) => a.numero)].join(' ');
  }
}

/**
 * Mismos criterios que filtrarComprobantes: texto en el campo elegido (sin tildes ni
 * mayúsculas), estado y los filtros avanzados. `omitir: 'estado'` ignora el estado (para
 * contar los chips).
 * @param {FilaAnticipo[]} filas
 * @param {typeof FILTROS_INICIALES} f
 * @param {string} hoy 'YYYY-MM-DD' (para "Solo del día")
 * @param {'estado'} [omitir]
 */
export function filtrarAnticipos(filas, f, hoy, omitir) {
  const q = normalizar(f.query.trim());
  return filas.filter((a) => {
    if (q && !normalizar(textoDelCampo(a, f.campoBusqueda)).includes(q)) return false;
    if (omitir !== 'estado' && f.estado !== 'todos' && a.estado !== f.estado) return false;
    if (f.anio !== 'todos' && !a.fecha.startsWith(f.anio)) return false;
    if (f.sede !== 'todos' && a.sede !== f.sede) return false;
    if (f.cCosto !== 'todos' && a.cCosto !== f.cCosto) return false;
    if (f.idCuenta !== 'todos' && a.ctaDesembolso !== f.idCuenta) return false;
    if (f.pagoElectronico !== 'todos' && Boolean(a.pagoElectronico) !== (f.pagoElectronico === 'si')) return false;
    if (f.delDia && a.fecha !== hoy) return false;
    return true;
  });
}

/**
 * Conteo de cada chip de estado sobre filas ya filtradas por texto.
 * @param {FilaAnticipo[]} filas
 */
export const contarPorEstado = (filas) => ({
  todos: filas.length,
  activo: filas.filter((f) => f.estado === 'activo').length,
  contabilizado: filas.filter((f) => f.estado === 'contabilizado').length,
});

/**
 * Totales de las filas: entregado, aplicado y saldo (= entregado − aplicado).
 * @param {FilaAnticipo[]} filas
 */
export function totalesAnticipos(filas) {
  const anticipos = redondear(filas.reduce((s, f) => s + f.anticipo, 0));
  const aplicados = redondear(filas.reduce((s, f) => s + f.aplicadoTotal, 0));
  return { cantidad: filas.length, anticipos, aplicados, saldo: redondear(anticipos - aplicados) };
}

// ── Nuevo anticipo ──────────────────────────────────────────────────────────────────
// Igual que un comprobante de egreso: el wizard crea solo el encabezado (el formulario de
// "Nuevo comprobante de egreso") y el detalle se agrega después, ítem por ítem, desde "Ver
// detalle". Cada ítem es el registro "Adicionando nuevo registro" del sistema anterior (gasto,
// tercero, valor neto e impuestos); el valor del anticipo es la suma de sus Total neto. Los
// impuestos se calculan con la misma lógica que el ítem de Documentos por pagar (itemDocumento.js).

// Conceptos del encabezado de un anticipo: solo de anticipos (los del comprobante de egreso
// — pagos de honorarios, servicios públicos… — no aplican). Siguen los tipos de anticipo de
// los gastos E1330 de abajo, en orden alfabético. Un concepto guardado que no esté aquí (los
// anticipos de ejemplo) lo sigue ofreciendo el formulario al editar.
export const CONCEPTO_ANTICIPO_OPTIONS = [
  'Anticipo a contratistas',
  'Anticipo a empleados para gastos de viaje',
  'Anticipo a médicos',
  'Anticipo a proveedores',
  'Anticipo a trabajadores',
  'Anticipo exámenes apoyo diagnóstico',
  'Anticipos otros',
].map((c) => ({ value: c, label: c }));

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
 * Formulario de un ítem vacío: arranca en "Anticipo a proveedores" y con el tercero (y sus impuestos) indicado.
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

/** Cambia el tercero del ítem: trae sus datos tributarios e impuestos por defecto. */
export const aplicarTerceroDetalle = aplicarTerceroItem;

/** Valores de un ítem: IVA, retenciones, Total neto y Neto más IVA. */
export function calcularDetalle(d) {
  const { pct, valores, autRet } = calcularForm(d);
  return { pct, autRet, ...valores, netoMasIva: redondear(valores.neto + valores.iva) };
}

/** Errores del formulario de un ítem, con clave "det.<campo>". */
export function validarDetalle(d) {
  const e = {};
  if (!d.cCosto.trim()) e['det.cCosto'] = 'Selecciona el centro de costo.';
  if (!gastoAnticipo(d.codGasto)) e['det.codGasto'] = 'Selecciona el código de gasto.';
  if (!d.idTercero.trim()) e['det.idTercero'] = 'Ingresa el id. del tercero.';
  else if (!buscarTercero(d.idTercero)) e['det.idTercero'] = 'No existe un tercero con ese id.';
  if (aNumero(d.valorNeto) <= 0) e['det.valorNeto'] = 'El valor neto debe ser mayor que cero.';
  return e;
}

/** Formulario vacío del encabezado: el mismo de un comprobante de egreso. */
export const formularioAnticipo = (hoy, hora = '') => formularioInicial(hoy, hora);

/** El encabezado se valida igual que un comprobante de egreso. */
export const validarAnticipo = (f) => validarFormulario(f);

/**
 * Siguiente número de CE (10 dígitos) a partir de los registros existentes.
 * @param {RegistroAnticipo[]} registros
 */
export function siguienteNumeroAnticipo(registros) {
  const max = registros.filter((r) => r.trns === 'CE').reduce((m, r) => Math.max(m, Number(r.numero) || 0), 0);
  return String(max + 1).padStart(10, '0');
}

/**
 * Registro CE del anticipo a partir del encabezado ya validado. Nace sin detalle (valor 0) y
 * sin aplicar, como un comprobante recién creado. Lleva todos los campos del comprobante (los
 * de construirComprobante), para poder editarlo después.
 */
export function construirAnticipo(f, numero) {
  return {
    ...construirComprobante(f, numero),
    trns: 'CE',
    observaciones: f.observaciones,
    prefijoTrans: f.prefijoTrans,
    idTrans: f.idTrans,
    anticipo: 0,
    aplicado: 0,
    detalles: [],
  };
}

// ── Detalle (ítems) ─────────────────────────────────────────────────────────────────

/** Ítem guardado a partir de su formulario ya validado. */
export function construirItemAnticipo(d, item) {
  const g = gastoAnticipo(d.codGasto);
  const c = calcularDetalle(d);
  return {
    item,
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
  };
}

/**
 * Ítems del anticipo. Los de ejemplo no traen detalle: se muestra uno con su valor como valor
 * neto y sin impuestos, así el Total neto coincide con lo entregado. Los guardados antes con
 * un único `detalle` se leen como un ítem.
 * @param {RegistroAnticipo & { detalles?: object[], detalle?: object }} r
 */
export function itemsAnticipo(r) {
  if (r.detalles) return r.detalles;
  if (r.detalle) return [{ ...r.detalle, item: 1 }];
  const d = {
    ...detalleInicial({ cCosto: r.cCosto ?? '', idTercero: r.idTercero }),
    valorNeto: String(r.anticipo),
    tipoIva: '00', tipoRtfn: '00', tipoReteica: '00', tipoReteiva: '00',
  };
  return [construirItemAnticipo(d, 1)];
}

/** Formulario precargado con un ítem guardado (Editar ítem). */
export const formularioDesdeItemAnticipo = (it) => formDesdeItem(it, { sede: it.idSede });

/**
 * Formulario de un ítem nuevo: tercero y centro de costo del encabezado del anticipo.
 * @param {RegistroAnticipo & { cCosto?: string }} r
 */
export const nuevoItemAnticipo = (r) => detalleInicial({ cCosto: r.cCosto ?? '', idTercero: r.idTercero });

// Anticipo con otros ítems: se renumeran y su valor pasa a ser la suma de los Total neto.
function conItems(r, items) {
  const { detalle: _viejo, ...resto } = r;
  const detalles = items.map((it, i) => ({ ...it, item: i + 1 }));
  return { ...resto, detalles, anticipo: redondear(detalles.reduce((s, it) => s + it.totalNeto, 0)) };
}

/** Anticipo nuevo con el ítem agregado al final. */
export const agregarItemAnticipo = (r, d) => {
  const items = itemsAnticipo(r);
  return conItems(r, [...items, construirItemAnticipo(d, items.length + 1)]);
};

/** Anticipo nuevo con el ítem `item` reemplazado (mismo número). */
export const reemplazarItemAnticipo = (r, item, d) => conItems(
  r,
  itemsAnticipo(r).map((it) => (it.item === item ? construirItemAnticipo(d, item) : it)),
);

/** Anticipo nuevo sin el ítem `item` (los siguientes se renumeran). */
export const eliminarItemAnticipo = (r, item) => conItems(r, itemsAnticipo(r).filter((it) => it.item !== item));

/**
 * Lista nueva con el registro CE `r` en el lugar del de su mismo número.
 * @param {RegistroAnticipo[]} registros
 */
export const reemplazarAnticipo = (registros, r) => registros
  .map((x) => (x.trns === 'CE' && x.numero === r.numero ? r : x));

// ── Editar anticipo ─────────────────────────────────────────────────────────────────

/**
 * Por qué un anticipo no admite cambios en encabezado ni detalle (para el `title` del botón
 * deshabilitado); undefined si los admite. Como un comprobante: contabilizado ya no cambia; y
 * tampoco uno que algún documento por pagar ya aplicó.
 * @param {FilaAnticipo} fila
 */
export function motivoNoEditableAnticipo(fila) {
  if (fila.estado === 'contabilizado') return 'Un anticipo contabilizado no admite cambios';
  if (fila.aplicaciones.length > 0) return 'El anticipo ya tiene aplicaciones';
  return undefined;
}

/** @param {FilaAnticipo} fila */
export const anticipoEditable = (fila) => !motivoNoEditableAnticipo(fila);

// ── Contabilizar ────────────────────────────────────────────────────────────────────

/**
 * Por qué no se puede contabilizar (para el `title` del botón deshabilitado); undefined si se
 * puede: tiene que estar activo y tener al menos un ítem de detalle (como un comprobante).
 * @param {FilaAnticipo} fila
 */
export function motivoNoContabilizableAnticipo(fila) {
  if (fila.estado === 'contabilizado') return 'El anticipo ya está contabilizado';
  if (itemsAnticipo(fila).length === 0) return 'Agrega al menos un detalle para contabilizar';
  return undefined;
}

/**
 * Por qué no se puede imprimir (para el `title` del botón deshabilitado); undefined si se
 * puede: solo se imprime un anticipo contabilizado.
 * @param {FilaAnticipo} fila
 */
export function motivoNoImprimibleAnticipo(fila) {
  if (fila.estado !== 'contabilizado') return 'Contabiliza el anticipo para poder imprimirlo';
  return undefined;
}

/**
 * Registro CE contabilizado: cambio definitivo, después ya no admite cambios. Uno ya
 * contabilizado se devuelve igual.
 * @param {RegistroAnticipo} r
 */
export const contabilizarAnticipo = (r) => (r.estado === 'contabilizado' ? r : { ...r, estado: 'contabilizado' });

/**
 * Formulario del encabezado precargado con un anticipo (modo edición). Lo que el registro no
 * trae queda vacío y se pide al guardar.
 * @param {RegistroAnticipo} r
 * @param {string} hoy 'YYYY-MM-DD'
 */
export const formularioDesdeAnticipo = (r, hoy, hora = '') => formularioDesdeComprobante(r, hoy, hora);

/**
 * Anticipo con el encabezado editado: conserva número, detalle, valor y lo ya aplicado.
 * @param {RegistroAnticipo} r
 */
export function actualizarEncabezadoAnticipo(r, f) {
  return {
    ...construirAnticipo(f, r.numero),
    detalles: itemsAnticipo(r), anticipo: r.anticipo, aplicado: r.aplicado, estado: r.estado ?? 'activo',
  };
}

/**
 * Lista nueva con el encabezado del anticipo editado en su lugar.
 * @param {RegistroAnticipo[]} registros
 */
export function actualizarAnticipo(registros, numero, f) {
  return registros.map((r) => (r.trns === 'CE' && r.numero === numero ? actualizarEncabezadoAnticipo(r, f) : r));
}

// ── Anular anticipo ─────────────────────────────────────────────────────────────────

/** Solo se anula un anticipo que nadie ha aplicado (esté activo o contabilizado). */
export const anticipoAnulable = (fila) => fila.aplicaciones.length === 0;

/**
 * Lista nueva con el anticipo marcado como anulado: no se borra (queda con su motivo, para
 * auditoría) pero sale de la lista. Exige motivo; un anticipo ya anulado o aplicado no cambia.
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
 * Lo que muestra el modal "Ver detalle" de un anticipo: sus ítems (gasto, valor neto, IVA,
 * retenciones y total neto), sus aplicaciones y los totales (anticipo, aplicado, pendiente).
 * @param {FilaAnticipo & { detalles?: object[] }} fila
 */
export function detalleAnticipo(fila) {
  const detalle = itemsAnticipo(fila).map((it) => {
    const c = calcularDetalle(formularioDesdeItemAnticipo(it));
    return {
      item: it.item,
      codGasto: it.codGasto,
      gasto: gastoAnticipo(it.codGasto)?.gasto ?? it.gasto ?? '',
      cCosto: it.cCosto,
      valorNeto: c.neto,
      iva: c.iva,
      retenciones: redondear(c.retefuente + c.reteica + c.reteiva),
      totalNeto: c.total,
    };
  });
  const aplicaciones = fila.aplicaciones.map((a, i) => ({
    item: i + 1, numero: a.numero, fecha: a.fecha, concepto: a.concepto, aplicado: a.aplicado,
  }));
  return {
    detalle,
    aplicaciones,
    totales: { anticipo: fila.anticipo, aplicado: fila.aplicadoTotal, pendiente: fila.pendiente },
  };
}
