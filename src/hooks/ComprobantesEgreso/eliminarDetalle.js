// Eliminar una fila del detalle de un comprobante — lógica pura (sin React), probada en
// __tests__/eliminarDetalle.test.mjs. Nunca muta: devuelve un comprobante nuevo.
// Los totales no se guardan (salen de totales.js), así que se actualizan solos.
import { admiteCambios } from './estados.js';

/**
 * Lista del comprobante a la que pertenece una fila de la grilla de `tab` y su ítem
 * dentro de esa lista. La pestaña "liquidaciones" mezcla LQ y DP: la fila trae
 * `origen`/`itemOrigen` porque su `item` visible está renumerado.
 * @param {string} tab
 * @param {{ item: number, origen?: string, itemOrigen?: number }} fila
 */
export function fuenteDeFila(tab, fila) {
  if (tab === 'liquidaciones') return { lista: fila.origen, item: fila.itemOrigen };
  return { lista: tab, item: fila.item };
}

/**
 * Comprobante sin el detalle (`detalleDocs`) de documentos que ya no están en él. Ese detalle solo
 * se ve desplegando su documento: si quedara, contaría al contabilizar e imprimir sin poder verse.
 */
export function sinDetalleHuerfano(comprobante) {
  const quedan = comprobante.detalleDocs.filter((d) => comprobante.docsPorPagar.some((f) => f.doc === d.doc));
  if (quedan.length === comprobante.detalleDocs.length) return comprobante;
  return { ...comprobante, detalleDocs: quedan.map((d, i) => ({ ...d, item: i + 1 })) };
}

/**
 * @param {Record<string, any>} comprobante
 * @param {string} tab 'liquidaciones' | 'facturas' | 'detalleDocs' | 'pagosTerceros'
 * @param {{ item: number, origen?: string, itemOrigen?: number }} fila
 * @returns el mismo comprobante si está contabilizado, o la fila no existe; si no, uno nuevo
 *          sin esa fila (ni el detalle del documento, si era uno) y con los ítems de esa lista renumerados desde 1.
 */
export function eliminarFilaDetalle(comprobante, tab, fila) {
  if (!admiteCambios(comprobante)) return comprobante;
  const { lista, item } = fuenteDeFila(tab, fila);
  const filas = comprobante[lista];
  if (!Array.isArray(filas) || !filas.some((f) => f.item === item)) return comprobante;
  const restantes = filas
    .filter((f) => f.item !== item)
    .map((f, i) => ({ ...f, item: i + 1 }));
  const sinFila = { ...comprobante, [lista]: restantes };
  return lista === 'docsPorPagar' ? sinDetalleHuerfano(sinFila) : sinFila;
}
