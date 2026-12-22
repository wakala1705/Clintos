// Cálculo de impuestos y totales de los ítems de un documento por pagar.
// Lógica pura (sin React ni Date), probada en __tests__/calculos.test.mjs.
//
// Reglas (todo por porcentaje, redondeado a centavos por concepto):
//  - IVA        = valorNeto × ivaPct
//  - Retefuente = valorNeto × retefuentePct   (0 si el tercero es autorretenedor)
//  - Reteica    = valorNeto × reteicaPct
//  - Reteiva    = valor IVA × reteivaPct      (la retención de IVA se aplica sobre el IVA)
//  - Retecree   = valorNeto × retecreePct     (opcional, 0 si no viene)
//  - Sobretasa  = valorNeto × sobretasaPct
//  - Descuento  = valor en pesos (no porcentaje)
//  - Total a pagar del ítem ("Total neto" en el sistema anterior) = valorNeto + IVA − descuento − retefuente − retecree − reteica − reteiva − sobretasa

/** @param {number} n */
export const redondear = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * @typedef {Object} ItemDocumento
 * @property {number} valorNeto
 * @property {number} ivaPct
 * @property {number} descuento
 * @property {number} retefuentePct
 * @property {number} [retecreePct]
 * @property {number} reteicaPct
 * @property {number} reteivaPct
 * @property {number} sobretasaPct
 * @property {boolean} autRet
 */

/** @param {ItemDocumento} item */
export function calcularItem(item) {
  const neto = item.valorNeto;
  const iva = redondear((neto * item.ivaPct) / 100);
  const retefuente = item.autRet ? 0 : redondear((neto * item.retefuentePct) / 100);
  const retecree = redondear((neto * (item.retecreePct ?? 0)) / 100);
  const reteica = redondear((neto * item.reteicaPct) / 100);
  const reteiva = redondear((iva * item.reteivaPct) / 100);
  const sobretasa = redondear((neto * item.sobretasaPct) / 100);
  const descuento = item.descuento;
  const total = redondear(neto + iva - descuento - retefuente - retecree - reteica - reteiva - sobretasa);
  return { neto, iva, retefuente, retecree, reteica, reteiva, sobretasa, descuento, total };
}

export const TOTALES_VACIOS = {
  neto: 0, iva: 0, retefuente: 0, retecree: 0, reteica: 0, reteiva: 0, sobretasa: 0, descuento: 0, total: 0,
};

/** @param {ItemDocumento[]} items */
export function calcularTotales(items) {
  return items.reduce((acc, item) => {
    const c = calcularItem(item);
    return Object.fromEntries(Object.keys(acc).map((k) => [k, redondear(acc[k] + c[k])]));
  }, TOTALES_VACIOS);
}

/**
 * Retenciones de un ítem o de los totales de un documento, en una sola cifra: retefuente,
 * retecree, reteica, reteiva y sobretasa (la sobretasa resta igual que ellas).
 * @param {{ retefuente: number, retecree?: number, reteica: number, reteiva: number, sobretasa: number }} c
 */
export const retencionesDe = (c) => redondear(c.retefuente + (c.retecree ?? 0) + c.reteica + c.reteiva + c.sobretasa);
