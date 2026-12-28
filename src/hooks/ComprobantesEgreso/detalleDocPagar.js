// Formulario "Nuevo detalle / Editar ítem" de un documento por pagar (DP) dentro de un
// comprobante de egreso — lógica pura (sin React), probada en __tests__/detalleDocPagar.test.mjs.
// El DP se elige del catálogo de Documentos por pagar y de él se autollenan tercero,
// concepto, fecha y valores. Nunca muta: devuelve comprobantes/formularios nuevos.
// Las facturas siempre las pasa quien llama (useFacturasConPagos: el almacén compartido, con lo ya
// pagado); a propósito no hay un valor por defecto con las de ejemplo.
import { calcularTotales, redondear } from '../DocumentosPorPagar/calculos.js';
import { estadoPago } from '../DocumentosPorPagar/estadoPago.js';
import { sinDetalleHuerfano } from './eliminarDetalle.js';
import { admiteCambios } from './estados.js';

export const PREFIJO_DP = 'DP';
// DP se elige del catálogo de Documentos por pagar; LQ, del de liquidaciones (mockLiquidaciones.js, misma forma).
export const PREFIJO_OPTIONS = [{ value: 'DP', label: 'Documento' }, { value: 'LQ', label: 'Liquidación' }];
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

/**
 * Documentos del catálogo que se pueden pagar: contabilizados y con saldo (borrador y anulado
 * no; uno ya pagado del todo, tampoco).
 */
export function documentosPagables(documentos) {
  return documentos.filter((d) => d.estado === 'contabilizado' && saldoDocumento(d) > 0);
}

/**
 * Los pagables de un tercero: un comprobante de egreso solo paga documentos del tercero al
 * que se le gira. Sin tercero (no debería pasar: el encabezado lo exige) no hay ninguno.
 */
export function documentosPagablesDeTercero(idTercero, documentos) {
  const id = String(idTercero ?? '').trim();
  return id ? documentosPagables(documentos).filter((d) => d.idTercero === id) : [];
}

export function buscarDocumento(numero, documentos) {
  return documentos.find((d) => d.numero === numero) ?? null;
}

/**
 * Saldo del documento: el mismo de Documentos por pagar (estadoPago): total − anticipos
 * aplicados − lo ya pagado con otros comprobantes de egreso y caja menor.
 */
export function saldoDocumento(documento) {
  return estadoPago(documento).saldo;
}

export const FORMULARIO_VACIO = {
  prefijo: 'DP', docNumero: '', idSede: '01',
  idTercero: '', razonSocial: '', tipoDoc: '', noDocumento: '', fechaPago: '', concepto: '', referencia: '',
  totalNeto: '', totalDocumento: '', ctaXPagar: CTA_X_PAGAR_DEFECTO,
  antProveedores: '0', pagadoAntes: '0', valorPorAplicar: '0',
  valorPago: '', idTipoAjuste: 'NA', valorAjuste: '0', baseAjuste: '0', naturaleza: 1,
};

/** Formulario con los datos que trae un documento del catálogo (el pago propone el saldo). */
export function formularioDesdeDocumento(documento, base = FORMULARIO_VACIO) {
  const t = calcularTotales(documento.items);
  const pago = estadoPago(documento);
  return {
    ...base,
    prefijo: documento.clase === 'LQ' ? 'LQ' : 'DP',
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
    antProveedores: String(pago.anticipos),
    pagadoAntes: String(pago.pagado),
    valorPorAplicar: '0',
    valorPago: String(pago.saldo),
  };
}

/**
 * Saldos derivados (no se escriben): saldo contable = total − anticipos; saldo = contable −
 * pagado en otros comprobantes − por aplicar (nunca negativo). Es el tope de "Valor pago".
 */
export function saldosDe(form) {
  const saldoContable = redondear(aNumero(form.totalDocumento) - aNumero(form.antProveedores));
  const saldo = Math.max(0, redondear(saldoContable - aNumero(form.pagadoAntes) - aNumero(form.valorPorAplicar)));
  return { saldoContable, saldo };
}

/**
 * Formulario para editar una fila existente (la fila guarda lo que se editó). `lista` =
 * 'docsPorPagar' (DP) o 'liquidaciones' (LQ): cada una nombra sus campos distinto. El total, los
 * anticipos y lo ya pagado salen de la factura vigente, no de lo que guardó la fila: pudo recibir
 * otro pago después de agregarla. `documentos`: facturas y liquidaciones con sus pagos.
 */
export function formularioDesdeFila(fila, lista = 'docsPorPagar', documentos = []) {
  const lq = lista === 'liquidaciones';
  const numero = lq ? fila.liquidacion : fila.doc;
  const documento = buscarDocumento(numero, documentos);
  const base = documento
    ? formularioDesdeDocumento(documento)
    // Sin documento en el catálogo (uno de ejemplo que no está): el saldo que guardó la
    // fila hace de total, si no el saldo sería 0 y la fila no se podría editar.
    : { ...FORMULARIO_VACIO, prefijo: lq ? 'LQ' : 'DP', razonSocial: fila.tercero, concepto: fila.concepto ?? '', totalDocumento: String(fila.saldo ?? '') };
  const vigentes = documento
    ? { totalNeto: base.totalNeto, totalDocumento: base.totalDocumento, antProveedores: base.antProveedores, pagadoAntes: base.pagadoAntes }
    : {};
  return {
    ...base,
    ...(fila.form ?? {}),
    ...vigentes,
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
  if (!form.docNumero.trim()) e.docNumero = lq ? 'Selecciona la liquidación.' : 'Selecciona el documento por pagar.';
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
  const nuevo = {
    ...comprobante,
    [lista]: comprobante[lista].map((f) => (f.item === item ? construirFila(form, item) : f)),
  };
  // Al editar se puede cambiar el documento: el detalle del anterior se va con él.
  return lista === 'docsPorPagar' ? sinDetalleHuerfano(nuevo) : nuevo;
}

/**
 * Número con el que se ve una fila en la grilla "Liquidaciones / Doc. por pagar", que
 * numera seguidas las liquidaciones y después los documentos por pagar. `item` = su número
 * dentro de su lista; null = una fila nueva (va al final de su lista).
 */
export function numeroEnGrilla(comprobante, prefijo, item = null) {
  const nLq = comprobante.liquidaciones.length;
  if (prefijo === 'LQ') return item ?? nLq + 1;
  return nLq + (item ?? comprobante.docsPorPagar.length + 1);
}

/**
 * Agrega de una vez varios documentos o liquidaciones del catálogo, cada uno por su saldo (después se edita
 * la fila que no se pague completa). Omite los que ya están en el comprobante y los que no
 * tienen saldo. Contabilizado → igual.
 */
export function agregarDocumentos(comprobante, documentos) {
  if (!admiteCambios(comprobante)) return comprobante;
  return documentos.reduce((c, d) => {
    const form = formularioDesdeDocumento(d);
    const repetido = form.prefijo === 'LQ'
      ? c.liquidaciones.some((f) => f.liquidacion === d.numero)
      : c.docsPorPagar.some((f) => f.doc === d.numero);
    return saldoDocumento(d) <= 0 || repetido ? c : agregarFilaDocPagar(c, form);
  }, comprobante);
}

/** Suma de los saldos de varios documentos (pie del catálogo con selección múltiple). */
export function sumaSaldos(documentos) {
  return redondear(documentos.reduce((s, d) => s + saldoDocumento(d), 0));
}
