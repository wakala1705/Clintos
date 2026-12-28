// @ts-check
// Totales y saldo de una factura de venta o nota. Lógica pura, probada en __tests__.

/** @typedef {{ remision: string, servicio: string, descripcion: string, cantidad: number, precio: number, iva: number }} Item `iva` en % */
/** @typedef {{ fecha: string, comprobante: string, medio: string, valor: number }} Pago */
/**
 * @typedef {{
 *   numero: string, tipo: 'factura' | 'notaCredito' | 'notaDebito', facturaRef: string | null, motivo: string | null,
 *   idTercero: string, razonSocial: string, direccion: string, telefono: string, fecha: string,
 *   cajero: string, vendedor: string, grupo: string, estado: string,
 *   cufe: string | null, radicacion: string | null,
 *   retefuente: number, reteica: number, reteiva: number, items: Item[], pagos: Pago[],
 * }} Documento
 */

/** @param {number} n */
const centavos = (n) => Math.round(n * 100) / 100;

/** @param {Item} it */
export function totalItem(it) {
  const neto = centavos(it.cantidad * it.precio);
  const iva = centavos((neto * it.iva) / 100);
  return { neto, iva, total: centavos(neto + iva) };
}

/** Neto + IVA − retenciones = total. @param {Documento} d */
export function calcularTotales(d) {
  const filas = d.items.map(totalItem);
  const neto = centavos(filas.reduce((s, f) => s + f.neto, 0));
  const iva = centavos(filas.reduce((s, f) => s + f.iva, 0));
  const retenciones = centavos(d.retefuente + d.reteica + d.reteiva);
  return { neto, iva, retenciones, total: centavos(neto + iva - retenciones) };
}

/** Notas que afectan una factura. @param {Documento} d @param {Documento[]} todos */
export function notasDe(d, todos) {
  return todos.filter((n) => n.tipo !== 'factura' && n.facturaRef === d.numero);
}

/** Valor con signo dentro de una suma: la nota crédito resta. @param {Documento} d */
export function valorConSigno(d) {
  const { total } = calcularTotales(d);
  return d.tipo === 'notaCredito' ? -total : total;
}

/**
 * Saldo por cobrar: total ± notas − pagos. Una nota no tiene saldo propio (ajusta el de su
 * factura): null.
 * @param {Documento} d @param {Documento[]} todos
 */
export function saldoDe(d, todos) {
  if (d.tipo !== 'factura') return null;
  const { total } = calcularTotales(d);
  const notas = centavos(notasDe(d, todos).reduce((s, n) => s + valorConSigno(n), 0));
  const pagado = centavos(d.pagos.reduce((s, p) => s + p.valor, 0));
  return { notas, pagado, saldo: centavos(total + notas - pagado) };
}

/** Suma de los documentos listados. @param {Documento[]} docs */
export function valorTotal(docs) {
  return centavos(docs.reduce((s, d) => s + valorConSigno(d), 0));
}

/** La remisión, si es la misma en todos los ítems; si no, null (cada ítem muestra la suya). @param {Documento} d */
export function remisionUnica(d) {
  const remisiones = new Set(d.items.map((it) => it.remision));
  return remisiones.size === 1 ? d.items[0].remision || null : null;
}

/** Suma de los saldos por cobrar de las facturas listadas. @param {Documento[]} docs @param {Documento[]} todos */
export function saldoTotal(docs, todos) {
  return centavos(docs.reduce((s, d) => s + (saldoDe(d, todos)?.saldo ?? 0), 0));
}

/**
 * Por qué el saldo no es el total: pagada, anulada con nota, abono, a favor del cliente o ajustada
 * por notas. null si no hay nada que explicar (o es una nota).
 * @param {Documento} d @param {Documento[]} todos
 * @returns {{ tipo: 'pagada' | 'anulada' | 'aFavor' | 'abono' | 'notas', valor: number } | null}
 */
export function motivoSaldo(d, todos) {
  const cobro = saldoDe(d, todos);
  if (!cobro) return null;
  const { notas, pagado, saldo } = cobro;
  if (saldo < 0) return { tipo: 'aFavor', valor: -saldo };
  if (saldo === 0 && pagado > 0) return { tipo: 'pagada', valor: pagado };
  if (saldo === 0 && notas < 0) return { tipo: 'anulada', valor: -notas };
  if (pagado > 0) return { tipo: 'abono', valor: pagado };
  if (notas !== 0) return { tipo: 'notas', valor: notas };
  return null;
}
