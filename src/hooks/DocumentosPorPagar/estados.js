// Salidas de una factura por pagar según su estado — lógica pura (sin React ni Date: la
// fecha la pasa quien llama), probada en __tests__/estados.test.mjs.
//   - borrador: se puede eliminar (desaparece del catálogo; nunca se contabilizó).
//   - contabilizado: se puede anular con motivo, solo si no tiene pagos (comprobantes de
//     egreso ni egresos de caja menor): esos pagos habría que anularlos primero.
//   - anulado: final, no admite nada.
// Anular libera los anticipos aplicados: sincronizarAplicacionesDocumentos (anticipos.js)
// ignora las facturas anuladas.

/** @param {{ estado: string }} d */
export const puedeEliminar = (d) => d.estado === 'borrador';

/** @param {{ comprobantes?: unknown[], cajaMenor?: unknown[] }} d */
export const tienePagos = (d) => (d.comprobantes?.length ?? 0) + (d.cajaMenor?.length ?? 0) > 0;

/**
 * Por qué no se puede anular (para el `title` del botón deshabilitado); undefined si se puede.
 * @param {{ estado: string, comprobantes?: unknown[], cajaMenor?: unknown[] }} d
 */
export function motivoNoAnulable(d) {
  if (d.estado === 'anulado') return 'La factura ya está anulada';
  if (d.estado !== 'contabilizado') return 'Solo se anula una factura contabilizada; un borrador se elimina';
  if (tienePagos(d)) return 'Tiene pagos registrados: anula primero sus comprobantes de egreso';
  return undefined;
}

export const puedeAnular = (d) => motivoNoAnulable(d) === undefined;

/**
 * Factura anulada con su motivo y fecha. No cambia nada más: sus ítems y totales quedan
 * como estaban, para consulta.
 * @template {{ estado: string }} T
 * @param {T} d
 * @param {string} motivo
 * @param {string} hoy 'YYYY-MM-DD'
 */
export function anularDocumento(d, motivo, hoy) {
  const texto = motivo.trim();
  if (!puedeAnular(d)) throw new Error(motivoNoAnulable(d));
  if (!texto) throw new Error('Indica el motivo de la anulación.');
  return { ...d, estado: 'anulado', anulacion: { motivo: texto, fecha: hoy } };
}
