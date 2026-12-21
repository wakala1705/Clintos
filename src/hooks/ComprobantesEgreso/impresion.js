// Rango de impresión de comprobantes de egreso — lógica pura (sin React), probada en
// __tests__/impresion.test.mjs. La ventana "Impresión" pide un número inicial y uno final
// (sin el prefijo "C" del comprobante) e imprime todos los comprobantes del rango.

export const soloDigitos = (s) => String(s ?? '').replace(/\D/g, '');

/** 'C0100086134' → 100086134 (el número comparable del comprobante). */
export const numeroDe = (c) => Number(soloDigitos(c.numero));

/**
 * @param {{ numero: string }[]} comprobantes los que se pueden imprimir
 * @param {string} inicial
 * @param {string} final
 * @returns {Record<string, string>} mensaje por campo con error (vacío = válido)
 */
export function validarRango(comprobantes, inicial, final) {
  const e = {};
  const i = soloDigitos(inicial);
  const f = soloDigitos(final);
  if (!i) e.inicial = 'Ingresa el número inicial.';
  if (!f) e.final = 'Ingresa el número final.';
  if (i && f) {
    if (Number(i) > Number(f)) e.final = 'El número final no puede ser menor que el inicial.';
    else if (comprobantesEnRango(comprobantes, i, f).length === 0) e.rango = 'No hay comprobantes contabilizados en ese rango.';
  }
  return e;
}

/**
 * Estado del comprobante tras contabilizarlo: un activo pasa a "contabilizado"; uno ya
 * contabilizado queda igual. No muta: devuelve el mismo objeto si no hay cambio.
 */
export function contabilizar(comprobante) {
  return comprobante.estado === 'activo' ? { ...comprobante, estado: 'contabilizado' } : comprobante;
}

/** Comprobantes cuyo número está entre `inicial` y `final` (inclusive), de menor a mayor. */
export function comprobantesEnRango(comprobantes, inicial, final) {
  const i = Number(soloDigitos(inicial));
  const f = Number(soloDigitos(final));
  return comprobantes
    .filter((c) => {
      const n = numeroDe(c);
      return n >= i && n <= f;
    })
    .sort((a, b) => numeroDe(a) - numeroDe(b));
}
