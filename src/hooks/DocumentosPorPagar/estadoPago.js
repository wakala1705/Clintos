// Estado de pago de un documento por pagar: cuánto de su total cubren los comprobantes
// de egreso y los egresos de caja menor relacionados (las pestañas del detalle). Lógica
// pura, probada en __tests__/estadoPago.test.mjs.
//   - sin:     ningún comprobante ni egreso de caja menor.
//   - parcial: hay pagos, pero suman menos que el total del documento.
//   - pagado:  los pagos cubren el total (o lo superan).

import { calcularTotales } from './calculos.js';

export const PAGO_LABEL = { sin: 'Sin pago', parcial: 'Parcial', pagado: 'Pagado' };
export const PAGO_TONE = { sin: 'neutral', parcial: 'warn', pagado: 'success' };

const redondear = (n) => Math.round(n * 100) / 100;

/**
 * @returns {{ tipo: 'sin'|'parcial'|'pagado', total: number, pagado: number, saldo: number, referencias: string[] }}
 */
export function estadoPago(documento) {
  const comprobantes = documento.comprobantes ?? [];
  const cajaMenor = documento.cajaMenor ?? [];
  const total = calcularTotales(documento.items ?? []).total;
  const pagado = redondear(
    comprobantes.reduce((s, c) => s + (Number(c.total) || 0), 0)
    + cajaMenor.reduce((s, c) => s + (Number(c.valorPago) || 0), 0),
  );
  const referencias = [...comprobantes, ...cajaMenor].map((p) => p.numero);
  const saldo = Math.max(0, redondear(total - pagado));
  let tipo = 'sin';
  if (referencias.length > 0) tipo = saldo > 0 ? 'parcial' : 'pagado';
  return { tipo, total, pagado, saldo, referencias };
}
