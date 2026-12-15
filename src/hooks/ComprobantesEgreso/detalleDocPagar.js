// Formulario "Nuevo detalle / Editar ítem" de un documento por pagar (DP) dentro de un
// comprobante de egreso — lógica pura (sin React), probada en __tests__/detalleDocPagar.test.mjs.
// El DP se elige del catálogo de Documentos por pagar y de él se autollenan tercero,
// concepto, fecha y valores. Nunca muta: devuelve comprobantes/formularios nuevos.
import { DOCUMENTOS } from '../DocumentosPorPagar/mockCatalogo.js';
import { calcularTotales, redondear } from '../DocumentosPorPagar/calculos.js';
import { admiteCambios } from './estados.js';

export const PREFIJO_DP = 'DP';
// DP se elige del catálogo de Documentos por pagar; LQ (liquidación) aún no tiene catálogo: se digita.
export const PREFIJO_OPTIONS = [{ value: 'DP', label: 'DP' }, { value: 'LQ', label: 'LQ' }];
/** Clave única de un documento dentro del comprobante (el mismo número puede ser DP o LQ). */
export const claveDoc = (prefijo, numero) => `${prefijo}:${numero}`;
export const CTA_X_PAGAR_DEFECTO = '2.3.35.25.01';
// Datos de ejemplo (sin catálogo real de tipos de ajuste todavía).
export const TIPO_AJUSTE_OPTIONS = [
  { value: 'NA', label: 'NA' },
  { value: 'AJ-014', label: 'AJ-014 · Ajuste al peso' },
  { value: 'AJ-020', label: 'AJ-020 · Descuento comercial' },
];

/**
 * Valor numérico de un campo de texto ('' o inválido = 0). Acepta '1.234,50' (punto de miles,
 * coma decimal, como lo muestra formatMoneda) y '1234.5'.
 */
export const aNumero = (v) => {
  const t = String(v ?? '').replace(/\s/g, '');
  const n = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
  return Number.isFinite(n) ? n : 0;
};

/** Documentos del catálogo que se pueden pagar: solo los contabilizados (borrador no, pagado/anulado no). */
export function documentosPagables(documentos = DOCUMENTOS) {
  return documentos.filter((d) => d.estado === 'contabilizado');
}

/**
 * Los pagables de un tercero: un comprobante de egreso solo paga documentos del tercero al
 * que se le gira. Sin tercero (no debería pasar: el encabezado lo exige) no hay ninguno.
 */
export function documentosPagablesDeTercero(idTercero, documentos = DOCUMENTOS) {
  const id = String(idTercero ?? '').trim();
  return id ? documentosPagables(documentos).filter((d) => d.idTercero === id) : [];
}

export function buscarDocumento(numero, documentos = DOCUMENTOS) {
  return documentos.find((d) => d.numero === numero) ?? null;
}

/** Saldo del documento: total menos lo ya pagado con otros comprobantes de egreso. */
export function saldoDocumento(documento) {
  const total = calcularTotales(documento.items).total;
  const pagado = documento.comprobantes.reduce((s, c) => s + c.total, 0);
  return redondear(Math.max(0, total - pagado));
}

export const FORMULARIO_VACIO = {
  prefijo: 'DP', docNumero: '', idSede: '01',
  idTercero: '', razonSocial: '', tipoDoc: '', noDocumento: '', fechaPago: '', concepto: '', referencia: '',
  totalNeto: '', totalDocumento: '', ctaXPagar: CTA_X_PAGAR_DEFECTO,
  antProveedores: '0', valorPorAplicar: '0',
  valorPago: '', idTipoAjuste: 'NA', valorAjuste: '0', baseAjuste: '0', naturaleza: 1,
};

/** Formulario con los datos que trae un documento del catálogo (el pago propone el saldo). */
export function formularioDesdeDocumento(documento, base = FORMULARIO_VACIO) {
  const t = calcularTotales(documento.items);
  return {
    ...base,
    prefijo: 'DP',
    docNumero: documento.numero,
    idSede: documento.sede,
    idTercero: documento.idTercero,
    razonSocial: documento.razonSocial,
    tipoDoc: documento.tipoDoc,
    noDocumento: documento.noDocumento,
    fechaPago: documento.vence,
    concepto: documento.concepto,
    referencia: base.referencia,
    totalNeto: String(t.neto),
    totalDocumento: String(t.total),
    valorPago: String(saldoDocumento(documento)),
  };
}

/** Saldos derivados (no se escriben): saldo contable = total − anticipos; saldo = contable − por aplicar. */
export function saldosDe(form) {
  const saldoContable = redondear(aNumero(form.totalDocumento) - aNumero(form.antProveedores));
  const saldo = redondear(saldoContable - aNumero(form.valorPorAplicar));
  return { saldoContable, saldo };
}

