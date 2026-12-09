// Qué se puede hacer con un comprobante según su estado — lógica pura, probada en
// __tests__/estados.test.mjs. Solo un comprobante activo admite cambios (nuevo detalle,
// editar, eliminar); al imprimirse pasa a contabilizado y queda inhabilitado para
// cualquier modificación (seguir imprimiéndolo sí se puede). Solo hay dos estados: activo y contabilizado.

/** @param {{ estado: string }} comprobante */
export const admiteCambios = (comprobante) => comprobante.estado === 'activo';

/** Motivo (para el `title` de un botón deshabilitado); undefined si admite cambios. */
export function motivoSinCambios(comprobante) {
  if (comprobante.estado === 'contabilizado') return 'Un comprobante contabilizado no admite cambios';
  return undefined;
}
