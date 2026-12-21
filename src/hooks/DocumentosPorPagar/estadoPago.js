// Estado de pago de un documento por pagar: cuánto de su total cubren los anticipos aplicados,
// los comprobantes de egreso y los egresos de caja menor relacionados (las pestañas del
// detalle). Lógica pura, probada en __tests__/estadoPago.test.mjs.
//   - sin:     ni anticipos aplicados ni comprobantes ni egresos de caja menor.
//   - parcial: hay anticipos o pagos, pero cubren menos que el total del documento.
//   - pagado:  anticipos + pagos cubren el total (o lo superan): saldo 0.

import { calcularTotales } from './calculos.js';
import { totalAplicado } from './anticipos.js';

export const PAGO_LABEL = { sin: 'Sin pago', parcial: 'Parcial', pagado: 'Pagado' };
export const PAGO_TONE = { sin: 'neutral', parcial: 'warn', pagado: 'success' };

const redondear = (n) => Math.round(n * 100) / 100;

/**
 * `pagado`: comprobantes + caja menor; `anticipos`: lo aplicado al documento; `saldo`: lo que
 * falta por pagar (total − anticipos − pagado, nunca negativo).
 * @returns {{ tipo: 'sin'|'parcial'|'pagado', total: number, anticipos: number, pagado: number, saldo: number, referencias: string[] }}
 */
export function estadoPago(documento) {
  const comprobantes = documento.comprobantes ?? [];
  const cajaMenor = documento.cajaMenor ?? [];
  const total = calcularTotales(documento.items ?? []).total;
  const anticipos = totalAplicado(documento.anticipos ?? []);
  const pagado = redondear(
    comprobantes.reduce((s, c) => s + (Number(c.total) || 0), 0)
    + cajaMenor.reduce((s, c) => s + (Number(c.valorPago) || 0), 0),
  );
  const referencias = [...comprobantes, ...cajaMenor].map((p) => p.numero);
  const saldo = Math.max(0, redondear(total - anticipos - pagado));
  let tipo = 'sin';
  if (referencias.length > 0 || anticipos > 0) tipo = saldo > 0 ? 'parcial' : 'pagado';
  return { tipo, total, anticipos, pagado, saldo, referencias };
}
