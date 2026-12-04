// Qué se puede hacer con un comprobante según su estado — lógica pura, probada en
// __tests__/estados.test.mjs. Solo un comprobante activo admite cambios (nuevo detalle,
// editar, eliminar, anular); al imprimirse pasa a contabilizado y queda inhabilitado para
// cualquier modificación (seguir imprimiéndolo sí se puede). Un anulado tampoco admite cambios.

/** @param {{ estado: string }} comprobante */
export const admiteCambios = (comprobante) => comprobante.estado === 'activo';

/** Motivo (para el `title` de un botón deshabilitado); undefined si admite cambios. */
export function motivoSinCambios(comprobante) {
  if (comprobante.estado === 'anulado') return 'Un comprobante anulado no admite cambios';
  if (comprobante.estado === 'contabilizado') return 'Un comprobante contabilizado no admite cambios';
  return undefined;
}
