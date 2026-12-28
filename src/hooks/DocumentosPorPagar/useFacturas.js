import { useSyncExternalStore } from 'react';
import { facturasStore } from './facturasStore.js';

/**
 * Todas las facturas guardadas, sin los pagos hechos en comprobantes de egreso: para mostrarlas o
 * pagarlas, usar useFacturasConPagos. En el servidor y en la hidratación, las de ejemplo.
 */
export function useFacturas() {
  return useSyncExternalStore(facturasStore.suscribir, facturasStore.instantanea, facturasStore.semilla);
}

/** @param {(facturas: object[]) => object[]} cambiar */
export const actualizarFacturas = (cambiar) => facturasStore.actualizar(cambiar);
