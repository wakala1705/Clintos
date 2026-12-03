// Totales de un comprobante de egreso — lógica pura, probada en __tests__/totales.test.mjs.
// Supuesto (confirmar con contabilidad): egreso = pagos a facturas − ajustes + pagos a terceros.

const suma = (filas, key) => Math.round(filas.reduce((acc, f) => acc + f[key], 0) * 100) / 100;

/** @param {{ docsPorPagar: {pago:number, ajuste:number}[], liquidaciones: {valorPago:number}[], pagosTerceros: {valor:number}[] }} c */
export function calcularTotales(c) {
  const cancelado = suma(c.docsPorPagar, 'pago');
  const ajustes = suma(c.docsPorPagar, 'ajuste');
  const ingreso = suma(c.liquidaciones, 'valorPago');
  const terceros = suma(c.pagosTerceros, 'valor');
  return {
    cancelado,
    ajustes,
    ingreso,
    egreso: Math.round((cancelado - ajustes + terceros) * 100) / 100,
  };
}
