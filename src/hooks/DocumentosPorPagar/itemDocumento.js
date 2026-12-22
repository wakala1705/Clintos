// Formulario "Agregar ítem" de un documento por pagar — lógica pura (sin React),
// probada en __tests__/itemDocumento.test.mjs. Los catálogos son de ejemplo (sin backend).
import { calcularItem, redondear } from './calculos.js';
import { buscarTercero } from './nuevoDocumento.js';

export const SEDE_ITEM_OPTIONS = [{ value: '01', label: 'Principal' }];

// Código de gasto: trae su cuenta de egreso, la cuenta del gasto y la naturaleza (solo lectura).
export const GASTOS = [
  { codGasto: '1053801', gasto: 'Mantenimiento Construcciones y Edificaciones (compras)', egrCont: 'E5105', cuentaGasto: '51054507', naturaleza: 1 },
  { codGasto: '1053503', gasto: 'Servicios de Asistencia Técnica', egrCont: 'E5105', cuentaGasto: '51051003', naturaleza: 1 },
  { codGasto: '1053502', gasto: 'Energía eléctrica', egrCont: 'E5135', cuentaGasto: '51353501', naturaleza: 1 },
  { codGasto: '1053101', gasto: 'Servicio de aseo', egrCont: 'E5135', cuentaGasto: '51353101', naturaleza: 1 },
  { codGasto: '1010201', gasto: 'Material médico quirúrgico', egrCont: 'E6135', cuentaGasto: '61350201', naturaleza: 1 },
  { codGasto: '1020301', gasto: 'Papelería y útiles de oficina', egrCont: 'E5195', cuentaGasto: '51959501', naturaleza: 1 },
];

export const CODIGOS_DIFERIDO = ['DF-12 · 12 meses', 'DF-24 · 24 meses', 'DF-36 · 36 meses'].map((v) => ({ value: v.slice(0, 5), label: v }));
export const ACTIVOS = ['AF-00001', 'AF-00002', 'AF-00003'].map((v) => ({ value: v, label: v }));
export const ADICIONES = ['01', '02', '03'].map((v) => ({ value: v, label: v }));
export const IMPORTACIONES = [{ value: 'NA', label: 'No Aplica' }, { value: 'IMP-001', label: 'IMP-001 · Importación nacional' }];

// Tipos de impuesto: código → porcentaje.
export const TIPOS_IVA = { '00': 0, '01': 5, '02': 19 };
export const TIPOS_RETEFUENTE = { '00': 0, '01': 2.5, '02': 6, '03': 11 };
// Reteica / reteiva: el tipo arranca en la categoría del tercero y se puede cambiar en el ítem.
export const CAT_RETEICA = { '00': 0, '01': 0.966 };
export const CAT_RETEIVA = { '00': 0, '01': 15 };

const aOptions = (tipos) => Object.entries(tipos).map(([value, pct]) => ({ value, label: `${String(pct).replace('.', ',')}%` }));
export const IVA_OPTIONS = aOptions(TIPOS_IVA);
export const RETEFUENTE_OPTIONS = aOptions(TIPOS_RETEFUENTE);
export const RETEICA_OPTIONS = aOptions(CAT_RETEICA);
export const RETEIVA_OPTIONS = aOptions(CAT_RETEIVA);

/** Tipos de reteica / reteiva por defecto: la categoría del tercero ('00' si no es una conocida). */
export const retencionesDeTercero = ({ catReteica, catReteiva }) => ({
  tipoReteica: catReteica in CAT_RETEICA ? catReteica : '00',
  tipoReteiva: catReteiva in CAT_RETEIVA ? catReteiva : '00',
});

/** Código de un tipo de impuesto a partir de su porcentaje ('00' si no coincide). */
const codigoDePct = (tipos, pct) => Object.keys(tipos).find((k) => tipos[k] === pct) ?? '00';

/** Tipos de IVA y retefuente por defecto: los que tiene asociados el tercero ('00' = 0% si no tiene o no existe). */
export function impuestosDeTercero(id) {
  const t = buscarTercero(id);
  return {
    tipoIva: codigoDePct(TIPOS_IVA, t?.ivaPct ?? 0),
    tipoRtfn: codigoDePct(TIPOS_RETEFUENTE, t?.retefuentePct ?? 0),
  };
}

export const gastoPorCodigo =(cod) => GASTOS.find((g) => g.codGasto === cod) ?? null;

/** Gastos que ofrece el selector: con "Filtrar por concepto" y un id, solo los que lo contengan. */
export function filtrarGastos(filtrar, porId) {
  const q = porId.trim();
  return filtrar && q ? GASTOS.filter((g) => g.codGasto.includes(q)) : GASTOS;
}

