// Impresión de comprobantes de egreso — lógica pura (sin React), probada en
// __tests__/impresion.test.mjs. Imprimir va directo al diálogo del sistema (sin rango por número).

export const soloDigitos = (s) => String(s ?? '').replace(/\D/g, '');

/** 'C0100086134' → 100086134 (el número comparable del comprobante). */
export const numeroDe = (c) => Number(soloDigitos(c.numero));

/**
 * Estado del comprobante tras contabilizarlo: un activo pasa a "contabilizado"; uno ya
 * contabilizado queda igual. No muta: devuelve el mismo objeto si no hay cambio.
 */
export function contabilizar(comprobante) {
  return comprobante.estado === 'activo' ? { ...comprobante, estado: 'contabilizado' } : comprobante;
}
