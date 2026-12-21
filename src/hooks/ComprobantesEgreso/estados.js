// Qué se puede hacer con un comprobante según su estado — lógica pura, probada en
// __tests__/estados.test.mjs. Solo un comprobante activo admite cambios (nuevo detalle,
// editar, eliminar); al contabilizarse (confirmación explícita) queda inhabilitado para
// cualquier modificación y recién ahí se puede imprimir (imprimir no cambia el estado). Solo
// hay dos estados: activo (se muestra "Borrador") y contabilizado.

/** @param {{ estado: string }} comprobante */
export const admiteCambios = (comprobante) => comprobante.estado === 'activo';

/** Motivo (para el `title` de un botón deshabilitado); undefined si admite cambios. */
export function motivoSinCambios(comprobante) {
  if (comprobante.estado === 'contabilizado') return 'Un comprobante contabilizado no admite cambios';
  return undefined;
}

/** Filas de detalle del comprobante, sumando todas sus pestañas. */
export function cantidadDetalles(c) {
  return c.liquidaciones.length + c.docsPorPagar.length + c.facturas.length
    + c.detalleDocs.length + c.pagosTerceros.length;
}

/**
 * Por qué no se puede contabilizar (para el `title` del botón deshabilitado); undefined si se
 * puede: tiene que estar activo y tener al menos un detalle.
 */
export function motivoNoContabilizable(c) {
  if (!admiteCambios(c)) return 'El comprobante ya está contabilizado';
  if (cantidadDetalles(c) === 0) return 'Agrega al menos un detalle para contabilizar';
  return undefined;
}