/** '1.234,50' / '1234.5' / '' → número (0 si no se entiende). */
export function aNumero(s) {
  const n = Number(String(s).replace(/\s/g, '').replace(/,/g, '.'));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** Datos del tercero que llenan el formulario; vacíos si el id no existe. */
export function datosTercero(id) {
  const t = buscarTercero(id);
  return {
    razonSocial: t?.razonSocial ?? '',
    contribuyente: t?.contribuyente ?? '',
    autorretenedor: t?.autorretenedor ?? '',
    catReteica: t?.catReteica ?? '',
    catReteiva: t?.catReteiva ?? '',
    actEcon: t?.actEcon ?? '',
  };
}

/** @param {{ idTercero?: string, cCosto?: string }} doc documento al que se agrega el ítem */
export function itemInicial(doc = {}) {
  const idTercero = doc.idTercero ?? '';
  const tercero = datosTercero(idTercero);
  return {
    idSede: doc.sede ?? '01',
    cia: '01',
    cCosto: doc.cCosto ?? '',
    filtrarConcepto: false,
    porIdGasto: '',
    codGasto: '',
    esDiferido: false,
    codDiferido: '',
    manejoActivoFijo: false,
    noActivo: '',
    noAdicion: '',
    idTercero,
    ...tercero,
    idImportacion: 'NA',
    valorNeto: '',
    ...impuestosDeTercero(idTercero),
    ...retencionesDeTercero(tercero),
    descuento: '',
    sobretasaPct: '',
  };
}

/** Cambia el tercero y trae sus datos tributarios; IVA, retefuente, reteica y reteiva vuelven a los del tercero. */
export function aplicarTerceroItem(form, id) {
  const tercero = datosTercero(id);
  return { ...form, idTercero: id, ...tercero, ...impuestosDeTercero(id), ...retencionesDeTercero(tercero) };
}

/** Porcentajes y valores calculados a partir del formulario. */
export function calcularForm(form) {
  const autRet = form.autorretenedor === 'Sí';
  const pct = {
    iva: TIPOS_IVA[form.tipoIva] ?? 0,
    retefuente: TIPOS_RETEFUENTE[form.tipoRtfn] ?? 0,
    reteica: CAT_RETEICA[form.tipoReteica] ?? 0,
    reteiva: CAT_RETEIVA[form.tipoReteiva] ?? 0,
    // Sobretasa: porcentaje digitado (no viene de un catálogo).
    sobretasa: aNumero(form.sobretasaPct),
  };
  const valores = calcularItem({
    valorNeto: aNumero(form.valorNeto),
    ivaPct: pct.iva,
    descuento: aNumero(form.descuento),
    retefuentePct: pct.retefuente,
    reteicaPct: pct.reteica,
    reteivaPct: pct.reteiva,
    sobretasaPct: pct.sobretasa,
    autRet,
  });
  return { pct, valores, autRet };
}

/** @returns {Record<string, string>} mensaje por campo con error (vacío = válido) */
export function validarItem(form) {
  const e = {};
  if (!form.cCosto.trim()) e.cCosto = 'Selecciona el centro de costo.';
  if (!gastoPorCodigo(form.codGasto)) e.codGasto = 'Selecciona el código de gasto.';
  if (form.esDiferido && !form.codDiferido) e.codDiferido = 'Selecciona el código diferido.';
  if (form.manejoActivoFijo && !form.noActivo) e.noActivo = 'Selecciona el activo.';
  if (!form.idTercero.trim()) e.idTercero = 'Ingresa el id. del tercero.';
  else if (!buscarTercero(form.idTercero)) e.idTercero = 'No existe un tercero con ese id.';
  const neto = aNumero(form.valorNeto);
  if (neto <= 0) e.valorNeto = 'El valor neto debe ser mayor que cero.';
  else if (aNumero(form.descuento) > neto) e.descuento = 'El descuento no puede superar el valor neto.';
  if (aNumero(form.sobretasaPct) > 100) e.sobretasaPct = 'La sobretasa no puede superar el 100%.';
  return e;
}

/** Ítem con la misma forma que los del catálogo (ver mockCatalogo.js). */
export function construirItem(form, numeroItem) {
  const g = gastoPorCodigo(form.codGasto);
  const { pct, autRet } = calcularForm(form);
  return {
    item: numeroItem,
    idSede: form.idSede,
    codGasto: g.codGasto,
    gasto: g.gasto,
    cia: form.cia,
    diferido: form.esDiferido,
    cCosto: form.cCosto.trim(),
    egrCont: g.egrCont,
    detalle: g.gasto,
    naturaleza: g.naturaleza,
    valorNeto: aNumero(form.valorNeto),
    ivaPct: pct.iva,
    descuento: aNumero(form.descuento),
    retefuentePct: pct.retefuente,
    // El ítem ya no maneja retecree: queda en 0 (también al editar uno que lo tuviera).
    retecreePct: 0,
    reteicaPct: pct.reteica,
    reteivaPct: pct.reteiva,
    sobretasaPct: pct.sobretasa,
    autRet,
    codDiferido: form.esDiferido ? form.codDiferido : '',
    noActivo: form.manejoActivoFijo ? form.noActivo : '',
    noAdicion: form.manejoActivoFijo ? form.noAdicion : '',
    idTercero: form.idTercero.trim(),
    idImportacion: form.idImportacion,
  };
}

/** Formulario precargado con un ítem existente (inverso de construirItem). */
export function formDesdeItem(item, doc = {}) {
  const idTercero = item.idTercero ?? doc.idTercero ?? '';
  return {
    ...itemInicial(doc),
    idSede: item.idSede ?? doc.sede ?? '01',
    cia: item.cia ?? '01',
    cCosto: item.cCosto ?? '',
    codGasto: item.codGasto ?? '',
    esDiferido: Boolean(item.diferido),
    codDiferido: item.codDiferido ?? '',
    manejoActivoFijo: Boolean(item.noActivo),
    noActivo: item.noActivo ?? '',
    noAdicion: item.noAdicion ?? '',
    idTercero,
    ...datosTercero(idTercero),
    idImportacion: item.idImportacion ?? 'NA',
    valorNeto: item.valorNeto ? String(item.valorNeto) : '',
    tipoIva: codigoDePct(TIPOS_IVA, item.ivaPct ?? 0),
    tipoRtfn: codigoDePct(TIPOS_RETEFUENTE, item.retefuentePct ?? 0),
    tipoReteica: codigoDePct(CAT_RETEICA, item.reteicaPct ?? 0),
    tipoReteiva: codigoDePct(CAT_RETEIVA, item.reteivaPct ?? 0),
    descuento: item.descuento ? String(item.descuento) : '',
    sobretasaPct: item.sobretasaPct ? String(item.sobretasaPct) : '',
  };
}

/** Lista nueva con el ítem de ese número reemplazado (conserva los campos que el formulario no toca). */
export const reemplazarItem = (items, nuevo) => items.map((it) => (it.item === nuevo.item ? { ...it, ...nuevo } : it));

/** Lista nueva sin ese ítem y con los restantes renumerados desde 1. */
export const quitarItem = (items, numero) => items
  .filter((it) => it.item !== numero)
  .map((it, i) => ({ ...it, item: i + 1 }));

/**
 * Formulario del ítem siguiente tras "Agregar y crear otro": arranca vacío, pero conserva
 * lo que casi siempre se repite entre ítems de una misma factura (sede, centro de costo,
 * importación y tercero, con sus impuestos por defecto).
 */
export function itemSiguiente(doc, anterior) {
  const base = itemInicial(doc);
  const conTercero = anterior.idTercero && anterior.idTercero !== base.idTercero
    ? aplicarTerceroItem(base, anterior.idTercero)
    : base;
  return {
    ...conTercero,
    idSede: anterior.idSede,
    cCosto: anterior.cCosto,
    idImportacion: anterior.idImportacion,
  };
}

/** Subtotal (neto + IVA) y deducciones (descuento + retenciones + sobretasa): subtotal − deducciones = total. */
export function resumenValores(v) {
  const subtotal = redondear(v.neto + v.iva);
  const deducciones = redondear(v.descuento + v.retefuente + (v.retecree ?? 0) + v.reteica + v.reteiva + v.sobretasa);
  return { subtotal, deducciones };
}

// Etiquetas legibles para los códigos de catálogo que se muestran de solo lectura.
// Un código desconocido se muestra tal cual (mejor el código que nada).
const NATURALEZAS = { 1: 'Débito', 2: 'Crédito' };
const CONTRIBUYENTES = { GC: 'Gran contribuyente', NR: 'No responsable de IVA', RC: 'Responsable de IVA' };
const NO_APLICA = new Set(['', 'NA', '00']);

export const etiquetaNaturaleza = (n) => NATURALEZAS[n] ?? (n == null ? '' : String(n));
export const etiquetaContribuyente = (c) => CONTRIBUYENTES[c] ?? c ?? '';
export const etiquetaActividad = (a) => (NO_APLICA.has(a ?? '') ? 'No aplica' : a);
/** Categoría de reteica/reteiva: su porcentaje ('00' = No aplica). */
export function etiquetaCategoria(tipos, cod) {
  const pct = tipos[cod];
  if (pct == null) return cod ?? '';
  return pct === 0 ? 'No aplica' : `${String(pct).replace('.', ',')}%`;
}
