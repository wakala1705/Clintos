// Formulario "Agregar ítem" de un documento por pagar — lógica pura (sin React),
// probada en __tests__/itemDocumento.test.mjs. Los catálogos son de ejemplo (sin backend).
import { calcularItem } from './calculos.js';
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
export const TIPOS_RETECREE = { '00': 0, '01': 0.4 };
// Las categorías de reteica / reteiva vienen del tercero.
export const CAT_RETEICA = { '00': 0, '01': 0.966 };
export const CAT_RETEIVA = { '00': 0, '01': 15 };

const aOptions = (tipos) => Object.entries(tipos).map(([value, pct]) => ({ value, label: `${value} · ${pct}%` }));
export const IVA_OPTIONS = aOptions(TIPOS_IVA);
export const RETEFUENTE_OPTIONS = aOptions(TIPOS_RETEFUENTE);
export const RETECREE_OPTIONS = aOptions(TIPOS_RETECREE);

export const gastoPorCodigo = (cod) => GASTOS.find((g) => g.codGasto === cod) ?? null;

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
    ...datosTercero(idTercero),
    idImportacion: 'NA',
    valorNeto: '',
    tipoIva: '00',
    tipoRtfn: '00',
    tipoRtcree: '00',
    descuento: '',
  };
}

/** Cambia el tercero y trae sus datos tributarios. */
export const aplicarTerceroItem = (form, id) => ({ ...form, idTercero: id, ...datosTercero(id) });

/** Porcentajes y valores calculados a partir del formulario. */
export function calcularForm(form) {
  const autRet = form.autorretenedor === 'Sí';
  const pct = {
    iva: TIPOS_IVA[form.tipoIva] ?? 0,
    retefuente: TIPOS_RETEFUENTE[form.tipoRtfn] ?? 0,
    retecree: TIPOS_RETECREE[form.tipoRtcree] ?? 0,
    reteica: CAT_RETEICA[form.catReteica] ?? 0,
    reteiva: CAT_RETEIVA[form.catReteiva] ?? 0,
  };
  const valores = calcularItem({
    valorNeto: aNumero(form.valorNeto),
    ivaPct: pct.iva,
    descuento: aNumero(form.descuento),
    retefuentePct: pct.retefuente,
    retecreePct: pct.retecree,
    reteicaPct: pct.reteica,
    reteivaPct: pct.reteiva,
    sobretasaPct: 0,
    autRet,
  });
  return { pct, valores, autRet };
}

/** @returns {Record<string, string>} mensaje por campo con error (vacío = válido) */
export function validarItem(form) {
  const e = {};
  if (!form.cCosto.trim()) e.cCosto = 'Ingresa el centro de costo.';
  if (!gastoPorCodigo(form.codGasto)) e.codGasto = 'Selecciona el código de gasto.';
  if (form.esDiferido && !form.codDiferido) e.codDiferido = 'Selecciona el código diferido.';
  if (form.manejoActivoFijo && !form.noActivo) e.noActivo = 'Selecciona el activo.';
  if (!form.idTercero.trim()) e.idTercero = 'Ingresa el id. del tercero.';
  else if (!buscarTercero(form.idTercero)) e.idTercero = 'No existe un tercero con ese id.';
  const neto = aNumero(form.valorNeto);
  if (neto <= 0) e.valorNeto = 'El valor neto debe ser mayor que cero.';
  else if (aNumero(form.descuento) > neto) e.descuento = 'El descuento no puede superar el valor neto.';
  return e;
}

/** Ítem con la misma forma que los del catálogo (ver mockCatalogo.js). */
export function construirItem(form, numeroItem) {
  const g = gastoPorCodigo(form.codGasto);
  const { pct, autRet } = calcularForm(form);
  return {
    item: numeroItem,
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
    retecreePct: pct.retecree,
    reteicaPct: pct.reteica,
    reteivaPct: pct.reteiva,
    sobretasaPct: 0,
    autRet,
    codDiferido: form.esDiferido ? form.codDiferido : '',
    noActivo: form.manejoActivoFijo ? form.noActivo : '',
    noAdicion: form.manejoActivoFijo ? form.noAdicion : '',
    idTercero: form.idTercero.trim(),
    idImportacion: form.idImportacion,
  };
}

/** Código de un tipo de impuesto a partir de su porcentaje ('00' si no coincide). */
const codigoDePct = (tipos, pct) => Object.keys(tipos).find((k) => tipos[k] === pct) ?? '00';

/** Formulario precargado con un ítem existente (inverso de construirItem). */
export function formDesdeItem(item, doc = {}) {
  const idTercero = item.idTercero ?? doc.idTercero ?? '';
  return {
    ...itemInicial(doc),
    idSede: doc.sede ?? '01',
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
    tipoRtcree: codigoDePct(TIPOS_RETECREE, item.retecreePct ?? 0),
    descuento: item.descuento ? String(item.descuento) : '',
  };
}

/** Lista nueva con el ítem de ese número reemplazado (conserva los campos que el formulario no toca). */
export const reemplazarItem = (items, nuevo) => items.map((it) => (it.item === nuevo.item ? { ...it, ...nuevo } : it));

/** Lista nueva sin ese ítem y con los restantes renumerados desde 1. */
export const quitarItem = (items, numero) => items
  .filter((it) => it.item !== numero)
  .map((it, i) => ({ ...it, item: i + 1 }));