/**
 * Formulario para editar una fila existente (la fila guarda lo que se editó). `lista` =
 * 'docsPorPagar' (DP) o 'liquidaciones' (LQ): cada una nombra sus campos distinto.
 */
export function formularioDesdeFila(fila, lista = 'docsPorPagar') {
  const lq = lista === 'liquidaciones';
  const numero = lq ? fila.liquidacion : fila.doc;
  const documento = lq ? null : buscarDocumento(numero);
  const base = documento
    ? formularioDesdeDocumento(documento)
    : { ...FORMULARIO_VACIO, prefijo: lq ? 'LQ' : 'DP', razonSocial: fila.tercero, concepto: fila.concepto ?? '' };
  return {
    ...base,
    ...(fila.form ?? {}),
    docNumero: numero,
    referencia: fila.referencia ?? '',
    valorPago: String(lq ? fila.valorPago : fila.pago),
    valorAjuste: String((lq ? fila.valorAjuste : fila.ajuste) ?? 0),
    idTipoAjuste: fila.idAjuste || 'NA',
  };
}

/**
 * @returns {Record<string,string>} errores por campo ({} = válido). `otrosDocs` = claves
 * (claveDoc) de los documentos ya usados por las demás filas del comprobante.
 */
export function validarDetalle(form, otrosDocs = []) {
  const e = {};
  const lq = form.prefijo === 'LQ';
  if (!form.docNumero.trim()) e.docNumero = lq ? 'Ingresa el número de la liquidación.' : 'Selecciona el documento por pagar.';
  else if (otrosDocs.includes(claveDoc(form.prefijo, form.docNumero))) e.docNumero = 'Este documento ya está en el comprobante.';
  if (!form.idSede.trim()) e.idSede = 'Indica la sede.';
  if (lq && !form.razonSocial.trim()) e.razonSocial = 'Indica el tercero.';
  const pago = aNumero(form.valorPago);
  const { saldo } = saldosDe(form);
  if (pago <= 0) e.valorPago = 'El valor a pagar debe ser mayor a 0.';
  else if (pago > saldo) e.valorPago = 'El valor a pagar no puede superar el saldo.';
  if (aNumero(form.valorAjuste) < 0) e.valorAjuste = 'El ajuste no puede ser negativo.';
  else if (aNumero(form.valorAjuste) > 0 && form.idTipoAjuste === 'NA') e.idTipoAjuste = 'Elige el tipo de ajuste.';
  return e;
}

/** Fila de `docsPorPagar` a partir del formulario (misma forma que los datos de ejemplo). */
export function construirFilaDocPagar(form, item) {
  return {
    item,
    doc: form.docNumero,
    saldo: saldosDe(form).saldo,
    tercero: form.razonSocial,
    referencia: form.referencia.trim(),
    pago: aNumero(form.valorPago),
    idAjuste: form.idTipoAjuste === 'NA' ? '' : form.idTipoAjuste,
    ajuste: aNumero(form.valorAjuste),
    form,
  };
}

/** Fila de `liquidaciones` a partir del formulario. */
export function construirFilaLiquidacion(form, item) {
  return {
    item,
    liquidacion: form.docNumero.trim(),
    saldo: saldosDe(form).saldo,
    tercero: form.razonSocial.trim(),
    concepto: form.concepto,
    referencia: form.referencia.trim(),
    valorPago: aNumero(form.valorPago),
    idAjuste: form.idTipoAjuste === 'NA' ? '' : form.idTipoAjuste,
    valorAjuste: aNumero(form.valorAjuste),
    form,
  };
}

const listaDe = (form) => (form.prefijo === 'LQ' ? 'liquidaciones' : 'docsPorPagar');
const construirFila = (form, item) => (form.prefijo === 'LQ' ? construirFilaLiquidacion(form, item) : construirFilaDocPagar(form, item));

/** Agrega una fila al final de la lista del prefijo (DP o LQ; item = siguiente). Contabilizado → igual. */
export function agregarFilaDocPagar(comprobante, form) {
  if (!admiteCambios(comprobante)) return comprobante;
  const lista = listaDe(form);
  const fila = construirFila(form, comprobante[lista].length + 1);
  return { ...comprobante, [lista]: [...comprobante[lista], fila] };
}

/** Reemplaza la fila `item` de la lista del prefijo. Contabilizado o item inexistente → igual. */
export function reemplazarFilaDocPagar(comprobante, item, form) {
  const lista = listaDe(form);
  if (!admiteCambios(comprobante) || !comprobante[lista].some((f) => f.item === item)) return comprobante;
  return {
    ...comprobante,
    [lista]: comprobante[lista].map((f) => (f.item === item ? construirFila(form, item) : f)),
  };
}
